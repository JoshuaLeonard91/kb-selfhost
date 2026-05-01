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
    return 'Server secret configuration is invalid. Check ENCRYPTION_KEY, SESSION_SECRET, and AUTH_SECRET in your .env file, then restart the app.';
  }

  if (
    code === 'P1001' ||
    code === 'P1002' ||
    code === 'P1017' ||
    message.includes("Can't reach database") ||
    message.includes('Connection terminated') ||
    message.includes('connect ETIMEDOUT')
  ) {
    return 'Database connection failed. Check that DATABASE_URL points to a writable SQLite file, then restart the app.';
  }

  if (
    code === 'P2021' ||
    code === 'P2022' ||
    message.includes('does not exist') ||
    message.includes('no such table')
  ) {
    return 'Database tables are missing. Run `npm run migrate`, then restart the app.';
  }

  if (code === 'P2002') {
    return 'Database already contains a conflicting record. Refresh the page and try saving again.';
  }

  return fallback;
}
