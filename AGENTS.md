# AGENTS.md — SecretBox

> AI Agent Development Specification  
> Project: SecretBox  
> Type: Local-first Desktop Application  
> Security Level: High  
> Primary Language: English for code, comments, and technical documentation

---

## 1. Project Overview

SecretBox is a secure, local-first desktop application designed to manage and protect sensitive personal information.

It provides an encrypted vault for storing:

- Account passwords and usernames
- API Keys and Access Tokens
- SSH keys and private keys
- Database credentials
- Certificates and recovery codes
- Secure notes
- Other sensitive information

### 1.1 Core Principles

Every implementation decision MUST follow these principles:

1. **Local-only:** All user data remains on the user's local device.
2. **Zero cloud dependency:** No cloud storage, remote database, or external synchronization.
3. **Encryption by default:** Sensitive data must never be persisted in plaintext.
4. **Privacy by design:** No telemetry, analytics, tracking, or data collection.
5. **Security first:** Security requirements take priority over convenience and development speed.
6. **User ownership:** Users retain complete control over their vault and encrypted backups.
7. **Offline capable:** Core functionality must work without an internet connection.

### 1.2 Non-Goals

The following features are explicitly outside the project scope:

- Cloud synchronization
- Online account registration
- Remote authentication
- Server-side password management
- Third-party password sharing
- AI-powered cloud analysis of vault contents
- Remote telemetry and analytics

Never introduce these capabilities without explicit authorization from the project owner.

---

## 2. Technology Stack

Use the following technology stack unless the existing repository establishes an approved alternative.

| Component | Technology |
|---|---|
| Desktop Framework | Tauri 2 |
| Frontend | React |
| Language | TypeScript |
| UI Styling | Tailwind CSS |
| UI Components | shadcn/ui |
| Backend | Rust |
| Database | SQLite |
| Database Access | SQLx or rusqlite |
| Cryptography | RustCrypto |
| Key Derivation | Argon2id |
| Authenticated Encryption | XChaCha20-Poly1305 |
| Serialization | Serde |
| Testing | Vitest + Rust Tests |
| Package Manager | pnpm |

### 2.1 Architecture

Use a layered architecture:

```text
SecretBox
│
├── Frontend
│   ├── React Components
│   ├── Pages
│   ├── State Management
│   ├── Forms and Validation
│   └── UI Services
│
├── Tauri IPC
│   ├── Command Handlers
│   └── Request Validation
│
├── Rust Backend
│   ├── Authentication
│   ├── Vault Management
│   ├── Encryption Service
│   ├── Key Management
│   ├── Password Generator
│   ├── Clipboard Management
│   └── Backup Management
│
├── Persistence Layer
│   ├── SQLite Database
│   ├── Encrypted Records
│   └── Database Migrations
│
└── Local File System
    ├── Encrypted Database
    ├── Encrypted Backups
    └── Application Configuration
```

### 2.2 Separation of Responsibilities

- Frontend handles presentation and user interaction.
- Rust backend handles all cryptographic operations.
- SQLite stores encrypted records and non-sensitive metadata only.
- Frontend must never implement its own cryptographic protocol.
- Frontend must never receive master keys or long-lived encryption keys.
- All sensitive operations must pass through validated Rust commands.

---

## 3. Security Architecture

Security is the most important part of SecretBox.

AI agents MUST NOT simplify or bypass security mechanisms to make implementation easier.

### 3.1 Master Password

The master password is the primary authentication secret.

Requirements:

- Never store the master password.
- Never log or print the master password.
- Never transmit the master password over a network.
- Never store the master password in localStorage or sessionStorage.
- Never include it in application crash reports.
- Never use a hardcoded master password.
- Never silently reset or replace the master password.

The application must provide a secure initialization and unlock process.

### 3.2 Key Derivation

Use Argon2id to derive a Key Encryption Key (KEK) from the master password.

Requirements:

- Use a unique cryptographically random salt for each vault.
- Store the salt and Argon2id parameters.
- Use a configurable, versioned KDF configuration.
- Benchmark parameters on supported hardware.
- Target approximately 250–750 ms for normal unlock operations, adjusting memory and parallelism to available resources.
- Start with a memory-hard configuration around 64 MiB or higher, subject to platform compatibility.
- Never use SHA-256 or plain hashing as a substitute for password-based key derivation.

