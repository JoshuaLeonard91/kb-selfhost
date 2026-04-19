/**
 * Atlassian OAuth 2.0 (3LO) Initiate Route (self-host single-owner).
 *
 * Owner clicks "Connect Jira" on the dashboard → GET here →
 * generates a state cookie and redirects to Atlassian's consent page.
 */

import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { randomBytes } from 'crypto';
import { requireOwner, securityHeaders } from '@/lib/api/auth';
import { getAuthorizeUrl, isAtlassianOAuthConfigured } from '@/lib/atlassian/oauth';

function generateState(): string {
  const random = randomBytes(32).toString('hex');
  const timestamp = Date.now().toString(36);
  return `${random}.${timestamp}`;
}

export async function GET(request: NextRequest) {
  const auth = await requireOwner();
  if ('response' in auth) return auth.response;

  if (!isAtlassianOAuthConfigured()) {
    return NextResponse.json(
      {
        error:
          'Atlassian OAuth not configured — set ATLASSIAN_OAUTH_CLIENT_ID and ATLASSIAN_OAUTH_CLIENT_SECRET.',
      },
      { status: 503, headers: securityHeaders }
    );
  }

  const authBaseUrl = (process.env.AUTH_URL || 'http://localhost:3000').replace(/\/+$/, '');
  const state = generateState();
  const callbackUrl = `${authBaseUrl}/api/auth/callback/atlassian`;

  const cookieStore = await cookies();
  cookieStore.set('jira_oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 10,
    path: '/',
  });

  const authorizeUrl = getAuthorizeUrl(state, callbackUrl);
  return NextResponse.redirect(authorizeUrl);
}
