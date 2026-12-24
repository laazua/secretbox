# Tauri Command Contract: Vault Spaces

All commands require unlocked vault unless stated. Errors use existing `AppError` codes.

## Space commands

### `list_spaces`
- **Input**: none
- **Output**: `{ spaces: Space[] }`
- **Space**: `{ id, name, isDefault, createdAt, updatedAt, recordCount? }`

### `create_space`
- **Input**: `{ name: string }`
- **Output**: `{ space: Space }`
- **Errors**: `VALIDATION_ERROR` (empty/too long/duplicate)

### `rename_space`
- **Input**: `{ id: string, name: string }`
- **Output**: `{ space: Space }`
- **Errors**: `NOT_FOUND`, `VALIDATION_ERROR`

### `delete_space`
- **Input**: `{ id: string }`
- **Output**: `{ deleted: true }`
- **Errors**: `NOT_FOUND`, `VALIDATION_ERROR`/"SPACE_NOT_EMPTY" (blocked when records exist), `VALIDATION_ERROR`/"LAST_SPACE" (cannot delete last)

## Record command changes

### `list_password_records`
- **Input**: `{ spaceId: string, query?: string | null }`
- **Output**: `{ records: PasswordRecord[] }`

### `create_password_record`
- **Input**: `{ spaceId: string, ...recordFields }`
- **Output**: `{ record: PasswordRecord }`

### `update_password_record`
- **Input**: `{ id: string, spaceId: string, ...recordFields }`
- **Output**: `{ record: PasswordRecord }` (space move allowed)

### `get_password_record` / `delete_password_record` / `copy_password_to_clipboard`
- Unchanged signatures; behavior unchanged except records now belong to spaces.
