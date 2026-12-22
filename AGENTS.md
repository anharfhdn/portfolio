<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# AGENTS.md — Portfolio Web (Anhar Fahrudin)

Canonical guidance for AI agents working in this repository. Read this first —
it exists so you do not have to re-explore the codebase. `CLAUDE.md` points
here (`@AGENTS.md`).

## Project overview

Personal portfolio for **Anhar Fahrudin — Full-Stack Engineer**, live at
`https://anharfhd.space`. One Next.js app: marketing landing page, blog, and a
password-protected admin CMS. All data lives in **Supabase (Postgres)**.

- No ORM — queries go through `@supabase/supabase-js` directly.
- No Web3. Wallet/chain/contract code was deliberately removed in `4ca3fb8`;
  do not reintroduce it unless explicitly asked.

## Stack (verified, not aspirational)

| Layer | Used in this repo |
|---|---|
| Framework | Next.js **16.3** App Router + Turbopack, React 19, TypeScript 5, Node 24 |
| Styling | Tailwind CSS **v4** — CSS-first, `@import "tailwindcss"` + `@theme inline` in `src/app/globals.css`. **There is no `tailwind.config.js`.** `tw-animate-css` |
| UI | `src/components/ui/*` (shadcn-style over Radix), lucide-react, @tabler/icons, @headlessui/react, sonner (toasts), framer-motion |
| Charts | recharts (`/admin/analytics`) |
| Blog | `marked` + `katex` + `highlight.js`, editor in `src/components/MarkdownEditor.tsx` |
| Data | `@supabase/supabase-js` — anon key client + service-role server client |
| Validation | `zod` v4 |
| Fonts | `Host_Grotesk` → `--font-host-grotesk` (`src/app/layout.tsx`) |
| Auth | Custom HMAC cookie (`src/lib/admin.ts`) — **not** better-auth |

**Installed but unused (0 usages in `src/`) — do not wire up or document as
active:** `better-auth`, `stripe`, `autumn-js`, `drizzle-orm`,
`@libsql/client`, `bcrypt`, `react-syntax-highlighter`. `NEXT_PUBLIC_WC_PROJECT_ID`
is a leftover from the removed Web3 stack.

## Directory map

```
src/
├── app/
│   ├── layout.tsx              # Root layout, font, metadata, <Analytics />
│   ├── page.tsx                # Landing: Hero, About, Projects, Experience,
│   │                           #   BlogPreview, Philosophy, Contact
│   ├── globals.css             # Tailwind v4 config, theme vars, .grid-bg
│   ├── login/                  # Admin login
│   ├── blog/                   # Public listing + blog/[slug]
│   ├── admin/                  # Each section = page.tsx (server guard) + *Client.tsx
│   │   ├── AdminClient.tsx     # Dashboard with live stat cards
│   │   ├── blog/ projects/ skills/ experience/ settings/
│   │   └── analytics/ status/ logs/
│   └── api/
│       ├── track/              # Public analytics ingest (POST only)
│       ├── admin/              # login, logout, analytics, stats, status, logs
│       └── blog/ projects/ skills/ experience/ settings/
├── components/
│   ├── AnalyticsProvider.tsx   # Pageviews + scroll depth
│   ├── ClientProviders.tsx     # Theme, Aurora, ClickSpark, analytics, toaster
│   ├── Navbar.tsx Footer.tsx ShareButton.tsx MarkdownEditor.tsx
│   ├── sections/               # Landing sections (Hero, About, ...)
│   └── ui/                     # shadcn-style primitives
└── lib/
    ├── admin.ts                # HMAC admin cookie: isAdminRequest / requireAdminPage
    ├── analytics.ts            # Client tracker (sendBeacon queue)
    ├── adminAnalytics.ts       # Typed fetch helpers for admin pages
    ├── logger.ts               # logEvent / logError → app_logs
    ├── supabaseClient.ts       # Anon (public reads)
    ├── supabaseAdmin.ts        # Service role (server only)
    ├── blog/ projects/ skills/ experience/ settings/   # Data helpers (fetch wrappers)
    ├── status.ts reorder.ts utils.ts admin-config.ts
scripts/*.sql                   # Migrations — gitignored, run by hand (see below)
```

There is **no** `contracts/`, `wallet.config.ts`, or `visual-edits/` — older
guides mention them; they no longer exist.

## Commands

```bash
npm run dev        # next dev → http://localhost:3000
npm run build      # next build (must pass; ignoreBuildErrors is false)
npm run start
npm run lint       # eslint .
npm run format     # prettier --write .
npx tsc --noEmit   # typecheck (no npm script for this)
```

**Verification gate before every commit:** `npx tsc --noEmit` →
`npm run lint` → `npm run build`. All three must pass (lint has some
pre-existing warnings; errors are not acceptable).

## Path aliases (`tsconfig.json`)

```
@/*              → ./src/*
@/components/*   → ./src/components/*
@/sections/*     → ./src/components/sections/*
```

Always use these; never relative `../../../`.

## Styling conventions

- Merge conditional classes with `cn()` from `src/lib/utils.ts` — never
  concatenate strings by hand.
- Tailwind v4: theme tokens are declared in `globals.css` (`@theme inline`),
  not in a config file. Accent color is emerald (`text-emerald-600`,
  `hover:border-emerald-500/50`); cards are `rounded-3xl`/`rounded-2xl`.
- `Card` already applies `gap-6 py-6` — add `gap-0` when you control spacing
  with margins.

## Data layer & SQL migrations

