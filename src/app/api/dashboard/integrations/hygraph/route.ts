/**
 * Hygraph Integration API (self-host singleton)
 *
 * GET    - Return configured status (no credentials)
 * POST   - Save endpoint + token; auto-generates webhook secret on first save
 *          (returned once, never retrievable again)
 * PATCH  - Regenerate webhook secret (one-time reveal)
 * DELETE - Remove configuration
 */

import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { requireOwner, securityHeaders } from '@/lib/api/auth';
import { prisma } from '@/lib/db/client';
import { encryptToString } from '@/lib/security/crypto';
import { integrationErrorMessage } from '@/lib/integrations/errors';

const SINGLETON_ID = 'default';

export async function GET() {
  try {
    const auth = await requireOwner();
    if ('response' in auth) return auth.response;

    const settings = await prisma.appSettings.findUnique({
      where: { id: SINGLETON_ID },
      select: {
        hygraphEndpoint: true,
        hygraphTokenEnc: true,
        hygraphWebhookSecretEnc: true,
        updatedAt: true,
      },
    });

    const endpoint =
      settings?.hygraphEndpoint || process.env.HYGRAPH_ENDPOINT || null;
    const configured = !!endpoint;

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.AUTH_URL || '';
    const webhookUrl = configured ? `${appUrl}/api/webhooks/hygraph` : null;

    return NextResponse.json(
      {
        configured,
        endpoint,
        connectedAt: settings?.updatedAt || null,
        webhookUrl,
        hasWebhookSecret: !!settings?.hygraphWebhookSecretEnc,
        managedByEnv:
          !settings?.hygraphEndpoint && !!process.env.HYGRAPH_ENDPOINT,
      },
      { headers: securityHeaders }
    );
  } catch (error) {
    console.error('[Hygraph Config] GET error:', error);
    return NextResponse.json(
      { error: integrationErrorMessage(error, 'Failed to get configuration') },
      { status: 500, headers: securityHeaders }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireOwner(request);
    if ('response' in auth) return auth.response;

    const body = await request.json();
    const { endpoint, token } = body;

    if (!endpoint || typeof endpoint !== 'string') {
      return NextResponse.json(
        { error: 'Endpoint is required' },
        { status: 400, headers: securityHeaders }
      );
    }
    if (token && typeof token !== 'string') {
      return NextResponse.json(
        { error: 'Invalid token format' },
        { status: 400, headers: securityHeaders }
      );
    }
    if (!endpoint.startsWith('https://') || !endpoint.includes('hygraph.com')) {
      return NextResponse.json(
        { error: 'Invalid Hygraph endpoint URL' },
        { status: 400, headers: securityHeaders }
      );
    }

    const existing = await prisma.appSettings.findUnique({
      where: { id: SINGLETON_ID },
      select: { hygraphWebhookSecretEnc: true },
    });

    const isNewSecret = !existing?.hygraphWebhookSecretEnc;
    const rawSecret = isNewSecret ? randomBytes(32).toString('hex') : null;
    const webhookSecretEnc = existing?.hygraphWebhookSecretEnc
      ? existing.hygraphWebhookSecretEnc
      : encryptToString(rawSecret!);

    await prisma.appSettings.upsert({
      where: { id: SINGLETON_ID },
      create: {
        id: SINGLETON_ID,
        hygraphEndpoint: endpoint,
        hygraphTokenEnc: token ? encryptToString(token) : null,
        hygraphWebhookSecretEnc: webhookSecretEnc,
      },
      update: {
        hygraphEndpoint: endpoint,
        hygraphTokenEnc: token ? encryptToString(token) : null,
        hygraphWebhookSecretEnc: webhookSecretEnc,
      },
    });

    return NextResponse.json(
      {
        success: true,
        ...(isNewSecret && rawSecret ? { webhookSecret: rawSecret } : {}),
      },
      { headers: securityHeaders }
    );
  } catch (error) {
    console.error('[Hygraph Config] POST error:', error);
    return NextResponse.json(
      { error: integrationErrorMessage(error, 'Failed to save configuration') },
      { status: 500, headers: securityHeaders }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await requireOwner(request);
    if ('response' in auth) return auth.response;

    const settings = await prisma.appSettings.findUnique({
      where: { id: SINGLETON_ID },
      select: { hygraphEndpoint: true },
    });

    if (!settings?.hygraphEndpoint) {
      return NextResponse.json(
        { error: 'Hygraph not configured' },
        { status: 404, headers: securityHeaders }
      );
    }

    const rawSecret = randomBytes(32).toString('hex');
    await prisma.appSettings.update({
      where: { id: SINGLETON_ID },
      data: { hygraphWebhookSecretEnc: encryptToString(rawSecret) },
    });

    return NextResponse.json(
      { success: true, webhookSecret: rawSecret },
      { headers: securityHeaders }
    );
  } catch (error) {
    console.error('[Hygraph Config] PATCH error:', error);
    return NextResponse.json(
      { error: integrationErrorMessage(error, 'Failed to regenerate secret') },
      { status: 500, headers: securityHeaders }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireOwner(request);
    if ('response' in auth) return auth.response;

    await prisma.appSettings.update({
      where: { id: SINGLETON_ID },
      data: {
        hygraphEndpoint: null,
        hygraphTokenEnc: null,
        hygraphWebhookSecretEnc: null,
      },
    });

    return NextResponse.json(
      { success: true },
      { headers: securityHeaders }
    );
  } catch (error) {
    console.error('[Hygraph Config] DELETE error:', error);
    return NextResponse.json(
      { error: integrationErrorMessage(error, 'Failed to delete configuration') },
      { status: 500, headers: securityHeaders }
    );
  }
}
