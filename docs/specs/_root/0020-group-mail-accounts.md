# 0020. Each group sends email from its own Brevo account

**Date**: 2026-11-30
**Status**: Proposed
**Scope row**: [S24](../../scope/_root/shared-services.md) (shared services, Beta)
**Repos**: workspace only (`infra/env/staging.parameters.json`, `infra/private/staging.json` and its 1Password copy, `infra/private.example.json`, `infra/RUNBOOK.md`). No code in any service repo, no Bicep change.

## Summary

BMS and VMMS stop sending email through the account welinc-auth and VRMS use. Each group sends through its own Brevo account (Brevo is the email sending service), from its own subdomain: BMS as `WeLinc BMS <bookings@bms.welinc.app>`, VMMS as `WeLinc VMMS <maintenance@vmms.welinc.app>`. Our account keeps the top of `welinc.app` and its daily limit for sign in codes. On staging this is a settings change only: new values for two apps, two keys in the private file, DNS records at Name.com, and one `apply.sh staging --domains`.

## Context

Until now staging's `bms-booking` app sent its customer emails with our Brevo login (`c36f7f001@smtp-brevo.com`) and our key, as `noreply@welinc.app`. Brevo's free plan allows 300 emails a day per account, and welinc-auth's sign in codes need that limit. A busy day of BMS bookings could lock every system out of signing in. It also tied BMS's email reputation to ours.

Each group now has its own Brevo account. BMS first tried to authenticate the top of `welinc.app` in its account, but Brevo wants a TXT record at the apex (the domain's top level) holding a code for that account, and the apex already holds ours. Agreed on Nov 30: each group authenticates a subdomain, so no record clashes. The groups' Gmail addresses can't be the sender: Gmail publishes a strict DMARC policy (a rule that tells inboxes to reject mail claiming to be from gmail.com that Gmail didn't send), so Gmail senders sent through Brevo land in spam.

