# kb-selfhost

A self-hostable, single-owner support portal.
Discord OAuth login, SQLite storage, optional Jira Service Desk + Hygraph CMS integrations.
Designed to run on a $4/month VPS from a single Docker container.

Forked from a multi-tenant SaaS codebase and trimmed down — no Stripe, no Discord bot, no subdomains, no Postgres, no tenant routing.

## What's inside

- **Next.js 16** (React 19, TypeScript, Tailwind 4) with React Server Components
- **Prisma + SQLite** — three models: `User`, `OAuthIdentity`, and an `AppSettings` singleton
- **OAuth login** — Discord (required) for support portal users + owner identification
- **Owner dashboard** at `/dashboard`, gated by your Discord user ID
- **Jira Service Desk** integration — tickets filed via API token
- **Hygraph CMS** integration — articles, services, landing page, ticket categories
- **Security baseline**: CSP with per-request nonce, signed double-submit CSRF, AES-256-GCM encrypted sessions, HMAC-signed cookies, SSRF-safe fetch, rate limiting, tenant-isolated session cookies

Both Hygraph and Jira credentials can be configured either via env vars or from the owner dashboard (dashboard values take precedence).

---

## 1. Prerequisites

- A Discord account (for OAuth login + identifying the owner)
- Docker and Docker Compose (for production / easy local runs) **or** Node.js 20+ (for bare-metal dev)

---

## 2. Create a Discord OAuth app

1. Go to <https://discord.com/developers/applications> and click **New Application**.
2. Name it whatever you want, then open the **OAuth2** tab.
3. Copy the **Client ID** and **Client Secret** — you'll paste these into `.env`.
4. Under **Redirects**, add exactly one entry and save:
   - Local dev: `http://localhost:3000/api/auth/callback/discord`
   - Production: `https://support.yourdomain.com/api/auth/callback/discord`

   The path is always `/api/auth/callback/discord`. The host must match `AUTH_URL` in your `.env`.

### Find your Discord user ID

1. In Discord, open **User Settings → Advanced** and enable **Developer Mode**.
2. Right-click your profile anywhere and choose **Copy User ID**.
3. Paste that value as `DISCORD_OWNER_ID` — only this account will be able to reach `/dashboard`.

---

## 3. Fill in `.env`

```bash
cp .env.example .env
```

Then generate three independent secrets (run `openssl rand -hex 32` three times, one per value):

```ini
SESSION_SECRET=<64-char hex>
ENCRYPTION_KEY=<64-char hex>
AUTH_SECRET=<64-char hex>
```

Each secret must be exactly 64 hex characters (32 bytes). The app refuses to start in production if any is missing or malformed.

| Key | What it signs or encrypts |
| --- | --- |
| `SESSION_SECRET` | HMAC that signs the encrypted session cookie (detects tampering) |
| `ENCRYPTION_KEY` | AES-256-GCM key that encrypts session payloads and stored integration secrets |
| `AUTH_SECRET` | HMAC that signs short-lived OAuth handoff tokens |

**Rotating a secret invalidates every existing session** — users and the owner will need to log in again.

### `AUTH_URL` / `NEXT_PUBLIC_APP_URL`

Both hold the public base URL of your instance, with no trailing slash.
- `AUTH_URL` is read by server code when building OAuth redirect URIs and validating callbacks.
- `NEXT_PUBLIC_APP_URL` is embedded in the browser bundle for client components that build absolute links.

Set both to the same value:

```ini
# Local dev
AUTH_URL=http://localhost:3000
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Production
AUTH_URL=https://support.example.com
NEXT_PUBLIC_APP_URL=https://support.example.com
```

The value of `AUTH_URL` **must** match the host of the redirect URI you configured in the Discord Developer Portal.

### Fill in Discord

```ini
DISCORD_CLIENT_ID=<from step 2>
DISCORD_CLIENT_SECRET=<from step 2>
DISCORD_OWNER_ID=<your Discord user ID>
```

### Integrations (configured via dashboard)

Jira Service Desk and Hygraph are both configured from `/dashboard/integrations` — paste your Jira email + API token + cloud domain, pick a service desk and request type, and save. Both can optionally fall back to `JIRA_*` / `HYGRAPH_*` env vars in `.env.example`; dashboard values always take precedence.

