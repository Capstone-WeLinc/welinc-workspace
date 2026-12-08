# Rationale

- **Why change the Tailwind scale instead of each class?** One place covers every page; editing about a thousand class names would risk missing some.
- **Why copy the VRMS logic files?** The two apps share no package. The validation and error wording are copied as they are, so the behaviour matches; a later VRMS change has to be copied too.
- **Second round (2026-12-08):** the owner chose to keep the BMS page titles (icon, capitals) and to follow VRMS for tables, codes and the profile details. After seeing the light table headers, the owner asked for the BMS tables back.
- **Why keep sonner's own toasts?** Styling them gives the VRMS look without rewriting every message. `src/lib/toast.ts` only keeps errors open.
- **Differences left:** table headers, page titles of other pages, VRMS colors elsewhere, warnings last 5 seconds (VRMS: 8) and have no BMS use today, and the mobile app. The controls are BMS copies of the VRMS looks because BMS is on Tailwind 3.
- **Dependency fix (2026-12-08):** CI failed on a new advisory for `unzipper` 0.10, which `exceljs` pulls in. It was already in `development`; `package.json` now overrides it to 0.12.5.
