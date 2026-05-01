import 'server-only';

import { prisma } from '@/lib/db/client';
import type { SessionUser } from '@/types';

export interface OwnerCheckResult {
  allowed: boolean;
  lookupFailed: boolean;
}

/**
 * Owner identity is configured by Discord snowflake in DISCORD_OWNER_ID.
 * If it is not configured, nobody is treated as the owner.
 */
export async function checkOwnerSession(session: SessionUser): Promise<OwnerCheckResult> {
  const ownerId = process.env.DISCORD_OWNER_ID?.trim();

  if (!ownerId) {
    return {
      allowed: false,
      lookupFailed: false,
    };
  }

  if (session.provider === 'discord' && session.providerAccountId === ownerId) {
    return { allowed: true, lookupFailed: false };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.id },
      select: { discordId: true },
    });

    return {
      allowed: user?.discordId === ownerId,
      lookupFailed: false,
    };
  } catch (err) {
    console.error('[Auth] Owner lookup failed:', err);
    return { allowed: false, lookupFailed: true };
  }
}
