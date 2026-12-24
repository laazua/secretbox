# Research: Drawer Dashboard UI

## Decision 1: Drawer implementation
- **Decision**: Inline React drawer components (overlay + panel) in `App.tsx`.
- **Rationale**: No dependency; minimal code.
- **Alternatives**: Radix/Headless UI drawer (new dep).

## Decision 2: Drawer scope
- **Decision**: Spaces drawer and Record drawer; records/search remain main page.
- **Rationale**: Matches user request exactly.
- **Alternatives**: Keep inline blocks.

## Decision 3: Edit flow
- **Decision**: "编辑" opens record drawer prefilled; "新增记录" opens empty drawer.
- **Rationale**: Clear and consistent.
