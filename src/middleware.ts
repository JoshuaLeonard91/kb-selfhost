/**
 * Next.js Security Middleware (self-host single-instance)
 *
 * - Rate limiting (in-memory, per IP)
 * - Request validation
 * - Security headers (including nonce-based CSP)
 * - Dashboard route protection (redirect to /signup if no session)
 *
 * CSRF validation happens in API routes.
 */

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const PROTECTED_ROUTES = ['/dashboard'];

const SESSION_COOKIE_NAME = process.env.NODE_ENV === 'production' ? '__Host-session' : 'session';

const rateLimitStore = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX_ENTRIES = 10000;
let rateLimitLastCleanup = Date.now();
const RATE_LIMIT_CLEANUP_INTERVAL = 60 * 1000;

const RATE_LIMITS = {
  api: { windowMs: 60 * 1000, maxRequests: 100 },
  auth: { windowMs: 15 * 60 * 1000, maxRequests: 10 },
  ticketCreate: { windowMs: 60 * 60 * 1000, maxRequests: 5 },
  ticketComment: { windowMs: 60 * 60 * 1000, maxRequests: 15 },
  serviceInquiry: { windowMs: 24 * 60 * 60 * 1000, maxRequests: 5 },
  feedback: { windowMs: 60 * 60 * 1000, maxRequests: 5 },
};

function getClientIp(request: NextRequest): string {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) {
    const ips = xff.split(',').map((ip) => ip.trim()).filter(Boolean);
    if (ips.length > 0) return ips[ips.length - 1];
  }
  return (
    request.headers.get('x-real-ip') ||
    request.headers.get('cf-connecting-ip') ||
    '127.0.0.1'
  );
}

function checkRateLimit(
  key: string,
  config: { windowMs: number; maxRequests: number }
): { allowed: boolean; remaining: number; reset: number } {
  const now = Date.now();

  if (now - rateLimitLastCleanup > RATE_LIMIT_CLEANUP_INTERVAL) {
    rateLimitLastCleanup = now;
    for (const [k, v] of rateLimitStore) {
      if (v.resetAt < now) rateLimitStore.delete(k);
    }
    if (rateLimitStore.size > RATE_LIMIT_MAX_ENTRIES) {
      const excess = rateLimitStore.size - RATE_LIMIT_MAX_ENTRIES;
      const keys = rateLimitStore.keys();
      for (let i = 0; i < excess; i++) {
        const k = keys.next().value;
        if (k) rateLimitStore.delete(k);
      }
    }
  }

  const entry = rateLimitStore.get(key);
  if (!entry || entry.resetAt < now) {
    rateLimitStore.set(key, { count: 1, resetAt: now + config.windowMs });
    return { allowed: true, remaining: config.maxRequests - 1, reset: now + config.windowMs };
  }
  entry.count++;
  rateLimitStore.set(key, entry);
  if (entry.count > config.maxRequests) {
    return { allowed: false, remaining: 0, reset: entry.resetAt };
  }
  return { allowed: true, remaining: config.maxRequests - entry.count, reset: entry.resetAt };
}

function isValidMethod(method: string): boolean {
  return ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'].includes(method);
}

function getRateLimitType(pathname: string, method: string): keyof typeof RATE_LIMITS {
  if (pathname.startsWith('/api/auth/')) {
    const isHighFrequency =
      pathname === '/api/auth/session' ||
      pathname === '/api/auth/login' ||
      pathname.startsWith('/api/auth/callback/') ||
      pathname === '/api/auth/set-session';
    return isHighFrequency ? 'api' : 'auth';
  }

  if (method === 'POST') {
    if (pathname === '/api/ticket') return 'ticketCreate';
    if (pathname.match(/^\/api\/tickets\/[^/]+$/)) return 'ticketComment';
    if (pathname === '/api/service-inquiry') return 'serviceInquiry';
    if (pathname === '/api/feedback') return 'feedback';
  }

  return 'api';
}

function isSuspiciousRequest(request: NextRequest): boolean {
  const url = request.nextUrl.pathname;
  const userAgent = request.headers.get('user-agent') || '';

  const suspiciousPatterns = [
    /\.\.\//,
    /<script/i,
    /union\s+select/i,
    /\$\{.*\}/,
    /%00/,
  ];

  for (const pattern of suspiciousPatterns) {
    if (pattern.test(url) || pattern.test(userAgent)) return true;
  }

  if (!userAgent || userAgent.length < 5) return true;

  return false;
}

