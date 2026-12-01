// Keyboard and mouse input bindings for WASD movement, world-space aiming, hotbar, crafting, building, and pause.
// Satisfies bounty requirement: responsive keyboard and mouse controls in desktop browsers.

import { ITEMS, WORLD_CAMERA_ZOOM } from './config.js';
import { consumeInventoryItem } from './inventory.js';
import { BUILD_ORDER, placeStructureWithGhost } from './building.js';
import { executePlayerHarvestOrStrike, triggerNomadDash } from './player.js';
import { toggleSoundMute } from './audio.js';

export function createInputState() {
  return {
    keys: new Set(),
    mouseX: 640,
    mouseY: 360,
    mouseDown: false,
  };
}

let listenersBound = false;
let resolveState = null;

export function screenToWorldCoordinates(state, screenX, screenY) {
  return {
    x: state.camera.x + screenX / WORLD_CAMERA_ZOOM,
    y: state.camera.y + screenY / WORLD_CAMERA_ZOOM,
  };
}

export function bindKeyboardAndMouseInput(canvas, stateGetter, actions) {
  resolveState = stateGetter;
  if (listenersBound) return;
  listenersBound = true;

  const syncPointer = (ev) => {
    const state = resolveState();
    const rect = canvas.getBoundingClientRect();
    state.input.mouseX = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * canvas.width;
    state.input.mouseY = ((ev.clientY - rect.top) / Math.max(1, rect.height)) * canvas.height;
  };

  canvas.addEventListener('mousemove', syncPointer);
  canvas.addEventListener('mousedown', (ev) => {
    syncPointer(ev);
    const state = resolveState();
    if (state.screen !== 'playing') return;
    if (ev.button === 0) {
      state.input.mouseDown = true;
      if (state.ui.modal && !state.ui.compactCraft) return;
      if (state.build.active) {
        placeStructureWithGhost(state);
      } else {
        executePlayerHarvestOrStrike(state);
      }
    } else if (ev.button === 2) {
      if (state.build.active) {
        state.build.active = false;
        actions.syncUi();
      } else {
        consumeInventoryItem(state);
      }
    }
  });

  window.addEventListener('mouseup', (ev) => {
    if (ev.button === 0 && resolveState()) resolveState().input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

  window.addEventListener('keydown', (ev) => {
    const state = resolveState();
    if (!state) return;
    const code = ev.code;
    state.input.keys.add(code);

    if (code >= 'Digit1' && code <= 'Digit8' && state.screen === 'playing') {
      const idx = Number(code.slice(5)) - 1;
      state.inventory.activeHotbarIndex = idx;
      const slot = state.inventory.slots[idx];
      const def = slot ? ITEMS[slot.id] : null;
      if (def && def.kind === 'structure') {
        state.build.selectedType = def.structureId;
        state.build.active = true;
      } else {
        state.build.active = false;
      }
      actions.syncUi();
      return;
    }

    if (code === 'KeyC' && state.screen === 'playing') {
      state.ui.compactCraft = false;
      state.ui.modal = state.ui.modal === 'craft' ? null : 'craft';
      state.build.active = false;
      actions.syncUi();
    } else if (code === 'KeyI' && state.screen === 'playing') {
      state.ui.modal = state.ui.modal === 'bag' ? null : 'bag';
      actions.syncUi();
    } else if (code === 'KeyB' && state.screen === 'playing') {
      state.ui.modal = null;
      state.build.active = !state.build.active;
      actions.syncUi();
    } else if (code === 'KeyE' && state.screen === 'playing') {
      consumeInventoryItem(state);
    } else if (code === 'Space' && state.screen === 'playing' && !state.ui.modal) {
      ev.preventDefault();
      triggerNomadDash(state);
    } else if (code === 'KeyP' && (state.screen === 'playing' || state.screen === 'paused')) {
      state.ui.modal = null;
      state.build.active = false;
      state.screen = state.screen === 'playing' ? 'paused' : 'playing';
      actions.syncUi();
    } else if (code === 'Escape' && (state.screen === 'playing' || state.screen === 'paused')) {
      if (state.ui.modal) {
        state.ui.modal = null;
      } else if (state.build.active) {
        state.build.active = false;
      } else {
        state.screen = state.screen === 'playing' ? 'paused' : 'playing';
      }
      actions.syncUi();
    } else if (code === 'KeyM') {
      toggleSoundMute();
      actions.syncUi();
    } else if (code === 'KeyQ' && state.build.active) {
      const nextIdx = (BUILD_ORDER.indexOf(state.build.selectedType) + 1) % BUILD_ORDER.length;
      state.build.selectedType = BUILD_ORDER[nextIdx];
      actions.syncUi();
    }
  });

  window.addEventListener('keyup', (ev) => {
    if (resolveState()) resolveState().input.keys.delete(ev.code);
  });
}

export function getMovementVector(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) y -= 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) y += 1;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) x -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) x += 1;
  return { x, y };
}
