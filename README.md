# CarRentPro

CarRentPro is a four-role car-rental management system built for a DBMS semester project. It uses Next.js 14, TypeScript, Prisma, and Microsoft SQL Server.

## Modules

- **Admin:** fleet, customers, booking approvals, driver allocation, checkout/returns, finance, expenses, employees, branches, permissions, reports, policies, audit, and notifications.
- **Customer:** registration, vehicle catalogue, date-based booking, rentals, payments, receipts, cancellations, feedback, profile, and notifications.
- **Driver:** assignments, trip execution, schedule, leave, incidents, mileage, profile, and notifications.
- **Car Maintenance:** fitness, repair requests, work orders, inspections, providers, parts usage, costs, service history, and notifications.

## Requirements

- Node.js 20+
- Microsoft SQL Server
- Windows authentication or a dedicated local SQL login
- npm

## Local setup

1. Clone the repository and run `npm ci`.
2. Copy `.env.example` to `.env`; set the SQL Server host, database, NextAuth URL, and a new random secret. Never commit `.env`.
3. Create or restore an empty development database. Do not point destructive tests at production data.
4. Run `npx prisma generate`.
5. Apply versioned schema and SQL objects with `npx prisma migrate deploy`. Do not use `prisma db push` for deployment.
6. Optional seed: set `SEED_ADMIN_PASSWORD` and `SEED_STAFF_PASSWORD`, then run `npm run db:seed`.
7. Start with `npm run dev` and open <http://localhost:3000>.

## Validation

```powershell
node node_modules/typescript/bin/tsc --noEmit
npm run build
node scripts/verify-vehicle-assets.cjs
```

Authenticated smoke/E2E scripts require `TEST_ADMIN_PASSWORD` and `TEST_DEMO_PASSWORD`. Some scripts create disposable records and must run only against a dedicated test database.

## Database

The authoritative model is `prisma/schema.prisma`. All deployable tables, constraints, indexes, procedures, triggers, and views are versioned under `prisma/migrations`. See [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md), [PROJECT_SPEC.md](PROJECT_SPEC.md), and [IMPLEMENTATION_PROGRESS.md](IMPLEMENTATION_PROGRESS.md).

Vehicle artwork under `public/vehicles` is AI-generated representative imagery; see its credit file.
