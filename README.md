# FinTrack

FinTrack is a personal finance application for tracking income, expenses, budgets, recurring schedules, reports, and savings goals. Phase 1 established the Next.js and PostgreSQL foundation, Phase 2 added Supabase Auth and protected account pages, Phase 3 added transaction and category management, Phase 4 adds budgets, Phase 5 recurring schedules, Phase 6 reporting, and Phase 7 savings goal tracking.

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
| `npm run test:finance` | Run Phase 3 money/transaction tests and category/budget deletion-policy coverage. |
| `npm run test:budgets` | Run pure budget-period, spending, and status tests. |
| `npm run test:reports` | Run report period, calculation, comparison, category, and CSV safety tests. |
| `npm test` | Run all Node unit tests. |

## Authentication setup

In Supabase Authentication → URL Configuration, add the callback URL used by the app (locally `http://localhost:3000/auth/callback`) to allowed redirect URLs. Add the deployed callback URL as well. Set `APP_URL` to the same origin users open in the browser; PKCE recovery links must be opened in that same browser so its verifier cookie is available. Set the Site URL to the production app origin. The `/auth/callback` handler accepts PKCE authorization codes and email `token_hash` links, then sends password recovery to the reset form. If customizing the recovery email template for token-hash verification, use the provided `{{ .RedirectTo }}` value and append `&token_hash={{ .TokenHash }}&type=recovery`; do not replace it with a hard-coded origin. The app uses `getUser()` for server-side identity verification and refreshes cookies in the Next.js 16 `proxy.ts`.

Configure Supabase email confirmation to match your desired registration policy. The default email sender is intended for evaluation and has low sending limits; set up custom SMTP before production use. Check the email templates and redirect URL allowlist if links return an error. Recovery requests return the same message whether or not an account exists.

Phase 2 added registration, password login, email confirmation, password recovery, password changes, profile name updates, and sign out. Email is owned by Supabase Auth and is read-only in the profile screen. Passwords must be 12–72 characters. Phase 3 adds transaction and category persistence.

## Database security

Migration `20261028120000_profiles_rls` enables Row Level Security on `public.profiles`, removes `anon`/`PUBLIC` access, and permits authenticated users to access only the row whose UUID matches `auth.uid()`. It is applied to the configured database. The Phase 3 and Phase 4 migrations similarly enable RLS for financial tables, granting authenticated clients owner-filtered SELECT only; `anon` has no access. Policies and grants were verified after deployment. Prisma server operations connect separately and are guarded by server-side ownership checks. Review future committed migrations before running `npm run db:deploy`; do not use `migrate reset` against a project database.

## Project structure

```text
app/                 Public pages, authentication/budget/transaction actions, dashboard, and styles
components/           Authentication forms, transaction/category/budget controls, dashboard widgets
lib/auth/             Session verification and safe redirect helpers
lib/supabase/         Browser/server clients and cookie-refresh proxy
lib/profile/          Server-only profile persistence
lib/finance/          Financial date, money, and authenticated profile context helpers
lib/transactions/     Server-only transaction/category logic, filters, and validation rules
lib/budgets/          Budget validation, filtered SQL aggregation, progress, and status rules
lib/reports/          Report periods, filters, server-side aggregates, comparisons, and CSV formatting
lib/env.ts            Validated server environment access
lib/prisma.ts        Lazy, reusable Prisma client for server code
prisma/              PostgreSQL schema and migration history, including transaction, category, and budget tables/RLS
generated/prisma/    Generated Prisma Client; not committed
public/              Static public assets
```

## Financial data model

`Profile.id` is the Supabase Auth user's UUID. Each profile owns categories and transactions. Transactions store a positive `DECIMAL(12,2)` amount, income/expense type, category, description, and a PostgreSQL `DATE` transaction date. Amounts are entered and displayed in BDT; the app does not perform currency conversion. Date filters and the dashboard's current month use the `Asia/Dhaka` calendar.

Categories have a per-user normalized-name uniqueness rule, type, and color. Built-in categories are seeded on first finance visit per user and cannot be renamed or removed. Custom categories cannot be removed while transactions reference them. A composite foreign key ensures a transaction's category belongs to the same user and has the same income/expense type. Indexes support user-scoped date, type, and category queries.

