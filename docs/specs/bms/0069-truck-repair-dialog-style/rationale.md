# Rationale

- **Why not a shared dialog component?** The repair panel is also used inline on the vehicle details page, so the dialog layout only applies when the panel is given `onClose`.
- **Why show the error after Send or leaving the field?** Same as the Crew edit dialog: no error on a field nobody has touched yet.
- **Why 5 characters?** It is the rule the form already had (`minLength` 5) and the backend's.
