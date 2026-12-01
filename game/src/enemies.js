// Enemy spawning, 4 distinct creature types (Stalker, Scarab, Wisp, Shard-Wurm), knockback combat, and pickups.
// Satisfies bounty requirements: distinct threats on screen, instant hit/pickup feedback, and combat loot drops.

import { ENEMY_TYPES, WORLD_WIDTH, WORLD_HEIGHT } from './config.js';
import { addItemToInventory } from './inventory.js';
import { getBiomeAtPosition } from './world.js';
import { playPickupSound } from './audio.js';

export function emitBurstParticles(state, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = (0.3 + Math.random() * 0.7) * (speed || 95);
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      size: 2.5 + Math.random() * 4,
      color,
      life: 0.35 + Math.random() * 0.4,
      maxLife: 0.75,
    });
  }
}

export function spawnEnemyThreat(state, typeId, x, y) {
  const tpl = ENEMY_TYPES[typeId];
  if (!tpl) return null;
  const radius = typeId === 'wurm' ? 24 : typeId === 'beetle' ? 21 : 17;
  const enemy = {
    id: state.nextEntityId++,
    type: typeId,
    name: tpl.name,
    x,
    y,
    vx: 0,
    vy: 0,
    radius,
    hp: tpl.hp,
    maxHp: tpl.hp,
    speed: tpl.speed,
    damage: tpl.damage,
    hydrationDrain: tpl.hydrationDrain || 0,
    range: tpl.range,
    aggroRange: tpl.aggroRange,
    fearsLight: tpl.fearsLight,
    aiState: 'patrol',
    patrolAngle: Math.random() * Math.PI * 2,
    stateTimer: 1.6,
    attackCooldown: 0,
    hitFlash: 0,
    animPhase: Math.random() * Math.PI * 2,
    color: tpl.color,
    glow: tpl.glow,
  };
  state.enemies.push(enemy);
  return enemy;
}

export function spawnWorldPickup(state, x, y, itemId, count) {
  const angle = Math.random() * Math.PI * 2;
  const spd = 48 + Math.random() * 56;
  state.pickups.push({
    id: state.nextEntityId++,
    itemId,
    count,
    x,
    y,
    vx: Math.cos(angle) * spd,
    vy: Math.sin(angle) * spd,
    z: 15,
    vz: 105,
    bobPhase: Math.random() * Math.PI * 2,
  });
}

export function applyDamageToEnemy(state, enemy, dmg, fromX, fromY, knockback, tag) {
  enemy.hp -= dmg;
  enemy.hitFlash = 1;
  const dx = enemy.x - fromX;
  const dy = enemy.y - fromY;
  const len = Math.max(1, Math.hypot(dx, dy));
  enemy.vx += (dx / len) * (knockback || 185);
  enemy.vy += (dy / len) * (knockback || 185);
  state.camera.shake = Math.max(state.camera.shake, 5.5);

  emitBurstParticles(state, enemy.x, enemy.y, enemy.glow, 12, 130);
  state.floatingTexts.push({
    x: enemy.x,
    y: enemy.y - 26,
    text: tag ? `-${dmg} ${tag}` : `-${dmg}`,
    color: tag === 'PRISM!' ? '#72efdd' : '#ffd166',
    life: 1.05,
  });

  if (enemy.hp <= 0) {
    state.stats.kills += 1;
    const tpl = ENEMY_TYPES[enemy.type];
    if (tpl) {
      for (const drop of tpl.drops) {
        const qty = drop.min + Math.floor(Math.random() * (drop.max - drop.min + 1));
        if (qty > 0) spawnWorldPickup(state, enemy.x, enemy.y, drop.id, qty);
      }
    }
  }
}

export function updateBouncingPickups(state, dt) {
  const p = state.player;
  for (let i = state.pickups.length - 1; i >= 0; i--) {
    const item = state.pickups[i];
    item.bobPhase += dt * 5.2;
    item.x += item.vx * dt;
    item.y += item.vy * dt;
    item.vx *= Math.pow(0.06, dt);
    item.vy *= Math.pow(0.06, dt);
    if (item.z > 0 || item.vz > 0) {
      item.z += item.vz * dt;
      item.vz -= 350 * dt;
      if (item.z <= 0) {
        item.z = 0;
        item.vz = 0;
      }
    }

    const dist = Math.hypot(p.x - item.x, p.y - item.y);
    if (dist < 122) {
      const pull = 300 * dt;
      item.x += ((p.x - item.x) / Math.max(1, dist)) * pull;
      item.y += ((p.y - item.y) / Math.max(1, dist)) * pull;
    }
    if (dist < 30) {
      const added = addItemToInventory(state.inventory, item.itemId, item.count);
      if (added > 0) {
        playPickupSound();
        state.pickups.splice(i, 1);
      }
    }
  }
}

export function updateBiomeEnemySpawning(state, dt) {
  state.spawnTimer -= dt;
  const cap = state.cycle.isNight ? 10 : 6;
  if (state.spawnTimer > 0 || state.enemies.length >= cap) return;

  state.spawnTimer = state.cycle.isNight ? 5.2 : 9.8;
  const angle = Math.random() * Math.PI * 2;
  const dist = 420 + Math.random() * 140;
  const sx = Math.max(72, Math.min(WORLD_WIDTH - 72, state.player.x + Math.cos(angle) * dist));
  const sy = Math.max(72, Math.min(WORLD_HEIGHT - 72, state.player.y + Math.sin(angle) * dist));

  const zone = getBiomeAtPosition(state.world, sx, sy);
  let typeId = 'beetle';
  const roll = Math.random();
  if (state.cycle.isNight) {
    typeId = roll < 0.52 ? 'stalker' : roll < 0.80 ? 'wisp' : 'wurm';
  } else if (zone.id === 'silica') {
    typeId = roll < 0.45 ? 'wurm' : 'beetle';
  } else if (zone.id === 'brine') {
    typeId = roll < 0.55 ? 'wisp' : 'beetle';
  }
  spawnEnemyThreat(state, typeId, sx, sy);
}
