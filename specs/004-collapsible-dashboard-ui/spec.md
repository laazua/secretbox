# Feature Specification: Collapsible Dashboard UI

**Feature Branch**: `004-collapsible-dashboard-ui`  
**Created**: 2026-12-24  
**Status**: Draft  
**Input**: User description: "当前登录后的整个UI，不美观；全部都是平铺整个界面，重新设计UI，将可用进行折叠的相关功能块，进行折叠"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Focused Main Workspace (Priority: P1)

As an unlocked user, I see a clean dashboard where secondary panels can be collapsed so I can focus on finding and using records.

**Why this priority**: The reported problem is visual clutter and flat layout after login; collapsibility and layout hierarchy directly solve it.

**Independent Test**: Can be fully tested by unlocking the vault, collapsing/expanding available panels, and confirming the record list remains usable.

**Acceptance Scenarios**:

1. **Given** the vault is unlocked, **When** the user views the dashboard, **Then** the interface is organized into clear functional blocks with visible controls to collapse/expand collapsible blocks.
2. **Given** a collapsible block is expanded, **When** the user collapses it, **Then** the block content is hidden and the remaining space is used by visible content.
3. **Given** a collapsible block is collapsed, **When** the user expands it, **Then** the block content is restored without data loss.

---

### User Story 2 - Manage Records Without Clutter (Priority: P2)

As a user, I can keep record creation/editing and space management available but out of the way until needed.

**Why this priority**: These blocks are necessary but create the "everything flat" feeling.

**Independent Test**: Can be tested by collapsing space management and the record form, then expanding them to create/edit/move a record.

**Acceptance Scenarios**:

1. **Given** the record form block is collapsible, **When** the user collapses it, **Then** existing record browsing/copy/lock/search remain available.
2. **Given** the user starts editing a record, **When** the edit form is needed, **Then** the form block is visible (auto-expanded or clearly accessible) with the selected record data.
3. **Given** the spaces block is collapsed, **When** the user expands it, **Then** space selection/create/rename/delete controls work as before.

---

### User Story 3 - Preserved Security and Behavior (Priority: P3)

As a user, I get a cleaner UI without losing existing vault behaviors.

**Why this priority**: UI redesign must not regress security or core workflows.

**Independent Test**: Can be tested by running existing MVP/space flows after redesign (lock/unlock, search, copy, CRUD, space switching).

**Acceptance Scenarios**:

1. **Given** the redesigned dashboard, **When** the user performs lock/unlock/search/copy/create/edit/delete/move record, **Then** behavior matches existing functionality.
2. **Given** the vault locks or the window is hidden, **When** the UI returns to locked state, **Then** sensitive record/space content is cleared as before.

---

### Edge Cases

- What happens when the form is collapsed while editing? The user can re-open it and the in-progress edit remains available until saved/cancelled/locked.
- What happens on small window widths? Collapsed/expanded blocks remain usable without overlapping or hiding primary actions.
- What happens when there are no records or no custom spaces? Empty states remain clear within the redesigned layout.
- What happens after lock/unlock? Collapse state may reset to defaults; sensitive data must not persist.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST present the unlocked dashboard as distinct functional blocks (at minimum: space management, record editor, record list/search area).
- **FR-002**: System MUST allow users to collapse and expand collapsible functional blocks.
- **FR-003**: System MUST keep collapse/expand controls clearly visible and labeled (or icon+accessible name).
- **FR-004**: System MUST keep record search and record list usable when other collapsible blocks are collapsed.
- **FR-005**: System MUST keep existing space and record actions available after redesign (create/rename/delete space, select space, create/edit/delete/move record, copy password, reveal/hide).
- **FR-006**: System MUST ensure editing a record is not blocked by a collapsed form (form becomes visible when edit is initiated).
- **FR-007**: System MUST preserve existing security behaviors (auto-lock, manual lock, lock on hide/visibility where supported, clipboard clear behavior, masked passwords by default, no sensitive web-storage persistence).
- **FR-008**: System MUST maintain readable layout on typical desktop window sizes and narrow widths.
- **FR-009**: System MUST avoid adding new network/telemetry/remote dependency behavior.

### Key Entities

- **Dashboard Block**: A named UI section (spaces, record editor, records) with expanded/collapsed state.
- **Collapse State**: Per-block UI state for the current unlocked session (non-sensitive).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can collapse or expand a block in 1 click/tap.
- **SC-002**: With secondary blocks collapsed, users can still search and copy a record without re-expanding unrelated blocks.
- **SC-003**: 100% of existing 001/003 quickstart core flows (create/unlock/lock, space CRUD constraints, record CRUD/move/search scope, copy) remain passable.
- **SC-004**: No sensitive record/master-password data appears in web storage after redesign (existing security test remains pass).

## Assumptions

- Collapsible blocks are at least: "空间" panel and "新增/编辑记录" panel; record list remains the primary always-visible area.
- Collapse state defaults to expanded on unlock (safe/simple) unless a block must auto-expand for an active edit.
- Collapse state is not required to persist across lock/restart.
- Visual direction remains consistent with existing Apple-style light UI.