All dashboard-stored credentials are AES-256-GCM encrypted in SQLite before hitting disk.

### Vercel / Prisma Postgres fallback

The default deployment target is Docker with durable SQLite. Vercel serverless functions do not provide durable local storage, so use Prisma Postgres there if you need dashboard-saved settings to persist.

Create a Prisma Postgres database, then set these Vercel environment variables:

```ini
DATABASE_URL=postgres://USER:PASSWORD@pooled.db.prisma.io:5432/postgres?sslmode=require
DIRECT_DATABASE_URL=postgres://USER:PASSWORD@db.prisma.io:5432/postgres?sslmode=require
```

`DATABASE_URL` should be the pooled URL for runtime traffic. The direct URL is for Prisma CLI migrations. Prisma's Vercel integration may name it `DIRECT_DATABASE_URL`, `DIRECT_PRISMA_DATABASE_URL`, or `DIRECT_POSTGRES_URL`; the app checks those names, plus `DIRECT_URL`.

Set the Vercel build command to:

```bash
npm run vercel-build
```

`prisma.config.ts` automatically uses `prisma/schema.prisma` for SQLite and `prisma/schema.postgres.prisma` plus `prisma/migrations-postgres` when `DATABASE_URL` starts with `postgres://`, `postgresql://`, or `prisma+postgres://`.

If dashboard integration saves fail on Vercel, check these first:

- Vercel build command is `npm run vercel-build`
- The latest deployment happened after adding the database env vars
- `DATABASE_URL` is assigned to Production and Preview
- At least one direct URL variable is assigned to the deployment environment
- `ENCRYPTION_KEY` is a 64-character hex string and has not changed since secrets were saved
- `DISCORD_OWNER_ID` matches the Discord account currently signed in

### Hygraph dashboard setup

In Hygraph, use the Project Settings/API Access area:

1. Copy the Content API endpoint for the environment/stage you publish to, usually `master`.
2. If the API is private, create a Permanent Auth Token with read access to published content.
3. In `/dashboard/integrations`, paste the endpoint and token, then save.
4. The app reveals a webhook secret once. Keep that value open until you finish the next step.
5. In Hygraph Webhooks, create a webhook pointing to `{NEXT_PUBLIC_APP_URL}/api/webhooks/hygraph`.
6. Configure Hygraph to sign webhooks with the revealed secret. The app verifies the `gcms-signature` header.
7. Enable the content events that should refresh the site, such as publish, unpublish, update, and delete.

For Vercel, you can also bypass the dashboard and set `HYGRAPH_ENDPOINT`, `HYGRAPH_TOKEN`, and optionally `HYGRAPH_WEBHOOK_SECRET` as environment variables.

### Jira dashboard setup

Use a Jira account that can access the target Jira Service Management project:

1. Create an Atlassian API token at `https://id.atlassian.com/manage-profile/security/api-tokens`.
2. In `/dashboard/integrations`, enter the Jira site domain, for example `yourcompany.atlassian.net`.
3. Enter the Atlassian account email and API token.
4. Click Test connection.
5. Pick the service desk and request type that should receive portal tickets.
6. Save the integration.

For Vercel, you can also use environment variables: `JIRA_DOMAIN`, `JIRA_EMAIL`, `JIRA_API_TOKEN`, `JIRA_SERVICE_DESK_ID`, `JIRA_REQUEST_TYPE_ID`, and `JIRA_PROJECT_KEY`.

---

## 4. Run it

### Docker (recommended)

```bash
docker compose up -d --build
```

The container:

- runs `prisma migrate deploy` at entrypoint (schema is re-applied safely on every start)
- persists the SQLite database to the `selfhost-data` named volume (mounted at `/app/data`)
- writes logs to the `selfhost-logs` named volume
- listens on port 3000

Open <http://localhost:3000>. The `/support` route is the public portal; click **Login with Discord**, and if your account matches `DISCORD_OWNER_ID` you'll land in `/dashboard`.

### Local dev (bare metal)

```bash
npm install
npx prisma migrate dev        # creates ./dev.db
npx tsx prisma/seed.ts        # optional — seeds the AppSettings singleton
npm run dev
```

