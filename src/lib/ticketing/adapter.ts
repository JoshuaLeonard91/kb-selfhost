/**
 * Ticket Provider Adapter (self-host, OAuth-only Jira).
 *
 * Pulls Jira OAuth credentials from the singleton AppSettings row,
 * refreshes the access token via token-manager when needed, and returns
 * a Bearer-authed JiraServiceDeskClient.
 */

import type { TicketProvider } from './types';
import { JiraTicketProvider } from './providers/jira';
import { JiraServiceDeskClient } from '@/lib/atlassian/client';
import { getAppSettings } from '@/lib/tenant/resolver';
import { getValidAccessToken } from '@/lib/atlassian/token-manager';

async function buildProvider(): Promise<JiraTicketProvider> {
  const settings = await getAppSettings();

  if (
    !settings.jiraConnected ||
    settings.jiraAuthMode !== 'oauth' ||
    !settings.jiraCloudId ||
    !settings.jiraAccessTokenEnc ||
    !settings.jiraRefreshTokenEnc
  ) {
    // Return an unconfigured client — isAvailable() will be false.
    return new JiraTicketProvider(new JiraServiceDeskClient());
  }

  const accessToken = await getValidAccessToken({
    accessTokenEnc: settings.jiraAccessTokenEnc,
    refreshTokenEnc: settings.jiraRefreshTokenEnc,
    tokenExpiry: settings.jiraTokenExpiry,
  });

  if (!accessToken) {
    return new JiraTicketProvider(new JiraServiceDeskClient());
  }

  const client = new JiraServiceDeskClient({
    cloudId: settings.jiraCloudId,
    oauthAccessToken: accessToken,
    serviceDeskId: settings.jiraServiceDeskId || undefined,
    requestTypeId: settings.jiraRequestTypeId || undefined,
    projectKey: settings.jiraProjectKey || undefined,
  });

  return new JiraTicketProvider(client);
}

export async function getTicketProvider(): Promise<TicketProvider> {
  return buildProvider();
}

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
