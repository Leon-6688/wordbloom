// Wordbloom's state: one object holds a whole game, and small functions
// move it. No DOM here, so the rules can be played through in a test.
import {
  BLOOM_BONUS, BLOOM_LENGTH, HINTS_PER_GAME, HINT_COST, PETALS, RARE_BONUS, SEED_LENGTH, SUN_BONUS,
} from './config.js';
import { addedLetter, growthProblem, growthsOf, isBloom, livingGrowths, pointsFor } from './growth.js';
import { SEEDS } from './words.js';
import { pick } from './random.js';

/** A fresh game: a seed word, full petals, and the first sun letter. */
export function newGame(random) {
  const seed = pick(random, SEEDS);
  const state = {
    screen: 'title',
    seed,
    current: seed,
    chain: [seed],
    score: 0,
    petals: PETALS,
    hintsLeft: HINTS_PER_GAME,
    typed: '',
    feedback: { kind: 'info', text: `Grow ${seed.toUpperCase()} by one letter. Type a word, then plant it.` },
    sunLetter: drawSunLetter(random, seed),
    won: false,
    planted: 0,
    bestWord: seed,
    hintWord: null,
  };
  return state;
}

/** A sun letter the player can actually plant: one of the letters some legal growth adds. */
export function drawSunLetter(random, word) {
  const letters = new Set();
  for (const grown of growthsOf(word)) {
    const added = addedLetter(word, grown);
    if (added !== null) letters.add(added.toUpperCase());
  }
  const choices = [...letters].sort();
  return choices.length === 0 ? null : pick(random, choices);
}

/** Start playing from the title screen. */
export function startPlaying(state) {
  state.screen = 'play';
  state.typed = '';
}

/**
 * Plant the typed word. A legal growth scores, grows the word and draws a
 * new sun letter; a full bloom ends the game a winner. An illegal guess
 * costs a petal and explains itself; losing the last petal wilts the game.
 */
export function plantWord(state, random) {
  const guess = state.typed.trim().toLowerCase();
  const problem = growthProblem(state.current, guess);
  if (problem !== null) {
    state.petals -= 1;
    state.typed = '';
    state.feedback = { kind: 'bad', text: problem };
    if (state.petals <= 0) {
      state.screen = 'over';
      state.won = false;
      state.feedback = { kind: 'bad', text: 'Out of petals. The garden wilted.' };
    }
    return state;
  }
  const grown = guess;
  const result = pointsFor(state.current, grown, state.sunLetter);
  state.score += result.points;
  state.chain.push(grown);
  state.current = grown;
  state.planted += 1;
  if (grown.length > state.bestWord.length) state.bestWord = grown;
  state.typed = '';
  state.hintWord = null;
  if (isBloom(grown)) {
    state.score += BLOOM_BONUS;
    state.screen = 'over';
    state.won = true;
    state.feedback = {
      kind: 'good',
      text: `FULL BLOOM! ${grown.toUpperCase()} is nine letters. +${BLOOM_BONUS} bloom bonus.`,
    };
    return state;
  }
  state.sunLetter = drawSunLetter(random, grown);
  state.feedback = { kind: 'good', text: plantedNote(grown, result) };
  return state;
}

/** The feedback line after a planted word, naming every bonus earned. */
function plantedNote(grown, result) {
  const parts = [`Planted ${grown.toUpperCase()}! +${result.points} points.`];
  if (result.sun) parts.push(`That was the sun letter: +${SUN_BONUS} bonus.`);
  if (result.rare > 0) parts.push(`Rare letters in it: +${result.rare * RARE_BONUS}.`);
  parts.push(`Grow it to ${grown.length + 1} letters next.`);
  return parts.join(' ');
}

/**
 * Spend a hint: reveal one living growth of the current word, for points.
 * Returns the revealed word, or null when no hint is left.
 */
export function useHint(state, random) {
  if (state.hintsLeft <= 0 || state.screen !== 'play') return null;
  const living = livingGrowths(state.current);
  if (living.length === 0) return null;
  state.hintsLeft -= 1;
  state.score = Math.max(0, state.score - HINT_COST);
  const revealed = pick(random, living);
  state.hintWord = revealed;
  state.feedback = {
    kind: 'info',
    text: `Hint: ${revealed.toUpperCase()} grows ${state.current.toUpperCase()}. Type it to plant it. (-${HINT_COST} points)`,
  };
  return revealed;
}

/** The sun letter a fresh round shows, as a one-line nudge. */
export function sunLine(state) {
  if (state.sunLetter === null) return 'No sun letter this round.';
  return `Sun letter: ${state.sunLetter}. Plant it as your new letter for +25.`;
}

/** How far the word has grown, as "Growth 3 of 6". */
export function growthLabel(state) {
  const done = state.current.length - SEED_LENGTH;
  const total = BLOOM_LENGTH - SEED_LENGTH;
  return `Growth ${done} of ${total}`;
}
