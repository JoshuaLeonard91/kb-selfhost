/**
 * List Jira Service Management projects (self-host singleton).
 *
 * Requires Jira to be OAuth-connected via /dashboard/integrations.
 */

import { NextResponse } from 'next/server';
import { requireOwner, securityHeaders } from '@/lib/api/auth';
import { prisma } from '@/lib/db/client';
import { getValidAccessToken } from '@/lib/atlassian/token-manager';

const SINGLETON_ID = 'default';

export async function GET() {
  try {
    const auth = await requireOwner();
    if ('response' in auth) return auth.response;

    const settings = await prisma.appSettings.findUnique({
      where: { id: SINGLETON_ID },
      select: {
        jiraConnected: true,
        jiraAuthMode: true,
        jiraCloudId: true,
        jiraAccessTokenEnc: true,
        jiraRefreshTokenEnc: true,
        jiraTokenExpiry: true,
      },
    });

    if (
      !settings?.jiraConnected ||
      settings.jiraAuthMode !== 'oauth' ||
      !settings.jiraCloudId ||
      !settings.jiraAccessTokenEnc ||
      !settings.jiraRefreshTokenEnc
    ) {
      return NextResponse.json(
        { error: 'Jira not connected' },
        { status: 400, headers: securityHeaders }
      );
    }

    const accessToken = await getValidAccessToken({
      accessTokenEnc: settings.jiraAccessTokenEnc,
      refreshTokenEnc: settings.jiraRefreshTokenEnc,
      tokenExpiry: settings.jiraTokenExpiry,
    });

    if (!accessToken) {
      return NextResponse.json(
        { error: 'Failed to authenticate with Jira. Please reconnect.' },
        { status: 401, headers: securityHeaders }
      );
    }

    const response = await fetch(
      `https://api.atlassian.com/ex/jira/${settings.jiraCloudId}/rest/api/3/project/search?typeKey=service_desk&maxResults=50`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
        },
      }
    );

    if (!response.ok) {
      console.error('[Jira Projects] Failed to fetch:', response.status);
      return NextResponse.json(
        { error: 'Failed to fetch projects from Jira' },
        { status: 502, headers: securityHeaders }
      );
    }

    const data = await response.json();
    const projects = (data.values || []).map(
      (p: { id: string; key: string; name: string; style?: string }) => ({
        id: p.id,
        key: p.key,
        name: p.name,
        style: p.style || 'unknown',
      })
    );

    return NextResponse.json({ projects }, { headers: securityHeaders });
  } catch (error) {
    console.error('[Jira Projects] Error:', error);
    return NextResponse.json(
      { error: 'Failed to list projects' },
      { status: 500, headers: securityHeaders }
    );
  }
}