### 3.3 Key Hierarchy

Use envelope encryption.

```text
Master Password
      │
      ▼
    Argon2id
      │
      ▼
 Key Encryption Key (KEK)
      │
      ▼
Decrypt Wrapped Vault Key
      │
      ▼
 Data Encryption Key (DEK)
      │
      ▼
XChaCha20-Poly1305
      │
      ▼
 Encrypted Vault Records
```

Rules:

1. Generate the DEK using a cryptographically secure random number generator.
2. Use the KEK only to encrypt or decrypt the DEK.
3. Use the DEK for encrypting vault records.
4. Store only the encrypted DEK.
5. Never persist plaintext KEK or DEK.
6. Use Rust's `zeroize` crate where applicable.
7. Avoid unnecessary key copies and minimize key lifetime.
8. Ensure key material is cleared when the vault is locked, to the extent supported by the platform and runtime.

This architecture allows changing the master password by rewrapping the DEK instead of re-encrypting every record.

### 3.4 Data Encryption

Use XChaCha20-Poly1305 authenticated encryption.

Requirements:

- Generate a unique random nonce for every encryption operation.
- Never reuse a nonce with the same encryption key.
- Authenticate encrypted data using AEAD.
- Reject corrupted or modified ciphertext.
- Never silently return partially decrypted records.
- Include version information in the encrypted envelope.

Recommended envelope:

```json
{
  "version": 1,
  "algorithm": "XChaCha20-Poly1305",
  "nonce": "<base64>",
  "ciphertext": "<base64>"
}
```

Use authenticated additional data (AAD) to bind ciphertext to its record identity, vault identity, and schema version where appropriate.

### 3.5 Sensitive Data Protection

The following data MUST be encrypted:

- Passwords
- API keys
- Access tokens
- SSH private keys
- Private certificates
- Secure notes
- Recovery codes
- Any user-defined sensitive fields

Do not store decrypted values in SQLite.

Prefer encrypting the complete sensitive record payload rather than individual sensitive fields.

Non-sensitive metadata may be stored separately when necessary, but avoid leaking usernames, titles, URLs, or other identifying information unless the user explicitly enables that behavior.

---

## 4. Local-Only Data Policy

This is a strict architectural requirement.

### 4.1 Prohibited Network Behavior

The application MUST NOT:

- Send vault contents to external servers.
- Upload encrypted or plaintext backups.
- Perform cloud synchronization.
- Send analytics events.
- Load remote scripts.
- Load remote fonts or tracking pixels.
- Make automatic update checks without explicit approval.
- Send diagnostic information containing sensitive data.

### 4.2 Network Independence

All core features must work offline:

- Vault creation
- Vault unlocking
- Password management
- Password generation
- Secure notes
- Search
- Editing and deleting records
- Export and import
- Backup and restore

Do not add a network dependency to any core feature.

### 4.3 Local Storage

Use an operating-system-specific application data directory.

Example:

```text
SecretBox/
├── secretbox.db
├── backups/
├── exports/
└── config/
```

Requirements:

- Apply restrictive filesystem permissions.
- Never store plaintext passwords or keys in configuration files.
- Do not place sensitive data in temporary files.
- Clean up temporary files after operations.
- Use atomic writes for critical operations.
- Protect against accidental database corruption.

---

## 5. Core Functional Requirements

### 5.1 Vault Initialization

Implement:

- First-launch setup
- Master password creation
- Master password confirmation
- Password strength estimation
- Vault key generation
- Secure database initialization
- Initial security configuration

The master password cannot be recovered by the application if the user loses it.

Explain this clearly during initialization.

### 5.2 Vault Unlock and Lock

Implement:

- Master password authentication
- Secure vault unlocking
- Automatic locking after inactivity
- Manual locking
- Lock on application close
- Lock on system suspend where supported
- Configurable auto-lock duration
- Failed authentication handling
- Progressive delay against repeated unlock attempts

Do not implement permanent account lockout that could destroy legitimate access to locally stored data.

Failed authentication must not reveal whether a password is almost correct.