The additive migration `20261028130000_financial_transactions` creates the enum, tables, constraints, and indexes without changing or dropping existing data. It enables RLS and grants authenticated Data API clients SELECT only, limited to rows where `user_id` matches `auth.uid()`. Writes go through authenticated, owner-checked Server Actions and server-only Prisma. Do not grant client mutation privileges without adding and reviewing matching RLS policies.

## Budget management

Phase 4 adds an owner-scoped `Budget` model with overall or expense-category scope, monthly or custom inclusive date periods, and exact `DECIMAL(12,2)` limits. A composite owner/category foreign key prevents a budget from referencing another user's category. A database check requires a category exactly when scope is `CATEGORY`; Server Actions additionally verify that it is an expense category. PostgreSQL partial unique indexes allow at most one overall budget per exact period and one category budget per category/exact period, including concurrent requests.

Actual spending is derived from transactions where `type = EXPENSE`, `user_id` matches the budget owner, transaction date falls between inclusive boundaries, and (for category budgets) category ID matches. The dashboard and current-period progress stop at today's Asia/Dhaka date; historical periods use their full end date. Income is excluded. Remaining amount is limit minus spend and may be negative. The percentage is rounded to one decimal for display. For active periods, 80% through exactly 100% is “Approaching limit”; strictly over 100% is “Exceeded”. Period state (not started/active/completed) is displayed separately so completed overspending remains visible. Overall and category budgets may overlap and are separate monitoring views, never summed as independent spend.

Budget lists use one bounded page query with grouped transaction aggregation and an owner-scoped count query, rather than one transaction scan per budget. The dashboard previews up to 50 active budgets; the budget list is paginated. Budget detail shows up to the latest 50 qualifying expenses. Budget, transaction, and category mutations revalidate budget views. Category deletion is blocked while any transaction or budget references the category. Scope and category stay fixed after budget creation; name, limit, and period remain editable. No recurring budgets or external email/SMS/push alerts are implemented.

Migration `20261028140000_budgets` adds the budget enums/table, indexes, referential/check constraints, partial uniqueness indexes, and authenticated owner-read RLS. The migration is additive and preserves existing transaction and category rows.

## Security practices

- Database access stays in server-only code and is initialized lazily through `getPrismaClient()`.
- Do not import Prisma modules into Client Components.
- Store connection strings in ignored local environment files or the deployment's secret store.
- Do not use `NEXT_PUBLIC_` for database URLs, passwords, or service-role keys.
- Do not log connection strings. Missing-variable errors name the variable but never reveal its value.
- Financial data is rendered only in authenticated dashboard routes.

## Troubleshooting

- **Missing environment variable:** copy `.env.example` to `.env.local` and set the named value. Static page rendering does not initialize Prisma.
- **Database connection failure:** copy connection strings from the Supabase project's connection dialog. Check the selected direct/pooler mode, username, port, password URL encoding, network IPv4/IPv6 support, and project availability.
- **Prisma generation failure:** run `npm ci`, then `npm run db:generate`; confirm Node.js meets the prerequisite range and inspect the first Prisma error.
- **Migration error:** confirm `DIRECT_URL` is a direct connection, `DATABASE_URL` is configured, the database is reachable, and the database role can create tables and the required shadow database. If it cannot create databases, configure a separate `SHADOW_DATABASE_URL`. Never point it at the main database. Do not reset the main database to resolve a migration error.
- **TypeScript or build error:** run `npm run typecheck`, `npm run lint`, and `npm run build` separately to locate the failing check.

## Implemented scope

Implemented: project foundation, Supabase Auth and protected account pages, profile synchronization, transaction/category CRUD and filtering, budget CRUD and progress tracking, recurring schedules with explicit occurrence recording, and transaction-based financial reports.

Deferred: financial accounts, savings goals, debts, recurring budgets, external notifications, and PDF exports.

## Phase 5 — Recurring schedules

A recurring rule describes expected income or expense. A scheduled occurrence is created for each due date, but it does not enter financial totals. Use **Record paid** or **Record received** to create one linked transaction in the existing ledger. That transaction is included in dashboard totals and expense budget calculations exactly like a manually entered transaction. Deleting the generated transaction returns its occurrence to scheduled so it can be recorded again.

