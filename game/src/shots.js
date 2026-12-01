// Deterministic screenshot staging presets (?shot=hero|night|build|day) using live game systems.
// Satisfies bounty requirement: 4 real browser captures showcasing every survival system clearly.

(function initSaltglassShots(global) {
  const SG = (global.SG = global.SG || {});

  function applyScreenshotPreset(state, shotName) {
    if (!shotName) return false;
    const cx = SG.CONFIG.WORLD_WIDTH * 0.5;
    const cy = SG.CONFIG.WORLD_HEIGHT * 0.5;

    state.screen = 'playing';
    state.ui.modal = null;
    state.ui.compactCraft = false;
    state.build.active = false;
    state.enemies = [];
    state.pickups = [];
    state.structures = [];
    state.particles = [];
    state.floatingTexts = [];
    state.zaps = [];

    // Populate representative inventory for clarity
    state.inventory.slots.fill(null);
    SG.INVENTORY.addItemToInventory(state.inventory, 'glass_spear', 1);
    SG.INVENTORY.addItemToInventory(state.inventory, 'brazier', 1);
    SG.INVENTORY.addItemToInventory(state.inventory, 'filtered_water', 3);
    SG.INVENTORY.addItemToInventory(state.inventory, 'roast_fig', 2);
    SG.INVENTORY.addItemToInventory(state.inventory, 'silica', 7);
    SG.INVENTORY.addItemToInventory(state.inventory, 'salt', 9);
    SG.INVENTORY.addItemToInventory(state.inventory, 'driftwood', 6);
    SG.INVENTORY.addItemToInventory(state.inventory, 'scrap', 4);
    state.inventory.activeHotbarIndex = 0;
    state.stats.maxTier = 3;
    state.stats.gathered = 12;

    if (shotName === 'hero') {
      state.player.x = cx - 40;
      state.player.y = cy + 20;
      state.player.hp = 84;
      state.player.hunger = 72;
      state.player.hydration = 68;
      state.player.facingX = 0.92;
      state.player.facingY = -0.38;
      state.player.swingTimer = 0.14;
      state.player.swingAngle = -0.35;

      state.cycle.day = 2;
      state.cycle.timeOfDay = 0.77; // Dusk turning into Glass-Storm so both terrain and lights shine
      SG.DAYNIGHT.syncDerivedWeather(state.cycle);
      state.cycle.darknessAlpha = 0.54;
      state.cycle.phaseLabel = 'DUSK STORM';

      state.structures.push(
        { id: 901, type: 'brazier', col: 30, row: 31, x: cx - 80, y: cy - 45, hp: 140, maxHp: 140, cooldown: 0, hitFlash: 0 },
        { id: 902, type: 'condenser', col: 28, row: 33, x: cx - 175, y: cy + 65, hp: 110, maxHp: 110, cooldown: 5, hitFlash: 0 },
        { id: 903, type: 'arc_ward', col: 34, row: 31, x: cx + 125, y: cy - 55, hp: 160, maxHp: 160, cooldown: 0.4, hitFlash: 0 },
        { id: 904, type: 'salt_wall', col: 33, row: 33, x: cx + 75, y: cy + 55, hp: 240, maxHp: 240, cooldown: 0, hitFlash: 0 }
      );

      const stalker = SG.ENEMIES.spawnEnemy(state, 'stalker', cx + 190, cy - 30);
      stalker.hp = 45;
      stalker.aiState = 'chase';
      const fleeing = SG.ENEMIES.spawnEnemy(state, 'stalker', cx - 15, cy - 95);
      fleeing.aiState = 'flee';
      const beetle = SG.ENEMIES.spawnEnemy(state, 'beetle', cx + 245, cy + 75);
      beetle.hp = 78;
      beetle.aiState = 'chase';

      state.zaps.push({ x1: cx + 125, y1: cy - 73, x2: cx + 190, y2: cy - 30, life: 0.22 });
      SG.ENEMIES.spawnPickup(state, cx - 105, cy + 85, 'salt', 2);
      SG.ENEMIES.spawnPickup(state, cx + 18, cy + 78, 'silica', 1);
      SG.RENDER.spawnFloatingText(state, cx + 190, cy - 88, '-26 ARC!', '#80ffdb');
      SG.RENDER.spawnFloatingText(state, cx - 105, cy + 54, '+2 Salt', '#ffffff');
    } else if (shotName === 'night') {
      state.player.x = cx + 10;
      state.player.y = cy + 15;
      state.player.hp = 76;
      state.player.hunger = 64;
      state.player.hydration = 59;
      state.player.facingX = 0.98;
      state.player.facingY = -0.15;
      state.player.swingTimer = 0.16;
      state.player.swingAngle = -0.15;

      state.cycle.day = 3;
      state.cycle.timeOfDay = 0.93;
      SG.DAYNIGHT.syncDerivedWeather(state.cycle);

      state.structures.push(
        { id: 911, type: 'brazier', col: 31, row: 32, x: cx - 55, y: cy + 15, hp: 140, maxHp: 140, cooldown: 0, hitFlash: 0 },
        { id: 912, type: 'arc_ward', col: 34, row: 30, x: cx + 95, y: cy - 75, hp: 160, maxHp: 160, cooldown: 0.2, hitFlash: 0 },
        { id: 913, type: 'salt_wall', col: 34, row: 33, x: cx + 115, y: cy + 45, hp: 240, maxHp: 240, cooldown: 0, hitFlash: 0 }
      );

      const s1 = SG.ENEMIES.spawnEnemy(state, 'stalker', cx + 150, cy - 18);
      s1.hp = 38;
      s1.hitFlash = 0.8;
      s1.aiState = 'chase';
      const s2 = SG.ENEMIES.spawnEnemy(state, 'stalker', cx - 18, cy - 72);
      s2.aiState = 'flee';
      const wisp = SG.ENEMIES.spawnEnemy(state, 'wisp', cx + 195, cy + 85);
      wisp.hp = 42;
      wisp.aiState = 'chase';

      state.zaps.push({ x1: cx + 95, y1: cy - 93, x2: cx + 150, y2: cy - 18, life: 0.25 });
      SG.RENDER.spawnParticles(state, cx + 150, cy - 18, '#80ffdb', 16, 110);
      SG.RENDER.spawnFloatingText(state, cx + 150, cy - 80, '-36 HIT!', '#ffd166');
    } else if (shotName === 'build') {
      state.player.x = cx - 20;
      state.player.y = cy + 30;
      state.player.hp = 92;
      state.player.hunger = 81;
      state.player.hydration = 77;
      state.cycle.day = 2;
      state.cycle.timeOfDay = 0.37;
      SG.DAYNIGHT.syncDerivedWeather(state.cycle);

      state.structures.push(
        { id: 921, type: 'brazier', col: 30, row: 32, x: cx - 95, y: cy + 15, hp: 140, maxHp: 140, cooldown: 0, hitFlash: 0 },
        { id: 922, type: 'condenser', col: 29, row: 34, x: cx - 140, y: cy + 110, hp: 110, maxHp: 110, cooldown: 6, hitFlash: 0 }
      );

      state.ui.modal = 'craft';
      state.ui.compactCraft = true;
      state.build.active = true;
      state.build.selectedType = 'arc_ward';
      SG.BUILDING.updateBuildGhost(state, cx + 120, cy - 10);
    } else if (shotName === 'day') {
      // Rich daytime gathering across Oasis + Silica Ridge border
      const targetX = SG.CONFIG.WORLD_WIDTH * 0.26;
      const targetY = SG.CONFIG.WORLD_HEIGHT * 0.30;
      state.player.x = targetX;
      state.player.y = targetY;
      state.player.hp = 94;
      state.player.hunger = 79;
      state.player.hydration = 84;
      state.player.facingX = 0.86;
      state.player.facingY = -0.5;
      state.player.swingTimer = 0.14;
      state.player.swingAngle = -0.52;

      state.inventory.slots[0] = { id: 'silica_pick', count: 1 };
      state.cycle.day = 2;
      state.cycle.timeOfDay = 0.52; // Scorching midday sun
      SG.DAYNIGHT.syncDerivedWeather(state.cycle);

      state.structures.push(
        { id: 931, type: 'condenser', col: 15, row: 19, x: targetX - 95, y: targetY + 40, hp: 110, maxHp: 110, cooldown: 4, hitFlash: 0 }
      );

      state.world.nodes.push(
        { id: 9901, kind: 'silica_spire', label: 'Silica Spire', drop: 'silica', qty: 3, hp: 28, maxHp: 50, minTier: 1, radius: 24, color: '#ff9f1c', x: targetX + 54, y: targetY - 26, hitFlash: 0.9, respawnAt: 0 },
        { id: 9902, kind: 'fig_tree', label: 'Oasis Fig', drop: 'desert_fig', qty: 2, hp: 28, maxHp: 28, minTier: 0, radius: 24, color: '#57b887', x: targetX - 140, y: targetY - 85, hitFlash: 0, respawnAt: 0 },
        { id: 9903, kind: 'brine_pool', label: 'Brine Spring', drop: 'brine', qty: 2, hp: 24, maxHp: 24, minTier: 0, radius: 24, color: '#39c0c8', x: targetX + 185, y: targetY + 95, hitFlash: 0, respawnAt: 0 }
      );

      const beetle = SG.ENEMIES.spawnEnemy(state, 'beetle', targetX + 235, targetY - 40);
      beetle.aiState = 'patrol';
      SG.ENEMIES.spawnPickup(state, targetX + 32, targetY + 28, 'silica', 2);
      SG.ENEMIES.spawnPickup(state, targetX - 38, targetY + 55, 'filtered_water', 1);
      SG.RENDER.spawnParticles(state, targetX + 54, targetY - 26, '#ffd166', 14, 95);
      SG.RENDER.spawnFloatingText(state, targetX + 54, targetY - 54, '+3 Silica', '#ffd166');
    }

    SG.PLAYER.updatePlayer(state, 0.016, 0, 0, state.player.x + state.player.facingX * 80, state.player.y + state.player.facingY * 80);
    state.camera.x = state.player.x - 640;
    state.camera.y = state.player.y - 360;
    return true;
  }

  SG.SHOTS = {
    applyScreenshotPreset,
  };
})(window);