function buildCsp(nonce: string): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'unsafe-inline'`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "style-src-elem 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "img-src 'self' data: https: blob: https://cdn.discordapp.com https://lh3.googleusercontent.com https://avatars.githubusercontent.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "connect-src 'self' https://discord.com https://*.atlassian.net https://*.atlassian.com https://api.atlassian.com https://*.hygraph.com https://*.graphassets.com",
    "frame-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self' https://discord.com https://accounts.google.com https://github.com",
    "object-src 'none'",
    "upgrade-insecure-requests",
    "report-uri /api/csp-report",
  ].join('; ');
}

function applySecurityHeaders(response: NextResponse, nonce: string): void {
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  response.headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  response.headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  response.headers.set('Content-Security-Policy', buildCsp(nonce));
  if (process.env.NODE_ENV === 'production') {
    response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const ip = getClientIp(request);
  const method = request.method;

  // CVE-2025-29927
  request.headers.delete('x-middleware-subrequest');

  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');

  if (!isValidMethod(method)) {
    return new NextResponse('Method Not Allowed', { status: 405 });
  }

  if (!pathname.startsWith('/api/') && isSuspiciousRequest(request)) {
    return new NextResponse('Forbidden', { status: 403 });
  }

  const isAuthExempt =
    pathname === '/api/auth/session' ||
    pathname === '/api/auth/login' ||
    pathname.startsWith('/api/auth/callback/') ||
    pathname === '/api/auth/set-session';

  if (pathname.startsWith('/api/auth/') && !isAuthExempt) {
    const result = checkRateLimit(`${ip}:auth`, RATE_LIMITS.auth);
    if (!result.allowed) {
      const isOAuthInit = pathname.match(/^\/api\/auth\/(?:discord|google|github)$/);
      if (isOAuthInit) {
        return NextResponse.redirect(new URL('/support/login?error=RateLimit', request.url));
      }
      const retryAfter = Math.ceil((result.reset - Date.now()) / 1000);
      return new NextResponse(
        JSON.stringify({ success: false, error: 'Too many requests', code: 'RATE_LIMIT' }),
        {
          status: 429,
          headers: { 'Content-Type': 'application/json', 'Retry-After': String(retryAfter) },
        }
      );
    }

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-nonce', nonce);
    const response = NextResponse.next({ request: { headers: requestHeaders } });
    applySecurityHeaders(response, nonce);
    return response;
  }

  // Dashboard route protection
  const isProtectedRoute = PROTECTED_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
  if (isProtectedRoute) {
    const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME);
    if (!sessionCookie?.value) {
      const signupUrl = new URL('/signup', request.url);
      signupUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(signupUrl);
    }
  }

  // API rate limiting
  if (pathname.startsWith('/api/')) {
    const rateLimitType = getRateLimitType(pathname, method);
    const config = RATE_LIMITS[rateLimitType];
    const result = checkRateLimit(`${ip}:${rateLimitType}`, config);

    if (!result.allowed) {
      const retryAfter = Math.ceil((result.reset - Date.now()) / 1000);
      return new NextResponse(
        JSON.stringify({ success: false, error: 'Too many requests', code: 'RATE_LIMIT' }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': String(retryAfter),
            'X-RateLimit-Limit': String(config.maxRequests),
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': String(Math.ceil(result.reset / 1000)),
          },
        }
      );
    }

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-nonce', nonce);
    const response = NextResponse.next({ request: { headers: requestHeaders } });
    response.headers.set('X-RateLimit-Limit', String(config.maxRequests));
    response.headers.set('X-RateLimit-Remaining', String(result.remaining));
    response.headers.set('X-RateLimit-Reset', String(Math.ceil(result.reset / 1000)));
    applySecurityHeaders(response, nonce);
    response.headers.set('Cache-Control', 'no-store, private');
    return response;
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  applySecurityHeaders(response, nonce);
  return response;
}

export const config = {
  matcher: [
    '/api/:path*',
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
