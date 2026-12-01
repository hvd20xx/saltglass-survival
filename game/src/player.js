// Player nomad movement, thermal/hydration/hunger vitals, melee/harvest cleave, dash evade, and storm damage.
// Satisfies bounty requirements: health, hunger & hydration HUD stats, resource gathering, responsive combat.

import { WORLD_WIDTH, WORLD_HEIGHT, STRUCTURES, ITEMS } from './config.js';
import { getEquippedOrBestTool } from './inventory.js';
import { applyDamageToEnemy, spawnWorldPickup, emitBurstParticles } from './enemies.js';
import { playCombatHit, playGatherSound, playPlayerHurt, updateFootstepAudio } from './audio.js';

export function createPlayerState() {
  return {
    x: WORLD_WIDTH * 0.5,
    y: WORLD_HEIGHT * 0.5,
    vx: 0,
    vy: 0,
    radius: 17,
    speed: 212,
    facingX: 1,
    facingY: 0,
    hp: 100,
    maxHp: 100,
    hunger: 88,
    hydration: 86,
    thermal: 0,
    attackCooldown: 0,
    swingTimer: 0,
    swingAngle: 0,
    hitFlash: 0,
    dashCooldown: 0,
    dashTimer: 0,
    walkCycle: 0,
    statusTag: 'ALKALI READY',
    inWarmth: false,
    inShade: false,
  };
}

export function movePlayerWithCollision(state, dx, dy) {
  const p = state.player;
  const nx = Math.max(28, Math.min(WORLD_WIDTH - 28, p.x + dx));
  const ny = Math.max(28, Math.min(WORLD_HEIGHT - 28, p.y + dy));

  const isBlocked = (tx, ty) => {
    for (const n of state.world.nodes) {
      if (n.hp > 0 && Math.hypot(tx - n.x, ty - n.y) < p.radius + n.radius * 0.64) return true;
    }
    for (const s of state.structures) {
      const rad = s.type === 'salt_wall' ? 23 : 16;
      if (Math.hypot(tx - s.x, ty - s.y) < p.radius + rad) return true;
    }
    return false;
  };

  if (!isBlocked(nx, p.y)) p.x = nx;
  if (!isBlocked(p.x, ny)) p.y = ny;
}

export function triggerPlayerDeath(state, explicitReason) {
  const cycle = state.cycle;
  const p = state.player;
  p.hp = 0;
  if (state.screen === 'playing') {
    state.screen = 'gameover';
    state.deathReason = explicitReason
      || (cycle.isStorm && !p.inWarmth
        ? 'Frozen by the nocturnal Glass-Storm outside beacon shelter.'
        : p.hydration <= 0
          ? 'Dehydrated under the merciless alkali sun.'
          : 'Overwhelmed by crystalline desert predators.');
  }
}

export function updatePlayerSurvivalVitals(state, dt) {
  const p = state.player;
  const cycle = state.cycle;

  if (p.hp <= 0) {
    triggerPlayerDeath(state);
    return;
  }

  p.inWarmth = state.structures.some(
    (s) => (s.type === 'brazier' || s.type === 'obelisk') && Math.hypot(s.x - p.x, s.y - p.y) <= STRUCTURES[s.type].radius
  );
  p.inShade = state.structures.some(
    (s) => s.type === 'condenser' && Math.hypot(s.x - p.x, s.y - p.y) <= STRUCTURES.condenser.radius
  );

  // Thermal equilibrium (-100 storm frost <-> +100 heatwave)
  const targetThermal = cycle.isStorm
    ? (p.inWarmth ? 10 : -85)
    : cycle.isHeatwave
      ? (p.inShade ? 12 : 82)
      : 5;
  p.thermal += (targetThermal - p.thermal) * Math.min(1, dt * 1.4);

  const hungerRate = 0.56;
  const hydroMult = cycle.isHeatwave && !p.inShade ? 2.15 : p.inShade ? 0.35 : 1.0;
  p.hunger = Math.max(0, p.hunger - hungerRate * dt);
  p.hydration = Math.max(0, p.hydration - 0.70 * hydroMult * dt);

  if (p.hunger <= 0 || p.hydration <= 0) {
    p.hp = Math.max(0, p.hp - 4.2 * dt);
    p.statusTag = p.hydration <= 0 ? 'DEHYDRATED!' : 'STARVING!';
  } else if (cycle.isStorm && !p.inWarmth) {
    p.hp = Math.max(0, p.hp - 3.3 * dt);
    p.statusTag = 'STORM FROST!';
  } else if (p.inWarmth && cycle.isStorm) {
    p.statusTag = 'BEACON WARMTH';
    if (p.hunger > 52 && p.hydration > 52) p.hp = Math.min(p.maxHp, p.hp + 3.0 * dt);
  } else if (cycle.isHeatwave && p.inShade) {
    p.statusTag = 'SHADE CANOPY';
    if (p.hunger > 52 && p.hydration > 52) p.hp = Math.min(p.maxHp, p.hp + 2.6 * dt);
  } else if (cycle.isHeatwave) {
    p.statusTag = 'SCORCHING 2x H2O';
  } else if (p.hunger > 58 && p.hydration > 58) {
    p.statusTag = 'WELL SUSTAINED';
    p.hp = Math.min(p.maxHp, p.hp + 2.2 * dt);
  } else {
    p.statusTag = 'EXPOSED FLATS';
  }

  if (p.hp <= 0) triggerPlayerDeath(state);
}

