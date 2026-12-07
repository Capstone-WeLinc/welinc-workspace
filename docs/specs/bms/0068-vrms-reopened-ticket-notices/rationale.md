# Rationale

- **Why not put the version in every key?** Every status change of an open ticket would notify again. Only a reopen is news; the first key stays as it was.
- **Why the finish key takes the version:** a finish only fires on the move from open to finished, so each version is a real new finish.
- **Why no migration:** only the text of the dedupe keys changes. Old keys stay in the table and never match the new ones, which is the point.
