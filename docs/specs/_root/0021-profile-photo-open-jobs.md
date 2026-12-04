# 0021. Profile photo in VRMS, and an open jobs check before an account is closed

**Date**: 2026-12-04
**Status**: In Progress (part A; part B cross checked, not built yet)
**Scope row**: S25
**Repos**: `welinc-auth`, `welinc-web-vrms` (part A) · `welinc-auth`, `welinc-backend-vrms`, `welinc-web-portal` (part B)

## Summary

Two fixes from the user acceptance forms. **Part A:** a person sets or removes their own photo in VRMS My profile. welinc-auth already stores photos, so this adds the missing screen and repairs four weak spots. **Part B:** before an admin deactivates or deletes someone, the portal shows the repair jobs that person still holds, so they can be reassigned first. The admin can still go ahead. Part A ships first, on its own.

## Context

welinc-auth has had `POST /auth/profile/picture` for a while, and the VMMS and BMS profile pages use it. VRMS My profile has no upload and shows initials everywhere. Hosted photos are safe across restarts: staging's auth app mounts an Azure file share at `/app/uploads`. The route itself has gaps. It trusts the file name's ending, not the file. It reuses one file name, so browsers can keep showing the old photo for a day. A photo with a different ending leaves the old file behind, and the erasure of a deleted person misses that file.

Deactivating a person checks nothing about their work. VRMS hears about it through the people feed and takes them off their jobs by itself (suite spec 0012, AC-24). Nothing is lost, but the admin learns about it afterwards, and the mechanic's half done jobs land on nobody.

Limits that shape the design: no system reads another system's database, the existing welinc-auth routes are shared with VMMS and BMS and may only gain additions, and the VMMS and BMS backends can't change for this work.

## Requirements

**User stories**:
- As anyone who uses VRMS, I want my own photo on my account, so people recognise me.
- As an admin, I want to see a person's open jobs before I close their account, so I can hand them over first.

**Acceptance criteria, part A (photo)**:
- **AC-1**: My profile shows your photo, or your initials when you have none or it fails to load. "Upload photo" (or "Change photo") opens a file picker, and the new photo shows at once on My profile and in the account menu.
- **AC-2**: You can choose a PNG, JPEG, GIF or WebP. VRMS crops it to a centred square and shrinks it to 512 by 512 pixels before sending, so a large phone photo works. A file the browser can't read shows "That file isn't a photo we can open." and changes nothing.
- **AC-3**: "Remove photo" brings back your initials. It shows only when you have a photo.
- **AC-4**: `POST /auth/profile/picture` keeps its path, input, limit (5 MB), accepted types and reply. It now reads the file's first bytes and answers 400 `Only image files are allowed` when they are not one of the four types. The stored ending comes from those bytes, so a PNG named `.jpg` still works.
- **AC-5**: Each upload gets a new file name, so no browser shows the old photo. The replaced file is deleted after the change is saved. A failed save leaves the old photo in place.
- **AC-6**: Erasing a deleted person removes every photo file of theirs, leftovers from before this change included.

**Acceptance criteria, part B (open jobs check)**:
- **AC-7**: Choosing Deactivate or Delete account in the portal first asks for the person's open jobs. The dialog says "Checking their open jobs…" and its confirm button waits. welinc-auth gives VRMS at most 3 seconds, the portal gives the whole read at most 5. The dialog asks afresh each time it opens, and ignores an answer that arrives after it closed or for someone else.
- **AC-8**: If they hold jobs, the dialog adds, under today's text, "They have 1 open repair job." or "They have 3 open repair jobs." and lists every one, oldest first, in a list that scrolls: ticket number, plate and status (Open, Assigned, In progress, On hold). A link opens the job in VRMS in a new tab, to reassign it. The confirm button reads "Deactivate anyway" or "Delete anyway".
- **AC-9**: If VRMS doesn't answer in time, answers an error, or the portal's own read fails, the dialog says "We couldn't check their open jobs." and offers the same "anyway" button. For someone with no VRMS role, a failed read shows today's dialog.
- **AC-10**: With no open jobs the dialog is today's dialog.
- **AC-11**: Every admin who can close the account sees the list, also one who doesn't administer VRMS. The link to a job shows only to someone who may see repair tickets in VRMS.
- **AC-12**: VMMS and BMS jobs are not checked. When the person has a role there, the dialog says so ("VMMS and BMS jobs aren't checked.", naming only the systems they have).
- **AC-13**: After an "anyway", VRMS releases the jobs exactly as it does today.
- **AC-14**: The existing deactivate and delete routes do not change.
- **AC-15**: Approving a person's own deletion request runs the same check. With open jobs, or when VRMS doesn't answer, a dialog shows the same text and the button reads "Approve anyway". The dialog's title is "Approve deleting <name>'s account?". With no open jobs it approves at once, as today. While it checks, that row's Approve button spins and the others wait.
- **AC-16**: "Remove from VRMS" on a person's Access tab runs the same check, because leaving VRMS releases their jobs too. With open jobs, or when VRMS doesn't answer, the button reads "Remove anyway". Changing to another VRMS role asks nothing: they keep their jobs.