### 5.3 Password Manager

Each password record should support:

```text
PasswordEntry
├── id
├── title
├── username
├── password
├── website
├── category
├── tags
├── notes
├── favorite
├── created_at
└── updated_at
```

All sensitive fields must be encrypted.

Features:

- Create password entry
- Edit password entry
- Delete password entry
- View password
- Hide and reveal password
- Copy username
- Copy password
- Search entries
- Filter by category
- Favorite entries
- Sort entries
- View record details

Require confirmation for destructive operations.

### 5.4 Secure Notes

Support encrypted notes containing:

- Text
- Titles
- Categories
- Tags
- Creation timestamps
- Modification timestamps

Do not store note content in frontend persistent state.

### 5.5 API Key Manager

Support:

- API key name
- Provider
- Environment
- API key value
- Endpoint
- Description
- Tags
- Notes

Provide masked display and controlled reveal.

### 5.6 SSH Key Manager

Support:

- Key name
- Host
- Username
- Private key
- Public key
- Passphrase
- Description

Private keys and passphrases must always be encrypted.

Never automatically write SSH private keys to external locations.

### 5.7 Password Generator

Implement a cryptographically secure password generator.

Options:

- Length
- Uppercase letters
- Lowercase letters
- Numbers
- Symbols
- Exclude ambiguous characters

Use the operating system's secure random number generator through Rust.

Never use JavaScript `Math.random()` for security-sensitive random generation.

### 5.8 Clipboard Security

Implement:

- Copy password
- Copy API key
- Copy username
- Configurable clipboard clearing timeout
- Default clearing timeout of 30 seconds

Requirements:

- Clear the clipboard only if its current contents still match the copied secret, where platform capabilities allow.
- Never overwrite unrelated clipboard content.
- Do not log copied values.
- Clear sensitive clipboard contents when the vault locks where feasible.
- Clearly communicate clipboard limitations on unsupported platforms.

### 5.9 Backup and Restore

Implement encrypted local backups.

Requirements:

- Backup files must remain encrypted.
- Support manual backup.
- Support restore from backup.
- Validate backup integrity before restoration.
- Include backup format version.
- Use atomic file operations.
- Never overwrite existing vault data without confirmation.
- Support backup password protection or a securely designed vault-key-based export mechanism.
- Document recovery limitations.

Never create plaintext backup files by default.

### 5.10 Import and Export

Support a secure, user-initiated import/export workflow.

Requirements:

- Export only after explicit user confirmation.
- Warn before creating any plaintext export.
- Never export sensitive information silently.
- Delete temporary plaintext files after successful processing.
- Clearly communicate that filesystem recovery may still expose deleted plaintext files.

---

## 6. User Interface Requirements

The UI should be clean, modern, minimal, and security-oriented.

### 6.1 Design Principles

- Desktop-first layout
- Consistent spacing
- Clear information hierarchy
- Minimal visual noise
- Responsive window resizing
- Light and dark themes
- Keyboard accessibility
- Clear security status indicators

### 6.2 Main Layout

```text
┌──────────────────────────────────────────────────┐
│ SecretBox                         Search   Lock  │
├───────────────┬──────────────────────────────────┤
│               │                                  │
│ Dashboard     │         Main Content              │
│               │                                  │
│ Passwords     │                                  │
│ Secure Notes  │                                  │
│ API Keys      │                                  │
│ SSH Keys      │                                  │
│               │                                  │
│ Favorites     │                                  │
│ All Items     │                                  │
│               │                                  │
│ Settings      │                                  │
│               │                                  │
└───────────────┴──────────────────────────────────┘
```

### 6.3 Required Pages

1. Welcome / Setup
2. Unlock Vault
3. Dashboard
4. Password List
5. Password Details
6. Password Editor
7. Secure Notes
8. API Keys
9. SSH Keys
10. Password Generator
11. Backup & Restore
12. Settings
13. Security Settings
14. About

### 6.4 UX Security Requirements

- Mask sensitive values by default.
- Require deliberate user interaction to reveal secrets.
- Do not expose secrets in tooltips.
- Do not include secrets in error messages.
- Display lock status clearly.
- Warn users before destructive actions.
- Avoid unnecessary persistence of form values.
- Clear sensitive form state after submission or cancellation.

