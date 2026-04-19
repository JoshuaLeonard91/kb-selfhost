/**
 * Background Atlassian OAuth token refresh — no-op in self-host mode.
 *
 * Jira credentials come from env vars (API token) rather than per-tenant
 * OAuth, so there is nothing to refresh.
 */

export function startTokenRefresh(): void {
  // intentionally empty
}
