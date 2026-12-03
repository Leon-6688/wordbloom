// The screenshot scenes behind ?shot=howto|play|feedback|end. Each one plays
// the real rules forward from a fresh game with a fixed seed, steered by a
// simple autopilot (plant a living growth, never a dead end), so the frame
// is what a short game really looks like and the same seed always gives the
// same frame.
import { livingGrowths } from './growth.js';
import { newGame, plantWord, startPlaying, useHint } from './state.js';
import { pick } from './random.js';

/** Plant one living growth, chosen with the seeded source. */
function plantOne(state, random) {
  const choices = livingGrowths(state.current);
  if (choices.length === 0) return false;
  state.typed = pick(random, choices);
  plantWord(state, random);
  return true;
}

/**
 * Set `state` to the named scene and return it. Unknown names stage the
 * how-to screen.
 */
export function stageShot(name, random) {
  const state = newGame(random);
  if (name === 'play') {
    startPlaying(state);
    plantOne(state, random);
    plantOne(state, random);
    // A third growth half-typed, so the frame shows a word in progress.
    const next = livingGrowths(state.current)[0];
    if (next !== undefined) state.typed = next.slice(0, 3);
    return state;
  }
  if (name === 'feedback') {
    startPlaying(state);
    plantOne(state, random);
    // A wrong guess, answered by the game's own feedback, petal lost.
    state.typed = 'zqxj';
    plantWord(state, random);
    state.typed = state.current.slice(0, 2);
    return state;
  }
  if (name === 'end') {
    startPlaying(state);
    for (let step = 0; step < 8 && state.screen === 'play'; step += 1) {
      if (!plantOne(state, random)) break;
    }
    return state;
  }
  if (name === 'hint') {
    startPlaying(state);
    plantOne(state, random);
    useHint(state, random);
    return state;
  }
  return state;
}