---

## 7. Frontend Security Rules

AI agents MUST follow these rules.

### 7.1 Prohibited Practices

Never:

- Store secrets in localStorage.
- Store secrets in sessionStorage.
- Store secrets in IndexedDB.
- Persist secrets in frontend state management storage.
- Log sensitive data to the browser console.
- Include secrets in URL parameters.
- Include secrets in route paths.
- Put secrets in DOM attributes unnecessarily.
- Send secrets to third-party frontend services.
- Use third-party form analytics.
- Cache sensitive API responses.

### 7.2 Frontend State

Sensitive values may temporarily exist in memory when required for user interaction.

Requirements:

- Minimize lifetime.
- Avoid unnecessary copies.
- Clear state when closing dialogs.
- Clear state when switching records.
- Clear state when locking the vault.
- Never persist sensitive state.
- Do not assume garbage collection securely erases memory.

### 7.3 IPC Security

Every Tauri command must:

- Validate all inputs.
- Validate vault state.
- Check authorization for sensitive operations.
- Return structured errors.
- Avoid exposing internal key material.
- Avoid leaking decrypted records through debug output.
- Use the minimum required command permissions.

Use Tauri capabilities and allowlists to restrict frontend access to operating-system resources.

---

## 8. Backend Security Rules

All security-critical functionality must reside in Rust.

Recommended modules:

```text
src-tauri/src/
├── main.rs
├── lib.rs
├── commands/
│   ├── auth.rs
│   ├── vault.rs
│   ├── entries.rs
│   ├── password.rs
│   ├── backup.rs
│   └── settings.rs
├── crypto/
│   ├── kdf.rs
│   ├── encryption.rs
│   ├── key_manager.rs
│   └── envelope.rs
├── database/
│   ├── connection.rs
│   ├── migrations.rs
│   └── repository.rs
├── services/
│   ├── clipboard.rs
│   ├── password_generator.rs
│   └── vault_service.rs
├── models/
│   ├── entry.rs
│   ├── vault.rs
│   └── settings.rs
└── errors.rs
```

### 8.1 Error Handling

- Never expose stack traces to normal users.
- Never include plaintext secrets in errors.
- Never log cryptographic keys.
- Never ignore encryption/decryption failures.
- Never silently recover from authentication failures.
- Use typed errors wherever possible.

### 8.2 Database

Use SQLite with:

- Foreign key constraints
- Parameterized SQL
- Versioned migrations
- Transactional updates
- Database integrity checks
- Appropriate restrictive filesystem permissions

Never construct SQL queries through unsafe string concatenation.

Do not assume SQLite encryption is provided automatically by using SQLite.

Application-level authenticated encryption is mandatory.

---

## 9. Database Schema

Use a versioned schema.

### 9.1 Vault Metadata

```sql
CREATE TABLE vault_metadata (
    id TEXT PRIMARY KEY,
    schema_version INTEGER NOT NULL,
    kdf_algorithm TEXT NOT NULL,
    kdf_salt BLOB NOT NULL,
    kdf_params TEXT NOT NULL,
    wrapped_vault_key BLOB NOT NULL,
    created_at INTEGER NOT NULL
);
```

Do not store a master password or plaintext verification secret.

Authentication should be verified by attempting to unwrap the vault key and validating the resulting cryptographic operation.

### 9.2 Encrypted Entries

```sql
CREATE TABLE entries (
    id TEXT PRIMARY KEY,
    entry_type TEXT NOT NULL,
    encrypted_payload BLOB NOT NULL,
    nonce BLOB NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);
```

Use unique nonces and authenticated encryption.

Consider whether timestamps, record types, and record counts create unacceptable metadata leakage.

### 9.3 Settings

Only non-sensitive preferences should be stored outside the encrypted vault.

Examples:

- Theme
- Auto-lock timeout
- Clipboard timeout
- Window preferences

Sensitive preferences must be encrypted.

---

## 10. Threat Model

Design against the following threats:

