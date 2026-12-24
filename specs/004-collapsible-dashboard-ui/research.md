# Research: Collapsible Dashboard UI

## Decision 1: Collapse mechanism
- **Decision**: Use local React state per block (`spacesOpen`, `editorOpen`) with button toggles.
- **Rationale**: Simplest, no deps, easy to test.
- **Alternatives considered**: Accordion library (unneeded dependency), persisted settings (not required).

## Decision 2: Which blocks collapse
- **Decision**: Make Spaces and Record Editor collapsible; keep header/search and record list always visible.
- **Rationale**: Matches user complaint (flat/clutter) while preserving primary task (find/use records).
- **Alternatives considered**: Collapse everything (hides primary actions), make list collapsible (harmful).

## Decision 3: Edit interaction
- **Decision**: Auto-expand editor when user clicks Edit.
- **Rationale**: Prevents "edit blocked by collapsed form".
- **Alternatives considered**: Show toast only (extra friction).
