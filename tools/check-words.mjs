// Dev check, not shipped in game/: validates the garden dictionary and
// finds seed words with a real growth path to a full bloom.
// Run: node tools/check-words.mjs
import { SEEDS, WORDS, WORDS_BY_LENGTH, WORD_SET } from '../game/src/words.js';
import { growthsOf } from '../game/src/growth.js';

let bad = 0;
for (const word of WORDS) {
  if (!/^[a-z]+$/.test(word)) {
    console.log('BAD WORD:', JSON.stringify(word));
    bad += 1;
  }
}
console.log(`words: ${WORDS.length} raw, ${WORD_SET.size} unique`);
for (const length of Object.keys(WORDS_BY_LENGTH).sort((a, b) => a - b)) {
  console.log(`  length ${length}: ${WORDS_BY_LENGTH[length].length}`);
}

// For every 3-letter seed, the longest chain of legal growths (BFS depth).
function longestChain(seed) {
  const seen = new Map([[seed, [seed]]]);
  let frontier = [seed];
  let best = [seed];
  while (frontier.length > 0) {
    const next = [];
    for (const word of frontier) {
      for (const grown of growthsOf(word)) {
        if (seen.has(grown)) continue;
        const chain = [...seen.get(word), grown];
        seen.set(grown, chain);
        next.push(grown);
        if (chain.length > best.length) best = chain;
      }
    }
    frontier = next;
  }
  return best;
}

const seeds = WORDS_BY_LENGTH[3];
const blooming = [];
for (const seed of seeds) {
  const chain = longestChain(seed);
  if (chain.length >= 7) blooming.push({ seed, length: chain[chain.length - 1].length, chain });
}
console.log(`seeds reaching 9 letters: ${blooming.length} of ${seeds.length}`);
for (const entry of blooming.slice(0, 12)) {
  console.log(`  ${entry.seed}: ${entry.chain.join(' -> ')}`);
}
// Every dealt seed must reach a bloom.
for (const seed of SEEDS) {
  const chain = longestChain(seed);
  const reached = chain.some((word) => word.length >= 9);
  console.log(`seed ${seed}: ${reached ? 'blooms' : 'DOES NOT BLOOM'} (${chain.join(' -> ')})`);
  if (!reached) process.exitCode = 1;
}
if (bad > 0) process.exitCode = 1;
