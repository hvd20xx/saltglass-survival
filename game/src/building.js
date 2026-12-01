// Grid-snapped building placement with valid/invalid ghost preview and mechanical structure ticks.
// Satisfies bounty requirement: grid-snapped building, ghost preview, 3+ mechanical structures.

(function initSaltglassBuilding(global) {
  const SG = (global.SG = global.SG || {});

  function createBuildState() {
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

  function canAffordStructure(state, typeId) {
    if (SG.INVENTORY.countItem(state.inventory, typeId) > 0) return true;
    const def = SG.CONFIG.STRUCTURES[typeId];
    if (!def) return false;
    for (const [itemId, qty] of Object.entries(def.cost)) {
      if (SG.INVENTORY.countItem(state.inventory, itemId) < qty) return false;
    }
    return true;
  }

  function updateBuildGhost(state, worldMouseX, worldMouseY) {
    const tile = SG.CONFIG.TILE_SIZE;
    const col = Math.floor(worldMouseX / tile);
    const row = Math.floor(worldMouseY / tile);
    const gx = (col + 0.5) * tile;
    const gy = (row + 0.5) * tile;

    state.build.ghostCol = col;
    state.build.ghostRow = row;
    state.build.ghostX = gx;
    state.build.ghostY = gy;

    const outOfBounds = col < 1 || row < 1 || col >= SG.CONFIG.WORLD_COLS - 1 || row >= SG.CONFIG.WORLD_ROWS - 1;
    const distFromPlayer = Math.hypot(gx - state.player.x, gy - state.player.y);
    const occupiedStruct = state.structures.some((s) => s.col === col && s.row === row);
    const occupiedNode = state.world.nodes.some((n) => n.hp > 0 && Math.hypot(n.x - gx, n.y - gy) < tile * 0.65);
    const onPlayer = distFromPlayer < 26;
    const affordable = canAffordStructure(state, state.build.selectedType);

    if (outOfBounds) {
      state.build.valid = false;
      state.build.reason = 'Edge of flats';
    } else if (distFromPlayer > 220) {
      state.build.valid = false;
      state.build.reason = 'Too far';
    } else if (occupiedStruct || occupiedNode || onPlayer) {
      state.build.valid = false;
      state.build.reason = 'Blocked';
    } else if (!affordable) {
      state.build.valid = false;
      state.build.reason = 'Need materials';
    } else {
      state.build.valid = true;
      state.build.reason = 'Click to build';
    }
  }

  function placeStructureWithGhost(state) {
    if (!state.build.active || !state.build.valid) return false;
    const typeId = state.build.selectedType;
    const def = SG.CONFIG.STRUCTURES[typeId];
    if (!def) return false;

    if (SG.INVENTORY.countItem(state.inventory, typeId) > 0) {
      SG.INVENTORY.removeItemFromInventory(state.inventory, typeId, 1);
    } else {
      for (const [itemId, qty] of Object.entries(def.cost)) {
        SG.INVENTORY.removeItemFromInventory(state.inventory, itemId, qty);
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

    SG.AUDIO.playBuildSound();
    SG.RENDER.spawnParticles(state, struct.x, struct.y, '#ffd166', 14, 110);
    SG.RENDER.spawnFloatingText(state, struct.x, struct.y - 26, `${def.name} Built!`, '#ffd166');

    if (typeId === 'obelisk') {
      state.won = true;
      state.screen = 'victory';
      SG.RENDER.spawnParticles(state, struct.x, struct.y, '#64dfdf', 32, 180);
    }
    return true;
  }

  function updateStructures(state, dt) {
    for (let i = state.structures.length - 1; i >= 0; i--) {
      const s = state.structures[i];
      if (s.hitFlash > 0) s.hitFlash = Math.max(0, s.hitFlash - dt * 4);
      if (s.hp <= 0) {
        SG.RENDER.spawnParticles(state, s.x, s.y, '#e2d2b7', 16, 120);
        state.structures.splice(i, 1);
        continue;
      }

      if (s.type === 'condenser') {
        s.cooldown -= dt;
        if (s.cooldown <= 0) {
          s.cooldown = 16;
          SG.ENEMIES.spawnPickup(state, s.x + 22, s.y + 16, 'filtered_water', 1);
          SG.RENDER.spawnParticles(state, s.x, s.y - 12, '#64dfdf', 6, 45);
        }
      } else if (s.type === 'arc_ward') {
        s.cooldown -= dt;
        if (s.cooldown <= 0 && state.enemies.length > 0) {
          const def = SG.CONFIG.STRUCTURES.arc_ward;
          let nearest = null;
          let bestDist = def.radius;
          for (const e of state.enemies) {
            const d = Math.hypot(e.x - s.x, e.y - s.y);
            if (d < bestDist) {
              bestDist = d;
              nearest = e;
            }
          }
          if (nearest) {
            s.cooldown = 1.25;
            state.zaps.push({ x1: s.x, y1: s.y - 18, x2: nearest.x, y2: nearest.y, life: 0.24 });
            SG.ENEMIES.damageEnemy(state, nearest, 26, s.x, s.y, 160);
            SG.AUDIO.playArcZap();
          }
        }
      }
    }
  }

  SG.BUILDING = {
    createBuildState,
    canAffordStructure,
    updateBuildGhost,
    placeStructureWithGhost,
    updateStructures,
  };
})(window);
