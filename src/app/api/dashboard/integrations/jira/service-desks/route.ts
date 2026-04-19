/**
 * List JSM service desks + request types using the stored Basic-auth creds.
 *
 * GET - Returns `[{ id, projectKey, projectName, requestTypes: [{id, name}] }]`.
 * Used by the dashboard UI to fill service-desk / request-type dropdowns.
 */

import { NextResponse } from 'next/server';
import { requireOwner, securityHeaders } from '@/lib/api/auth';
import { prisma } from '@/lib/db/client';
import { decryptFromString } from '@/lib/security/crypto';

const SINGLETON_ID = 'default';

interface ServiceDesk {
  id: string;
  projectId: string;
  projectKey: string;
  projectName: string;
}

interface RequestType {
  id: string;
  name: string;
  description?: string;
  serviceDeskId: string;
}

function safeDecrypt(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    return decryptFromString(value);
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
      },
    });

    const domain = settings?.jiraDomain || process.env.JIRA_DOMAIN || '';
    const email = settings?.jiraEmail || process.env.JIRA_EMAIL || '';
    const apiToken =
      safeDecrypt(settings?.jiraApiTokenEnc) || process.env.JIRA_API_TOKEN || '';

    if (!domain || !email || !apiToken) {
      return NextResponse.json(
        { error: 'Jira not configured' },
        { status: 400, headers: securityHeaders }
      );
    }

    const baseUrl = `https://${domain}/rest/servicedeskapi`;
    const authHeader = `Basic ${Buffer.from(`${email}:${apiToken}`).toString('base64')}`;

    const sdRes = await fetch(`${baseUrl}/servicedesk?limit=50`, {
      headers: {
        Accept: 'application/json',
        Authorization: authHeader,
      },
    });

    if (!sdRes.ok) {
      return NextResponse.json(
        { error: `Failed to list service desks (${sdRes.status})` },
        { status: 502, headers: securityHeaders }
      );
    }

    const sdData = await sdRes.json();
    const serviceDesks: ServiceDesk[] = (sdData.values || []).map(
      (sd: {
        id: string;
        projectId: string;
        projectKey: string;
        projectName: string;
      }) => ({
        id: sd.id,
        projectId: sd.projectId,
        projectKey: sd.projectKey,
        projectName: sd.projectName,
      })
    );

    const results = await Promise.all(
      serviceDesks.map(async (sd) => {
        try {
          const rtRes = await fetch(
            `${baseUrl}/servicedesk/${sd.id}/requesttype?limit=100`,
            {
              headers: { Accept: 'application/json', Authorization: authHeader },
            }
          );
          if (!rtRes.ok) return { ...sd, requestTypes: [] };
          const rtData = await rtRes.json();
          const requestTypes: RequestType[] = (rtData.values || []).map(
            (rt: { id: string; name: string; description?: string }) => ({
              id: rt.id,
              name: rt.name,
              description: rt.description,
              serviceDeskId: sd.id,
            })
          );
          return { ...sd, requestTypes };
        } catch {
          return { ...sd, requestTypes: [] };
        }
      })
    );

    return NextResponse.json({ serviceDesks: results }, { headers: securityHeaders });
  } catch (error) {
    console.error('[Jira Service Desks] Error:', error);
    return NextResponse.json(
      { error: 'Failed to list service desks' },
      { status: 500, headers: securityHeaders }
    );
  }
}
