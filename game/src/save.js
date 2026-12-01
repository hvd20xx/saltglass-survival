// LocalStorage save and load serialization for full survival world persistence.
// Satisfies bounty requirement: save/load (localStorage) offline persistence.

(function initSaltglassSave(global) {
  const SG = (global.SG = global.SG || {});

  const STORAGE_KEY = 'saltglass_survival_save_v1';

  function saveGameState(state) {
    try {
      const payload = {
        version: 1,
        savedAt: Date.now(),
        seed: state.world.seed,
        player: {
          x: state.player.x,
          y: state.player.y,
          hp: state.player.hp,
          hunger: state.player.hunger,
          hydration: state.player.hydration,
        },
        cycle: {
          day: state.cycle.day,
          timeOfDay: state.cycle.timeOfDay,
          elapsedSec: state.cycle.elapsedSec,
        },
        inventory: state.inventory,
        structures: state.structures,
        stats: state.stats,
        nodesState: state.world.nodes.map((n) => ({ id: n.id, hp: n.hp, respawnAt: n.respawnAt })),
      };
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  function hasSavedGame() {
    try {
      return Boolean(global.localStorage.getItem(STORAGE_KEY));
    } catch {
      return false;
    }
  }

  function loadGameState() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || data.version !== 1) return null;
      return data;
    } catch {
      return null;
    }
  }

  function clearSavedGame() {
    try {
      global.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage restrictions
    }
  }

  SG.SAVE = {
    STORAGE_KEY,
    saveGameState,
    hasSavedGame,
    loadGameState,
    clearSavedGame,
  };
})(window);
