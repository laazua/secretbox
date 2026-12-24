# Quickstart / Validation: Drawer Dashboard UI

## Automated
```powershell
pnpm lint
pnpm test
pnpm build
cargo test --manifest-path src-tauri/Cargo.toml
```

## Manual
1. Unlock -> main page shows search+records only (no flat spaces/editor blocks).
2. Open Spaces drawer -> select/create/rename/delete space works.
3. Open New Record drawer -> create record works.
4. Click Edit -> record drawer opens with data; save/move works.
5. Close drawers via close button; main view usable.
6. Lock/auto-lock/hide lock clears sensitive UI; copy behavior unchanged.
