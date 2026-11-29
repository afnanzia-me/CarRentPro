# CarRentPro — vanilla frontend + original backend

> **Update (Nov 2026):** the original React/Next.js interface has been restored. `middleware.ts` no longer
> rewrites `/dashboard/*` to `public/static/app.html`; it only enforces login. The vanilla files in
> `public/static/` are kept but are no longer used. Start with `npm run dev` and open `http://localhost:3000`.

## Architecture
- Frontend: `public/static/app.html`, `app.css`, `app.js` (plain HTML, CSS, JavaScript, no React).
- Backend: original Next.js 14 API routes, NextAuth credentials authentication, Prisma ORM and Microsoft SQL Server.
- `middleware.ts` authenticates dashboard and API requests and rewrites `/dashboard/*` to the static HTML application.
- Original React page sources remain in the archive as backend-compatible legacy code. The dashboard URL serves the new HTML frontend.

## Start
1. Install Node.js 18+ and Microsoft SQL Server.
2. `npm install`
3. Copy `.env.example` to `.env` and configure `DATABASE_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET` (do not commit secrets).
4. `npx prisma generate`
5. Apply existing Prisma migrations with `npx prisma migrate deploy` (or follow original DB setup instructions).
6. Optional: `npm run db:seed` — review seed credentials and change all defaults.
7. `npm run dev` and open `http://localhost:3000/login`.

## Scope and limitations
This is an initial working **vanilla frontend shell**, not a pixel-perfect or feature-complete port. It supports navigation, authenticated live API reads, dashboard KPIs, tables, client-side search, and basic create forms for selected entities. Complex booking forms, editing, returns, payment entry, role permission editing, charts, exports and settings editing are not yet ported. Their original backend endpoints and original React source are retained.

The API middleware checks authentication but **does not implement granular role authorization**. Some legacy API routes still lack input validation, transactions and concurrency safeguards. Security hardening and end-to-end testing are required before public deployment.

No real SQL Server connection, build, or browser end-to-end test has been run as part of this conversion.
