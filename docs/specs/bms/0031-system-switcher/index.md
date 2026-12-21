# Like VRMS: system switcher, profile button, WeLinc strip and the Inter font

Status: pushed, not yet in a pull request. Web branch: `BMS/system-switcher` in `welinc-web-bms` (into `development`); workspace branch: `docs/bms-system-switcher` (into `main`).

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches only `welinc-web-bms`: `index.html` (loads the Inter font), `tailwind.config.js` (makes it the app font), `src/App.tsx` (toasts use it too), `src/components/Navbar.tsx`, `src/components/Sidebar.tsx`, the new `src/components/shared/LogoMark.tsx`, the new `src/components/shared/SystemSwitcher.tsx` and `src/components/shared/AccountMenu.tsx`, `src/lib/systemLines.ts`, `src/lib/systemRoleNames.ts`, `src/lib/session/grantFields.ts`, and `src/lib/session/{switchSystem,session,types}.ts`. No backend, no migration, no mobile change. The references are `welinc-web-vrms/src/components/layout/SystemSwitcher.tsx` and `AccountMenu.tsx` (VRMS spec 0027, AC-9a and AC-10), which aren't changed.

## 1. System switcher

**Problem:** 
VRMS's top bar has a grid button (3×3 dots) between the bell and the avatar. It opens a panel to jump straight to another WeLinc system. BMS only had "Back to home" at the bottom of the sidebar, which goes to the portal launcher, where you pick the system again.

**What it does:** a grid button now sits right after the bell in the BMS top bar. It shows for the same people as "Back to home": anyone with two or more systems, a BMS Admin, and now also a suite admin. Clicking it opens a panel, built like VRMS's:

| Part | What it shows | Where it goes |
|---|---|---|
| Header | "Switch to" and a **Launcher** pill | the portal launcher (`/?from=BMS`), same as "Back to home" |
| BMS card | ticked, with "You are here" | your BMS dashboard; closes the panel |
| One card per other system you hold | VMMMS, then VRMS, with the one line the portal uses and your role there ("Admin", or your first role's name) | the portal launcher with `open=<system>`, which starts that system's sign in at once |
| Suite management | only for a suite admin or anyone who is Admin somewhere | the portal's `/admin` |

The role names come from welinc-auth's public role catalog (`GET /auth/systems`), so a custom role shows the name a suite admin gave it. Until the catalog answers, a code shows in plain words ("Fleet manager" from `FLEET_MANAGER`).

To know your roles in other systems, BMS now keeps two display only fields from welinc-auth's refresh answer: `systemRoles` (your role codes per system) and `suiteAdmin`. A missing or malformed value from an older welinc-auth reads as none: the cards show without a role tag. Nothing decides access from these fields.

The colors are VRMS's (the same tokens the BMS bell already uses), so the bell and the grid button match.

## 2. Profile button

**Problem:** VRMS shows your initials at the far right of the top bar, and clicking them gets you to your profile. In BMS the only way to your profile was the account menu at the bottom of the sidebar.

**What it does:** your initials now sit at the far right of the top bar, after the grid button, in a navy circle. Clicking them opens a small menu, like VRMS's:

| Item | What it does |
|---|---|
| Your initials, name and email | shown at the top, not clickable |
| **Your profile** | opens your role's profile page (the same page as the sidebar's Profile) |
| **Sign out** | signs you out, the same way as the sidebar's Sign out |

It shows for every signed in BMS user. The initials follow the same rule as the sidebar footer, so the two always match.

## 3. Sidebar footer: the WeLinc strip

**Problem:** the BMS sidebar footer held "Back to home" and an account row (initials, name, role, and a menu with Profile and Sign out). VRMS's footer is just a darker strip with the WeLinc mark and "WeLinc Logistics", since those actions live in its top bar.

**What it does:** the footer is now VRMS's strip: the yellow WeLinc mark (the portal's two slanted bars and slanted L) on a small see-through tile, then "WeLinc Logistics". On the closed rail only the mark shows; hovering opens the rail and the words slide in like the menu labels.

The words use VRMS's size: 13px with a 1.45 line height (VRMS's `text-small`), semibold, white at 72%, in Inter (section 4).

**Removed:**

| Was in the sidebar footer | Now |
|---|---|
| "Back to home" | the **Launcher** pill in the grid panel (section 1), same address |
| Account row, Profile | **Your profile** in the initials menu (section 2) |
| Account row, Sign out | **Sign out** in the initials menu (section 2) |

The sidebar's account menu code (its open state, outside click, positioning) is deleted with it.

## 4. Inter as the whole app's font

**Problem:** VRMS uses Inter everywhere. BMS never set a font, so every page showed the computer's default (Segoe UI on Windows). It loaded Poppins but nothing used it. VMMMS also uses the computer's default.

**What it does:** Inter is now the BMS font on every page, for every role: `tailwind.config.js` puts `Inter` first in Tailwind's `sans` list (the page's base font), followed by the usual system fonts in case Inter can't load. `index.html` loads Inter from Google Fonts next to Poppins; the BMS security policy (`public/staticwebapp.config.json`) already allows Google Fonts, so staging needs no change. Toasts use it too: sonner sets its own system font on the toast area, so the `<Toaster>` in `src/App.tsx` takes the app's font (`fontFamily: 'inherit'`). Sizes and weights don't change, only the letter shapes. Print and export pages that name their own font keep it.

## Not in this change

- VRMS's collapse button at the right of its strip: the BMS sidebar opens on hover (spec 0027), so it has no collapse button.
- The sidebar header (yellow "W" badge, "WeLinc Logistics", "Booking Management (BMS)") stays.
- Nothing in VRMS, the portal or welinc-auth changes.

## Testing

- `src/lib/session/switchSystem.test.ts`: who sees the button, the launcher, `open` and Suite management links, which systems get a card and in what order, the role tag rule, and who gets the Suite management card.
- `src/lib/session/grantFields.test.ts`: reading `systemRoles` safely.
- No component tests: BMS web has no component test setup, so the panel and the profile menu are checked by hand ([verify.md](verify.md)).

## Deploy notes

Web only. Nothing to configure: it uses the existing `VITE_PORTAL_URL`. welinc-auth already sends `systemRoles` and `suiteAdmin`.
