/**
 * Shared API route auth utilities (self-host single-user).
 *
 * `requireAuth` — any authenticated user.
 * `requireOwner` — owner only (session.id matches env DISCORD_OWNER_ID,
 *   or DISCORD_OWNER_ID is unset in non-production).
 *
 * `requireTenantOwner` and `requireSubscribedTenantOwner` are aliases kept
 * so existing dashboard routes compile without edits.
 */

import { NextRequest, NextResponse } from 'next/server';
import { isAuthenticated, getSession } from '@/lib/auth';
import { validateCsrfRequest } from '@/lib/security/csrf';
import { prisma } from '@/lib/db/client';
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
 * In non-production with no owner configured, falls back to any authenticated user
 * so local dev works without setting the env var.
 */
export async function requireOwner(request?: NextRequest): Promise<TenantAuthResult> {
  const authResult = await requireAuth(request);
  if ('response' in authResult) return authResult;

  const { session } = authResult;
  const ownerId = process.env.DISCORD_OWNER_ID?.trim();

  if (!ownerId) {
    if (process.env.NODE_ENV === 'production') {
      return { response: errorResponse('Owner not configured', 503) };
    }
    return { session, tenant: OWNER_TENANT };
  }

  if (session.provider === 'discord' && session.providerAccountId === ownerId) {
    return { session, tenant: OWNER_TENANT };
  }

  // Look up the user's Discord ID. Owner identity is the Discord snowflake,
  // not the internal User.id (which changes across deployments).
  let user: { discordId: string | null } | null = null;
  try {
    user = await prisma.user.findUnique({
      where: { id: session.id },
      select: { discordId: true },
    });
  } catch (err) {
    console.error('[Auth] Owner lookup failed:', err);
    return { response: errorResponse('Owner lookup unavailable', 503) };
  }

  if (!user?.discordId || user.discordId !== ownerId) {
    return { response: errorResponse('Forbidden', 403) };
  }

  return { session, tenant: OWNER_TENANT };
}

export const requireTenantOwner = requireOwner;
export const requireSubscribedTenantOwner = requireOwner;
