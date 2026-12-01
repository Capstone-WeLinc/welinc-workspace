# Verification

Verification steps derived from [index.md](index.md).

1. Create a provider with contact person, phone, and address; confirm the response and subsequent list include all values.
2. Edit each field, then clear each field; confirm cleared values persist as null.
3. Confirm pre-existing provider records remain readable with null contact values.
4. Call `GET /vmms/fleet/outsourced-providers` with the existing service authorization; confirm active providers include all five fields, are ordered by name, and have `Cache-Control: no-store`.
5. Confirm inactive providers are not returned and provider role/lifecycle restrictions are unchanged.
6. In the web settings screen, create, edit, view, and clear these fields.

## Evidence

- `welinc-backend-vmms`: `npm run build` passed, including Prisma Client generation.
- `welinc-web-vmms`: `npm run build` passed (`tsc -b` and Vite production build).
- Database migration and the manual API/UI checks above were not run.
