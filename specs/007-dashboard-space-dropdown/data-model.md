# Data Model: Dashboard Space Dropdown & UI Polish

No new persisted data. Uses existing space/record data and transient UI state in `src/app/App.tsx`.

## Space (existing, from backend)
| Field | Type | Rules |
|---|---|---|
| `id` | `string` | Unique space identifier; value of dropdown selection. |
| `name` | `string` | Display name shown in dropdown options and management drawer. |
| `isDefault` | `boolean` | Default space fallback when no explicit selection exists. |
| `recordCount` | `number` | Shown in dropdown option and management row. |
| `createdAt` / `updatedAt` | `number` | Non-sensitive metadata. |

## Transient Dashboard State (existing unless noted)
| Field | Type | Rules / Lifecycle |
|---|---|---|
| `spaces` | `Space[]` | Loaded after unlock and after create/rename/delete; cleared on lock. |
| `selectedSpaceId` | `string` | Active space; selected value of the dropdown; fallback to default/first space; cleared on lock. |
| `records` | `PasswordRecord[]` | Records for the active space; reloaded on space switch; cleared on lock. |
| `query` | `string` | Search text; cleared when switching space and on lock. |
| `spacesDrawerOpen` | `boolean` | Management drawer open state; closed on lock. |
| `recordDrawerOpen` | `boolean` | Record create/edit drawer open state; unchanged. |
| `busy` | `boolean` | Existing action busy guard. |

## Dropdown Interaction States
- **Closed**: shows active space name (or "未选择空间" when none) with chevron.
- **Open**: native select displays all spaces as options labeled with name and record count.
- **Changed**: selecting a different option calls existing `handleSelectSpace(id)`: clears `query`, updates `selectedSpaceId`, updates new-record form space when not editing, reloads records for that space.
- **Locked**: `clearSensitiveUi` clears `spaces`/`selectedSpaceId`/`records` and closes drawers; dropdown renders only on unlocked dashboard.

## Space Management Drawer
- Create: `newSpaceName` input + "新建" action (existing validation/trim).
- Per-space actions: row for each space with `重命名` (targets that space id) and `删除` (targets that space id, existing confirmation + backend rules).
- No selection controls in this drawer; selecting happens only via main-page dropdown.
