// The heart of Wordbloom: what counts as growing a word. A word grows when
// the new word is real, is exactly one letter longer, and holds every letter
// of the old word (counting repeats). Nothing else is a rule.
import { WORDS_BY_LENGTH, WORD_SET } from './words.js';
import { BLOOM_LENGTH, POINTS_PER_LETTER, RARE_BONUS, RARE_LETTERS, SUN_BONUS } from './config.js';

/** Letter counts of a word, so repeats are compared honestly. */
export function letterCounts(word) {
  const counts = new Map();
  for (const letter of word) counts.set(letter, (counts.get(letter) ?? 0) + 1);
  return counts;
}

/** True when `grown` holds every letter of `word`, repeats included. */
export function holdsAllLetters(word, grown) {
  const have = letterCounts(grown);
  for (const [letter, needed] of letterCounts(word)) {
    if ((have.get(letter) ?? 0) < needed) return false;
  }
  return true;
}

/** The one letter `grown` adds over `word`, or null when it adds none. */
export function addedLetter(word, grown) {
  const have = letterCounts(grown);
  for (const [letter, needed] of letterCounts(word)) {
    have.set(letter, (have.get(letter) ?? 0) - needed);
  }
  const added = [...have.entries()].filter(([, count]) => count > 0);
  if (added.length !== 1 || added[0][1] !== 1) return null;
  return added[0][0];
}

/** Why a guess fails, in plain words the player can act on, or null. */
export function growthProblem(word, guess) {
  const clean = guess.trim().toLowerCase();
  if (clean.length === 0) return 'Type a word first, then plant it.';
  if (!/^[a-z]+$/.test(clean)) return 'Letters only, no numbers or spaces.';
  if (!WORD_SET.has(clean)) return `${clean.toUpperCase()} is not in the garden dictionary.`;
  if (clean.length !== word.length + 1) {
    return clean.length < word.length + 1
      ? `Too short: grow ${word.toUpperCase()} by exactly one letter.`
      : `Too long: grow ${word.toUpperCase()} by exactly one letter.`;
  }
  if (!holdsAllLetters(word, clean)) {
    const missing = [...letterCounts(word).entries()]
      .filter(([letter, needed]) => (letterCounts(clean).get(letter) ?? 0) < needed)
      .map(([letter]) => letter.toUpperCase());
    return `Keep every letter of ${word.toUpperCase()}: you dropped ${missing.join(', ')}.`;
  }
  // A living word: unless it is a full bloom, it must still be able to grow
  // all the way into one, so a player can never plant into a dead end.
  if (!isBloom(clean) && !canBloom(clean)) {
    return `${clean.toUpperCase()} cannot grow into a full bloom. Plant a word that can still bloom.`;
  }
  return null;
}

/** True when `guess` is a legal growth of `word`. */
export function isGrowth(word, guess) {
  return growthProblem(word, guess) === null;
}

/** Every legal growth of `word` in the dictionary, sorted. */
export function growthsOf(word) {
  const longer = WORDS_BY_LENGTH[word.length + 1] ?? [];
  return longer.filter((candidate) => holdsAllLetters(word, candidate));
}

/** True when the word has bloomed all the way. */
export function isBloom(word) {
  return word.length >= BLOOM_LENGTH;
}

// Can `word` still grow, step by step, into a full bloom? Memoised: the
// dictionary never changes while the game runs.
const bloomCache = new Map();
export function canBloom(word) {
  if (bloomCache.has(word)) return bloomCache.get(word);
  bloomCache.set(word, false); // guard against a cycle while deciding
  const ok = isBloom(word) || growthsOf(word).some((grown) => canBloom(grown));
  bloomCache.set(word, ok);
  return ok;
}

/** A growth of `word` that can still reach a bloom: never a dead end. */
export function livingGrowths(word) {
  return growthsOf(word).filter((grown) => canBloom(grown));
}

/**
 * Points for planting `grown` from `word`: ten per letter, a bonus when the
 * added letter is the round's sun letter, and a little for rare letters.
 */
export function pointsFor(word, grown, sunLetter) {
  let points = grown.length * POINTS_PER_LETTER;
  const added = addedLetter(word, grown);
  const sun = added !== null && sunLetter !== null && added === sunLetter.toLowerCase();
  if (sun) points += SUN_BONUS;
  let rare = 0;
  for (const letter of new Set(grown.toUpperCase())) {
    if (RARE_LETTERS.has(letter)) rare += 1;
  }
  points += rare * RARE_BONUS;
  return { points, sun, rare };
}
