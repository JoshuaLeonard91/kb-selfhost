'use client';

/**
 * Integrations Dashboard (self-host)
 *
 * Configure Hygraph CMS and Jira Service Desk credentials.
 * Both are stored encrypted in the singleton AppSettings row.
 */

import { useEffect, useState, useCallback, type ReactNode } from 'react';
import { useDashboard } from '@/components/dashboard/DashboardContext';
import { FloatingPanel } from '@/components/dashboard/FloatingPanel';

interface HygraphStatus {
  configured: boolean;
  endpoint: string | null;
  connectedAt: string | null;
  webhookUrl: string | null;
  hasWebhookSecret: boolean;
  managedByEnv: boolean;
}

interface JiraStatus {
  configured: boolean;
  domain: string | null;
  email: string | null;
  serviceDeskId: string | null;
  requestTypeId: string | null;
  projectKey: string | null;
  connectedAt: string | null;
  managedByEnv: boolean;
}

interface ServiceDesk {
  id: string;
  projectKey: string;
  projectName: string;
  requestTypes: { id: string; name: string }[];
}

async function getCsrf(): Promise<string> {
  const res = await fetch('/api/auth/session');
  const data = await res.json();
  return data.csrf;
}

function ErrorBanner({ text }: { text: string }) {
  return (
    <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
      <p className="text-red-400 text-sm">{text}</p>
    </div>
  );
}

function SuccessBanner({ text }: { text: string }) {
  return (
    <div className="mb-6 p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
      <p className="text-green-400 text-sm">{text}</p>
    </div>
  );
}

function SetupGuide({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <details className="mb-4 rounded-lg border border-white/[0.08] bg-white/[0.03] px-4 py-3">
      <summary className="cursor-pointer text-sm font-medium text-[var(--text-primary)]">
        {title}
      </summary>
      <div className="mt-3 text-sm text-[var(--text-secondary)] leading-relaxed">
        {children}
      </div>
    </details>
  );
}

