/**
 * Atlassian OAuth 2.0 (3LO) Callback (self-host single-owner).
 *
 * Validates state, exchanges the authorization code for tokens, discovers
 * the cloudId, and stores encrypted tokens on the AppSettings singleton.
 */

import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { requireOwner } from '@/lib/api/auth';
import { exchangeCodeForTokens, getAccessibleResources } from '@/lib/atlassian/oauth';
import { encryptToString } from '@/lib/security/crypto';
import { prisma } from '@/lib/db/client';

const STATE_MAX_AGE_MS = 10 * 60 * 1000;
const SINGLETON_ID = 'default';

export async function GET(request: NextRequest) {
  const authBaseUrl = (process.env.AUTH_URL || 'http://localhost:3000').replace(/\/+$/, '');
  const dashboardUrl = `${authBaseUrl}/dashboard/integrations`;
  const redirectError = (msg: string) =>
    NextResponse.redirect(`${dashboardUrl}?jira_error=${encodeURIComponent(msg)}`);

  // Owner must still be signed in when the callback fires.
  const auth = await requireOwner();
  if ('response' in auth) return redirectError('Not authenticated');

  const cookieStore = await cookies();
  const storedState = cookieStore.get('jira_oauth_state')?.value;

  const code = request.nextUrl.searchParams.get('code');
  const state = request.nextUrl.searchParams.get('state');
  const providerError = request.nextUrl.searchParams.get('error');

  if (providerError) return redirectError('Access denied by Atlassian');
  if (!code) return redirectError('No authorization code received');
  if (!storedState || storedState !== state) return redirectError('Invalid OAuth state');

  const stateParts = state!.split('.');
  if (stateParts.length === 2) {
    const stateTimestamp = parseInt(stateParts[1], 36);
    if (isNaN(stateTimestamp) || Date.now() - stateTimestamp > STATE_MAX_AGE_MS) {
      return redirectError('OAuth session expired');
    }
  }

  try {
    const callbackUrl = `${authBaseUrl}/api/auth/callback/atlassian`;
    const tokens = await exchangeCodeForTokens(code, callbackUrl);

    const resources = await getAccessibleResources(tokens.access_token);
    if (resources.length === 0) {
      return redirectError('No Jira sites found. Ensure you granted access to a site.');
    }

    const site = resources[0];

    await prisma.appSettings.upsert({
      where: { id: SINGLETON_ID },
      create: {
        id: SINGLETON_ID,
        jiraConnected: true,
        jiraAuthMode: 'oauth',
        jiraCloudId: site.id,
        jiraCloudUrl: site.url,
        jiraAccessTokenEnc: encryptToString(tokens.access_token),
        jiraRefreshTokenEnc: encryptToString(tokens.refresh_token),
        jiraTokenExpiry: new Date(Date.now() + tokens.expires_in * 1000),
      },
      update: {
        jiraConnected: true,
        jiraAuthMode: 'oauth',
        jiraCloudId: site.id,
        jiraCloudUrl: site.url,
        jiraAccessTokenEnc: encryptToString(tokens.access_token),
        jiraRefreshTokenEnc: encryptToString(tokens.refresh_token),
        jiraTokenExpiry: new Date(Date.now() + tokens.expires_in * 1000),
        // Clear stale project selections on reconnect — site may have changed.
        jiraProjectKey: null,
        jiraProjectId: null,
        jiraServiceDeskId: null,
        jiraRequestTypeId: null,
      },
    });

    const response = NextResponse.redirect(`${dashboardUrl}?jira=connected`);
    response.cookies.set('jira_oauth_state', '', {
      path: '/',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 0,
    });
    return response;
  } catch (err) {
    console.error('[Atlassian OAuth] Callback error:', err);
    return redirectError('Failed to connect Jira');
  }
}
