# Wordbloom

Grow a word, one letter at a time, until it blooms. An original browser
word game built for the make.fun bounty "Build a Word Game People Want to
Play" (`u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01`).

## The game

You start with a three-letter seed word, like AIR or HAT. Each move you
**grow** it by exactly one letter: your new word must be real, exactly one
letter longer, and keep every letter of the old word. Anagrams are welcome,
so AIR can grow into RAIN, then RAINS, then STRAIN, then STARING, then
GRANITES, then TRIANGLES.

The twist is the growing itself: every word you plant must carry the whole
garden with it, and only **living words** count — your new word must still
be able to grow all the way into a full bloom, so you can never plant into
a dead end. Each round names a **sun letter**: plant it as your new letter
for +25 points. Reach 9 letters for a FULL BLOOM (+100 points). Three wrong
guesses wilt the garden.

- Score: 10 points per letter planted, +25 for the sun letter, +5 per rare
  letter (J, Q, X, Z), +100 for the bloom. Hints cost 15 points (3 per game).
- Controls: type letters on the keyboard, or click the letter buttons.
  Enter plants your word, Backspace takes a letter back, H spends a hint,
  Space starts, N starts a new game.
- A complete game takes about two minutes. Best score is kept in the browser.

## Run it

```sh
node serve.ts            # serves game/ on http://localhost:8080
```

No build step, no network: `game/index.html` plus its ES modules and one
stylesheet, all files under `game/`.

## Files

- `game/index.html` — the page shell
- `game/css/garden.css` — the garden look (cream, leaf green, sun yellow)
- `game/src/config.js` — every tuning number in one place
- `game/src/words.js` — the garden dictionary (~1,650 common English words)
  and the 13 seed words verified to reach a bloom
- `game/src/growth.js` — what counts as growing a word, scoring, hints
- `game/src/state.js` — the game state machine (title, play, over)
- `game/src/render.js` — the three screens, all DOM
- `game/src/input.js` — keyboard and mouse controls
- `game/src/shots.js` — screenshot scenes, played by the real rules
- `game/src/random.js` — the seeded random source (`?seed=N` replays a game)
- `game/src/main.js` — boot and the one loop
- `main.ts` — the make.fun hand-in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` (run locally with
  `MAKEFUN_OUTPUT_DIR=out node main.ts`)
- `screenshots/` — 1-howto (cover), 2-play, 3-feedback, 4-bloom
- `tools/` — dev checks, not shipped: `check-words.mjs` validates the
  dictionary and every seed's path to a bloom; `shoot.mjs` takes the
  screenshots and plays a full game through in headless Chromium

## Validation (local, 2026-12-03)

- `node tools/check-words.mjs`: 1,645 unique words; all 13 seeds bloom.
- `node tools/shoot.mjs`: 4 screenshots (1280x800 JPEG, each under 256 KiB);
  full keyboard playthrough to FULL BLOOM (e.g. RAT → DART → DARTS →
  STARED → DEARTHS → HEADREST → HEADRESTS, score 590); wrong guess costs a
  petal with a plain-words reason; mouse clicks plant; hint reveals a living
  growth; three wrong guesses wilt the game. No page errors.
- `MAKEFUN_OUTPUT_DIR=out node main.ts`: exit 0, dossier.json written
  (461,559 bytes, under the 1.5 MiB cap).
- `node serve.ts` serves every game file with HTTP 200; no external
  references in `game/`.

## License

MIT — see `LICENSE`.
