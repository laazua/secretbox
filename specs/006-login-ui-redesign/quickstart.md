# Quickstart / Validation: Login UI Redesign

## Automated
```powershell
pnpm lint
pnpm test
pnpm build
cargo test --manifest-path src-tauri/Cargo.toml
```

Expected: all pass; new login UI tests in `tests/login-ui.test.tsx` and existing UI/security tests green.

## Manual (Windows GUI)
1. **First-run setup**: Delete/rename local `secretbox.db` (or use fresh copy of portable package) and launch. Verify:
   - Background has visible layered decoration (not blank/flat).
   - Card shows brand mark, title, guidance, two labeled password inputs, unrecoverable warning, primary button, security footnote.
   - Mismatched or short password shows clear error inside card, not echoing the password.
   - Valid password creates vault and enters dashboard unchanged.
2. **Unlock screen**: Lock the vault (or restart). Verify:
   - Same visual language/background as setup; card is centered and refined, not plain.
   - Wrong password shows clear error; password field remains usable.
   - Correct password unlocks and password field is cleared; dashboard/drawers behave as before.
3. **States**: Trigger busy state (slow click/double click) — button disabled and no duplicate submit. Long error text wraps without breaking layout.
4. **Responsive**: Resize window narrow (~360px width) and short (~480px height). Form remains usable and scrolls, with no clipped controls.
5. **Keyboard/Accessibility**: Tab through fields and buttons; focus outlines visible; Enter submits unlock. 
6. **Offline/security**: Disconnect network; all visuals still render. Confirm no password appears in browser storage, URL, or logs.

See [contracts/ui-contract.md](./contracts/ui-contract.md) for detailed UI expectations.