function SecretReveal({
  label,
  value,
  onDismiss,
}: {
  label: string;
  value: string;
  onDismiss: () => void;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-4 p-4 bg-amber-500/10 border border-amber-500/30 rounded-lg">
      <p className="text-sm font-semibold text-amber-300 mb-2">{label}</p>
      <p className="text-xs text-amber-200/80 mb-3">
        This value is shown once. Copy it now — it cannot be retrieved later, only regenerated.
      </p>
      <div className="flex items-center gap-2">
        <code className="flex-1 px-3 py-2 bg-black/30 border border-amber-500/20 rounded text-xs text-amber-100 break-all">
          {value}
        </code>
        <button
          onClick={() => {
            navigator.clipboard.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
          className="px-3 py-2 text-xs bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 rounded transition"
        >
          {copied ? 'Copied!' : 'Copy'}
        </button>
        <button
          onClick={onDismiss}
          className="px-3 py-2 text-xs text-amber-200/70 hover:text-amber-200 transition"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}

export default function IntegrationsPage() {
  const { isLoading: contextLoading } = useDashboard();

  const [isLoading, setIsLoading] = useState(true);
  const [hygraph, setHygraph] = useState<HygraphStatus | null>(null);
  const [jira, setJira] = useState<JiraStatus | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Hygraph form
  const [hygraphOpen, setHygraphOpen] = useState(false);
  const [hygraphForm, setHygraphForm] = useState({ endpoint: '', token: '' });
  const [hygraphSaving, setHygraphSaving] = useState(false);
  const [hygraphSecret, setHygraphSecret] = useState<string | null>(null);

  // Jira form
  const [jiraOpen, setJiraOpen] = useState(false);
  const [jiraForm, setJiraForm] = useState({
    jiraUrl: '',
    email: '',
    apiToken: '',
    serviceDeskId: '',
    requestTypeId: '',
    projectKey: '',
  });
  const [jiraValidating, setJiraValidating] = useState(false);
  const [jiraValidated, setJiraValidated] = useState(false);
  const [jiraSaving, setJiraSaving] = useState(false);
  const [serviceDesks, setServiceDesks] = useState<ServiceDesk[]>([]);
  const [loadingServiceDesks, setLoadingServiceDesks] = useState(false);

  const fetchStatuses = useCallback(async () => {
    try {
      const [hRes, jRes] = await Promise.all([
        fetch('/api/dashboard/integrations/hygraph'),
        fetch('/api/dashboard/integrations/jira'),
      ]);
      if (hRes.ok) setHygraph(await hRes.json());
      if (jRes.ok) setJira(await jRes.json());
    } catch {
      setError('Failed to load integration statuses');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatuses();
  }, [fetchStatuses]);

  // ==========================================
  // Hygraph actions
  // ==========================================

  const saveHygraph = async () => {
    setHygraphSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const csrf = await getCsrf();
      const res = await fetch('/api/dashboard/integrations/hygraph', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        body: JSON.stringify(hygraphForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save');
      setSuccess('Hygraph connected');
      setHygraphOpen(false);
      setHygraphForm({ endpoint: '', token: '' });
      if (data.webhookSecret) setHygraphSecret(data.webhookSecret);
      fetchStatuses();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save');
    } finally {
      setHygraphSaving(false);
    }
  };

  const regenerateHygraphSecret = async () => {
    if (!confirm('Regenerate the webhook secret? Hygraph webhooks will break until you update the secret there.')) return;
    setError(null);
    try {
      const csrf = await getCsrf();
      const res = await fetch('/api/dashboard/integrations/hygraph', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed');
      setHygraphSecret(data.webhookSecret);
      fetchStatuses();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    }
  };

  const disconnectHygraph = async () => {
    if (!confirm('Disconnect Hygraph? Cached CMS content will stop updating.')) return;
    setError(null);
    try {
      const csrf = await getCsrf();
      const res = await fetch('/api/dashboard/integrations/hygraph', {
        method: 'DELETE',
        headers: { 'X-CSRF-Token': csrf },
      });
      if (!res.ok) throw new Error('Failed to disconnect');
      setSuccess('Hygraph disconnected');
      fetchStatuses();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    }
  };

  // ==========================================
  // Jira actions
  // ==========================================

  const validateJira = async (): Promise<boolean> => {
    setJiraValidating(true);
    setError(null);
    try {
      const csrf = await getCsrf();
      const res = await fetch('/api/dashboard/integrations/jira/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        body: JSON.stringify({
          jiraUrl: jiraForm.jiraUrl,
          email: jiraForm.email,
          apiToken: jiraForm.apiToken,
        }),
      });
      const data = await res.json();
      if (!data.valid) {
        setError(data.error || 'Invalid credentials');
        return false;
      }
      setJiraValidated(true);
      return true;
    } catch {
      setError('Validation failed');
      return false;
    } finally {
      setJiraValidating(false);
    }
  };

  const loadServiceDesks = async () => {
    setLoadingServiceDesks(true);
    try {
      // Persist creds first so service-desks endpoint can use them
      const csrf = await getCsrf();
      await fetch('/api/dashboard/integrations/jira', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        body: JSON.stringify(jiraForm),
      });
      const res = await fetch('/api/dashboard/integrations/jira/service-desks');
      const data = await res.json();
      if (res.ok) setServiceDesks(data.serviceDesks || []);
    } catch {
      // ignore — dropdown just won't populate
    } finally {
      setLoadingServiceDesks(false);
    }
  };

  const saveJira = async () => {
    setJiraSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const csrf = await getCsrf();
      const res = await fetch('/api/dashboard/integrations/jira', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        body: JSON.stringify(jiraForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save');
      setSuccess('Jira connected');
      setJiraOpen(false);
      setJiraValidated(false);
      setServiceDesks([]);
      setJiraForm({
        jiraUrl: '',
        email: '',
        apiToken: '',
        serviceDeskId: '',
        requestTypeId: '',
        projectKey: '',
      });
      fetchStatuses();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save');
    } finally {
      setJiraSaving(false);
    }
  };

  const disconnectJira = async () => {
    if (!confirm('Disconnect Jira? New tickets will no longer be routed.')) return;
    setError(null);
    try {
      const csrf = await getCsrf();
      const res = await fetch('/api/dashboard/integrations/jira', {
        method: 'DELETE',
        headers: { 'X-CSRF-Token': csrf },
      });
      if (!res.ok) throw new Error('Failed to disconnect');
      setSuccess('Jira disconnected');
      fetchStatuses();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    }
  };

  if (isLoading || contextLoading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 w-48 bg-[var(--bg-tertiary)] rounded" />
        <div className="h-4 w-96 bg-[var(--bg-tertiary)] rounded" />
        <div className="mt-8 space-y-4">
          <div className="h-32 bg-[var(--bg-tertiary)] rounded-xl" />
          <div className="h-32 bg-[var(--bg-tertiary)] rounded-xl" />
        </div>
      </div>
    );
  }

  const selectedSd = serviceDesks.find(
    (sd) => sd.id === jiraForm.serviceDeskId
  );

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1 text-[var(--text-primary)]">
        Integrations
      </h1>
      <p className="text-[var(--text-secondary)] text-sm mb-6">
        Connect your content (Hygraph) and ticketing (Jira Service Desk) providers.
      </p>

      {error && <ErrorBanner text={error} />}
      {success && <SuccessBanner text={success} />}

      <SetupGuide title="Vercel database checklist">
        <ul className="list-disc pl-5 space-y-1">
          <li><code>DATABASE_URL</code> should be the pooled Prisma Postgres URL.</li>
          <li>Keep the direct URL from Prisma as <code>DIRECT_DATABASE_URL</code>, <code>DIRECT_PRISMA_DATABASE_URL</code>, or <code>DIRECT_POSTGRES_URL</code>.</li>
          <li>Use <code>npm run vercel-build</code> as the Vercel build command so migrations run before deploy.</li>
          <li>After changing Vercel env vars, redeploy before saving secrets here.</li>
          <li><code>ENCRYPTION_KEY</code> must be a stable 64-character hex string. Changing it makes stored secrets unreadable.</li>
        </ul>
      </SetupGuide>

      {/* ============ HYGRAPH ============ */}
      <FloatingPanel className="mb-4">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Hygraph CMS
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              Drives articles, services, landing page and ticket categories.
            </p>
          </div>
          <div>
            {hygraph?.configured ? (
              <span className="px-2 py-1 text-xs bg-green-500/20 text-green-300 rounded">
                Connected
              </span>
            ) : (
              <span className="px-2 py-1 text-xs bg-[var(--bg-tertiary)] text-[var(--text-muted)] rounded">
                Not connected
              </span>
            )}
          </div>
        </div>

        {hygraph?.managedByEnv && (
          <p className="text-xs text-[var(--text-muted)] mb-4">
            Currently sourced from <code>HYGRAPH_ENDPOINT</code> / <code>HYGRAPH_TOKEN</code> env vars. Saving here overrides those.
          </p>
        )}

        <SetupGuide title="Hygraph setup guide">
          <ol className="list-decimal pl-5 space-y-1">
            <li>In Hygraph, open Project Settings, then API Access.</li>
            <li>Copy the Content API endpoint for the environment you publish to, usually <code>master</code>.</li>
            <li>If the API is private, create a Permanent Auth Token with read access to published content.</li>
            <li>Save the endpoint and token here. The app will reveal a webhook secret once.</li>
            <li>In Hygraph Webhooks, create a webhook pointed at the Webhook URL shown here.</li>
            <li>Configure Hygraph webhook signing with the revealed secret. This app verifies the <code>gcms-signature</code> header.</li>
            <li>Enable publish, unpublish, update, and delete events for the content models you want to refresh.</li>
          </ol>
        </SetupGuide>

        {hygraph?.configured && !hygraphOpen && (
          <div className="space-y-3">
            <div className="text-sm">
              <p className="text-[var(--text-secondary)]">
                <span className="text-[var(--text-muted)]">Endpoint:</span>{' '}
                <code className="text-xs break-all">{hygraph.endpoint}</code>
              </p>
              {hygraph.webhookUrl && (
                <p className="text-[var(--text-secondary)] mt-2">
                  <span className="text-[var(--text-muted)]">Webhook URL:</span>{' '}
                  <code className="text-xs break-all">{hygraph.webhookUrl}</code>
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2 pt-3 border-t border-white/[0.06]">
              <button
                onClick={() => setHygraphOpen(true)}
                className="px-3 py-1.5 text-sm bg-[var(--bg-tertiary)] hover:bg-white/5 text-[var(--text-primary)] rounded-lg transition"
              >
                Update credentials
              </button>
              {hygraph.hasWebhookSecret && (
                <button
                  onClick={regenerateHygraphSecret}
                  className="px-3 py-1.5 text-sm bg-[var(--bg-tertiary)] hover:bg-white/5 text-[var(--text-primary)] rounded-lg transition"
                >
                  Regenerate webhook secret
                </button>
              )}
              <button
                onClick={disconnectHygraph}
                className="px-3 py-1.5 text-sm text-red-300 hover:bg-red-500/10 rounded-lg transition"
              >
                Disconnect
              </button>
            </div>
          </div>
        )}

        {hygraphSecret && (
          <SecretReveal
            label="Your Hygraph webhook secret"
            value={hygraphSecret}
            onDismiss={() => setHygraphSecret(null)}
          />
        )}

        {!hygraph?.configured && !hygraphOpen && (
          <button
            onClick={() => setHygraphOpen(true)}
            className="px-4 py-2 text-sm bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white rounded-lg transition"
          >
            Connect Hygraph
          </button>
        )}

        {hygraphOpen && (
          <div className="space-y-4 pt-4 border-t border-white/[0.06]">
            <div>
              <label className="block text-sm text-[var(--text-secondary)] mb-1">
                Content API endpoint
              </label>
              <input
                type="text"
                value={hygraphForm.endpoint}
                onChange={(e) =>
                  setHygraphForm((f) => ({ ...f, endpoint: e.target.value }))
                }
                placeholder="https://api-eu-central-1.hygraph.com/v2/.../master"
                className="w-full px-3 py-2 bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-lg text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
            </div>
            <div>
              <label className="block text-sm text-[var(--text-secondary)] mb-1">
                Permanent auth token <span className="text-[var(--text-muted)]">(optional for public API)</span>
              </label>
              <input
                type="password"
                value={hygraphForm.token}
                onChange={(e) =>
                  setHygraphForm((f) => ({ ...f, token: e.target.value }))
                }
                placeholder="eyJhbGciOi…"
                className="w-full px-3 py-2 bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-lg text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={saveHygraph}
                disabled={hygraphSaving || !hygraphForm.endpoint}
                className="px-4 py-2 text-sm bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] disabled:opacity-50 text-white rounded-lg transition"
              >
                {hygraphSaving ? 'Saving…' : 'Save'}
              </button>
              <button
                onClick={() => {
                  setHygraphOpen(false);
                  setHygraphForm({ endpoint: '', token: '' });
                  setError(null);
                }}
                className="px-4 py-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-lg transition"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </FloatingPanel>

      {/* ============ JIRA ============ */}
      <FloatingPanel>
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Jira Service Desk
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              Ticket submissions are filed as Jira service requests.
            </p>
          </div>
          <div>
            {jira?.configured ? (
              <span className="px-2 py-1 text-xs bg-green-500/20 text-green-300 rounded">
                Connected
              </span>
            ) : (
              <span className="px-2 py-1 text-xs bg-[var(--bg-tertiary)] text-[var(--text-muted)] rounded">
                Not connected
              </span>
            )}
          </div>
        </div>

        {jira?.managedByEnv && (
          <p className="text-xs text-[var(--text-muted)] mb-4">
            Currently sourced from <code>JIRA_*</code> env vars. Saving here overrides those.
          </p>
        )}

        <SetupGuide title="Jira setup guide">
          <ol className="list-decimal pl-5 space-y-1">
            <li>Use an Atlassian account that has access to the target Jira Service Management project.</li>
            <li>Create an API token from Atlassian account security settings.</li>
            <li>Enter only the Jira site domain, for example <code>yourcompany.atlassian.net</code>.</li>
            <li>Enter the Atlassian email and API token, then test the connection.</li>
            <li>Pick the service desk and request type that should receive portal tickets.</li>
            <li>If service desks do not load, confirm the Jira account can browse the service project and use Jira Service Management APIs.</li>
          </ol>
        </SetupGuide>

        {jira?.configured && !jiraOpen && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
              <p className="text-[var(--text-secondary)]">
                <span className="text-[var(--text-muted)]">Domain:</span>{' '}
                <code className="text-xs">{jira.domain}</code>
              </p>
              <p className="text-[var(--text-secondary)]">
                <span className="text-[var(--text-muted)]">Email:</span>{' '}
                <code className="text-xs">{jira.email}</code>
              </p>
              {jira.serviceDeskId && (
                <p className="text-[var(--text-secondary)]">
                  <span className="text-[var(--text-muted)]">Service Desk ID:</span>{' '}
                  <code className="text-xs">{jira.serviceDeskId}</code>
                </p>
              )}
              {jira.requestTypeId && (
                <p className="text-[var(--text-secondary)]">
                  <span className="text-[var(--text-muted)]">Request Type ID:</span>{' '}
                  <code className="text-xs">{jira.requestTypeId}</code>
                </p>
              )}
              {jira.projectKey && (
                <p className="text-[var(--text-secondary)]">
                  <span className="text-[var(--text-muted)]">Project Key:</span>{' '}
                  <code className="text-xs">{jira.projectKey}</code>
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2 pt-3 border-t border-white/[0.06]">
              <button
                onClick={() => {
                  setJiraForm({
                    jiraUrl: jira.domain || '',
                    email: jira.email || '',
                    apiToken: '',
                    serviceDeskId: jira.serviceDeskId || '',
                    requestTypeId: jira.requestTypeId || '',
                    projectKey: jira.projectKey || '',
                  });
                  setJiraOpen(true);
                }}
                className="px-3 py-1.5 text-sm bg-[var(--bg-tertiary)] hover:bg-white/5 text-[var(--text-primary)] rounded-lg transition"
              >
                Update credentials
              </button>
              <button
                onClick={disconnectJira}
                className="px-3 py-1.5 text-sm text-red-300 hover:bg-red-500/10 rounded-lg transition"
              >
                Disconnect
              </button>
            </div>
          </div>
        )}

        {!jira?.configured && !jiraOpen && (
          <button
            onClick={() => setJiraOpen(true)}
            className="px-4 py-2 text-sm bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white rounded-lg transition"
          >
            Connect Jira
          </button>
        )}

        {jiraOpen && (
          <div className="space-y-4 pt-4 border-t border-white/[0.06]">
            <div>
              <label className="block text-sm text-[var(--text-secondary)] mb-1">
                Jira URL
              </label>
              <input
                type="text"
                value={jiraForm.jiraUrl}
                onChange={(e) => {
                  setJiraForm((f) => ({ ...f, jiraUrl: e.target.value }));
                  setJiraValidated(false);
                }}
                placeholder="yoursite.atlassian.net"
                className="w-full px-3 py-2 bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-lg text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
            </div>
            <div>
              <label className="block text-sm text-[var(--text-secondary)] mb-1">
                Email
              </label>
              <input
                type="email"
                value={jiraForm.email}
                onChange={(e) => {
                  setJiraForm((f) => ({ ...f, email: e.target.value }));
                  setJiraValidated(false);
                }}
                placeholder="you@example.com"
                className="w-full px-3 py-2 bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-lg text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
            </div>
            <div>
              <label className="block text-sm text-[var(--text-secondary)] mb-1">
                API token{' '}
                <a
                  href="https://id.atlassian.com/manage-profile/security/api-tokens"
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-[var(--accent-primary)] hover:underline"
                >
                  Create one →
                </a>
              </label>
              <input
                type="password"
                value={jiraForm.apiToken}
                onChange={(e) => {
                  setJiraForm((f) => ({ ...f, apiToken: e.target.value }));
                  setJiraValidated(false);
                }}
                placeholder="ATATT3xFfG…"
                className="w-full px-3 py-2 bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-lg text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
            </div>

            {!jiraValidated && (
              <button
                onClick={async () => {
                  const ok = await validateJira();
                  if (ok) await loadServiceDesks();
                }}
                disabled={
                  jiraValidating ||
                  !jiraForm.jiraUrl ||
                  !jiraForm.email ||
                  !jiraForm.apiToken
                }
                className="px-4 py-2 text-sm bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] disabled:opacity-50 text-white rounded-lg transition"
              >
                {jiraValidating ? 'Testing…' : 'Test connection'}
              </button>
            )}

            {jiraValidated && (
              <>
                <SuccessBanner text="Connection verified. Pick a service desk to route tickets to." />

                <div>
                  <label className="block text-sm text-[var(--text-secondary)] mb-1">
                    Service desk
                  </label>
                  {loadingServiceDesks ? (
                    <p className="text-xs text-[var(--text-muted)]">Loading…</p>
                  ) : (
                    <select
                      value={jiraForm.serviceDeskId}
                      onChange={(e) => {
                        const sd = serviceDesks.find((s) => s.id === e.target.value);
                        setJiraForm((f) => ({
                          ...f,
                          serviceDeskId: e.target.value,
                          projectKey: sd?.projectKey || '',
                          requestTypeId: '',
                        }));
                      }}
                      className="w-full px-3 py-2 bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-lg text-sm text-[var(--text-primary)]"
                    >
                      <option value="">Select a service desk…</option>
                      {serviceDesks.map((sd) => (
                        <option key={sd.id} value={sd.id}>
                          {sd.projectName} ({sd.projectKey})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {selectedSd && (
                  <div>
                    <label className="block text-sm text-[var(--text-secondary)] mb-1">
                      Request type
                    </label>
                    <select
                      value={jiraForm.requestTypeId}
                      onChange={(e) =>
                        setJiraForm((f) => ({ ...f, requestTypeId: e.target.value }))
                      }
                      className="w-full px-3 py-2 bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-lg text-sm text-[var(--text-primary)]"
                    >
                      <option value="">Default (first available)</option>
                      {selectedSd.requestTypes.map((rt) => (
                        <option key={rt.id} value={rt.id}>
                          {rt.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex gap-2">
                  <button
                    onClick={saveJira}
                    disabled={jiraSaving || !jiraForm.serviceDeskId}
                    className="px-4 py-2 text-sm bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] disabled:opacity-50 text-white rounded-lg transition"
                  >
                    {jiraSaving ? 'Saving…' : 'Save integration'}
                  </button>
                  <button
                    onClick={() => {
                      setJiraOpen(false);
                      setJiraValidated(false);
                      setServiceDesks([]);
                      setError(null);
                    }}
                    className="px-4 py-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-lg transition"
                  >
                    Cancel
                  </button>
                </div>
              </>
            )}

            {!jiraValidated && (
              <button
                onClick={() => {
                  setJiraOpen(false);
                  setError(null);
                }}
                className="ml-2 px-4 py-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-lg transition"
              >
                Cancel
              </button>
            )}
          </div>
        )}
      </FloatingPanel>
    </div>
  );
}
