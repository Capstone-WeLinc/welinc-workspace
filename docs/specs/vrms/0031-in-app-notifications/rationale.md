# 0031. In app notifications: rationale

Decision record for [index.md](index.md).

## Context

VRMS has many moments where someone must act, and no way to tell them. A mechanic learns of a new assignment, a ticket sent back, or a deadline only by opening their list. A Chief learns a ticket waits for verification only from the dashboard. VMMS referrals and BMS expedite requests (spec 0029) wait on dashboard cards. Jira's WL-304 (VRMS-153) asks for one notification service that all of these use, with mark read, mark all read, opening the ticket on click, and new items appearing without a reload. WL-301 (VRMS-159) asks for the bell's unread badge. Six earlier specs (0011, 0014, 0016, 0019, 0029, 0030) each left a note waiting on this feature.

The forces:
- **Suite boundaries.** VMMS and VRMS agreed on 2026-11-20 that there is no shared notification service: each system keeps its own. VMMS built its inbox (vmms/0029) and proposed an envelope (vmms/0030), and its mobile PR #8 reads it. VRMS will become a tab in that same app (feature 48), so VRMS's inbox should be readable by the same client code.
- **Hosting.** Staging runs up to 2 VRMS backend replicas behind the nginx gateway, on Azure Container Apps, whose ingress times requests out at 240 seconds. The gateway's `/vrms/` location has a 120 second read timeout. web-vrms keeps its access token in memory and sends it as a bearer header.
- **Email.** welinc-auth already sends sign in, setup and reset codes through Brevo (Nodemailer over SMTP). Brevo adds an unsubscribe header we can't remove on our plan, and an Unsubscribe click blocks that address for every email from the account, sign in codes included (RUNBOOK). Brevo's free plan allows 300 emails a day.
- **People and volume.** Admins and Chiefs sit at the web app most of the day; mechanics work away from a screen. Volume is small (a mechanic gets perhaps 5 to 15 items a day), but timed alerts come in bursts (the seed alone has 32 overdue tickets).
- **Deadline.** Staging is the demo, the integration defense is Dec 4, the final defense by Dec 20, the Azure credit ends Dec 18.

Without this, every new feature (transfers, holds, stuck alerts) would invent its own way to alert people, and the specs already waiting stay open.

## Options considered

### Option 1: Poll every 30 seconds, in app only

A `Notification` table written by each event, an inbox API, and the bell fetching the count every 30 seconds while visible. No email, no stream. This is Jira's literal text ("polling every 30s").

**Pros**:
- Fewest moving parts: no gateway or replica concerns, no new provider.
- Same approach as `useVisiblePoll`, which the team knows.

**Cons**:
- Up to 30 seconds late, and every open tab polls forever, most of the time for nothing.
- Answers Jira's open question about email with "no", and leaves mechanics away from a screen unreached.
- Leaves spec 0011's 60 second permission gap open.

### Option 2: WebSocket (Socket.IO) with a Redis adapter, email sent directly

A Socket.IO gateway in NestJS, a Redis adapter so both replicas share rooms, and email sent with Nodemailer right after each commit.

**Pros**:
- Live, two way channel ready for future features (typing, presence).
- Socket.IO handles reconnects and fallbacks itself.

**Cons**:
- Notifications only flow one way, so the two way channel is unused.
- Redis is new infrastructure on Azure (cost, secrets, another thing to keep running before Dec 18).
- Email after commit is lost if the process dies in between; no retry or visibility.

### Option 3: One VRMS notification service, transactional outbox, SSE fanned out by Postgres LISTEN/NOTIFY, email through the existing delivery worker (chosen)

Each event writes notification rows and any email delivery in the same transaction as the change. `pg_notify` announces the commit to every replica, each replica pushes new items to its open server sent events streams, and the spec 0029 delivery worker sends email after a delay, skipping what was already read. Per person preferences and admin defaults decide channels.

