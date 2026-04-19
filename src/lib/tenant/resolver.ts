/**
 * App Config Resolver (single-instance self-host)
 *
 * In the original multi-tenant version this resolved a tenant from the
 * request subdomain. In the self-hosted build there is only one instance,
 * so everything is derived from env vars + a singleton AppSettings row.
 *
 * The old names (TenantContext / getTenantFromRequest) are preserved so
 * existing callers don't need rewriting.
 */

import { cache } from 'react';
import { prisma } from '@/lib/db/client';
import { decryptFromString } from '@/lib/security/crypto';
import type { AppSettings } from '@/generated/prisma';

function safeDecrypt(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    return decryptFromString(value);
  } catch {
    return null;
  }
}

export interface TenantContext {
  id: string;
  slug: string;
  name: string;
  status: string;
  plan: string;
  hygraph: {
    endpoint: string;
    token: string | null;
  } | null;
  jira: {
    connected: boolean;
    cloudId: string | null;
    cloudUrl: string | null;
    serviceDeskId: string | null;
    requestTypeId: string | null;
    projectKey: string | null;
  } | null;
  features: {
    articlesEnabled: boolean;
    servicesEnabled: boolean;
    ticketsEnabled: boolean;
    discordLoginEnabled: boolean;
    tipsEnabled: boolean;
    showServerIdField: boolean;
    showDiscordUserIdField: boolean;
  };
  branding: {
    logoUrl: string | null;
    faviconUrl: string | null;
    primaryColor: string | null;
    theme: string | null;
    customDomain: string | null;
  } | null;
  subscriptionActive: boolean;
}

const SINGLETON_ID = 'default';

const DEFAULT_SETTINGS: Omit<AppSettings, 'createdAt' | 'updatedAt'> = {
  id: SINGLETON_ID,
  logoUrl: null,
  faviconUrl: null,
  primaryColor: null,
  theme: 'dark',
  articlesEnabled: true,
  servicesEnabled: true,
  ticketsEnabled: true,
  discordLoginEnabled: true,
  tipsEnabled: false,
  showServerIdField: false,
  showDiscordUserIdField: false,
  hygraphEndpoint: null,
  hygraphTokenEnc: null,
  hygraphWebhookSecretEnc: null,
  jiraDomain: null,
  jiraEmail: null,
  jiraApiTokenEnc: null,
  jiraServiceDeskId: null,
  jiraRequestTypeId: null,
  jiraProjectKey: null,
};

/**
 * Fetch the singleton AppSettings row (cached per request).
 * Returns defaults (without persisting) if the row does not yet exist,
 * so reads never fail during initial setup.
 */
export const getAppSettings = cache(async (): Promise<AppSettings> => {
  try {
    const existing = await prisma.appSettings.findUnique({ where: { id: SINGLETON_ID } });
    if (existing) return existing;
  } catch {
    // Table may not exist yet (pre-migrate). Fall through to defaults.
  }
  const now = new Date();
  return { ...DEFAULT_SETTINGS, createdAt: now, updatedAt: now };
});

/**
 * Upsert the singleton AppSettings row.
 */
export async function updateAppSettings(
  data: Partial<Omit<AppSettings, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<AppSettings> {
  return prisma.appSettings.upsert({
    where: { id: SINGLETON_ID },
    update: data,
    create: { id: SINGLETON_ID, ...data },
  });
}

/**
 * Build a TenantContext from env vars + AppSettings.
 * Always returns a context — there is only ever one instance.
 */
export const getTenantFromRequest = cache(async (): Promise<TenantContext | null> => {
  const settings = await getAppSettings();

  const hygraphEndpoint = settings.hygraphEndpoint || process.env.HYGRAPH_ENDPOINT || null;
  const hygraphToken = safeDecrypt(settings.hygraphTokenEnc) || process.env.HYGRAPH_TOKEN || null;
  const hygraph = hygraphEndpoint ? { endpoint: hygraphEndpoint, token: hygraphToken } : null;

  const jiraDomain = settings.jiraDomain || process.env.JIRA_DOMAIN || null;
  const jiraEmail = settings.jiraEmail || process.env.JIRA_EMAIL || null;
  const jiraApiToken = safeDecrypt(settings.jiraApiTokenEnc) || process.env.JIRA_API_TOKEN || null;
  const jiraConnected = !!(jiraDomain && jiraEmail && jiraApiToken);
  const jira = jiraDomain
    ? {
        connected: jiraConnected,
        cloudId: null,
        cloudUrl: `https://${jiraDomain}`,
        serviceDeskId: settings.jiraServiceDeskId || process.env.JIRA_SERVICE_DESK_ID || null,
        requestTypeId: settings.jiraRequestTypeId || process.env.JIRA_REQUEST_TYPE_ID || null,
        projectKey: settings.jiraProjectKey || process.env.JIRA_PROJECT_KEY || null,
      }
    : null;

  return {
    id: settings.id,
    slug: SINGLETON_ID,
    name: process.env.APP_NAME || 'Support Portal',
    status: 'ACTIVE',
    plan: 'SELFHOST',
    hygraph,
    jira,
    features: {
      articlesEnabled: settings.articlesEnabled,
      servicesEnabled: settings.servicesEnabled,
      ticketsEnabled: settings.ticketsEnabled,
      discordLoginEnabled: settings.discordLoginEnabled,
      tipsEnabled: settings.tipsEnabled,
      showServerIdField: settings.showServerIdField,
      showDiscordUserIdField: settings.showDiscordUserIdField,
    },
    branding: {
      logoUrl: settings.logoUrl,
      faviconUrl: settings.faviconUrl,
      primaryColor: settings.primaryColor,
      theme: settings.theme,
      customDomain: null,
    },
    subscriptionActive: true,
  };
});
