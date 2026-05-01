/**
 * Generic OAuth Callback Handler
 *
 * GET /api/auth/callback/:provider
 *
 * Exchanges authorization code for tokens, fetches user info,
 * finds or creates User + OAuthIdentity, creates session,
 * and redirects back to the tenant subdomain.
 */

import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createSessionToken, SESSION_COOKIE_CONFIG } from '@/lib/security/session';
import { logAuthAttempt } from '@/lib/security/logger';
import { getProvider } from '@/lib/oauth/providers';
import { prisma } from '@/lib/db/client';

const STATE_MAX_AGE_MS = 5 * 60 * 1000; // 5 minutes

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

function authErrorFromException(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (
    message.includes('SESSION_SECRET') ||
    message.includes('ENCRYPTION_KEY') ||
    message.includes('AUTH_SECRET')
  ) {
    return 'ServerConfig';
  }
  return 'Configuration';
}

function isValidCallbackUrl(callback: string): boolean {
  if (!callback.startsWith('/')) return false;
  if (callback.includes('://') || callback.startsWith('//')) return false;
  if (callback.includes('\\') || callback.includes('\n') || callback.includes('\r')) return false;

  const lower = callback.toLowerCase();
  return !['javascript:', 'data:', 'vbscript:', 'file:'].some((scheme) =>
    lower.includes(scheme)
  );
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  const { provider: providerName } = await params;
  const providerConfig = getProvider(providerName);
  const cookieStore = await cookies();

  // AUTH_URL is the base URL used for OAuth callbacks and redirects
  const authBaseUrl = process.env.AUTH_URL || 'http://localhost:3000';

  // Get callback URL and original origin
  const callbackUrl = cookieStore.get('oauth_callback')?.value || '/support';
  const rawTenantOrigin = cookieStore.get('oauth_origin')?.value || authBaseUrl;

  // Single-instance self-host: only allow origins matching AUTH_URL (or localhost for dev)
  let appHostname = 'localhost';
  try {
    appHostname = new URL(authBaseUrl).hostname;
  } catch {
    // fall through
  }
  let tenantOrigin = authBaseUrl;
  try {
    const parsed = new URL(rawTenantOrigin);
    const isSafeProtocol = parsed.protocol === 'https:' || parsed.protocol === 'http:';
    const isAllowed =
      isSafeProtocol &&
      (parsed.hostname === appHostname ||
        (process.env.NODE_ENV !== 'production' && parsed.hostname === 'localhost'));
    if (isAllowed) {
      tenantOrigin = rawTenantOrigin;
    }
  } catch {
    // Invalid URL — use safe default
  }

  // Provider not configured
  if (!providerConfig) {
    return NextResponse.redirect(`${tenantOrigin}/support/login?error=ProviderNotConfigured`);
  }

  // Get code and state from query params
  const code = request.nextUrl.searchParams.get('code');
  const state = request.nextUrl.searchParams.get('state');
  const error = request.nextUrl.searchParams.get('error');

  // Handle errors from provider
  if (error) {
    logAuthAttempt({
      success: false,
      method: providerName,
      details: { error: 'access_denied' },
    });
    return NextResponse.redirect(`${tenantOrigin}/support/login?error=AccessDenied`);
  }

  if (!code) {
    return NextResponse.redirect(`${tenantOrigin}/support/login?error=Configuration`);
  }

  const serverConfigError = getServerConfigError(authBaseUrl);
  if (serverConfigError) {
    console.error(`[OAuth Callback] Server configuration error: ${serverConfigError}`);
    return NextResponse.redirect(`${tenantOrigin}/support/login?error=ServerConfig`);
  }

  // Verify state (CSRF protection)
  const storedState = cookieStore.get('oauth_state')?.value;
  if (!storedState || storedState !== state) {
    logAuthAttempt({
      success: false,
      method: providerName,
      details: { error: 'state_mismatch', tenantOrigin },
    });
    return NextResponse.redirect(`${tenantOrigin}/support/login?error=InvalidState`);
  }

  // Validate state expiration
  const stateParts = state!.split('.');
  if (stateParts.length === 2) {
    const stateTimestamp = parseInt(stateParts[1], 36);
    if (isNaN(stateTimestamp) || Date.now() - stateTimestamp > STATE_MAX_AGE_MS) {
      logAuthAttempt({
        success: false,
        method: providerName,
        details: { error: 'state_expired', tenantOrigin },
      });
      return NextResponse.redirect(`${tenantOrigin}/support/login?error=StateExpired`);
    }
  }

  try {
    // Exchange code for tokens
    const tokenBody: Record<string, string> = {
      client_id: providerConfig.clientId,
      client_secret: providerConfig.clientSecret,
      grant_type: 'authorization_code',
      code,
      redirect_uri: `${authBaseUrl}/api/auth/callback/${providerName}`,
    };

    // GitHub expects Accept: application/json
    const tokenHeaders: Record<string, string> = {
      'Content-Type': 'application/x-www-form-urlencoded',
    };
    if (providerName === 'github') {
      tokenHeaders['Accept'] = 'application/json';
    }

    const tokenResponse = await fetch(providerConfig.tokenUrl, {
      method: 'POST',
      headers: tokenHeaders,
      body: new URLSearchParams(tokenBody),
    });

    if (!tokenResponse.ok) {
      logAuthAttempt({
        success: false,
        method: providerName,
        details: { error: 'token_exchange_failed', status: tokenResponse.status },
      });
      return NextResponse.redirect(`${tenantOrigin}/support/login?error=TokenExchangeFailed`);
    }

    const tokens = await tokenResponse.json();
    const accessToken = tokens.access_token;

    if (!accessToken) {
      return NextResponse.redirect(`${tenantOrigin}/support/login?error=NoAccessToken`);
    }

    // Fetch user info from provider
    const userResponse = await fetch(providerConfig.userInfoUrl, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        ...(providerName === 'github' ? { 'Accept': 'application/vnd.github+json' } : {}),
      },
    });

    if (!userResponse.ok) {
      logAuthAttempt({
        success: false,
        method: providerName,
        details: { error: 'user_fetch_failed' },
      });
      return NextResponse.redirect(`${tenantOrigin}/support/login?error=Configuration`);
    }

    const userData = await userResponse.json();
    const extractedUser = providerConfig.extractUser(userData);

    // For GitHub: fetch email separately if not public
    if (providerName === 'github' && !extractedUser.email) {
      try {
        const emailRes = await fetch('https://api.github.com/user/emails', {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: 'application/vnd.github+json',
          },
        });
        if (emailRes.ok) {
          const emails = await emailRes.json();
          const primary = emails.find((e: { primary: boolean; verified: boolean; email: string }) =>
            e.primary && e.verified
          );
          if (primary) {
            extractedUser.email = primary.email;
          }
        }
      } catch {
        // Email fetch is optional
      }
    }

    let userId = extractedUser.providerId;

    try {
      // Find or create User + OAuthIdentity. If the local DB is temporarily
      // unavailable, continue with a provider-ID session for public routes.
      const existingIdentity = await prisma.oAuthIdentity.findUnique({
        where: {
          provider_providerId: {
            provider: providerName,
            providerId: extractedUser.providerId,
          },
        },
      });

      if (!existingIdentity) {
        const newUser = await prisma.user.create({
          data: {
            displayName: extractedUser.username,
            avatarUrl: extractedUser.avatar,
            email: extractedUser.email,
            discordId: providerName === 'discord' ? extractedUser.providerId : null,
            oauthIdentity: {
              create: {
                provider: providerName,
                providerId: extractedUser.providerId,
                username: extractedUser.username,
                avatar: extractedUser.avatar,
                email: extractedUser.email,
              },
            },
          },
        });
        userId = newUser.id;
      } else {
        userId = existingIdentity.userId;
        await prisma.$transaction([
          prisma.oAuthIdentity.update({
            where: { id: existingIdentity.id },
            data: {
              username: extractedUser.username,
              avatar: extractedUser.avatar,
              email: extractedUser.email,
            },
          }),
          prisma.user.update({
            where: { id: userId },
            data: {
              displayName: extractedUser.username,
              avatarUrl: extractedUser.avatar,
            },
          }),
        ]);
      }
    } catch (err) {
      console.error(`[OAuth Callback] ${providerName} user persistence failed; continuing with provider session:`, err);
    }

    // Create session token. userId is the local User.id when persistence works,
    // otherwise the verified provider ID is used as a serverless fallback.
    const sessionToken = createSessionToken({
      userId,
      provider: providerName as 'discord' | 'google' | 'github',
      data: {
        providerId: extractedUser.providerId,
        displayName: extractedUser.username,
        avatar: extractedUser.avatar,
        email: extractedUser.email,
        accessToken,
      },
    });

    logAuthAttempt({
      success: true,
      method: providerName,
      userId,
      details: { username: extractedUser.username },
    });

    const safeCallbackUrl = isValidCallbackUrl(callbackUrl) ? callbackUrl : '/support';
    const response = NextResponse.redirect(new URL(safeCallbackUrl, tenantOrigin));

    response.cookies.set(SESSION_COOKIE_CONFIG.name, sessionToken, {
      httpOnly: SESSION_COOKIE_CONFIG.httpOnly,
      secure: SESSION_COOKIE_CONFIG.secure,
      sameSite: SESSION_COOKIE_CONFIG.sameSite,
      path: SESSION_COOKIE_CONFIG.path,
      maxAge: SESSION_COOKIE_CONFIG.maxAge,
    });

    // Clear OAuth state cookies (single-instance: no cross-subdomain cookie)
    const deleteOptions = {
      path: '/',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
    };

    response.cookies.set('oauth_state', '', { ...deleteOptions, maxAge: 0 });
    response.cookies.set('oauth_callback', '', { ...deleteOptions, maxAge: 0 });
    response.cookies.set('oauth_origin', '', { ...deleteOptions, maxAge: 0 });
    response.cookies.set('oauth_provider', '', { ...deleteOptions, maxAge: 0 });

    return response;
  } catch (err) {
    console.error(`[OAuth Callback] ${providerName} error:`, err);
    logAuthAttempt({
      success: false,
      method: providerName,
      details: { error: 'callback_failed' },
    });
    return NextResponse.redirect(`${tenantOrigin}/support/login?error=${authErrorFromException(err)}`);
  }
}
