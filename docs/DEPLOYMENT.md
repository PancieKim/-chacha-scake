# Deployment

The app is one Node process: it serves the website, the API, the admin and (by default) all photos. It needs **Node 22**, a **Postgres database**, and **HTTPS in front**. No Docker is needed.

## Choose a database

Any Postgres works. A managed one is easiest: for example Neon or Supabase give you a `DATABASE_URL` that looks like `postgres://user:password@host/dbname`. Use their pooled or direct address as they instruct, and keep their automatic backups switched on. Because photos live in the database by default, one backup covers everything.

> Database size: each cake photo is roughly 250 KB and each customer picture roughly 300 KB. A free database tier is plenty to start; delete old requests (Admin → Requests → Delete) if it ever gets full.

## Option A: a small VPS (most control)

On Ubuntu with a domain pointing at the server (steps are standard but were not run in the environment this was built in):

1. Install Node 22 and git (see nodejs.org for your system), then:
   ```bash
   git clone <your repository> /opt/chachas-cakes && cd /opt/chachas-cakes
   npm ci && npm run build
   ```
2. Put your settings in `/opt/chachas-cakes/.env.production` as `KEY=value` lines (see the checklist), then load the starter catalogue once:
   ```bash
   set -a; . ./.env.production; set +a
   npm run db:seed:prod
   ```
3. Run it as a service. Create `/etc/systemd/system/chachas-cakes.service`:
   ```ini
   [Unit]
   Description=chachas cakes
   After=network.target

   [Service]
   WorkingDirectory=/opt/chachas-cakes
   EnvironmentFile=/opt/chachas-cakes/.env.production
   ExecStart=/usr/bin/npm run start:prod
   Restart=always
   User=www-data

   [Install]
   WantedBy=multi-user.target
   ```
   then `sudo systemctl enable --now chachas-cakes`. Logs: `journalctl -u chachas-cakes -f`.
4. HTTPS: install Caddy and use a Caddyfile of `your-domain.com { reverse_proxy localhost:3000 }`. Caddy gets and renews the certificate by itself. Set `TRUST_PROXY=1`.

## Option B: a platform (Render, Railway, Fly.io and similar)

Create a **web service** from your repository with:

- Build command: `npm ci && npm run build`
- Start command: `npm run start:prod`
- Environment variables from the checklist (the platform provides HTTPS and the port; leave `PORT` unset unless it tells you to set it).

Run `npm run db:seed:prod` once in the platform's shell/console. Photos are in the database, so the platform's temporary disk does not matter.

## Updating the site later

```bash
git pull && npm ci && npm run build && sudo systemctl restart chachas-cakes
```

Database changes are applied automatically at start (`start:prod` runs the migrations first). Take a database backup before big updates.

## Backups

- **Database (includes photos):** use your provider's automatic backups, and also take a copy now and then: `pg_dump "$DATABASE_URL" -Fc -f backup-$(date +%F).dump`. Restore with `pg_restore --clean --dbname "$DATABASE_URL" backup.dump`. Test a restore once.
- If you chose `STORAGE_DRIVER=disk`, also back up the `UPLOADS_DIR` folder, and make sure it is on a persistent disk.

## Troubleshooting

| Symptom                                                 | Likely cause                                                                                                                            |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Start fails with "Invalid environment configuration"    | the message names the setting; fix it and restart                                                                                       |
| `/api/health` says `db: down`                           | wrong `DATABASE_URL`, or the database is asleep or blocking your host                                                                   |
| Login works but you are signed out at once              | the site is on `http` while `SITE_URL` is `https` (or the reverse); the sign-in cookie is only sent over https when `SITE_URL` is https |
| Everyone shares one visitor limit / "too many requests" | `TRUST_PROXY` should be `1` behind a proxy or platform                                                                                  |
| No email arrives                                        | run `npm run mail:test:prod -w @chachas/api`; it prints the exact SMTP error                                                            |
| New cake photos missing after a redeploy                | you are using `STORAGE_DRIVER=disk` on a disk that is not persistent; switch to the default `database`                                  |
