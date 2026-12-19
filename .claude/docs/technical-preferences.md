# Technical Preferences

<!-- project.yaml at the repo root is the machine-readable source of truth for
     engine, specialists, naming, performance, platform, and testing.framework.
     This file is the human-readable LEGACY FALLBACK: agents and skills resolve
     each key from project.yaml first and fall back here only when the
     project.yaml key is absent. /setup-engine dual-writes both.
     Forbidden patterns and allowed libraries are NOT migrated — they live only
     in this file. Populated by /setup-engine; updated as decisions are made. -->

## Engine & Language

- **Engine**: Web (Vite 8.4.4, Phaser 4.2.1)
- **Language**: TypeScript 7.0.2
- **Rendering**: Phaser 4
- **Physics**: none (the kite and string simulation is the game's own shared TypeScript module)

## Input & Platform

<!-- Written by /setup-engine. Read by /ux-design, /ux-review, /test-setup, /team-ui, and /dev-story -->
<!-- to scope interaction specs, test helpers, and implementation to the correct input methods. -->

- **Target Platforms**: Web (mobile browsers first, desktop browsers)
- **Input Methods**: Touch, Keyboard/Mouse
- **Primary Input**: Touch (right-thumb charkhi lever, left-thumb tap and swipe)
- **Gamepad Support**: None
- **Touch Support**: Full
- **Platform Notes**: Landscape; every action reachable by touch with no hover-only interactions. Desktop: LMB drag or W for the lever, Space for thumka, Q for kanni flip.

## Naming Conventions

- **Classes**: PascalCase, also types and interfaces (e.g., `GameHook`)
- **Variables**: camelCase, also functions (e.g., `newState()`)
- **Signals/Events**: handlers named `on<Event>` (e.g., `onCut`)
- **Files**: kebab-case (e.g., `rules.ts`)
- **Scenes/Prefabs**: snake_case
- **Constants**: SCREAMING_SNAKE at module level (e.g., `STEP`)

## Performance Budgets

- **Target Framerate**: [TO BE CONFIGURED]
- **Frame Budget**: [TO BE CONFIGURED]
- **Draw Calls**: [TO BE CONFIGURED]
- **Memory Ceiling**: [TO BE CONFIGURED]

## Testing

- **Framework**: Vitest (unit, `tests/unit/`), Playwright (integration, `tests/integration/`)
- **Minimum Coverage**: [TO BE CONFIGURED]
- **Required Tests**: Balance formulas, gameplay systems, networking (if applicable)

## Forbidden Patterns

<!-- Add patterns that should never appear in this project's codebase -->
- [None configured yet — add as architectural decisions are made]

## Allowed Libraries / Addons

<!-- Add approved third-party dependencies here -->
- [None configured yet — add as dependencies are approved]

## Architecture Decisions Log

<!-- Quick reference linking to full ADRs in docs/architecture/ -->
- [No ADRs yet — use /architecture-decision to create one]

## Engine Specialists

<!-- Written by /setup-engine when engine is configured. -->
<!-- Read by /code-review, /architecture-decision, /architecture-review, and team skills -->
<!-- to know which specialist to spawn for engine-specific validation. -->

- **Primary**: lead-programmer (Web has no engine specialist agent)
- **Language/Code Specialist**: lead-programmer
- **Shader Specialist**: lead-programmer
- **UI Specialist**: lead-programmer
- **Additional Specialists**: none
- **Routing Notes**: engine work and API checks go to lead-programmer against `docs/engine-reference/web/`

### File Extension Routing

<!-- Skills use this table to select the right specialist per file type. -->
<!-- If a row says [TO BE CONFIGURED], fall back to Primary for that file type. -->

| File Extension / Type | Specialist to Spawn |
|-----------------------|---------------------|
| Game code (primary language) | lead-programmer |
| Shader / material files | lead-programmer |
| UI / screen files | lead-programmer |
| Scene / prefab / level files | [TO BE CONFIGURED] |
| Native extension / plugin files | [TO BE CONFIGURED] |
| General architecture review | Primary |
