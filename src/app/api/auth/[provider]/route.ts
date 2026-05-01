/**
 * Generic OAuth Redirect Route
 *
 * GET /api/auth/:provider
 *
 * Initiates OAuth flow for any configured provider (discord, google, github).
 * Uses AUTH_URL for the OAuth callback, then redirects back to the requested app path.
 */

import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { randomBytes } from 'crypto';
import { getProvider } from '@/lib/oauth/providers';

function generateState(): string {
  const random = randomBytes(32).toString('hex');
  const timestamp = Date.now().toString(36);
  return `${random}.${timestamp}`;
}

function getServerConfigError(authBaseUrl: string): string | null {
  if (!authBaseUrl.startsWith('http://') && !authBaseUrl.startsWith('https://')) {
    return 'AUTH_URL must be an absolute URL';
  }
  if (process.env.NODE_ENV !== 'production') return null;
  if (!process.env.SESSION_SECRET) return 'SESSION_SECRET is required';
  if (!process.env.AUTH_SECRET) return 'AUTH_SECRET is required';
  if (!process.env.ENCRYPTION_KEY || process.env.ENCRYPTION_KEY.length !== 64) {
    return 'ENCRYPTION_KEY must be a 64-character hex string';
  }
  return null;
}

function getSafeRequestOrigin(request: NextRequest, authBaseUrl: string): string {
  let appHostname = 'localhost';
  try {
    appHostname = new URL(authBaseUrl).hostname;
  } catch {
    return authBaseUrl;
  }

  const forwardedHost =
    request.headers.get('x-forwarded-host') ||
    request.headers.get('host') ||
    request.nextUrl.host;
  const forwardedHostname = forwardedHost.split(':')[0];
  const forwardedProto = request.headers.get('x-forwarded-proto');
  const protocol =
    forwardedProto === 'http' || forwardedProto === 'https'
      ? forwardedProto
      : request.nextUrl.protocol.replace(':', '') || 'https';

  const isAllowedHost =
    forwardedHostname === appHostname ||
    (process.env.NODE_ENV !== 'production' && forwardedHostname === 'localhost');

  return isAllowedHost ? `${protocol}://${forwardedHost}` : authBaseUrl;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  const { provider: providerName } = await params;
  const providerConfig = getProvider(providerName);

  if (!providerConfig) {
    return NextResponse.json(
      { error: `Provider "${providerName}" is not configured` },
      { status: 400 }
    );
  }

  const callbackUrl = request.nextUrl.searchParams.get('callbackUrl') || '/support';

  // AUTH_URL = main domain (registered in OAuth provider settings)
  const authBaseUrl = process.env.AUTH_URL || 'http://localhost:3000';

  const currentOrigin = getSafeRequestOrigin(request, authBaseUrl);

  const serverConfigError = getServerConfigError(authBaseUrl);
  if (serverConfigError) {
    console.error(`[OAuth Redirect] Server configuration error: ${serverConfigError}`);
    return NextResponse.redirect(new URL('/support/login?error=ServerConfig', currentOrigin));
  }

  // Generate state for CSRF protection
  const state = generateState();

  // Store state, callbackUrl, origin, and provider for redirect after auth
  const cookieStore = await cookies();
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    maxAge: 60 * 10, // 10 minutes
    path: '/',
  };

  cookieStore.set('oauth_state', state, cookieOptions);
  cookieStore.set('oauth_callback', callbackUrl, cookieOptions);
  cookieStore.set('oauth_origin', currentOrigin, cookieOptions);
  cookieStore.set('oauth_provider', providerName, cookieOptions);

  // Construct OAuth authorize URL
  const authorizeUrl = new URL(providerConfig.authorizeUrl);
  authorizeUrl.searchParams.set('client_id', providerConfig.clientId);
  authorizeUrl.searchParams.set('redirect_uri', `${authBaseUrl}/api/auth/callback/${providerName}`);
  authorizeUrl.searchParams.set('response_type', 'code');
  authorizeUrl.searchParams.set('scope', providerConfig.scopes.join(' '));
  authorizeUrl.searchParams.set('state', state);

  // Add provider-specific params (e.g. Google's access_type=offline)
  if (providerConfig.extraAuthorizeParams) {
    for (const [key, value] of Object.entries(providerConfig.extraAuthorizeParams)) {
      authorizeUrl.searchParams.set(key, value);
    }
  }

  return NextResponse.redirect(authorizeUrl.toString());
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  return GET(request, context);
}