## Options considered

### Option 1: A separate read that the portal asks first

welinc-auth gains one read route. The portal calls it when the dialog opens. The deactivate and delete routes stay as they are.

**Pros**:
- Additions only, so nothing VMMS or BMS could call changes.
- One place decides what the admin sees, and a slow VRMS never blocks the write.

**Cons**:
- The stop lives in the portal. A direct call to the deactivate route still works without the check.

### Option 2: The deactivate and delete routes refuse until told "anyway"

They answer 409 with the job list unless the call carries a `force` value.

**Pros**:
- No caller can skip the check.

**Cons**:
- Changes the behaviour of shared routes.
- Adds little, since "anyway" is always allowed and VRMS releases the jobs either way.

## Decision

**Chosen option**: Option 1: a separate read that the portal asks first.

**Implementation skills**: `nestjs-best-practices` (`kadajett/agent-nestjs-skills`, `.claude/skills/nestjs-best-practices/`)

Smaller calls:
- **Photo check**: a small function that reads the first bytes. Runner up: `sharp`, which would also strip hidden data such as location, but adds a native package to welinc-auth. VRMS redraws the photo in the browser, which drops that data for photos sent from VRMS.
- **Which jobs count**: the four statuses VRMS releases (Open, Assigned, In progress, On hold). Later statuses no longer wait on the mechanic.
- **How welinc-auth reaches VRMS**: through the gateway, worked out from `AUTH_ISSUER`, so staging needs no new setting. Local Docker sets `VRMS_API_URL`.

## Rationale

The admin may always go ahead, and VRMS already has a safety net, so the check is there to inform, not to enforce. That makes a read the right size, and it keeps the shared routes untouched. The photo part builds on the route and storage that already run on staging, so there is no new Azure setup.

## Feature design

**Data model sketch**: no schema change. `users.profile_picture` keeps holding `/uploads/profiles/<file>`. New files are named `<user id>-<8 random hex characters>.<ending>`.

**API surface**:
| Endpoint | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/auth/profile/picture` | POST | `file` (unchanged) | the profile (unchanged) | user token | 400, 413 |
| `/auth/profile/picture` (new) | DELETE | none | the profile, `profilePicture: null`; calling it with no photo changes nothing | user token | 401, 404 |
| `/auth/admin/users/:id/open-work` (new) | GET | `system?`, as on the other People reads | `{ systems: [{ system, status: 'CHECKED' \| 'UNAVAILABLE' \| 'NOT_CHECKED', total, jobs, canOpen }] }`, one entry per system the person has any live role in (temporary included), whatever `system` says; `total` and `jobs` are null unless `CHECKED` | portal cookie, admin | 403, 404 |
| `/vrms/integrations/auth/people/:authUserId/open-work` (new) | GET | none | `{ total, jobs: [{ id, number, plate, status }] }`; someone VRMS doesn't know answers `total: 0` | service token, client `auth`, scope `work.open.read` | 401, 403 |

**Value sourcing**:
| Action | Value produced / displayed | Source |
|---|---|---|
| Show your photo | the photo's address | `profilePicture` from `GET /auth/me`, added to the gateway address |
| Account menu photo | the same address | one `GET /auth/me` when the VRMS shell loads, kept in memory; a failed read shows initials |
| Open jobs | number, plate, status, total | VRMS `repair_tickets`, `vehicles` and `ticket_assignments`, for the mechanic with that `authUserId` |
| Job link | the VRMS address | the system's `webAddress` (`GET /auth/systems`) plus `/repairs/<id>`; no `webAddress` means no link |
| Systems not checked | VMMS, BMS | the person's roles |
| `canOpen`: may the admin open a job | yes or no | welinc-auth, from the caller's live VRMS permissions: `ticket.view` or `ticket.view_all` through a role that can use the web app; a suite admin with no VRMS role gets no |
| Job status words | Open, Assigned, In progress, On hold | the portal maps the status codes the route returns |
| Job number, plate, link id | `repairNumber`, the vehicle's `plateNumber`, the ticket's UUID | VRMS `repair_tickets` and `vehicles` |
| Whose jobs, on a deletion request | the person's id | `request.user.id`, never `request.id`; with no `user` it approves as today |
| welinc-auth's token for VRMS | audience `VRMS`, client `auth` | `TokenService.signServiceToken` |

**Key invariants**:
- A photo file is deleted only after the row that named it has changed.
- The open jobs read never writes, and no answer from it stops a deactivation, deletion or removal.
- A slow, failed or malformed VRMS answer is logged and becomes 200 with `UNAVAILABLE`, never an error.
- Open jobs answers are sent with `Cache-Control: no-store`.

**Security model**: you change only your own photo. The open jobs read uses the People read scope (404 for a person outside it). The VRMS route accepts only welinc-auth's own service token. Photos stay readable by anyone with the address, as today.

**Configuration required**:
- `VRMS_API_URL` (welinc-auth, optional): where welinc-auth calls VRMS. An origin with no `/vrms`. Blank means `AUTH_ISSUER` without its trailing `/auth`, through the gateway's `/vrms/`. Local Docker sets it to `http://vrms-backend:3002` in `docker-compose.shared.yml`, because the localhost issuer can't be reached from inside a container. Add it to `env.ts` and `.env.example`.

