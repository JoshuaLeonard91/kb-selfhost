'use client';

/**
 * App Config Context Provider (single-instance self-host)
 *
 * Same API as the original multi-tenant version so callers keep working.
 * `useTenant()` always returns a config in the self-hosted build.
 */

import { createContext, useContext, ReactNode } from 'react';

export interface ClientTenantConfig {
  slug: string;
  name: string;
  plan: string;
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
  } | null;
  jiraConnected: boolean;
}

const TenantContext = createContext<ClientTenantConfig | null>(null);

interface TenantProviderProps {
  tenant: ClientTenantConfig | null;
  children: ReactNode;
}

export function TenantProvider({ tenant, children }: TenantProviderProps) {
  return <TenantContext.Provider value={tenant}>{children}</TenantContext.Provider>;
}

export function useTenant(): ClientTenantConfig | null {
  return useContext(TenantContext);
}

export function useRequiredTenant(): ClientTenantConfig {
  const tenant = useContext(TenantContext);
  if (!tenant) throw new Error('App config missing');
  return tenant;
}

export function useIsMainSite(): boolean {
  return useContext(TenantContext) === null;
}
