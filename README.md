This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Analytics, System Status & Logs

The admin panel (`/admin`) has three monitoring pages:

- **`/admin/analytics`** — page views, unique visitors, top pages, referrers,
  clicks and scroll depth, charted over 7/30/90 days.
- **`/admin/status`** — environment variable check, Supabase connectivity +
  latency, public API route health, runtime/deployment info.
- **`/admin/logs`** — errors and events recorded by the app (filter by level,
  search, paginate), plus a link to Vercel's runtime logs.

### One-time setup

1. Run `scripts/create_analytics.sql` in the Supabase SQL editor. It creates
   `page_views`, `events`, `app_logs` (RLS enabled, service-role only) and the
   `analytics_summary()` rollup function.
2. `@vercel/analytics` is already installed and `<Analytics />` is mounted in
   `src/app/layout.tsx` — enable **Analytics** once in the Vercel dashboard
   (Project → Analytics) for Vercel's own pageview dashboard.

### How tracking works

- `src/components/AnalyticsProvider.tsx` records a pageview on every route
  change and scroll milestones (25/50/75/100%) once per page view.
- Clicks are instrumented in `Navbar`, `Hero`, `Projects`, `BlogPreview`,
  `blog/[slug]`, `Contact` and `ShareButton`.
- Events are queued client-side and flushed with `sendBeacon` to
  `POST /api/track`, which validates the payload, drops bots and ignores
  `/admin`, `/api` and `/login` paths.
- Tracking is **off in development** unless `NEXT_PUBLIC_TRACKING_ENABLED=true`.
- Visitors are identified only by an anonymous id in `localStorage` — no
  cookies, no personal data.

### Data retention

Rows accumulate indefinitely. To trim them, uncomment the `DELETE` statements
at the bottom of `scripts/create_analytics.sql` and run them occasionally (or
schedule them with a Supabase cron job).