**Pros**:
- Live within seconds, with no new infrastructure: Postgres and the outbox worker already run.
- A notification and its email can't be lost or sent for a change that rolled back.
- Email failures show on the Deliveries tab with Retry, like integration messages.
- The same stream can carry permission changes (spec 0011) and later ticket changes (spec 0019).

**Cons**:
- Long lived streams need care: heartbeats, a 180 second recycle for Azure's 240 second limit, a dedicated `LISTEN` connection per replica, a cap per user.
- The browser can't use the built in `EventSource` (no headers), so it reads the stream with `fetch`.
- More to build than polling: preferences, digest, delay, and a sender to set up (a second Brevo account in the first design, dropped 2026-11-29).

### Option 4: A hosted notification platform (Knock, Novu Cloud)

Send each event to a hosted service that stores the inbox, sends email and push, and provides an inbox UI component.

**Pros**:
- Preferences, digests, delays and push come ready made.
- Their inbox widgets save web UI work.

**Cons**:
- Every notification's data leaves the suite for a third party, against the "each system owns its data" rule.
- Another vendor account, pricing tier and outage to depend on, for a capstone.
- The shared mobile app would read a vendor API, not VMMS compatible VRMS routes.

## Rationale

Option 3 is the only one that meets all of Jira's requirements (live, mark read, click to open), answers its email question, and fits the suite's boundaries without adding infrastructure. The deciding forces are the 2 replicas and the existing outbox. Polling (Option 1) is simplest but leaves people unreached and keeps tabs busy for nothing. WebSocket (Option 2) solves a two way problem we don't have, and needs Redis to work across replicas. Postgres LISTEN/NOTIFY gives the same cross replica fan out for free, and fires only on commit, which matches writing notifications inside the transaction. A hosted platform (Option 4) is the fastest way to a full featured inbox, but it moves VRMS data to a third party and breaks the VMMS compatible API the mobile app needs.

The email design follows the RUNBOOK's Brevo gotcha. Sending notification email from a separate Brevo account and subdomain is standard deliverability practice (separate message streams), and it is the only way to guarantee an Unsubscribe click can never lock someone out of sign in. Per person switches, a footer link to them, a 10 minute delay that skips items already read, and one bundled email per person per send all reduce the email people would want to unsubscribe from. Only assignments and overdue tickets email by default, because those are where a missed bell costs repair time.

**Amended 2026-11-29: no second Brevo account.** The engineer chose to send notification email through welinc-auth's existing Brevo account and SMTP key, from its own address `alerts@welinc.app`, and to accept the shared blocked list. Why it is acceptable here: staging is the only hosted environment, its real recipients are the team's seed inboxes, an accidental Unsubscribe is undone in a minute through the RUNBOOK, and it saves a second account, a subdomain, DNS records and another key to rotate before the Azure credit ends. The per person switches, the delay, the read check and bundling, which keep people from wanting to unsubscribe, all stay. Runner up was the separate account (still the right call for a real production rollout with outside recipients); a blank `NOTIFY_SMTP_HOST` on staging (email off, Mailpit only) was the other option, rejected because it loses the live email demo.

Storing each event as its own row but grouping by ticket in the API matches how fleet and general tools present an inbox (one entry per work order or issue) without making writes update existing rows. Doing the grouping in SQL, not in the browser, keeps Show more from splitting a ticket. The API answers in VMMS's envelope with additive fields, because the only reader that needs a shared shape is the mobile app, and matching it there costs nothing. The storage underneath stays VRMS's own: one table, a fine grained `type` for preferences, `readAt` for retention, the actor for readable text. VMMS's two table merge and `source` path are not copied.

### Industry comparison (the recheck before writing)

