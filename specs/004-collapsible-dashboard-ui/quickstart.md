# Quickstart / Validation: Collapsible Dashboard UI

## Automated

```powershell
pnpm lint
pnpm test
pnpm build
cargo test --manifest-path src-tauri/Cargo.toml
```

## Manual

1. Unlock vault -> dashboard shows clear blocks with collapse controls for Spaces and Record Editor.
2. Collapse Spaces -> record list/search still usable; expand -> space actions work.
3. Collapse Record Editor -> list/copy/lock still usable.
4. Click Edit on a record while editor collapsed -> editor opens with record data.
5. Collapse/expand on narrow window -> no overlap, controls reachable.
6. Lock/unlock -> sensitive data cleared; layout still works.
7. Regression: create/rename/delete space, create/edit/move/delete record, search scope, copy/auto-hide behavior unchanged.
