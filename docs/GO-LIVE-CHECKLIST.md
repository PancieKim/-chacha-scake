# Go-live checklist

Work top to bottom. Each step says how to know it worked. The site starts hidden from Google (preview mode) and you switch it on at step 9, so you can test everything privately first. If anything goes wrong after launch, set `SEO_INDEXING=false` and restart to hide it again.

## 0. What you need

- A host that runs Node 22, a Postgres database, and a domain. See [DEPLOYMENT.md](DEPLOYMENT.md).
- An email address for alerts and an app password for it (step 6).
- Your real prices, and your Instagram and Facebook profile addresses.

## 1. Environment variables

Set these on the host (the full list with explanations is in `apps/api/.env.example`):

| Variable                        | Value                                                                                                            |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                      | `production`                                                                                                     |
| `DATABASE_URL`                  | your Postgres address, `postgres://...`                                                                          |
| `JWT_SECRET`                    | 48 random characters. Make one: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `SITE_URL`                      | `https://your-domain` (no trailing slash)                                                                        |
| `SEO_INDEXING`                  | `false` for now                                                                                                  |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | your sign-in (password 12+ characters; you can change it later in Admin → Account)                               |
| `TRUST_PROXY`                   | `1`                                                                                                              |
| `SMTP_URL`, `NOTIFY_EMAIL`      | for email alerts (step 6)                                                                                        |

Photos are stored in the database by default (`STORAGE_DRIVER=database`), so no disk setup is needed and your database backup includes every photo.

## 2. Build and start

```bash
npm ci
npm run build
npm run db:seed:prod     # once only: loads the starter catalogue (12 cakes, 9 collections, 7 flavours)
npm run start:prod       # applies database changes, then starts the site
```

Check: open `https://your-domain/api/health`. You should see `{"status":"ok","db":"up"}`. The server log shows a short summary and lists anything still missing.

## 3. Sign in and secure it

Go to `https://your-domain/admin`, sign in, then open **Account** and set a password only you know.

## 4. Make the content true

- **Flavours & prices:** the prices are draft figures from the handwritten notes. Confirm or change every one. Changes show on the site immediately.
- **Cakes:** hide (set to Draft) or delete anything you do not want shown. Check each photo's description.
- **Collections:** rename or reorder. "Wedding & Engagement" and "Mini treats" show "Coming soon" until you add a cake to them.

## 5. Test the customer journey (use your phone)

1. Open the site, tap a cake, tap **Request this cake**, fill the form with a test phone number, attach a photo, send. You get a reference like `CQ-1001`.
2. In Admin → **Requests** the request appears (with a number badge), the photo opens, **Reply on WhatsApp** opens a chat.
3. Open the request and press **Delete this request** (this also removes the test photo).
4. Open **Reviews**, send a test review, publish it in Admin → Reviews, see it on the site, then delete it.

## 6. Email alerts

Without this you only learn about requests by opening the admin. Use any email account that allows SMTP. For Gmail: turn on 2-step verification, create an **App password**, then set

```
SMTP_URL=smtps://yourname%40gmail.com:THE_APP_PASSWORD@smtp.gmail.com:465
NOTIFY_EMAIL=yourname@gmail.com
```

(`%40` is the "@" in the address.) Restart, then run `npm run mail:test:prod -w @chachas/api`. The message should arrive within a minute (check spam).

## 7. Link previews

Send the site address and one cake page address to yourself on WhatsApp. A title, description and photo should appear for each. (While in preview mode the pages are still shareable; they are just hidden from Google.)

## 8. Facebook and Instagram addresses

Confirm the exact addresses, for example `https://www.instagram.com/<handle>` and `https://www.facebook.com/<page>`, and set `SOCIAL_LINKS` to them separated by a comma. Also set `BUSINESS_TOWN` (for example `Nairobi`). Restart. The footer handles become links.

## 9. Switch on Google (live mode)

Set `SEO_INDEXING=true` (the address must be https), restart, and check:

- `https://your-domain/robots.txt` shows `Allow: /` and a `Sitemap:` line.
- `https://your-domain/sitemap.xml` lists the cakes.
- View the source of the home page: it has a `canonical` link and `application/ld+json` data.
- The footer no longer says "Design preview".

Then follow [SEO-LAUNCH-GUIDE.md](SEO-LAUNCH-GUIDE.md) (Search Console, sitemap, Google Business Profile).

## 10. After launch

- **Daily:** open Admin → Requests. Reply to new ones; set their status as you go.
- **Weekly:** approve reviews. Copy the database backup somewhere safe (see DEPLOYMENT.md).
- **When a customer asks to be removed:** delete their request (Requests) or address (Subscribers).
