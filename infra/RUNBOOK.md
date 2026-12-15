# Runbook

How to run, recover and shut down the hosted WeLinc suite. **Only staging is hosted** (VRMS spec 0008 AC-24); production exists as code only. Setup order and the scripts are in [README.md](README.md). Commands assume the Mac (`az` is `~/.local/bin/az`), run from the workspace root.

## Key facts

| What | Value |
|---|---|
| Subscription | **Azure for Students** (a teammate's school account, $100 credit; tenant `pup.edu.ph`) since 2026-12-15. Before that the Azure free trial ($200 credit, 30 days from signup, ended Dec 18) |
| Credit end date | Student credit lasts 12 months or until the $100 is spent (about $6 a day with every app warm). The old trial ended **Dec 18, 2026** |
| Region | **East Asia**: the student subscription's policy allows only `eastasia`, `japaneast`, `indiasouthcentral`, `indonesiacentral`, `koreacentral` (`infra/env/region.env`) |
| Resource groups | `rg-welinc-shared` (registry), `rg-welinc-staging` (everything else) |
| Database server | `psql-welinc-staging-ea`, admin `welincadmin`, password in `infra/private/staging.json` (1Password) |
| Budget alerts | $25, $50, $75, $90 of the $100 credit (Cost Management, Budgets) |
| Defense days | Moving (since 2026-11-22): the final defense is by Dec 20 at the latest; exact dates to come. A final after Dec 17 falls past the credit end date |

## The defense freeze

No merge to `development` in any repo (ours or the other groups') from 2 hours before each defense until it ends: every merge redeploys the demo. A fix in that window only on the lead's call, then check staging (`/health` on each route, one sign in). Never stop staging, apply, or rotate a secret in the window either.

## Opening the database to your laptop

The server only accepts Azure services. For `psql`, `pg_dump` or a restore check, open your IP for the session and close it after:

```bash
IP=$(curl -s https://api.ipify.org)
~/.local/bin/az postgres flexible-server firewall-rule create -g rg-welinc-staging \
  --server-name psql-welinc-staging-ea --name laptop --start-ip-address $IP --end-ip-address $IP
# ... work ...
~/.local/bin/az postgres flexible-server firewall-rule delete -g rg-welinc-staging \
  --server-name psql-welinc-staging-ea --name laptop --yes
```

`apply.sh` opens and closes its own rule. The local `psql` is 14; for `pg_dump` against the version 16 server use the container: `docker run --rm -e PGPASSWORD postgres:16 pg_dump ...`.

## Rollback

- **Normal:** revert the bad change with a pull request into `development`; the deploy ships the revert. Migrations only add, so older code runs on the newer database.
- **Faster, one app:** point it back at its previous image (the registry keeps the newest 15 tags of each):
  ```bash
  ~/.local/bin/az acr repository show-tags -n <registry> --repository vrms-backend --orderby time_desc --top 5
  ~/.local/bin/az containerapp update -n vrms-backend-staging -g rg-welinc-staging \
    --image <registry>.azurecr.io/vrms-backend:<previous sha>
  ```
  The next merge into `development` deploys over it, so revert the code too.

## Rotating secrets and keys

- **One setting on one app or job:** `bash infra/scripts/rotate-secret.sh staging <app or job>-staging <SETTING>`. It reads the value without echo and restarts the revision (a running revision keeps the old value until then). Put the same value in `infra/private/staging.json`, or the next apply sets the old one back.
- **welinc-auth's signing keys:** one step at a time with `PATH="$HOME/.local/bin:$PATH" bash infra/scripts/rotate-signing-keys.sh staging <add|promote|remove> [--now] [<kid>]`. It runs `keys:rotate` on the key set in `infra/private/staging.json`, writes it back, and sets it on `auth-service-staging` (restarted) and both auth jobs. The order, the waits and the leak steps are in welinc-auth `docs/keys.md`. Stay signed in to VRMS throughout: being sent to the login page means a step went too early. Last rotation: 2026-11-20 (current key `auth-20261120-5d7341`). Update the 1Password copy of `staging.json` after each step.
- **A client key** (`vrms`, `vmms`, `bms`, `bms-analytics`): `npm run keys:client` in welinc-auth, then the private half on that app and the public half on auth, both through `rotate-secret.sh`.
- **The Brevo SMTP key:** welinc-auth (`SMTP_PASS`) and the VRMS backend (`NOTIFY_SMTP_PASS`) use the same key. BMS and VMMS send through their own Brevo accounts and never get this one's key. Change `auth.smtpPass` once in `infra/private/staging.json` (and its 1Password copy), then run `apply.sh staging --domains`; both apps take the new key on their next revision.
- **The groups' Brevo SMTP keys** (spec `_root/0020`): BMS and VMMS each have their own account, key and subdomain (`bms.welinc.app`, `vmms.welinc.app`). The keys sit in `groups.bms-booking.SMTP_PASS` and `groups.vmms-backend.SMTP_PASS` in `infra/private/staging.json`, and in the 1Password items "BMS - Brevo SMTP key (staging)" and "VMMS - Brevo SMTP key (staging)" (plus the file's copy). To swap one: `rotate-secret.sh staging <bms-booking-staging|vmms-backend-staging> SMTP_PASS`, then the same value in the private file and both 1Password copies. Their logins and senders are in `staging.parameters.json`. Their DNS records are added at Name.com, in the lead's account (`welinc.app` moved there on 2026-11-30, renews 2027-11-16).

## Stopping staging (saves the credit)

Never in the defense window. Scale every app to zero and stop the database:

```bash
RG=rg-welinc-staging; AZ=~/.local/bin/az
for app in $($AZ containerapp list -g $RG --query "[].name" -o tsv); do
  $AZ containerapp update -n $app -g $RG --min-replicas 0 -o none; done
$AZ postgres flexible-server stop -g $RG -n psql-welinc-staging
```

Start again with `az postgres flexible-server start -g rg-welinc-staging -n psql-welinc-staging-ea`, then `PATH="$HOME/.local/bin:$PATH" bash infra/scripts/apply.sh staging --domains` (it puts the replica rule back). Azure starts a stopped server by itself after 7 days.

## Applying staging

Always `bash infra/scripts/apply.sh staging --domains` (and `--what-if` first). Without `--domains` the gateway gets an empty custom domain list and `staging-api.welinc.app` goes down.

## The environment lock

`keep-cae-welinc-staging` (CanNotDelete) protects the Container Apps environment and everything under it. To delete a certificate or storage on it, lift the lock, delete, then put it back by hand:

```bash
~/.local/bin/az lock delete -g rg-welinc-staging -n keep-cae-welinc-staging \
  --resource-type Microsoft.App/managedEnvironments --resource cae-welinc-staging
~/.local/bin/az lock create -g rg-welinc-staging -n keep-cae-welinc-staging --lock-type CanNotDelete \
  --resource-type Microsoft.App/managedEnvironments --resource cae-welinc-staging \
  --notes "Staging's Container Apps environment: delete only on purpose"
```

## DNS and mail records

`welinc.app` is at Name.com. Print the staging records with `PATH="$HOME/.local/bin:$PATH" bash infra/scripts/dns-records.sh staging` (and `--check` to test them): CNAMEs for `staging-api`, `staging-portal`, `staging-vrms`, `staging-vmms`, `staging-bms`, plus the `asuid.staging-api` TXT. Brevo's records (its domain code TXT, the DKIM records and a DMARC TXT, no SPF) are listed in Brevo under Senders, domains & dedicated IPs, Domains, `welinc.app`.

## One time bootstrap (a new subscription)

1. Resource providers, resource groups and the budget: `apply.sh shared`, `apply.sh budget` (it registers `Microsoft.App`, `OperationalInsights`, `ContainerRegistry`, `DBforPostgreSQL`, `Web`, `Storage`).
2. `infra/private/staging.json` from 1Password, then `apply.sh staging` (pass 1, runs `db-init.sh`).
3. DNS records at Name.com, wait for `dns-records.sh staging --check`, then `apply.sh staging --domains`.
4. Entra app registrations: one deploy login per group plus the purge login, with GitHub federated credentials; fill `env/logins.json`, run `apply.sh shared` and `apply.sh staging` again, then `set-repo-variables.sh staging`.
5. Brevo: add `welinc.app`, its records, and two senders: `WeLinc <noreply@welinc.app>` (welinc-auth's codes) and `WeLinc VRMS <alerts@welinc.app>` (VRMS notification email, VRMS spec 0031).
6. Branches: `main` in auth, backend-vrms, web-portal and web-vrms was fast forwarded to `development` by hand twice (Nov 19, and Nov 20 to carry the production guard). A new subscription needs neither: nothing deploys from `main` while production isn't hosted.
7. Push to `development` in each repo (deploys), then reseed with `scripts/seed-demo.sh staging --confirm` (*Demo reseed* below).

## Demo reseed (VRMS spec 0032)

`scripts/seed-demo.sh staging` reseeds the whole suite in one order: welinc-auth, VMMS, VRMS's fleet link (a dry run, then `--confirm`), VRMS, then the four BMS services. Each step is its Container Apps job (`auth-seed-staging`, `vmms-seed-staging`, `vrms-seed-staging`, `bms-<service>-seed-staging`), and each job runs the seed image its system's migrate job ran last, so the seed always matches the schema staging is on. Deploy a seed change to `development` first, or the reseed runs the old one.

1. Pick the time: at least a day before a defense, outside the 2 hour merge freeze, and again on the demo morning if you will show Temporary access or Sessions (the two live grants run out about 7 hours after the reseed, the seeded web sessions within 25 minutes).
2. Read the plan, which changes nothing: `PATH="$HOME/.local/bin:$PATH" bash scripts/seed-demo.sh staging`. It lists each job, its command, the image it will run and what it wipes, and stops with "Not ready" when a job is missing (run `apply.sh staging --domains`) or a migrate job still runs the placeholder (deploy that repo).
3. Run it: the same with `--confirm`, then type `staging`. Each step takes a few minutes (the VRMS seed with photos the longest, under 30); the script polls every 10 s, waits at most 35 minutes per step, prints the fleet link plan, and prints a job's log when it fails.
4. A failed step stops the run, and the steps after it don't run. Fix the cause and run it again: every seed starts from its own cleanup. If the log didn't print, read it in Log Analytics (`ContainerAppConsoleLogs_CL`, the execution name the script printed).
5. Whatever happens, the script sets `auth-seed-staging` and `vrms-seed-staging` back to `npm run env:check`, so a start by hand never reseeds. The group seed jobs keep `npm run seed`, which `apply.sh` sets.

What it needs and what to know:

- The seed jobs exist only on staging (`infra/env.bicep`); `seed-demo.sh` refuses `prod`, and only the lead runs it (the group logins have no rights on the seed jobs).
- `auth-seed-staging` and `vrms-seed-staging` use the owner database role, since both seeds switch append only triggers off for their own rows. `vrms-seed-staging` has its own identity with Storage Blob Data Contributor on `vrms-attachments` and Storage Blob Delegator on the account, for the seed photos. A narrower role later means deleting the old assignment by hand (Bicep never removes one).
- The fleet link calls VMMS through the gateway with VRMS's service token. While VMMS binds `/vmms/fleet/*` to the `bms` client only, step 3 fails with 403 (`docs/integration/demo-data.md`, first item).
- The reseed wipes all VRMS demo data on staging, including tickets QA made by hand. welinc-auth keeps every real person and real action (its seed replaces only its own seed id space).
- Booking, dispatch and completion run `npm run seed:reset`, which empties their data first (BMS spec 0078); the jobs go back to `npm run seed` afterwards.
- BMS runs `npm run seed` per service only, never its internal demo steps; staging BMS gets bookings once BMS makes that its supported demo seed.
- Rollback: run the reseed again (the same day gives the same story), or point a seed job at an earlier commit's seed image by hand.

## Moving to another subscription

1. Take the copies in *Shutdown copy* below.
2. Bootstrap the new subscription (above), which recreates everything empty.
3. Restore each database: open the new server to your laptop, then `docker run --rm -i -e PGPASSWORD postgres:16 pg_restore -h <new server> -U welincadmin -d <db> --no-owner --role=<db>_owner < <db>.dump`.
4. Upload the blob containers (`vrms-attachments` and `vmms-attachments`) and the file share copies (`az storage blob upload-batch`, `az storage file upload-batch`). The blob account has shared keys off, so give yourself Storage Blob Data Reader (old account) or Contributor (new account) first, and remove it after.
5. Fill the new tenant, subscription and login ids in `env/logins.json`, and the new environment's internal domain in `env/staging.parameters.json` (`groupApps` URLs), then `apply.sh shared` and `apply.sh staging` again and `set-repo-variables.sh staging` (plus the VMMS and BMS repos' variables, `docs/integration/hosting.md`).
6. Point the DNS records at the new addresses (`dns-records.sh staging` prints them), then `apply.sh staging --domains`.
7. Redeploy each repo (an empty commit or a workflow rerun) so the new registry gets its images, then reseed or check the restored data.

## Bringing production up later

Production is code only because the trial refused its B1ms database server (`SkuNotAvailable`). To bring it up: get a server first (an Azure support request for B1ms in Southeast Asia, or AWS RDS `db.t4g.micro` in Singapore; never production's databases on staging's server). Then fill `infra/private/prod.json` from 1Password, `apply.sh prod` (twice: once before and once after the first deploys), add its DNS records, `apply.sh prod --domains`, `set-repo-variables.sh prod`, set `AZURE_CLIENT_ID_PROD` (which lifts the deploy guard), and promote `development` to `main` in each repo. The full steps are spec 0008 task 19.

## Shutdown copy (after the final defense, before the credit ends)

1. Open the database to your laptop (above).
2. Dump every database:
   ```bash
   export PGPASSWORD=$(jq -r .postgresAdminPassword infra/private/staging.json)
   for db in auth vrms vmms bms_booking bms_dispatch bms_completion bms_analytics; do
     docker run --rm -e PGPASSWORD postgres:16 pg_dump -Fc \
       -h psql-welinc-staging-ea.postgres.database.azure.com -U welincadmin -d $db > $db.dump; done
   ```
3. Copy both blob containers (`vrms-attachments`, `vmms-attachments`) and the auth file share with `az storage blob download-batch` and `az storage file download-batch`.
4. Keep the copies on your machine and one teammate's. Record the date here: 2026-12-15 (before the move to the student subscription; `backups/staging-2026-12-15` on the lead's Mac)
5. Close the firewall rule, then set `warmAll` to `false` in `infra/env/staging.parameters.json` and apply, or stop staging (above).

