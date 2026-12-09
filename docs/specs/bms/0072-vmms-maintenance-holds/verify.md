# Verify

## API and automated
- [x] Backend `lint:ci`, `typecheck`, `build`, `test`
- [x] Unit tests for B3, B4, B5 and the assignment refusal (`maintenance.spec.ts`)
- [x] Unit tests for flagging on confirm and for B6
- [x] Local run of the service code on real databases (2026-12-09): B2, B3, assignment refused during the hold, B4 flags the booking and Job Order and notifies both roles, B6 removes the flag. The HTTP routes were not called
- [ ] B1 to B6 called with a real `vmms` token (the scopes aren't granted yet)

## Database
- [x] Migration and lock query run on a throwaway local database
- [x] Hold and assignment raced against the local database (2026-12-09): the hold waited for a slow trip write; 20 simultaneous tries, none written despite a hold
- [x] Release, expiry and move on the local database (2026-12-09)

## Web
- [x] `lint`, `typecheck`, `vitest`, `vite build`
- [x] Local browser (2026-12-09): calendar label, Customer Support clash message and bell, Job Order hidden
- [ ] Assignment refusal seen on the Operations assign screen
