/**
 * Jira Integration status + selection API (self-host OAuth mode).
 *
 * GET    - Current connection status + selected project/requestType
 * PATCH  - Update selected project/requestType (after the OAuth handshake)
 * DELETE - Revoke refresh token + clear Jira fields
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireOwner, securityHeaders } from '@/lib/api/auth';
import { prisma } from '@/lib/db/client';
import { revokeToken } from '@/lib/atlassian/oauth';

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
        jiraCloudUrl: true,
        jiraProjectKey: true,
        jiraProjectId: true,
        jiraServiceDeskId: true,
        jiraRequestTypeId: true,
        updatedAt: true,
      },
    });

    return NextResponse.json(
      {
        configured: !!settings?.jiraConnected,
        authMode: settings?.jiraAuthMode || null,
        cloudUrl: settings?.jiraCloudUrl || null,
        projectKey: settings?.jiraProjectKey || null,
        projectId: settings?.jiraProjectId || null,
        serviceDeskId: settings?.jiraServiceDeskId || null,
        requestTypeId: settings?.jiraRequestTypeId || null,
        connectedAt: settings?.updatedAt || null,
      },
      { headers: securityHeaders }
    );
  } catch (error) {
    console.error('[Jira Config] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to get configuration' },
      { status: 500, headers: securityHeaders }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await requireOwner(request);
    if ('response' in auth) return auth.response;

    const body = await request.json();
    const { projectKey, projectId, serviceDeskId, requestTypeId } = body;

    const current = await prisma.appSettings.findUnique({
      where: { id: SINGLETON_ID },
      select: { jiraConnected: true },
    });

    if (!current?.jiraConnected) {
      return NextResponse.json(
        { error: 'Jira is not connected' },
        { status: 400, headers: securityHeaders }
      );
    }

    await prisma.appSettings.update({
      where: { id: SINGLETON_ID },
      data: {
        jiraProjectKey:
          typeof projectKey === 'string' && projectKey.trim() ? projectKey.trim() : null,
        jiraProjectId:
          typeof projectId === 'string' && projectId.trim() ? projectId.trim() : null,
        jiraServiceDeskId:
          typeof serviceDeskId === 'string' && serviceDeskId.trim()
            ? serviceDeskId.trim()
            : null,
        jiraRequestTypeId:
          typeof requestTypeId === 'string' && requestTypeId.trim()
            ? requestTypeId.trim()
            : null,
      },
    });

    return NextResponse.json({ success: true }, { headers: securityHeaders });
  } catch (error) {
    console.error('[Jira Config] PATCH error:', error);
    return NextResponse.json(
      { error: 'Failed to update selection' },
      { status: 500, headers: securityHeaders }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireOwner(request);
    if ('response' in auth) return auth.response;

    const existing = await prisma.appSettings.findUnique({
      where: { id: SINGLETON_ID },
      select: { jiraRefreshTokenEnc: true },
    });

    if (existing?.jiraRefreshTokenEnc) {
      await revokeToken(existing.jiraRefreshTokenEnc);
    }

    await prisma.appSettings.update({
      where: { id: SINGLETON_ID },
      data: {
        jiraConnected: false,
        jiraAuthMode: null,
        jiraCloudId: null,
        jiraCloudUrl: null,
        jiraAccessTokenEnc: null,
        jiraRefreshTokenEnc: null,
        jiraTokenExpiry: null,
        jiraProjectKey: null,
        jiraProjectId: null,
        jiraServiceDeskId: null,
        jiraRequestTypeId: null,
      },
    });

    return NextResponse.json({ success: true }, { headers: securityHeaders });
  } catch (error) {
    console.error('[Jira Config] DELETE error:', error);
    return NextResponse.json(
      { error: 'Failed to disconnect Jira' },
      { status: 500, headers: securityHeaders }
    );
  }
}