- Public reads: `import { supabase } from "@/lib/supabaseClient"` (anon key).
  Server/admin writes: `getSupabaseAdmin()` (service role) — **only** inside
  API routes, never in client components.
- Tables: `posts`, `projects`, `skills`, `experience`, `site_settings`,
  `page_views`, `events`, `app_logs` (see `scripts/*.sql`).
- **Migrations are manual:** write/run SQL in the Supabase SQL editor from
  `scripts/*.sql`. The `scripts/` dir and `*.sql` are gitignored (a few old
  `.sql` files are tracked from before that rule).
- Blog posts have `status`: `published` | `draft` | `archived`. Public APIs
  must filter to `published`; admin uses `?scope=admin`.

## API route conventions

Every route follows the same shape (see `src/app/api/blog/route.ts`):

```ts
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { isAdminRequest } from "@/lib/admin";
import { logError } from "@/lib/logger";

function jsonResponse(data: unknown, status = 200): Response { /* ... */ }
function jsonError(message: string, status = 500): Response { /* ... */ }

export async function GET(req: Request): Promise<Response> {
  try {
    if (!isAdminRequest(req)) return jsonError("Unauthorized", 401);
    // ...
  } catch (err) {
    logError("api/<name>", err);
    return jsonError((err as Error)?.message || "Unknown error", 500);
  }
}
```

- Guard every admin route with `isAdminRequest(req)`.
- Guard every admin page with `await requireAdminPage("/admin/<section>")`
  in its `page.tsx`.
- Validate public payloads with `zod` (see `src/app/api/track/route.ts`).

## Analytics & logging

- **Tracking** is off in development unless `NEXT_PUBLIC_TRACKING_ENABLED=true`
  (on automatically in production).
- Pageviews fire on route change; scroll depth (25/50/75/100%) fires once per
  page view — `src/components/AnalyticsProvider.tsx`.
- **To instrument a new click:** `import { trackEvent } from "@/lib/analytics"`
  then `trackEvent("event_name", { key: value })`. It shows up under that name
  in `/admin/analytics` → "Clicks & interactions" (add a display label in
  `EVENT_LABELS` in `AdminAnalyticsClient.tsx`).
- Ingest endpoint `POST /api/track` drops bots and ignores `/admin`, `/api`,
  `/login` paths. Visitors are identified by an anonymous `localStorage` id —
  no cookies, no personal data.
- **Logging:** `logEvent(level, source, message, meta)` / `logError(source, err)`
  write to `app_logs` and mirror to the server console. Use them in catch
  blocks and for notable events (e.g. login failures are throttled). View at
  `/admin/logs`.
- Runtime `console.log` output from serverless functions is only readable in
  Vercel's own logs — the app cannot fetch it back.

## Environment variables (`.env`, gitignored)

```
NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY   # anon, public
SUPABASE_SERVICE_ROLE_KEY                                  # server only
ADMIN_PASSWORD                                             # admin login
NEXT_PUBLIC_BASE_URL                                       # build-time settings fetch
NEXT_PUBLIC_ADMIN_ENDPOINT / NEXT_PUBLIC_WC_PROJECT_ID     # present but unused
NEXT_PUBLIC_TRACKING_ENABLED                               # tracking override
```

Gotcha: `.env` sets `NEXT_PUBLIC_BASE_URL=http://localhost:3001`, so
`npm run build` logs a harmless `ECONNREFUSED` unless that server is running.
Never commit `.env` or any secret.

## Gotchas

- **Next.js 16 has breaking changes.** Read
  `node_modules/next/dist/docs/` before writing Next-specific code; do not
  rely on training-data knowledge of the App Router.
- The `nextjs-agent-rules` block at the top of this file is regenerated by
  `next dev`. Keep it intact and commit it if it changes.
- Do not edit generated/derived files: `.next/`, `tsconfig.tsbuildinfo`,
  `next-env.d.ts`, `posts_rows.sql` (a data dump).
- ESLint is intentionally relaxed (`no-unused-vars` off, `no-explicit-any`
  off, `exhaustive-deps` off, `set-state-in-effect` warn). Do not tighten
  rules without asking.
- `next.config.ts`: `images.remotePatterns` allows all hosts on purpose;
  `output` is `standalone` only when not on Vercel.
- `src/lib/admin-config.ts` (`getAdminPath`) exists but is unused — admin
  routes are hardcoded at `/admin`.

## Git conventions (strict)

**Commit messages — Conventional Commits:**

```
type(scope): subject          e.g. feat(admin): add analytics page
```

- Types: `feat` `fix` `docs` `chore` `refactor` `style` `test` `perf` `ci`
- Scopes (when relevant): `admin` `api` `blog` `ui` `analytics` `deps` `config` `auth`
- Subject: imperative, lowercase, ≤ 72 chars, no trailing period.
- Body: **why** the change was made, wrapped at 72 chars. Prefer including it.

**Before every commit** — run and pass: `npx tsc --noEmit`, `npm run lint`,
`npm run build`.

**Staging:**

- Stage explicit paths for the change you made. **Never** `git add -A` or
  `git add .`.
- One logical change per commit; no mixed WIP.
- If `package.json` changes, `package-lock.json` goes in the **same** commit.
- If unrelated changes are already in the working tree, commit only your
  paths and report what you left behind.

**Never commit:** `.env`, `.idea/`, `.vscode/`, `.next/`,
`tsconfig.tsbuildinfo`, `node_modules`, secrets, unrelated user work.

**Pushing:**

- **Never push unless the user explicitly says to push.**
- `main` only. No force push, no amending or resetting pushed commits.
- After pushing, report the commits pushed and anything left unpushed.
