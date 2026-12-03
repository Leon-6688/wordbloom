// A tiny seeded random source (mulberry32) so a ?seed=N game, and its
// screenshots, always play out the same way. No Math.random anywhere in the
// game: the seed is the whole source of chance.
export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one item from `items` with the seeded source. */
export function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}

/** A fresh shuffled copy of `items`, drawn with the seeded source. */
export function shuffled(random, items) {
  const copy = items.slice();
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    const held = copy[index];
    copy[index] = copy[other];
    copy[other] = held;
  }
  return copy;
}
