# v6.0.4 Online hotfix

- Validate legacy saved state before first render, including weather index.
- Register cloud save bridge before initial rendering.
- Normalize cloud-restored saves with the same validator.
- Guard weather rendering against invalid values.
- Add cache-busting version parameters to the full game script set.
- Guard cloud sync access to the save bridge.

No server files, Supabase credentials, schema, or database data are changed.
