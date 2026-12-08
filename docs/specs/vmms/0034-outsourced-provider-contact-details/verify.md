# Verification

Local-only procedure: [VMMS local verification](../LOCAL-VERIFICATION.md).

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
# Verify: Outsourced provider contact details

Steps derived from the acceptance criteria in [index.md](index.md). Use local
Operations/Admin role fixtures and a disposable database as described in
[VMMS local verification](../LOCAL-VERIFICATION.md).

- [ ] Create providers with blank, padded, and populated contact values; verify
      trimming, null normalization, persistence, and response fields.
- [ ] Edit each contact field, clear each field, reload the list, and verify
      saved values remain visible without changing provider name or usage.
- [ ] Migrate an empty disposable database and a populated fixture database;
      verify existing rows receive nullable fields without losing their data.
- [ ] Call the local Route 8 provider endpoint; verify active-only, name-sorted
      `{ id, name, contactPerson, phone, address }` results and `no-store`.
- [ ] Verify Admin can read but cannot mutate; verify existing duplicate,
      active/inactive, referenced-provider, and archive/rename rules remain.
- [ ] Run focused provider controller/service tests, web provider component
      tests, and backend/web builds.
