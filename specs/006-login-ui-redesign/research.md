# Research: Login UI Redesign

## Decision: Local pure-CSS layered background with inline SVG brand mark
- **Rationale**: The current screens use a flat `#f5f5f7` fill. A layered background (soft radial color glows, subtle grid/dot or glass shapes, vignette) and a small inline SVG lock/shield mark create depth without any network requests, image files, or new dependencies. Matches the "no remote assets" requirement and Tauri offline guarantee.
- **Alternatives considered**:
  - Remote/generated hero images or web fonts: rejected (network dependency, privacy, offline violation).
  - New animation/icon libraries: rejected (unnecessary dependency, larger bundle).
  - Plain CSS utility gradient only on card: insufficient; user explicitly reported empty background.

## Decision: Shared auth shell for unlock, setup, and loading screens
- **Rationale**: Both login states need the same background, card framing, typography hierarchy, and feedback styling. A single local helper component avoids duplicated class strings while keeping the implementation inside the existing `App.tsx` (no new architectural layer). Loading state gets the same background to avoid a flash of plain page.
- **Alternatives considered**:
  - Separate route/page components: overkill for three small states in one component.
  - Styling each branch independently: duplication risks visual drift.

## Decision: Visual language — calm Apple-like depth
- **Rationale**: Keep the existing palette (`#f5f5f7`, `#1d1d1f`, `#0071e3`, rounded 2xl cards) and add depth via a soft blue/indigo radial glow, faint concentric/arc accents, glass card (`bg-white/80 backdrop-blur`), refined border/shadow, branded icon tile, and a clear hierarchy: brand eyebrow → title → guidance → form → subtle security footnote. Inputs get leading icons if cheap (or stronger focus ring/padding), consistent heights, and clear disabled states.
- **Alternatives considered**:
  - Dark/high-contrast theme: out of spec scope; existing app is light-only.
  - Heavy decorative illustration: risks clutter and readability issues.

## Decision: Preserve form logic and security exactly
- **Rationale**: Only JSX structure, labels, `aria-*`, and presentational styles change. Existing state (`master`, `confirm`, `error`, `notice`, `busy`), handlers (`handleCreateVault`, `handleUnlock`), password clearing on success, validation rules, Enter-to-submit, and backend IPC commands remain untouched. No secret values are added to labels, titles, aria attributes, or logs.
- **Alternatives considered**:
  - Moving auth logic or adding password visibility toggles: not requested; extra UI showing plaintext master password increases shoulder-surfing risk and scope.
  - Changing auth commands/validation: forbidden by spec/constitution.

## Decision: Responsive and accessible layout
- **Rationale**: Use a full-height scrollable container (`min-h-screen`, vertical padding) with a centered card (`w-full max-w-[...]`), so short windows scroll instead of clipping. Inputs keep associated `<label>`s, focus-visible rings, and `aria-live` feedback for errors/notices; buttons show disabled/busy state and prevent duplicate submit.
- **Alternatives considered**:
  - Fixed-height centered layout: clips on short windows.
  - Custom ARIA widgets: unnecessary; native inputs/buttons are accessible by default.

## Decision: Testing approach
- **Rationale**: Add `tests/login-ui.test.tsx` using Vitest + RTL + mocked `@tauri-apps/api/core` to cover: unlock screen renders branded frame/guidance/security note; wrong password shows error without echoing password; successful unlock clears password field state and proceeds; first-run setup renders both fields, length rule, unrecoverable warning; mismatched/invalid setup shows error; loading state renders. Keep existing dashboard and storage-safety tests passing. Manual visual check via Windows quickstart.
- **Alternatives considered**:
  - Snapshot tests: brittle for Tailwind classes; behavior/role queries are more meaningful.
  - Visual regression tooling: no existing setup; out of scope for minimal change.
