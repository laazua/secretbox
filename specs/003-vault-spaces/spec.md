# Feature Specification: Vault Spaces

**Feature Branch**: `003-vault-spaces`  
**Created**: 2026-12-24  
**Status**: Draft  
**Input**: User description: "当前登录后所有的列表都是全局存储的；修改为多个空间进行不同项目（或者不同类型），进行数据存储"

## Clarifications

### Session 2026-12-24

- Q: When a space still contains records, what should happen if the user tries to delete that space? → A: Block deletion until the space is empty.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Organize Records by Space (Priority: P1)

As a user, I can create separate spaces (for example by project or type) and store password records inside a specific space so my records are organized and easier to find.

**Why this priority**: This is the core value requested - separating global records into multiple spaces.

**Independent Test**: Can be fully tested by creating two spaces, adding records to each, switching spaces, and confirming each space shows only its own records.

**Acceptance Scenarios**:

1. **Given** an unlocked vault with no custom spaces, **When** the user views the vault, **Then** a default space exists and existing records are available in it.
2. **Given** an unlocked vault, **When** the user creates a new space with a name, **Then** the space appears in the space list and can be selected.
3. **Given** two spaces exist, **When** the user creates a record while Space A is selected, **Then** the record appears in Space A and does not appear in Space B.
4. **Given** records exist in different spaces, **When** the user switches spaces, **Then** the record list updates to show only records in the selected space.

---

### User Story 2 - Manage Spaces (Priority: P2)

As a user, I can rename a space and move a record to another space so my organization stays accurate as projects change.

**Why this priority**: Space management keeps the feature usable over time.

**Independent Test**: Can be fully tested by renaming a space, moving a record to another space, and confirming the record appears in the destination space.

**Acceptance Scenarios**:

1. **Given** a space exists, **When** the user renames it, **Then** the new name is shown everywhere and records remain in that space.
2. **Given** a record exists in Space A and Space B exists, **When** the user changes the record's space to Space B, **Then** the record is no longer listed in Space A and is listed in Space B.

---

### User Story 3 - Safe Space Removal (Priority: P3)

As a user, I can remove a space I no longer need without accidentally losing records.

**Why this priority**: Deletion is destructive and must be safe.

**Independent Test**: Can be fully tested by attempting to delete an empty space and a non-empty space and confirming the chosen safety rule is enforced.

**Acceptance Scenarios**:

1. **Given** a space has no records, **When** the user deletes it, **Then** the space is removed after confirmation.
2. **Given** a space contains records, **When** the user attempts deletion, **Then** deletion is blocked and the user is told to move or delete records first.

---

### Edge Cases

- What happens when a user tries to create a space with an empty or duplicate name? The system blocks it with a clear message.
- What happens when the selected space is deleted? The system selects a remaining space (default space if present).
- What happens when a user tries to delete a non-empty space? Deletion is blocked with a clear message; records remain unchanged.
- What happens when existing pre-feature records are opened after upgrade? They appear in the default space.
- What happens when search is used? Search results are limited to the currently selected space.
- What happens when the vault is locked? Space names and record content are not exposed beyond already-visible locked UI.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow users to create named spaces for organizing records.
- **FR-002**: System MUST provide a default space for new and existing vaults so all records belong to a space.
- **FR-003**: System MUST allow users to select a space and view only records belonging to that space.
- **FR-004**: System MUST assign every new record to exactly one space (the selected space by default).
- **FR-005**: System MUST allow users to move an existing record to a different space.
- **FR-006**: System MUST allow users to rename a space.
- **FR-007**: System MUST prevent empty or duplicate space names.
- **FR-008**: System MUST preserve all existing records during upgrade/migration to spaces.
- **FR-009**: System MUST keep search scoped to the currently selected space.
- **FR-010**: System MUST block deletion of a non-empty space and show a clear message instructing the user to move or delete records first.
- **FR-011**: System MUST keep existing security behavior unchanged (local-only, encrypted storage, lock behavior, masked passwords).

### Key Entities

- **Space**: A named user-defined container for organizing records. Attributes: name, created time, updated time, default flag.
- **Password Record**: Existing record entity, now associated with exactly one Space.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can create a new space and add a record to it in under 1 minute.
- **SC-002**: 100% of existing pre-upgrade records remain accessible after migration to the default space.
- **SC-003**: Switching spaces shows only records for the selected space in 100% of tested cases.
- **SC-004**: No record is lost during rename/move/delete-space flows in acceptance testing.
- **SC-005**: Existing MVP quickstart security/lock/copy behaviors continue to pass.

## Assumptions

- Each record belongs to exactly one space.
- Existing records are migrated automatically to a default space named "默认空间" (or equivalent default) on first run after upgrade.
- A non-empty space cannot be deleted; only empty spaces can be deleted.
- Space names are unique within a vault (case-insensitive comparison).
- Search remains scoped to the selected space; cross-space global search is out of scope for this feature.
- Only password records are in scope (current MVP record type).