Open <http://localhost:3000>.

---

## 5. Production deploy — $4 DigitalOcean droplet walkthrough

1. **Create a droplet**: Basic, 1 vCPU / 512 MB / Ubuntu LTS.
2. **Install Docker + Compose**:
   ```bash
   curl -fsSL https://get.docker.com | sh
   sudo usermod -aG docker $USER   # re-login after this
   ```
3. **Point DNS at the droplet**: add an `A` record for `support.yourdomain.com` pointing at the droplet's public IPv4.
4. **Clone and configure**:
   ```bash
   git clone https://github.com/<you>/kb-selfhost.git
   cd kb-selfhost
   cp .env.example .env
   vi .env   # set AUTH_URL to your https:// URL, fill in secrets + Discord
   ```
5. **Put TLS in front of port 3000**. Simplest option is Caddy on the host:
   ```
   # /etc/caddy/Caddyfile
   support.yourdomain.com {
     reverse_proxy localhost:3000
   }
   ```
   Caddy will obtain and renew a Let's Encrypt cert automatically.

6. **Boot it**:
   ```bash
   docker compose up -d --build
   ```

7. Visit `https://support.yourdomain.com/signup` → log in with Discord → `/dashboard`.

### Upgrades

```bash
git pull
docker compose up -d --build
```

Prisma migrations are applied automatically by the container's entrypoint. No data loss: the SQLite file lives in the `selfhost-data` volume, which survives rebuilds.

### Backups

The whole state is a single SQLite file. To grab it off a running container:

```bash
docker cp kb-selfhost:/app/data/selfhost.db ./backup-$(date +%F).db
```

Or mount a host path instead of the named volume in `docker-compose.yml`:

```yaml
volumes:
  - ./data:/app/data      # instead of: selfhost-data:/app/data
```

Now backups are just `cp ./data/selfhost.db ...`.

---

## 6. Security notes

- **Owner gate**: Only the Discord account whose ID equals `DISCORD_OWNER_ID` can reach `/dashboard/*`. Any other authenticated user gets a 403. Discord OAuth enforces identity — an attacker can't fake the ID without compromising your Discord account.
- **Cookies**: Session cookies use the `__Host-` prefix in production and are `HttpOnly`, `Secure`, `SameSite=Lax`. CSRF cookies are `SameSite=Strict` and bound to the session ID.
- **CSP**: Per-request nonces with `strict-dynamic` scripts; inline styles allowed for Tailwind; `frame-ancestors 'none'`.
- **Stored secrets** (Hygraph token, Jira API token, webhook secrets) are AES-256-GCM encrypted with `ENCRYPTION_KEY` before hitting the database.
- **Webhook secret one-time reveal**: the dashboard shows the Hygraph webhook secret **once** on creation or regeneration. Copy it to Hygraph immediately — it cannot be re-read, only regenerated.
- **HSTS / production hardening**: activates automatically when `NODE_ENV=production` (set by `docker-compose.yml`).
- **No telemetry**. Next.js telemetry is disabled via `NEXT_TELEMETRY_DISABLED=1` in the Dockerfile.

---

## 7. Project layout

```
prisma/
  schema.prisma          # 3 models: User, OAuthIdentity, AppSettings
  migrations/            # squashed SQLite migrations
src/
  app/
    (main)/              # public portal + /dashboard
    api/                 # route handlers
  lib/
    api/auth.ts          # requireOwner / requireAuth guards
    atlassian/           # Jira Service Desk client
    cms/                 # CMS abstraction (Hygraph + local fallback)
    hygraph/             # Hygraph GraphQL client
    security/            # crypto, sessions, CSRF, SSRF, rate limit, uploads
    tenant/              # AppSettings resolver (legacy name, singleton in self-host)
    ticketing/           # TicketProvider interface + Jira implementation
  proxy.ts               # Next 16 proxy (formerly middleware) — CSP, CSRF, rate limiting
Dockerfile               # multi-stage: deps → builder → runner (standalone)
docker-compose.yml       # single service + named volumes for data and logs
docker-entrypoint.sh     # runs prisma migrate deploy before starting the server
```

---

## 8. License

MIT. See [LICENSE](./LICENSE).
