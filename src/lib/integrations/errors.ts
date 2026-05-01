export function integrationErrorMessage(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message : String(error);
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  if (
    message.includes('ENCRYPTION_KEY') ||
    message.includes('SESSION_SECRET') ||
    message.includes('AUTH_SECRET') ||
    message.includes('Decryption failed')
  ) {
    return 'Server secret configuration is invalid. Check ENCRYPTION_KEY, SESSION_SECRET, and AUTH_SECRET in Vercel, then redeploy.';
  }

  if (
    code === 'P1001' ||
    code === 'P1002' ||
    code === 'P1017' ||
    message.includes("Can't reach database") ||
    message.includes('Connection terminated') ||
    message.includes('connect ETIMEDOUT')
  ) {
    return 'Database connection failed. Check DATABASE_URL and the DIRECT_* database URL variables in Vercel, then redeploy.';
  }

  if (
    code === 'P2021' ||
    code === 'P2022' ||
    message.includes('does not exist') ||
    message.includes('no such table')
  ) {
    return 'Database tables are missing. Set the Vercel build command to `npm run vercel-build` and redeploy so Prisma migrations run.';
  }

  if (code === 'P2002') {
    return 'Database already contains a conflicting record. Refresh the page and try saving again.';
  }

  return fallback;
}
