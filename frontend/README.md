# Home Hero — web app

The customer, provider and admin website for Home Hero. It talks to the
[Home Hero API](https://github.com/sultanafardhowsy/home-hero-backend).

- **Live:** https://home-hero-web.vercel.app
- **Stack:** Next.js 16 (App Router, React 19, React Compiler) · Tailwind CSS 4 · TypeScript · lucide icons

## Getting started

```bash
npm install
npm run dev          # http://localhost:3000 (needs the API on http://localhost:5000)
```

| Script | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |

## Configuration

Create `.env.local` (all optional for local work):

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:5000` | Where the API is |
| `NEXT_PUBLIC_SITE_URL` | `https://home-hero-web.vercel.app` | Used for page links, the sitemap and robots.txt |
| `NEXT_PUBLIC_REALTIME` | on | Set to `false` when the API runs on serverless hosting (no live chat) |
| `NEXT_PUBLIC_USD_TO_BDT` | `120` | Rate for showing taka in Bangla (display only; Stripe charges USD) |

## Pages

| Path | What it is |
|---|---|
| `/` | Home page with search |
| `/search` | Search with filters (keyword, category, area, price, verified, sort); filters live in the URL |
| `/services` | Categories with a quick booking window |
| `/services/[id]` | A provider's service: photos, details, reviews, booking with free time slots |
| `/providers/[id]` | A provider's public profile |
| `/pricing` | Provider plans (Free / Pro / Business) |
| `/ai-estimator` | AI cost estimate for a repair |
| `/login`, `/register` | Sign in / sign up (customer or provider) |
| `/account` | Change password, sign out of all devices |
| `/dashboard/customer` | Bookings, payment, cancel with refund, confirm or report a problem, reviews, saved services |
| `/dashboard/provider` | Approval, services and photos, working hours, jobs, insights, payouts, plan |
| `/dashboard/admin` | Tabs: Overview, Approvals, Disputes, Catalog, Settings, Audit log |
| `/bookings/[id]/receipt` | Printable receipt for a paid booking |
| `/chat` | Live chat for a booking (only with a long-running API) |

Service and provider pages are rendered on the server with their own titles, descriptions and
structured data. `sitemap.xml`, `robots.txt` and the web app manifest are generated from `src/app`.

## How it's organised

```
src/
  app/                    pages (App Router), sitemap, robots, manifest
  components/
    admin/                admin dashboard tabs
    booking/              booking form with time slots, disputes
    dashboard/ui.tsx      shared dashboard building blocks
    listing/              service cards, saved-service heart, reviews
    provider/             my services, approval card, insights
    ui/                   base components (button, card, input, ...)
    Navbar.tsx, AIChatBot.tsx, LanguageMenu.tsx, NotificationBell.tsx
  lib/
    api.ts                apiFetch/apiUpload, shared types; signs out when a login is no longer valid
    server-api.ts         data fetching for server components
    translations.ts       all English and Bangla text
    i18n.ts               Bangla for server messages and notifications, Bangla digits and dates
    money.ts              dollars in English, taka in Bangla
```

### Language

Every visible string lives in `src/lib/translations.ts` under `en` and `bn` (the Bangla object must
have the same keys). Messages that come from the API are translated in `src/lib/i18n.ts`. Pick the
language from the **Language** menu; the choice is saved in the browser.

### Logins

The login (with its token) is stored in `localStorage`. If the API rejects it (expired, password
changed, signed out everywhere, suspended) the app clears it and returns to the login page. On each page
load the navbar re-checks the account, so a changed role (e.g. promoted to admin) applies straight away.

## Security headers

`next.config.ts` sends a Content-Security-Policy (scripts and connections limited to this site and the
API), plus `X-Frame-Options: DENY`, HSTS, `nosniff`, a referrer policy and a permissions policy. If you
add a third-party script, image host or API, allow it there.

## Deployment

Vercel, project root directory `frontend`. Every push to `main` deploys to production. Set
`NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_REALTIME=false` in the Vercel project.

`package.json` lists the Linux builds of `lightningcss` and `@tailwindcss/oxide` as optional dependencies
so Vercel's Linux build finds them; keep their versions in step with the main packages when upgrading
Tailwind.
