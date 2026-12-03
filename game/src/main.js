// Boot and the one loop: input is read, the state moves, the renderer paints
// what is there. The game moves between three screens: title, play and over.
//
// ?seed=N fixes the seed word and the sun letters. ?shot=howto|play|
// feedback|end (with &seed=N) stages that scene instead of running the loop,
// paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, BLOOM_LENGTH } from './config.js';
import { createRandom } from './random.js';
import { newGame, plantWord, startPlaying, useHint } from './state.js';
import { ACTION_CLEAR, ACTION_HINT, ACTION_PLANT, ACTION_START, actionsFor, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const root = document.getElementById('app');
const status = document.getElementById('status');
const renderer = createRenderer(root, status);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const random = createRandom(seed);
  const state = stageShot(name, random);
  const best = readBest();
  let painted = 0;
  function paint() {
    renderer.draw(state, best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let random = createRandom(seed);
  let state = newGame(random);
  let best = readBest();

  function draw() {
    renderer.draw(state, best);
  }

  function freshGame() {
    random = createRandom(Math.floor(Math.random() * 4294967296));
    state = newGame(random);
    startPlaying(state);
    draw();
  }

  const input = createInput(root, {
    onLetter(letter) {
      if (state.screen !== 'play') return;
      if (state.typed.length >= BLOOM_LENGTH + 2) return;
      state.typed += letter;
      draw();
    },
    onBackspace() {
      if (state.screen !== 'play') return;
      state.typed = state.typed.slice(0, -1);
      draw();
    },
  });

  function handleActions() {
    const actions = actionsFor(state.screen, input.takeActions());
    if (actions & ACTION_START) {
      if (state.screen === 'play') return;
      freshGame();
      return;
    }
    if (state.screen !== 'play') return;
    if (actions & ACTION_CLEAR) {
      state.typed = '';
      state.feedback = { kind: 'info', text: 'Cleared. Type your growth.' };
      draw();
    } else if (actions & ACTION_HINT) {
      useHint(state, random);
      draw();
    } else if (actions & ACTION_PLANT) {
      plantWord(state, random);
      if (state.screen === 'over' && state.score > best) {
        best = state.score;
        saveBest(best);
      }
      draw();
    }
  }

  function frame() {
    requestAnimationFrame(frame);
    handleActions();
  }

  draw();
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
