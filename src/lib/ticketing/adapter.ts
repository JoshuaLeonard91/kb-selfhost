/**
 * Ticket Provider Adapter (self-host single-instance)
 *
 * Uses the env-configured Jira provider. The per-tenant lookup paths and
 * per-tenant cache have been removed along with multi-tenancy.
 */

import type { TicketProvider } from './types';
import { JiraTicketProvider } from './providers/jira';

const defaultProvider = new JiraTicketProvider();

export function getTicketProvider(): TicketProvider {
  return defaultProvider;
}

/**
 * Resolve the ticket provider for the current request.
 * Always returns the env-configured Jira provider (or an error if it's not available).
 */
export async function resolveProviderFromRequest(): Promise<{
  provider: TicketProvider | null;
  tenantId: string | null;
  error?: string;
}> {
  if (!defaultProvider.isAvailable()) {
    return {
      provider: null,
      tenantId: null,
      error: 'Ticketing is not configured.',
    };
  }
  return { provider: defaultProvider, tenantId: null };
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
