![Tempo’s bent-leg mark alongside a physiotherapist assessing a patient’s knee](docs/tempo-banner.jpg)

# Tempo Fisioterapia

A Portuguese clinic website with online booking and a staff backoffice. The clinic and demo data are fictional.

- [Clinic website and booking](https://tempo.bytiago.com/)
- [Staff demo](https://tempo.bytiago.com/demo) with one-click receptionist and administrator sign-in

<details>
<summary>Screenshots</summary>

![Tempo homepage with assessment price and next available appointment](docs/homepage.jpg)

![Online booking with service durations and prices](docs/booking.jpg)

</details>

## What it does

- Patients choose a service, a physiotherapist, and a time. Availability combines working hours, absences, service duration, and existing appointments.
- Receptionists manage the agenda, appointments, and patient contact records. Administrators also manage working hours, services, and prices.
- Public hours and prices come from the same database as the backoffice. A nightly reset restores the demo data.

## Run locally

Use Node 24 and Docker.

```sh
npm ci
npx supabase start
npx supabase status
```

Copy `.env.example` to `.env.local`. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the local API URL and publishable key from Supabase status.

To enable the staff demo, set `SUPABASE_URL` and `SUPABASE_SECRET_KEY` in your shell from the local Supabase stack and run `npm run demo-users`. Keep the secret key out of the frontend environment file.

```sh
npm run dev
```

## Architecture

- `src/` contains the React, React Router and Tailwind app. Route loaders and actions handle data access. Booking, date and price rules live in `src/lib/`.
- `supabase/` contains the Postgres schema, seed data, Row Level Security policies and database tests. The database enforces appointment conflicts even when two requests arrive together.
- `worker/` serves the production Vite build on Cloudflare Workers.

## Checks

```sh
npm run lint
npm run format:check
npm test
npm run build
npx supabase test db
```

GitHub Actions also runs the Playwright booking and backoffice suites against a disposable local Supabase stack.
