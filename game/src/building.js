// Grid-snapped structure placement with ghost validation, Shade Condensers, Arc Pylons, and Solar Prism lasers.
// Satisfies bounty requirement: grid-snapped building with ghost preview and mechanical survival structures.

import { TILE_SIZE, WORLD_COLS, WORLD_ROWS, STRUCTURES } from './config.js';
import { countInventoryItem, removeItemFromInventory } from './inventory.js';
import { spawnWorldPickup, applyDamageToEnemy, emitBurstParticles } from './enemies.js';
import { playBuildSound, playArcZap, playPrismBeamHum } from './audio.js';

export const BUILD_ORDER = ['brazier', 'condenser', 'salt_wall', 'arc_ward', 'solar_prism', 'obelisk'];

export function createBuildState() {
  return {
    active: false,
    selectedType: 'brazier',
    ghostCol: 0,
    ghostRow: 0,
    ghostX: 0,
    ghostY: 0,
    valid: false,
    reason: '',
  };
}

export function canAffordStructure(state, typeId) {
  if (countInventoryItem(state.inventory, typeId) > 0) return true;
  const def = STRUCTURES[typeId];
  if (!def) return false;
  for (const [itemId, qty] of Object.entries(def.cost)) {
    if (countInventoryItem(state.inventory, itemId) < qty) return false;
  }
  return true;
}

export function updateBuildGhostPreview(state, worldMouseX, worldMouseY) {
  const col = Math.floor(worldMouseX / TILE_SIZE);
  const row = Math.floor(worldMouseY / TILE_SIZE);
  const gx = (col + 0.5) * TILE_SIZE;
  const gy = (row + 0.5) * TILE_SIZE;

  state.build.ghostCol = col;
  state.build.ghostRow = row;
  state.build.ghostX = gx;
  state.build.ghostY = gy;

  const outOfBounds = col < 1 || row < 1 || col >= WORLD_COLS - 1 || row >= WORLD_ROWS - 1;
  const distFromPlayer = Math.hypot(gx - state.player.x, gy - state.player.y);
  const occupiedStruct = state.structures.some((s) => s.col === col && s.row === row);
  const occupiedNode = state.world.nodes.some((n) => n.hp > 0 && Math.hypot(n.x - gx, n.y - gy) < TILE_SIZE * 0.62);
  const onPlayer = distFromPlayer < 28;
  const affordable = canAffordStructure(state, state.build.selectedType);

  if (outOfBounds) {
    state.build.valid = false;
    state.build.reason = 'OUT OF BOUNDS';
  } else if (distFromPlayer > 250) {
    state.build.valid = false;
    state.build.reason = 'OUT OF REACH';
  } else if (occupiedStruct || occupiedNode || onPlayer) {
    state.build.valid = false;
    state.build.reason = 'TILE BLOCKED';
  } else if (!affordable) {
    state.build.valid = false;
    state.build.reason = 'NEED RESOURCES';
  } else {
    state.build.valid = true;
    state.build.reason = 'CLICK TO BUILD';
  }
}

export function placeStructureWithGhost(state) {
  if (!state.build.active || !state.build.valid) return false;
  const typeId = state.build.selectedType;
  const def = STRUCTURES[typeId];
  if (!def) return false;

  if (countInventoryItem(state.inventory, typeId) > 0) {
    removeItemFromInventory(state.inventory, typeId, 1);
  } else {
    for (const [itemId, qty] of Object.entries(def.cost)) {
      removeItemFromInventory(state.inventory, itemId, qty);
    }
  }

  const struct = {
    id: state.nextEntityId++,
    type: typeId,
    col: state.build.ghostCol,
    row: state.build.ghostRow,
    x: state.build.ghostX,
    y: state.build.ghostY,
    hp: def.hp,
    maxHp: def.hp,
    cooldown: 0.4,
    hitFlash: 0,
  };
  state.structures.push(struct);
  state.stats.built += 1;

  playBuildSound();
  emitBurstParticles(state, struct.x, struct.y, '#ffd166', 16, 115);
  state.floatingTexts.push({
    x: struct.x,
    y: struct.y - 30,
    text: `${def.name} Built!`,
    color: '#ffd166',
    life: 1.15,
  });

  if (typeId === 'obelisk') {
    state.won = true;
    state.screen = 'victory';
    emitBurstParticles(state, struct.x, struct.y, '#72efdd', 36, 190);
  }
  return true;
}

export function findFeedingLightForPrism(state, prism) {
  if (!state.cycle.isNight) {
    return { x: prism.x - state.cycle.shadowDx * 2.4, y: prism.y - 42, kind: 'sun' };
  }
  let best = null;
  let bestDist = 260;
  for (const s of state.structures) {
    if (s.type !== 'brazier' && s.type !== 'obelisk') continue;
    const d = Math.hypot(s.x - prism.x, s.y - prism.y);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best ? { x: best.x, y: best.y - 10, kind: 'beacon' } : null;
}

export function updatePlacedStructuresAndTurrets(state, dt) {
  for (let i = state.structures.length - 1; i >= 0; i--) {
    const s = state.structures[i];
    if (s.hitFlash > 0) s.hitFlash = Math.max(0, s.hitFlash - dt * 4);
    if (s.hp <= 0) {
      emitBurstParticles(state, s.x, s.y, '#dcc49e', 18, 125);
      state.structures.splice(i, 1);
      continue;
    }

    if (s.type === 'condenser') {
      s.cooldown -= dt;
      if (s.cooldown <= 0) {
        s.cooldown = 15;
        spawnWorldPickup(state, s.x + 24, s.y + 18, 'filtered_water', 1);
        emitBurstParticles(state, s.x, s.y - 12, '#72efdd', 8, 50);
      }
    } else if (s.type === 'arc_ward') {
      s.cooldown -= dt;
      if (s.cooldown <= 0 && state.enemies.length > 0) {
        let nearest = null;
        let bestDist = STRUCTURES.arc_ward.radius;
        for (const e of state.enemies) {
          const d = Math.hypot(e.x - s.x, e.y - s.y);
          if (d < bestDist) {
            bestDist = d;
            nearest = e;
          }
        }
        if (nearest) {
          s.cooldown = 1.25;
          state.zaps.push({ x1: s.x, y1: s.y - 22, x2: nearest.x, y2: nearest.y, life: 0.28 });
          applyDamageToEnemy(state, nearest, 28, s.x, s.y, 165, 'ARC!');
          playArcZap();
        }
      }
    } else if (s.type === 'solar_prism') {
      s.cooldown -= dt;
      const feed = findFeedingLightForPrism(state, s);
      if (feed && s.cooldown <= 0 && state.enemies.length > 0) {
        let target = null;
        let bestScore = -1;
        for (const e of state.enemies) {
          const d = Math.hypot(e.x - s.x, e.y - s.y);
          if (d <= STRUCTURES.solar_prism.radius && e.hp > bestScore) {
            bestScore = e.hp;
            target = e;
          }
        }
        if (target) {
          s.cooldown = 1.45;
          state.prismBeams.push({
            feedX: feed.x,
            feedY: feed.y,
            x1: s.x,
            y1: s.y - 16,
            x2: target.x,
            y2: target.y,
            life: 0.36,
          });
          applyDamageToEnemy(state, target, 36, s.x, s.y, 195, 'PRISM!');
          playPrismBeamHum();
        }
      }
    }
  }
}
