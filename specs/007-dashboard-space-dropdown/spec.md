# Feature Specification: Dashboard Space Dropdown & UI Polish

**Feature Branch**: `007-dashboard-space-dropdown`  
**Created**: 2026-12-24  
**Status**: Draft  
**Input**: User description: "登录后的界面继续优化；空间选择时，不要再抽屉中选择，下拉选择"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Quick Space Switching via Dropdown (Priority: P1)

As an unlocked user, I can switch the active space directly from a dropdown on the main dashboard instead of opening a drawer to pick a space.

**Why this priority**: The user explicitly asked to stop selecting spaces inside the drawer and use dropdown selection instead; switching spaces is a frequent action.

**Independent Test**: Can be tested by unlocking the vault and switching between multiple spaces using the main-page space dropdown, confirming the record list and search scope update to the chosen space.

**Acceptance Scenarios**:

1. **Given** the vault is unlocked and multiple spaces exist, **When** the user opens the space dropdown on the main dashboard, **Then** all available spaces are listed with the current space indicated.
2. **Given** the space dropdown is open, **When** the user selects another space, **Then** the active space changes, the dropdown closes, the space label updates, the search query resets, and the record list shows records for the selected space.
3. **Given** the space dropdown is open, **When** the user presses Escape or clicks outside, **Then** the dropdown closes without changing the active space.
4. **Given** the vault is unlocked, **When** the user looks for space selection, **Then** space selection is no longer performed inside the spaces drawer.

---

### User Story 2 - Cohesive, Refined Dashboard Experience (Priority: P2)

As an unlocked user, the dashboard feels visually polished and consistent with the upgraded login screens: clear hierarchy, calm surfaces, refined search/actions, and readable record cards that do not overwhelm the content.

**Why this priority**: The user asked to continue optimizing the post-login interface after the login redesign; the dashboard should match the improved visual quality while staying record-focused.

**Independent Test**: Can be tested by unlocking the vault and visually confirming the polished header, search area, action buttons, record list, and empty state while all existing actions still work.

**Acceptance Scenarios**:

1. **Given** the vault is unlocked, **When** the dashboard is shown, **Then** the page uses a refined, consistent visual treatment (background/surfaces/spacing/typography) that preserves focus on search and records.
2. **Given** records exist, **When** they are listed, **Then** each record card presents title, username/URL, password controls (masked by default), notes, tags, and edit/delete actions in a clear hierarchy.
3. **Given** no records exist in the current space, **When** the list is empty, **Then** a clear, helpful empty state is shown with an obvious way to add the first record.
4. **Given** narrow or short windows, **When** the dashboard is resized, **Then** header controls, dropdown, search, and record list remain usable without clipping or unreadable overlap.

---

### User Story 3 - Space Management and Security Preserved (Priority: P3)

As a user, I can still create, rename, and delete spaces through the spaces drawer, and all existing security behaviors continue to work unchanged.

**Why this priority**: Space switching moves out of the drawer, but space management and security guarantees must remain available.

**Independent Test**: Can be tested by opening the spaces management drawer to create/rename/delete a space, then verifying record CRUD, masking/reveal/copy, lock/auto-lock, and web-storage safety still behave as before.

**Acceptance Scenarios**:

1. **Given** the spaces management drawer is open, **When** the user creates, renames, or deletes a space, **Then** the same rules and outcomes apply as before (non-empty and last/default deletion restrictions, updated dropdown list).
2. **Given** space switching happens through the dropdown, **When** the user creates/edits/moves a record, **Then** record operations and space ownership rules behave as before.
3. **Given** the vault locks manually, by inactivity, or by window hiding, **When** the UI shows the lock screen, **Then** sensitive UI state and the space dropdown are cleared/closed, and no secrets are persisted.
4. **Given** the user copies a password, **When** the copy timeout elapses, **Then** existing clipboard clearing behavior is unchanged.

---

### Edge Cases

