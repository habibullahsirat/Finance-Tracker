# FinTrack

FinTrack is a personal finance application foundation for tracking income and spending, planning budgets, and working toward financial goals. Phase 2 adds Supabase Auth, secure account/profile pages, and session-aware server rendering. Financial workflows are planned but are not implemented yet.

## Technology stack

| Technology | Version |
| --- | --- |
| Next.js | 16.4.3 |
| React / React DOM | 19.3.0 |
| TypeScript | 5.9.3 |
| Tailwind CSS | 4.3.3 |
| Prisma CLI | 7.10.1 |
| Prisma Client / PostgreSQL adapter | 7.10.0 |
| PostgreSQL driver (`pg`) | 8.23.1 |
| ESLint | 9.39.5 |
| Node.js | 20.19+, 22.12+, or 24+ (current project was inspected on 24.21.0) |
| Package manager | npm with the committed `package-lock.json` |

Prisma 7 requires ESM and a driver adapter for direct PostgreSQL connections. The project uses `@prisma/adapter-pg`, the `prisma-client` generator, and `prisma.config.ts`.

## Prerequisites

- Node.js 20.19+, 22.12+, or 24+ and npm.
- A Supabase project with PostgreSQL before running database migrations or making database queries.
- No database is needed to run the landing page, validate the schema, or generate Prisma Client.

## Installation

Clone the repository using its actual remote URL (not available in this project workspace), then enter the project directory:

```bash
git clone <repository-url>
cd fintrack
```

Install the locked dependencies:

```bash
npm ci
```

The `postinstall` script generates the Prisma Client from the checked-in schema. No database connection is needed for generation.

## Environment setup

Copy the example and fill in the values from your Supabase project:

```bash
cp .env.example .env.local
```

Set these private server variables in `.env.local`:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Runtime PostgreSQL connection used by the Prisma adapter. Choose a connection mode appropriate for the deployment. |
| `DIRECT_URL` | Direct PostgreSQL connection used by Prisma CLI migrations. |
| `SHADOW_DATABASE_URL` | Optional separate shadow database for `prisma migrate dev` if the database role cannot create temporary databases. |

Set these Supabase Auth variables as well:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL from Supabase Project Settings → API. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable (`sb_publishable_…`) or legacy anon key. Never use a secret/service-role key. |
| `APP_URL` | Public app origin for email callbacks; use `http://localhost:3000` locally and your HTTPS deployment origin in production. |

The Prisma config loads `.env.local` and `.env`; the Next.js app also loads these local environment files. `SHADOW_DATABASE_URL` is only needed when the database role cannot create the temporary shadow database used by `prisma migrate dev`. It must point to a separate database from `DIRECT_URL`; never use the same database for both. The example contains empty placeholders so credentials are never fabricated. `.env*` files are ignored by Git, while `.env.example` is intentionally tracked. Never add database credentials, Supabase service-role keys, or other secrets to source control or `NEXT_PUBLIC_` variables.

## Supabase setup

If you do not already have a project, create one in Supabase. In the project dashboard, open the connection dialog and copy the PostgreSQL connection strings for the selected connection mode. Use the direct connection for `DIRECT_URL`, which Prisma uses for migrations. Set `DATABASE_URL` to the application connection. For a serverless deployment, Supabase recommends its transaction pooler; Prisma's transaction-pooler URL must include `pgbouncer=true`. A local persistent Node server can use a direct connection or session pooler depending on network support. Copy the host and username exactly as Supabase provides them, and URL-encode reserved characters in the password. Prisma development migrations require a shadow database. If the configured role cannot create databases, set `SHADOW_DATABASE_URL` to a separately provisioned database; Prisma resets that database during development migrations, so it must never point to the main database.

