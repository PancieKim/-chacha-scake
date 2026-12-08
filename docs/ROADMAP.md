# Roadmap: unfinished work, kept for later

Nothing here is lost. Grouped by who needs to act. "Hooks" says what already exists so the work is small.

## A. Information still needed from the owner

| Item                                                                                                                                                                                 | Where it goes / current state                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Final prices.** Current flavour prices are the draft figures from the handwritten notes.                                                                                           | Admin → Flavours & prices (live instantly). The "Design preview. Prices are draft" footer notice disappears when `SEO_INDEXING=true`.  |
| **Exact social handles / URLs.** Instagram "kim pancie" and Facebook "pancie kim" were given with spaces (not valid in an Instagram username). X and other platforms: none provided. | `SOCIAL_LINKS` env var makes handles clickable and feeds structured data. Add platforms in `packages/shared/src/site.ts` (`SOCIAL`).   |
| **Town / address / opening hours / delivery areas and fees.**                                                                                                                        | `BUSINESS_TOWN` is wired into the footer and structured data. Address and `openingHours` JSON-LD are not built yet (see C).            |
| **Express cakes**: lead times, cut-off, what is offered, price.                                                                                                                      | Home section `#express` is a generic enquiry today.                                                                                    |
| **Giftings**: flower bouquet and money bouquet photos and prices; chocolates.                                                                                                        | Home section `#gifting` has "photos coming soon" placeholders. Easiest: add a "Giftings" collection in the DB and use the cake editor. |
| **Training**: classes, dates, fees, mentoring packages.                                                                                                                              | Home section `#training` is a generic enquiry today.                                                                                   |
| **Photos for Wedding & Engagement and Mini treats.**                                                                                                                                 | Shown as "Coming soon" and kept out of search results until they have a cake. Add cakes in Admin → Cakes.                              |
| **Real customer reviews.**                                                                                                                                                           | Page and moderation are built and empty by design. Share the `/reviews#write` link with past customers.                                |
| **Domain, hosting, Google Business Profile.**                                                                                                                                        | See `docs/SEO-LAUNCH-GUIDE.md`.                                                                                                        |
| The portrait photo was removed on request; the About section is text only.                                                                                                           | Can add any photo later in `HomePage.tsx`.                                                                                             |
| The "Lady in Red" cake photo includes a printed portrait on the cake itself. Left in place as it is a cake photo. Confirm that is fine.                                              | Admin → Cakes → Edit / Delete.                                                                                                         |

## B. Features deliberately not built yet

1. **Online payments and deposits.** M-Pesa (Daraja STK Push) deposit when a quote is accepted, plus an order lifecycle (quote → deposit → confirmed → paid). Hooks: quote `status` field and the `reference` number. The "bag" drawer is an explanatory placeholder.
2. **Shopping bag** for fixed-price items (chocolates, simple bouquets). Quote-only today.
3. **Customer messaging.** Send the quote to the customer (WhatsApp Business API / SMS) and a status page by reference. Today the owner replies with the pre-filled WhatsApp button.
4. **Availability calendar**: block dates, cap cakes per day, express cut-off. Today any future date is accepted and the owner confirms.
5. **Newsletter sending.** Emails are collected and exportable (CSV) but nothing is sent. Needs a provider, double opt-in and unsubscribe links.
6. **Fuller admin**: reorder cakes, several photos per cake, a focal-point picker, more than one admin account, 2-step sign-in, an audit log. (Collections, password change and data deletion are built.)
7. **Reviews extras**: owner replies, link a review to a quote reference ("verified customer"), photos in reviews, a "please review us" message template.
8. **Swahili** version of the site.
9. **Analytics** (privacy-friendly) and tracking of WhatsApp/quote conversions.
10. **Installable app / offline** (the manifest and icons already exist; no service worker).

## C. SEO and content upgrades

- Address, `openingHours` and a map in the structured data, once confirmed (the town field is done).
- Prerender or SSR (the current approach injects head tags and a text version; real prerendering helps non-Google crawlers).
- Per-cake `lastmod` in the sitemap, IndexNow pings to Bing, a per-page generated share image.
- FAQ page and structured data, a "how to order" page, blog/recipes.
- Terms, delivery and cancellation policy pages (a privacy notice exists at `/privacy`; have it reviewed by someone who knows Kenyan data-protection practice).
- Lighthouse in CI with a performance budget; responsive `srcset` and WebP/AVIF image variants.

## D. Engineering follow-ups

- **zod 4.** `npm audit` reports a zod advisory (oversized _array/set_ validation). This code validates no arrays, so it is not reachable, and the audit step in CI is advisory. Do **not** just bump the version: zod 4 changes how `.default()` behaves inside `.partial()`, which would make admin PATCH requests silently overwrite fields with defaults. Migrate with tests for partial updates first.
- Do a trial deploy against a real hosted Postgres; add a staging environment and an automated deploy. (Docker was dropped on purpose; add it back only if wanted.)
- Real Postgres in CI (a service container) in addition to the embedded engine.
- Backups: scheduled `pg_dump` and uploads copy, with a restore drill. Error tracking (e.g. Sentry) and structured logs.
- Redis-backed rate limiting if running more than one instance; run migrations as a separate deploy job rather than at container start.
- An S3/R2 storage backend (storage is already pluggable: `database` and `disk` exist) and automatic deletion of old customer photos (owners can delete any request today).
- Upgrade majors one at a time when ready: NestJS 12, Vite 8, TypeScript 7 (pinned to the lines verified here).
- The admin sign-in check logs one expected `401` in the browser console before showing the login form.
