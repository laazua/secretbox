# UI Contract: Login UI Redesign

## Scope
Applies only to the pre-unlock screens in `src/app/App.tsx`: loading, first-run setup, and unlock. The unlocked dashboard/drawer UI is unchanged.

## Shared visual frame (both login screens)
- Full-viewport layered background using local CSS only (no remote images/fonts/network).
- Centered card with glass/surface treatment, rounded corners, subtle border/shadow, and generous spacing.
- Brand identity block (local inline SVG mark + "SecretBox" eyebrow).
- Clear hierarchy: title, one-line guidance, form content, error/notice feedback, primary action, subtle security footnote.
- Vertically scrollable on short windows; horizontally comfortable down to 360 logical px.
- Loading state uses the same background/frame so there is no plain-page flash.

## Unlock Screen
- Title: `解锁 SecretBox` (or equivalent clear unlock title).
- Guidance: local vault access explanation.
- One labeled password input (`type="password"`), Enter submits via existing handler, placeholder retained.
- Primary button `解锁`, disabled while busy, visible disabled/busy styling.
- Error and notice messages render inside the card, wrap long text, and never contain the entered password.
- Security footnote confirms local offline storage and fixed 5-minute auto-lock.

## First-Run Setup Screen
- Shares background/frame and visual hierarchy with unlock.
- Title: `创建密码库` (or equivalent), guidance explains first use and unrecoverable master password.
- Fields: `主密码（至少 10 位）` and `确认主密码`, both `type="password"`, labeled, with the unrecoverable-password warning visibly emphasized.
- Primary button `创建密码库`; busy/disabled state supported.
- Footnote states offline/local storage and fixed 5-minute auto-lock.
- Mismatch/length/backend errors display inside the card without echoing passwords.

## Interaction & Accessibility
- Labels associated with inputs; visible keyboard focus ring on inputs and buttons.
- Tab order follows visual order; Enter in password input preserves existing submit behavior.
- Busy state prevents duplicate submission.
- Error/notice feedback exposed via `role="alert"` (error) and `aria-live="polite"` (notice) or equivalent.
- No master password value in URLs, DOM attributes, storage, console logs, or error text.
- No new Tauri commands, permissions, dependencies, or network requests.

## Preserved behavior
- `handleCreateVault` / `handleUnlock` flows, validation errors, state clearing on success, backend IPC calls, and dashboard behavior remain as implemented in 001/003/005.
