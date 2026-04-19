# kb-selfhost

A self-hostable, single-owner support portal.
Discord OAuth login, SQLite storage, optional Jira Service Desk + Hygraph CMS integrations.
Designed to run on a $4/month VPS from a single Docker container.

Forked from a multi-tenant SaaS codebase and trimmed down — no Stripe, no Discord bot, no subdomains, no Postgres, no tenant routing.

## What's inside

- **Next.js 16** (React 19, TypeScript, Tailwind 4) with React Server Components
- **Prisma + SQLite** — three models: `User`, `OAuthIdentity`, and an `AppSettings` singleton
- **OAuth login** — Discord (required), Google + GitHub (optional) for support portal users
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

5. (Optional) Repeat for Google and GitHub if you want to offer additional login providers for support-portal users. Their redirect URIs follow the same pattern:
   - `${AUTH_URL}/api/auth/callback/google`
   - `${AUTH_URL}/api/auth/callback/github`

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

### Integrations (optional — can be set via dashboard instead)

Leave `HYGRAPH_*` and `JIRA_*` blank on first boot. After you log in, visit `/dashboard/integrations` to connect them via the UI — credentials are AES-256-GCM encrypted before being stored in SQLite.

If you'd rather manage them as env vars, the familiar names are in `.env.example`. Env vars act as fallback: if the dashboard has values saved, those win.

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
