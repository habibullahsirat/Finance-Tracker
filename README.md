# FinTrack

FinTrack is a personal finance application foundation for tracking income and spending, planning budgets, and working toward financial goals. Phase 1 establishes the Next.js application, a responsive product landing page, and the initial PostgreSQL/Prisma profile schema. Authentication and financial workflows are not implemented yet.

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

## Project structure

```text
app/                 App Router layout, landing page, and global styles
lib/env.ts           Validated access to server-side database configuration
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

## Phase 1 scope

Implemented: project foundation, environment examples and validation, Prisma/PostgreSQL setup, the initial profile schema, and the public responsive landing page.

Deferred: Supabase Auth, registration, login, email verification, password recovery, protected routes, user profile creation, accounts, transactions, budgets, savings goals, debts, recurring transactions, reports, notifications, and exports.

## Next development phase

Before Phase 2, create the Supabase project, configure `DATABASE_URL` and `DIRECT_URL`, and apply the initial migration. Phase 2 can then integrate Supabase Auth, associate profiles with real Auth user UUIDs, and implement registration, login, email verification, password reset, and protected routes.
