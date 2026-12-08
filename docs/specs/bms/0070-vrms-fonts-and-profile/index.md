# BMS follows the VRMS fonts and "My profile" page

Status: built, not yet pushed.

Decision history: [rationale.md](rationale.md). Review checklist: [verify.md](verify.md).

Touches `welinc-web-bms` only. No backend change, no new route. `welinc-mobile-bms` is not changed.

## 1. Fonts and sizes

| | VRMS | BMS before | BMS now |
|---|---|---|---|
| Font family | IBM Plex Sans (self hosted) | Inter from Google Fonts (Poppins loaded, unused) | IBM Plex Sans (self hosted) |
| Monospace | IBM Plex Mono | system | IBM Plex Mono |
| Body | 14px | 14px | 14px |
| Small and caption | 13px | 12px (`text-xs`) | 13px |
| Headings | 16px | 18px and 20px (`text-lg`, `text-xl`) | 16px |
| Page title | 24px, semibold | 24px, bold | 24px, semibold |

The change is in `tailwind.config.js`, so it applies to every page. Hand written sizes of 11, 12, 15 and 18px in the CSS files follow the same table. Chart labels stay 12px, as in VRMS.

## 2. Profile page

The page at `/admin/profile`, `/cs/profile` and `/operations/profile` is now VRMS "My profile":

- Summary card: photo (upload, change, remove), name, email, and every system and role.
- Personal details: name and contact number, and Change email with a 6 digit code (pending change: Enter code, Cancel).
- Change password with show/hide, the password rules, and the tries left on a wrong current password.
- Signed in devices, with End on every device but this one.
- Recent activity, 10 at a time with Show more.
- Delete account: password, optional reason, what happens next; pending and rejected states.
- The account menu shows your photo.

The Administrator only "Open portal activity" link is gone: Recent activity replaces it for everyone, as in VRMS.

## 3. Tables, codes, pop-ups and messages

- **Table headers** are the VRMS ones: light background, 13px medium, normal case, thin dividers. Headings typed in capitals are rewritten.
- **Booking, Job Order and repair ticket numbers** in tables, lists and the Truck repair dialog use IBM Plex Mono. Titles, form fields and sentences keep the normal font.
- **Confirm pop-ups** look like VRMS (a destructive choice is red text). The two browser pop-ups (withdraw a request, release an assignment) use the same one.
- **Messages** look and behave like VRMS: bottom right (top centre on phones), at most 3, 5 seconds with a time bar, errors stay until closed.
- **Email code** is six boxes; the sixth digit sends it.
- The profile photo already shows where VRMS shows it (account menu and profile), so nothing changed there.

## Acceptance

- **AC-1**: Every BMS page renders in IBM Plex Sans, with no request to Google Fonts.
- **AC-2**: Each profile section calls the same welinc-auth route VRMS calls, with the same messages.
- **AC-3**: No BMS table has a dark or capitals header, and booking and JO numbers in lists are monospace.
- **AC-4**: No BMS action opens a browser `confirm` box; an error message stays until closed.
