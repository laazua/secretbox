# Feature Specification: SecretBox Local Vault MVP

**Feature Branch**: `001-local-vault-mvp`  
**Created**: 2026-12-22  
**Status**: Draft  
**Input**: User description: "Develop the SecretBox MVP. SecretBox is a Windows local desktop password manager for securely storing accounts, passwords, keys, and notes. Phase 1 must support first-run vault creation, master-password setup, encrypted-key-based vault protection, random DEK-encrypted password records, unlock after restart with correct master password, reject wrong master password, add/view/edit/delete records after unlock, record fields (title, username, password, URL, notes, tags), search, manual lock, auto-lock on exit/auto-lock condition, and local encrypted storage only. UX: clean Windows desktop UI, passwords hidden by default with explicit reveal, copy password, clipboard clears after 30s only if SecretBox wrote the value, no account, no internet, no cloud sync. Acceptance: restart+unlock works, wrong password rejected, records persist across restart, DB must not expose plaintext passwords, tampered ciphertext must fail reads, locked vault cannot read records. Focus on user needs, business rules, and acceptance criteria; no implementation decisions."

## Clarifications

### Session 2026-12-22

- Q: Should the MVP auto-lock timeout be a fixed 5-minute default, or should users be able to change it in settings? → A: Fixed 5-minute inactivity timeout for MVP (no setting).
- Q: What minimum rule should the master password meet before vault creation is allowed? → A: Minimum 10 characters (any characters).

### Session 2026-12-23

- Q: How should C1/C2/G1/G2 analysis findings be handled? → A: Apply remediation suggestions in order (update constitution/spec/plan/tasks/contracts/quickstart); MVP backup/restore remains deferred by explicit owner-approved scope decision, not a security waiver.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create and Unlock a Local Vault (Priority: P1)

As a Windows desktop user, I want to create a local password vault protected by a
master password so that my sensitive information has a single secure entry point that
only I can open.

**Why this priority**: Without vault creation and reliable unlock/lock, no other feature
can exist safely. This is the minimum viable security boundary.

**Independent Test**: Can be fully tested by launching a fresh app, creating a vault with
a master password, adding no records, locking/exiting, relaunching, and confirming the
correct password unlocks while an incorrect password is rejected.

**Acceptance Scenarios**:

1. **Given** the app is launched for the first time with no existing vault, **When** the
   user completes master-password setup, **Then** a local vault is created and the user
   is taken into an unlocked, ready-to-use state.
2. **Given** a vault has been created and the app was closed, **When** the user relaunches
   the app and enters the correct master password, **Then** the vault unlocks successfully.
3. **Given** a vault has been created, **When** the user enters an incorrect master
   password, **Then** the vault remains locked and no protected records are revealed.
4. **Given** the vault is unlocked, **When** the user chooses to lock it manually, **Then**
   the vault returns to the locked state and protected data is no longer accessible until
   unlocked again.
5. **Given** the vault is unlocked, **When** the app exits or the auto-lock condition is
   reached, **Then** the vault is locked before/at the next access boundary so a new unlock
   is required on next use.

---

### User Story 2 - Manage Password Records (Priority: P2)

As an unlocked vault owner, I want to add, view, edit, and delete password records so I
can store and maintain the credentials I use day to day.

**Why this priority**: Record management delivers the core user value of a password
manager once secure access exists.

**Independent Test**: Can be fully tested by unlocking the vault, creating a record,
confirming it appears, editing it, confirming changes persist after restart, then deleting
it and confirming it no longer appears.

**Acceptance Scenarios**:

1. **Given** the vault is unlocked, **When** the user creates a password record with title,
   username, password, URL, notes, and tags, **Then** the record is saved and appears in
   the record list.
2. **Given** a saved record exists, **When** the user opens it, **Then** the password field
   is hidden by default and the user can explicitly reveal it.
3. **Given** a saved record exists, **When** the user edits one or more fields and saves,
   **Then** the updated values are shown and the previous values are no longer presented.
4. **Given** a saved record exists, **When** the user deletes it and confirms the action,
   **Then** the record is removed from the list and cannot be retrieved by normal use.
5. **Given** records were created or edited, **When** the app is closed and reopened and
   the vault is unlocked with the correct master password, **Then** the latest saved records
   and field values are still present.

---

### User Story 3 - Find and Safely Use a Credential (Priority: P3)

As an unlocked vault owner, I want to quickly find a record and copy its password without
exposing it unnecessarily so I can sign in to services efficiently and safely.

**Why this priority**: Search and safe copy are the main daily-use accelerators after
storage works; they improve usability without expanding scope beyond the MVP.

