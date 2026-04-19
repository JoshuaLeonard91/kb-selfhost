'use client';

import { useDashboard } from '@/components/dashboard/DashboardContext';
import { FloatingPanel } from '@/components/dashboard/FloatingPanel';

export default function DashboardPage() {
  const { user, isLoading } = useDashboard();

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
        <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-2">Integrations</h2>
        <p className="text-sm text-[var(--text-secondary)]">
          Hygraph CMS and Jira are configured via environment variables. See the README
          for the required keys.
        </p>
      </FloatingPanel>
    </div>
  );
}