- What happens when only one space exists? The dropdown still opens and shows that space as selected; no switch is required.
- What happens when a space is created, renamed, or deleted in the management drawer? The dropdown immediately reflects the updated space list, and if the active space was deleted the next valid space becomes active.
- What happens when the dropdown is opened while a drawer is open or vice versa? Only the relevant overlay/panel is active and closing actions work predictably; no sensitive state leaks.
- What happens when the dropdown is used on a narrow window? It opens within the viewport and space names truncate gracefully without breaking layout.
- What happens when the dropdown is open and the vault locks? The dropdown closes and resets with other sensitive UI state.
- What happens when there are no spaces? Space selection displays an empty/unavailable state and record actions prompt to create/select a space consistent with existing behavior.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The unlocked dashboard MUST provide a space dropdown on the main page for selecting the active space.
- **FR-002**: The dropdown MUST list all spaces with the currently active space clearly indicated, and show each space's record count where available.
- **FR-003**: Selecting a space from the dropdown MUST switch the active space, update the record list and search scope to that space, reset the search query, and close the dropdown.
- **FR-004**: The dropdown MUST support keyboard operation (open, navigate options, select, close with Escape) and dismiss when clicking outside.
- **FR-005**: The spaces drawer MUST no longer contain space selection controls; it remains the place for space management (create, rename, delete) only.
- **FR-006**: The spaces management drawer MUST remain reachable from the dashboard and continue to enforce all existing space rules (unique names, non-empty space deletion blocked, last/default space deletion blocked).
- **FR-007**: The dashboard MUST receive a cohesive visual polish consistent with the upgraded login experience (layered/clean background, refined header and search surfaces, improved action hierarchy, clearer record cards, polished empty state) while keeping search and records as the primary focus.
- **FR-008**: Record cards MUST present title, username, optional URL, masked password with deliberate reveal, copy action, notes, tags, and edit/delete actions with clear hierarchy and accessible controls.
- **FR-009**: The dashboard and record drawers MUST preserve all existing behaviors: record create/edit/move/delete, search, reveal/hide, copy with timed clear, manual lock, auto-lock, and visibility/session lock handling.
- **FR-010**: The layout MUST remain usable on typical desktop sizes and on narrow or short windows, with scrollable content and no clipping of primary controls or dropdown.
- **FR-011**: All visual changes MUST use local resources only, with no remote assets, fonts, telemetry, or network requests, and no new permissions or dependencies that weaken the app's offline/security posture.
- **FR-012**: Sensitive data MUST remain transient and protected: masked by default, cleared on lock, never persisted to web storage or URLs, and never echoed in errors or logs.

### Key Entities

- **Active Space Selector**: The main-page dropdown control showing the current space and available spaces.
- **Space**: A named vault partition with a default flag and record count; displayable in the dropdown and managed in the spaces drawer.
- **Spaces Management Drawer**: The existing drawer reduced to create/rename/delete management actions.
- **Dashboard Layout**: The unlocked post-login view containing header, space dropdown, search, record list, empty state, and action triggers.
- **Record Card**: The per-record display with masked/revealed password, copy, metadata, and edit/delete actions.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Switching the active space takes at most 2 interactions from the unlocked dashboard (open dropdown, choose space) with no drawer required.
- **SC-002**: 100% of existing space and record workflows (create/edit/delete/move/search/copy/reveal) remain functionally intact after the redesign.
- **SC-003**: Existing security regression checks pass, including no secrets persisted in browser storage and sensitive UI cleared on lock.
- **SC-004**: The space dropdown opens within the viewport and remains operable at desktop and narrow (down to 360 logical pixels wide) window sizes.
- **SC-005**: Visual review confirms the dashboard matches the upgraded login visual language and no longer appears flat/unpolished.
- **SC-006**: Zero network requests or remote asset loads occur on the dashboard.

## Assumptions

- Space selection moves to a main-page dropdown; the spaces drawer remains for space management (create, rename, delete), reachable from a clearly labeled management action.
- Record create/edit continues to use the existing record drawer; its "所属空间" field remains a normal form field for choosing or moving the record's target space.
- The default space remains the fallback when no explicit selection exists; deleting the active space selects the next valid space as before.
- Dashboard visual polish keeps the existing light, Apple-like direction established by the login redesign and does not add a full dark theme.
- No authentication, crypto, database, IPC, or space ownership logic changes are in scope; this feature is frontend UI/UX only.
