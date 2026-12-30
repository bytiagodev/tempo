# Tempo Fisioterapia

Website, online booking and clinic backoffice for a small physiotherapy practice in Vila Nova de Gaia, Portugal.

The practice is fictional. This is a portfolio project, built the way an agency would build it for a real client.

- [Clinic website and online booking](https://tempo.bytiago.com/)
- [Backoffice demo](https://tempo.bytiago.com/demo) with one-click sign-in as the receptionist or clinic administrator

## Stack

React 19 and Vite, in plain JavaScript, with React Router (data mode) and Tailwind CSS. Supabase provides Postgres, Auth and Row Level Security. Hosting is Cloudflare Workers with static assets, configured in `wrangler.jsonc`.

## Running it locally

Requires Node 24 (pinned in `.nvmrc`).

```bash
npm install
npm run dev
```

| Script                 | What it does                                    |
| ---------------------- | ----------------------------------------------- |
| `npm run dev`          | Development server with hot reload              |
| `npm run build`        | Production build into `dist/`                   |
| `npm run preview`      | Serves the production build locally             |
| `npm run lint`         | ESLint                                          |
| `npm run format`       | Formats every file with Prettier                |
| `npm run format:check` | Fails if any file is not formatted (used in CI) |
| `npm test`             | Runs the test suite once (used in CI)           |
| `npm run test:watch`   | Runs the tests in watch mode                    |

## Environment

Copy `.env.example` to `.env.local` before running the app. It holds the Supabase project URL and publishable key, both of which are public.

## Project structure

```
src/
  pages/        one folder per area: public/, booking/, backoffice/
  components/   shared UI
  lib/          pure logic, no React, with tests
  hooks/        shared React hooks
supabase/
  migrations/   every schema change, applied with the Supabase CLI
  seed.sql      demo data
```

Folders are created when their first file is.

## Conventions

- Imports use `@/` for `src/` (`import { router } from '@/router'`). The alias is defined twice, in `vite.config.js` for the build and in `jsconfig.json` for the editor. Change both together.
- Line endings are LF everywhere, enforced by `.gitattributes`.
- Code and comments in English, everything a user reads in Portuguese (PT-PT).
