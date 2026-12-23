# UI Contract: Apple-Style UI Refresh

No backend/API contract changes. Existing Tauri commands remain unchanged.

## Preserved User-Facing Contract

| Screen/State | Must remain available |
|---|---|
| Setup | Master password input, confirm input, create action, non-recoverable warning, auto-lock notice |
| Locked | Master password input, unlock action, error/notice area |
| Unlocked | Search input + action, manual lock action, record create/edit form, record list, reveal/hide password, copy, edit, delete |
| Feedback | Error notice, success/info notice, copy clear-after-30s notice |
| Security | Password masked by default; no secret values shown in static help text; lock clears visible record content |

## Visual Contract

- Consistent Apple-style layout across all states.
- Primary action visually distinct from secondary actions.
- Readable at 1100x720 desktop size without horizontal scrolling.