**Independent Test**: Can be fully tested by creating several records, searching by a known
term to narrow results, copying a password, pasting it within the timeout window, and
confirming it is cleared after the timeout only when the clipboard still contains that
SecretBox-copied value.

**Acceptance Scenarios**:

1. **Given** multiple records exist, **When** the user enters a search term that matches a
   record's title, username, URL, notes, or tag, **Then** the list shows matching records
   and excludes non-matching records.
2. **Given** a record is visible, **When** the user copies its password, **Then** the
   password is placed on the system clipboard for immediate use without being shown on
   screen.
3. **Given** a password was copied by SecretBox and the clipboard still contains that same
   value after the default clear timeout, **When** the timeout elapses, **Then** SecretBox
   clears that clipboard value.
4. **Given** a password was copied by SecretBox but the user has since copied different
   content, **When** the SecretBox clear timeout elapses, **Then** SecretBox leaves the
   user's newer clipboard content unchanged.

---

### Edge Cases

- What happens when the user tries to create a vault but the confirmation password does not
  match the initial entry? Setup is blocked with a clear, non-sensitive error and no vault
  is created.
- What happens when the master password is empty or shorter than 10 characters? Setup is
  blocked with a clear, non-sensitive message and no vault is created until an acceptable
  master password is provided.
- What happens when the user enters the wrong master password repeatedly? Unlock is denied
  each time; the system applies a progressive delay on consecutive failures (increasing
  backoff, capped; resets after successful unlock) to slow repeated attempts without
  permanently destroying access to local data.
- What happens when the vault is locked and a user or UI action attempts to read a record?
  The request is rejected and no protected record content is returned.
- What happens when title or password is empty? Save is blocked with a clear validation
  message; no record is created or updated.
- What happens when a record is saved with some optional fields empty (e.g., URL, notes,
  tags)? The record is stored with the provided fields; missing optional fields remain empty.
- What happens when search finds no matches? The UI shows an empty result state and keeps
  stored records intact.
- What happens when stored record data is corrupted or tampered with? The affected read
  operation fails safely, the record is not returned as trusted plaintext, and the user sees
  a non-sensitive error.
- What happens when the app is closed while a record edit is in progress but not saved?
  Unsaved changes are discarded and only previously saved data remains.
- What happens when the clipboard cannot be cleared by the operating environment? The app
  reports the limitation in product behavior/documentation and still never clears unrelated
  clipboard content.
- What happens when Windows locks the session or the system sleeps while the vault is
  unlocked? The vault locks on the OS event (where supported); if the event is missed,
  backend expiry/lock checks deny the next sensitive operation until unlock.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a first-run setup flow that creates a new local vault when
  no vault exists.
- **FR-002**: System MUST require the user to set a master password during initial setup,
  MUST require confirmation before vault creation, and MUST reject a master password shorter
  than 10 characters (any characters allowed).
- **FR-003**: System MUST treat the master password as the only unlock secret for the MVP
  and MUST NOT require account registration or any online service.
- **FR-004**: System MUST protect stored vault records using an encryption-key system derived
  from the master password and a vault-managed record-encryption key; the master password
  itself MUST NOT be stored.
- **FR-005**: System MUST encrypt every stored password record before persisting it to local
  storage, including all sensitive field values.
- **FR-006**: System MUST unlock the vault only when the provided master password can
  successfully authorize access to the vault's protected contents.
- **FR-007**: System MUST reject an incorrect master password without revealing protected
  record contents or indicating which part of the password was incorrect.
- **FR-008**: System MUST allow an unlocked user to create a password record containing, at
  minimum: title (required, non-empty), username, password (required, non-empty), URL,
  notes, and tags.
- **FR-009**: System MUST allow an unlocked user to view, edit, and delete existing password
  records.
- **FR-010**: System MUST hide password values by default in record views and reveal a
  password only after an explicit user action.
- **FR-011**: System MUST allow an unlocked user to copy a record's password to the system
  clipboard.
- **FR-012**: System MUST automatically clear a copied password from the clipboard after a
  default 30-second timeout, but only if the clipboard still contains the exact value
  SecretBox placed there.
- **FR-013**: System MUST provide search that lets an unlocked user find records by matching
  user-entered text against record fields relevant to identification (at minimum title,
  username, URL, notes, and tags).
- **FR-014**: System MUST allow the user to manually lock the vault at any time while unlocked.
- **FR-015**: System MUST automatically lock the vault when the application window closes or the process exits.
- **FR-016**: System MUST automatically lock the vault after 5 minutes of inactivity (fixed
  for MVP, not user-configurable) and MUST document this timeout in product help/about
  (MVP: README and in-app Settings/About text).