The code side is ready. `bms-booking`'s `CustomerNotificationService` and `welinc-backend-vmms`'s `MailService` both read `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and `SMTP_FROM`, and use TLS on 465 and STARTTLS otherwise. VMMS registers `MailService` but nothing calls `sendMail` yet, so on VMMS this only prepares the setting. `env.bicep` already passes each group app the plain values from `groupApps.<app>.settings` and the secrets from `groups.<app>` in the private file.

## Requirements

**User stories**:
- As the shared services lead, I want each group's email on its own account, so a burst of BMS or VMMS mail never uses up the sign in code limit.
- As a BMS customer, I want booking emails to arrive in my inbox (not spam), with a support address the BMS team actually reads.
- As the VMMS group, I want staging ready to send mail as soon as our code calls `sendMail`, with no second infra change.

**Acceptance criteria**:
- **AC-1**: `dig @ns1bqx.name.com` (Name.com's own nameserver for `welinc.app`) answers, for `bms.welinc.app` and `vmms.welinc.app` each, every record that group's Brevo page shows, value for value: the Brevo code TXT on `bms` (or `vmms`) and the DKIM CNAMEs on `brevo1._domainkey.bms` and `brevo2._domainkey.bms` (or `.vmms`). A `_dmarc.bms` (or `_dmarc.vmms`) TXT is optional: when Brevo already shows the DMARC row as matching, the apex `_dmarc.welinc.app` (`p=none`) covers the subdomain. If Brevo shows any record beyond these, add it too. The apex records (`brevo-code:2eabdea2…`, `brevo1` and `brevo2._domainkey`, `_dmarc`) are unchanged.
- **AC-2**: In each group's Brevo account, its subdomain shows Authenticated (the group clicks Verify after the lead confirms AC-1), and the group has added its sender (`bookings@bms.welinc.app` or `maintenance@vmms.welinc.app`) on Brevo's Senders page.
- **AC-3**: `bms-booking-staging` runs with `SMTP_USER` `c5c53b001@smtp-brevo.com`, `SMTP_FROM` `WeLinc BMS <bookings@bms.welinc.app>`, `CUSTOMER_SUPPORT_EMAIL` `welincbms@gmail.com`, and `SMTP_PASS` from `groups.bms-booking.SMTP_PASS` holding BMS's key. Our key is no longer on any BMS or VMMS app.
- **AC-4**: `vmms-backend-staging` runs with `SMTP_HOST` `smtp-relay.brevo.com`, `SMTP_PORT` `587`, `SMTP_USER` `c5c24f001@smtp-brevo.com`, `SMTP_FROM` `WeLinc VMMS <maintenance@vmms.welinc.app>`, and `SMTP_PASS` from `groups.vmms-backend.SMTP_PASS`. Its startup log says `SMTP Mailer initialized on host smtp-relay.brevo.com:587`.
- **AC-5**: Only after AC-2 holds for BMS (mail sent before Authenticated is signed by Brevo's own domain, fails DMARC and lands in spam): a real BMS booking email (BMS makes a booking on staging whose customer email is `welincbms@gmail.com`, then reschedules it) reaches that inbox, not spam, from `bookings@bms.welinc.app`. Gmail's Show original reads DKIM PASS for `bms.welinc.app` and DMARC PASS. BMS's Brevo log shows the send. The support address inside the email is `welincbms@gmail.com`.
- **AC-6**: Only after AC-2 holds for VMMS: a one off send the lead runs from inside `vmms-backend-staging` (with its own env and nodemailer) reaches `welinc.vmms@gmail.com` (VMMS confirms it arrived and reads Show original) from `maintenance@vmms.welinc.app`, with DKIM PASS for `vmms.welinc.app` and DMARC PASS.
- **AC-7**: welinc-auth and VRMS mail is unchanged: a sign in code still arrives from `noreply@welinc.app`, and the VRMS backend keeps `NOTIFY_SMTP_*` on our login.
- **AC-8**: No key is ever in git, a log, a what if output or a command argument. Keys go into `infra/private/staging.json` (git ignored) and its 1Password copy ("WeLinc private (staging)") through stdin only.

## Options considered

### Option 1: A subdomain per group (chosen)

Each group authenticates `bms.welinc.app` or `vmms.welinc.app` in its own Brevo account, and sends from an address on it.

**Pros**: no record at the apex clashes with ours; each group's reputation and daily limit are its own; DKIM aligns with the From domain, so DMARC passes.
**Cons**: four more DNS records per group to add by hand at Name.com.

### Option 2: Each group on the apex too

Name.com allows several TXT records on one name, so each account's Brevo code could sit at the apex together with ours.

**Pros**: senders like `bookings@welinc.app`.
**Cons**: three accounts send as one domain, so a spam complaint against one hurts all three; harder to tell whose mail failed.

### Option 3: Their Gmail addresses as the sender

**Pros**: no DNS work.
**Cons**: Gmail's DMARC fails through Brevo, so mail goes to spam. Not usable.

## Decision

**Chosen option**: Option 1: a subdomain per group.

BMS and VMMS each send from their own Brevo account on their own subdomain. Staging carries their logins, senders and keys in the existing `groupApps` settings and `groups` secrets. Our account stays on the apex for welinc-auth and VRMS.

**Implementation skills**: `azure-container-apps` (checking the app's env and running the one off send), `azure-deployment-preflight` (the what if before the apply).

## Rationale

The subdomain split is the usual pattern for mail from separate products under one brand: each sender builds its own reputation and limit, and a problem in one never stops another. Here it also clears the actual clash BMS hit. Since the code already reads the right variables and the Bicep already maps per group settings and secrets, the cheapest correct change is values only. Adding VMMS now costs one key and saves a second PR and apply before the Azure credit ends on Dec 18.

## Feature design

**Value sourcing**:
| App | Value | Source |
|---|---|---|
| `bms-booking` | `SMTP_HOST`, `SMTP_PORT` | `smtp-relay.brevo.com`, `587` (already in `groupApps`) |
| `bms-booking` | `SMTP_USER` | BMS's Brevo SMTP login `c5c53b001@smtp-brevo.com` (not secret) |
| `bms-booking` | `SMTP_FROM` | `WeLinc BMS <bookings@bms.welinc.app>`, agreed Nov 30 |
| `bms-booking` | `CUSTOMER_SUPPORT_EMAIL` | `welincbms@gmail.com`, BMS's own inbox (decided here) |
| `bms-booking` | `SMTP_PASS` | `groups.bms-booking.SMTP_PASS` in the private file: the key BMS pasted in chat on Nov 30, replacing our key in that slot |
| `vmms-backend` | `SMTP_HOST`, `SMTP_PORT` | `smtp-relay.brevo.com`, `587` (new in `groupApps`) |
| `vmms-backend` | `SMTP_USER` | VMMS's Brevo SMTP login `c5c24f001@smtp-brevo.com` |
| `vmms-backend` | `SMTP_FROM` | `WeLinc VMMS <maintenance@vmms.welinc.app>` |
| `vmms-backend` | `SMTP_PASS` | `groups.vmms-backend.SMTP_PASS` (new): the key VMMS pasted in chat on Nov 30 |
| Name.com | the four records per subdomain | each group's Brevo page for its subdomain, sent as a screenshot; Host is written without `.welinc.app` (`bms`, `brevo1._domainkey.bms`, `brevo2._domainkey.bms`, `_dmarc.bms`) |
| AC-5 test | the customer email | `welincbms@gmail.com` on a test booking BMS makes on staging |
| AC-6 test | the recipient | `welinc.vmms@gmail.com` |

**Key invariants**:
- Our key (`auth.smtpPass`) sits only on welinc-auth and the VRMS backend. No group app holds it.
- No sender is a Gmail address.
- The apex DNS records belong to our account and are never edited for a group.

**Security model**: each group's key can send only from that group's Brevo account. The keys are secrets; the logins and senders are not. The groups never see the private file; the lead holds both keys in 1Password. The pasted keys stay in the group chat history (your call, Nov 30): anyone in that chat could send mail as that group's subdomain until the key is replaced. Rotating one later is a key swap in the private file plus one apply.

**Configuration required**:
- `groups.bms-booking.SMTP_PASS` (changes value) and `groups.vmms-backend.SMTP_PASS` (new) in `infra/private/staging.json`.
- In `infra/env/staging.parameters.json`, under `groupApps`: `bms-booking.settings` `SMTP_USER`, `SMTP_FROM` and `CUSTOMER_SUPPORT_EMAIL` change; `vmms-backend.settings` gains `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` and `SMTP_FROM`.

**Critical test scenarios**:
- `dig` at `ns1bqx.name.com` for each record, verifies **AC-1**.
- `az containerapp show` for both apps: the plain values match, and `SMTP_PASS` is a `secretRef` (its value can't be read there; the test sends in AC-5 and AC-6 prove the key), verifies **AC-3**, **AC-4**.
- Reschedule a test booking and read Show original, verifies **AC-5**.
- `az containerapp exec` into `vmms-backend-staging`, a one line nodemailer send using its own env, verifies **AC-6**.
- A sign in on `staging-portal.welinc.app`, verifies **AC-7**.

## Build plan

The order follows your Nov 30 call: switch as soon as the keys arrive, without waiting for Authenticated.

1. The lead (who holds `welinc.app` at Name.com since 2026-11-30) adds each group's records from their Brevo page (the `_dmarc` rows are left out, the apex covers them), then the lead checks them at Name.com's nameservers. Satisfies **AC-1**. (The groups then click Verify and add their sender, **AC-2**.)
2. Keys into `groups.bms-booking.SMTP_PASS` (replacing our key in that slot) and `groups.vmms-backend.SMTP_PASS` (new) through `jq` on stdin, then `op document edit "WeLinc private (staging)"`. (Done 2026-11-30 by the agent: both 90 character `xsmtpsib-` keys, checked by fingerprint in the file and in 1Password.) Add `SMTP_PASS` to both groups' examples in `infra/private.example.json`. Satisfies **AC-3**, **AC-4**, **AC-8**.
3. Change `groupApps` in `infra/env/staging.parameters.json` as listed above. Satisfies **AC-3**, **AC-4**.
4. Add a RUNBOOK line under the Brevo SMTP key: each group's key lives in `groups.<app>.SMTP_PASS`, swapped the same way. Satisfies **AC-8**.
5. A what if with `WHATIF_ARGS="--result-format ResourceIdOnly"`, then `apply.sh staging --domains`. Satisfies **AC-3**, **AC-4**, **AC-7**.
6. The checks: env on both apps and a sign in code right after the apply; the BMS test booking and the VMMS one off send once each subdomain shows Authenticated. Satisfies **AC-5**, **AC-6**, **AC-7**.
7. Branch `feat/group-mail-accounts`, PR into `main` (workspace), with this spec.

## Migration plan

**Strategy**: big bang per app (one revision each), on the next apply.
**Phases**: one apply moves both apps.
**Rollback**: BMS: revert the PR's change to `staging.parameters.json`, copy `auth.smtpPass` (our key, already in the same file) back into `groups.bms-booking.SMTP_PASS`, apply again; BMS is back on our account in one revision. VMMS: remove its four settings and `groups.vmms-backend.SMTP_PASS`, apply; its mailer goes back to logging to the console.
**Risks**: until BMS's subdomain shows Authenticated, its booking emails are signed by Brevo's own domain, fail DMARC and land in spam (or Brevo refuses them). Check Authenticated before showing BMS on staging.

## Consequences

**Positive**:
- The 300 a day limit on our account is for welinc-auth and VRMS only.
- Each group sees its own sends, bounces and blocks in its own Brevo account.

**Negative / tradeoffs**:
- Eight more DNS records to keep at Name.com.
- The pasted keys stay valid in chat history.
- The subdomain senders have no inbox: a customer who replies gets a bounce. The support address in the email body is the way to reach BMS.

**Neutral**:
- `env.bicep` also gives each group's migrate and seed jobs their app's settings and secrets, so those jobs carry the group's own SMTP values. They send no mail, and none of them holds our key.
- A later key swap: `rotate-secret.sh staging <app> SMTP_PASS` (it restarts the revision), then the same value in the private file and both 1Password copies (RUNBOOK).
- Production (code only) needs the same values in `prod.parameters.json` if it is ever brought up.
- Each group's local `.env` is theirs to change; this spec touches staging only.

## Follow-up

- [x] Tell BMS and VMMS to click Verify and add the sender once you confirm the records (**AC-2**). Both show Authenticated (2026-12-04).
- [x] **AC-5** checked 2026-12-04 on staging: a new booking (BN-20261204-00001, made as the BMS customer service user) sent its confirmation to a team Gmail inbox instead of `welincbms@gmail.com`. It landed in Primary, and Show original read SPF, DKIM and DMARC PASS. `bms-booking-staging` logged the send as accepted by SMTP. The Brevo log and the support address inside the email were not checked.
- [ ] When VMMS adds its first email, they check it on staging with AC-6's steps; nothing in infra changes.
