// Wordbloom's controls: keyboard and mouse, through one delegated listener
// on the app root, so re-rendering never drops a handler.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Bit flags for the actions the main loop reads each frame. */
export const ACTION_START = 1;
export const ACTION_PLANT = 2;
export const ACTION_CLEAR = 4;
export const ACTION_HINT = 8;

/**
 * Wire keyboard and click input. `handlers` receives typed letters and the
 * actions the player asks for; this module owns no game state.
 */
export function createInput(root, handlers) {
  let queued = 0;

  function queue(action) {
    queued |= action;
  }

  /** Actions queued since the last read, then cleared. */
  function takeActions() {
    const actions = queued;
    queued = 0;
    return actions;
  }

  function typeLetter(letter) {
    handlers.onLetter(letter);
  }

  function backspace() {
    handlers.onBackspace();
  }

  root.addEventListener('click', (event) => {
    const letterButton = event.target.closest('[data-letter]');
    if (letterButton !== null) {
      typeLetter(letterButton.dataset.letter.toLowerCase());
      return;
    }
    const actionButton = event.target.closest('[data-action]');
    if (actionButton === null) return;
    const action = actionButton.dataset.action;
    if (action === 'start' || action === 'again') queue(ACTION_START);
    else if (action === 'plant') queue(ACTION_PLANT);
    else if (action === 'clear') queue(ACTION_CLEAR);
    else if (action === 'hint') queue(ACTION_HINT);
  });

  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (/^[a-zA-Z]$/.test(key)) {
      typeLetter(key.toLowerCase());
      event.preventDefault();
    } else if (key === 'Backspace') {
      backspace();
      event.preventDefault();
    } else if (key === 'Enter') {
      queue(ACTION_PLANT);
      event.preventDefault();
    } else if (key === ' ' || key === 'Spacebar') {
      queue(ACTION_START);
      event.preventDefault();
    } else if (key === 'h' || key === 'H') {
      queue(ACTION_HINT);
    } else if (key === 'n' || key === 'N') {
      queue(ACTION_START);
    }
  });

  return { takeActions };
}

/** Which action bits the current screen may use. */
export function actionsFor(screen, actions) {
  if (screen === SCREEN_TITLE || screen === SCREEN_OVER) return actions & ACTION_START;
  if (screen === SCREEN_PLAY) return actions & (ACTION_PLANT | ACTION_CLEAR | ACTION_HINT);
  return 0;
}
