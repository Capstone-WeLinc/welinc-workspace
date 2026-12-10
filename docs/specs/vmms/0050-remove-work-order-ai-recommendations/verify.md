# Verify: remove work-order AI recommendations

## Checks

- [x] Build/type-check the mobile app after removing the card and client (`npx.cmd tsc --noEmit`).
- [x] Build the analytics backend after removing routes and generator methods (`npm.cmd run build`).
- [x] Build/type-check the VMMS web app after removing its unused API helper (`npm.cmd run build`).
- [x] Confirm source has no remaining work-order recommendation endpoint calls or generator references.
- [x] Confirm work-order detail routes still enforce assignment and preserve mobile response filtering by code review.
- [x] Confirm fleet AI insights and the Operations-only schedule prediction endpoint remain by code review.
- [ ] On a device, open assigned work orders as Mechanic and Chief Mechanic; confirm the Details screen no longer contains recommendation content.

