<!--
SYNC IMPACT REPORT (temporary; remove before committing this amendment)
- Version change: 1.0.0 -> 1.1.0
- Modified principles:
  - V. Verifiable Quality: clarified backup-integrity/restore and no-plaintext-backup test
    coverage as release-blocking when backup/restore is in scope; kept no-plaintext and
    security invariants unconditional.
- Added sections: None
- Removed sections: None
- Templates requiring updates:
  - .specify/templates/plan-template.md ✅ reviewed (Constitution Check is generic; no change needed)
  - .specify/templates/spec-template.md ✅ reviewed (no constitution-specific coupling)
  - .specify/templates/tasks-template.md ✅ reviewed (no constitution-specific coupling)
- Follow-up TODOs: None
-->
# SecretBox Constitution

## Core Principles

### I. Local-Only Data Sovereignty (NON-NEGOTIABLE)
SecretBox MUST keep all user vault data on the user's local device. The product MUST NOT
depend on cloud storage, remote databases, remote authentication, synchronization services,
telemetry, analytics, or third-party data processing. Core features (vault creation/unlock,
CRUD, search, password generation, backup/restore, import/export) MUST work fully offline.
Any proposal that introduces network transmission of vault contents or sensitive metadata
MUST be rejected unless the project owner gives explicit written authorization and this
constitution is amended first.
Rationale: User trust depends on a verifiable promise that secrets never leave the device.

### II. Security-First Cryptographic Integrity (NON-NEGOTIABLE)
All sensitive data persisted at rest MUST be encrypted; plaintext secrets MUST NEVER be
written to the database, backups, logs, config, or temporary artifacts. Cryptographic
operations MUST be implemented in Rust using established libraries (RustCrypto); custom
crypto algorithms and insecure substitutes (e.g., plain SHA-256 for password KDF, Math.random
for secrets) are forbidden. The vault MUST use Argon2id-derived KEK envelope encryption over
a randomly generated DEK and XChaCha20-Poly1305 AEAD with a unique nonce per encryption,
authenticated envelope/version metadata, and fail-closed behavior on tampering or decryption
errors. Master passwords and plaintext keys MUST NEVER be stored.
Rationale: The vault's security properties must hold under storage theft and tampering, not
just in the happy path.

### III. Zero-Trust Secret Handling
Secrets MUST be exposed only for the minimum time and scope required. Frontends MUST NOT
implement crypto protocols, persist secrets (localStorage/sessionStorage/IndexedDB/logs/URLs/
DOM), or receive long-lived key material. Sensitive operations MUST pass through validated
Tauri/Rust commands with least-privilege capabilities. Secrets MUST be masked by default,
revealed only by deliberate user action, cleared from UI state on close/lock, and never
included in errors or logs. Clipboard copies MUST be time-limited and MUST NOT overwrite
unrelated clipboard content. Memory erasure is best-effort; the design MUST still minimize
lifetime and copies (e.g., zeroize where applicable).
Rationale: Most leaks are accidental; handling rules must make leakage the hard path.

### IV. Minimal Attack Surface & Dependency Discipline
The implementation MUST prefer the smallest complete change that preserves security. No
dead code, speculative abstractions, or unnecessary dependencies. New dependencies MUST be
justified, maintained, version-constrained, and audited (Rust and npm) before release;
unused or abandoned crypto-related dependencies MUST NOT be adopted. Unsafe Rust is
forbidden unless strictly necessary, narrowly scoped, and documented with the invariant it
upholds. IPC surfaces, filesystem permissions, and database access (parameterized SQL,
transactions, migrations) MUST default to least privilege.
Rationale: Every extra dependency, permission, or line of code is attack surface.

### V. Verifiable Quality (Test-Before-Claim)
Security-sensitive behavior MUST be proven by automated tests before it is considered
complete. Required coverage includes: KDF/encrypt-decrypt/nonce uniqueness/wrong-password
and tampered-ciphertext fail-closed behavior, vault lock gating, progressive auth delay,
and no-plaintext assertions for DB/logs/frontend persistent storage. When backup/restore is
in scope, backup integrity/restore validation and no-plaintext-backup assertions are
release-blocking; backup/restore deferral MUST be explicitly documented with owner approval
and MUST NOT weaken the "no plaintext backup" invariant. A feature MUST NOT be reported as
done unless implementation, validation, error handling, tests (unit/integration as
applicable), and relevant documentation are complete. Agents and contributors MUST NOT
fabricate test results or remove/relax failing security tests to pass.
Rationale: For a security product, untested behavior is indistinguishable from broken.

## Technology & Architecture Constraints

- **Stack (default, unless repo already mandates otherwise):** Tauri 2 desktop shell, React +
  TypeScript frontend, Tailwind CSS + shadcn/ui, Rust backend, SQLite persistence (SQLx or
  rusqlite), Serde, Vitest + Rust tests, pnpm.
- **Layering:** Frontend = presentation/interaction only. Rust backend = auth, crypto, key
  management, vault/backup/clipboard/password services. SQLite = encrypted records and
  non-sensitive metadata only. Frontend MUST NOT own crypto or keys.
- **Data model:** Versioned schema and encrypted envelope; unique nonce per record encryption;
  AAD binds ciphertext to record/vault/schema identity where appropriate. Non-sensitive
  settings may be stored separately; sensitive preferences MUST be encrypted.
- **Platform storage:** OS-specific app data directory with restrictive permissions, atomic
  writes for critical operations, no plaintext temp files, and cleanup after operations.
- **Threat boundaries:** The product MUST document honest limits (same-user malware,
  keyloggers, compromised/unlocked process, memory scraping, filesystem/SSD remnants).

## Development Workflow & Quality Gates

- **Security review before change:** Identify affected modules and security implications
  before modifying auth/crypto/storage/IPC/backup code; prefer the smallest complete change.
- **Build/test gates:** A change is not complete until relevant TypeScript compile/lint,
  Rust compile/tests, frontend tests, and migration compatibility checks pass. Security tests
  listed in Principle V are release-blocking.
- **No unsafe shortcuts:** Do not disable checks, hardcode secrets/keys, add mock crypto to
  production paths, downgrade algorithms silently, or claim incomplete security work as ready.
- **Traceability:** Security trade-offs and important assumptions MUST be documented. Recovery
  limitations (master-password loss, plaintext export remnants) MUST be stated clearly to users.
- **Incremental delivery:** Follow the phased order (foundation -> crypto -> core vault ->
  hardening -> backup/recovery -> polish/release); do not store real user secrets before the
  cryptographic foundation passes its security tests.

## Governance

This constitution supersedes other project practices for security and governance decisions.
`AGENTS.md` provides detailed implementation guidance and MUST remain consistent with this
constitution; if they conflict, this constitution wins.

- **Amendments:** Any change requires a documented PR/update describing the rationale, the
  version bump, impacted templates/docs, and any migration or rollout steps. Security-weakening
  changes require explicit project-owner approval.
- **Versioning policy (SemVer):** MAJOR = removed/redefined principle or backward-incompatible
  governance change. MINOR = new principle/section or materially expanded mandatory guidance.
  PATCH = clarification/wording/typo/non-semantic refinement.
- **Compliance review:** Every review/PR MUST verify compliance with Principles I-V, confirm no
  unintended network behavior, confirm no secret leakage paths, and confirm required tests ran.
  Complexity or exceptions MUST be justified in writing; unjustified violations are rejected.
- **Runtime guidance:** Use `AGENTS.md` for day-to-day development rules and command-level
  details; keep it aligned when governance changes.

**Version**: 1.1.0 | **Ratified**: 2026-12-22 | **Last Amended**: 2026-12-23