| Threat | Required Mitigation |
|---|---|
| Database theft | Strong encryption |
| Backup theft | Encrypted backups |
| Database tampering | AEAD authentication |
| Weak master password | Argon2id |
| Brute-force attempts | Progressive delays |
| Accidental secret exposure | Masking and controlled reveal |
| Clipboard leakage | Timed clipboard clearing |
| Malicious frontend access | Strict IPC permissions |
| Accidental logging | Secret-free logging |
| Unauthorized vault access | Authentication and locking |
| Data corruption | Integrity checks and backups |
| Dependency compromise | Dependency auditing |

### 10.1 Security Limitations

The application must not claim protection against every possible threat.

In particular:

- Malware running as the same user may capture secrets.
- Keyloggers may capture the master password.
- An attacker with control over an unlocked process may access decrypted information.
- Memory scraping may expose secrets during use.
- Filesystem snapshots and SSD wear-leveling may retain previously written data.
- Operating-system compromise is outside the application's complete control.

Communicate these limitations honestly.

---

## 11. Testing Requirements

Security-related functionality requires tests before release.

### 11.1 Unit Tests

Test:

- Argon2id key derivation
- Encryption and decryption
- Invalid authentication
- Invalid ciphertext
- Nonce generation
- Key wrapping and unwrapping
- Password generation
- Database CRUD
- Vault locking
- Backup creation
- Backup restoration

### 11.2 Security Tests

Mandatory test cases:

1. Verify the database contains no plaintext passwords.
2. Verify the database contains no plaintext API keys.
3. Verify the database contains no plaintext secure notes.
4. Verify incorrect master passwords cannot unlock the vault.
5. Verify modified ciphertext cannot be decrypted successfully.
6. Verify nonces are generated independently.
7. Verify locked vault commands cannot access decrypted records.
8. Verify frontend storage contains no persisted secrets.
9. Verify application logs contain no sensitive values.
10. Verify backups do not contain plaintext records.
11. Verify corrupted backups are rejected.
12. Verify changing the master password preserves existing data.
13. Verify old backup files remain recoverable using their documented credentials.

### 11.3 Integration Tests

Test complete workflows:

- Create vault → Unlock → Create entry → Lock → Unlock → Read entry.
- Create entry → Edit → Save → Reload.
- Create backup → Restore → Verify data.
- Change master password → Unlock with new password.
- Repeated failed authentication → Verify progressive delay.

### 11.4 Dependency Security

Before release:

- Audit Rust dependencies.
- Audit npm dependencies.
- Remove unused packages.
- Check known vulnerabilities.
- Pin or constrain important dependency versions.
- Avoid abandoned cryptographic libraries.
- Prefer well-maintained, established implementations.

Never implement custom cryptographic algorithms.

---

## 12. Development Workflow for AI Agents

AI agents must follow a disciplined development workflow.

### 12.1 Before Coding

1. Inspect the existing repository.
2. Read README.md and existing AGENTS.md files.
3. Identify existing architecture and conventions.
4. Identify the current implementation status.
5. Check dependencies and build commands.
6. Create a short implementation plan.
7. Identify security implications before modifying sensitive modules.

Do not blindly replace existing project configurations.

### 12.2 During Development

For every task:

1. Understand the requirement.
2. Identify affected modules.
3. Design the implementation.
4. Evaluate security implications.
5. Implement the smallest complete change.
6. Add or update tests.
7. Run relevant tests.
8. Review potential security regressions.
9. Update documentation when necessary.

### 12.3 After Development

Always verify:

- TypeScript compilation
- Frontend linting
- Rust compilation
- Rust tests
- Frontend tests
- Database migration compatibility
- Security requirements

Never claim a feature is complete if it has not been tested.

### 12.4 AI Agent Behavior

AI agents MUST:

- Prefer readable and maintainable code.
- Avoid unnecessary abstractions.
- Keep modules focused.
- Use explicit types.
- Avoid unsafe Rust unless absolutely necessary.
- Explain security-sensitive design decisions.
- Document important assumptions.
- Ask for approval before introducing cloud services.
- Ask for approval before weakening any security requirement.
- Preserve existing functionality during refactoring.

AI agents MUST NOT:

- Invent successful test results.
- Remove failing security tests to make builds pass.
- Disable security checks without justification.
- Introduce mock cryptography into production code.
- Use hardcoded encryption keys.
- Use weak fallback encryption.
- Silently downgrade cryptographic algorithms.
- Implement incomplete security features while presenting them as production-ready.

