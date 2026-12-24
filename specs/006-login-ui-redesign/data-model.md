# Data Model: Login UI Redesign

This feature adds no persisted data or new entities. It only restructures transient UI state already present in `src/app/App.tsx`.

## VaultStatus (existing, read from backend)
- `exists`: whether a vault has been initialized.
- `unlocked`: whether the vault session is unlocked.
- `autoLockTimeoutSeconds`: informational auto-lock duration.

## Auth Form State (existing, transient React state)
| Field | Type | Rules / Lifecycle |
|---|---|---|
| `status` | `VaultStatus \| null` | Loaded on mount; `null` renders styled loading screen. |
| `master` | `string` | Master password input; masked `type="password"`; cleared after successful create or unlock; never persisted/logged. |
| `confirm` | `string` | Confirmation input on setup only; cleared after successful create; never persisted/logged. |
| `busy` | `boolean` | True during create/unlock; disables primary action and prevents duplicate submit. |
| `error` | `string` | Error message; must never include the entered password. |
| `notice` | `string` | Non-sensitive status/security notice. |

## Presentational State/Props
- **AuthScreenVariant**: `"create" | "unlock"` — selects title, description, fields, and primary action text.
- **AuthShell**: shared visual frame (layered background, brand mark, centered glass card); receives title/eyebrow/description/children/footer.
- **Feedback region**: error/notice block with wrapping text and `role="alert"`/`aria-live`.

## State Transitions (unchanged)
- `!status` → loading screen.
- `status.exists === false` → first-run setup screen.
- `status.exists && !status.unlocked` → unlock screen.
- `status.unlocked` → existing dashboard (unchanged).