## Restore drill (VRMS spec 0008 AC-8, task 20)

Backups are automatic, kept 14 days. **Drill, 2026-11-20:**

- A point in time restore of `psql-welinc-staging` to 21:40:32 UTC into `psql-welinc-restore` was **refused** by Azure (`SkuNotAvailable`, the same B series block that stopped production). Azure removed the failed server by itself. So the managed restore can't be tested on this trial.
- Fallback, as the spec plans: `pg_dump -Fc` of `auth` and `vrms` from staging (Postgres 16 client), restored into a local `pgvector/pgvector:pg16` container with `pg_restore --no-owner --no-privileges`. No restore errors.
- Exact row counts of every table, staging against the copy: **`auth` 23 tables, 737 rows, all match; `vrms` 32 tables, 19,263 rows, all match.** (The counts query is in *Counting rows* below.)
- The dumps were deleted and the laptop firewall rule closed the same day.

If staging's server is ever lost on this trial, a point in time restore will likely be refused too: recover from the newest `pg_dump` copy instead (*Moving to another subscription*, step 3).

### Counting rows

```sql
select table_schema||'.'||table_name as t,
 (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from %I.%I', table_schema, table_name), false, true, '')))[1]::text::bigint as n
from information_schema.tables
where table_schema not in ('pg_catalog','information_schema') and table_type='BASE TABLE' order by 1;
```

