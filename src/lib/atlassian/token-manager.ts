/**
 * Shared OAuth token management for Jira integration (self-host singleton).
 *
 * Returns a valid decrypted access token, refreshing + persisting to
 * AppSettings if the stored one is near expiry. A single in-flight refresh
 * promise prevents concurrent-request refresh races.
 */

import { prisma } from '@/lib/db/client';
import { decryptFromString, encryptToString } from '@/lib/security/crypto';
import { refreshAccessToken } from '@/lib/atlassian/oauth';

interface TokenConfig {
  accessTokenEnc: string;
  refreshTokenEnc: string;
  tokenExpiry: Date | null;
}

const SINGLETON_ID = 'default';

let inFlightRefresh: Promise<string | null> | null = null;

export async function getValidAccessToken(config: TokenConfig): Promise<string | null> {
  const accessToken = decryptFromString(config.accessTokenEnc);

  const isExpired = config.tokenExpiry &&
    new Date(config.tokenExpiry) <= new Date(Date.now() + 5 * 60 * 1000);

  if (!isExpired) return accessToken;

  if (inFlightRefresh) return inFlightRefresh;

  inFlightRefresh = doRefresh(config).finally(() => {
    inFlightRefresh = null;
  });

  return inFlightRefresh;
}

async function doRefresh(config: TokenConfig): Promise<string | null> {
  try {
    const refreshed = await refreshAccessToken(config.refreshTokenEnc);

    await prisma.appSettings.update({
      where: { id: SINGLETON_ID },
      data: {
        jiraAccessTokenEnc: encryptToString(refreshed.access_token),
        jiraRefreshTokenEnc: encryptToString(refreshed.refresh_token),
        jiraTokenExpiry: new Date(Date.now() + refreshed.expires_in * 1000),
      },
    });

    return refreshed.access_token;
  } catch {
    return null;
  }
}
