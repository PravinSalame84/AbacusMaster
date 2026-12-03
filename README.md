# Abacus Master
A React + Vite maths platform for kids: **Mathematics Competitions** (Calendar, Squares, Sum of Squares, Cubes, Mixed Olympiad × 5 levels), plus the interactive soroban, 10 tutorial lessons, practice, timed abacus exams and live multiplayer races.

## Competitions
- Question generators live in `src/math/generators.js`. Every template has an independent `ok()` check; a question is discarded unless exactly one of its four options passes it. Add a category by adding templates and a `CATEGORIES` entry.
- Level defaults (question count, minutes, marks, negative marking) are in `LEVELS`.
- Attempts auto-save to the browser and survive refresh; the timer is deadline-based and auto-submits.
- Results, streaks, XP and badges are stored per device (localStorage). Rank/percentile are intentionally not shown until a server keeps everyone's results.

## Test
`npm test` runs 70+ tests: every generator is checked across thousands of seeds, plus the full competition flow.

## Run
1. Install Node.js 18+ from nodejs.org
2. In this folder run `npm install`, then `npm run dev`
3. Open the address shown (usually http://localhost:5173). On your phone use the Network address on the same Wi-Fi.

## Online multiplayer
Open a second terminal and run `npm run server` (port 3001). Then use the Compete tab: one player creates a room and shares the 4-digit code, others join. Friends on the same Wi-Fi open the Network address. To play over the internet, host the server somewhere that supports WebSockets and set `VITE_WS_URL=wss://your-server` before `npm run build`.

`npm run build` makes a deployable site in `dist/`.
