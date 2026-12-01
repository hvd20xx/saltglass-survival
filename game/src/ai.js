// Readable finite-state AI (idle, patrol, chase, attack, flee from Brazier light) for all desert threats.
// Satisfies bounty requirement: 2+ enemy types with readable AI (idle, chase, attack, flee/repel).

(function initSaltglassAI(global) {
  const SG = (global.SG = global.SG || {});

  function findRepellingBrazier(state, enemy) {
    if (!enemy.fearsLight) return null;
    for (const s of state.structures) {
      if (s.type !== 'brazier' && s.type !== 'obelisk') continue;
      const repelRadius = SG.CONFIG.STRUCTURES[s.type].repelRadius || 110;
      if (Math.hypot(enemy.x - s.x, enemy.y - s.y) < repelRadius) {
        return s;
      }
    }
    return null;
  }

  function updateNightAI(state, enemy, dt) {
    const p = state.player;
    const brazier = findRepellingBrazier(state, enemy);
    if (brazier) {
      enemy.aiState = 'flee';
      const dx = enemy.x - brazier.x;
      const dy = enemy.y - brazier.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      enemy.x += (dx / len) * enemy.speed * 1.28 * dt;
      enemy.y += (dy / len) * enemy.speed * 1.28 * dt;
      return true;
    }

    const distToPlayer = Math.hypot(p.x - enemy.x, p.y - enemy.y);
    if (distToPlayer <= enemy.range + p.radius) {
      enemy.aiState = 'attack';
      if (enemy.attackCooldown <= 0) {
        enemy.attackCooldown = 1.05;
        SG.PLAYER.damagePlayer(state, enemy.damage, enemy.x, enemy.y);
        if (enemy.hydrationDrain > 0) {
          p.hydration = Math.max(0, p.hydration - enemy.hydrationDrain);
          SG.RENDER.spawnFloatingText(state, p.x, p.y - 44, `-${enemy.hydrationDrain} H2O`, '#2ec4b6');
        }
      }
      return true;
    }
    return false;
  }

  function updateEnemyAI(state, dt) {
    const p = state.player;
    const cfg = SG.CONFIG;

    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      if (e.hp <= 0) {
        state.enemies.splice(i, 1);
        continue;
      }

      if (e.attackCooldown > 0) e.attackCooldown = Math.max(0, e.attackCooldown - dt);
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 5);

      // Apply knockback velocity decay
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.vx *= Math.pow(0.02, dt);
      e.vy *= Math.pow(0.02, dt);

      const handledNight = updateNightAI(state, e, dt);
      if (!handledNight) {
        const dist = Math.hypot(p.x - e.x, p.y - e.y);
        if (dist <= e.aggroRange) {
          e.aiState = 'chase';
          const dx = p.x - e.x;
          const dy = p.y - e.y;
          const len = Math.max(1, dist);
          const step = e.speed * dt;
          e.x += (dx / len) * step;
          e.y += (dy / len) * step;
        } else {
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) {
            e.aiState = e.aiState === 'idle' ? 'patrol' : 'idle';
            e.stateTimer = 1.5 + Math.random() * 2.0;
            e.patrolAngle = Math.random() * Math.PI * 2;
          }
          if (e.aiState === 'patrol') {
            e.x += Math.cos(e.patrolAngle) * e.speed * 0.45 * dt;
            e.y += Math.sin(e.patrolAngle) * e.speed * 0.45 * dt;
          }
        }
      }

      // Salt Bastions and solid structures block & absorb attacks
      for (const s of state.structures) {
        const minR = (s.type === 'salt_wall' ? 24 : 18) + e.radius;
        const dx = e.x - s.x;
        const dy = e.y - s.y;
        const d = Math.hypot(dx, dy);
        if (d < minR && d > 0.1) {
          e.x = s.x + (dx / d) * minR;
          e.y = s.y + (dy / d) * minR;
          if (e.attackCooldown <= 0 && !e.fearsLight) {
            e.attackCooldown = 1.2;
            s.hp -= e.damage * 0.7;
            s.hitFlash = 1;
          }
        }
      }

      e.x = Math.max(24, Math.min(cfg.WORLD_WIDTH - 24, e.x));
      e.y = Math.max(24, Math.min(cfg.WORLD_HEIGHT - 24, e.y));
    }
  }

  SG.AI = {
    updateNightAI,
    updateEnemyAI,
  };
})(window);
