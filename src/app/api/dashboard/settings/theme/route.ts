/**
 * Theme Settings API
 *
 * GET   - Returns current theme
 * PATCH - Updates theme (validates against allowlist, owner only)
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, requireOwner, securityHeaders } from '@/lib/api/auth';
import { getAppSettings, updateAppSettings } from '@/lib/tenant/resolver';
import { isValidTheme } from '@/lib/themes';

export async function GET() {
  try {
    const auth = await requireAuth();
    if ('response' in auth) return auth.response;

    const settings = await getAppSettings();
    return NextResponse.json(
      { theme: settings.theme || 'dark' },
      { headers: securityHeaders }
    );
  } catch (error) {
    console.error('[Theme Settings] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to get theme' },
      { status: 500, headers: securityHeaders }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await requireOwner(request);
    if ('response' in auth) return auth.response;

    const body = await request.json();
    const { theme } = body;

    if (!theme || typeof theme !== 'string' || !isValidTheme(theme)) {
      return NextResponse.json(
        { error: 'Invalid theme' },
        { status: 400, headers: securityHeaders }
      );
    }

    await updateAppSettings({ theme });

    return NextResponse.json({ success: true, theme }, { headers: securityHeaders });
  } catch (error) {
    console.error('[Theme Settings] PATCH error:', error);
    return NextResponse.json(
      { error: 'Failed to update theme' },
      { status: 500, headers: securityHeaders }
    );
  }
}
