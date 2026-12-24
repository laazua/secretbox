# Feature Specification: Login UI Redesign

**Feature Branch**: `006-login-ui-redesign`  
**Created**: 2026-12-24  
**Status**: Draft  
**Input**: User description: "优化登录界面的UI，当前UI背景什么都没有，表单也很单调"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Welcoming Unlock Screen (Priority: P1)

As a returning user opening SecretBox, I see a polished unlock screen with a rich but calm background and a clearly structured form, instead of a blank, plain page.

**Why this priority**: The unlock screen is the first thing every user sees on each launch; the reported problem is that its background is empty and the form feels monotonous.

**Independent Test**: Can be fully tested by opening the app with an existing locked vault and confirming the screen shows a non-empty visual background treatment and a refined, clearly organized unlock form, then unlocking successfully.

**Acceptance Scenarios**:

1. **Given** an existing vault that is locked, **When** the unlock screen is shown, **Then** the page displays a deliberate visual background (not a plain flat fill) and a centered card with product identity, title, guidance text, password input, and primary action.
2. **Given** the unlock screen, **When** the user enters a correct master password and submits, **Then** the vault unlocks and the existing dashboard flow proceeds unchanged.
3. **Given** the unlock screen, **When** the user enters an incorrect master password, **Then** a clear error message is shown and the password field remains usable without revealing the entered value.

---

### User Story 2 - Consistent First-Run Setup Screen (Priority: P2)

As a first-time user creating a vault, I see a setup screen that shares the same visual language as the unlock screen while clearly explaining the master password rules and the unrecoverable-password warning.

**Why this priority**: Setup is the other half of the login experience; leaving it plain would make the experience inconsistent.

**Independent Test**: Can be tested by launching with no vault and confirming the setup screen has the same background treatment and refined card, with both password fields, the minimum-length rule, and the unrecoverable warning visible.

**Acceptance Scenarios**:

1. **Given** no vault exists, **When** the first-run setup screen is shown, **Then** it presents a matching branded background and card with master password and confirmation inputs, length requirement, and unrecoverable-password warning.
2. **Given** the setup form, **When** the user enters a valid matching password and confirms, **Then** the vault is created and unlocked exactly as before.
3. **Given** the setup form, **When** entries are invalid or do not match, **Then** a clear error is shown and no password value is echoed back in the message.

---

### User Story 3 - Polished States and Preserved Security (Priority: P3)

As a user, the login screens feel responsive and accessible across window sizes and interaction states, without weakening any existing security behavior.

**Why this priority**: Visual polish must not break usability on small windows or regress security guarantees.

**Independent Test**: Can be tested by resizing the window, navigating the forms by keyboard, triggering error/busy states, and running existing security checks.

**Acceptance Scenarios**:

1. **Given** the unlock or setup screen, **When** the window is resized narrow or short, **Then** the card remains fully visible or scrollable and all actions stay reachable without clipping.
2. **Given** either screen, **When** the user navigates by keyboard, **Then** focus indicators are visible, labels are associated with inputs, and Enter submits the primary action where already supported.
3. **Given** either screen, **When** the user submits successfully, **Then** the typed password is cleared from the form state and never persisted or logged.
4. **Given** either screen, **When** the app runs offline, **Then** all visual elements render from local resources with no network requests.

---

### Edge Cases

- What happens when the vault status is still loading? A styled loading state consistent with the new login visual language is shown.
- What happens when a very long error message is displayed? It wraps within the card without breaking layout or pushing actions off-screen.
- What happens on a short window where the setup form is taller than the viewport? The page scrolls vertically and the card is never clipped.
- What happens when the user presses Enter in the password field? Existing submit behavior is preserved and does not double-submit while busy.
- What happens when the busy state is active? Primary action appears disabled/busy and prevents duplicate submission.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The unlock screen MUST present a deliberate, non-empty visual background treatment instead of a single flat fill.
- **FR-002**: The unlock screen MUST present a structured card containing product identity, title, brief guidance, labeled password input, primary action, and a local-offline security note.
- **FR-003**: The first-run setup screen MUST share the same visual language and background treatment as the unlock screen, including product identity, both password fields, the minimum-length rule, and the unrecoverable-password warning.
- **FR-004**: Inputs on both screens MUST have clear default, hover/focus, and disabled visual states, with visible keyboard focus.
- **FR-005**: Both screens MUST display error and notice messages within the card in a readable, wrapping style without exposing password values.
- **FR-006**: Both screens MUST remain fully usable and unclipped on typical desktop windows and on narrow or short window sizes, using vertical scrolling when content exceeds the viewport.
- **FR-007**: All visual elements MUST be rendered from local resources only, with no remote images, remote fonts, or network requests.
- **FR-008**: The redesign MUST preserve existing vault creation, unlock, lock, auto-lock, clipboard, and dashboard behaviors, including clearing the master password input after successful create/unlock.
- **FR-009**: The redesign MUST preserve existing frontend security rules: no master password or secrets in browser storage, URLs, console logs, or unnecessary DOM attributes.
- **FR-010**: The visual style MUST remain consistent with the app's calm Apple-like aesthetic while adding depth and hierarchy to the login experience.

### Key Entities

- **Unlock Screen**: The locked-state page where a returning user enters the master password.
- **First-Run Setup Screen**: The no-vault page where a user creates the master password and confirms it.
- **Login Feedback State**: Transient error, notice, and busy indicators shown on the login screens.
- **Login Visual Background**: Local decorative background treatment shared by both login screens.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In visual review, both login screens show a visible branded background treatment and a structured card, so neither screen reads as blank or plain.
- **SC-002**: 100% of existing vault creation, unlock, lock, and dashboard acceptance flows still pass after the redesign.
- **SC-003**: Both login screens remain fully operable with all controls reachable at a narrow window width (down to 360 logical pixels) and a short window height (down to 480 logical pixels).
- **SC-004**: A keyboard-only user can focus inputs and reach and trigger the primary action on both screens in under 10 seconds.
- **SC-005**: Zero network requests or remote asset loads occur on the login screens.
- **SC-006**: Existing frontend security and storage regression checks continue to pass.

## Assumptions

- "登录界面" covers both the vault unlock screen and the first-run create-vault screen, since they form the authentication entry experience and currently share the same plain styling.
- The unlocked dashboard and drawer UI are out of scope and should remain unchanged.
- Visual richness will be achieved with local styling and decorative elements; no photography, external illustration assets, or new third-party UI libraries are introduced.
- The existing light, Apple-like visual direction is retained; adding a full dark theme is out of scope for this feature.
- Authentication methods, validation rules, timings, and lock behavior remain unchanged; this is a visual and interaction-polish feature only.
