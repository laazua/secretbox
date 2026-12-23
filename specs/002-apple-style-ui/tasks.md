# Tasks: Apple-Style UI Refresh

**Input**: Design documents from `/specs/002-apple-style-ui/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/

**Tests**: Not explicitly requested by spec; include existing automated checks as regression validation (constitution requires no regressions).

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm baseline and prepare visual refresh scope

- [x] T001 Review current UI structure and existing behavior constraints in `src/app/App.tsx`, `src/styles/globals.css`, and `specs/002-apple-style-ui/contracts/ui-contract.md`
- [x] T002 Capture baseline automated check status (`pnpm lint`, `pnpm test`) using `package.json` scripts before UI edits

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared visual foundation used by all screens

**⚠️ CRITICAL**: No user story work should begin until this phase is complete

- [x] T003 Define Apple-style base theme tokens (font stack, colors, radius, shadow, focus) in `src/styles/globals.css`
- [x] T004 Define reusable Tailwind class patterns/structure for cards, inputs, buttons, notices, and layout containers in `src/app/App.tsx` (no behavior changes)

**Checkpoint**: Visual foundation ready - user story UI updates can proceed

---

## Phase 3: User Story 1 - Calm, Clear First Impression (Priority: P1) 🎯 MVP

**Goal**: Setup and unlock screens feel calm, clear, and trustworthy.

**Independent Test**: Open fresh vault and locked-vault states; confirm setup/unlock layouts are readable and all existing setup/unlock/lock actions still work.

### Implementation for User Story 1

- [x] T005 [US1] Restyle setup (first-run) screen layout and copy hierarchy in `src/app/App.tsx` while preserving create-vault behavior and warnings
- [x] T006 [US1] Restyle locked/unlock screen layout and error/notice presentation in `src/app/App.tsx` while preserving unlock behavior
- [x] T007 [US1] Verify setup/unlock focus, contrast, and responsive spacing in `src/app/App.tsx` and `src/styles/globals.css`

**Checkpoint**: US1 complete - setup/unlock screens usable and visually consistent

---

## Phase 4: User Story 2 - Efficient Daily Vault Use (Priority: P1)

**Goal**: Main vault workspace is easy to scan and use for daily record management.

**Independent Test**: Unlock vault and complete create/search/reveal/copy/edit/delete with clear layout and unchanged behavior.

### Implementation for User Story 2

- [x] T008 [US2] Restyle unlocked header/search/lock controls for clear hierarchy in `src/app/App.tsx`
- [x] T009 [US2] Restyle record editor form (inputs, labels, primary/secondary actions) in `src/app/App.tsx` preserving validation/save/cancel behavior
- [x] T010 [US2] Restyle record list/cards (masked password, reveal/copy/edit/delete, tags/notes/empty state) in `src/app/App.tsx`
- [x] T011 [US2] Ensure long text/empty/no-match states remain readable and non-overlapping in `src/app/App.tsx` and `src/styles/globals.css`

**Checkpoint**: US2 complete - daily vault management flows visually clear and functional

---

## Phase 5: User Story 3 - Consistent Security Status (Priority: P2)

**Goal**: Security status and safety cues remain obvious after redesign.

**Independent Test**: Observe lock/unlock/auto-lock/copy flows; confirm notices and masked/cleared state remain clear.

### Implementation for User Story 3

- [x] T012 [US3] Standardize success/error/security notice styling and placement in `src/app/App.tsx`
- [x] T013 [US3] Make local-only/auto-lock/non-recoverable cues consistently visible across setup/locked/unlocked states in `src/app/App.tsx`
- [x] T014 [US3] Confirm locked-state UI clears visible record content after redesign (manual/auto/hidden lock paths) in `src/app/App.tsx`

**Checkpoint**: US3 complete - security cues and lock-state clarity preserved

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Regression validation and delivery

- [x] T015 [P] Update UI tests only if required by text/structure changes in `tests/vault-ui.test.tsx` and `tests/vault-security-storage.test.tsx`
- [x] T016 Run automated regression checks (`pnpm lint`, `pnpm test`, `pnpm build`) defined in `package.json`
- [ ] T017 Run manual visual/behavior validation per `specs/002-apple-style-ui/quickstart.md` and record results
- [x] T018 Rebuild Windows portable package if UI changed (`pnpm tauri build --target x86_64-pc-windows-gnu --no-bundle`) and update `dist-release/`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies
- **Foundational (Phase 2)**: Depends on Phase 1 - blocks user stories
- **User Stories (Phase 3-5)**: Depend on Phase 2; execute in priority order (US1 -> US2 -> US3) because they share `src/app/App.tsx`
- **Polish (Phase 6)**: Depends on desired user stories complete

### User Story Dependencies

- **US1 (P1)**: After Foundational; no dependency on other stories
- **US2 (P1)**: After US1 recommended (same file) but independently testable by unlocked-vault flows
- **US3 (P2)**: After US1/US2 recommended (same file); validates cross-state notices/lock cues

### Parallel Opportunities

- Limited because primary work is in `src/app/App.tsx`.
- T015 can run in parallel with T017/T018 preparation after implementation stabilizes.

---

## Parallel Example: User Story 2

```text
# Same file constraint: run sequentially
T008 -> T009 -> T010 -> T011 (all in src/app/App.tsx)
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1-2
2. Complete US1 (setup/unlock)
3. Validate US1 independently
4. Stop/demo if needed

### Incremental Delivery

1. Foundation ready
2. US1 setup/unlock refresh
3. US2 main vault refresh
4. US3 security-cue polish
5. Regression checks + rebuild package

---

## Notes

- No backend/Rust/crypto changes.
- Preserve all existing behavior and security constraints.
- Avoid new dependencies.
- Keep selectors/text stable where tests rely on them; update tests only when necessary.
