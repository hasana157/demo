# TikKaMehal

Phase 0 foundation for a single-restaurant QR ordering and operations app. This phase intentionally contains no product UI, ordering flow, or OTP implementation.

## Requirements

- Node.js 20.9 or later and npm
- Supabase CLI and Docker for local database development and RLS tests
- Separate Supabase projects for development and production

## Local setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Start local services with `npx supabase start`, then copy `API_URL`, `ANON_KEY`, `SERVICE_ROLE_KEY`, and `DB_URL` from `npx supabase status -o env` into the corresponding variables. Keep the service-role key server-only and never use a `NEXT_PUBLIC_` prefix.
4. Set `APP_ENV=development`.
5. Apply migrations with `npm run db:reset`.
6. Seed development data with `npm run db:seed`.
7. Run `npm run dev`.

The app validates all required environment variables with Zod when the Node.js server starts and when server-side clients are created.

The seed creates fake development users: `owner@tikkamehal.test`, `manager@tikkamehal.test`, `waiter@tikkamehal.test`, `kitchen@tikkamehal.test`, and inactive `inactive@tikkamehal.test`. Their passwords are dev-only values in `scripts/seed.ts`; never reuse them outside a local development project. The five raw QR tokens are printed only when their table records are first created. Save them at that time: the database stores only SHA-256 hashes, so rerunning the seed will not print existing tokens again.

## Commands

- `npm run dev` — start the Next.js development server
- `npm run build` — create a production build
- `npm run start` — serve a production build
- `npm run lint` — run ESLint
- `npm run typecheck` — run TypeScript without emitting
- `npm run db:reset` — reset the local Supabase database and apply migrations
- `npm run db:seed` — seed development-only data
- `npm run test:rls` — run RLS and database invariant tests against local Supabase

Playwright is installed for later phases; no browser tests are part of Phase 0.

## Environment separation

Use distinct Supabase projects and credentials for development and production. Keep development credentials in ignored local `.env.local`; configure production credentials in Vercel's production environment settings. Do not copy production credentials into local development or preview environments. The service-role key bypasses RLS and must only be used by server-only code and development seed/test setup.

## Deployment

Connect the repository to Vercel and configure the production environment variables from the production Supabase project. Set `APP_ENV=production` there. Preview deployments should use a separate non-production Supabase project and credentials. The app has no product UI in this phase.

## Database change policy

Apply migrations through versioned files under `supabase/migrations`; do not make dashboard-only schema changes. Migrations are forward-only: never edit a migration after it has been applied to a shared or deployed environment. Correct mistakes with a new migration that safely moves the schema forward. For local development, `npm run db:reset` recreates the local database from the migration history.