The dashboard's **Recurring** page supports daily, weekly (one selected weekday), monthly, and yearly schedules with intervals, optional inclusive end dates, and optional maximum occurrence counts. Monthly dates clamp to short months while retaining the selected day (January 31 → February 28 → March 31); end-of-month remains end-of-month. Yearly February 29 schedules use February 28 in common years and return to February 29 in leap years. Weekly schedules choose the first matching weekday on or after the start date, then repeat every configured number of weeks.

The occurrence processor creates due rows only. It never records payments automatically. Past-due dates are materialized oldest-first in bounded batches; another run continues from the saved cursor. Skipped occurrences count toward the maximum count. Pausing prevents new occurrences and blocks recording until resumed; resuming catches up from the saved cursor. Cancelling preserves history and cancels still-scheduled rows. Editing the recurrence pattern cancels pending rows and recalculates the cursor from today; already recorded transactions and terminal history are retained. Processing and transaction creation use database transactions, row locks, and unique constraints for retry and concurrency safety. A failed record operation rolls back and leaves the occurrence scheduled for retry.

The repository has **no production scheduler configured**. Users can check due schedules from the Recurring page. To enable automatic due-row preparation, set a server-only `RECURRING_JOB_SECRET` to a random value of at least 32 characters in the deployment environment and configure an external scheduler to POST to `/api/cron/recurring` with `Authorization: Bearer <secret>`. Example:

```sh
curl -X POST "$APP_URL/api/cron/recurring" \
  -H "Authorization: Bearer $RECURRING_JOB_SECRET"
```

The endpoint returns batch counts only, accepts POST only, compares the bearer token in constant time, and returns 503 if the secret is not configured. Keep the secret in the scheduler's secret store; never use a `NEXT_PUBLIC_` variable. Run `npm run db:status`, `npm run db:deploy`, and `npm run db:status` when applying this and future migrations to a deployment. Run `npm run db:generate` after schema changes; run `npm test` or the focused `npm run test:recurring` for recurrence rules.

No transaction is generated before its scheduled date. Expected future or overdue amounts remain separate from actual income and expenses. The recurring list currently exposes up to 100 recent occurrences per rule and the overview lists up to 25 scheduled items at a time; the batch processor caps each invocation at 500 occurrences across 50 rules.

## Phase 6 — Financial reports

The authenticated **Reports** page at `/dashboard/reports` calculates reports only from the signed-in user's transaction rows. It supports this/previous month, selected month, last 3/6/12 calendar months, this/previous year, selected year, the last 10 years, and custom inclusive dates up to ten years. A selected current year is year-to-date and compared with the matching dates in the previous year; completed years compare with the previous full year. Month views compare with the prior calendar month. Custom comparisons can specify a second inclusive date range; otherwise the comparison uses the immediately preceding equal number of days.

Filters include income/expense type, an owned category, minimum/maximum exact BDT amount, and description/category search. They apply to report totals, trend data, category summaries, largest expense, drill-down, and CSV export. A trend chart groups ranges up to 62 days daily, up to 120 days weekly, and longer ranges monthly. Responsive SVG charts use server-side PostgreSQL aggregates and contain no sample values. Category rows show totals, shares, counts, average transaction amounts, and expense changes. Income breakdown uses the existing income categories.

Summary values use positive `DECIMAL(12,2)` transaction amounts and calculate net cash flow as income minus expenses. Average daily expenses divide by all calendar days in the selected period. Empty comparison baselines are labeled new/no activity instead of showing a fabricated percentage. Uncategorized transactions cannot exist in the current schema because every transaction requires a category. Scheduled recurring occurrences and rules are excluded until recorded as ordinary linked transactions.

Budget context lists up to 50 budgets overlapping the report period. Actuals include expenses in both the report and budget date ranges (plus active category/amount/search filters); when only part of a budget period overlaps, the full budget limit is shown without proration. Overlapping budgets remain separate monitoring views and are never added to financial totals. CSV export includes filtered transaction rows, quotes fields, adds a UTF-8 BOM, neutralizes formula-like user text, and sends `private, no-store` headers. Exports above 100,000 rows are rejected; narrow the period or filters. PDF export is not implemented.

## Applying the Phase 3 migration

Migration `20261028130000_financial_transactions` was generated, reviewed, and applied successfully to the configured Supabase database. For future databases, apply committed migrations with:

```bash
npm run db:status
npm run db:deploy
npm run db:status
```

