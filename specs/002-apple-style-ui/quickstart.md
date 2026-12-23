# Quickstart / Validation: Apple-Style UI Refresh

## Prerequisites
- Node.js + pnpm
- Rust toolchain
- Windows desktop environment for final visual/manual validation

## Run

```powershell
pnpm install
pnpm tauri dev
```

## Automated Checks

```powershell
pnpm lint
pnpm test
cargo test --manifest-path src-tauri/Cargo.toml
pnpm build
```

## Manual Visual/Behavior Validation

1. **Setup screen (fresh vault)**: clean layout, readable labels, create action clear, warning visible.
2. **Locked screen**: unlock form centered/clear, wrong password shows readable error.
3. **Unlocked main screen**: header/search/list/form visually consistent; primary/secondary actions distinguishable.
4. **Record flows**: create/edit/delete/search/copy/reveal-hide still work.
5. **Security cues**: password masked by default; 5-minute auto-lock and local-only notes visible; lock clears records from view.
6. **Resize**: at ~1100x720 no horizontal scroll; primary actions visible.
7. **Regression**: re-run MVP quickstart A–J critical cases (B, C, D, E, F, I, J).

## Pass Criteria
- All automated checks pass.
- No MVP behavior/security regression.
- UI is visually consistent across setup/locked/unlocked states.
