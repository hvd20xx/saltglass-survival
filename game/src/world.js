// Seeded procedural world generator with 4 distinct desert zones and gatherable resource nodes.
// Satisfies bounty requirement: seeded procedural world with distinct zones and gatherable nodes.

(function initSaltglassWorld(global) {
  const SG = (global.SG = global.SG || {});

  function createSeededRng(seed) {
    let state = (seed >>> 0) || 1337;
    return function nextRandom() {
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashGrid(ix, iy, seed) {
    let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    h = (h ^ (h >>> 13)) | 0;
    h = Math.imul(h, 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function sampleValueNoise(x, y, seed) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hashGrid(ix, iy, seed);
    const b = hashGrid(ix + 1, iy, seed);
    const c = hashGrid(ix, iy + 1, seed);
    const d = hashGrid(ix + 1, iy + 1, seed);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }

  function determineZoneAt(col, row, cols, rows, seed) {
    const nx = (col / cols) * 2 - 1;
    const ny = (row / rows) * 2 - 1;
    const dist = Math.hypot(nx, ny);
    const warp = (sampleValueNoise(col * 0.09, row * 0.09, seed + 17) - 0.5) * 0.28;
    const angle = Math.atan2(ny, nx) + warp;

    if (dist < 0.24) return 'alkali';
    if (dist > 0.55 && angle > -2.5 && angle < -0.5) return 'silica';
    if (dist > 0.35 && angle >= 0.45 && angle <= 2.35) return 'brine';
    if (dist > 0.44 && (angle <= -2.5 || angle >= 2.35)) return 'oasis';
    if (sampleValueNoise(col * 0.12, row * 0.12, seed + 71) > 0.72 && dist > 0.3) return 'silica';
    return 'alkali';
  }

  function nodeTemplateForZone(zoneId, rng) {
    const roll = rng();
    if (zoneId === 'alkali') {
      if (roll < 0.42) return { kind: 'salt_crust', label: 'Salt Crust', drop: 'salt', qty: 2, hp: 32, minTier: 0, radius: 22, color: '#f8fafc' };
      if (roll < 0.74) return { kind: 'driftwood', label: 'Driftwood', drop: 'driftwood', qty: 2, hp: 28, minTier: 0, radius: 20, color: '#b07d4f' };
      if (roll < 0.90) return { kind: 'cactus', label: 'Alkali Cactus', drop: 'cactus_pulp', qty: 2, hp: 24, minTier: 0, radius: 18, color: '#70e000' };
      return { kind: 'scrap_wreck', label: 'Iron Scrap', drop: 'scrap', qty: 2, hp: 46, minTier: 1, radius: 22, color: '#94a3b8' };
    }
    if (zoneId === 'brine') {
      if (roll < 0.50) return { kind: 'brine_pool', label: 'Brine Spring', drop: 'brine', qty: 2, hp: 24, minTier: 0, radius: 24, color: '#39c0c8' };
      if (roll < 0.80) return { kind: 'salt_crust', label: 'Salt Crust', drop: 'salt', qty: 3, hp: 32, minTier: 0, radius: 22, color: '#ffffff' };
      return { kind: 'driftwood', label: 'Driftwood', drop: 'driftwood', qty: 2, hp: 28, minTier: 0, radius: 20, color: '#b07d4f' };
    }
    if (zoneId === 'silica') {
      if (roll < 0.56) return { kind: 'silica_spire', label: 'Silica Spire', drop: 'silica', qty: 2, hp: 50, minTier: 1, radius: 24, color: '#ff9f1c' };
      if (roll < 0.86) return { kind: 'scrap_wreck', label: 'Iron Scrap', drop: 'scrap', qty: 2, hp: 46, minTier: 1, radius: 22, color: '#94a3b8' };
      return { kind: 'salt_crust', label: 'Salt Crust', drop: 'salt', qty: 2, hp: 32, minTier: 0, radius: 20, color: '#f8fafc' };
    }
    if (roll < 0.45) return { kind: 'fig_tree', label: 'Oasis Fig', drop: 'desert_fig', qty: 2, hp: 28, minTier: 0, radius: 24, color: '#57b887' };
    if (roll < 0.72) return { kind: 'cactus', label: 'Alkali Cactus', drop: 'cactus_pulp', qty: 2, hp: 24, minTier: 0, radius: 18, color: '#70e000' };
    if (roll < 0.90) return { kind: 'brine_pool', label: 'Brine Spring', drop: 'brine', qty: 2, hp: 24, minTier: 0, radius: 22, color: '#39c0c8' };
    return { kind: 'driftwood', label: 'Driftwood', drop: 'driftwood', qty: 2, hp: 28, minTier: 0, radius: 20, color: '#b07d4f' };
  }

  function generateSurvivalWorld(seed) {
    const cfg = SG.CONFIG;
    const rng = createSeededRng(seed);
    const tiles = [];
    for (let r = 0; r < cfg.WORLD_ROWS; r++) {
      const row = [];
      for (let c = 0; c < cfg.WORLD_COLS; c++) {
        row.push(determineZoneAt(c, r, cfg.WORLD_COLS, cfg.WORLD_ROWS, seed));
      }
      tiles.push(row);
    }

    const nodes = [];
    const centerX = cfg.WORLD_WIDTH * 0.5;
    const centerY = cfg.WORLD_HEIGHT * 0.5;
    let nextId = 1;

    // Guarantee starter Salt, Driftwood, and Cactus right around the caravan camp.
    const starterRing = [
      { kind: 'salt_crust', label: 'Salt Crust', drop: 'salt', qty: 3, hp: 30, minTier: 0, radius: 22, color: '#f8fafc', dx: -155, dy: -85 },
      { kind: 'driftwood', label: 'Driftwood', drop: 'driftwood', qty: 3, hp: 26, minTier: 0, radius: 20, color: '#b07d4f', dx: 150, dy: -90 },
      { kind: 'cactus', label: 'Alkali Cactus', drop: 'cactus_pulp', qty: 2, hp: 22, minTier: 0, radius: 18, color: '#70e000', dx: -140, dy: 120 },
      { kind: 'salt_crust', label: 'Salt Crust', drop: 'salt', qty: 3, hp: 30, minTier: 0, radius: 22, color: '#f8fafc', dx: 165, dy: 115 },
      { kind: 'driftwood', label: 'Driftwood', drop: 'driftwood', qty: 3, hp: 26, minTier: 0, radius: 20, color: '#b07d4f', dx: 15, dy: -175 },
      { kind: 'silica_spire', label: 'Silica Spire', drop: 'silica', qty: 2, hp: 46, minTier: 0, radius: 24, color: '#ff9f1c', dx: 245, dy: -35 },
    ];
    for (const s of starterRing) {
      nodes.push({
        id: nextId++,
        kind: s.kind,
        label: s.label,
        drop: s.drop,
        qty: s.qty,
        hp: s.hp,
        maxHp: s.hp,
        minTier: s.minTier,
        radius: s.radius,
        color: s.color,
        x: centerX + s.dx,
        y: centerY + s.dy,
        hitFlash: 0,
        respawnAt: 0,
      });
    }

    for (let i = 0; i < 165; i++) {
      const col = 2 + Math.floor(rng() * (cfg.WORLD_COLS - 4));
      const row = 2 + Math.floor(rng() * (cfg.WORLD_ROWS - 4));
      const x = (col + 0.2 + rng() * 0.6) * cfg.TILE_SIZE;
      const y = (row + 0.2 + rng() * 0.6) * cfg.TILE_SIZE;
      if (Math.hypot(x - centerX, y - centerY) < 120) continue;
      const tooClose = nodes.some((n) => Math.hypot(n.x - x, n.y - y) < 62);
      if (tooClose) continue;
      const zoneId = tiles[row][col];
      const tpl = nodeTemplateForZone(zoneId, rng);
      nodes.push({
        id: nextId++,
        kind: tpl.kind,
        label: tpl.label,
        drop: tpl.drop,
        qty: tpl.qty,
        hp: tpl.hp,
        maxHp: tpl.hp,
        minTier: tpl.minTier,
        radius: tpl.radius,
        color: tpl.color,
        x,
        y,
        hitFlash: 0,
        respawnAt: 0,
      });
    }

    return { seed, tiles, nodes };
  }

  function getZoneAtPosition(world, x, y) {
    const cfg = SG.CONFIG;
    const col = Math.max(0, Math.min(cfg.WORLD_COLS - 1, Math.floor(x / cfg.TILE_SIZE)));
    const row = Math.max(0, Math.min(cfg.WORLD_ROWS - 1, Math.floor(y / cfg.TILE_SIZE)));
    const id = world.tiles[row][col];
    return cfg.ZONES[id] || cfg.ZONES.alkali;
  }

  function updateResourceRespawns(world, elapsedSec) {
    for (const node of world.nodes) {
      if (node.hitFlash > 0) node.hitFlash = Math.max(0, node.hitFlash - 0.08);
      if (node.hp <= 0 && node.respawnAt > 0 && elapsedSec >= node.respawnAt) {
        node.hp = node.maxHp;
        node.respawnAt = 0;
      }
    }
  }

  SG.WORLD = {
    createSeededRng,
    generateSurvivalWorld,
    getZoneAtPosition,
    updateResourceRespawns,
  };
})(window);
