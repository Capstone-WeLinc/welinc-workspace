# Verify: maintenance hold for independent repair · spec 0065

- [ ] Open a direct VRMS repair while an assigned VMMS maintenance order is In Progress; confirm progress is preserved and the mechanic cannot edit or submit.
- [ ] Close one of two open repair tickets; confirm the hold remains blocked.
- [ ] Close the last open repair; confirm the order becomes Ready to Resume, but does not resume by itself.
- [ ] Resume as the assigned mechanic; confirm progress is unchanged and normal editing/submission works.
- [ ] Attempt resume as another mechanic and while a repair remains open; confirm the backend refuses both.
- [ ] Open a repair while a maintenance order is queued; confirm start remains blocked and repair closure does not auto-start it.
- [ ] Confirm already-submitted maintenance work remains in Chief Mechanic review and linked referral flows are unchanged.
- [ ] Confirm vehicle status remains Under Repair until all repair tickets close, then Under Maintenance if an active schedule remains.
