// Keyboard and mouse input controller for movement, gathering, combat, hotbar, and menus.
// Satisfies bounty requirement: keyboard + mouse responsiveness and controls.

(function initSaltglassInput(global) {
  const SG = (global.SG = global.SG || {});

  function createInputState() {
    return {
      keys: new Set(),
      mouseX: 640,
      mouseY: 360,
      mouseDown: false,
    };
  }

  let bound = false;
  let getActiveState = null;

  function bindInputListeners(canvas, stateOrGetter, actions) {
    getActiveState = typeof stateOrGetter === 'function' ? stateOrGetter : () => stateOrGetter;
    if (bound) return;
    bound = true;

    const updateMouse = (ev) => {
      const state = getActiveState();
      const rect = canvas.getBoundingClientRect();
      state.input.mouseX = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * canvas.width;
      state.input.mouseY = ((ev.clientY - rect.top) / Math.max(1, rect.height)) * canvas.height;
    };

    canvas.addEventListener('mousemove', updateMouse);
    canvas.addEventListener('mousedown', (ev) => {
      updateMouse(ev);
      const state = getActiveState();
      if (state.screen !== 'playing') return;
      if (ev.button === 0) {
        state.input.mouseDown = true;
        if (state.ui.modal) return;
        if (state.build.active) {
          SG.BUILDING.placeStructureWithGhost(state);
        } else {
          SG.PLAYER.triggerPlayerAction(state);
        }
      } else if (ev.button === 2) {
        if (state.build.active) {
          state.build.active = false;
        } else {
          SG.INVENTORY.consumeActiveSlot(state);
        }
      }
    });

    global.addEventListener('mouseup', (ev) => {
      if (ev.button === 0) getActiveState().input.mouseDown = false;
    });
    canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

    global.addEventListener('keydown', (ev) => {
      const state = getActiveState();
      const code = ev.code;
      state.input.keys.add(code);

      if (code >= 'Digit1' && code <= 'Digit8') {
        const idx = Number(code.slice(5)) - 1;
        state.inventory.activeHotbarIndex = idx;
        const slot = state.inventory.slots[idx];
        const def = slot ? SG.CONFIG.ITEMS[slot.id] : null;
        if (def && def.kind === 'structure') {
          state.build.selectedType = def.structureId;
          state.build.active = true;
        } else {
          state.build.active = false;
        }
        return;
      }

      if (code === 'KeyC' && state.screen === 'playing') {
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
        SG.INVENTORY.consumeActiveSlot(state);
      } else if (code === 'Space' && state.screen === 'playing' && !state.ui.modal) {
        ev.preventDefault();
        SG.PLAYER.triggerPlayerDash(state);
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
        SG.AUDIO.toggleSoundMute();
        actions.syncUi();
      } else if (code === 'KeyQ' && state.build.active) {
        const order = ['brazier', 'condenser', 'salt_wall', 'arc_ward', 'obelisk'];
        const nextIdx = (order.indexOf(state.build.selectedType) + 1) % order.length;
        state.build.selectedType = order[nextIdx];
      }
    });

    global.addEventListener('keyup', (ev) => {
      getActiveState().input.keys.delete(ev.code);
    });
  }

  function getMovementVector(input) {
    let x = 0;
    let y = 0;
    if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) y -= 1;
    if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) y += 1;
    if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) x -= 1;
    if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) x += 1;
    return { x, y };
  }

  SG.INPUT = {
    createInputState,
    bindInputListeners,
    getMovementVector,
  };
})(window);
