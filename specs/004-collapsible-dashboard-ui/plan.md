# Implementation Plan: Collapsible Dashboard UI

**Branch**: `004-collapsible-dashboard-ui` | **Date**: 2026-12-24 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/004-collapsible-dashboard-ui/spec.md`

## Summary

Redesign the unlocked dashboard to reduce visual clutter by grouping content into clear blocks and making secondary blocks (Spaces, Record editor) collapsible. Keep the record list/search as the primary always-visible area and preserve all existing behaviors.

## Technical Context

**Language/Version**: TypeScript 5.x + React 18  
**Primary Dependencies**: Existing React/Tailwind/shadcn-style stack only (no new deps)  
**Storage**: N/A (in-memory UI state only; no persistence)  
**Testing**: `pnpm test` (Vitest/RTL), `pnpm lint`, `pnpm build`, manual quickstart  
**Target Platform**: Windows desktop (Tauri/WebView2)  
**Project Type**: Desktop app frontend  
**Performance Goals**: Instant local UI toggle  
**Constraints**: No new permissions/network; no sensitive data persistence; preserve lock/copy/space/record flows  
**Scale/Scope**: Single page (`src/app/App.tsx`) + small style/test updates

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Local-Only**: PASS. No network.
- **II. Security-First**: PASS. No secret storage changes; lock/clear behavior preserved.
- **III. Tauri + React + Rust**: PASS. Frontend-only.
- **IV. Minimal Attack Surface**: PASS. No deps/permissions.
- **V. Tests Required**: PASS. Update/add UI tests for collapse behavior and regressions.
- **VI. Simplicity**: PASS. Local component state only.

Post-design re-check: PASS.

## Project Structure

### Documentation (this feature)

```text
specs/004-collapsible-dashboard-ui/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── ui-contract.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── app/App.tsx              # layout + collapsible blocks
├── styles/globals.css       # small layout helpers if needed
└── types/vault.ts           # unchanged

tests/
└── vault-ui.test.tsx        # update/add collapse regression tests
```

**Structure Decision**: Single-file UI refactor in existing app; no new modules.

## Complexity Tracking

> No constitution violations.
