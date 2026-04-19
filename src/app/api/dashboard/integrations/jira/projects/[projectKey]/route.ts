/**
 * Project details: service-desk ID + request types for a JSM project (self-host).
 *
 * Used during onboarding so the owner can pick a request type after picking
 * a project.
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireOwner, securityHeaders } from '@/lib/api/auth';
import { prisma } from '@/lib/db/client';
import { getValidAccessToken } from '@/lib/atlassian/token-manager';

const SINGLETON_ID = 'default';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ projectKey: string }> }
) {
  try {
    const { projectKey } = await params;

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

    const baseUrl = `https://api.atlassian.com/ex/jira/${settings.jiraCloudId}`;

    const sdResponse = await fetch(
      `${baseUrl}/rest/servicedeskapi/servicedesk/${encodeURIComponent(projectKey)}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
        },
      }
    );

    if (!sdResponse.ok) {
      return NextResponse.json(
        { error: 'Service desk not found for this project' },
        { status: 404, headers: securityHeaders }
      );
    }

    const serviceDesk = await sdResponse.json();
    const serviceDeskId = serviceDesk.id;

    const rtResponse = await fetch(
      `${baseUrl}/rest/servicedeskapi/servicedesk/${serviceDeskId}/requesttype?limit=50`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
        },
      }
    );

    if (!rtResponse.ok) {
      return NextResponse.json(
        { error: 'Failed to fetch request types' },
        { status: 502, headers: securityHeaders }
      );
    }

    const rtData = await rtResponse.json();
    const requestTypes = (rtData.values || []).map(
      (rt: { id: string; name: string; description?: string }) => ({
        id: rt.id,
        name: rt.name,
        description: rt.description || '',
      })
    );

    return NextResponse.json(
      { serviceDeskId, requestTypes },
      { headers: securityHeaders }
    );
  } catch (error) {
    console.error('[Jira Project Details] Error:', error);
    return NextResponse.json(
      { error: 'Failed to get project details' },
      { status: 500, headers: securityHeaders }
    );
  }
}
