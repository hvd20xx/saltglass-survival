// Player movement, gathering, combat swings, dash, and Health/Hunger/Hydration vitals loop.
// Satisfies bounty requirements: player stats (Health, Hunger, Hydration), drain, regen, gathering.

(function initSaltglassPlayer(global) {
  const SG = (global.SG = global.SG || {});

  function createPlayerState() {
    const cfg = SG.CONFIG;
    return {
      x: cfg.WORLD_WIDTH * 0.5,
      y: cfg.WORLD_HEIGHT * 0.5,
      vx: 0,
      vy: 0,
      radius: 16,
      speed: 205,
      facingX: 1,
      facingY: 0,
      hp: 100,
      maxHp: 100,
      hunger: 88,
      hydration: 86,
      attackCooldown: 0,
      swingTimer: 0,
      swingAngle: 0,
      hitFlash: 0,
      dashCooldown: 0,
      dashTimer: 0,
      statusTag: 'EXPOSED',
      inWarmth: false,
      inShade: false,
    };
  }

  function movePlayerWithCollision(state, dx, dy) {
    const p = state.player;
    const cfg = SG.CONFIG;
    const nx = Math.max(24, Math.min(cfg.WORLD_WIDTH - 24, p.x + dx));
    const ny = Math.max(24, Math.min(cfg.WORLD_HEIGHT - 24, p.y + dy));

    const blocked = (tx, ty) => {
      for (const n of state.world.nodes) {
        if (n.hp > 0 && Math.hypot(tx - n.x, ty - n.y) < p.radius + n.radius * 0.68) return true;
      }
      for (const s of state.structures) {
        const rad = s.type === 'salt_wall' ? 22 : 16;
        if (Math.hypot(tx - s.x, ty - s.y) < p.radius + rad) return true;
      }
      return false;
    };

    if (!blocked(nx, p.y)) p.x = nx;
    if (!blocked(p.x, ny)) p.y = ny;
  }

  function triggerPlayerDeath(state) {
    const cycle = state.cycle;
    const p = state.player;
    p.hp = 0;
    if (state.screen === 'playing') {
      state.screen = 'gameover';
      state.deathReason = cycle.isStorm && !p.inWarmth
        ? 'Frozen by the nocturnal Glass-Storm.'
        : p.hydration <= 0
          ? 'Dehydrated on the scorching alkali flats.'
          : 'Overwhelmed by desert horrors.';
    }
  }

  function updatePlayerVitals(state, dt) {
    const p = state.player;
    const cycle = state.cycle;

    if (p.hp <= 0) {
      triggerPlayerDeath(state);
      return;
    }

    p.inWarmth = state.structures.some(
      (s) => (s.type === 'brazier' || s.type === 'obelisk') && Math.hypot(s.x - p.x, s.y - p.y) <= SG.CONFIG.STRUCTURES[s.type].radius
    );
    p.inShade = state.structures.some(
      (s) => s.type === 'condenser' && Math.hypot(s.x - p.x, s.y - p.y) <= SG.CONFIG.STRUCTURES.condenser.radius
    );

    const hungerRate = 0.58;
    const hydroMult = cycle.isHeatwave && !p.inShade ? 2.15 : p.inShade ? 0.45 : 1.0;
    const hydrationRate = 0.72 * hydroMult;

    p.hunger = Math.max(0, p.hunger - hungerRate * dt);
    p.hydration = Math.max(0, p.hydration - hydrationRate * dt);

    if (p.hunger <= 0 || p.hydration <= 0) {
      p.hp = Math.max(0, p.hp - 4.2 * dt);
      p.statusTag = p.hydration <= 0 ? 'DEHYDRATED!' : 'STARVING!';
    } else if (cycle.isStorm && !p.inWarmth) {
      p.hp = Math.max(0, p.hp - 3.4 * dt);
      p.statusTag = 'FREEZING STORM!';
    } else if (p.inWarmth && cycle.isStorm) {
      p.statusTag = 'BEACON WARMTH';
      if (p.hunger > 55 && p.hydration > 55) p.hp = Math.min(p.maxHp, p.hp + 2.8 * dt);
    } else if (cycle.isHeatwave && p.inShade) {
      p.statusTag = 'CONDENSER SHADE';
      if (p.hunger > 55 && p.hydration > 55) p.hp = Math.min(p.maxHp, p.hp + 2.4 * dt);
    } else if (cycle.isHeatwave) {
      p.statusTag = 'HEATWAVE 2x THIRST';
    } else if (p.hunger > 60 && p.hydration > 60) {
      p.statusTag = 'WELL FED';
      p.hp = Math.min(p.maxHp, p.hp + 2.2 * dt);
    } else {
      p.statusTag = 'ALKALI EXPOSED';
    }

    if (p.hp <= 0) {
      triggerPlayerDeath(state);
    }
  }

  function updatePlayer(state, dt, moveX, moveY, aimWorldX, aimWorldY) {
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
      const speed = p.dashTimer > 0 ? p.speed * 2.15 : p.speed;
      const step = speed * dt;
      movePlayerWithCollision(state, (moveX / moveLen) * step, (moveY / moveLen) * step);
    }

    updatePlayerVitals(state, dt);
  }

  function triggerPlayerAction(state) {
    const p = state.player;
    if (p.attackCooldown > 0) return;

    const tool = SG.INVENTORY.getBestToolInInventory(state.inventory);
    p.attackCooldown = 0.28;
    p.swingTimer = 0.20;
    p.swingAngle = Math.atan2(p.facingY, p.facingX);

    // Hit enemies inside arc first
    let hitAny = false;
    for (const enemy of state.enemies) {
      const dx = enemy.x - p.x;
      const dy = enemy.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= tool.range + enemy.radius) {
        const dot = (dx * p.facingX + dy * p.facingY) / Math.max(1, dist);
        if (dot > 0.15 || dist < 44) {
          SG.ENEMIES.damageEnemy(state, enemy, tool.damage, p.x, p.y, 240);
          hitAny = true;
        }
      }
    }
    if (hitAny) {
      SG.AUDIO.playCombatHit();
      return;
    }

    // Otherwise gather closest resource node in reach
    let bestNode = null;
    let bestDist = tool.range + 24;
    for (const node of state.world.nodes) {
      if (node.hp <= 0) continue;
      const d = Math.hypot(node.x - p.x, node.y - p.y);
      if (d <= bestDist) {
        bestDist = d;
        bestNode = node;
      }
    }

    if (bestNode) {
      const dmg = 12 + tool.harvest * 7;
      bestNode.hp -= dmg;
      bestNode.hitFlash = 1;
      state.camera.shake = Math.max(state.camera.shake, 4);
      SG.AUDIO.playGatherSound(bestNode.kind);
      SG.RENDER.spawnParticles(state, bestNode.x, bestNode.y, bestNode.color, 9, 95);

      if (bestNode.hp <= 0) {
        bestNode.hp = 0;
        bestNode.respawnAt = state.cycle.elapsedSec + 42;
        const yieldQty = bestNode.qty + (tool.tier >= 2 ? 1 : 0);
        for (let k = 0; k < yieldQty; k++) {
          SG.ENEMIES.spawnPickup(state, bestNode.x, bestNode.y, bestNode.drop, 1);
        }
        state.stats.gathered += yieldQty;
        SG.RENDER.spawnFloatingText(state, bestNode.x, bestNode.y - 24, `+${yieldQty} ${SG.CONFIG.ITEMS[bestNode.drop].short}`, '#ffffff');
      }
    }
  }

  function triggerPlayerDash(state) {
    const p = state.player;
    if (p.dashCooldown > 0) return;
    p.dashTimer = 0.16;
    p.dashCooldown = 1.1;
    SG.RENDER.spawnParticles(state, p.x, p.y, '#e2d2b7', 8, 70);
  }

  function damagePlayer(state, amount, fromX, fromY) {
    const p = state.player;
    if (p.hitFlash > 0.45) return;
    p.hp = Math.max(0, p.hp - amount);
    p.hitFlash = 1;
    state.camera.shake = Math.max(state.camera.shake, 8);
    const dx = p.x - fromX;
    const dy = p.y - fromY;
    const len = Math.max(1, Math.hypot(dx, dy));
    movePlayerWithCollision(state, (dx / len) * 20, (dy / len) * 20);
    SG.AUDIO.playPlayerHurt();
    SG.RENDER.spawnFloatingText(state, p.x, p.y - 28, `-${Math.round(amount)} HP`, '#ef476f');
    if (p.hp <= 0) triggerPlayerDeath(state);
  }

  SG.PLAYER = {
    createPlayerState,
    updatePlayer,
    triggerPlayerAction,
    triggerPlayerDash,
    damagePlayer,
  };
})(window);