`db:deploy` applies pending migrations and does not require `SHADOW_DATABASE_URL`. Do not use `db:migrate` or reset commands against a production or otherwise unintended database.

Phase 4 migration `20261028140000_budgets` was generated, reviewed, and applied successfully to the configured database. `npm run db:status` reports the migration history is current. For a future database, use the same `db:status` → `db:deploy` → `db:status` workflow.

Phase 5 migration `20261028150000_recurring_transactions` adds recurring rules, scheduled occurrences, and an optional transaction-origin link; it was applied to the configured database. Verify with `npm run db:status` before deploying the application.

## Phase 7: Savings goals

Savings goals are private, owner-scoped plans with BDT targets, optional target dates, lifecycle status, and an append-only activity ledger. Initial saved amounts are recorded as contribution activities. Current allocation is derived from contributions minus withdrawals; neither activity creates income/expense transactions or changes budgets. The application does not verify bank balances, and the same funds may be allocated to more than one goal.

Active goals accept contributions and withdrawals. Paused goals accept neither until resumed. Reaching the target completes an active goal automatically; increasing its target above the allocation returns it to active. Withdrawals from completed goals are allowed and reopen the goal if allocation falls below target. Cancelled goals and all activity history remain visible and immutable. Goal status mutations and activities lock the owned goal row; database idempotency keys protect goal creation and activity entries against repeated submissions. Withdrawals cannot exceed the ledger-derived amount, including concurrent requests.

Progress percentages show the actual ratio, including values above 100%, while progress bars cap visually at 100%. Milestones (25%, 50%, 75%, 100%) describe current progress and may become unmet after a withdrawal. Required rates use remaining calendar days, a seven-day week, and an average Gregorian month of 365.2425 ÷ 12 days. Historical completion estimates require at least three activities spanning 30 days and use net recorded activity; estimates are descriptive and not guarantees. Goal reports use activity dates and keep contributions, withdrawals, net goal activity, and current active allocations separate from transaction income/expenses.

Migration `20261028160000_savings_goals` creates the goal and activity ledger with ownership foreign keys, positive-amount constraints, read-only owner RLS, and indexes. `20261028161000_goal_idempotency` adds database-enforced request keys. `20261028162000_immutable_goal_activities` prevents activity updates and deletion at the database level. All Phase 7 migrations are applied to the configured database. For other databases, use the standard `db:status` → `db:deploy` → `db:status` workflow.

Goal rule and validation tests are included in `npm test`. Authenticated browser workflows and cross-user checks require a configured Supabase session.

## Phase 8: Production hardening, settings, and personal data exports

The Settings area reuses the existing profile-name update and Supabase password-change flows. Supabase remains the source of truth for sign-in email, so email editing is not offered. The product has one currency (BDT) and one financial calendar (Asia/Dhaka); currency conversion, custom time zones, themes, and duplicate preference storage are intentionally not presented. Account deletion is not offered: the current profile/financial foreign-key retention model and absence of a configured Supabase Auth Admin deletion workflow make a one-click delete unsafe. Users can sign out and request account assistance through their Supabase project owner.

The personal export endpoint `/api/dashboard/settings/export` provides a versioned JSON archive and individual CSV files for categories, transactions, budgets, recurring rules and occurrences, savings goals, and goal activity. Exports derive the owner from the verified Supabase session, select only that user's rows and related labels, omit database ownership IDs, idempotency keys, authentication metadata, tokens, and credentials, and use private no-store responses. JSON preserves BDT amounts as fixed two-decimal strings, calendar dates as `YYYY-MM-DD`, and timestamps in UTC ISO-8601. CSV uses UTF-8 with BOM, RFC-style quote escaping, CRLF rows, and formula-injection protection. The JSON archive has a 50,000 total-record cap; an individual CSV has a 100,000-row cap. This is a user data archive, not a restorable database backup. ZIP and date-filtered archive exports are not implemented; use the existing filtered report CSV when a narrower transaction range is needed.

