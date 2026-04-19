'use client';

/**
 * Integrations Page
 *
 * Configure third-party integrations:
 * - Hygraph CMS (endpoint + token)
 * - Jira Service Desk (URL + email + token)
 *
 * Credentials are encrypted before storage and never displayed back.
 */

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { useDashboard } from '@/components/dashboard/DashboardContext';
import { FloatingPanel } from '@/components/dashboard/FloatingPanel';

interface IntegrationStatus {
  configured: boolean;
  hasTenant: boolean;
  connectedAt?: string;
  webhookUrl?: string;
  hasWebhookSecret?: boolean;
  readOnly?: boolean;
}

interface JiraStatus extends IntegrationStatus {
  authMode?: string;
  cloudUrl?: string;
  projectKey?: string;
  projectId?: string;
  serviceDeskId?: string;
  requestTypeId?: string;
  automationRuleCreated?: boolean;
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

export default function IntegrationsPage() {
  const searchParams = useSearchParams();
  const { isLoading: contextLoading } = useDashboard();

  const [isLoading, setIsLoading] = useState(true);

  const [hygraphStatus, setHygraphStatus] = useState<IntegrationStatus | null>(null);
  const [jiraStatus, setJiraStatus] = useState<JiraStatus | null>(null);

  const readOnly = hygraphStatus?.readOnly || jiraStatus?.readOnly || false;

  const [hygraphForm, setHygraphForm] = useState({ endpoint: '', token: '' });
  const [jiraForm, setJiraForm] = useState({ jiraUrl: '', email: '', apiToken: '', serviceDeskId: '', projectKey: '' });

  const [jiraProjects, setJiraProjects] = useState<JiraProject[]>([]);
  const [jiraRequestTypes, setJiraRequestTypes] = useState<JiraRequestType[]>([]);
  const [selectedProject, setSelectedProject] = useState<JiraProject | null>(null);
  const [selectedServiceDeskId, setSelectedServiceDeskId] = useState('');
  const [selectedRequestType, setSelectedRequestType] = useState('');
  const [isLoadingProjects, setIsLoadingProjects] = useState(false);
  const [isLoadingRequestTypes, setIsLoadingRequestTypes] = useState(false);
  const [isSavingProject, setIsSavingProject] = useState(false);
  const [automationForm, setAutomationForm] = useState({ email: '', apiToken: '' });
  const [isCreatingRule, setIsCreatingRule] = useState(false);

  const [activeForm, setActiveForm] = useState<'hygraph' | 'jira' | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);
  const [isRegenerating, setIsRegenerating] = useState(false);

  const fetchStatuses = async () => {
    try {
      const [hygraphRes, jiraRes] = await Promise.all([
        fetch('/api/dashboard/integrations/hygraph'),
        fetch('/api/dashboard/integrations/jira'),
      ]);

      const [hygraphData, jiraData] = await Promise.all([
        hygraphRes.json(),
        jiraRes.json(),
      ]);

      setHygraphStatus(hygraphData);
      setJiraStatus(jiraData);
    } catch {
      setError('Failed to load integration statuses');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStatuses();
  }, []);

  const getCsrfToken = async (): Promise<string> => {
    const res = await fetch('/api/auth/session');
    const data = await res.json();
    return data.csrf;
  };

