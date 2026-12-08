# @chacha'scakes

Custom cakes, bouquets and baking classes. A React + TypeScript storefront (Vite) and a NestJS API in one repository, built from the static `chachas-site-v7` preview.

**What it does**

- Public site: collections, one page per cake, flavour prices, a "Create your cake" quote form with photo upload, reviews and testimonials, newsletter, search, gallery lightbox. Same look as the static preview.
- Owner admin at `/admin`: cake requests inbox (with the customer's private photos, one-tap WhatsApp reply, status and private notes, and deletion on request), cake and photo editor, collections (add, rename, reorder), flavour prices, review moderation, subscribers (export and removal), password change, and badges for what needs attention.
- A plain-language privacy notice (`/privacy`), consent text on every form, and a crash-proof shell: if a screen ever fails, visitors see a friendly page with a WhatsApp link, not a blank one.
- Search-engine ready: every collection and cake has its own URL, title, description, social preview, structured data and sitemap entry ([SEO guide](docs/SEO-LAUNCH-GUIDE.md)).

## Quick start

Requires Node 22+. No database server and no Docker needed for development (an embedded Postgres is used).

```bash
npm install
cp apps/api/.env.example apps/api/.env      # then set ADMIN_PASSWORD (12+ characters)
npm run dev
```

- Storefront: http://localhost:5173 (the API proxies behind it, so cookies and URLs behave like production)
- Admin: http://localhost:5173/admin (sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`)
- The starter catalogue (12 cakes, 9 collections, 7 flavours) loads itself on the first start.

> Don't run `db:seed` in a second terminal while the dev server is running; the embedded database belongs to that one process. Development seeds automatically.

## Commands

| Command                                       | What it does                                                       |
| --------------------------------------------- | ------------------------------------------------------------------ |
| `npm run dev`                                 | API (watch mode) + Vite dev server                                 |
| `npm test`                                    | shared + API (real Postgres engine) + web tests                    |
| `npm run lint` / `format:check` / `typecheck` | static checks (all run in CI)                                      |
| `npm run build`                               | production build of shared, web and API                            |
| `npm run db:generate`                         | create a SQL migration after editing `apps/api/src/db/schema.ts`   |
| `npm run db:migrate` / `db:seed`              | apply migrations / load the starter catalogue (production deploys) |

## How it fits together

```
packages/shared   zod schemas, DTO types, site facts (name, phone, handles): one source of truth
apps/api          NestJS 11 · Drizzle ORM · Postgres · sharp · argon2
  src/catalog       public catalogue endpoint (one round trip for the whole storefront)
  src/quotes        quote requests: validation, private photo storage, owner notification
  src/reviews       submit (held for approval) and publish
  src/admin         owner-only endpoints behind the session guard
  src/seo           per-page <head> + JSON-LD injection, sitemap.xml, robots.txt, SPA fallback
  src/auth          argon2 passwords, JWT in an httpOnly cookie
apps/web          React 19 · React Router 7 · TanStack Query · Vite 7
  src/admin         lazy-loaded, so shoppers never download it
```

In production the API serves the built web app, the photos and the admin from one origin. That is deliberate: no CORS, a simple SameSite=Strict cookie, and the server can write the right `<head>` for every URL.

### Decisions worth knowing

- **SEO without SSR.** The API injects each page's title, description, Open Graph tags, canonical URL and JSON-LD into the built `index.html`, plus a `<noscript>` text version. WhatsApp/Facebook previews and crawlers get real data, at a fraction of the complexity of SSR. Prerendering is on the [roadmap](docs/ROADMAP.md) if ever needed.
- **Preview vs live is one setting.** `SEO_INDEXING=false` hides everything from search engines (noindex header + meta, `robots.txt` blocks all, no sitemap, no canonical/JSON-LD). It replaces `apply-domain.mjs`.
- **Photos live in the database by default** (`STORAGE_DRIVER=database`), so the site works on any host, including ones whose disk is wiped on every deploy, and one database backup covers everything. `STORAGE_DRIVER=disk` is available if you prefer a folder on a persistent disk. Either way, cake photos are public at `/media`, while customer reference pictures are private and streamed only to a signed-in admin.
- **Uploads are re-encoded.** Every image is decoded by sharp (a renamed `.exe` is rejected whatever the browser claims), rotated by its EXIF orientation, then re-saved as JPEG, which strips GPS and camera metadata.
- **Reviews are moderated and never invented.** Nothing is public until the owner publishes it; with none, the site says so. Review markup is intentionally not added to the structured data (Google ignores self-published reviews on a business's own site).
- **Handles are never turned into guessed links.** `kim pancie` (Instagram) and `pancie kim` (Facebook) show as text until real URLs are set in `SOCIAL_LINKS` (Instagram usernames can't contain spaces, so the real handle needs confirming).
- **Two engines, one dialect.** Production uses Postgres; dev and tests use embedded Postgres (PGlite), so tests run the real SQL with no setup.
- **Fonts are self-hosted** (no Google Fonts request): faster, private, and a stricter Content-Security-Policy.

## Security

Helmet with a strict CSP; argon2id password hashing; login rate-limited (8/min) with identical errors for unknown emails; admin cookie is `httpOnly`, `SameSite=Strict`, scoped to `/api/admin`, `Secure` over https; cross-origin state-changing admin requests are refused; honeypot + rate limits on public forms; zod validation on every input; uploads limited to 5 files of 5 MB and decoded server-side; storage keys can't escape their folder; all customer-written text is rendered as text (never HTML) in the site, admin, `<head>` and sitemap; CSV export neutralises spreadsheet formulas.

## Going live

Two documents cover it, written for a launch morning:

- **[docs/GO-LIVE-CHECKLIST.md](docs/GO-LIVE-CHECKLIST.md)**: the ordered steps, what to check at each, and how to roll back.
- **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)**: hosting without Docker (a small VPS, or a platform such as Render/Railway/Fly.io with a managed Postgres), updates, backups and troubleshooting.

In short: `npm ci && npm run build`, set the environment variables, `npm run db:seed:prod` once, `npm run start:prod`. On startup the server logs a plain summary and warns about anything missing for a live launch. Getting found on Google is a separate, short list: [docs/SEO-LAUNCH-GUIDE.md](docs/SEO-LAUNCH-GUIDE.md).

## Windows and low-memory machines

Development needs no database server and no Docker: `npm run dev` uses an embedded Postgres, and the whole stack runs comfortably on a 4 GB machine. Run every command from the **project root** (the folder containing this README) unless told otherwise. Keep the project in a path without apostrophes or spaces (for example `C:\dev\chachas-cakes`); some Windows tools mishandle them.

## Differences from the static preview

- "Create your cake" is its own page, `/create` (shareable, with `?cake=` prefill), instead of a section on the home page.
- Added an optional name field to the quote form and a reference number (e.g. `CQ-1042`) on the confirmation.
- Added Reviews (`/reviews`) and a testimonials section; the founder portrait was removed as requested, so the About section is text only.
- The always-empty shopping bag is gone (orders are by quotation, not a cart); the header shortcut opens the quote form. Express, bouquet, chocolate and training enquiries open WhatsApp with the message already written.
- The footer's "Design preview. Prices are draft" notice switches off by itself when the site goes live, and the town line appears once `BUSINESS_TOWN` is set.

## Status and honesty

- Tested here: 65 API tests, 12 web tests, 16 shared tests, lint, type checks, a production build, and a scripted browser run of the full customer and owner journeys (quote with photo, review moderation, price edit, mobile).
- **Not tested here:** real email delivery, and a real Postgres server (tests use the same engine family, embedded). Do a trial deploy against your hosted Postgres before launch.
- One known dependency advisory (zod, not reachable here): see the roadmap.
- Unfinished features and open content questions are all kept in [docs/ROADMAP.md](docs/ROADMAP.md).
