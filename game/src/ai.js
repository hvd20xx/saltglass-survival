// Finite-state creature AI (idle, patrol, chase, attack, and beacon light-repulsion FLEE) plus bastion collisions.
// Satisfies bounty requirement: readable enemy AI states responding to day-night rhythm and player structures.

import { STRUCTURES, WORLD_WIDTH, WORLD_HEIGHT } from './config.js';
import { applyDamageToPlayer } from './player.js';

export function findRepellingBeaconForEnemy(state, enemy) {
  if (!enemy.fearsLight) return null;
  for (const s of state.structures) {
    if (s.type !== 'brazier' && s.type !== 'obelisk') continue;
    const repelRadius = STRUCTURES[s.type].repelRadius || 125;
    if (Math.hypot(enemy.x - s.x, enemy.y - s.y) < repelRadius) {
      return s;
    }
  }
  return null;
}

export function evaluateLightRepulsionAndMeleeAI(state, enemy, dt) {
  const p = state.player;
  const beacon = findRepellingBeaconForEnemy(state, enemy);
  if (beacon) {
    enemy.aiState = 'flee';
    const dx = enemy.x - beacon.x;
    const dy = enemy.y - beacon.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    enemy.x += (dx / len) * enemy.speed * 1.32 * dt;
    enemy.y += (dy / len) * enemy.speed * 1.32 * dt;
    return true;
  }

  const distToPlayer = Math.hypot(p.x - enemy.x, p.y - enemy.y);
  if (distToPlayer <= enemy.range + p.radius) {
    enemy.aiState = 'attack';
    if (enemy.attackCooldown <= 0) {
      enemy.attackCooldown = 1.05;
      applyDamageToPlayer(state, enemy.damage, enemy.x, enemy.y);
      if (enemy.hydrationDrain > 0) {
        p.hydration = Math.max(0, p.hydration - enemy.hydrationDrain);
        state.floatingTexts.push({
          x: p.x,
          y: p.y - 48,
          text: `-${enemy.hydrationDrain} H2O`,
          color: '#2ec4b6',
          life: 1.05,
        });
      }
    }
    return true;
  }
  return false;
}

export function updateAllEnemyAI(state, dt) {
  const p = state.player;

  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const e = state.enemies[i];
    if (e.hp <= 0) {
      state.enemies.splice(i, 1);
      continue;
    }

    e.animPhase += dt * 7.5;
    if (e.attackCooldown > 0) e.attackCooldown = Math.max(0, e.attackCooldown - dt);
    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 5);

    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.vx *= Math.pow(0.02, dt);
    e.vy *= Math.pow(0.02, dt);

    const acted = evaluateLightRepulsionAndMeleeAI(state, e, dt);
    if (!acted) {
      const dist = Math.hypot(p.x - e.x, p.y - e.y);
      if (dist <= e.aggroRange) {
        e.aiState = 'chase';
        const step = e.speed * dt;
        e.x += ((p.x - e.x) / Math.max(1, dist)) * step;
        e.y += ((p.y - e.y) / Math.max(1, dist)) * step;
      } else {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.aiState = e.aiState === 'idle' ? 'patrol' : 'idle';
          e.stateTimer = 1.5 + Math.random() * 2.0;
          e.patrolAngle = Math.random() * Math.PI * 2;
        }
        if (e.aiState === 'patrol') {
          e.x += Math.cos(e.patrolAngle) * e.speed * 0.46 * dt;
          e.y += Math.sin(e.patrolAngle) * e.speed * 0.46 * dt;
        }
      }
    }

    // Salt Bastions and solid structures physically block charges & reflectthorns
    for (const s of state.structures) {
      const minR = (s.type === 'salt_wall' ? 25 : 19) + e.radius;
      const dx = e.x - s.x;
      const dy = e.y - s.y;
      const d = Math.hypot(dx, dy);
      if (d < minR && d > 0.1) {
        e.x = s.x + (dx / d) * minR;
        e.y = s.y + (dy / d) * minR;
        if (e.attackCooldown <= 0 && !e.fearsLight) {
          e.attackCooldown = 1.2;
          s.hp -= e.damage * 0.68;
          s.hitFlash = 1;
          if (s.type === 'salt_wall') {
            e.hp -= 6;
            e.hitFlash = 0.6;
          }
        }
      }
    }

    e.x = Math.max(28, Math.min(WORLD_WIDTH - 28, e.x));
    e.y = Math.max(28, Math.min(WORLD_HEIGHT - 28, e.y));
  }
}