| Decision | Fleet and repair software | General products | Ours |
|---|---|---|---|
| Bell for all, email for some, push later | Fleetio: in app, email, push in Fleetio Go. Samsara: email, SMS, push per alert | GitHub, Jira, Linear | Holds; push waits for feature 48 |
| Recipients by rule, by permission | Samsara, Fleetio: per alert rule by role or group | Jira notification schemes | Holds |
| Due soon and overdue, alert again per date, bundled email | Fleetio: due soon thresholds, overdue, digest emails | Jira due date alerts; GitHub and Linear batch emails | Holds |
| Never notify the actor | Same | GitHub, Jira, Linear, Slack | Holds |
| Per person settings, a few locked, admin defaults | Fleetio per user settings; Samsara admin alert config | GitHub, Linear | Holds |
| Email after a delay, skipped if read | not found | Slack, Linear, Notion | Holds |
| Separate sender for notification mail | common at scale | Postmark message streams, SendGrid subusers | Partly: own sender address, shared account (amended 2026-11-29) |
| Outbox in the change's transaction | event driven systems generally | same | Holds; same as spec 0029 |
| Separate rows grouped by subject | Fleetio by work order | GitHub threads, Linear | Holds |
| Live stream with a poll backup | Samsara's dashboard updates live | Slack, GitHub | Holds, within Azure's 240 second limit |
| Unread / All, mark all, mark unread, count in tab title | plain lists | GitHub, Gmail, Slack | Holds |
| Desktop pop ups (opt in) | not common | Slack, Gmail | Added; works only while a VRMS tab is open |
| Watchers | Fleetio watchers | Jira watchers | Left out; Follow up |

Product details for Fleetio and Samsara are as of the architect's knowledge and were not web verified.

### Decisions made during the design talk (2026-11-28)

Engineer's picks: one spec for features 28 and 29's bell; in app plus email now, push later; every built event now, with transfers, holds and stuck alerts adding types when built; never notify the actor; SSE with a poll backup; Due soon to mechanics, overdue also to verifiers; toast then badge; per person settings plus a separate sender; email defaults assigned and overdue; bell locked for your own work; settings behind the bell's gear plus admin defaults on Settings; Nodemailer over SMTP; VMMS compatible API over an own table; Delivery outbox reuse with ids only; retention 90 and 180 days; wording frozen at creation; preferences stored only where changed (refined by the cross check, below); defaults as spec 0012 settings; cascade with the ticket; email only admin defaults; separate rows grouped by ticket; email delay 10 minutes skipped if read; mark as unread; digest per person (became bundling at send time, below); verifiers by `ticket.verify`; cancelled, priority and due date changes also notify; dashboard cards stay; silent permissions signal; VMMS's paths without `source`; Unread / All panel; click marks the group read; own inbox for all with defaults under `settings.manage`; Bell off keeps a hidden row for email; alert again per due date; count in the tab title; desktop pop ups in; watchers out.

Settled by the architect (with the runner up):
- **Writing in the same transaction** (engineer: "your pick"): matches spec 0029's outbox; runner up was best effort after commit, which can silently lose an alert.
- **Stream reader**: `fetch` plus `eventsource-parser` (small, maintained, used widely); runner up a hand written parser. A plain `EventSource` can't send the bearer token.
- **No gateway change**: `X-Accel-Buffering: no` per response instead of editing the shared nginx config; runner up a dedicated streaming `location`, which would need a suite spec.
- **Recycling the stream every 180 seconds**: Azure's docs give 240 seconds without saying whether it is idle or total time, so the design assumes total; runner up relying on heartbeats alone.
- **One stream per browser** with Web Locks and BroadcastChannel: avoids the 6 connection limit on local HTTP/1.1 and duplicate toasts and pop ups; runner up a stream per tab.
- **Timed job every 5 minutes** claiming tickets through two markers on `RepairTicket` with one atomic update: safe across replicas without locks, and untouched by retention; runner up a unique `dedupeKey` on `Notification` (dropped after the cross check: retention deleted the guard).
- **Mailpit locally**: no real mail from local runs; runner up a Gmail test account.
- **Settings view lists what you can receive** (amended 2026-11-28, after slice 3 was built): the first build listed all 12 types for everyone, so a mechanic saw referral and verification switches that do nothing for them. Preference centers (Slack, GitHub, Jira) show only what reaches you. The rule reads the catalog's recipients against the caller's keys, so a new type or a custom role needs no extra code. Stored choices for a hidden type are kept, not deleted, because a role change can bring the type back and the person's choice should survive it.
- **Email payload**: `Delivery` keeps the recipient and ids in its payload rather than a `notificationId` column, and no ticket, because one email may cover several items and a ticket on the row would let one failed email block the ticket's line.

