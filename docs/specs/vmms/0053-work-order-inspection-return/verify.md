# Verification plan

Steps derived from the acceptance criteria in [index.md](index.md).

## API and data

- [ ] Reject execution Not Checked and require every assigned item to be
  Checked or Changed -> AC-1.
- [ ] Accept exactly Pass, Failed, and Not Checked inspection results; verify
  approval only succeeds when all items pass -> AC-2, AC-3.
- [ ] Verify Failed and Not Checked require remarks and produce distinct
  persisted history entries and mechanic-return behavior -> AC-4, AC-5.
- [ ] Run repeated failed/unchecked return, mechanic resubmission, and chief
  reinspection cycles; verify history remains ordered and complete -> AC-6.
- [ ] Verify each return exposes only its failed or unchecked items, resets
  them to Pending, clears their notes and part details, and allows those items
  alone to be resubmitted for both the assigned Mechanic and Chief Mechanic -> AC-7.
- [ ] Verify Chief approval requires part name, quantity, and non-negative unit
  price for each returned item even when it is resubmitted as Checked, and that
  its line total contributes to the material subtotal -> AC-8.
- [ ] Verify work order assignment, vehicle, role restrictions, and existing
  lifecycle operations -> AC-9.

## Web and mobile

- [ ] Verify the Mechanic execution checklist has no Not Checked option.
- [ ] Verify Chief inspection has exactly Pass, Failed, and Not Checked.
- [ ] Verify returned findings/remarks are visible to the assigned Mechanic,
  only returned checklist items appear for both roles, the order appears in
  Returned, and resubmission restores the Chief review queue.
- [ ] Verify the Chief can enter parts details for a returned item after the
  mechanic marks it Checked, and cannot approve until those details are valid.
- [ ] Verify a pass completes using existing approval requirements.

## Checks

- [ ] Run focused backend workflow tests and build.
- [ ] Run web type/build checks.
- [ ] Run mobile TypeScript check.
- [ ] Record interactive API and UI acceptance separately from build evidence.

