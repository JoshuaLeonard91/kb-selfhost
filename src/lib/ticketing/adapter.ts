/**
 * Ticket Provider Adapter (self-host single-instance)
 *
 * Builds a Jira client using effective credentials — DB-stored
 * AppSettings take precedence over env vars. The singleton client
 * from `@/lib/atlassian/client` is only used as an env-only fallback.
 */

import type { TicketProvider } from './types';
import { JiraTicketProvider } from './providers/jira';
import { JiraServiceDeskClient } from '@/lib/atlassian/client';
import { getAppSettings } from '@/lib/tenant/resolver';
import { decryptFromString } from '@/lib/security/crypto';

function safeDecrypt(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    return decryptFromString(value);
  } catch {
    return null;
  }
}

async function buildProvider(): Promise<JiraTicketProvider> {
  const settings = await getAppSettings();

  const domain = settings.jiraDomain || process.env.JIRA_DOMAIN || '';
  const email = settings.jiraEmail || process.env.JIRA_EMAIL || '';
  const apiToken = safeDecrypt(settings.jiraApiTokenEnc) || process.env.JIRA_API_TOKEN || '';
  const serviceDeskId = settings.jiraServiceDeskId || process.env.JIRA_SERVICE_DESK_ID || '';
  const requestTypeId = settings.jiraRequestTypeId || process.env.JIRA_REQUEST_TYPE_ID || '';
  const projectKey = settings.jiraProjectKey || process.env.JIRA_PROJECT_KEY || '';

  const client = new JiraServiceDeskClient({
    domain,
    email,
    apiToken,
    serviceDeskId,
    requestTypeId,
    projectKey,
  });

  return new JiraTicketProvider(client);
}

export async function getTicketProvider(): Promise<TicketProvider> {
  return buildProvider();
}

/**
 * Resolve the ticket provider for the current request.
 * Returns an error if Jira credentials are not configured.
 */
export async function resolveProviderFromRequest(): Promise<{
  provider: TicketProvider | null;
  tenantId: string | null;
  error?: string;
}> {
  const provider = await buildProvider();
  if (!provider.isAvailable()) {
    return {
      provider: null,
      tenantId: null,
      error: 'Ticketing is not configured.',
    };
  }
  return { provider, tenantId: null };
}

export type { TicketProvider } from './types';
export type {
  CreateTicketInput,
  CreateTicketResult,
  TicketListItem,
  Ticket,
  AddCommentInput,
  TicketComment,
} from './types';
