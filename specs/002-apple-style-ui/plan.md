# Implementation Plan: Apple-Style UI Refresh

**Branch**: `002-apple-style-ui` | **Date**: 2026-12-23 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/002-apple-style-ui/spec.md`

## Summary

Refresh SecretBox MVP screens (setup, unlock, main vault) with a calm Apple-style visual language while preserving all existing security and vault behaviors. Implementation is frontend-only (React + Tailwind + existing component structure), with no backend/crypto/storage contract changes.

## Technical Context

**Language/Version**: TypeScript 5.x, React 18, Rust 1.75+ (unchanged, no backend changes)  
**Primary Dependencies**: Existing Vite + Tailwind CSS + Tauri 2 + @tauri-apps/api; no new dependencies  
**Storage**: N/A (no data model/storage changes)  
**Testing**: Vitest + React Testing Library (`pnpm test`), TypeScript lint (`pnpm lint`), existing Rust tests (`cargo test`) as regression guard  
**Target Platform**: Windows desktop (Tauri/WebView2), portable exe distribution  
**Project Type**: Desktop app (Tauri backend + React frontend)  
**Performance Goals**: No perceptible UI lag; keep existing local operations immediate  
**Constraints**: Offline-only; no new network/telemetry; no security behavior regression; keep master password/record secrets out of frontend persistent storage; preserve fixed 5-minute auto-lock behavior and copy safety  
**Scale/Scope**: 3 screens/states in one SPA (`src/app/App.tsx`) plus global styles

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Local-Only / Zero Cloud**: PASS. Visual-only changes; no network calls.
- **II. Security-First**: PASS. No crypto/auth/storage logic changes.
- **III. Tauri + React + Rust**: PASS. Stays within existing stack.
- **IV. Minimal Attack Surface**: PASS. No new deps, permissions, or commands.
- **V. Tests Required**: PASS (with scope). UI behavior covered by existing/updated frontend tests; Rust tests remain regression guard; manual quickstart A–J required.
- **VI. Simplicity / YAGNI**: PASS. Restyle existing screens; no new features.

Post-design re-check: PASS (no constitution violations).

## Project Structure

### Documentation (this feature)

```text
specs/002-apple-style-ui/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── ui-contract.md
└── tasks.md             # created by /speckit.tasks
```

### Source Code (repository root)

```text
src/
├── app/
│   └── App.tsx          # main UI structure/states (update)
├── styles/
│   └── globals.css      # global visual tokens/base styles (update)
├── lib/
│   └── tauri.ts         # unchanged
└── types/
    └── vault.ts         # unchanged

tests/
├── vault-ui.test.tsx              # update as needed for stable behavior
└── vault-security-storage.test.tsx # regression guard

src-tauri/
└── (no changes)
```

**Structure Decision**: Single desktop-app project. Frontend-only change limited to `src/app/App.tsx` and `src/styles/globals.css`, with test adjustments only where selectors/text coupling requires.

## Complexity Tracking

> No constitution violations.
