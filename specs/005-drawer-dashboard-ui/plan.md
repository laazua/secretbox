# Implementation Plan: Drawer Dashboard UI

**Branch**: `005-drawer-dashboard-ui` | **Date**: 2026-12-24 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/005-drawer-dashboard-ui/spec.md`

## Summary

Replace in-page flat spaces/editor blocks with drawer panels. Main unlocked page shows only header/search and records; Spaces and Record (new/edit) open in drawers.

## Technical Context

**Language/Version**: TypeScript 5.x + React 18  
**Primary Dependencies**: Existing React/Tailwind stack only (no new deps)  
**Storage**: N/A (transient UI state only)  
**Testing**: `pnpm lint`, `pnpm test`, `pnpm build`, manual quickstart  
**Target Platform**: Windows desktop (Tauri/WebView2)  
**Project Type**: Desktop app frontend  
**Constraints**: No new permissions/network; preserve security/lock/copy/space/record behavior  
**Scale/Scope**: `src/app/App.tsx` + frontend tests

## Constitution Check

- **Local-Only**: PASS
- **Security-First**: PASS (no sensitive persistence; lock clears state)
- **Tauri + React + Rust**: PASS (frontend only)
- **Minimal Attack Surface**: PASS
- **Tests Required**: PASS
- **Simplicity**: PASS

Post-design re-check: PASS.

## Project Structure

### Documentation

```text
specs/005-drawer-dashboard-ui/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── ui-contract.md
└── tasks.md
```

### Source

```text
src/app/App.tsx
tests/vault-ui.test.tsx
tests/vault-security-storage.test.tsx (only if selector update needed)
```

## Complexity Tracking

> No violations.
