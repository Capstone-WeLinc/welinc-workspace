# VMMS local verification

Every VMMS-owned acceptance check should run against local code and data. Do not
use staging or production for verification. Keep partner approval and hosted
deployment evidence in the spec's rollout/status notes; they are not local
acceptance tests.

## Test boundaries

- **Backend behavior and permissions:** run the feature's Jest suites in
  `welinc-backend-vmms`. Use Prisma/provider mocks for business rules and
  in-process HTTP stubs for VRMS, BMS, auth, OCR, and blob-storage boundaries.
- **Database changes:** use a disposable PostgreSQL database whose name starts
  with `welinc_vmms_verify_`. Never use the normal development, staging, or
  production database for destructive seed checks. The backend's
  `scripts/verify-local-db.ps1` validates the localhost host and database-name
  prefix before applying migrations or running the full-reset seed. Set an
  explicit `DATABASE_URL`; the script points `dotenv/config` at an empty
  temporary file and does not load the repository `.env`.
- **Web behavior:** use VMMS web Vitest/Testing Library tests with mocked API
  responses and role fixtures. These cover route content, errors, empty states,
  interactions, narrow/wide layouts, and navigation without a protected hosted
  session. Start a local Vite page only when a check needs browser history or
  native browser layout behavior.
- **Mobile behavior:** use the shared app's Jest/Testing Library tests with
  cached snapshots, role fixtures, and mocked network responses. Use an Android
  emulator only for OS-specific rendering, permissions, or native APIs; normal
  queue, offline, validation, and navigation checks remain local tests.
- **Analytics:** use a temporary local DuckDB file and in-process core API
  stubs. Database-backed PostgreSQL/pgvector checks use a disposable local
  database. Stub external AI providers and assert request, failure, and
  fallback behavior deterministically.
- **Integrations:** mint test service tokens locally and run both services in
  the local suite when both implementations are in VMMS scope. Stub
  VRMS/BMS/auth boundaries when they are outside VMMS ownership. Assert exact
  payloads, authorization, retries, idempotency, and failure handling. Never
  contact partner services to complete a VMMS local check.
- **Uploads and OCR:** use local Azurite or a test blob adapter and a
  deterministic OCR stub. Keep sample-file parsing, validation, review/save,
  authorization, and cleanup checks local. A hosted provider pilot is rollout
  evidence, not a prerequisite for local acceptance.

## Standard commands

Run commands from the indicated repository. `npm test` / the package's test
script is the source for the complete local suite; a spec should name focused
files when it needs faster feedback.

```powershell
# Backend unit and in-process API tests
cd welinc-backend-vmms
npm test -- --runInBand

# Database migration or full-reset seed, only against the disposable DB
$env:DATABASE_URL = 'postgresql://welinc_vmms_user:welinc_vmms_pass@127.0.0.1:5438/welinc_vmms_verify_<suffix>?schema=public'
.\scripts\verify-local-db.ps1 -Action migrate
.\scripts\verify-local-db.ps1 -Action seed

# Web component/API-model tests and production type/build check
cd ..\welinc-web-vmms
npx vitest run
npm run build

# Mobile component/integration tests and type check
cd ..\welinc-mobile-vrms_vmms
npm test -- --runInBand
npx tsc --noEmit

# Analytics authorization/environment tests and build
cd ..\welinc-backend-vmms-analytics-ai
npm run test:auth
npm run test:env
npm run build
```

Replace `<suffix>` with a unique local-only database suffix. The seed command
truncates every public table in the named verification database before
rebuilding fixtures. Keep it away from any database containing user-entered
records.

## Checklist rules

- Each unchecked item must name a local test, a focused test command, or a
  reproducible local interaction with its fixture/role.
- Mark a step complete only after its local command or interaction passes;
  builds alone do not establish behavior.
- Replace browser-only acceptance with component/browser automation when it
  does not depend on native operating-system behavior.
- Keep out-of-scope partner reviews, shared-service grants, hosted deployment,
  and real-provider pilots in rollout notes. Record a local contract-stub test
  for the VMMS-owned behavior instead.

## Local suite run: 2026-12-09

This is repository-suite evidence, not a claim that every individual
acceptance item in all specs has been executed.

- `welinc-backend-vmms`: 77 Jest suites / 792 tests passed; build passed;
  three seed-specific Node tests passed.
- `welinc-web-vmms`: 10 Vitest files / 72 tests passed; production build and
  full `npm run lint` passed.
- `welinc-mobile-vrms_vmms`: 65 Jest suites / 446 tests passed; TypeScript
  check and full `npm run lint` passed. Full lint initially found one array-type
  warning, which was fixed and rechecked cleanly.
- `welinc-backend-vmms-analytics-ai`: 8 authorization tests, 7 environment
  tests, and production build passed.
- Fresh local VMMS database: all 84 migrations applied. Two repeated full
  reseeds had matching hashes for vehicles, work orders, garages, providers,
  and fuel records. Counts were 36 vehicles, 3 garages, 6 providers, and 246
  work orders; there were no duplicate active-order trucks, vehicle-status
  mismatches, import drafts, or user-visible “demo”/“synthetic” labels.
- A test-only manual vehicle and import draft were inserted into the disposable
  database, then confirmed absent after reseeding.
