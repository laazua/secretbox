# Research: Dashboard Space Dropdown & UI Polish

## Decision: Native styled `<select>` for active-space switching
- **Rationale**: The requirement is a dropdown on the main dashboard replacing space selection in the drawer. A native `<select>` provides keyboard navigation, click-outside dismissal, screen-reader semantics, and option display with zero custom open/close state or document listeners. Styling it with `appearance-none`, a custom chevron, and a wrapper keeps it visually consistent. Options can include record counts (`默认空间（1 条）`).
- **Alternatives considered**:
  - Custom listbox/popover with `role="listbox"`: more code/state (open state, outside-click listeners, focus management) for no requested capability beyond what native select provides. Rejected for simplicity.
  - Keep drawer selection plus dropdown: contradicts "不要再抽屉中选择"; duplicate paths. Rejected.

## Decision: Spaces drawer becomes management-only with per-space actions
- **Rationale**: Space selection moves to the dropdown, so the drawer's selectable list is removed. Create remains at the top; each managed space row shows name, record count, and inline rename/delete actions. Rename/delete handlers take the target space id instead of relying on a drawer-selected id, avoiding hidden state and clarifying intent.
- **Alternatives considered**:
  - Keep a "current space" selection in drawer for rename/delete: still selection in drawer; rejected.
  - Separate rename/delete prompts via additional selects: extra controls unnecessary; per-row actions are direct.

## Decision: Dashboard visual polish consistent with 006 login aesthetic
- **Rationale**: The app now has a refined local-only login look (soft radial glows, glass surfaces, rounded cards, clear hierarchy). Apply a matching `.dash-bg` layered background and refined header/search/card surfaces to the unlocked view while keeping search + records primary: compact header with brand and lock action, prominent space dropdown, icon-enhanced search, refined record cards with clear password control row, and an empty state with a direct "新增记录" action. All local CSS/Tailwind; no new dependencies.
- **Alternatives considered**:
  - Sidebar layout rewrite: bigger structural change than requested; user asked to continue optimizing existing post-login UI. Rejected.
  - Dark theme: out of scope per spec assumptions.

## Decision: Preserve existing IPC and space/record logic
- **Rationale**: `handleSelectSpace` remains the switch path (resets query, reloads records, updates form space when not editing); create/rename/delete still call existing API functions. Only presentation and drawer management interaction change. Lock/visibility paths continue to call `clearSensitiveUi`, which resets spaces/selection/drawers and thus resets the dropdown.
- **Alternatives considered**:
  - Changing backend commands or space defaults: forbidden/out of scope.

## Decision: Testing strategy
- **Rationale**: Add focused tests for: dropdown renders all spaces with counts and switches active space (updates label/options, resets search, reloads records); drawer no longer contains selection buttons and exposes create/rename/delete actions; rename/delete update list; lock clears dropdown state; existing record/copy/reveal tests pass. Manual quickstart for visual review.
- **Alternatives considered**:
  - Snapshot tests: brittle for Tailwind classes. Rejected.
