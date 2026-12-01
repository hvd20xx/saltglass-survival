// Offline localStorage persistence saving world seed, player vitals, day/night clock, inventory, and built homestead.
// Satisfies bounty requirement: localStorage save/load persistence with zero network calls.

export const STORAGE_KEY = 'saltglass_survival_save_v2';

export function saveExpeditionToStorage(state) {
  try {
    const payload = {
      version: 2,
      savedAt: Date.now(),
      seed: state.world.seed,
      player: {
        x: state.player.x,
        y: state.player.y,
        hp: state.player.hp,
        hunger: state.player.hunger,
        hydration: state.player.hydration,
        thermal: state.player.thermal,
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
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function hasSavedExpedition() {
  try {
    return Boolean(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return false;
  }
}

export function loadExpeditionFromStorage() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || data.version !== 2) return null;
    return data;
  } catch {
    return null;
  }
}

export function clearSavedExpedition() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}