Exports, including report CSV, are limited to 10 requests per authenticated account in a shared PostgreSQL 15-minute window. Atomic database upserts enforce the quota across application instances; this is not an in-memory limiter. Expired per-user buckets are cleaned as the account exports again. The new migration adds nullable transaction request IDs with a unique owner/request index (recurring-generated transactions remain compatible) and a private rate-limit bucket table with an owner foreign key, check constraints, RLS enabled, and no browser role grants. Prisma uses the configured server-side `DATABASE_URL`; owner filtering is enforced in the DAL/actions and does not assume Supabase RLS protects a privileged server database role. The configured runtime connection was verified as PostgreSQL role `postgres` with `rolbypassrls=true`; Prisma authorization therefore depends on the server-only, authenticated, owner-scoped DAL, not the Data API RLS policies. Before production, provision and verify a dedicated least-privilege runtime role and connection string; do not use the database owner for normal application traffic.

The proxy emits a fresh nonce CSP per request, permits only same-origin scripts plus nonce-authorized Next scripts, permits the configured Supabase origin for auth/network connections, and denies framing and plugin content. Inline styles remain allowed because the existing UI uses React style attributes for category colors; development additionally allows `unsafe-eval` for Next debugging. Standard headers include `nosniff`, strict-origin referrer policy, frame denial, a restrictive permissions policy, and production-only one-year HSTS. Nonce CSP requires request-time rendering, so public pages lose fully static HTML prerendering; verify the production build and any future third-party scripts/styles before adding integrations. The configured `NEXT_PUBLIC_SUPABASE_URL` is used to construct CSP `connect-src`; no additional environment variables are required.

Profile display-name changes are explicitly validated, account pages keep server-side session checks, and every financial action/query continues to derive ownership from the authenticated user. Ordinary transaction creation now uses a per-form UUID request key backed by a unique database constraint; a repeated submission resolves to the already-created transaction. Savings activity retains its existing row locks and idempotency protections. Export queries use repeatable-read snapshots, bounded record counts, one query per dataset rather than N+1 joins, and static filename allowlists.

Production operations still require the owner to configure Supabase redirect URLs and HTTPS `APP_URL`, use secret-managed database credentials, review backups/PITR in Supabase, and configure external error monitoring. This repository does not verify that database backups or external monitoring are enabled, and it does not deploy the application. Apply committed migrations with `npm run db:status`, review SQL, then `npm run db:deploy` and verify status. The Phase 8 migration is `20261028170000_production_readiness`.

## Validation results

The unit test suite uses Node's built-in test runner and does not require a database. End-to-end UI checks still require a configured Supabase session.

| Check | Result | Details |
| --- | --- | --- |
| Lint | PASS | `npm run lint`. |
| TypeScript | PASS | `npm run typecheck`. |
| Prisma schema | PASS | `npm run db:validate` and `npm run db:generate`. |
| Unit tests | PASS | `npm test`: 35 finance, budget, recurrence, report date, exact-money, comparison, category, and CSV tests. |
| Production build | PASS | `npm run build` completed with Next.js 16.4.3 and Cache Components. |
| Migration application | PASS | `20261028130000_financial_transactions` applied successfully; migration status reports current. |
| Phase 4 migration | PASS | `20261028140000_budgets` applied successfully; RLS, authenticated SELECT, constraints, indexes, and aggregation SQL were verified against PostgreSQL. |
| Phase 5 migration | PASS | `20261028150000_recurring_transactions` applied successfully. |
| Database changes for Phase 6 | PASS | No migration required; reports use existing transactions, categories, and budgets. |

## Manual report verification

After signing in, add these transactions in the selected month: income BDT 10,000 (Salary), expense BDT 1,000 (Food), and expense BDT 2,000 (Housing). The report should show income BDT 10,000, expenses BDT 3,000, net BDT 7,000, and category shares of about 33.33% and 66.66% (rounding may leave a 0.01% difference). Open the summary/category/chart drill-downs and confirm the Transactions page filters. Export CSV and confirm the rows and amounts match. Add an unrecorded recurring occurrence and verify totals stay unchanged; record it and confirm it contributes exactly once. Compare a current month/year and verify the comparison dates; test inclusive custom boundaries and a zero-activity baseline. Reconcile budget actuals with the Budgets page over the overlapping dates.

Database aggregation and authenticated browser/export checks require the configured Supabase session. Pure calculation tests do not require a database. The CSV route caps exports at 100,000 rows and does not include a summary section.

## Manual recurring schedule verification

After signing in and applying migrations:

