// Keyboard and mouse for Turkey Run. The game is played with Space / Up / W to jump,
// Down / S to duck, Shift / Right to sprint, P or Escape to pause, and Enter or a click
// to confirm on the menus. Touch taps jump; a tap on a menu confirms it.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_JUMP = 4;
export const ACTION_MUTE = 8;

const JUMP_KEYS = new Set([' ', 'ArrowUp', 'KeyW']);
const DUCK_KEYS = new Set(['ArrowDown', 'KeyS']);
const SPRINT_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'ArrowRight', 'KeyD']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const MUTE_KEYS = new Set(['KeyM']);

export function createInput(canvas) {
  const held = new Set();
  let actions = 0;
  let jumpQueued = false;

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    if (JUMP_KEYS.has(event.code)) {
      jumpQueued = true;
      actions |= ACTION_JUMP;
      // Space / Up also confirms on the menus, as the screens promise.
      actions |= ACTION_CONFIRM;
    }
    if (PAUSE_KEYS.has(event.code)) actions |= ACTION_PAUSE;
    if (MUTE_KEYS.has(event.code)) actions |= ACTION_MUTE;
    if (event.code === 'Enter') actions |= ACTION_CONFIRM;
    if (JUMP_KEYS.has(event.code) || event.code === 'Enter') event.preventDefault();
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onPointerDown(event) {
    actions |= ACTION_CONFIRM;
    jumpQueued = true;
    actions |= ACTION_JUMP;
    event.preventDefault();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** Edge-triggered actions since the last read; reading clears them. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** True while the jump key was pressed since the last read. */
    takeJump() {
      const taken = jumpQueued;
      jumpQueued = false;
      return taken;
    },
    ducking() {
      for (const key of DUCK_KEYS) if (held.has(key)) return true;
      return false;
    },
    sprinting() {
      for (const key of SPRINT_KEYS) if (held.has(key)) return true;
      return false;
    },
  };
}