See the official [Supabase connection guide](https://supabase.com/docs/guides/database/connecting-to-postgres) for current connection modes and where to get their strings, and Prisma's [shadow database guide](https://www.prisma.io/docs/orm/prisma-migrate/understanding-prisma-migrate/shadow-database) for shadow database permissions and setup. Once variables are configured, verify access with:

```bash
npm run db:status
```

This checks Prisma migration state against the configured database; it does not change the database.

## Prisma setup

- Schema: `prisma/schema.prisma`
- Migration history: `prisma/migrations/`
- Prisma config: `prisma.config.ts`
- Generated client: `generated/prisma/` (ignored by Git)
- Server-side initialization: `lib/prisma.ts`

The generated client is created locally and during `npm ci`. These commands can run without a configured database:

```bash
npm run db:validate
npm run db:generate
```

To create and apply a development migration after configuring `DIRECT_URL` and `DATABASE_URL`:

```bash
npm run db:migrate -- --name init
```

For a fresh development database, Prisma records a new migration in `prisma/migrations/` and applies it. This command is intentionally not a database reset. The initial migration is already committed; use `npm run db:deploy` to apply committed migrations to the configured Supabase database. `migrate deploy` does not require a shadow database. To inspect migration state, use `npm run db:status`.

## Development commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server. |
| `npm run build` | Create a production build. |
| `npm run start` | Serve the production build. |
| `npm run lint` | Run ESLint. |
| `npm run typecheck` | Run strict TypeScript checks without emitting files. |
| `npm run db:validate` | Validate the Prisma schema. |
| `npm run db:generate` | Generate Prisma Client. |
| `npm run db:migrate -- --name <name>` | Create and apply a development migration. Requires database configuration. |
| `npm run db:deploy` | Apply committed pending migrations without creating a shadow database. |
| `npm run db:status` | Check migration status. Requires database configuration. |

## Authentication setup

In Supabase Authentication → URL Configuration, add the callback URL used by the app (locally `http://localhost:3000/auth/callback`) to allowed redirect URLs. Add the deployed callback URL as well. Set `APP_URL` to the same origin users open in the browser; PKCE recovery links must be opened in that same browser so its verifier cookie is available. Set the Site URL to the production app origin. The `/auth/callback` handler accepts PKCE authorization codes and email `token_hash` links, then sends password recovery to the reset form. If customizing the recovery email template for token-hash verification, use the provided `{{ .RedirectTo }}` value and append `&token_hash={{ .TokenHash }}&type=recovery`; do not replace it with a hard-coded origin. The app uses `getUser()` for server-side identity verification and refreshes cookies in the Next.js 16 `proxy.ts`.

Configure Supabase email confirmation to match your desired registration policy. The default email sender is intended for evaluation and has low sending limits; set up custom SMTP before production use. Check the email templates and redirect URL allowlist if links return an error. Recovery requests return the same message whether or not an account exists.

Phase 2 supports registration, password login, email confirmation, password recovery, password changes, profile name updates, and sign out. Email is owned by Supabase Auth and is read-only in the profile screen. Passwords must be 12–72 characters. No financial account or transaction data is stored in this phase.

## Database security

Migration `20261028120000_profiles_rls` enables Row Level Security on `public.profiles`, removes `anon`/`PUBLIC` access, and permits authenticated users to access only the row whose UUID matches `auth.uid()`. It has been applied to the configured database and verified: RLS is enabled, four owner policies exist, `anon` has no SELECT privilege, and `authenticated` has SELECT privilege subject to policy checks. Prisma server operations connect separately through the configured PostgreSQL connection and are not subject to this client-role policy. Review future committed migrations before running `npm run db:deploy`; do not use `migrate reset` against a project database.

## Project structure

```text
app/                 Public pages, authentication routes/actions, dashboard, and styles
components/           Authentication forms and dashboard controls
lib/auth/             Session verification and safe redirect helpers
lib/supabase/         Browser/server clients and cookie-refresh proxy
lib/profile/          Server-only profile persistence
lib/env.ts            Validated server environment access
lib/prisma.ts        Lazy, reusable Prisma client for server code
prisma/              PostgreSQL schema and migration history
generated/prisma/    Generated Prisma Client; not committed
public/              Static public assets
```

## Initial database schema

Phase 1 defines one `Profile` model. Its UUID primary key has no generated default because Phase 2 will use the UUID assigned to the actual Supabase Auth user. The model stores an optional full name and creation/update timestamps. It has no password or separate local authentication identity. Prisma does not manage Supabase Auth users, and the profile is not created until a real authenticated user exists.

Phase 2 will associate the profile's `id` with the authenticated Supabase user's UUID in application logic. The database schema does not create a foreign key into Supabase's `auth` schema.

## Security practices

- Database access stays in server-only code and is initialized lazily through `getPrismaClient()`.
- Do not import Prisma modules into Client Components.
- Store connection strings in ignored local environment files or the deployment's secret store.
- Do not use `NEXT_PUBLIC_` for database URLs, passwords, or service-role keys.
- Do not log connection strings. Missing-variable errors name the variable but never reveal its value.
- The Phase 1 landing page does not collect or display financial data.

## Troubleshooting

- **Missing environment variable:** copy `.env.example` to `.env.local` and set the named value. Static page rendering does not initialize Prisma.
- **Database connection failure:** copy connection strings from the Supabase project's connection dialog. Check the selected direct/pooler mode, username, port, password URL encoding, network IPv4/IPv6 support, and project availability.
- **Prisma generation failure:** run `npm ci`, then `npm run db:generate`; confirm Node.js meets the prerequisite range and inspect the first Prisma error.
- **Migration error:** confirm `DIRECT_URL` is a direct connection, `DATABASE_URL` is configured, the database is reachable, and the database role can create tables and the required shadow database. If it cannot create databases, configure a separate `SHADOW_DATABASE_URL`. Never point it at the main database. Do not reset the main database to resolve a migration error.
- **TypeScript or build error:** run `npm run typecheck`, `npm run lint`, and `npm run build` separately to locate the failing check.

## Implemented scope

Implemented: project foundation, responsive landing page, Prisma/PostgreSQL profile schema, Supabase Auth flows, protected account pages, server-side profile synchronization, and profile Row Level Security migration.

Deferred: financial accounts, transactions, budgets, savings goals, debts, recurring transactions, reports, notifications, and exports.

## Next development phase

## Validation results

| Check | Result | Details |
| --- | --- | --- |
| Lint | PASS | `npm run lint` completed without errors. |
| TypeScript | PASS | `npm run typecheck` completed without errors. |
| Prisma validation | PASS | `npm run db:validate` accepted the existing schema. |
| Prisma generation | PASS | `npm run db:generate` generated Prisma Client 7.10.1. |
| Production build | PASS | `npm run build` completed with Next.js 16.4.3. |
| Database migration / RLS | PASS | `npm run db:deploy` applied the profile RLS migration; `npm run db:status` reports up to date and a read-only check confirmed RLS/policies/grants. |
| Authentication integration | BLOCKED | Supabase project URL and publishable key are not configured in this workspace, so Auth/email flows could not be exercised end to end. |

The Prisma schema and initial migration remain unchanged; the new SQL migration adds Data API RLS without changing table structure or data.

## Manual authentication verification

After configuring the Supabase URL/key, email redirects, and applying migrations:

1. Register with a new email; verify field validation, password confirmation, and the confirmation-pending response.
2. Verify the confirmation email arrives, then open its link; confirm the callback signs in and creates one profile row with the Auth UUID.
3. Sign in with correct and incorrect credentials; verify success and safe error feedback.
4. Visit `/dashboard` signed out; verify redirection to sign in. Try an external `next` value and verify it cannot leave FinTrack.
5. Update the profile name; verify it persists after reload and the Auth email remains read-only.
6. Change the password with correct and incorrect current passwords; verify success feedback and rejection of the incorrect password.
7. Request recovery links for known and unknown emails; confirm the response is identical.
8. Open a valid recovery email link; verify password reset succeeds. Open an expired link or `/reset-password` without recovery context and verify the update is blocked.
9. Sign out and confirm the app returns to sign in.
10. After sign out, revisit `/dashboard` directly and confirm protected content stays inaccessible.
11. After applying the RLS migration, verify `anon` has no profile privileges and authenticated JWTs can only access their own profile row.

These end-to-end checks require a configured Supabase Auth project and email delivery. They cannot be performed with only PostgreSQL connection strings.
