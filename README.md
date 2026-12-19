# Ninefold

A mobile-first Sudoku game with a real logical puzzle engine, daily challenges, and a high-contrast dark interface.

## Features

- Unique-solution puzzles graded by human solving techniques: Easy, Medium, Hard, Ultra Hard
- Deterministic daily challenges (`YYYY-MM-DD`) with weekday difficulty rotation
- Month and full-year progress tracking, streaks, and local persistence
- Mobile-first play surface plus desktop keyboard controls
- Auto-saved games in `localStorage`

## Scripts

```bash
npm install
npm run dev
npm test
npm run build
```

## Engine

The puzzle engine lives in `src/engine` and has no UI coupling. Generation uses a seeded PRNG, a backtracking uniqueness check that stops at two solutions, and a technique grader (singles → pairs/locked candidates → triples/X-Wing → swordfish/wings/coloring/branching).