### Cross check (2026-11-28, a separate model, read only)

It found 16 gaps; the engineer chose to apply every recommended fix. The ones that changed decisions from the design talk:
- The digest for timed alerts became **bundling at send time** for every type: the worker sends one email per person per send, listing up to 20 items. Simpler than a digest per job run, and it also bundles bursts of assignments.
- Preferences store **whatever switch a person touched**, not only values that differ from the default, plus "Reset to defaults". The "only where changed" wording would have let a default change silently flip someone's explicit choice.
- Due soon and overdue use **ticket markers** instead of a dedupe key, and the migration stamps tickets already late, so the first deploy doesn't flood 32 overdue tickets' worth of alerts.
- Email rows carry **no ticket**, after the claim query in `delivery-store.ts` was confirmed to block a ticket's line behind a failed row.

The rest settled details the builder would otherwise invent: the SMTP retry mapping, the direct database connection for `LISTEN`, stream failure counting and a random 150 to 180 second end, the overdue lock for verifiers, grouped inbox paging and unread counts, the actor of a recomputed due date, one item per person per action, the wording table, at least once email, `NOTIFY_SMTP_SECURE`, and the seed writing no email.

### Cross check of the 2026-11-29 amendment (a separate model, read only)

It found 8 possible gaps; 2 were not real (the Summary wording was already right, and the `SMTP_*` block in `staging.parameters.json` is BMS's own app settings). The engineer applied the other 6: the key goes only on the `vrms` app (not the migrate and seed jobs), `NOTIFY_SMTP_USER` comes from the existing `smtpUser` parameter, the plain values sit in `vrmsSettings` with the sender built from `domain`, production is set the same way as code only, the RUNBOOK lines have a place, and `verify.md` has staging steps. It also noted that Brevo's answer at the daily limit follows AC-25's rule as it is.

**Amended 2026-11-29: the seed covers 10 of 12 types.** `referral.received` and `expedite.received` need a referral or expedite row, and those carry ids owned by the other systems: a referral needs the truck's VMMS id (every seeded truck has none until `fleet:link` runs against VMMS's seed) and a VMMS work order, an expedite a BMS Job Order. Made up ids would look fine in the bell but break the demo: an Admin opening a seeded waiting referral would send VMMS an event for a work order it doesn't know, and the delivery would retry for hours. The runner up was seeding only decided, historical referrals and expedites with invented numbers, rejected because feature 72 would replace them anyway and the bell would point at records no other system shows. The other ten types now come from real seeded history (send backs, priority and due date edits, mechanics removed), and the bell seed keeps every type in both read states.

**Amended 2026-11-30: one Brevo account per manager, no links, and the staging redirect.** Three things came out of the first staging email test:

