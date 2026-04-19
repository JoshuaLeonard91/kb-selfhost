/**
 * Hygraph Webhook Handler
 *
 * Receives webhook payloads from Hygraph when CMS content changes and
 * invalidates the Next.js Data Cache.
 *
 * Auth: HMAC-SHA256 signature in `gcms-signature` header, verified against
 * HYGRAPH_WEBHOOK_SECRET.
 */

import { NextRequest, NextResponse } from 'next/server';
import { createHmac, timingSafeEqual } from 'crypto';
import { revalidateTag } from 'next/cache';
import { hygraph } from '@/lib/hygraph';
import { prisma } from '@/lib/db/client';
import { decryptFromString } from '@/lib/security/crypto';

async function getWebhookSecret(): Promise<string | null> {
  try {
    const settings = await prisma.appSettings.findUnique({
      where: { id: 'default' },
      select: { hygraphWebhookSecretEnc: true },
    });
    if (settings?.hygraphWebhookSecretEnc) {
      try {
        return decryptFromString(settings.hygraphWebhookSecretEnc);
      } catch {
        // fall through to env
      }
    }
  } catch {
    // DB not ready — fall through to env
  }
  return process.env.HYGRAPH_WEBHOOK_SECRET || null;
}

export const dynamic = 'force-dynamic';

function verifySignature(body: string, signature: string | null, secret: string): boolean {
  if (!signature || !secret) return false;

  try {
    const parts: Record<string, string> = {};
    for (const part of signature.split(', ')) {
      const eqIndex = part.indexOf('=');
      if (eqIndex > 0) parts[part.slice(0, eqIndex)] = part.slice(eqIndex + 1);
    }

    const sign = parts.sign;
    const env = parts.env;
    const timestamp = parseInt(parts.t, 10);
    if (!sign || !env || isNaN(timestamp)) return false;

    const payload = JSON.stringify({ Body: body, EnvironmentName: env, TimeStamp: timestamp });
    const expected = createHmac('sha256', secret).update(payload).digest('base64');

    return timingSafeEqual(Buffer.from(sign), Buffer.from(expected));
  } catch {
    return false;
  }
}

function getTagsForModel(modelName: string): string[] {
  const modelTagMap: Record<string, string[]> = {
    Article: ['articles', 'categories'],
    ArticleCategory: ['categories', 'articles'],
    SiteSettings: ['settings'],
    NavigationLink: ['settings'],
    Service: ['services'],
    ServiceTier: ['services'],
    SLAHighlight: ['services'],
    HelpfulResource: ['services'],
    ServicesPageContent: ['services'],
    Testimonial: ['services'],
    ContactPageSettings: ['contact'],
    ContactChannel: ['contact'],
    ResponseTimeItem: ['contact'],
    TicketCategory: ['tickets'],
    LandingPageContent: ['landing'],
    PricingPageContent: ['services'],
  };
  return modelTagMap[modelName] || [];
}

export async function POST(request: NextRequest) {
  const signature = request.headers.get('gcms-signature');
  const body = await request.text();

  const secret = await getWebhookSecret();
  if (!secret) {
    return NextResponse.json({ error: 'Webhook not configured' }, { status: 404 });
  }

  if (!verifySignature(body, signature, secret)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  let payload: { operation?: string; data?: { __typename?: string } };
  try {
    payload = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const modelName = payload.data?.__typename || 'Unknown';
  const operation = payload.operation || 'unknown';

  const tags = [...new Set(['main', ...getTagsForModel(modelName)])];
  for (const tag of tags) {
    revalidateTag(tag, { expire: 0 });
  }
  hygraph.clearCache();

  return NextResponse.json({ ok: true, invalidated: tags, model: modelName, operation });
}