  const validateHygraph = async (): Promise<boolean> => {
    setIsValidating(true);
    setError(null);

    try {
      const csrf = await getCsrfToken();
      const res = await fetch('/api/dashboard/integrations/hygraph/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        body: JSON.stringify(hygraphForm),
      });

      const data = await res.json();

      if (!data.valid) {
        setError(data.error || 'Invalid credentials');
        return false;
      }

      setSuccess('Connection successful!');
      return true;
    } catch {
      setError('Validation failed');
      return false;
    } finally {
      setIsValidating(false);
    }
  };

  const saveHygraph = async () => {
    setIsSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const isValid = await validateHygraph();
      if (!isValid) {
        setIsSaving(false);
        return;
      }

      const csrf = await getCsrfToken();
      const res = await fetch('/api/dashboard/integrations/hygraph', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        body: JSON.stringify(hygraphForm),
      });

      const data = await res.json();

      if (!data.success) {
        setError(data.error || 'Failed to save');
        return;
      }

      if (data.webhookSecret) {
        setRevealedSecret(data.webhookSecret);
      }

      setSuccess('Hygraph connected successfully!');
      setActiveForm(null);
      setHygraphForm({ endpoint: '', token: '' });
      fetchStatuses();
    } catch {
      setError('Failed to save configuration');
    } finally {
      setIsSaving(false);
    }
  };

  const validateJira = async (): Promise<boolean> => {
    setIsValidating(true);
    setError(null);

    try {
      const csrf = await getCsrfToken();
      const res = await fetch('/api/dashboard/integrations/jira/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        body: JSON.stringify(jiraForm),
      });

      const data = await res.json();

      if (!data.valid) {
        setError(data.error || 'Invalid credentials');
        return false;
      }

      setSuccess('Connection successful!');
      return true;
    } catch {
      setError('Validation failed');
      return false;
    } finally {
      setIsValidating(false);
    }
  };

  const saveJira = async () => {
    setIsSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const isValid = await validateJira();
      if (!isValid) {
        setIsSaving(false);
        return;
      }

      const csrf = await getCsrfToken();
      const res = await fetch('/api/dashboard/integrations/jira', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        body: JSON.stringify(jiraForm),
      });

      const data = await res.json();

      if (!data.success) {
        setError(data.error || 'Failed to save');
        return;
      }

      setSuccess('Jira connected successfully!');
      setActiveForm(null);
      setJiraForm({ jiraUrl: '', email: '', apiToken: '', serviceDeskId: '', projectKey: '' });
      fetchStatuses();
    } catch {
      setError('Failed to save configuration');
    } finally {
      setIsSaving(false);
    }
  };

  const deleteIntegration = async (type: 'hygraph' | 'jira') => {
    setIsDeleting(type);
    setError(null);

    try {
      const csrf = await getCsrfToken();
      const res = await fetch(`/api/dashboard/integrations/${type}`, {
        method: 'DELETE',
        headers: { 'X-CSRF-Token': csrf },
      });

      const data = await res.json();

      if (!data.success) {
        setError(data.error || 'Failed to disconnect');
        return;
      }

      const names: Record<string, string> = { hygraph: 'Hygraph', jira: 'Jira' };
      setSuccess(`${names[type]} disconnected`);
      fetchStatuses();
    } catch {
      setError('Failed to disconnect');
    } finally {
      setIsDeleting(null);
    }
  };

  useEffect(() => {
    if (searchParams.get('jira') === 'connected') {
      setSuccess('Jira connected via Atlassian OAuth!');
      fetchStatuses();
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [searchParams]);

  const getJiraOnboardingStep = useCallback((): number => {
    if (!jiraStatus?.configured) return 0;
    if (jiraStatus.authMode !== 'oauth') return 4;
    if (!jiraStatus.projectKey) return 1;
    if (!jiraStatus.automationRuleCreated) return 2;
    return 3;
  }, [jiraStatus]);

  const fetchJiraProjects = async () => {
    setIsLoadingProjects(true);
    setError(null);
    try {
      const res = await fetch('/api/dashboard/integrations/jira/projects');
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to load projects');
        return;
      }
      setJiraProjects(data.projects || data);
    } catch {
      setError('Failed to load Jira projects');
    } finally {
      setIsLoadingProjects(false);
    }
  };

  const fetchRequestTypes = async (projectKey: string) => {
    setIsLoadingRequestTypes(true);
    setJiraRequestTypes([]);
    setSelectedRequestType('');
    setError(null);
    try {
      const res = await fetch(`/api/dashboard/integrations/jira/projects/${encodeURIComponent(projectKey)}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to load project details');
        return;
      }
      setSelectedServiceDeskId(data.serviceDeskId);
      setJiraRequestTypes(data.requestTypes || []);
    } catch {
      setError('Failed to load project details');
    } finally {
      setIsLoadingRequestTypes(false);
    }
  };

  const saveProjectSelection = async () => {
    if (!selectedProject || !selectedServiceDeskId || !selectedRequestType) return;
    setIsSavingProject(true);
    setError(null);
    try {
      const csrf = await getCsrfToken();
      const res = await fetch('/api/dashboard/integrations/jira/projects/select', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        body: JSON.stringify({
          projectKey: selectedProject.key,
          projectId: selectedProject.id,
          serviceDeskId: selectedServiceDeskId,
          requestTypeId: selectedRequestType,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.error || 'Failed to save project selection');
        return;
      }
      setSuccess('Project configured!');
      fetchStatuses();
    } catch {
      setError('Failed to save project selection');
    } finally {
      setIsSavingProject(false);
    }
  };

  const createAutomationRule = async () => {
    if (!automationForm.email || !automationForm.apiToken) return;
    setIsCreatingRule(true);
    setError(null);
    try {
      const csrf = await getCsrfToken();
      const res = await fetch('/api/dashboard/integrations/jira/automation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        body: JSON.stringify(automationForm),
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.error || 'Failed to create automation rule');
        return;
      }
      setSuccess('Automation rules created! Verify at: Jira → Project Settings → Automation');
      setAutomationForm({ email: '', apiToken: '' });
      fetchStatuses();
    } catch {
      setError('Failed to create automation rule');
    } finally {
      setIsCreatingRule(false);
    }
  };

  useEffect(() => {
    if (getJiraOnboardingStep() === 1 && jiraProjects.length === 0 && !isLoadingProjects) {
      fetchJiraProjects();
    }
  }, [getJiraOnboardingStep, jiraProjects.length, isLoadingProjects]);

  if (isLoading || contextLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-500" />
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1 text-[var(--text-primary)]">Integrations</h1>
      <p className="text-[var(--text-secondary)] text-sm mb-6">Connect third-party services to your portal.</p>

      {success && (
        <div className="mb-6 p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
          <p className="text-green-400 text-sm">{success}</p>
        </div>
      )}

      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      )}

      <div className="space-y-6">
        {/* Hygraph Card */}
        <FloatingPanel noPadding>
          <div className="p-6 flex items-start justify-between">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-purple-500/10 rounded-xl flex items-center justify-center flex-shrink-0">
                <svg className="w-6 h-6 text-purple-400" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-[var(--text-primary)]">Hygraph CMS</h3>
                <p className="text-sm text-[var(--text-secondary)]">Content management for your portal</p>
              </div>
            </div>
            <span className={`px-3 py-1 text-sm rounded-full ${
              hygraphStatus?.configured ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'
            }`}>
              {hygraphStatus?.configured ? 'Connected' : 'Not Connected'}
            </span>
          </div>

          {hygraphStatus?.configured && activeForm !== 'hygraph' && (
            <div className="px-6 pb-6">
              <p className="text-sm text-[var(--text-secondary)] mb-4">
                Connected on {hygraphStatus.connectedAt ? new Date(hygraphStatus.connectedAt).toLocaleDateString() : 'Unknown'}
              </p>

              {hygraphStatus.webhookUrl && (
                <div className="mb-4 p-4 bg-[var(--bg-primary)]/50 rounded-lg border border-white/[0.04]">
                  <h4 className="text-sm font-medium text-[var(--text-primary)] mb-2">Cache Webhook</h4>
                  <p className="text-xs text-[var(--text-muted)] mb-3">
                    Add this webhook in Hygraph to auto-refresh cached content on publish.
                  </p>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs text-[var(--text-muted)] mb-1">Webhook URL</label>
                      <div className="flex gap-2">
                        <input type="text" readOnly value={hygraphStatus.webhookUrl}
                          className="flex-1 px-3 py-2 bg-[var(--bg-secondary)] border border-white/[0.06] rounded-lg text-xs font-mono text-[var(--text-secondary)] select-all" />
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(hygraphStatus.webhookUrl!);
                            setSuccess('Webhook URL copied!');
                            setTimeout(() => setSuccess(null), 2000);
                          }}
                          className="px-3 py-2 bg-[var(--bg-tertiary)] hover:bg-[var(--bg-elevated)] rounded-lg text-xs transition">Copy</button>
                      </div>
                    </div>
                    {hygraphStatus.hasWebhookSecret && !readOnly && (
                      <div>
                        <label className="block text-xs text-[var(--text-muted)] mb-1">Secret Key</label>
                        {revealedSecret ? (
                          <>
                            <div className="flex gap-2 mb-2">
                              <div className="flex-1 px-3 py-2 bg-[var(--bg-secondary)] border border-amber-500/30 rounded-lg text-xs font-mono text-[var(--text-primary)] break-all">
                                {revealedSecret}
                              </div>
                              <button
                                onClick={() => {
                                  navigator.clipboard.writeText(revealedSecret);
                                  setSuccess('Secret key copied!');
                                  setTimeout(() => setSuccess(null), 2000);
                                }}
                                className="px-3 py-2 bg-[var(--bg-tertiary)] hover:bg-[var(--bg-elevated)] rounded-lg text-xs transition flex-shrink-0">Copy</button>
                            </div>
                            <p className="text-xs text-amber-400 mb-2">Copy this secret now — it won&apos;t be shown again.</p>
                            <button onClick={() => setRevealedSecret(null)}
                              className="text-xs text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition">I&apos;ve copied it, dismiss</button>
                          </>
                        ) : (
                          <div className="flex gap-2">
                            <div className="flex-1 px-3 py-2 bg-[var(--bg-secondary)] border border-white/[0.06] rounded-lg text-xs font-mono text-[var(--text-muted)] tracking-widest">
                              ••••••••••••••••••••••••
                            </div>
                            <button
                              onClick={async () => {
                                setIsRegenerating(true);
                                try {
                                  const csrf = await getCsrfToken();
                                  const res = await fetch('/api/dashboard/integrations/hygraph', {
                                    method: 'PATCH',
                                    headers: { 'X-CSRF-Token': csrf },
                                  });
                                  const data = await res.json();
                                  if (data.webhookSecret) {
                                    setRevealedSecret(data.webhookSecret);
                                    setSuccess('New secret generated. Copy it now!');
                                    setTimeout(() => setSuccess(null), 3000);
                                  } else {
                                    setError(data.error || 'Failed to regenerate');
                                    setTimeout(() => setError(null), 3000);
                                  }
                                } catch {
                                  setError('Failed to regenerate secret');
                                  setTimeout(() => setError(null), 3000);
                                } finally {
                                  setIsRegenerating(false);
                                }
                              }}
                              disabled={isRegenerating}
                              className="px-3 py-2 bg-[var(--bg-tertiary)] hover:bg-[var(--bg-elevated)] rounded-lg text-xs transition disabled:opacity-50">
                              {isRegenerating ? 'Generating...' : 'Regenerate'}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <button onClick={() => deleteIntegration('hygraph')} disabled={isDeleting === 'hygraph'}
                className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg text-sm font-medium transition disabled:opacity-50">
                {isDeleting === 'hygraph' ? 'Disconnecting...' : 'Disconnect'}
              </button>
            </div>
          )}

          {!hygraphStatus?.configured && activeForm !== 'hygraph' && !readOnly && (
            <div className="px-6 pb-6">
              <button onClick={() => { setActiveForm('hygraph'); setError(null); setSuccess(null); }}
                className="px-4 py-2 bg-purple-500/20 hover:bg-purple-500/30 text-purple-400 rounded-lg text-sm font-medium transition">
                Connect Hygraph
              </button>
            </div>
          )}

          {activeForm === 'hygraph' && !readOnly && (
            <div className="px-6 pb-6 space-y-4">
              <div>
                <label className="block text-sm text-[var(--text-secondary)] mb-2">Endpoint URL</label>
                <input type="url" value={hygraphForm.endpoint}
                  onChange={(e) => setHygraphForm({ ...hygraphForm, endpoint: e.target.value })}
                  placeholder="https://api-xx.hygraph.com/v2/..."
                  className="w-full px-4 py-3 bg-[var(--bg-primary)] border border-white/[0.06] rounded-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-purple-500/50" />
              </div>
              <div>
                <label className="block text-sm text-[var(--text-secondary)] mb-2">API Token <span className="text-[var(--text-muted)]">(optional)</span></label>
                <input type="password" value={hygraphForm.token}
                  onChange={(e) => setHygraphForm({ ...hygraphForm, token: e.target.value })}
                  placeholder="Leave empty for public Content API"
                  autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
                  className="w-full px-4 py-3 bg-[var(--bg-primary)] border border-white/[0.06] rounded-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-purple-500/50" />
              </div>
              <div className="flex gap-3">
                <button onClick={validateHygraph} disabled={isValidating || !hygraphForm.endpoint}
                  className="px-4 py-2 bg-[var(--bg-tertiary)] hover:bg-[var(--bg-elevated)] rounded-lg text-sm font-medium transition disabled:opacity-50">
                  {isValidating ? 'Testing...' : 'Test Connection'}
                </button>
                <button onClick={saveHygraph} disabled={isSaving || !hygraphForm.endpoint}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-500 rounded-lg text-sm font-medium transition disabled:opacity-50">
                  {isSaving ? 'Saving...' : 'Save'}
                </button>
                <button onClick={() => { setActiveForm(null); setHygraphForm({ endpoint: '', token: '' }); setError(null); }}
                  className="px-4 py-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-sm transition">Cancel</button>
              </div>
            </div>
          )}
        </FloatingPanel>

        {/* Jira Card */}
        <FloatingPanel noPadding>
          <div className="p-6 flex items-start justify-between">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center flex-shrink-0">
                <svg className="w-6 h-6 text-blue-400" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M11.571 11.513H0a5.218 5.218 0 0 0 5.232 5.215h2.13v2.057A5.215 5.215 0 0 0 12.575 24V12.518a1.005 1.005 0 0 0-1.005-1.005zm5.723-5.756H5.736a5.215 5.215 0 0 0 5.215 5.214h2.129v2.058a5.218 5.218 0 0 0 5.215 5.214V6.758a1.001 1.001 0 0 0-1.001-1.001zM23.013 0H11.455a5.215 5.215 0 0 0 5.215 5.215h2.129v2.057A5.215 5.215 0 0 0 24 12.483V1.005A1.005 1.005 0 0 0 23.013 0z" />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-[var(--text-primary)]">Jira Service Desk</h3>
                <p className="text-sm text-[var(--text-secondary)]">Ticket management integration</p>
              </div>
            </div>
            <span className={`px-3 py-1 text-sm rounded-full ${
              jiraStatus?.configured ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'
            }`}>
              {jiraStatus?.configured ? 'Connected' : 'Not Connected'}
            </span>
          </div>

          {!jiraStatus?.configured && !readOnly && (
            <div className="px-6 pb-6 space-y-3">
              <button onClick={() => { window.location.href = '/api/auth/atlassian'; }}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 rounded-lg text-sm font-medium transition">
                Connect with Atlassian
              </button>
              <p className="text-xs text-[var(--text-muted)]">You&apos;ll be redirected to Atlassian to authorize access.</p>

              {activeForm !== 'jira' && (
                <button onClick={() => { setActiveForm('jira'); setError(null); setSuccess(null); }}
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition underline">
                  Or configure manually with API token
                </button>
              )}

              {activeForm === 'jira' && (
                <div className="space-y-4 pt-2 border-t border-white/[0.06]">
                  <div>
                    <label className="block text-sm text-[var(--text-secondary)] mb-2">Jira URL</label>
                    <input type="text" value={jiraForm.jiraUrl}
                      onChange={(e) => setJiraForm({ ...jiraForm, jiraUrl: e.target.value })}
                      placeholder="yoursite.atlassian.net"
                      className="w-full px-4 py-3 bg-[var(--bg-primary)] border border-white/[0.06] rounded-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-blue-500/50" />
                  </div>
                  <div>
                    <label className="block text-sm text-[var(--text-secondary)] mb-2">Email</label>
                    <input type="email" value={jiraForm.email}
                      onChange={(e) => setJiraForm({ ...jiraForm, email: e.target.value })}
                      placeholder="you@example.com"
                      className="w-full px-4 py-3 bg-[var(--bg-primary)] border border-white/[0.06] rounded-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-blue-500/50" />
                  </div>
                  <div>
                    <label className="block text-sm text-[var(--text-secondary)] mb-2">API Token</label>
                    <input type="password" value={jiraForm.apiToken}
                      onChange={(e) => setJiraForm({ ...jiraForm, apiToken: e.target.value })}
                      placeholder="Your Atlassian API token"
                      autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
                      className="w-full px-4 py-3 bg-[var(--bg-primary)] border border-white/[0.06] rounded-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-blue-500/50" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-[var(--text-secondary)] mb-2">Service Desk ID</label>
                      <input type="text" value={jiraForm.serviceDeskId}
                        onChange={(e) => setJiraForm({ ...jiraForm, serviceDeskId: e.target.value })}
                        placeholder="1"
                        className="w-full px-4 py-3 bg-[var(--bg-primary)] border border-white/[0.06] rounded-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-blue-500/50" />
                    </div>
                    <div>
                      <label className="block text-sm text-[var(--text-secondary)] mb-2">Project Key</label>
                      <input type="text" value={jiraForm.projectKey}
                        onChange={(e) => setJiraForm({ ...jiraForm, projectKey: e.target.value })}
                        placeholder="SUPPORT"
                        className="w-full px-4 py-3 bg-[var(--bg-primary)] border border-white/[0.06] rounded-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-blue-500/50" />
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <button onClick={saveJira} disabled={isSaving || !jiraForm.jiraUrl || !jiraForm.email || !jiraForm.apiToken}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm font-medium transition disabled:opacity-50">
                      {isSaving ? 'Saving...' : 'Save'}
                    </button>
                    <button onClick={() => { setActiveForm(null); setJiraForm({ jiraUrl: '', email: '', apiToken: '', serviceDeskId: '', projectKey: '' }); setError(null); }}
                      className="px-4 py-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-sm transition">Cancel</button>
                  </div>
                </div>
              )}
            </div>
          )}

          {jiraStatus?.configured && jiraStatus.authMode === 'oauth' && !jiraStatus.projectKey && !readOnly && (
            <div className="px-6 pb-6 space-y-4">
              <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                Connected to <span className="text-[var(--text-primary)] font-medium">{jiraStatus.cloudUrl || 'Atlassian'}</span>
              </div>

              <div>
                <label className="block text-sm text-[var(--text-secondary)] mb-2">Select a JSM Project</label>
                {isLoadingProjects ? (
                  <div className="flex items-center gap-2 text-sm text-[var(--text-muted)] py-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-blue-500" />
                    Loading projects...
                  </div>
                ) : (
                  <select value={selectedProject?.key || ''}
                    onChange={(e) => {
                      const project = jiraProjects.find(p => p.key === e.target.value);
                      setSelectedProject(project || null);
                      if (project) fetchRequestTypes(project.key);
                    }}
                    className="w-full px-4 py-3 bg-[var(--bg-primary)] border border-white/[0.06] rounded-lg text-[var(--text-primary)] focus:outline-none focus:border-blue-500/50">
                    <option value="">Choose a project...</option>
                    {jiraProjects.map(p => (
                      <option key={p.id} value={p.key}>{p.name} ({p.key})</option>
                    ))}
                  </select>
                )}
              </div>

              {selectedProject && (
                <div>
                  <label className="block text-sm text-[var(--text-secondary)] mb-2">Request Type</label>
                  {isLoadingRequestTypes ? (
                    <div className="flex items-center gap-2 text-sm text-[var(--text-muted)] py-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-blue-500" />
                      Loading request types...
                    </div>
                  ) : (
                    <select value={selectedRequestType}
                      onChange={(e) => setSelectedRequestType(e.target.value)}
                      className="w-full px-4 py-3 bg-[var(--bg-primary)] border border-white/[0.06] rounded-lg text-[var(--text-primary)] focus:outline-none focus:border-blue-500/50">
                      <option value="">Choose a request type...</option>
                      {jiraRequestTypes.map(rt => (
                        <option key={rt.id} value={rt.id}>{rt.name}{rt.description ? ` — ${rt.description}` : ''}</option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {selectedProject && selectedRequestType && (
                <button onClick={saveProjectSelection} disabled={isSavingProject}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm font-medium transition disabled:opacity-50">
                  {isSavingProject ? 'Saving...' : 'Save Project Selection'}
                </button>
              )}
            </div>
          )}

          {jiraStatus?.configured && jiraStatus.authMode === 'oauth' && jiraStatus.projectKey && !jiraStatus.automationRuleCreated && !readOnly && (
            <div className="px-6 pb-6 space-y-4">
              <div className="p-3 bg-blue-500/5 border border-blue-500/10 rounded-lg">
                <p className="text-xs text-[var(--text-secondary)]">
                  <strong>One-time setup:</strong> Enter your Atlassian email and API token to create automation rules.
                </p>
              </div>

              <div>
                <label className="block text-sm text-[var(--text-secondary)] mb-2">Atlassian Email</label>
                <input type="email" value={automationForm.email}
                  onChange={(e) => setAutomationForm({ ...automationForm, email: e.target.value })}
                  placeholder="you@example.com"
                  className="w-full px-4 py-3 bg-[var(--bg-primary)] border border-white/[0.06] rounded-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-blue-500/50" />
              </div>
              <div>
                <label className="block text-sm text-[var(--text-secondary)] mb-2">API Token (one-time use)</label>
                <input type="password" value={automationForm.apiToken}
                  onChange={(e) => setAutomationForm({ ...automationForm, apiToken: e.target.value })}
                  placeholder="Your Atlassian API token"
                  autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
                  className="w-full px-4 py-3 bg-[var(--bg-primary)] border border-white/[0.06] rounded-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-blue-500/50" />
              </div>

              <button onClick={createAutomationRule} disabled={isCreatingRule || !automationForm.email || !automationForm.apiToken}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm font-medium transition disabled:opacity-50">
                {isCreatingRule ? 'Creating Rule...' : 'Create Automation Rule'}
              </button>
            </div>
          )}

          {jiraStatus?.configured && (getJiraOnboardingStep() === 3 || getJiraOnboardingStep() === 4) && (
            <div className="px-6 pb-6 space-y-4">
              <div className="space-y-1 text-sm text-[var(--text-secondary)]">
                {jiraStatus.cloudUrl && (<div>Connected to <span className="text-[var(--text-primary)] font-medium">{jiraStatus.cloudUrl}</span></div>)}
                {jiraStatus.projectKey && (<div>Project: <span className="text-[var(--text-primary)] font-medium">{jiraStatus.projectKey}</span></div>)}
                <p className="text-xs text-[var(--text-muted)] pt-1">
                  Connected on {jiraStatus.connectedAt ? new Date(jiraStatus.connectedAt).toLocaleDateString() : 'Unknown'}
                  {jiraStatus.authMode === 'oauth' ? ' via OAuth' : ' via API token'}
                </p>
              </div>

              <button onClick={() => deleteIntegration('jira')} disabled={isDeleting === 'jira'}
                className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg text-sm font-medium transition disabled:opacity-50">
                {isDeleting === 'jira' ? 'Disconnecting...' : 'Disconnect'}
              </button>
            </div>
          )}
        </FloatingPanel>
      </div>
    </div>
  );
}
