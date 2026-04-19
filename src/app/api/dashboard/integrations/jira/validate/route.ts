/**
 * Jira Validation API
 *
 * POST - Test Jira Basic-auth credentials (`/rest/api/3/myself`).
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireOwner, securityHeaders } from '@/lib/api/auth';

export async function POST(request: NextRequest) {
  try {
    const auth = await requireOwner(request);
    if ('response' in auth) return auth.response;

    const body = await request.json();
    const { jiraUrl, email, apiToken } = body;

    if (!jiraUrl || typeof jiraUrl !== 'string') {
      return NextResponse.json(
        { valid: false, error: 'Jira URL is required' },
        { status: 400, headers: securityHeaders }
      );
    }
    if (!email || typeof email !== 'string') {
      return NextResponse.json(
        { valid: false, error: 'Email is required' },
        { status: 400, headers: securityHeaders }
      );
    }
    if (!apiToken || typeof apiToken !== 'string') {
      return NextResponse.json(
        { valid: false, error: 'API token is required' },
        { status: 400, headers: securityHeaders }
      );
    }

    let normalizedUrl = jiraUrl.trim();
    if (!normalizedUrl.startsWith('https://')) {
      normalizedUrl = `https://${normalizedUrl.replace(/^https?:\/\//, '')}`;
    }
    normalizedUrl = normalizedUrl.replace(/\/+$/, '');

    try {
      const parsed = new URL(normalizedUrl);
      if (!parsed.hostname.endsWith('.atlassian.net')) {
        return NextResponse.json(
          { valid: false, error: 'Must be a *.atlassian.net domain' },
          { status: 400, headers: securityHeaders }
        );
      }
      const blocked = [
        /^localhost$/i,
        /^127\./,
        /^10\./,
        /^172\.(1[6-9]|2\d|3[01])\./,
        /^192\.168\./,
        /^169\.254\./,
        /^0\./,
        /^\[::1\]/,
      ];
      if (blocked.some((p) => p.test(parsed.hostname))) {
        return NextResponse.json(
          { valid: false, error: 'Invalid Jira URL' },
          { status: 400, headers: securityHeaders }
        );
      }
    } catch {
      return NextResponse.json(
        { valid: false, error: 'Invalid URL format' },
        { status: 400, headers: securityHeaders }
      );
    }

    const authHeader = Buffer.from(`${email}:${apiToken}`).toString('base64');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(`${normalizedUrl}/rest/api/3/myself`, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Basic ${authHeader}`,
        },
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!response.ok) {
        if (response.status === 401) {
          return NextResponse.json(
            { valid: false, error: 'Invalid email or API token' },
            { headers: securityHeaders }
          );
        }
        if (response.status === 403) {
          return NextResponse.json(
            { valid: false, error: 'Access denied. Check your permissions.' },
            { headers: securityHeaders }
          );
        }
        if (response.status === 404) {
          return NextResponse.json(
            { valid: false, error: 'Jira site not found' },
            { headers: securityHeaders }
          );
        }
        return NextResponse.json(
          { valid: false, error: `HTTP ${response.status}` },
          { headers: securityHeaders }
        );
      }

      const data = await response.json();
      if (!data.accountId) {
        return NextResponse.json(
          { valid: false, error: 'Invalid response from Jira' },
          { headers: securityHeaders }
        );
      }

      return NextResponse.json(
        { valid: true, accountId: data.accountId, displayName: data.displayName },
        { headers: securityHeaders }
      );
    } catch (fetchError) {
      clearTimeout(timeout);
      if (fetchError instanceof Error && fetchError.name === 'AbortError') {
        return NextResponse.json(
          { valid: false, error: 'Connection timed out' },
          { headers: securityHeaders }
        );
      }
      return NextResponse.json(
        { valid: false, error: 'Could not connect to Jira' },
        { headers: securityHeaders }
      );
    }
  } catch (error) {
    console.error('[Jira Validate] Error:', error);
    return NextResponse.json(
      { valid: false, error: 'Validation failed' },
      { status: 500, headers: securityHeaders }
    );
  }
}