1. Create an expense schedule (for example, BDT 2,500 for a category budgeted this month) with a start date of today. Use **Check due schedules** to materialize it.
2. Verify the due occurrence is shown as expected and dashboard income/expense totals and budget progress are unchanged.
3. Record it as paid. Confirm exactly one transaction appears with the rule's amount, category, and scheduled date; verify the expense affects the matching category and overall budgets once.
4. Repeat **Check due schedules** and the record request; confirm no duplicate transaction can be created for the occurrence.
5. Try to access another user's rule or occurrence ID and confirm it is not found. Try a category of the wrong type and confirm creation is rejected.
6. Test pause/resume, skip, cancellation, and edits. Confirm pending occurrences are cancelled on schedule changes, processed transactions remain unchanged, and a paused rule must be resumed before a due occurrence can be recorded.
7. Use dates at month-end and around February 29 to confirm the documented clamp behavior. Test end dates, maximum count, and past-due catch-up.
8. Confirm no automatic payment is created by the scheduler endpoint; it only materializes due items. A production scheduler remains a separate deployment setup as described above.

Browser and cross-user checks require an authenticated Supabase session. Database-level concurrent processing is protected by locks and unique constraints, but no external scheduler or multi-worker concurrency environment is configured in this repository.

## Manual budget verification

After signing in:

1. Create an overall monthly budget and a category monthly budget for the same month; confirm both are allowed and are not added together.
2. Try creating a duplicate overall period and duplicate category/period; confirm the app reports a conflict, including when submissions race.
3. Create custom periods and test the inclusive first/last dates; reject invalid ranges, amounts, and malformed categories.
4. Record expenses and income inside/outside a budget period; verify only owned expenses within the period are counted and category budgets match only their selected category.
5. Edit, delete, reassign, or change the date/type of a transaction and verify the dashboard and budget detail recalculate.
6. Test 79.9%, 80%, exactly 100%, and over 100%; confirm status and remaining/over amounts, including on completed historical periods.
7. Create future and past monthly budgets (including February/leap-year periods); verify not-started/completed labels and historical totals.
8. Filter and paginate budgets by scope, period, category, status, and month. Attempt to open or mutate a different user's budget ID.
9. Confirm a category with a budget cannot be deleted, and deleting a budget leaves transactions intact.
10. Review the dashboard and budget forms/list/detail at mobile, tablet, and desktop widths; verify keyboard operation and readable status text.

## Manual transaction verification

After signing in:

1. Visit the dashboard and confirm default categories appear without duplicates after refresh.
2. Create income and expense transactions with valid decimal amounts; try zero, negative, over-precision, and oversized values and confirm they are rejected.
3. Create same-name categories under different types and users; verify normalization prevents duplicate names only within the same user/type.
4. Try assigning an expense category to income, editing another user's transaction/category ID, or deleting a category with transactions; each operation must be rejected.
5. Search, filter by type/category/date/amount, change sort order, and page through results while checking query parameters persist.
6. Check dashboard totals against transactions dated in the Dhaka calendar month and verify net is income minus expenses.
7. Verify the Supabase Data API exposes only the signed-in user's rows and does not permit direct client writes.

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
11. Verify `anon` has no profile privileges and authenticated JWTs can only access their own profile row.

These authentication checks require a configured Supabase Auth project and email delivery. Financial persistence checks additionally require the Phase 3 migration to be applied.

## Phase 9 — UI and accessibility foundations

The visual system uses a light financial workspace canvas, navy application navigation, blue primary actions, and teal/red semantic financial indicators. Shared tokens and presentation rules live in `app/premium.css`; route styles continue to live with the existing global, budget, recurring, reports, goals, and settings stylesheets. Inter and Manrope are loaded through `next/font` and self-hosted by the production build.

The workspace navigation keeps its existing destinations and shows active-route state. At mobile widths it collapses into an accessible menu button with Escape dismissal and keyboard focus restoration. Shared surfaces, forms, tables, filters, badges, and empty states now use consistent spacing, focus, border, and reduced-motion behavior. The marketing preview is explicitly labeled illustrative and no longer claims finance tracking is a future feature.

No database, financial calculation, authentication, form field, API contract, URL, or server-action behavior was changed for the visual refresh. Responsive CSS targets narrow mobile, tablet, and desktop widths, but this environment did not produce browser screenshots; inspect authenticated finance screens and the mobile menu in a browser before release.
