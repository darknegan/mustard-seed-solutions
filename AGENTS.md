# AGENTS.md

## Cursor Cloud specific instructions

### Architecture

Angular 21 SPA + Express 5 dev API server + Supabase (remote Postgres). Two `package.json` files: root (Angular) and `server/` (Express). Production uses a Cloudflare Worker (`worker/index.ts`) instead of Express.

### Running services

| Service | Command | Port | Notes |
|---------|---------|------|-------|
| Angular dev server | `npm start` (or `npx ng serve`) | 4200 | Proxies `/api` → localhost:3000 via `proxy.conf.json` |
| Express API server | `npm run start:server` | 3000 | Requires `server/.env` with `JWT_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` |

Start **Express first**, then Angular. Angular's proxy config routes all `/api/*` requests to the Express server.

### Environment variables

Copy `server/.env.example` → `server/.env` and fill in real values. Required secrets:
- `JWT_SECRET` — any random string for signing auth tokens
- `SUPABASE_URL` — project REST URL (`https://xxxx.supabase.co`)
- `SUPABASE_SERVICE_ROLE_KEY` — from Supabase dashboard → Settings → API

Without real Supabase credentials, the server starts but API routes that hit DB will fail.

### Testing

- **Unit tests:** `npx ng test --watch=false` (Vitest, runs fast)
- **Build check:** `npx ng build`
- No e2e test framework is configured

### Lint / Format

- Prettier is configured (`prettier` in devDependencies); run `npx prettier --check .` to verify formatting
- No ESLint configured in this repo

### Gotchas

- The Express server uses `tsx watch` for hot-reloading, but if you install new npm packages in `server/`, restart the server manually.
- `server/.env` is gitignored — create it from `server/.env.example` on fresh setup.
- Angular build has budget warnings (initial bundle ~701 kB vs 700 kB limit) — these are warnings only, not errors.
- The `--use-system-ca` flag on server scripts handles TLS in environments with custom CA certs.
