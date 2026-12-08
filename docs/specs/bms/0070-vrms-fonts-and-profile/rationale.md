# Rationale

- **Why change the Tailwind scale instead of each class?** One place covers every page; editing about a thousand class names would risk missing some.
- **Why copy the VRMS logic files?** The two apps share no package. The validation and error wording are copied as they are, so the behaviour matches; a later VRMS change has to be copied too.
- **Differences from VRMS:** the email code is one 6 digit field (VRMS draws six boxes); the controls are small BMS copies of the VRMS card, button and field looks, because BMS is on Tailwind 3.
- **Not covered:** VRMS's colors, page header layout of other pages (BMS keeps its icon and uppercase titles) and the mobile app.
