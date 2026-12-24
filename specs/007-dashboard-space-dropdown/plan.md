# Implementation Plan: Dashboard Space Dropdown & UI Polish

**Branch**: `007-dashboard-space-dropdown` | **Date**: 2026-12-24 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/007-dashboard-space-dropdown/spec.md`

## Summary

Move active-space selection out of the spaces drawer into a main-page dropdown on the unlocked dashboard, reduce the spaces drawer to management actions (create/rename/delete per space), and polish the post-login dashboard to match the upgraded login visual language. Pure frontend change in `src/app/App.tsx` + `src/styles/globals.css`, focused tests, no new dependencies/permissions/network, preserving all space/record/security behaviors.

## Technical Context

**Language/Version**: TypeScript 5.x + React 18
**Primary Dependencies**: Existing React + Tailwind stack only (no new dependencies)
**Storage**: N/A (transient UI state only; space/record data remains in Rust backend via existing IPC)
**Testing**: Vitest + React Testing Library; `pnpm lint`, `pnpm test`, `pnpm build`, `cargo test`; manual Windows quickstart
**Target Platform**: Windows desktop (Tauri 2 / WebView2)
**Project Type**: Desktop app frontend
**Performance Goals**: Instant space switching via existing `list_password_records` fetch; no new IPC commands; smooth CSS-only polish
**Constraints**: Offline/local-only visuals; no remote assets/fonts; no new Tauri permissions/commands; preserve space scoping/default/last-delete rules, record CRUD/search/move, masking/reveal/copy/timed clear, lock/auto-lock/visibility lock, and no sensitive web storage
**Scale/Scope**: Unlocked dashboard header, space dropdown, spaces management drawer, search bar, record list/empty state, record card styling; `src/app/App.tsx`, `src/styles/globals.css`, `tests/vault-ui.test.tsx`, new/updated space dropdown tests

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Local-Only Data Sovereignty**: PASS — CSS-only visual polish, no remote assets or network.
- **II. Security-First Cryptographic Integrity**: PASS — no crypto/backend changes; Rust commands and validation unchanged.
- **III. Zero-Trust Secret Handling**: PASS — password masking/reveal/copy/clear and lock-time UI state clearing preserved; dropdown only handles non-secret space names/counts; no secrets in storage/URL/logs.
- **IV. Minimal Attack Surface & Dependency Discipline**: PASS — native HTML `<select>` for space switching, no new libraries or permissions; smallest complete UI change.
- **V. Verifiable Quality**: PASS — update/add RTL tests for dropdown switching, drawer management-only behavior, record workflow regression, and lock-clears-dropdown behavior; manual quickstart for visual acceptance.

Post-design re-check: PASS.

## Project Structure

### Documentation (this feature)

```text
specs/007-dashboard-space-dropdown/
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
├── app/App.tsx           # dashboard header/dropdown/spaces drawer/record list polish
├── styles/globals.css    # dashboard background/surface utility styles
├── lib/tauri.ts          # unchanged
└── types/vault.ts        # unchanged

tests/
├── vault-ui.test.tsx     # update space selection tests + dashboard regression
├── dashboard-space-dropdown.test.tsx  # new focused dropdown/space management tests
├── login-ui.test.tsx     # unchanged regression
└── vault-security-storage.test.tsx    # unchanged regression
```

**Structure Decision**: Keep the existing single-frontend structure. Add dashboard background styles in `src/styles/globals.css`; implement the dropdown and management changes inside `src/app/App.tsx`; add focused tests. No new abstractions beyond existing local helpers (`Drawer`).

## Phase 0: Research (summary)

See [research.md](./research.md):
- Use a styled native `<select>` for space switching (built-in keyboard/outside-click behavior, minimal code).
- Spaces drawer keeps create + per-space rename/delete management, no selection list.
- Per-space rename/delete handlers take a space id instead of relying on drawer selection.
- Visual polish mirrors 006 auth aesthetic with local CSS.

## Phase 1: Design & Contracts

- Data model: [data-model.md](./data-model.md).
- UI contract: [contracts/ui-contract.md](./contracts/ui-contract.md).
- Validation guide: [quickstart.md](./quickstart.md).

## Complexity Tracking

> No violations.
