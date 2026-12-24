# Data Model: Collapsible Dashboard UI

No persisted data changes.

## UI State (transient)

| Field | Type | Default | Notes |
|---|---|---|---|
| spacesOpen | boolean | true | Collapses Spaces block content |
| editorOpen | boolean | true | Collapses record create/edit form |
| editingId | string \| null | null | Existing; when set from Edit action, editorOpen becomes true |

State resets on lock/reload (existing behavior).
