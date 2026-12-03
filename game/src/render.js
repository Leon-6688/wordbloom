// Wordbloom's pictures: one render function per screen, all DOM, no canvas,
// so every word stays crisp when the game is screenshotted.
import { BLOOM_BONUS, BLOOM_LENGTH, HINT_COST, PETALS, SEED_LENGTH } from './config.js';
import { growthLabel, sunLine } from './state.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** Letter tiles for a word: one span per letter, uppercase. */
function tiles(word, extraClass = '') {
  return [...word].map((letter) => `<span class="tile ${extraClass}">${letter.toUpperCase()}</span>`).join('');
}

/** The chain so far, as a vine of words joined by arrows. */
function chainVine(chain) {
  return chain.map((word) => `<span class="vine-word">${word.toUpperCase()}</span>`).join('<span class="vine-arrow">→</span>');
}

/** Petals left, as flowers; spent petals are grey. */
function petalsRow(petals) {
  let out = '';
  for (let index = 0; index < PETALS; index += 1) {
    out += `<span class="petal ${index < petals ? 'alive' : 'spent'}">🌸</span>`;
  }
  return out;
}

/** The top bar every screen shares: name, score, best and petals. */
function header(state, best) {
  return `<header class="topbar">
    <div class="brand">🌱 WORDBLOOM</div>
    <div class="top-stats">
      <span>Score <b>${state.score}</b></span>
      <span>Best <b>${best}</b></span>
      <span class="petals">${petalsRow(state.petals)}</span>
      <span>${growthLabel(state)}</span>
    </div>
  </header>`;
}

/** The how-to-play screen: the rules, the twist and the controls, all on screen. */
function titleScreen(state, best) {
  return `${header(state, best)}
  <main class="screen title-screen">
    <h1>🌸 WORDBLOOM 🌸</h1>
    <p class="tagline">Grow a word, one letter at a time, until it blooms.</p>
    <section class="howto">
      <h2>How to play</h2>
      <ol>
        <li><b>Start with a seed word</b> of ${SEED_LENGTH} letters, like <b>${state.seed.toUpperCase()}</b>.</li>
        <li><b>Grow it by exactly one letter:</b> your new word must be real, one letter longer, and keep every letter of the old word. Anagrams are welcome.</li>
        <li><b>Only living words count:</b> your new word must still be able to grow all the way into a full bloom.</li>
        <li><b>Reach ${BLOOM_LENGTH} letters</b> for a FULL BLOOM and +${BLOOM_BONUS} points. Three wrong guesses wilt the garden.</li>
        <li><b>The twist: the sun letter.</b> Each round names one letter. Plant it as your new letter for +25 points.</li>
      </ol>
      <h2>Controls</h2>
      <p class="controls">Type letters on your keyboard, or click the letter buttons. <b>Enter</b> plants your word. <b>Backspace</b> takes a letter back. <b>H</b> spends a hint (−${HINT_COST} points). <b>Space</b> starts, <b>N</b> starts a new game.</p>
      <p class="twist">The twist is the growing itself: every word you plant must carry the whole garden with it, so each move is an anagram hunt with one new letter.</p>
    </section>
    <button class="big-button" data-action="start">▶ Start growing — ${state.seed.toUpperCase()}</button>
    <p class="fineprint">A complete game takes about two minutes. No account, no timer, just words.</p>
  </main>`;
}

/** The play screen: the word, its vine, the sun, the typed word and feedback. */
function playScreen(state, best) {
  const typed = state.typed.toUpperCase();
  const slots = Math.max(state.current.length + 1, typed.length);
  let typedTiles = '';
  for (let index = 0; index < slots; index += 1) {
    const letter = typed[index] ?? '';
    typedTiles += `<span class="tile typed ${letter === '' ? 'empty' : ''}">${letter}</span>`;
  }
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const letterButtons = letters.map((letter) => `<button class="letter" data-letter="${letter}">${letter}</button>`).join('');
  return `${header(state, best)}
  <main class="screen play-screen">
    <section class="word-zone">
      <p class="label">Your word — grow it by one letter</p>
      <div class="tiles">${tiles(state.current, 'current')}</div>
      <p class="sun">☀️ ${sunLine(state)}</p>
      <p class="vine">${chainVine(state.chain)}</p>
    </section>
    <section class="guess-zone">
      <p class="label">Your growth — type or click letters, then plant</p>
      <div class="tiles">${typedTiles}</div>
      <p class="feedback ${state.feedback.kind}">${state.feedback.text}</p>
      ${state.hintWord !== null ? `<p class="hint">💡 Hint word: <b>${state.hintWord.toUpperCase()}</b></p>` : ''}
      <div class="letter-row">${letterButtons}</div>
      <div class="actions">
        <button class="action-button plant" data-action="plant">🌱 Plant (Enter)</button>
        <button class="action-button" data-action="clear">Clear</button>
        <button class="action-button" data-action="hint">💡 Hint (−${HINT_COST}, ${state.hintsLeft} left)</button>
      </div>
    </section>
  </main>`;
}

/** The end screen: bloom or wilt, the score and the whole chain. */
function overScreen(state, best) {
  const title = state.won ? '🌸 FULL BLOOM! 🌸' : '🥀 The garden wilted';
  const line = state.won
    ? `${state.current.toUpperCase()} bloomed to ${BLOOM_LENGTH} letters. Beautiful growing.`
    : `The word stopped at ${state.current.toUpperCase()} (${state.current.length} letters).`;
  return `${header(state, best)}
  <main class="screen over-screen">
    <h1>${title}</h1>
    <p class="tagline">${line}</p>
    <p class="final-score">Final score <b>${state.score}</b> &nbsp;·&nbsp; Best <b>${best}</b></p>
    <section class="recap">
      <h2>Your garden</h2>
      <p class="vine big">${chainVine(state.chain)}</p>
      <p class="stats">Words planted: <b>${state.planted}</b> &nbsp;·&nbsp; Longest word: <b>${state.bestWord.toUpperCase()}</b> &nbsp;·&nbsp; Hints left: <b>${state.hintsLeft}</b></p>
    </section>
    <button class="big-button" data-action="again">↻ Grow a new word (N)</button>
    <p class="fineprint">Tip: plant words that can still grow. A dead end costs a petal.</p>
  </main>`;
}

/**
 * A renderer bound to `root` (and the screen-reader `status` line): call
 * `draw(state, best)` whenever the state moves and it repaints the screen.
 */
export function createRenderer(root, status) {
  function draw(state, best) {
    let html;
    if (state.screen === SCREEN_TITLE) html = titleScreen(state, best);
    else if (state.screen === SCREEN_OVER) html = overScreen(state, best);
    else html = playScreen(state, best);
    root.innerHTML = html;
    if (status !== undefined && status !== null) {
      status.textContent = state.screen === SCREEN_TITLE
        ? `Wordbloom. ${state.feedback.text}`
        : `${state.feedback.text} Score ${state.score}.`;
    }
  }
  return { draw };
}
