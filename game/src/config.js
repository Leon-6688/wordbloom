// Wordbloom's tuning: every number that shapes a game lives here, so the
// rules can be read in one place.
export const SEED_LENGTH = 3; // every game starts from a three-letter word
export const BLOOM_LENGTH = 9; // grow to nine letters for a full bloom
export const PETALS = 3; // wrong guesses a player can spend before wilting
export const HINTS_PER_GAME = 3; // hints, each costing HINT_COST points
export const HINT_COST = 15;
export const POINTS_PER_LETTER = 10; // planted word scores its length times this
export const SUN_BONUS = 25; // planting the round's sun letter as the new letter
export const RARE_BONUS = 5; // each J, Q, X or Z anywhere in a planted word
export const BLOOM_BONUS = 100; // reaching nine letters
export const RARE_LETTERS = new Set(['J', 'Q', 'X', 'Z']);
export const BEST_KEY = 'wordbloom-best';
