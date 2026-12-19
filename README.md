# Sudoku

A mobile-only Sudoku game with colour-coded tiles, daily challenges, and a logical puzzle engine.

## Features

- Unique-solution 9×9 puzzles graded by human solving techniques: Easy, Medium, Hard, Ultra Hard
- Optional 4×4 and 6×6 shorter puzzles
- Colour Tiles and Classic Black & White styles on a warm stone canvas
- Deterministic daily challenges (`YYYY-MM-DD`) with month crowns, trophies, and a full-year tracker
- Auto-saved games in `localStorage`

## Scripts

```bash
npm install
npm run dev
npm test
npm run build
```

## Engine

The puzzle engine lives in `src/engine` and has no UI coupling. 9×9 generation uses a seeded PRNG, a backtracking uniqueness check that stops at two solutions, and a technique grader (singles → pairs/locked candidates → triples/X-Wing → swordfish/wings/coloring/branching). Daily puzzles are keyed by `YYYY-MM-DD`.
