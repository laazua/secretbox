# Data Model: Apple-Style UI Refresh

No persistent data model changes.

## UI Entities (conceptual)

### Visual Theme
- **Purpose**: Consistent visual tokens/roles for all screens.
- **Attributes**: background/surface/text/border/accent/danger/success colors, spacing scale, radius, shadow, typography scale.
- **Constraint**: Must preserve readability and security-notice visibility.

### Screen State
- **Values**: `loading` | `setup` | `locked` | `unlocked`.
- **Constraint**: Existing state transitions and security behavior unchanged.

### Record Display (existing)
- **Fields shown**: title, username, url, masked/visible password, notes, tags.
- **Constraint**: Password masked by default; reveal/copy remain explicit actions.