- **The 300 a day limit is shared by more than we thought.** BMS's `bms-booking` already sends its customer email with welinc-auth's Brevo login and key, so sign in codes, BMS customer email and VRMS notifications all shared one free limit. A burst on demo day could use it up, and then no admin can sign in to any system. The first pick was one Brevo account per system; the engineer then chose one account per person who manages it: welinc-auth and VRMS (both the lead's) share one, BMS and VMMS each get their own, 3 in all. That keeps the 2026-11-29 shared account for codes and notifications, with its shared blocked list, while taking BMS's volume off it. Brevo stays the tool everywhere, for consistency. Runner up was Resend for VRMS (100 a day, 3,000 a month, SMTP, click tracking off by default, so the emails could keep their buttons); the engineer preferred one tool across the suite over working buttons.
- **Brevo's click tracking breaks every link.** Suite spec 0009 found that Brevo rewrites links through `sendibt*.com`, which some Philippine networks can't reach, and that turning tracking off is Enterprise only. The first design of this spec missed that its Open button and settings link go through the same rewrite. A new Brevo account doesn't change it, so the emails name the place in plain words, exactly like welinc-auth's (AC-24). The cost is one more step for the reader.
- **Seed addresses were being mailed for real.** The worker sent to `VrmsPerson.email`, so a seed mechanic's email went to `mech.juan@welinc.com`, a domain WeLinc doesn't own: mail to a stranger's server, and bounces that hurt the sending account's standing (hard bounces can get a free account suspended). welinc-auth already solved this on staging with `SEED_MAIL_REDIRECT` (suite spec 0009 AC-33). VRMS now takes the same template from the same Bicep parameter and the same tag rule, so a seed person's codes and notifications land side by side in the team inbox (AC-24a), and the demo can show an email arriving for any seed person. Only seed domains are redirected, so a teammate added with their own Gmail still gets real mail; redirecting every address was the runner up, rejected because it rules out a live moment on a real phone.

The sender stays `alerts@welinc.app`, already verified in the account; a `notify.welinc.app` subdomain was picked while VRMS was getting its own account, to keep two accounts' DNS records apart, and dropped with it.

## References

**Project sources**:
- Jira WL-304 (VRMS-153), WL-301 (VRMS-159), WL-201 (VRMS-60, VRMS-67), WL-204 (VRMS-123), WL-208 (VRMS-135), WL-302 (VRMS-164)
- Scope rows 28, 29, 43 and 48 in `docs/scope/vrms/`
- Specs 0010 (the first `Notification` sketch), 0011 (permission refresh), 0012 (settings), 0014 (status moves), 0016 (assignment), 0019 (admin edits, polling), 0022 (Chief roster), 0026 (OpenAPI), 0027 (bell placement, AC-9b), 0029 (outbox and integration events), 0030 (due dates)
- vmms/0029 and vmms/0030, and `welinc-mobile-vrms_vmms` PR #8 (the inbox shape the mobile app reads)
- `infra/RUNBOOK.md`, "A person stops getting emails" (the Brevo unsubscribe gotcha)
- `infra/env.bicep` (VRMS backend max 2 replicas) and `infra/gateway/templates/default.conf.template` (the `/vrms/` read timeout)
- welinc-auth `src/shared/mail.service.ts` (Nodemailer over SMTP), `src/shared/dev-email-domains.ts` (seed domains and the tag rule, amended 2026-11-30)
- Suite spec 0009, AC-33 (the seed mail redirect) and AC-34 with its rationale (no links, Brevo click tracking)

**Practices & standards**:
- Transactional outbox pattern
- Server sent events for one way server to browser updates
- Postgres LISTEN/NOTIFY, delivered on commit
- Idempotency keys for scheduled side effects
- Separate sending streams for transactional and notification email
- Notification preference centers (per type, per channel, with required types)
- Keyset (cursor) pagination
- WAI-ARIA live regions for announcing new items

**Links** (web verified):
- Resend pricing, the runner up ("limited to 100 emails per day", SMTP relay on every plan), checked 2026-11-30: https://resend.com/pricing
- Resend open and click tracking ("disabled by default for all domains"), checked 2026-11-30: https://resend.com/docs/dashboard/domains/tracking
- Azure Container Apps ingress overview ("Request time out is 240 seconds"; HTTP/2 support): https://learn.microsoft.com/en-us/azure/container-apps/ingress-overview
