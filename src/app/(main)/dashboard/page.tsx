'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useDashboard } from '@/components/dashboard/DashboardContext';
import { FloatingPanel } from '@/components/dashboard/FloatingPanel';

export default function DashboardPage() {
  const { user, isLoading } = useDashboard();

  const [integrationStatus, setIntegrationStatus] = useState<{
    hygraph: boolean;
    jira: boolean;
  } | null>(null);

  useEffect(() => {
    if (!isLoading) {
      Promise.all([
        fetch('/api/dashboard/integrations/hygraph').then((r) => r.json()).catch(() => null),
        fetch('/api/dashboard/integrations/jira').then((r) => r.json()).catch(() => null),
      ]).then(([hygraph, jira]) => {
        setIntegrationStatus({
          hygraph: hygraph?.configured || false,
          jira: jira?.configured || false,
        });
      });
    }
  }, [isLoading]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[var(--accent-primary)]" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1 text-[var(--text-primary)]">
        Welcome back, {user.username}
      </h1>
      <p className="text-[var(--text-secondary)] text-sm mb-6">Manage your support portal.</p>

      <FloatingPanel>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Integrations</h2>
          <Link
            href="/dashboard/integrations"
            className="text-sm text-[var(--accent-primary)] hover:text-[var(--accent-hover)] transition font-medium flex items-center gap-1"
          >
            Manage
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
          </Link>
        </div>

        {integrationStatus ? (
          <div className="space-y-3">
            <IntegrationRow name="Hygraph CMS" connected={integrationStatus.hygraph} />
            <IntegrationRow name="Jira Service Desk" connected={integrationStatus.jira} />
          </div>
        ) : (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="h-10 bg-[var(--bg-tertiary)] rounded-lg animate-pulse" />
            ))}
          </div>
        )}
      </FloatingPanel>
    </div>
  );
}

function IntegrationRow({ name, connected }: { name: string; connected: boolean }) {
  const dotColor = connected ? 'bg-green-400' : 'bg-[var(--text-muted)]';
  const textColor = connected ? 'text-green-400' : 'text-[var(--text-muted)]';
  const label = connected ? 'Connected' : 'Not Connected';

  return (
    <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-[var(--bg-primary)]/30">
      <span className="text-sm text-[var(--text-primary)]">{name}</span>
      <div className="flex items-center gap-2">
        <span className={`w-2 h-2 rounded-full ${dotColor}`} />
        <span className={`text-sm ${textColor}`}>{label}</span>
      </div>
    </div>
  );
}
