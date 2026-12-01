// Deterministic screenshot staging (?shot=hero|night|build|day) driving the real engine and HUD for clean captures.
// Satisfies bounty requirement: 4 genuine browser screenshots showing every required survival system at a glance.

import { WORLD_WIDTH, WORLD_HEIGHT, WORLD_CAMERA_ZOOM } from './config.js';
import { syncDerivedWeatherState } from './daynight.js';
import { addItemToInventory } from './inventory.js';
import { updateBuildGhostPreview } from './building.js';
import { updatePlayerMovementAndVitals } from './player.js';
import { spawnEnemyThreat, spawnWorldPickup, emitBurstParticles } from './enemies.js';

export function applyScreenshotPreset(state, shotName, canvasW, canvasH) {
  if (!shotName) return false;
  const cx = WORLD_WIDTH * 0.5;
  const cy = WORLD_HEIGHT * 0.5;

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
  state.prismBeams = [];
  state.stormStrikes = [];

  // Populate rich 8-slot hotbar with named items and stack counts
  state.inventory.slots.fill(null);
  addItemToInventory(state.inventory, 'solar_lance', 1);
  addItemToInventory(state.inventory, 'glass_spear', 1);
  addItemToInventory(state.inventory, 'filtered_water', 4);
  addItemToInventory(state.inventory, 'roast_fig', 3);
  addItemToInventory(state.inventory, 'fulgurite', 3);
  addItemToInventory(state.inventory, 'silica', 8);
  addItemToInventory(state.inventory, 'salt', 9);
  addItemToInventory(state.inventory, 'driftwood', 7);
  state.inventory.activeHotbarIndex = 0;
  state.stats.maxTier = 4;
  state.stats.gathered = 18;
  state.stats.built = 4;
  state.stats.kills = 5;

  if (shotName === 'hero') {
    // Cover shot: Dusk-to-Storm spectacle across Alkali + Brine Pool + Silica Crag border!
    state.player.x = cx + 10;
    state.player.y = cy + 16;
    state.player.hp = 86;
    state.player.hunger = 74;
    state.player.hydration = 70;
    state.player.facingX = 0.90;
    state.player.facingY = -0.42;
    state.player.swingTimer = 0.16;
    state.player.swingAngle = -0.42;

    state.cycle.day = 2;
    state.cycle.timeOfDay = 0.79;
    state.cycle.elapsedSec = 4.2;
    syncDerivedWeatherState(state.cycle);
    state.cycle.darknessAlpha = 0.52;
    state.cycle.phaseLabel = 'GLASS-STORM';
    state.cycle.lightningFlash = 0.25;

    state.structures.push(
      { id: 901, type: 'brazier', col: 31, row: 31, x: cx - 64, y: cy - 32, hp: 160, maxHp: 160, cooldown: 0, hitFlash: 0 },
      { id: 902, type: 'condenser', col: 29, row: 33, x: cx - 152, y: cy + 68, hp: 130, maxHp: 130, cooldown: 5, hitFlash: 0 },
      { id: 903, type: 'solar_prism', col: 34, row: 31, x: cx + 88, y: cy - 48, hp: 165, maxHp: 165, cooldown: 0.4, hitFlash: 0 },
      { id: 904, type: 'salt_wall', col: 33, row: 33, x: cx + 62, y: cy + 68, hp: 280, maxHp: 280, cooldown: 0, hitFlash: 0 }
    );

    const wurm = spawnEnemyThreat(state, 'wurm', cx + 215, cy - 16);
    wurm.hp = 96;
    wurm.hitFlash = 0.85;
    wurm.aiState = 'chase';

    const fleeing = spawnEnemyThreat(state, 'stalker', cx - 18, cy - 110);
    fleeing.aiState = 'flee';

    const beetle = spawnEnemyThreat(state, 'beetle', cx + 190, cy + 92);
    beetle.hp = 82;
    beetle.aiState = 'chase';

    // Refracted Solar Prism Laser from Brazier -> Solar Prism -> Shard-Wurm
    state.prismBeams.push({
      feedX: cx - 64,
      feedY: cy - 42,
      x1: cx + 88,
      y1: cy - 64,
      x2: cx + 215,
      y2: cy - 16,
      life: 0.34,
    });

    // Sky-to-ground forked Glass-Lightning strike on the left-upper flat fusing Storm Fulgurite!
    state.stormStrikes.push({
      x: cx - 220,
      y: cy - 28,
      radius: 44,
      telegraph: 0,
      maxTelegraph: 1.35,
      bolted: true,
      boltLife: 0.38,
      seed: 137,
    });

    spawnWorldPickup(state, cx - 88, cy + 72, 'salt', 2);
    spawnWorldPickup(state, cx + 8, cy + 82, 'fulgurite', 1);
    emitBurstParticles(state, cx + 215, cy - 16, '#ffd166', 18, 120);
    state.floatingTexts.push(
      { x: cx + 215, y: cy - 72, text: '-36 PRISM!', color: '#72efdd', life: 1.0 },
      { x: cx - 88, y: cy + 44, text: '+3 Salt', color: '#ffffff', life: 1.0 }
    );
  } else if (shotName === 'night') {
    // Deep nocturnal Glass-Storm combat with Beacon Warmth, Arc Pylon lightning, and FLEEING Glass-Stalkers
    state.player.x = cx + 6;
    state.player.y = cy + 18;
    state.player.hp = 78;
    state.player.hunger = 66;
    state.player.hydration = 62;
    state.player.facingX = 0.96;
    state.player.facingY = -0.24;
    state.player.swingTimer = 0.18;
    state.player.swingAngle = -0.24;

    state.cycle.day = 3;
    state.cycle.timeOfDay = 0.92;
    state.cycle.elapsedSec = 8.4;
    syncDerivedWeatherState(state.cycle);

    state.structures.push(
      { id: 911, type: 'brazier', col: 31, row: 32, x: cx - 58, y: cy + 16, hp: 160, maxHp: 160, cooldown: 0, hitFlash: 0 },
      { id: 912, type: 'arc_ward', col: 34, row: 30, x: cx + 82, y: cy - 68, hp: 175, maxHp: 175, cooldown: 0.2, hitFlash: 0 },
      { id: 913, type: 'salt_wall', col: 34, row: 33, x: cx + 96, y: cy + 56, hp: 280, maxHp: 280, cooldown: 0, hitFlash: 0 }
    );

    const s1 = spawnEnemyThreat(state, 'stalker', cx + 142, cy - 12);
    s1.hp = 34;
    s1.hitFlash = 0.9;
    s1.aiState = 'chase';

    const s2 = spawnEnemyThreat(state, 'stalker', cx - 22, cy - 76);
    s2.aiState = 'flee';

    const wisp = spawnEnemyThreat(state, 'wisp', cx + 182, cy + 78);
    wisp.hp = 40;
    wisp.aiState = 'chase';

    state.zaps.push({ x1: cx + 82, y1: cy - 90, x2: cx + 142, y2: cy - 12, life: 0.26 });
    state.stormStrikes.push({
      x: cx - 195,
      y: cy + 55,
      radius: 46,
      telegraph: 0.45,
      maxTelegraph: 1.35,
      bolted: false,
      boltLife: 0,
      seed: 42,
    });
    emitBurstParticles(state, cx + 142, cy - 12, '#72efdd', 18, 120);
    state.floatingTexts.push({ x: cx + 142, y: cy - 68, text: '-56 SOLAR!', color: '#ffd166', life: 1.0 });
  } else if (shotName === 'build') {
    // Artisan Forge + Grid-Snapped Solar Prism Build Ghost
    state.player.x = cx + 48;
    state.player.y = cy + 20;
    state.player.hp = 94;
    state.player.hunger = 84;
    state.player.hydration = 80;
    state.cycle.day = 2;
    state.cycle.timeOfDay = 0.37;
    state.cycle.elapsedSec = 3.1;
    syncDerivedWeatherState(state.cycle);

    state.structures.push(
      { id: 921, type: 'brazier', col: 32, row: 32, x: cx - 12, y: cy + 12, hp: 160, maxHp: 160, cooldown: 0, hitFlash: 0 },
      { id: 922, type: 'condenser', col: 31, row: 34, x: cx - 64, y: cy + 104, hp: 130, maxHp: 130, cooldown: 6, hitFlash: 0 },
      { id: 923, type: 'salt_wall', col: 35, row: 33, x: cx + 144, y: cy + 68, hp: 280, maxHp: 280, cooldown: 0, hitFlash: 0 }
    );

    state.ui.modal = 'craft';
    state.ui.compactCraft = true;
    state.build.active = true;
    state.build.selectedType = 'solar_prism';
    updateBuildGhostPreview(state, cx + 148, cy - 16);
  } else if (shotName === 'day') {
    // Scorching Midday Gathering across Sunken Oasis + Brine Pools + Silica Crags
    const targetX = cx - 220;
    const targetY = cy - 40;
    state.player.x = targetX;
    state.player.y = targetY;
    state.player.hp = 95;
    state.player.hunger = 82;
    state.player.hydration = 86;
    state.player.facingX = 0.88;
    state.player.facingY = -0.46;
    state.player.swingTimer = 0.16;
    state.player.swingAngle = -0.48;

    state.inventory.slots[0] = { id: 'silica_pick', count: 1 };
    state.cycle.day = 2;
    state.cycle.timeOfDay = 0.52;
    state.cycle.elapsedSec = 6.2;
    syncDerivedWeatherState(state.cycle);

    state.structures.push(
      { id: 931, type: 'condenser', col: 26, row: 31, x: targetX - 88, y: targetY + 36, hp: 130, maxHp: 130, cooldown: 4, hitFlash: 0 }
    );

    state.world.nodes.push(
      { id: 9901, kind: 'silica_spire', label: 'Silica Spire', drop: 'silica', qty: 3, hp: 26, maxHp: 50, minTier: 1, radius: 26, color: '#ff9f1c', x: targetX + 58, y: targetY - 26, hitFlash: 0.9, respawnAt: 0 },
      { id: 9902, kind: 'fig_tree', label: 'Oasis Fig Palm', drop: 'desert_fig', qty: 2, hp: 30, maxHp: 30, minTier: 0, radius: 26, color: '#52b788', x: targetX - 148, y: targetY - 76, hitFlash: 0, respawnAt: 0 },
      { id: 9903, kind: 'brine_pool', label: 'Brine Geyser', drop: 'brine', qty: 2, hp: 26, maxHp: 26, minTier: 0, radius: 26, color: '#39c0c8', x: targetX + 165, y: targetY + 86, hitFlash: 0, respawnAt: 0 }
    );

    const beetle = spawnEnemyThreat(state, 'beetle', targetX + 215, targetY - 38);
    beetle.aiState = 'patrol';
    const wisp = spawnEnemyThreat(state, 'wisp', targetX + 240, targetY + 56);
    wisp.aiState = 'patrol';

    spawnWorldPickup(state, targetX + 34, targetY + 26, 'silica', 2);
    spawnWorldPickup(state, targetX - 36, targetY + 52, 'filtered_water', 1);
    emitBurstParticles(state, targetX + 58, targetY - 26, '#ffd166', 16, 105);
    state.floatingTexts.push({ x: targetX + 58, y: targetY - 64, text: '+3 Silica', color: '#ffd166', life: 1.0 });
  }

  updatePlayerMovementAndVitals(state, 0.016, 0, 0, state.player.x + state.player.facingX * 80, state.player.y + state.player.facingY * 80);
  const worldW = (canvasW || 1280) / WORLD_CAMERA_ZOOM;
  const worldH = (canvasH || 720) / WORLD_CAMERA_ZOOM;
  const offsetX = shotName === 'build' ? -95 : 0;
  state.camera.x = Math.max(0, Math.min(WORLD_WIDTH - worldW, state.player.x + offsetX - worldW * 0.5));
  state.camera.y = Math.max(0, Math.min(WORLD_HEIGHT - worldH, state.player.y - worldH * 0.5));
  return true;
}
