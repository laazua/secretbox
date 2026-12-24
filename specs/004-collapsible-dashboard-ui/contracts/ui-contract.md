# UI Contract: Collapsible Dashboard

## Blocks
- **Header/Search (always visible)**: lock, search, load records.
- **Spaces (collapsible)**: select/create/rename/delete space.
- **Record Editor (collapsible)**: create/edit/move record form.
- **Records (always visible)**: list, reveal/hide, copy, edit, delete.

## Behaviors
- Collapse toggles hide/show only the block body.
- Edit action opens editor and populates form.
- Lock clears sensitive UI state and returns to locked screen.
- No new Tauri commands or storage.