export function updatePlayerMovementAndVitals(state, dt, moveX, moveY, aimWorldX, aimWorldY) {
  const p = state.player;
  if (p.attackCooldown > 0) p.attackCooldown = Math.max(0, p.attackCooldown - dt);
  if (p.swingTimer > 0) p.swingTimer = Math.max(0, p.swingTimer - dt);
  if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt * 4);
  if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  if (p.dashTimer > 0) p.dashTimer = Math.max(0, p.dashTimer - dt);

  const aimDx = aimWorldX - p.x;
  const aimDy = aimWorldY - p.y;
  const aimLen = Math.hypot(aimDx, aimDy);
  if (aimLen > 4) {
    p.facingX = aimDx / aimLen;
    p.facingY = aimDy / aimLen;
  }

  const moveLen = Math.hypot(moveX, moveY);
  if (moveLen > 0) {
    const speed = p.dashTimer > 0 ? p.speed * 2.2 : p.speed;
    const step = speed * dt;
    movePlayerWithCollision(state, (moveX / moveLen) * step, (moveY / moveLen) * step);
    p.walkCycle += dt * (p.dashTimer > 0 ? 18 : 10);
  }
  updateFootstepAudio(dt, moveLen > 0, p.dashTimer > 0);
  updatePlayerSurvivalVitals(state, dt);
}

export function executePlayerHarvestOrStrike(state) {
  const p = state.player;
  if (p.attackCooldown > 0) return;

  const tool = getEquippedOrBestTool(state.inventory);
  p.attackCooldown = 0.27;
  p.swingTimer = 0.22;
  p.swingAngle = Math.atan2(p.facingY, p.facingX);

  let hitEnemy = false;
  for (const enemy of state.enemies) {
    const dx = enemy.x - p.x;
    const dy = enemy.y - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= tool.range + enemy.radius) {
      const dot = (dx * p.facingX + dy * p.facingY) / Math.max(1, dist);
      if (dot > 0.12 || dist < 46) {
        applyDamageToEnemy(state, enemy, tool.damage, p.x, p.y, 245, tool.tier >= 4 ? 'SOLAR!' : '');
        hitEnemy = true;
      }
    }
  }
  if (hitEnemy) {
    playCombatHit();
    return;
  }

  let bestNode = null;
  let bestDist = tool.range + 28;
  for (const node of state.world.nodes) {
    if (node.hp <= 0) continue;
    const d = Math.hypot(node.x - p.x, node.y - p.y);
    if (d <= bestDist) {
      bestDist = d;
      bestNode = node;
    }
  }

  if (bestNode) {
    const dmg = 13 + tool.harvest * 7;
    bestNode.hp -= dmg;
    bestNode.hitFlash = 1;
    state.camera.shake = Math.max(state.camera.shake, 4);
    playGatherSound(bestNode.kind);
    emitBurstParticles(state, bestNode.x, bestNode.y, bestNode.color, 10, 100);

    if (bestNode.hp <= 0) {
      bestNode.hp = 0;
      bestNode.respawnAt = state.cycle.elapsedSec + 40;
      const yieldQty = bestNode.qty + (tool.tier >= 2 ? 1 : 0);
      for (let k = 0; k < yieldQty; k++) {
        spawnWorldPickup(state, bestNode.x, bestNode.y, bestNode.drop, 1);
      }
      state.stats.gathered += yieldQty;
      state.floatingTexts.push({
        x: bestNode.x,
        y: bestNode.y - 26,
        text: `+${yieldQty} ${ITEMS[bestNode.drop].short}`,
        color: '#ffffff',
        life: 1.1,
      });
    }
  }
}

export function triggerNomadDash(state) {
  const p = state.player;
  if (p.dashCooldown > 0) return;
  p.dashTimer = 0.17;
  p.dashCooldown = 1.05;
  emitBurstParticles(state, p.x, p.y, '#e8d7b9', 10, 80);
}

export function applyDamageToPlayer(state, amount, fromX, fromY, customLabel) {
  const p = state.player;
  if (p.hitFlash > 0.45) return;
  p.hp = Math.max(0, p.hp - amount);
  p.hitFlash = 1;
  state.camera.shake = Math.max(state.camera.shake, 8.5);
  const dx = p.x - fromX;
  const dy = p.y - fromY;
  const len = Math.max(1, Math.hypot(dx, dy));
  movePlayerWithCollision(state, (dx / len) * 22, (dy / len) * 22);
  playPlayerHurt();
  state.floatingTexts.push({
    x: p.x,
    y: p.y - 30,
    text: customLabel || `-${Math.round(amount)} HP`,
    color: '#ff4d6d',
    life: 1.05,
  });
  if (p.hp <= 0) triggerPlayerDeath(state);
}
