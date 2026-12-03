// Dev check: list every word of length 3-8 with no legal growth (a dead
// end a player could plant into), and the longest chain each seed reaches.
import { WORDS_BY_LENGTH } from '../game/src/words.js';
import { growthsOf } from '../game/src/growth.js';

for (let length = 3; length <= 8; length += 1) {
  const words = WORDS_BY_LENGTH[length] ?? [];
  const dead = words.filter((word) => growthsOf(word).length === 0);
  console.log(`length ${length}: ${words.length} words, ${dead.length} dead ends`);
  if (dead.length > 0 && dead.length <= 40) console.log('  dead:', dead.join(', '));
}

// Longest chain from each seed, top 10.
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
const ranked = (WORDS_BY_LENGTH[3] ?? [])
  .map((seed) => ({ seed, chain: longestChain(seed) }))
  .sort((a, b) => b.chain.length - a.chain.length);
console.log('top seeds:');
for (const entry of ranked.slice(0, 10)) {
  console.log(`  ${entry.seed} (${entry.chain.length} words): ${entry.chain.join(' -> ')}`);
}