**Critical test scenarios**:
- Upload, replace and remove a photo, and only the current file is left on disk, verifies **AC-1**, **AC-3**, **AC-5**
- A text file renamed `.png` answers 400; each real type is accepted, a PNG named `.jpg` included, verifies **AC-4**
- Erasure removes an old leftover file too, verifies **AC-6**
- A mechanic with two open jobs: the dialog lists both, "Deactivate anyway" works, and VRMS releases them, verifies **AC-8**, **AC-13**
- VRMS stopped: the dialog says so within 3 seconds and still lets the admin go on, verifies **AC-7**, **AC-9**
- A VMMS admin with no VRMS role sees the list without links, verifies **AC-11**
- Approving a deletion request for a mechanic with open jobs asks first, verifies **AC-15**
- Removing a mechanic with open jobs from VRMS asks first; switching their VRMS role doesn't, verifies **AC-16**
- A VMMS admin passing `system=VMMS` still gets the VRMS entry, verifies **AC-11**

## Build plan

**Part A, its own pull requests (welinc-auth first, then web-vrms)**
1. welinc-auth: photo check by first bytes, new file names, deletion of the replaced file, erasure of every file, satisfies **AC-4**, **AC-5**, **AC-6**
2. welinc-auth: `DELETE /auth/profile/picture`, `docs/openapi.json`, and the route's row in contract 0001 section 16, satisfies **AC-3**
3. web-vrms: photo on My profile with upload, change and remove, and in the account menu, satisfies **AC-1**, **AC-2**, **AC-3**

**Part B**
4. backend-vrms: the open work service route, satisfies **AC-8**, **AC-13**
5. welinc-auth: the VRMS call with its 3 second limit, `GET /auth/admin/users/:id/open-work`, `VRMS_API_URL`, and the contract rows (the `work.open.read` scope in section 4, the routes in section 16), satisfies **AC-7**, **AC-9**, **AC-11**, **AC-12**, **AC-14**
6. portal: the Deactivate and Delete dialogs, the deletion request approval and Remove from VRMS, satisfies **AC-7** to **AC-12**, **AC-15**, **AC-16**. The job list sits outside `AlertDialogDescription`, which is a paragraph. The portal leaves `system` out of the read

## Consequences

**Positive**:
- Photos work the same in all three systems, with no new Azure setup.
- The admin knows about open jobs before closing an account.

**Negative / tradeoffs**:
- The check lives in the portal, not in the write routes.
- Jobs in VMMS and BMS stay unchecked until those groups add the same route.
- Photos uploaded from VMMS and BMS keep their hidden data (location, for example).

**Neutral**:
- S23 (the suite profile page) can reuse both photo routes later.

## Follow-up

- [x] Decided 2026-12-04: every admin who can close the account sees the job list (AC-11), and approving a person's own deletion request runs the same check (AC-15).
- [x] Cross checked part B on another model (2026-12-04): the design held, and its fixes are in the criteria above. AC-16 came from it.
- [ ] VMMS and BMS: offer them the open work route's shape for their own jobs.
