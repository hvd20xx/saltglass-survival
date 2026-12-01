// Enemy spawning, combat damage with knockback/hit-flash, and bouncing world pickups.
// Satisfies bounty requirements: gathering pickups, combat feedback (hit flash, knockback, shake).

(function initSaltglassEnemies(global) {
  const SG = (global.SG = global.SG || {});

  function spawnEnemy(state, typeId, x, y) {
    const tpl = SG.CONFIG.ENEMY_TYPES[typeId];
    if (!tpl) return null;
    const enemy = {
      id: state.nextEntityId++,
      type: typeId,
      name: tpl.name,
      x,
      y,
      vx: 0,
      vy: 0,
      radius: typeId === 'beetle' ? 20 : 16,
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
      stateTimer: 1.5,
      attackCooldown: 0,
      hitFlash: 0,
      color: tpl.color,
      glow: tpl.glow,
    };
    state.enemies.push(enemy);
    return enemy;
  }

  function spawnPickup(state, x, y, itemId, count) {
    const angle = Math.random() * Math.PI * 2;
    const spd = 45 + Math.random() * 55;
    state.pickups.push({
      id: state.nextEntityId++,
      itemId,
      count,
      x,
      y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      z: 14,
      vz: 95,
      bobPhase: Math.random() * Math.PI * 2,
    });
  }

  function damageEnemy(state, enemy, dmg, fromX, fromY, knockback) {
    enemy.hp -= dmg;
    enemy.hitFlash = 1;
    const dx = enemy.x - fromX;
    const dy = enemy.y - fromY;
    const len = Math.max(1, Math.hypot(dx, dy));
    enemy.vx += (dx / len) * (knockback || 180);
    enemy.vy += (dy / len) * (knockback || 180);
    state.camera.shake = Math.max(state.camera.shake, 5);

    SG.RENDER.spawnParticles(state, enemy.x, enemy.y, enemy.glow, 10, 120);
    SG.RENDER.spawnFloatingText(state, enemy.x, enemy.y - 22, `-${dmg}`, '#ffd166');

    if (enemy.hp <= 0) {
      state.stats.kills += 1;
      const tpl = SG.CONFIG.ENEMY_TYPES[enemy.type];
      if (tpl) {
        for (const drop of tpl.drops) {
          const qty = drop.min + Math.floor(Math.random() * (drop.max - drop.min + 1));
          spawnPickup(state, enemy.x, enemy.y, drop.id, qty);
        }
      }
    }
  }

  function updatePickups(state, dt) {
    const p = state.player;
    for (let i = state.pickups.length - 1; i >= 0; i--) {
      const item = state.pickups[i];
      item.bobPhase += dt * 5;
      item.x += item.vx * dt;
      item.y += item.vy * dt;
      item.vx *= Math.pow(0.06, dt);
      item.vy *= Math.pow(0.06, dt);
      if (item.z > 0 || item.vz > 0) {
        item.z += item.vz * dt;
        item.vz -= 340 * dt;
        if (item.z <= 0) {
          item.z = 0;
          item.vz = 0;
        }
      }

      const dist = Math.hypot(p.x - item.x, p.y - item.y);
      if (dist < 115) {
        const pull = 280 * dt;
        item.x += ((p.x - item.x) / Math.max(1, dist)) * pull;
        item.y += ((p.y - item.y) / Math.max(1, dist)) * pull;
      }
      if (dist < 28) {
        const added = SG.INVENTORY.addItemToInventory(state.inventory, item.itemId, item.count);
        if (added > 0) {
          SG.AUDIO.playPickupSound();
          state.pickups.splice(i, 1);
        }
      }
    }
  }

  function updateEnemySpawning(state, dt) {
    state.spawnTimer -= dt;
    const cap = state.cycle.isNight ? 9 : 5;
    if (state.spawnTimer > 0 || state.enemies.length >= cap) return;

    state.spawnTimer = state.cycle.isNight ? 5.5 : 10.5;
    const angle = Math.random() * Math.PI * 2;
    const dist = 420 + Math.random() * 140;
    const sx = Math.max(64, Math.min(SG.CONFIG.WORLD_WIDTH - 64, state.player.x + Math.cos(angle) * dist));
    const sy = Math.max(64, Math.min(SG.CONFIG.WORLD_HEIGHT - 64, state.player.y + Math.sin(angle) * dist));

    const zone = SG.WORLD.getZoneAtPosition(state.world, sx, sy);
    let typeId = 'beetle';
    if (state.cycle.isNight) {
      typeId = Math.random() < 0.65 ? 'stalker' : 'wisp';
    } else if (zone.id === 'brine' || zone.id === 'silica') {
      typeId = Math.random() < 0.5 ? 'beetle' : 'wisp';
    }
    spawnEnemy(state, typeId, sx, sy);
  }

  SG.ENEMIES = {
    spawnEnemy,
    spawnPickup,
    damageEnemy,
    updatePickups,
    updateEnemySpawning,
  };
})(window);
