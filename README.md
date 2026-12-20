# Sudoku Blitz

A mobile-only Sudoku game built around Spotlight Lock-On Blitz: the board highlights the next immediately deducible cell, and one tap on the colour pad places the digit.

## Features

- 90-second Blitz sprints with score, streak multiplier, Fever, and cascading boards
- Deterministic Daily Blitz (`YYYY-MM-DD`) with month crowns, trophies, and a 2026 year archive
- Classic untimed 9×9 plus optional 4×4 and 6×6 puzzles
- Unique-solution generator and logical grader in `src/engine`
- Marquee readout uses m6x11plus by Daniel Linssen (free with attribution)

## Scripts

```bash
npm install
npm run dev
npm test
npm run build
```
