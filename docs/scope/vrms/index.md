# Scope: WeLinc VRMS

VRMS (Vehicle Repair Management System) lets WeLinc Logistics log, assign, track, verify and cost truck repairs across its three garages. Admin and office staff use it on laptops; mechanics use it on phones. Seeded from Jira project `VRMS` (epics WL-E1 to WL-E11) on 2026-10-22; Jira wins when it disagrees with this file. Part of the [suite scope map](../index.md).

**Build approach:** Tracer Bullet (each feature built end to end through every layer and working before the next; later slices thicken one strand at a time). The UI refresh phase overrides this with `· Facade`: build the UI first on the data it already has. (basis: vertical slices ship real value early; your 5 weeks to deployment)
**Workflow:** Beta (after `/develop`: `/check verify`, then `/test`). The project default level of rigor. `/architect` is the recommended first stop for a feature with a real decision, but skippable when you already know the build. Any feature can carry its own tag (e.g. `· GA`) to do more or less.

_These are recommendations to keep your build orderly, not requirements. Skip anything that does not fit: if you already know how to build a feature, use `/develop` and skip `/architect`. You decide when a feature is `done`._

**Deadline:** the final defense ends the project; nothing is planned after it. Since 2026-11-22 the defense dates are moving: the final is by Dec 20 at the latest, probably earlier, and the mock and integration dates (were Nov 28 and Dec 4) are not final either. The Azure credit ends Dec 18, so a final after Dec 17 needs a hosting decision once the date is known. Only staging is hosted since 2026-11-20 (spec 0008 AC-24: production stays as code, "production ready"). No merge to `development` in any repo from 2 hours before each defense until it ends (decided 2026-11-20); a wider freeze is not dated. The whole plan is in scope; nothing is set aside for trimming (confirmed in the 2026-11-20 replan: you plan to build every row). Order from 2026-11-20: finish hosting (feature 26), then the integration contract (feature 56), shaped by the talks with VMMS and BMS that evening. The mechanic mobile app (feature 48) can start any time alongside them. Order from 2026-11-25 (your call): the portal redesign (suite S22), then the error scenes (feature 73), then feature 56; feature 27's crash screen verify, test and PRs wait until after Nov 28. VRMS features are built in the gaps while hosting and the VMMS and BMS moves wait on the other groups, starting now rather than after Nov 20, as many as fit (your call, 2026-11-16). Documentation and QA tasks (WL-E10, WL-E11) stay in Jira, not here.

