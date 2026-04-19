# kb-selfhost

Self-hostable, single-user support portal. Discord OAuth login, SQLite storage, and optional Jira Service Desk + Hygraph CMS integrations. Designed to run on a $4/month DigitalOcean droplet from a single Docker container.

Forked from a multi-tenant SaaS codebase and trimmed down: no Stripe, no Discord bot, no subdomains, no Postgres, no tenant routing.

## What's inside

- Next.js 16 + React 19 + TypeScript + Tailwind 4
- Prisma + SQLite (3 models: `User`, `OAuthIdentity`, `AppSettings` singleton)
- OAuth: Discord (required), Google + GitHub (optional)
- Owner dashboard at `/dashboard` gated by `DISCORD_OWNER_ID`
- Ticket submissions routed to Jira Service Desk via env-configured API token
- Articles / services / landing page rendered from Hygraph if configured, otherwise local fallback content
- Security middleware: CSP with per-request nonce, CSRF (signed double-submit), encrypted sessions, rate limiting, SSRF-safe fetch for user-supplied URLs

## Required env vars

Copy `.env.example` to `.env` and fill in:

| Variable | Purpose |
| --- | --- |
| `AUTH_URL` | Public URL of the instance, e.g. `https://support.example.com` |
| `NEXT_PUBLIC_APP_URL` | Same as `AUTH_URL` (client-visible) |
| `DATABASE_URL` | SQLite path, e.g. `file:/app/data/selfhost.db` in Docker |
| `SESSION_SECRET` | `openssl rand -hex 32` |
| `ENCRYPTION_KEY` | `openssl rand -hex 32` |
| `AUTH_SECRET` | `openssl rand -hex 32` |
| `DISCORD_CLIENT_ID` / `DISCORD_CLIENT_SECRET` | Discord OAuth app |
| `DISCORD_OWNER_ID` | Your Discord user ID — grants `/dashboard` access |
| `HYGRAPH_ENDPOINT` / `HYGRAPH_TOKEN` | Hygraph CMS content API — drives articles, services, landing page, and ticket categories |
| `HYGRAPH_WEBHOOK_SECRET` | Shared secret for Hygraph → `/api/webhooks/hygraph` cache invalidation |

Set the OAuth app's redirect URI to `${AUTH_URL}/api/auth/callback/discord`.

Optional integrations (leave blank to disable): Google/GitHub OAuth, Jira Service Desk (`JIRA_DOMAIN`, `JIRA_EMAIL`, `JIRA_API_TOKEN`, `JIRA_SERVICE_DESK_ID`, `JIRA_REQUEST_TYPE_ID`, `JIRA_PROJECT_KEY`).

## Run locally

```bash
npm install
cp .env.example .env      # fill in secrets + Discord OAuth
npx prisma migrate dev    # creates dev.db
npx tsx prisma/seed.ts    # optional: seeds the AppSettings singleton row
npm run dev
```

Open http://localhost:3000 and sign in with Discord.

## Deploy with Docker

```bash
cp .env.example .env
# edit .env — set AUTH_URL to your public URL and fill in secrets
docker compose up -d --build
```

The container:
- runs `prisma migrate deploy` at entrypoint
- persists the SQLite file to a named volume mounted at `/app/data`
- listens on port 3000 (put a reverse proxy / TLS terminator in front)

To back up data, `docker cp` the file out of the `selfhost-data` volume or mount a host path instead:

```yaml
volumes:
  - ./data:/app/data
```

## DigitalOcean $4 droplet quickstart

1. Create a basic droplet (1 vCPU, 512MB, Ubuntu)
2. Install Docker + docker compose
3. `git clone` this repo, `cp .env.example .env`, edit
4. Point your domain's `A` record at the droplet's IP
5. Put Caddy or nginx in front to terminate TLS and proxy to `localhost:3000`
6. `docker compose up -d --build`

## Upgrades

```bash
git pull
docker compose up -d --build
```

Migrations run automatically on container start.

## Notes

- Only the Discord user whose ID matches `DISCORD_OWNER_ID` can reach `/dashboard`. Any other logged-in user gets a 403.
- `/api/webhooks/hygraph` is verified against `HYGRAPH_WEBHOOK_SECRET`. If Hygraph isn't configured, the route exists but no content flows through it.
- Security settings (cookie secure flag, HSTS, `__Host-` session cookie prefix) activate when `NODE_ENV=production`.
