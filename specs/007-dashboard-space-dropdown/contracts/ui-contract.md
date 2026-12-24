# UI Contract: Dashboard Space Dropdown & UI Polish

## Scope
Unlocked dashboard in `src/app/App.tsx`: header, space dropdown, spaces management drawer, search, record list, and record card presentation. Login screens (006) and record editor behavior remain unchanged.

## Main Dashboard Header
- Refined glass/surface treatment and local decorative background consistent with the login aesthetic.
- Brand identity + page title + local/offline/auto-lock status line.
- Space dropdown on the main page: labeled, shows current space, lists all spaces with record counts, switches space via existing select flow, native keyboard/outside-click behavior, full width/truncation on narrow windows.
- Management action (e.g., `管理空间`) opens the spaces drawer; `新增记录` opens the record drawer; `锁定` locks the vault.
- Header controls wrap cleanly on narrow widths.

## Spaces Management Drawer
- Contains create-space input/action and a list of spaces.
- Each space row shows name and record count, plus `重命名` and `删除` actions targeting that row's space.
- Does NOT contain active-space selection controls.
- Existing rules remain: trimmed non-empty name, deletion confirmation, backend blocks non-empty and last/default space deletion.
- After create/rename/delete, dropdown options refresh; if active space is deleted, the next valid/default space becomes active and records reload.

## Search & Record List
- Search input with icon/refined styling and search button; Enter performs search scoped to active space; switching space resets query and reloads.
- Empty state shows a clear message and an explicit `新增记录` action.
- Record cards show: title, username (or placeholder), optional URL, password shown masked (`••••••••`) with `显示`/`隐藏` toggle, `复制` action, optional notes, tags, `编辑`, `删除`.
- Copy, reveal, edit, delete behaviors and error/notice feedback are unchanged.

## Security & Responsiveness
- No secrets in web storage/URLs/logs; masked by default; lock/auto-lock/visibility lock clears sensitive state and closes drawers.
- Layout usable on desktop and narrow (~360px) window widths; no clipped primary controls or unreadable overlap.
- All visuals local; no network requests or remote assets; no new dependencies/permissions/commands.
