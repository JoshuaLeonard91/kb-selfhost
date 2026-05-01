/**
 * Shared API route auth utilities (self-host single-user).
 *
 * `requireAuth` — any authenticated user.
 * `requireOwner` — owner only (session.id matches env DISCORD_OWNER_ID,
 *   or the linked User.discordId matches env DISCORD_OWNER_ID).
 *
 * `requireTenantOwner` and `requireSubscribedTenantOwner` are aliases kept
 * so existing dashboard routes compile without edits.
 */

import { NextRequest, NextResponse } from 'next/server';
import { isAuthenticated, getSession } from '@/lib/auth';
import { validateCsrfRequest } from '@/lib/security/csrf';
import { checkOwnerSession } from '@/lib/security/owner';
import type { SessionUser } from '@/types';

export const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-store, private',
} as const;

const MUTATION_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE'];

type AuthSuccess = { session: SessionUser };
type AuthError = { response: NextResponse };
export type AuthResult = AuthSuccess | AuthError;

type OwnerAuthSuccess = { session: SessionUser; tenant: OwnerTenant };
type OwnerAuthError = { response: NextResponse };
export type TenantAuthResult = OwnerAuthSuccess | OwnerAuthError;

/**
 * Stand-in for the removed `Tenant` model — routes that previously received a
 * Tenant row from Prisma get this singleton-shaped object instead.
 */
export interface OwnerTenant {
  id: string;
  slug: string;
  name: string;
}

const OWNER_TENANT: OwnerTenant = {
  id: 'default',
  slug: 'default',
  name: process.env.APP_NAME || 'Support Portal',
};

function errorResponse(message: string, status: number): NextResponse {
  return NextResponse.json({ error: message }, { status, headers: securityHeaders });
}

export async function requireAuth(request?: NextRequest): Promise<AuthResult> {
  const authenticated = await isAuthenticated();
  if (!authenticated) return { response: errorResponse('Not authenticated', 401) };

  if (request && MUTATION_METHODS.includes(request.method)) {
    const csrf = await validateCsrfRequest(request);
    if (!csrf.valid) return { response: errorResponse('Invalid request', 403) };
  }

  const session = await getSession();
  if (!session) return { response: errorResponse('Session invalid', 401) };

  return { session };
}

/**
 * Owner check — compares the session's Discord ID against DISCORD_OWNER_ID.
 * If no owner is configured, dashboard access is unavailable.
 */
export async function requireOwner(request?: NextRequest): Promise<TenantAuthResult> {
  const authResult = await requireAuth(request);
  if ('response' in authResult) return authResult;

  const { session } = authResult;
  const ownerCheck = await checkOwnerSession(session);

  if (ownerCheck.lookupFailed) {
    return { response: errorResponse('Owner lookup unavailable', 503) };
  }

  if (!ownerCheck.allowed) {
    if (!process.env.DISCORD_OWNER_ID?.trim()) {
      return { response: errorResponse('Owner not configured', 503) };
    }
    return { response: errorResponse('Forbidden', 403) };
  }

  return { session, tenant: OWNER_TENANT };
}

export const requireTenantOwner = requireOwner;
export const requireSubscribedTenantOwner = requireOwner;
