# Implementation Plan: Login UI Redesign

**Branch**: `006-login-ui-redesign` | **Date**: 2026-12-24 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/006-login-ui-redesign/spec.md`

## Summary

Redesign the two authentication entry screens (unlock and first-run setup) so they no longer look like a blank page with a plain form. Add a local, layered decorative background and a refined shared authentication card with clear hierarchy, polished input/button states, accessible feedback, and responsive behavior — using only existing React + Tailwind/CSS, with zero new dependencies, no remote assets, and no changes to authentication commands or security behavior. The unlocked dashboard/drawer UI (005) stays unchanged.

## Technical Context

**Language/Version**: TypeScript 5.x + React 18
**Primary Dependencies**: Existing React + Tailwind CSS stack only (no new dependencies)
**Storage**: N/A (no new persistence; master password remains transient in component state and is cleared on success)
**Testing**: Vitest + React Testing Library; `pnpm lint`, `pnpm test`, `pnpm build`; manual Windows GUI quickstart
**Target Platform**: Windows desktop (Tauri 2 / WebView2), responsive desktop window
**Project Type**: Desktop app frontend
**Performance Goals**: Login screens render immediately with pure CSS visuals; no network requests; no layout jank on resize
**Constraints**: Fully offline; local-only visual assets (CSS gradients/shapes/inline SVG); no new Tauri permissions; preserve existing auth IPC calls, validation, error messages, lock behavior, and 005 dashboard; keyboard accessible with visible focus
**Scale/Scope**: Unlock screen, first-run setup screen, loading state, shared auth visual shell; `src/app/App.tsx`, `src/styles/globals.css`, frontend tests

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Local-Only Data Sovereignty**: PASS — visual treatment is pure local CSS/inline SVG; no remote images, fonts, or network calls.
- **II. Security-First Cryptographic Integrity**: PASS — no crypto, storage, or auth-logic changes; Rust backend untouched.
- **III. Zero-Trust Secret Handling**: PASS — master password stays transient in existing state; cleared on create/unlock; never logged, persisted, placed in URLs/DOM attributes, or echoed in errors. Login card is purely presentational.
- **IV. Minimal Attack Surface & Dependency Discipline**: PASS — no new dependencies, permissions, IPC commands, or files beyond a small presentational shell; smallest complete UI change.
- **V. Verifiable Quality**: PASS — add focused UI tests (unlock screen rendering, error display, setup screen fields/warning, password clearing) and preserve security/storage regression tests; manual quickstart for visual acceptance.

Post-design re-check: PASS (design artifacts introduce no violations).

## Project Structure

### Documentation (this feature)

```text
specs/006-login-ui-redesign/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── ui-contract.md
├── checklists/
│   └── requirements.md
└── tasks.md              # created by /speckit.tasks
```

### Source Code (repository root)

```text
src/
├── app/App.tsx           # unlock/setup/loading screens + shared auth visual shell
├── styles/globals.css    # optional local decorative background/utility styles
├── lib/tauri.ts          # unchanged API wrapper
└── types/vault.ts        # unchanged types

tests/
├── login-ui.test.tsx     # new focused login-screen UI tests
├── vault-ui.test.tsx     # existing dashboard tests (unchanged or selector-safe)
└── vault-security-storage.test.tsx  # existing security regression (unchanged)
```

**Structure Decision**: Keep the existing single-frontend structure. Add a small local presentational auth shell/helper within `src/app/App.tsx` (no new abstraction layers) and add decorative CSS to `src/styles/globals.css` if Tailwind arbitrary values are insufficient. Only new test file `tests/login-ui.test.tsx` plus existing tests.

## Phase 0: Research (summary)

See [research.md](./research.md):
- Use pure CSS gradients + soft geometric shapes + subtle inline SVG brand mark for the background; no image/font downloads.
- Shared auth card component for unlock, setup, and loading states to guarantee visual consistency.
- Keep all existing `api.*` calls and validation logic untouched; only restructure JSX/classNames and labels/aria attributes.
- Verify behavior with RTL tests for both screens and existing suites.

## Phase 1: Design & Contracts

- Data model: [data-model.md](./data-model.md) (transient UI state only).
- UI contract: [contracts/ui-contract.md](./contracts/ui-contract.md).
- Validation guide: [quickstart.md](./quickstart.md).

## Complexity Tracking

> No violations.
