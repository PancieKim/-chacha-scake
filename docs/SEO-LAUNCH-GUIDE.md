# Getting @chacha'scakes found on Google

## What is already built in

- A **unique title, description and social preview for every page**: the home page, each collection, each cake, `/create` and `/reviews` (injected by the API, so WhatsApp, Facebook and Google all see them).
- **Structured data** (schema.org): `Bakery` + `WebSite` on the home page (with the name, phone, email, country and every spelling people type: "chacha's cakes", "chachas cakes", "chacha cakes"), `Product` with a price range on each priced cake, and breadcrumbs. Quote-only cakes advertise no price.
- **`sitemap.xml`** (every cake and its photo, so Google Images can find them) and **`robots.txt`**, always generated from the live catalogue. Add a cake in the admin and it is in the sitemap immediately.
- Real photo files with descriptive alt text and dimensions; favicon, app icons and web manifest; self-hosted fonts and compressed responses for speed.
- **One address per page**: `/cakes/x/` redirects to `/cakes/x`; unknown pages return a genuine 404; empty collections ("Coming soon") stay out of search results until they have photos; the admin and API are always hidden.
- A text version of each page for anyone without JavaScript.
- The site is **hidden from Google until you switch it on** (preview mode).

## Launch steps (about an hour, then a little waiting)

1. **Get a domain** (for example `yourname.co.ke`) and hosting with HTTPS (see the README's Deploying section).
2. **Do not submit the preview address to Google.** While `SEO_INDEXING=false` everything is noindex.
3. **Switch on live mode** by setting these environment variables and restarting:
   - `SITE_URL=https://www.yourdomain.com` (no trailing slash; must be https)
   - `SEO_INDEXING=true`
   - `BUSINESS_TOWN=<your town>` once confirmed (adds local-search signals)
   - `SOCIAL_LINKS=<real profile URLs, comma separated>` once confirmed (see "Social profiles")
4. **Google Search Console** (search.google.com/search-console): add your site. "Domain" with the DNS record is easiest. If you choose "URL prefix" with the HTML tag, copy **only the token** into `GOOGLE_SITE_VERIFICATION` and restart. For Bing, do the same with `BING_SITE_VERIFICATION`.
5. In Search Console open **Sitemaps** and submit `sitemap.xml`. Then use **URL Inspection** on the home page and click "Request indexing". Do the same for a couple of cake pages.
6. **Create a Google Business Profile** (business.google.com). This is the single biggest factor for "cakes near me" searches:
   - Category: "Cake shop" or "Bakery". Add phone, website, hours and photos of your cakes.
   - No shop? Choose "service area business" and list the towns you deliver to. Only add an address you are happy to show.
   - Google checks the name against real life. If "@chacha'scakes" is rejected, use "chacha's cakes".
   - Verify it, then ask happy customers for honest reviews and reply to every review. Never buy or fake reviews.
7. **Keep your name, phone and location identical everywhere**: website, Instagram, Facebook, WhatsApp Business and Google. Put the website link in every social bio.
8. Once you have an address and opening hours, ask for them to be added to the structured data (the town is already supported).

## Social profiles

The site shows your handles exactly as given: Instagram **kim pancie** and Facebook **pancie kim**. Instagram usernames can't contain spaces, so please confirm the exact handle or paste the profile address; then add the real URLs to `SOCIAL_LINKS` (for example `https://www.instagram.com/<handle>,https://www.facebook.com/<page>`). Handles then become clickable links, and the URLs are declared to Google so it connects the site to the accounts. Handles for X, TikTok and others were not provided; they can be added in `packages/shared/src/site.ts`.

## Reviews and Google

Customer reviews on the site are moderated by you and shown on `/reviews` and the home page. They are deliberately **not** added to the structured data: Google does not show star ratings for reviews a business publishes about itself, and trying can cause problems. Reviews on your **Google Business Profile** are what appear in search, so send happy customers there too.

## What to expect

- Searching your exact business name usually works within days to a few weeks of submitting.
- Ranking for general searches like "birthday cakes" depends on competition, reviews and how well the Business Profile is kept up. Nobody can honestly guarantee a first-page result.
- Track progress in Search Console (Pages and Performance). Test pages with Google's Rich Results Test and PageSpeed Insights.

## What changed from the static preview

The preview opened every cake inside one page, so Google saw only the home page. Every collection and cake now has its own address, title, description, product data and sitemap entry. The old `apply-domain.mjs` script is replaced by the environment variables above.
