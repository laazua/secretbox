# Feature Specification: Drawer Dashboard UI

**Feature Branch**: `005-drawer-dashboard-ui`  
**Created**: 2026-12-24  
**Status**: Draft  
**Input**: User description: "当前登录后的UI还是在整个页面内平铺进行折叠；不符合审美；空间和新增记录以抽屉的方式进行"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Clean Main Record View (Priority: P1)

As an unlocked user, I see a clean main page focused on records, with space management and record editing moved out of the flat page layout.

**Why this priority**: The reported issue is that in-page flat/collapsible layout is still cluttered and not aesthetic.

**Independent Test**: Can be fully tested by unlocking the vault and confirming the main page primarily shows search and records, while spaces/editor are accessed via drawer triggers.

**Acceptance Scenarios**:

1. **Given** the vault is unlocked, **When** the user views the dashboard, **Then** the main content is focused on record browsing/search and does not show spaces/editor as flat in-page blocks.
2. **Given** the user needs space management, **When** they open the spaces drawer, **Then** space controls appear in a drawer panel.
3. **Given** the user needs to add a record, **When** they open the record drawer, **Then** the record form appears in a drawer panel.

---

### User Story 2 - Drawer Workflows (Priority: P2)

As a user, I can complete space and record tasks inside drawers without losing existing capabilities.

**Why this priority**: Drawer UI must remain fully usable.

**Independent Test**: Can be tested by opening drawers to create/rename/delete/select space and create/edit/move/delete records.

**Acceptance Scenarios**:

1. **Given** the spaces drawer is open, **When** the user selects/creates/renames/deletes a space, **Then** the same rules and outcomes apply as before.
2. **Given** the record drawer is open, **When** the user saves a new record, **Then** the record is saved to the selected space and appears in the list.
3. **Given** the user clicks edit on a record, **When** the edit flow starts, **Then** the record drawer opens with that record's data.

---

### User Story 3 - Safe Dismiss and Preserved Security (Priority: P3)

As a user, I can close drawers easily and the app keeps existing security behavior.

**Why this priority**: Overlay UI must not trap users or regress security.

**Independent Test**: Can be tested by opening/closing drawers, locking vault, and verifying existing security flows.

**Acceptance Scenarios**:

1. **Given** a drawer is open, **When** the user closes it (close action), **Then** the drawer dismisses and the main record view remains usable.
2. **Given** the vault locks or the window is hidden, **When** the UI becomes locked, **Then** sensitive data is cleared and drawers are not shown in unlocked state.
3. **Given** copy/lock/auto-lock behaviors, **When** used after redesign, **Then** they behave as before.

---

### Edge Cases

- What happens when edit is triggered while no drawer is open? The record drawer opens.
- What happens on narrow windows? Drawers fit the viewport and remain usable.
- What happens when a drawer is closed during an unsaved new entry? Unsaved input may be discarded only with clear user intent (cancel/close) consistent with simple form behavior; no silent save.
- What happens when there are no records? Main view still shows clear empty state and add-record trigger.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST present the unlocked main page as a record-focused view (search + record list) without flat in-page spaces/editor blocks.
- **FR-002**: System MUST provide a Spaces drawer for space management (list/select/create/rename/delete).
- **FR-003**: System MUST provide a Record drawer for creating and editing records.
- **FR-004**: System MUST provide clear triggers to open Spaces and New Record drawers.
- **FR-005**: System MUST open the Record drawer when editing an existing record.
- **FR-006**: System MUST allow users to close drawers via an explicit close action.
- **FR-007**: System MUST preserve all existing space/record behaviors and constraints (space scoping, move record, non-empty space delete blocked, search scoped to selected space).
- **FR-008**: System MUST preserve existing security behaviors (masking, copy clear, manual/auto lock, hide/visibility lock handling, no sensitive web-storage persistence).
- **FR-009**: System MUST keep layout usable on typical desktop and narrow window sizes.
- **FR-010**: System MUST not add network/telemetry/remote dependencies.

### Key Entities

- **Spaces Drawer**: Overlay panel containing space management controls.
- **Record Drawer**: Overlay panel containing create/edit record form.
- **Drawer State**: Transient UI state (open/closed, current mode).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: User can open Spaces or Record drawer in 1 click.
- **SC-002**: Main page shows record search/list without in-page spaces/editor form blocks.
- **SC-003**: 100% of existing 001/003 quickstart core flows remain passable after redesign.
- **SC-004**: Existing frontend security/storage regression test remains pass.

## Assumptions

- Spaces drawer opens from a header/sidebar trigger; Record drawer opens from "新增记录" and "编辑".
- Drawers are transient UI state and do not persist across lock/restart.
- Visual direction remains consistent with existing Apple-style light UI.
- Only spaces and record editor become drawers; record list remains the main page.
