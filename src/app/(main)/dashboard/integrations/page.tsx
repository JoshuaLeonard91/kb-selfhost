'use client';

/**
 * Integrations Dashboard (self-host)
 *
 * Configure Hygraph CMS and Jira Service Desk credentials.
 * Both are stored encrypted in the singleton AppSettings row.
 */

import { useEffect, useState, useCallback } from 'react';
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
  authMode: string | null;
  cloudUrl: string | null;
  serviceDeskId: string | null;
  requestTypeId: string | null;
  projectKey: string | null;
  projectId: string | null;
  connectedAt: string | null;
}

interface JiraProject {
  id: string;
  key: string;
  name: string;
  style: string;
}

interface JiraRequestType {
  id: string;
  name: string;
  description: string;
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

  // Jira project/request-type selection (after OAuth connect)
  const [jiraProjects, setJiraProjects] = useState<JiraProject[] | null>(null);
  const [loadingJiraProjects, setLoadingJiraProjects] = useState(false);
  const [jiraRequestTypes, setJiraRequestTypes] = useState<JiraRequestType[] | null>(null);
  const [jiraSelectedProjectKey, setJiraSelectedProjectKey] = useState<string | null>(null);
  const [jiraSelectedServiceDeskId, setJiraSelectedServiceDeskId] = useState<string | null>(null);
  const [jiraSelectedRequestTypeId, setJiraSelectedRequestTypeId] = useState<string | null>(null);
  const [jiraSavingSelection, setJiraSavingSelection] = useState(false);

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

