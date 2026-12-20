# Daily Micro-Roguelike

A fast, 2–3 minute daily chain-reaction puzzle roguelike built with **React**, **TypeScript**, **Tailwind CSS**, and **HTML5 Canvas**.

Every day (`YYYY-MM-DD`) generates a deterministic 3-wave board sequence and passive relic drafts using a seeded PRNG (`cyrb128` + `Mulberry32`), ensuring every player faces the exact same Daily Challenge.

## Features

- **6x6 Chain-Reaction Grid**: Click blocks to trigger elemental pulses (**Fire** 3x3 blast, **Ice** frost nova + 2x next-hit freeze, **Lightning** full-row arc, **Neutral Core** bonus points). Blocks reduced to 0 HP automatically cascade into chain reactions.
- **3-Wave Roguelike Progression**: Clear Wave 1 (*Perimeter Breach*), Wave 2 (*Core Surge*), and Wave 3 (*Apex Protocol*) within your turn limit by hitting the target score or wiping the board for a Full Clear bonus.
- **Seeded Relic Drafts**: Between waves, choose 1 of 3 deterministic passive relics (12 total relics such as *Pyroclast Core*, *Overclock Trigger*, *Cross-Circuit*, *Permafrost Lens*, *Thermal Shock*, and more).
- **HTML5 Canvas VFX & Web Audio**: 60fps Canvas rendering with DPR scaling, hover target reticles, subtle screen shake, shockwaves, jagged lightning beams, glowing particles, floating damage numbers, and synthesized arcade audio.
- **Multi-Language Support (EN / PT / ES)**: Switch instantly between English, Portuguese, and Spanish directly in the header, with automatic browser language detection and persistence.
- **Daily Lock, Streaks & Spoiler-Free Sharing**:
  - `localStorage` tracks win history, current/best streaks, and locks today's official daily run upon completion.
  - Copy a Wordle-style spoiler-free emoji summary with one click.
  - Play unlimited **Random Practice Mode** runs anytime.

## Prerequisites

This project uses [mise](https://mise.jdx.dev/) for tool management (`node`, `pnpm`, `task`) and [Task](https://taskfile.dev/) for organized workflows.

## Getting Started

```bash
# Install tools and dependencies
task setup

# Start the development server
task dev
```

## Available Tasks

Run `task` to list all commands:

| Command | Description |
| --- | --- |
| `task setup` | Install mise tools and pnpm dependencies |
| `task dev` | Start Vite development server |
| `task build` | Typecheck and build production bundle |
| `task preview` | Preview the production build locally |
| `task test` | Run Vitest unit tests |
| `task lint` | Run ESLint |
| `task typecheck` | Run TypeScript compiler check |
| `task check` | Run typecheck, lint, tests, and build |
| `task clean` | Remove `dist/` build artifacts |
