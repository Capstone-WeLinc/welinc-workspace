# Hosting on Azure (staging)

How VMMMS and BMS run online next to the shared services and VRMS. Everything runs in one Azure subscription that the lead operates. **Staging is the only hosted environment** and the demo for every defense.

## Dates

| When | What |
|---|---|
| Now | Every merge into `development` deploys staging |
| Since Nov 20, until the final defense | Every staging app stays awake (no cold starts in front of the panel) |
| Each defense day (dates moving; the final is by Dec 20 at the latest) | **Freeze:** no merge to `development` in any repo from 2 hours before each defense until it ends. A fix in that window only if the lead agrees |
| Dec 18 | The Azure credit ends and staging stops. If the final defense is later, the lead decides what happens first |

## Status (2026-11-22)

- **BMS:** on since Nov 21. All three repos deploy on every merge into `development`; booking mail and the Wix booking webhook work on staging. Left for BMS: point your Wix site at `POST https://staging-api.welinc.app/bms/integrations/wix/bookings` with the key in `x-api-key`, and confirm one booking arrives.
- **VMMMS:** live since Nov 22. All three repos deploy on every merge into `development` (`deploy.yml` from backend #36, analytics #23, web #23; analytics #23 also added the `migrate:deploy` script, keep it). `https://staging-vmms.welinc.app`, `/vmms/health` and `/vmms/analytics/health` answer 200; migrations and the seed ran; `check-system.mjs vmms` passes on staging (login 19 of 19, fleet 5 of 5), and BMS now reads the same trucks from your fleet API. Pull `development` before you branch.

## How it fits together

- **Addresses:** `staging-api`, `staging-portal`, `staging-vrms`, `staging-vmms` and `staging-bms`, all on `welinc.app`. Your web app calls `https://staging-api.welinc.app/vmms/` (or `/bms/`), like it calls `http://localhost:3000` locally.
- **Backends:** each process is a Container App. Only the suite gateway is public; yours are internal.
- **Names:** every app and job in Azure ends in `-staging` (`bms-booking-staging`). Your code and compose file keep the plain names.
- **Calls between your own services:** `https://<app>-staging.internal.<environment domain>`, port 443, no port in the address. The lead sets these in your settings; your code just reads them.
- **Databases:** one PostgreSQL 16 server holds every database (`vmms`, `bms_booking`, `bms_dispatch`, `bms_completion`, `bms_analytics`). Each has an `<db>_owner` login (migrations) and an `<db>_app` login (your service: rows only).
- **Web apps:** Static Web Apps.
- **Mobile:** the VMMMS app calls `https://staging-api.welinc.app`.

## Your apps

0.25 CPU and 0.5 GB each. Tell the lead if one needs more, or if a health path is different.

| App | Port | Health route | Database | Max copies |
|---|---|---|---|---|
| `vmms-backend` | 3010 | `/vmms/health` | `vmms` | 2 |
| `vmms-analytics` | 3011 | `/vmms/analytics/health` | `vmms` | 1 |
| `bms-gateway` | 3020 | `/bms/health` | none | 1 |
| `bms-booking` | 3021 | `/health/ready` | `bms_booking` | 1 |
| `bms-dispatch` | 3022 | `/health/ready` | `bms_dispatch` | 1 |
| `bms-completion` | 3023 | `/health/ready` | `bms_completion` | 1 |
| `bms-analytics-projection` | 3024 | none (a worker) | `bms_analytics` | 1 |
| `bms-analytics` | 3025 | `/health/ready` | `bms_analytics` | 1 |

Migration jobs: `vmms-migrate`, `vmms-analytics-migrate`, `bms-booking-migrate`, `bms-dispatch-migrate`, `bms-completion-migrate`, `bms-analytics-migrate`. Your deploy starts them.

Since Nov 20 every staging app keeps one copy awake for the defenses. Once that ends, an app with no traffic sleeps, and the first call may take 10 to 30 seconds (or answer 504) while it wakes; apps that run timers or loops (`vmms-backend`, `vmms-analytics`, `bms-booking`, `bms-dispatch`, `bms-analytics-projection`) never sleep. If another app runs something on a timer, tell the lead.

## Make your service hosting ready

### Every backend

- [x] A `Dockerfile.prod` on `node:24-alpine`, copied from `welinc-backend-vrms/Dockerfile.prod`. Last stage runs the built app as the `node` user with production dependencies only; a `seed` stage holds the full source for migration jobs. No `.env` file in the image.
- [x] Listen on `0.0.0.0` and `PORT`.
- [x] Pool size from `DB_POOL_MAX` (2 for you), across every pool in the process. The server only has about 35 connections for everyone.
- [x] The health route answers 200 only when the database answers (2 second timeout), 503 otherwise, with no token. Copy `welinc-backend-vrms/src/health/`.
- [x] No lasting files on local disk: it's wiped on every deploy. Uploaded files go to blob storage (ask the lead).
- [x] Every table, trigger, function and extension comes from a migration, never from the app at boot.
- [x] Your migration command needs only `DATABASE_URL` (Prisma: `npx prisma migrate deploy`).
- [x] Your seed refuses `NODE_ENV=production` unless `SEED_ALLOW=staging` is set.
- [x] With `NODE_ENV=production`, startup refuses `http://` and `localhost` addresses.

### VMMMS only

- [x] Work order and fuel attachments move from `private-uploads/` to blob storage, like VRMS's ticket files. Your container is `vmms-attachments`, and only `vmms-backend` can read or write it, using its own identity (no key). On staging the app gets `STORAGE_ACCOUNT_URL`, `STORAGE_PUBLIC_URL` and `STORAGE_CONTAINER`; locally, point the same code at Azurite. Copy `welinc-backend-vrms/src/modules/attachments/blob-file-store.ts` for the client and the signed links.
- [x] Fuel receipt scanning: staging has an Azure AI Document Intelligence resource (free tier, prebuilt receipt model). The app gets `AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT` and no key, so it calls the service with its own identity: when no key is set, get a token from `DefaultAzureCredential` for `https://cognitiveservices.azure.com/.default` and send `Authorization: Bearer <token>` instead of `Ocp-Apim-Subscription-Key` (your blob storage code already uses the same credential). Accept the endpoint without a key in `env.ts`. *(Done: with no key set it signs in through `DefaultAzureCredential`.)* For local testing, ask the lead for a key and keep it in your `.env` only. Keep scanning optional: if it's off or fails, staff type the receipt by hand.
- [x] Analytics: `CREATE EXTENSION vector` and the `notify_vmms_table_change()` triggers live in a migration. Write the extension as `DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'vector') THEN CREATE EXTENSION vector; END IF; END $$;` (Azure refuses the plain `IF NOT EXISTS` form). *(Done: `scripts/migrations/0001-hosting-infrastructure.sql` uses the `DO` block.)*
- [x] Analytics: the `migrate:deploy` script (added in analytics #23). On staging the app keeps its DuckDB data mart in `/tmp` (`DUCKDB_PATH`), since the image's app folder isn't writable; your sync rebuilds it from the database after a restart.

### BMS only

- [x] `bms-analytics-projection`: drop the localhost only database check, and move its `CREATE TABLE IF NOT EXISTS` tables into a migration.
- [x] `bms-gateway` reaches the inner services through `BOOKING_API_URL` and the others.
- [x] BMS analytics: no MySQL hosted. Saved reports and forecasts move into `bms_analytics` (PostgreSQL).

### CI

- [x] Copy `.github/workflows/ci.yml` and `.github/dependabot.yml` from `welinc-backend-vrms` (backends) and `welinc-web-vrms` (web app). Change only the commands to your own scripts.
- [x] Pull requests into `development` merge only on a green `CI / ci` check.

### Web app

- [x] Builds with `VITE_API_BASE_URL` and `VITE_PORTAL_URL` (BMS also `VITE_GOOGLE_MAPS_API_KEY`), output in `dist/`.
- [ ] Copy `welinc-web-vrms/public/staticwebapp.config.json` into `public/`. If your app loads from another site (BMS: Google Maps), add exactly those hosts to its `Content-Security-Policy`. *(VMMMS done. BMS: drop `'unsafe-eval'` if the map works without it.)*

## Settings

**The lead sets these for every app:** `NODE_ENV`, `PORT`, `DB_POOL_MAX`, `DATABASE_URL`, `AUTH_ISSUER`, `AUTH_PUBLIC_URL`, `AUTH_INTERNAL_URL`, `AUTH_JWKS_URL`, `API_PUBLIC_URL`, `PORTAL_URL`, `WEB_APP_URL`, `SESSION_COOKIE_SECURE`, `TRUST_PROXY_HOPS`, your client key, and the keys shared between your own services.

**Send the lead** (in a direct message, never in a repo or the group chat):
- every other setting your services read, with its staging value (`AUTH_CLIENT_ID`, `CORS_ORIGINS`, your service addresses, plain values);
- keys only your accounts can make: Gemini (VMMMS analytics), Groq (BMS analytics), Google Maps and Geocoding (BMS; restrict the browser key to `staging-bms.welinc.app`);
- every PostgreSQL extension your migrations create;
- your migration command and your seed command;
- any app that runs a timer, and any files you store.

A changed setting reaches a running app only after a restart; the lead does both.

## Deploying

- **Branches:** work on feature branches from `development` and merge back by pull request. `development` is your default branch. **Never touch `main`**, and never press "Run workflow".
- **A merge into `development` deploys staging:** CI runs first; then both images build, the migration job runs, and the new version takes traffic only once its health route answers. If anything fails, the old version keeps serving.
- **Migrations only add.** Never drop or rename a column or table, so older code still runs on the newer database.
- **Rollback:** revert the bad change with a pull request into `development`.
- **Your Azure login** can update and start only your group's apps and jobs.
- **Workflow files:** copy [`deploy-templates/deploy-backend.yml`](deploy-templates/deploy-backend.yml) into each backend repo and [`deploy-templates/deploy-web.yml`](deploy-templates/deploy-web.yml) into your web repo, as `.github/workflows/deploy.yml`. In the backend file, keep only your repo's `services` lines (the comments list them). Each runs after your `CI` passes on a push to `development`. When your group is turned on, the lead sets the repo variables and opens a pull request with each `deploy.yml` (done for BMS and VMMMS); BMS adds `VITE_GOOGLE_MAPS_API_KEY` as a repo secret in `welinc-web-bms`.
- **First deploy of each app:** it fails at "Wait for the revision", because a new app starts on a placeholder image. Tell the lead; one rerun of the setup fixes the port and probes, then rerun the deploy.
- **Two services, one database (VMMMS):** `vmms-analytics` adds triggers to `vmms-backend`'s tables, so on an empty database the backend must migrate first. If analytics deploys first, its migration fails and leaves its tracking table behind, and the backend's Prisma then refuses the database (`P3005`, not empty). The fix: the lead drops that table, then the backend deploy is rerun before the analytics one (this happened on the first deploy, 2026-11-22).

## When something is wrong

`https://staging-api.welinc.app/vmms/health` (or `/bms/health`) tells you whether the gateway reaches your service. For logs or a failed deploy, ask the lead.
