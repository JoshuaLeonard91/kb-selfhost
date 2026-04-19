/**
 * Next.js Instrumentation Hook
 *
 * Runs once when the server starts. Warms up the Prisma connection
 * and primary CMS routes so the first real request doesn't pay the
 * cold-start cost.
 */

async function warmup() {
  const start = Date.now();
  const port = process.env.PORT || 3000;
  const base = `http://localhost:${port}`;

  try {
    const { prisma } = await import('@/lib/db/client');
    await prisma.$connect();
    console.log(`[Warmup] Prisma connected (${Date.now() - start}ms)`);

    const maxWait = 30_000;
    const pollInterval = 500;
    let serverReady = false;

    for (let elapsed = 0; elapsed < maxWait; elapsed += pollInterval) {
      try {
        const res = await fetch(`${base}/api/auth/session`, { method: 'GET' });
        if (res.ok || res.status === 401) {
          serverReady = true;
          break;
        }
      } catch {
        // Server not listening yet
      }
      await new Promise((r) => setTimeout(r, pollInterval));
    }

    if (!serverReady) {
      console.warn('[Warmup] Server did not become ready within timeout, skipping route warmup');
      return;
    }

    const routes = ['/support', '/support/articles'];
    await Promise.all(
      routes.map((route) =>
        fetch(`${base}${route}`, { headers: { 'x-warmup': '1' } }).catch(() => {})
      )
    );
    console.log(`[Warmup] Complete in ${Date.now() - start}ms`);
  } catch (error) {
    console.error('[Warmup] Failed:', error);
  }
}

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { startTokenRefresh } = await import('@/lib/atlassian/token-refresh');

    startTokenRefresh();

    warmup().catch((error) => {
      console.error('[Instrumentation] Warmup failed:', error);
    });
  }
}
