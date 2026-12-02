# Home Hero

A home-services marketplace for Bangladesh. Customers find a trusted professional, book a time slot, pay
after the provider accepts, and confirm the job when it's done. Providers publish their own services, get
paid through Stripe, and upgrade from a Free plan to Pro or Business. The whole app works in **English and
Bangla**, with prices shown in taka in Bangla.

- **Web app:** https://home-hero-web.vercel.app
- **API:** https://home-hero-api.vercel.app

## Repositories

| Part | Where | Stack |
|---|---|---|
| Web app | [`/frontend`](frontend) in this repo | Next.js 16, React 19, Tailwind CSS 4, TypeScript |
| API | [home-hero-backend](https://github.com/sultanafardhowsy/home-hero-backend) (separate repo) | Express 5, MongoDB, Stripe, Vercel Blob, Gemini |
| Mobile app | [`/mobile`](mobile) in this repo | Expo (React Native) — early prototype, not connected to the API yet |

The `backend` entry in this repo is an old placeholder; the API's code and documentation are in the
backend repository linked above.

## What's in it

**Customers**
- Search services by keyword, category, area, price and verified providers; service and provider pages
  with photos and reviews.
- Book a free one-hour slot, pay with Stripe once the provider accepts, cancel with a clear refund
  (full up to 24 h before, then 50%).
- Confirm the finished job or report a problem; leave a review; save services; print receipts.

**Providers**
- Approval once with private ID documents; publish services with photos and prices per hour or job.
- Weekly working hours, job flow (on the way → in progress → done), insights and earnings.
- Plans: Free (1 service), Pro (5), Business (unlimited); automatic payouts with Stripe Connect or
  manual payouts by the admin.

**Admins**
- Approvals, disputes (release payment or refund), categories, plans, platform settings (commission,
  refund rules), payouts, user suspension and a read-only audit log.

**Everywhere**
- English and Bangla, light and dark mode, AI assistant and cost estimator, notifications, installable on
  phones (web app manifest), security headers and rate limits.

## Running locally

1. Start the API (see the [backend README](https://github.com/sultanafardhowsy/home-hero-backend#getting-started)).
   It runs on http://localhost:5000.
2. Start the web app:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

   Open http://localhost:3000. Details in [frontend/README.md](frontend/README.md).

## Deployment

Both parts run on Vercel. The web app redeploys automatically on every push to `main` (Vercel project
root directory: `frontend`). The API is deployed from its own repository.