- **FR-016a**: System MUST lock the vault when the Windows session is locked or the system
  enters sleep/hibernate/suspend (where supported). If the event is missed, the next
  sensitive operation MUST still be denied by backend expiry/lock enforcement.
- **FR-017**: System MUST prevent reading, listing the contents of, copying, editing, or
  exporting protected record data while the vault is locked. (MVP exposes no export
  capability; no export path may be added that bypasses lock checks.)
- **FR-018**: System MUST persist records locally so that records saved before close remain
  available after application restart and successful unlock.
- **FR-019**: System MUST operate fully offline for all MVP functions and MUST NOT require or
  perform account creation, internet access, or cloud synchronization.
- **FR-020**: System MUST fail safely when protected stored data cannot be verified or
  decrypted (including tampering/corruption) by refusing to return that data as valid content.
- **FR-021**: System MUST store data only on the local device and MUST NOT expose plaintext
  password values in persistent local storage.
- **FR-022**: System MUST present clear, non-sensitive error messages for setup, unlock,
  lock, save, read, copy, and corruption failures.

### Key Entities *(include if feature involves data)*

- **Vault**: The user's single local protected container. Attributes: existence state,
  locked/unlocked state, master-password verification material, vault protection metadata,
  creation time.
- **Password Record**: A user-managed credential entry stored inside the vault. Attributes:
  unique identifier, title, username, password, URL, notes, tags, created time, last
  updated time. The password is sensitive; other fields may be treated as sensitive by
  product policy.
- **Master Password**: A user-chosen secret known only to the user, used to authorize vault
  unlock. It is never stored and cannot be recovered by the product.
- **Clipboard Copy Event**: A short-lived action that places a specific record value on the
  system clipboard with a timeout and ownership check so only the unchanged copied value is
  auto-cleared.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A first-time user can complete vault creation and store their first password
  record in under 3 minutes without external help.
- **SC-002**: 100% of unlock attempts with the correct master password succeed, and 100% of
  unlock attempts with an incorrect master password fail, across tested restart and relock
  scenarios.
- **SC-003**: 100% of password records created or edited in a test session remain available
  with unchanged saved values after application exit, relaunch, and successful unlock.
- **SC-004**: 0 plaintext password values from saved records are discoverable by direct
  inspection of persistent local storage in acceptance testing.
- **SC-005**: 100% of tampered or corrupted protected record reads in acceptance testing
  result in a safe failure with no plaintext record content returned.
- **SC-006**: In a locked state, 100% of attempts to read protected record contents are
  denied until a successful unlock.
- **SC-007**: 95% of users in usability testing can find an existing record via search and
  copy its password on the first attempt within 30 seconds.
- **SC-008**: In clipboard tests, copied passwords are cleared after the default 30-second
  timeout when unchanged, and are never cleared when the clipboard has been replaced by
  different user content.

## Assumptions

- The MVP targets a single Windows desktop user profile with one local vault; multi-vault,
  multi-user, and multi-device scenarios are out of scope.
- The record type in scope for MVP is the password/credential record; dedicated API-key,
  SSH-key, and secure-note record types may follow later but are not required for this MVP.
- "Auto-lock condition" for MVP means 5 minutes of user inactivity (fixed, not
  user-configurable in MVP).
- Search is case-insensitive and matches across title, username, URL, notes, and tags.
- Tags are user-entered labels; no predefined taxonomy is required.
- URL is stored as user-provided text; no online reachability check is performed.
- Revealing a password is a deliberate per-record/per-field action and reverts to hidden
  when the view is closed or the vault locks.
- If the master password is forgotten, data is not recoverable; this is an explicit product
  limitation communicated during setup.
- The product shows an honest limitation notice that a fully compromised operating system or
  malware on the same device can defeat local protections.

## Scope Boundaries

**In scope (MVP)**:
- Single local vault creation and master-password unlock/lock lifecycle.
- Password record CRUD, search, hidden-by-default reveal, and clipboard copy.
- Local-only encrypted persistence and safe failure on tampered data.

**Out of scope (MVP)**:
- Account registration, cloud sync, internet connectivity, or multi-device access.
- Password sharing, browser extensions, autofill, password breach checking, or imports from
  other managers.
- Dedicated SSH-key/API-key/secure-note record types beyond the password record fields.
- Master-password recovery/reset without data loss.
- Backup/restore and plaintext export/import workflows (deferred; when implemented they MUST
  be encrypted, integrity-validated, and covered by no-plaintext-backup tests per
  constitution). This MVP deferral is an explicit scope decision, not a security waiver.
