# Quickstart / Validation: Dashboard Space Dropdown & UI Polish

## Automated
```powershell
pnpm lint
pnpm test
pnpm build
cargo test --manifest-path src-tauri/Cargo.toml
```

Expected: all pass; dropdown/space tests and existing login/dashboard/security tests green.

## Manual (Windows GUI)
1. Unlock vault -> dashboard shows refined background/header/search/record cards consistent with login visual style.
2. Space dropdown on main page lists all spaces with counts; selecting another space switches label, resets search, and refreshes the record list. Keyboard (Tab/arrow/Enter) and click-outside work; no need to open drawer to switch spaces.
3. Open `管理空间` drawer -> no space selection controls; create a new space, rename a space, delete an empty space; dropdown updates immediately. Non-empty/default/last deletion restrictions behave as before.
4. Record flows: create/edit/move record via record drawer; search; reveal/hide; copy with 30s timed clear; delete with confirmation.
5. Lock manually or via inactivity/window hide -> login screen shown; lock again and unlock -> dashboard resets safely, no secrets persisted.
6. Resize narrow (~360px): header, dropdown, search, and record cards remain usable without clipping.

See [contracts/ui-contract.md](./contracts/ui-contract.md) for detailed expectations.
