/**
 * Ticket Form Settings API
 *
 * GET   - Returns current ticket form field visibility
 * PATCH - Updates ticket form field visibility (owner only)
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, requireOwner, securityHeaders } from '@/lib/api/auth';
import { getAppSettings, updateAppSettings } from '@/lib/tenant/resolver';

export async function GET() {
  try {
    const auth = await requireAuth();
    if ('response' in auth) return auth.response;

    const settings = await getAppSettings();
    return NextResponse.json(
      {
        showServerIdField: settings.showServerIdField,
        showDiscordUserIdField: settings.showDiscordUserIdField,
      },
      { headers: securityHeaders }
    );
  } catch (error) {
    console.error('[Ticket Settings] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to get ticket settings' },
      { status: 500, headers: securityHeaders }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await requireOwner(request);
    if ('response' in auth) return auth.response;

    const body = await request.json();
    const { showServerIdField, showDiscordUserIdField } = body;

    if (typeof showServerIdField !== 'boolean' && typeof showDiscordUserIdField !== 'boolean') {
      return NextResponse.json(
        { error: 'Invalid settings' },
        { status: 400, headers: securityHeaders }
      );
    }

    const updateData: { showServerIdField?: boolean; showDiscordUserIdField?: boolean } = {};
    if (typeof showServerIdField === 'boolean') updateData.showServerIdField = showServerIdField;
    if (typeof showDiscordUserIdField === 'boolean') updateData.showDiscordUserIdField = showDiscordUserIdField;

    await updateAppSettings(updateData);

    return NextResponse.json({ success: true, ...updateData }, { headers: securityHeaders });
  } catch (error) {
    console.error('[Ticket Settings] PATCH error:', error);
    return NextResponse.json(
      { error: 'Failed to update ticket settings' },
      { status: 500, headers: securityHeaders }
    );
  }
}
