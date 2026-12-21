# Why

- VMMMS starts every truck at version 0. Requiring 1 or more rejected the whole list, so the catch-up never succeeded.
- The guide says the fresh read wins. Applying it only for a higher version left BMS wrong whenever its stored version was ahead.
- Keeping the stored version means a late, older status message could apply briefly; the next catch-up (within 30 seconds) corrects it.
- The version 0 change was made once before (commit aad19df) and reverted (88345e1) so it could go through a pull request.
