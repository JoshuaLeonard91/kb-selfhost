import { NextRequest, NextResponse } from 'next/server';

function getSafeOrigin(request: NextRequest): string {
  const authBaseUrl = process.env.AUTH_URL || 'http://localhost:3000';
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
  const forwardedProto = request.headers.get('x-forwarded-proto');
  const protocol =
    forwardedProto === 'http' || forwardedProto === 'https'
      ? forwardedProto
      : request.nextUrl.protocol.replace(':', '') || 'https';
  const forwardedHostname = forwardedHost.split(':')[0];

  const isAllowedHost =
    forwardedHostname === appHostname ||
    (process.env.NODE_ENV !== 'production' && forwardedHostname === 'localhost');

  return isAllowedHost ? `${protocol}://${forwardedHost}` : authBaseUrl;
}

export async function GET(request: NextRequest) {
  const origin = getSafeOrigin(request);
  return NextResponse.redirect(
    new URL('/support/login?error=SessionHandoffDisabled', origin)
  );
}

export async function POST(request: NextRequest) {
  const origin = getSafeOrigin(request);
  return NextResponse.redirect(
    new URL('/support/login?error=SessionHandoffDisabled', origin),
    { status: 303 }
  );
}
