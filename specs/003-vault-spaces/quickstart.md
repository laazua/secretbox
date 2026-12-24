# Quickstart / Validation: Vault Spaces

## Automated

```powershell
cargo test --manifest-path src-tauri/Cargo.toml
pnpm lint
pnpm test
pnpm build
```

## Manual

1. **Migration/default space**: Open existing vault with old records -> records visible in default space.
2. **Create spaces**: Create "Work" and "Personal" -> both listed.
3. **Scoped create/list**: In Work create record A; in Personal create record B -> each visible only in its space.
4. **Move record**: Move A to Personal -> A no longer in Work.
5. **Rename**: Rename Work -> name updates, records preserved.
6. **Delete empty**: Delete empty space -> removed.
7. **Delete non-empty blocked**: Try delete space with records -> blocked with clear message, records remain.
8. **Search scope**: Search term present in other space -> no result in current space.
9. **Security regression**: lock/unlock/auto-lock/copy/no-plaintext DB still pass.
