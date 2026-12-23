# Feature Specification: Apple-Style UI Refresh

**Feature Branch**: `002-apple-style-ui`  
**Created**: 2026-12-23  
**Status**: Draft  
**Input**: User description: "按照苹果的UI风格对当前项目的UI进行优化改造"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Calm, Clear First Impression (Priority: P1)

As a user opening SecretBox for the first time or unlocking it later, I see a clean, calm, and trustworthy interface that feels refined and easy to understand, so I can focus on securing and accessing my passwords without confusion.

**Why this priority**: The setup and unlock screens are the first trust touchpoints. A clear, polished presentation improves confidence in a security product.

**Independent Test**: Can be fully tested by opening the app on a fresh install and on an existing vault, then confirming the setup/unlock screens are visually consistent, readable, and all existing actions still work.

**Acceptance Scenarios**:

1. **Given** no vault exists, **When** the user opens the app, **Then** the setup screen presents a clear title, explanation, password fields, and primary action with a calm, uncluttered layout.
2. **Given** a vault exists and is locked, **When** the user opens the app, **Then** the unlock screen presents only the information needed to unlock, with clear focus and readable feedback.
3. **Given** the user enters invalid setup/unlock input, **When** the app shows an error, **Then** the error is visible, understandable, and does not expose sensitive data.

---

### User Story 2 - Efficient Daily Vault Use (Priority: P1)

As a user managing saved passwords, I can scan, search, create, edit, copy, and delete records in a visually organized workspace that feels consistent and comfortable for daily use.

**Why this priority**: The main vault view is where users spend most time; clarity and consistency directly affect task speed and error prevention.

**Independent Test**: Can be fully tested by unlocking a vault with sample records and completing create/search/view/copy/edit/delete flows while confirming layout clarity and unchanged behavior.

**Acceptance Scenarios**:

1. **Given** an unlocked vault, **When** the user views the main screen, **Then** record list, search, and record editor areas are visually separated and easy to scan.
2. **Given** a record exists, **When** the user views it, **Then** the password remains hidden by default and reveal/copy actions are clearly available.
3. **Given** the user saves or deletes a record, **When** the action completes, **Then** success or error feedback is visible without disrupting the rest of the workspace.

---

### User Story 3 - Consistent Security Status (Priority: P2)

As a user, I can always tell whether the vault is locked or unlocked and understand key safety cues (auto-lock, local-only storage, master password cannot be recovered) through consistent visual presentation.

**Why this priority**: Security cues must remain obvious after visual redesign.

**Independent Test**: Can be fully tested by observing status/notice areas during lock, unlock, auto-lock, and copy actions.

**Acceptance Scenarios**:

1. **Given** the vault is unlocked, **When** the user views the header/status area, **Then** the lock control and local/auto-lock status are clearly visible.
2. **Given** the vault locks manually or automatically, **When** the UI updates, **Then** sensitive record content is no longer visible and the unlock screen is shown.

---

### Edge Cases

- What happens when long titles, usernames, URLs, or notes are displayed? Layout remains readable without overlapping controls.
- What happens when there are no records or a search has no matches? The user sees a clear empty state.
- What happens when an error and a success notice occur at different times? Only relevant feedback is shown clearly.
- What happens on smaller desktop window sizes? Primary actions remain reachable and content remains readable.
- What happens when visual styling changes? Existing security behaviors (masked password, lock, clipboard notice, no sensitive leakage) remain unchanged.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST apply a consistent Apple-style visual language across setup, unlock, and main vault screens (spacing, typography hierarchy, surfaces, controls, and feedback).
- **FR-002**: System MUST preserve all existing MVP behaviors (vault setup/unlock/lock, record CRUD, search, copy, auto-lock, exit/suspend lock behavior) while changing presentation.
- **FR-003**: Users MUST be able to distinguish primary actions (create/save/unlock) from secondary actions (cancel/edit/copy/lock) at a glance.
- **FR-004**: System MUST keep password values hidden by default and provide an explicit reveal action.
- **FR-005**: System MUST present error, success, and security notices in consistent, readable locations with sufficient contrast.
- **FR-006**: System MUST keep key safety information visible or easily discoverable: local-only storage, master password cannot be recovered, and 5-minute auto-lock.
- **FR-007**: System MUST provide clear empty, loading, and no-match states for record lists and searches.
- **FR-008**: System MUST remain usable at common desktop window sizes without hiding primary actions or causing content overlap.
- **FR-009**: System MUST preserve accessibility basics: visible focus, readable text, sufficient contrast, and button/input labels.

### Key Entities

- **Visual Theme**: The consistent set of visual decisions (color roles, typography scale, spacing, surface style, control style, feedback style) applied across all screens.
- **Screen State**: The user-visible mode of the app (setup, locked, unlocked empty, unlocked with records, error, notice) that must remain visually clear.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can complete setup, unlock, create-record, and copy-password flows on first attempt without needing guidance beyond on-screen text.
- **SC-002**: 100% of existing MVP quickstart acceptance cases (A–J) still pass after the visual redesign.
- **SC-003**: All primary actions (setup, unlock, save, search, lock) are visible without horizontal scrolling at a 1100x720 window size.
- **SC-004**: Password values remain masked by default in all list/detail views unless the user explicitly reveals them.
- **SC-005**: User-reported visual clarity issues from the redesign review are limited to minor polish items (no blocking usability or security issues).

## Assumptions

- "Apple-style" means a clean, restrained, light visual style with generous spacing, clear typography hierarchy, rounded surfaces, subtle depth, and calm neutral colors with a single accent; it does not require copying proprietary Apple assets or fonts.
- The redesign is limited to the existing MVP screens and does not add new product features.
- Existing security behavior and data handling remain unchanged.
- Desktop Windows remains the primary target; the layout should still behave reasonably when resized.
