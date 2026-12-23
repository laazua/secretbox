# Research: Apple-Style UI Refresh

## Decision 1: Visual language
- **Decision**: Use a light, calm Apple-inspired style: system font stack (SF Pro fallback), neutral gray background, white surfaces, subtle borders/shadows, 10–14px radii, one blue accent for primary actions, muted semantic colors for success/error.
- **Rationale**: Matches "Apple UI style" request while keeping security-product tone trustworthy and readable.
- **Alternatives considered**: Dark theme (deferred; not requested), heavy glassmorphism (hurts readability/contrast), new UI library (unnecessary).

## Decision 2: Scope boundary
- **Decision**: Restyle existing setup/unlock/main screens only; no new features, routes, or backend changes.
- **Rationale**: User requested UI optimization; preserves MVP stability and constitution.
- **Alternatives considered**: Full component refactor (higher regression risk), adding settings/theme toggle (out of scope).

## Decision 3: Implementation approach
- **Decision**: Use existing Tailwind utilities and small global CSS base rules in `src/styles/globals.css`; keep logic in `src/app/App.tsx`.
- **Rationale**: Minimal change, no new dependencies, fast validation.
- **Alternatives considered**: Introducing shadcn component set now (extra churn), CSS framework swap (unnecessary).

## Decision 4: Accessibility/safety
- **Decision**: Preserve labels, focus visibility, contrast, masked-password default, and all lock/copy notices.
- **Rationale**: Visual refresh must not reduce usability or security.
- **Alternatives considered**: Icon-only controls (less clear), low-contrast subtle text (rejected).
