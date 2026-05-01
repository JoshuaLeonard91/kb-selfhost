# KB Selfhost

A single-owner support portal for a Discord community or small business.

The app uses Next.js, Prisma, SQLite, Discord OAuth, optional Hygraph CMS content, and optional Jira Service Management ticket creation. It is intended for non-Vercel self-hosting on a server with persistent disk.

## What You Need

- Node.js 20 or newer
- A domain or subdomain for production
- A Discord account for OAuth and owner access
- A persistent folder for the SQLite database
- Optional: Hygraph and Jira accounts

## Quick Start

```bash
npm install
cp .env.example .env
```

Edit `.env`, then run:

```bash
npm run migrate
npm run build
npm start
```

For local development:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Environment Setup

The complete setup guide lives in `.env.example`. The important pieces are:

- `AUTH_URL` and `NEXT_PUBLIC_APP_URL`: your public app origin, with no trailing slash.
- `DATABASE_URL`: SQLite database file. For production, prefer an absolute path such as `file:/var/lib/kb-selfhost/selfhost.db`.
- `SESSION_SECRET`, `ENCRYPTION_KEY`, `AUTH_SECRET`: three different 64-character hex strings.
- `DISCORD_CLIENT_ID` and `DISCORD_CLIENT_SECRET`: from the Discord Developer Portal.
- `DISCORD_OWNER_ID`: your Discord user ID. Only this account can access `/dashboard`.

Discord OAuth redirect URI format:

```text
https://your-domain.example/api/auth/callback/discord
```

For local testing, use:

```text
http://localhost:3000/api/auth/callback/discord
```

The redirect origin must exactly match `AUTH_URL`.

## Database

This build uses SQLite only.

Prisma files:

```text
prisma/
  schema.prisma
  migrations/
  seed.ts
```

Run migrations:

```bash
npm run migrate
```

Optional seed:

```bash
npx tsx prisma/seed.ts
```

Back up the SQLite file configured by `DATABASE_URL`. For example, if production uses:

```ini
DATABASE_URL=file:/var/lib/kb-selfhost/selfhost.db
```

then back up:

```text
/var/lib/kb-selfhost/selfhost.db
```

## Integrations

Hygraph and Jira are configured from the owner dashboard at:

```text
/dashboard/integrations
```

Dashboard-saved integration secrets are encrypted with `ENCRYPTION_KEY` before they are stored in SQLite.

You can also provide fallback env vars in `.env`:

- Hygraph: `HYGRAPH_ENDPOINT`, `HYGRAPH_TOKEN`, `HYGRAPH_WEBHOOK_SECRET`
- Jira: `JIRA_DOMAIN`, `JIRA_EMAIL`, `JIRA_API_TOKEN`, `JIRA_SERVICE_DESK_ID`, `JIRA_REQUEST_TYPE_ID`, `JIRA_PROJECT_KEY`

Dashboard values take precedence over env values.

## Running In Production

A typical production process is:

```bash
npm ci --omit=dev
npm run migrate
npm run build
npm start
```

Put a reverse proxy such as Caddy, Nginx, or Apache in front of the app and terminate HTTPS there. Make sure the public HTTPS origin is the same value used for `AUTH_URL` and `NEXT_PUBLIC_APP_URL`.

Example Caddyfile:

```text
support.example.com {
  reverse_proxy localhost:3000
}
```

## Security Notes

- Dashboard access is owner-only and based on `DISCORD_OWNER_ID`.
- Non-owner authenticated users do not see dashboard links.
- Session cookies are HTTP-only and signed.
- Integration tokens are encrypted at rest with `ENCRYPTION_KEY`.
- The app uses CSRF protection on mutations.
- Keep `.env` and the SQLite database out of git.

## Project Layout

```text
prisma/                 SQLite schema and migrations
public/                 Static assets
src/app/                Next.js routes and API handlers
src/components/         UI components
src/lib/                Auth, database, CMS, Jira, security, utilities
src/proxy.ts            Request security headers, CSP, CSRF, rate limiting
```

## Useful Commands

```bash
npm run dev       # local development
npm run build     # production build
npm start         # start built app
npm run migrate   # apply Prisma migrations
npm run lint      # lint project
```

## License

MIT. See `LICENSE`.