**Shared services:** the auth, portal and gateway rework the other groups need lives in the suite epic [_root/shared-services.md](../_root/shared-services.md) (rows S1 to S13, from 2026-11-07; S1 to S3 done on 2026-11-08, S5, S6 and S12 on 2026-11-09, S4 on 2026-11-10, S9, S13 and S14 on 2026-11-11, S7 and S8 on 2026-11-12, S10 and S16 on 2026-11-13; S11 is the row left, its kit built 2026-11-14 and the groups' moves due 2026-11-16, plus S15, an optional extra). It replaces features 60 and 61 and takes the auth and gateway half of feature 56. It started after feature 65 task 10; the verify runs for 58 and 65 are still open.

**Integration:** direct talks with each group replaced the meeting with VMMS and BMS (decided 2026-11-10, features 55 and 56). Work tagged "feature 56 may change it" is safe to build, but expect changes once feature 56 is designed.

## Epics

| Epic | File | Status |
|---|---|---|
| Foundations | [foundations.md](foundations.md) | 8 existing, 7 done, 1 planned |
| UI refresh | [ui-refresh.md](ui-refresh.md) | 5 done, 10 in-progress, 1 dropped |
| Repair workflow | [repair-workflow.md](repair-workflow.md) | 14 done, 7 in-progress, 4 planned, 1 dropped |
| Platform | [platform.md](platform.md) | 2 done, 8 in-progress, 1 planned, 3 dropped |
| Outsourcing | [outsourcing.md](outsourcing.md) | 4 in-progress |
| Operations | [operations.md](operations.md) | 1 done, 2 in-progress, 4 planned, 1 dropped |
| Reports & AI | [reports-ai.md](reports-ai.md) | 4 in-progress, 1 planned |

## At a glance

| # | Feature | Phase | Status |
|---|---------|-------|--------|
| A | Login, OTP and password reset | Built | existing |
| B | User management | Built | existing |
| C | Repair tickets | Built | existing |
| D | Repair history | Built | existing |
| E | Audit log page | Built | existing |
| F | Dashboard | Built | existing |
| G | AI diagnosis and knowledge base | Built | existing |
| H | Analytics dashboards | Built | existing |
| 1 | Coding standards & tooling | Foundation | done |
| 2 | Auth service boundary | Foundation | done |
| 3 | Analytics & AI service boundary | Foundation | done |
| 4 | Data model v2 | Foundation | done |
| 5 | Permission matrix & enforcement | Foundation | done |
| 6 | Design system & UI foundation | Foundation | done |
| 7 | Language support (English + Filipino) | Foundation | planned |
| 52 | Configurable settings & modules | Foundation | done |
| 55 | Integration kickoff prep | Integration | done |
| 60 | Portal system picker for shared accounts | Integration | dropped |
| 56 | Cross group integration contract | Integration | in-progress |
| 79 | Referral details and photos | Integration | in-progress |
| 61 | Suite admin model | Integration | dropped |
| 8 | App shell & role badge | UI refresh | done |
| 9 | Login & profile pages | UI refresh | done |
| 10 | Dashboard | UI refresh | in-progress |
| 11 | Repair list & detail | UI refresh | in-progress |
| 12 | Repair form | UI refresh | in-progress |
| 13 | History & audit log pages | UI refresh | done |
| 14 | User management page | UI refresh | in-progress |
| 15 | Known fixes | UI refresh | in-progress |
| 50 | Portal on the design system | UI refresh | dropped |
| 51 | Analytics page | UI refresh | in-progress |
| 64 | Audit log page redesign | UI refresh | in-progress |
| 65 | Ticket detail redesign | UI refresh | in-progress |
| 70 | Navigation redesign | UI refresh | done |
| 73 | Error scenes | UI refresh | done |
| 76 | Phone Repairs tab redesign and polish | UI refresh | in-progress |
| 81 | First time help | UI refresh | in-progress |
| 16 | Ticket status lifecycle | Slice 1 | done |
| 17 | Chief Mechanic role | Slice 1 | done |
| 18 | New repair ticket & assignment | Slice 1 | done |
| 53 | Admin ticket editing | Slice 1 | done |
| 19 | Mechanic status updates | Slice 1 | done |
| 20 | File upload & storage | Slice 1 | done |
| 21 | Vehicle photos | Slice 1 | dropped |
| 22 | Proof of completion | Slice 1 | done |
| 23 | Chief Mechanic verification | Slice 1 | done |
| 24 | Full ticket audit trail | Slice 1 | done |
| 25 | Vehicle availability | Slice 1 | done |
| 57 | Mechanic workload on the Users page | Slice 1 | done |
| 58 | Per ticket checklist edits | Slice 1 | in-progress |
| 63 | Chief dashboard rework with a Team section | Slice 1 | done |
| 26 | Hosting, CI/CD & environments | Release | in-progress |
| 27 | Error monitoring | Release | in-progress |
| 68 | API docs | Release | done |
| 69 | Security checks | Release | in-progress |
| 72 | Realistic demo data across the suite | Release | in-progress |
| 66 | Workflow review against real shops | Slice 2 | planned |
| 67 | Describe first issue picker | Slice 2 | planned |
| 28 | In-app notifications | Slice 2 | in-progress |
| 29 | Notification badge & queue counts | Slice 2 | done |
| 30 | Transfer requests | Slice 2 | in-progress |
| 31 | On hold for parts | Slice 2 | in-progress |
| 32 | Repair history timeline | Slice 2 | in-progress |
| 33 | Admin status override | Slice 2 | done |
| 62 | Costs after close | Slice 2 | planned |
| 74 | Live ticket updates on the notification stream | Slice 2 | in-progress |
| 75 | Workflow rule switches | Slice 2 | planned |
| 77 | Mechanic time log | Slice 2 | in-progress |
| 34 | Admin OTP | Slice 3 | dropped (suite S10) |
| 35 | reCAPTCHA on login | Slice 3 | planned |
| 36 | Outsourced shop directory | Slice 4 | in-progress |
| 37 | Transfer to outsourced shop | Slice 4 | in-progress |
| 38 | Close outsourced repair | Slice 4 | in-progress |
| 39 | Management approval for outsourced repairs | Slice 4 | in-progress |
| 40 | Lookup lists & fewer typed fields | Slice 5 | planned |
| 41 | Common issues picker | Slice 5 | dropped |
| 42 | Deadlines & fix time estimates | Slice 5 | done |
| 43 | Stuck and stale ticket alerts | Slice 5 | planned |
| 44 | Driver role | Slice 5 | planned |
| 59 | Mechanic home garage | Slice 5 | in-progress |
| 71 | Company profile settings | Slice 5 | planned |
| 78 | Garages for everyone | Slice 5 | in-progress |
| 45 | Reports module with filters & export | Slice 6 | in-progress |
| 46 | Ready made reports | Slice 6 | in-progress |
| 47 | AI repair suggestions | Slice 6 | in-progress |
| 54 | Account changes view | Slice 6 | planned |
| 80 | Comebacks per part and truck model, parts list | Slice 6 | in-progress |
| 48 | Mechanic mobile app (shared with VMMS) | Slice 7 | in-progress |
| 49 | Offline save & sync | Slice 7 | in-progress |

## Why this order

- **Foundations first.** The auth boundary, data model and permission matrix are the costliest things to redo, and every Jira story depends on them. (basis: foundations before features; data model is the costliest thing to redo; Jira dependencies on WL-109 and WL-200)
- **UI refresh right after the design system.** You asked for every page, modal and prompt to look better, and for something visible to show at the 2026-10-23 update. Restyling before Slice 1 means the new screens are built once, on the new components. (basis: your request; `design.md`)
- **Slice 1 is the walking skeleton.** It is the thinnest real path from ticket creation to verification, and it follows the stakeholder confirmed flow. (basis: walking skeleton; WL-E2 confirmed by the stakeholder)
- **Release straight after Slice 1.** Every later slice then demos from staging, and the end of November go live is not a single risky jump. (basis: Jira WL-902 planned for Sprint 3)
- **Unanswered stakeholder items are planned on Jira's proposed rules** (WL-108, WL-303, WL-403, WL-501), as you chose. Change them if WL-1101 brings different answers.
- **GA tags** mark auth, permissions and uploads, where a mistake exposes data. (basis: OWASP authorization, file upload and MFA guidance)
- **Mobile app last.** It reuses the finished API, and the responsive web covers mechanics until then. (basis: your choice; WL-801 platform decision)

## Legend

**The decision box.** Every feature carries exactly one, the sub-task whose label ends with `(spec)`. Its wording varies (`Design it (spec)` normally), so skills locate it by that `(spec)` suffix, never by an exact label. Every other box is an execution box and `/architect` never ticks one.

**Feature lifecycle**: the scope updates as a feature moves; each row is what it shows and who sets it:

| State | Set by | The feature shows |
|---|---|---|
| `planned` · needs a decision | `/scope` | one box: `Design it (spec): /architect <feature>` |
| `in-progress` (designed) | **`/architect` at spec capture** | `Design it` ticked; spec linked; `Build it: /develop <feature>` + **2 to 5 milestones**; the tier's closing boxes (`Verify it` Alpha+, `Test it` Beta+, `Document it` GA; no `Review it` in this project); any surfaced follow-up enrolled |
| `in-progress` (building) | `/develop` | milestone sub-boxes tick one by one; code pointer filled |
| `in-progress` (verified) | `/check verify` | `Build it` + milestones ticked; `Verify it` ticked |
| `done` | **you, when you decide it is** (any skill sets it when you say so); `/sync` reconciles | boxes you ran ticked, skipped ones marked skipped; the tier's last stage (`Prototype` → after `/develop`; `Alpha` → after `/check verify`; `Beta`/`GA` → after `/test`) is the suggested point to call it done; `/sync` captures conventions |

- **Next step** = the first unticked box (always a command or a tracked milestone).
- **Polish it / Extra skills** = one optional box after a feature's last pipeline box, listing the ask first skills that fit it (`impeccable` or `emil-design-eng`, never both on one change; `web-design-guidelines`; `break-ui`; `docker-patterns` and the Azure skills for hosting). It is never the next step while a pipeline box is open, and it never blocks `done`. Tick it once you ran or skipped what you wanted.
- **needs a decision** = run `/architect` first; otherwise straight to `/develop` (or `/audit` for standards & tooling). The tag drops once the spec is captured.
- **Atomic build tasks live in the spec's `## Build plan`, not here**: the scope carries only the milestone rollup.
- **Status** `planned` → `in-progress` → `done`, plus `existing` (pre-workflow) and `dropped` (de-scoped, kept for history).
- **Approach tag** beside a heading (e.g. `· Facade`) overrides the project default for that feature; no tag = inherits it.
- **Workflow tier tag** beside a heading (e.g. `· GA`) sets that one feature's rigor above or below the project default; no tag inherits the default.
- **Workflow** (header line) is the project default, what runs after `/develop`: **Prototype** = nothing; **Alpha** = `/check verify`; **Beta** = `/check verify` then `/test`; **GA** = adds `/document`. This project never runs `/check review` (decided 2026-11-11, for the deadline), so no feature gets a `Review it` box. A feature built on an unratified decision (an `Assumed` spec) stays flagged, but that never blocks `done`.
- **Pointer line** (`spec <n> · code in <path>`): the spec link added by `/architect`, the code path by `/develop`.
- **WL-xxx** are the Jira story IDs each feature comes from.

## References

**Project sources**
- Jira project `VRMS` (epics WL-E1 to WL-E11, 48 stories and tasks), read 2026-10-22
- Root `AGENTS.md`, `design.md`, `docs/context/vrms/` (system overview, roles, glossary)
- The code in `welinc-web-vrms`, `welinc-backend-vrms`, `welinc-backend-vrms-analytics-ai`

**Practices & standards**
- Tracer bullets and vertical slices (Hunt and Thomas)
- Walking skeleton (Alistair Cockburn)
- Foundations before features; the data model is the costliest thing to redo
- Deny by default, enforced on the server (OWASP)
- WCAG 2.2 Level AA

**Links** (web verified 2026-10-22)
- Tracer Bullets and Prototypes, Hunt and Thomas interview: https://www.artima.com/intv/tracer.html
- Start with a walking skeleton (quotes Cockburn's definition): https://www.mattblodgett.com/2020/09/start-with-walking-skeleton.html
- W3C WCAG 2.2 Recommendation: https://www.w3.org/TR/WCAG22/
- Understanding SC 1.4.3 Contrast (Minimum): https://w3c.github.io/wcag/understanding/contrast-minimum.html
- OWASP Authorization Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html
- OWASP File Upload Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html
- OWASP Multifactor Authentication Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html
- Google reCAPTCHA, verifying the user's response: https://developers.google.com/recaptcha/docs/verify
- Tailwind CSS v4 upgrade guide: https://tailwindcss.com/docs/upgrade-guide
- XState docs, state machines: https://stately.ai/docs/machines