---

## 13. Development Phases

Develop SecretBox incrementally.

### Phase 1 — Project Foundation

- Initialize Tauri 2.
- Initialize React and TypeScript.
- Configure Rust backend.
- Establish UI component system.
- Establish application architecture.
- Configure local application data directories.
- Implement database migrations.

Deliverable: Running desktop application with an initial UI.

### Phase 2 — Cryptographic Foundation

- Implement Argon2id.
- Implement random DEK generation.
- Implement KEK and DEK management.
- Implement XChaCha20-Poly1305.
- Implement encrypted record storage.
- Implement vault initialization.
- Implement vault unlocking.
- Implement vault locking.

Deliverable: A functioning encrypted local vault.

Do not proceed to storing real user secrets until the cryptographic foundation has passed its security tests.

### Phase 3 — Core Vault Features

- Password manager.
- Secure notes.
- API key manager.
- SSH key manager.
- CRUD operations.
- Search and categories.
- Favorites.
- Password generator.

Deliverable: Functional local password and secret manager.

### Phase 4 — Security Enhancements

- Automatic locking.
- Clipboard timeout.
- Progressive authentication delays.
- Sensitive memory handling.
- IPC permission restrictions.
- Security audit.
- Error handling.

Deliverable: Hardened application.

### Phase 5 — Backup and Recovery

- Encrypted backup.
- Restore.
- Import and export.
- Backup validation.
- Recovery documentation.

Deliverable: Reliable local backup and restore.

### Phase 6 — UI Polish and Release

- Dashboard improvements.
- Dark and light themes.
- Keyboard shortcuts.
- Accessibility.
- Application icons.
- Installer generation.
- Cross-platform testing.
- Release documentation.

Deliverable: Release-ready desktop application.

---

## 14. Definition of Done

A feature is complete only when:

- [ ] Functional implementation is finished.
- [ ] Input validation is implemented.
- [ ] Error handling is implemented.
- [ ] Security requirements are satisfied.
- [ ] Sensitive data is not logged.
- [ ] No unintended network communication is introduced.
- [ ] Unit tests pass.
- [ ] Integration tests pass where applicable.
- [ ] Existing functionality remains intact.
- [ ] Documentation is updated where necessary.

A release is not production-ready until the complete security test suite passes and the application has undergone a security review.

---

## 15. Mandatory Rules — Highest Priority

These rules override convenience, speed, and ordinary implementation preferences.

1. ALL user vault data MUST remain local.
2. ALL sensitive persistent data MUST be encrypted.
3. ALL cryptographic operations MUST be implemented in Rust.
4. MASTER PASSWORDS MUST NEVER be stored.
5. ENCRYPTION KEYS MUST NEVER be logged or persisted in plaintext.
6. PLAINTEXT SECRETS MUST NEVER be written to the database.
7. NO CLOUD SERVICES OR TELEMETRY may be introduced.
8. NO INSECURE RANDOM NUMBER GENERATORS may be used for cryptographic operations.
9. NO CUSTOM CRYPTOGRAPHIC ALGORITHMS may be implemented.
10. NO SECURITY FEATURE may be bypassed to complete a task.
11. NO UNTESTED SECURITY-SENSITIVE CHANGE may be considered complete.
12. ANY SECURITY TRADE-OFF MUST BE DOCUMENTED AND APPROVED.

When a requirement conflicts with security, security takes precedence.

When uncertain about a security-sensitive implementation, stop and explain the risk instead of making an unsafe assumption.

---

## 16. Final Product Vision

SecretBox should become a trustworthy, lightweight, private desktop vault.

The ideal product experience:

- Starts quickly.
- Works completely offline.
- Requires no registration.
- Has no cloud account.
- Stores all sensitive data locally.
- Encrypts all sensitive records.
- Provides a simple and intuitive interface.
- Supports encrypted backups.
- Gives users full control over their data.

**The fundamental promise of SecretBox:**

Your secrets belong to you. They stay on your device. You control the keys.

不得虚报测试结果，也不得把未完成事项标记为完成。回复使用中文。