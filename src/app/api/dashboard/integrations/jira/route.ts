/**
 * Jira Integration API (self-host singleton, API-token mode only)
 *
 * GET    - Return configured status (no credentials)
 * POST   - Save domain + email + API token + optional service desk/project
 * DELETE - Remove configuration
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireOwner, securityHeaders } from '@/lib/api/auth';
import { prisma } from '@/lib/db/client';
import { encryptToString } from '@/lib/security/crypto';
import { integrationErrorMessage } from '@/lib/integrations/errors';

const SINGLETON_ID = 'default';

function normalizeDomain(input: string): string | null {
  let v = input.trim();
  v = v.replace(/^https?:\/\//, '');
  v = v.replace(/\/+$/, '');
  if (!v) return null;
  if (!v.endsWith('.atlassian.net')) return null;
  try {
    const parsed = new URL(`https://${v}`);
    return parsed.hostname;
  } catch {
    return null;
  }
}

export async function GET() {
  try {
    const auth = await requireOwner();
    if ('response' in auth) return auth.response;

    const settings = await prisma.appSettings.findUnique({
      where: { id: SINGLETON_ID },
      select: {
        jiraDomain: true,
        jiraEmail: true,
        jiraApiTokenEnc: true,
        jiraServiceDeskId: true,
        jiraRequestTypeId: true,
        jiraProjectKey: true,
        updatedAt: true,
      },
    });

    const domain = settings?.jiraDomain || process.env.JIRA_DOMAIN || null;
    const email = settings?.jiraEmail || process.env.JIRA_EMAIL || null;
    const hasToken =
      !!settings?.jiraApiTokenEnc || !!process.env.JIRA_API_TOKEN;
    const serviceDeskId =
      settings?.jiraServiceDeskId || process.env.JIRA_SERVICE_DESK_ID || null;
    const requestTypeId =
      settings?.jiraRequestTypeId || process.env.JIRA_REQUEST_TYPE_ID || null;
    const projectKey =
      settings?.jiraProjectKey || process.env.JIRA_PROJECT_KEY || null;

    return NextResponse.json(
      {
        configured: !!(domain && email && hasToken),
        domain,
        email,
        serviceDeskId,
        requestTypeId,
        projectKey,
        connectedAt: settings?.updatedAt || null,
        managedByEnv: !settings?.jiraDomain && !!process.env.JIRA_DOMAIN,
      },
      { headers: securityHeaders }
    );
  } catch (error) {
    console.error('[Jira Config] GET error:', error);
    return NextResponse.json(
      { error: integrationErrorMessage(error, 'Failed to get configuration') },
      { status: 500, headers: securityHeaders }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireOwner(request);
    if ('response' in auth) return auth.response;

    const body = await request.json();
    const {
      jiraUrl,
      email,
      apiToken,
      serviceDeskId,
      requestTypeId,
      projectKey,
    } = body;

    if (!jiraUrl || typeof jiraUrl !== 'string') {
      return NextResponse.json(
        { error: 'Jira URL is required' },
        { status: 400, headers: securityHeaders }
      );
    }
    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return NextResponse.json(
        { error: 'Valid email is required' },
        { status: 400, headers: securityHeaders }
      );
    }
    if (!apiToken || typeof apiToken !== 'string') {
      return NextResponse.json(
        { error: 'API token is required' },
        { status: 400, headers: securityHeaders }
      );
    }

    const domain = normalizeDomain(jiraUrl);
    if (!domain) {
      return NextResponse.json(
        { error: 'Invalid Jira URL. Expected: yoursite.atlassian.net' },
        { status: 400, headers: securityHeaders }
      );
    }

    await prisma.appSettings.upsert({
      where: { id: SINGLETON_ID },
      create: {
        id: SINGLETON_ID,
        jiraDomain: domain,
        jiraEmail: email.trim(),
        jiraApiTokenEnc: encryptToString(apiToken),
        jiraServiceDeskId:
          typeof serviceDeskId === 'string' && serviceDeskId.trim()
            ? serviceDeskId.trim()
            : null,
        jiraRequestTypeId:
          typeof requestTypeId === 'string' && requestTypeId.trim()
            ? requestTypeId.trim()
            : null,
        jiraProjectKey:
          typeof projectKey === 'string' && projectKey.trim()
            ? projectKey.trim()
            : null,
      },
      update: {
        jiraDomain: domain,
        jiraEmail: email.trim(),
        jiraApiTokenEnc: encryptToString(apiToken),
        jiraServiceDeskId:
          typeof serviceDeskId === 'string' && serviceDeskId.trim()
            ? serviceDeskId.trim()
            : null,
        jiraRequestTypeId:
          typeof requestTypeId === 'string' && requestTypeId.trim()
            ? requestTypeId.trim()
            : null,
        jiraProjectKey:
          typeof projectKey === 'string' && projectKey.trim()
            ? projectKey.trim()
            : null,
      },
    });

    return NextResponse.json(
      { success: true },
      { headers: securityHeaders }
    );
  } catch (error) {
    console.error('[Jira Config] POST error:', error);
    return NextResponse.json(
      { error: integrationErrorMessage(error, 'Failed to save configuration') },
      { status: 500, headers: securityHeaders }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireOwner(request);
    if ('response' in auth) return auth.response;

    await prisma.appSettings.update({
      where: { id: SINGLETON_ID },
      data: {
        jiraDomain: null,
        jiraEmail: null,
        jiraApiTokenEnc: null,
        jiraServiceDeskId: null,
        jiraRequestTypeId: null,
        jiraProjectKey: null,
      },
    });

    return NextResponse.json(
      { success: true },
      { headers: securityHeaders }
    );
  } catch (error) {
    console.error('[Jira Config] DELETE error:', error);
    return NextResponse.json(
      { error: integrationErrorMessage(error, 'Failed to delete configuration') },
      { status: 500, headers: securityHeaders }
    );
  }
}