## Error monitoring: the Sentry org (VRMS spec 0025)

Set up by hand once, on 2026-11-17. Everything below lives in Sentry, not in this repo, so this is the record of how it was set.

### The org

- **Org:** `welinc` (https://welinc.sentry.io), region **United States**. The region can't be changed later; a new region means a new org and new DSNs everywhere.
- **Plan:** the GitHub Student Pack offer (50k errors a month for a year) if the claim went through, else the free Developer plan (5k errors, 1 seat, 1 cron monitor, 1 uptime monitor). The setup fits the free plan either way. Check under Settings → Subscription.
- **Owner:** Samuel. Groupmates join as members only once the student plan is active (the free plan has one seat).
- **GitHub:** the Sentry GitHub app is installed on `Capstone-WeLinc` with access to only `welinc-backend-vrms`, `welinc-web-vrms`, `welinc-auth` and `welinc-web-portal` (Settings → Integrations → GitHub). It gives suspect commits and links from stack frames to code.
- Save the login in 1Password.

### The five projects

| Project | App | Platform |
|---|---|---|
| `vrms-backend` | welinc-backend-vrms | NestJS |
| `vrms-web` | welinc-web-vrms | React |
| `welinc-auth` | welinc-auth | NestJS |
| `welinc-portal` | welinc-web-portal | React |
| `welinc-mobile` | welinc-mobile-vrms_vmms | React Native (added 2026-12-04; its DSN reaches the phone through the EAS preview variable `EXPO_PUBLIC_SENTRY_DSN`, blank turns it off) |

Each project tells environments apart by `environment` (only staging is hosted). To add one: Projects → Create Project, pick the platform, name it as above, and skip Sentry's install steps and its agent prompt (the SDKs are already set up in the code; the wizard would overwrite the privacy settings). A renamed project keeps its DSN.

Each project's DSN is under Project Settings → Client Keys (DSN). A DSN can only send events, so it isn't a secret, but keep a copy in 1Password with the others. Where each DSN goes is in spec 0025's value sourcing table.

### Privacy settings (org wide)

Settings → Security & Privacy (https://welinc.sentry.io/settings/security-and-privacy/), section **Data Scrubbing**. At the org level these switches read "Require…", and on means every project gets them.

- **Require Data Scrubber:** on
- **Require Using Default Scrubbers:** on
- **Prevent Storing of IP Addresses:** on
- **Global Sensitive Fields**, one per line:

```
code
otp
setupCode
reauthToken
refreshToken
accessToken
password
email
name
phone
city
region
```

`city` and `region` were added during the first live test, beyond spec 0025's list. Sentry works out a location from the address a report came from even with IP storage off, and it does so before the scrubbers run. These two lines (with `code`, which already catches `countryCode`) blank that location. The list also blanks harmless fields with the same names, such as a stack local called `name`; that is accepted.

Check after any change: send a test error (below) and open it. The user should show only an id, and `geo` should read `[Filtered]` throughout.

### Alert rules

One alert covers all five projects: **New or regressed issue (spec 0025)** (https://welinc.sentry.io/monitors/alerts/6357875/). It fires on a new issue and on a regression (a resolved issue comes back), in every environment, and emails the issue owners, falling back to the active members (you). The email names the environment.

Sentry also makes a "Send a notification for high priority issues" rule for each new project. Those are disabled so one problem sends one email. A project added later gets one too: disable it, and add the project to the alert above (Alerts → the alert → Edit → Connected projects).

### Monitors (the free plan's one cron and one uptime slot)

Both watch staging and live in the `vrms-backend` project. Neither has an alert of its own: a failure opens an outage issue, and the alert above emails it.

- **Cron, `vrms-directory-poll`** (https://welinc.sentry.io/crons/vrms-backend/vrms-directory-poll/): made by the backend's first check in (spec 0025 task 8), not by hand. Every 5 minutes, margin 5, max runtime 2. A miss or an `error` check in opens "Cron failure: vrms-directory-poll".
- **Uptime, VRMS health (staging)** (https://welinc.sentry.io/monitors/11012202/): created 2026-11-20 through the Sentry MCP server. `GET https://staging-api.welinc.app/vrms/health` every 60 s, timeout 10 s, down after 3 failed checks in a row, up after 1 good one, owner team `welinc`, environment `staging`, captures the response on failure. One call proves the gateway, the VRMS backend and its database.

A local backend must use `SENTRY_ENVIRONMENT=development` (or no DSN). With `staging` its check ins land on the staging monitor, and when it stops (a branch switch, the laptop sleeping) the monitor reports misses that aren't real (seen 2026-11-20, issue VRMS-BACKEND-7).

### Sending a test error

- **backend-vrms** (staging, or locally with `SENTRY_TEST_ROUTES=true`): `POST /vrms/debug/sentry-test` as a user with `settings.manage` answers 500 and creates one issue. Sentry drops an error identical to the last one from the same process, so a second identical call sends nothing until the app restarts.
- **web-vrms** (a build with `VITE_SENTRY_TEST_ROUTES=true`): open `/debug/sentry` as a user with `settings.manage` and press Crash this page. The crash screen's reference code matches the start of the event id.

## A person stops getting emails (suite spec 0009, AC-34)

Brevo adds an unsubscribe header to every email, and we can't remove it on our plan. When someone clicks **Unsubscribe** in Gmail, Brevo blocks that exact address, and from then on its sign in, setup and reset codes never arrive. Each plus tagged seed address in the team inbox (`welinc.demo+vrms.admin@gmail.com`, and so on) is its own entry, so one click blocks one seed account.

- **Check:** in Brevo, open Transactional, then the blocked contacts list. It shows each blocked address and why (unsubscribed, hard bounce, spam complaint, admin block).
- **Unblock:** remove the address from that list. Or call the API with a Brevo API key (a key with only this use is enough; keep it in 1Password, never in a repo):
  ```bash
  curl -X DELETE -H "api-key: $BREVO_API_KEY" \
    "https://api.brevo.com/v3/smtp/blockedContacts/welinc.demo%2Bvrms.admin%40gmail.com"
  ```
  Encode `+` as `%2B` and `@` as `%40`. It answers 204 when unblocked, 404 when the address wasn't blocked.
- **Before each defense:** check that the blocked list holds none of the team inbox addresses or your own.
- A spam complaint can block an address again; if the same address keeps coming back, mark the email "Not spam" in that inbox.
- VRMS notification email (`alerts@welinc.app`, VRMS spec 0031) goes through the same Brevo account, so it shares this blocked list and the 300 a day limit: an Unsubscribe click on a notification email also stops that address's sign in codes, and a busy notification day can use up the codes' quota. Unblock it the same way.
- On staging, VRMS notification email to a seed address follows welinc-auth's redirect (`NOTIFY_MAIL_REDIRECT` is set from the same `seedMailRedirect`), so it lands in the team inbox under the same tag as that account's codes. Real addresses get real mail.

## Security grades (feature 69)

Staging only: production isn't hosted (VRMS spec 0008 AC-24). Taken 2026-11-20, after the first ZAP scan's fixes were deployed (web-vrms #80, portal #43, workspace #82).

| Site | Mozilla Observatory | SSL Labs |
|---|---|---|
| `staging-portal.welinc.app` | A+ (135, 12 of 12 tests) | A+ (TLS 1.2 and 1.3) |
| `staging-vrms.welinc.app` | A+ (135, 12 of 12 tests) | A+ (TLS 1.2 and 1.3) |
| `staging-api.welinc.app` (gateway) | Not graded: the root is a JSON 404, and Observatory grades only pages a browser loads | A+ (TLS 1.2 and 1.3) |

The gateway first got A, because its HSTS was `max-age=86400` (one day, suite spec 0008's starting value) and SSL Labs gives A+ only from 180 days. It was raised to a year (`infra/env.bicep`) and applied on 2026-11-20, matching the web apps, and then graded A+.

To take them again: https://developer.mozilla.org/en-US/observatory and https://www.ssllabs.com/ssltest/ (tick "Do not show the results on the boards"), one site at a time.

### Findings we accept

The weekly ZAP scan (`.github/workflows/zap.yml`) keeps reporting these. They're accepted risks, not open work:

- **`CSP: style-src 'unsafe-inline'` (Medium), web apps:** React libraries and the toast library set inline styles. A nonce would need a fresh value per request, which a static host can't produce.
- **No `Cross-Origin-Embedder-Policy` (Low), web apps:** it would block repair photos from blob storage, which doesn't send the headers COEP requires.
- **No `Cross-Origin-Resource-Policy` on the API (Low):** the API answers JSON that the web apps read through CORS. CORP only governs loads made without CORS (images, scripts), and the gateway's CORS list already decides which origins may read the answers.
- **`Timestamp Disclosure` (Low) and the Informational items:** numbers and comments inside the built JavaScript, not a leak.