  // Surface OAuth callback outcomes via ?jira=connected / ?jira_error=...
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const connected = params.get('jira');
    const jiraError = params.get('jira_error');
    if (connected === 'connected') {
      setSuccess('Jira connected. Pick a project to route tickets to.');
    } else if (jiraError) {
      setError(jiraError);
    }
    if (connected || jiraError) {
      const clean = window.location.pathname;
      window.history.replaceState({}, '', clean);
    }
  }, []);

  // When Jira is connected but no project picked yet, fetch the project list.
  useEffect(() => {
    if (!jira?.configured) return;
    if (jira.projectKey) return;
    if (jiraProjects !== null) return;
    (async () => {
      setLoadingJiraProjects(true);
      try {
        const res = await fetch('/api/dashboard/integrations/jira/projects');
        const data = await res.json();
        if (res.ok) setJiraProjects(data.projects || []);
        else setError(data.error || 'Failed to load Jira projects');
      } catch {
        setError('Failed to load Jira projects');
      } finally {
        setLoadingJiraProjects(false);
      }
    })();
  }, [jira, jiraProjects]);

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
  // Jira actions (OAuth flow)
  // ==========================================

  const connectJira = () => {
    window.location.href = '/api/auth/atlassian';
  };

  const loadRequestTypes = async (projectKey: string) => {
    setJiraRequestTypes(null);
    setJiraSelectedServiceDeskId(null);
    try {
      const res = await fetch(
        `/api/dashboard/integrations/jira/projects/${encodeURIComponent(projectKey)}`
      );
      const data = await res.json();
      if (res.ok) {
        setJiraRequestTypes(data.requestTypes || []);
        setJiraSelectedServiceDeskId(data.serviceDeskId || null);
      } else {
        setError(data.error || 'Failed to load request types');
      }
    } catch {
      setError('Failed to load request types');
    }
  };

  const saveJiraSelection = async () => {
    if (!jiraSelectedProjectKey || !jiraSelectedServiceDeskId) return;
    const project = jiraProjects?.find((p) => p.key === jiraSelectedProjectKey);
    setJiraSavingSelection(true);
    setError(null);
    setSuccess(null);
    try {
      const csrf = await getCsrf();
      const res = await fetch('/api/dashboard/integrations/jira', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        body: JSON.stringify({
          projectKey: jiraSelectedProjectKey,
          projectId: project?.id || null,
          serviceDeskId: jiraSelectedServiceDeskId,
          requestTypeId: jiraSelectedRequestTypeId || null,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to save selection');
      }
      setSuccess('Jira project saved');
      setJiraProjects(null);
      setJiraRequestTypes(null);
      setJiraSelectedProjectKey(null);
      setJiraSelectedServiceDeskId(null);
      setJiraSelectedRequestTypeId(null);
      fetchStatuses();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save selection');
    } finally {
      setJiraSavingSelection(false);
    }
  };

  const changeJiraProject = () => {
    setJiraProjects(null);
    setJiraRequestTypes(null);
    setJiraSelectedProjectKey(null);
    setJiraSelectedServiceDeskId(null);
    setJiraSelectedRequestTypeId(null);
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
      setJiraProjects(null);
      setJiraRequestTypes(null);
      setJiraSelectedProjectKey(null);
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

  const projectPicked = jira?.configured && jira.projectKey;
  const pickingProject = jira?.configured && !jira.projectKey;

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
              Ticket submissions are filed as Jira service requests via Atlassian OAuth.
            </p>
          </div>
          <div>
            {projectPicked ? (
              <span className="px-2 py-1 text-xs bg-green-500/20 text-green-300 rounded">
                Connected
              </span>
            ) : pickingProject ? (
              <span className="px-2 py-1 text-xs bg-amber-500/20 text-amber-300 rounded">
                Pick a project
              </span>
            ) : (
              <span className="px-2 py-1 text-xs bg-[var(--bg-tertiary)] text-[var(--text-muted)] rounded">
                Not connected
              </span>
            )}
          </div>
        </div>

        {/* Not connected — show connect button */}
        {!jira?.configured && (
          <button
            onClick={connectJira}
            className="px-4 py-2 text-sm bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white rounded-lg transition"
          >
            Connect to Jira
          </button>
        )}

        {/* Connected, project already picked — show summary */}
        {projectPicked && jira && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
              <p className="text-[var(--text-secondary)]">
                <span className="text-[var(--text-muted)]">Site:</span>{' '}
                <code className="text-xs">{jira.cloudUrl}</code>
              </p>
              <p className="text-[var(--text-secondary)]">
                <span className="text-[var(--text-muted)]">Project:</span>{' '}
                <code className="text-xs">{jira.projectKey}</code>
              </p>
              {jira.requestTypeId && (
                <p className="text-[var(--text-secondary)]">
                  <span className="text-[var(--text-muted)]">Request Type ID:</span>{' '}
                  <code className="text-xs">{jira.requestTypeId}</code>
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2 pt-3 border-t border-white/[0.06]">
              <button
                onClick={changeJiraProject}
                className="px-3 py-1.5 text-sm bg-[var(--bg-tertiary)] hover:bg-white/5 text-[var(--text-primary)] rounded-lg transition"
              >
                Change project
              </button>
              <button
                onClick={connectJira}
                className="px-3 py-1.5 text-sm bg-[var(--bg-tertiary)] hover:bg-white/5 text-[var(--text-primary)] rounded-lg transition"
              >
                Reconnect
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

        {/* Connected, no project yet — project picker */}
        {(pickingProject || (projectPicked && jiraProjects !== null)) && (
          <div className="space-y-4 pt-4 border-t border-white/[0.06]">
            <p className="text-sm text-[var(--text-secondary)]">
              Connected to <code className="text-xs">{jira?.cloudUrl}</code>. Pick the Service Management project to route tickets to.
            </p>

            <div>
              <label className="block text-sm text-[var(--text-secondary)] mb-1">
                Project
              </label>
              {loadingJiraProjects ? (
                <p className="text-xs text-[var(--text-muted)]">Loading projects…</p>
              ) : jiraProjects && jiraProjects.length > 0 ? (
                <select
                  value={jiraSelectedProjectKey || ''}
                  onChange={(e) => {
                    const key = e.target.value;
                    setJiraSelectedProjectKey(key || null);
                    setJiraSelectedRequestTypeId(null);
                    if (key) loadRequestTypes(key);
                    else {
                      setJiraRequestTypes(null);
                      setJiraSelectedServiceDeskId(null);
                    }
                  }}
                  className="w-full px-3 py-2 bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-lg text-sm text-[var(--text-primary)]"
                >
                  <option value="">Select a project…</option>
                  {jiraProjects.map((p) => (
                    <option key={p.id} value={p.key}>
                      {p.name} ({p.key})
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">
                  No Service Management projects found. Make sure you granted access to one during the OAuth flow.
                </p>
              )}
            </div>

            {jiraSelectedProjectKey && jiraRequestTypes && (
              <div>
                <label className="block text-sm text-[var(--text-secondary)] mb-1">
                  Request type
                </label>
                <select
                  value={jiraSelectedRequestTypeId || ''}
                  onChange={(e) =>
                    setJiraSelectedRequestTypeId(e.target.value || null)
                  }
                  className="w-full px-3 py-2 bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-lg text-sm text-[var(--text-primary)]"
                >
                  <option value="">Default (first available)</option>
                  {jiraRequestTypes.map((rt) => (
                    <option key={rt.id} value={rt.id}>
                      {rt.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex gap-2">
              <button
                onClick={saveJiraSelection}
                disabled={
                  jiraSavingSelection ||
                  !jiraSelectedProjectKey ||
                  !jiraSelectedServiceDeskId
                }
                className="px-4 py-2 text-sm bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] disabled:opacity-50 text-white rounded-lg transition"
              >
                {jiraSavingSelection ? 'Saving…' : 'Save project'}
              </button>
              {projectPicked && (
                <button
                  onClick={() => {
                    setJiraProjects(null);
                    setJiraRequestTypes(null);
                    setJiraSelectedProjectKey(null);
                    setJiraSelectedServiceDeskId(null);
                    setJiraSelectedRequestTypeId(null);
                    fetchStatuses();
                  }}
                  className="px-4 py-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-lg transition"
                >
                  Cancel
                </button>
              )}
              <button
                onClick={disconnectJira}
                className="ml-auto px-3 py-2 text-sm text-red-300 hover:bg-red-500/10 rounded-lg transition"
              >
                Disconnect
              </button>
            </div>
          </div>
        )}
      </FloatingPanel>
    </div>
  );
}
