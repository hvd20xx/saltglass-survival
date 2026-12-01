// Seeded procedural world generator creating 4 desert biomes, organic salt-plate decals, and 8 resource node types.
// Satisfies bounty requirement: seeded procedural world with distinct zones and gatherable resource nodes.

import { TILE_SIZE, WORLD_COLS, WORLD_ROWS, WORLD_WIDTH, WORLD_HEIGHT, ZONES } from './config.js';

export function createSeededRng(seed) {
  let state = (seed >>> 0) || 42026;
  return function nextSeededRandom() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashGridCoord(ix, iy, seed) {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  h = (h ^ (h >>> 13)) | 0;
  h = Math.imul(h, 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function sampleSmoothNoise(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hashGridCoord(ix, iy, seed);
  const b = hashGridCoord(ix + 1, iy, seed);
  const c = hashGridCoord(ix, iy + 1, seed);
  const d = hashGridCoord(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function classifyBiomeTile(col, row, cols, rows, seed) {
  const nx = (col / cols) * 2 - 1;
  const ny = (row / rows) * 2 - 1;
  const dist = Math.hypot(nx, ny);
  const n1 = sampleSmoothNoise(col * 0.11, row * 0.11, seed + 19);
  const n2 = sampleSmoothNoise(col * 0.17, row * 0.17, seed + 83);
  const angle = Math.atan2(ny, nx) + (n1 - 0.5) * 0.45;

  // Scenic tri-biome crossroads near central basin so exploration hits rich contrast fast
  if (dist > 0.11 && dist < 0.36 && angle > 0.32 && angle < 1.35) return 'brine';
  if (dist > 0.13 && dist < 0.42 && angle > -0.95 && angle < -0.10) return 'silica';
  if (dist > 0.14 && dist < 0.38 && (angle > 2.25 || angle < -2.35)) return 'oasis';

  if (dist < 0.16) return 'alkali';
  if (dist > 0.40 && angle > -2.35 && angle < -0.35) return 'silica';
  if (dist > 0.32 && angle >= 0.30 && angle <= 2.25) return 'brine';
  if (dist > 0.34 && (angle <= -2.35 || angle > 2.25)) return 'oasis';
  if (n2 > 0.74 && dist > 0.24) return 'silica';
  if (n1 < 0.24 && dist > 0.26) return 'brine';
  return 'alkali';
}

export function pickResourceNodeForBiome(zoneId, rng) {
  const roll = rng();
  if (zoneId === 'alkali') {
    if (roll < 0.38) return { kind: 'salt_crust', label: 'Salt Crust', drop: 'salt', qty: 2, hp: 32, minTier: 0, radius: 24, color: '#f8fafc' };
    if (roll < 0.68) return { kind: 'driftwood', label: 'Sun-Wood', drop: 'driftwood', qty: 2, hp: 28, minTier: 0, radius: 22, color: '#c08552' };
    if (roll < 0.86) return { kind: 'cactus', label: 'Barrel Cactus', drop: 'cactus_pulp', qty: 2, hp: 24, minTier: 0, radius: 20, color: '#80ed99' };
    return { kind: 'scrap_wreck', label: 'Relic Scrap', drop: 'scrap', qty: 2, hp: 46, minTier: 1, radius: 24, color: '#94a3b8' };
  }
  if (zoneId === 'brine') {
    if (roll < 0.48) return { kind: 'brine_pool', label: 'Brine Geyser', drop: 'brine', qty: 2, hp: 26, minTier: 0, radius: 26, color: '#39c0c8' };
    if (roll < 0.80) return { kind: 'salt_crust', label: 'Salt Spire', drop: 'salt', qty: 3, hp: 34, minTier: 0, radius: 24, color: '#ffffff' };
    return { kind: 'driftwood', label: 'Sun-Wood', drop: 'driftwood', qty: 2, hp: 28, minTier: 0, radius: 22, color: '#c08552' };
  }
  if (zoneId === 'silica') {
    if (roll < 0.50) return { kind: 'silica_spire', label: 'Silica Spire', drop: 'silica', qty: 2, hp: 50, minTier: 1, radius: 26, color: '#ff9f1c' };
    if (roll < 0.78) return { kind: 'scrap_wreck', label: 'Relic Scrap', drop: 'scrap', qty: 2, hp: 46, minTier: 1, radius: 24, color: '#94a3b8' };
    if (roll < 0.91) return { kind: 'fulgurite_cluster', label: 'Storm Fulgurite', drop: 'fulgurite', qty: 1, hp: 58, minTier: 2, radius: 25, color: '#4cc9f0' };
    return { kind: 'salt_crust', label: 'Salt Crust', drop: 'salt', qty: 2, hp: 32, minTier: 0, radius: 22, color: '#f8fafc' };
  }
  if (roll < 0.44) return { kind: 'fig_tree', label: 'Oasis Fig Palm', drop: 'desert_fig', qty: 2, hp: 30, minTier: 0, radius: 26, color: '#52b788' };
  if (roll < 0.72) return { kind: 'cactus', label: 'Barrel Cactus', drop: 'cactus_pulp', qty: 2, hp: 24, minTier: 0, radius: 20, color: '#80ed99' };
  if (roll < 0.90) return { kind: 'brine_pool', label: 'Oasis Spring', drop: 'filtered_water', qty: 1, hp: 26, minTier: 0, radius: 24, color: '#72efdd' };
  return { kind: 'driftwood', label: 'Sun-Wood', drop: 'driftwood', qty: 2, hp: 28, minTier: 0, radius: 22, color: '#c08552' };
}

export function generateAlkaliWorld(seed) {
  const rng = createSeededRng(seed);
  const tiles = [];
  for (let r = 0; r < WORLD_ROWS; r++) {
    const row = [];
    for (let c = 0; c < WORLD_COLS; c++) {
      row.push(classifyBiomeTile(c, r, WORLD_COLS, WORLD_ROWS, seed));
    }
    tiles.push(row);
  }

  const nodes = [];
  const centerX = WORLD_WIDTH * 0.5;
  const centerY = WORLD_HEIGHT * 0.5;
  let nextId = 1;

  const starterNodes = [
    { kind: 'salt_crust', label: 'Salt Crust', drop: 'salt', qty: 3, hp: 30, minTier: 0, radius: 24, color: '#f8fafc', dx: -175, dy: -92 },
    { kind: 'driftwood', label: 'Sun-Wood', drop: 'driftwood', qty: 3, hp: 26, minTier: 0, radius: 22, color: '#c08552', dx: 155, dy: -115 },
    { kind: 'cactus', label: 'Barrel Cactus', drop: 'cactus_pulp', qty: 2, hp: 24, minTier: 0, radius: 20, color: '#80ed99', dx: -155, dy: 118 },
    { kind: 'silica_spire', label: 'Silica Spire', drop: 'silica', qty: 3, hp: 46, minTier: 0, radius: 26, color: '#ff9f1c', dx: 225, dy: -55 },
    { kind: 'brine_pool', label: 'Brine Geyser', drop: 'brine', qty: 2, hp: 26, minTier: 0, radius: 26, color: '#39c0c8', dx: 155, dy: 132 },
    { kind: 'scrap_wreck', label: 'Relic Scrap', drop: 'scrap', qty: 2, hp: 42, minTier: 0, radius: 24, color: '#94a3b8', dx: -235, dy: 18 },
    { kind: 'fig_tree', label: 'Oasis Fig Palm', drop: 'desert_fig', qty: 2, hp: 28, minTier: 0, radius: 26, color: '#52b788', dx: -245, dy: -65 },
  ];

  for (const s of starterNodes) {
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

  for (let i = 0; i < 210; i++) {
    const col = 2 + Math.floor(rng() * (WORLD_COLS - 4));
    const row = 2 + Math.floor(rng() * (WORLD_ROWS - 4));
    const x = (col + 0.2 + rng() * 0.6) * TILE_SIZE;
    const y = (row + 0.2 + rng() * 0.6) * TILE_SIZE;
    if (Math.hypot(x - centerX, y - centerY) < 130) continue;
    if (nodes.some((n) => Math.hypot(n.x - x, n.y - y) < 66)) continue;
    const zoneId = tiles[row][col];
    const tpl = pickResourceNodeForBiome(zoneId, rng);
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

  // Ambient ground micro-details (pebbles, salt ridges, oasis reeds, crystal splinters)
  const decals = [];
  for (let i = 0; i < 420; i++) {
    const x = 60 + rng() * (WORLD_WIDTH - 120);
    const y = 60 + rng() * (WORLD_HEIGHT - 120);
    const col = Math.floor(x / TILE_SIZE);
    const row = Math.floor(y / TILE_SIZE);
    const zoneId = tiles[row]?.[col] || 'alkali';
    decals.push({
      x,
      y,
      zoneId,
      scale: 0.65 + rng() * 0.75,
      rot: rng() * Math.PI * 2,
      variant: Math.floor(rng() * 3),
    });
  }

  return { seed, tiles, nodes, decals, nextNodeId: nextId };
}

export function spawnFulguriteNodeAtStrike(world, x, y) {
  if (world.nodes.filter((n) => n.kind === 'fulgurite_cluster' && n.hp > 0).length >= 18) return null;
  if (world.nodes.some((n) => n.hp > 0 && Math.hypot(n.x - x, n.y - y) < 52)) return null;
  const node = {
    id: world.nextNodeId++,
    kind: 'fulgurite_cluster',
    label: 'Storm Fulgurite',
    drop: 'fulgurite',
    qty: 2,
    hp: 52,
    maxHp: 52,
    minTier: 1,
    radius: 25,
    color: '#4cc9f0',
    x,
    y,
    hitFlash: 1,
    respawnAt: 0,
  };
  world.nodes.push(node);
  return node;
}

export function getBiomeAtPosition(world, x, y) {
  const col = Math.max(0, Math.min(WORLD_COLS - 1, Math.floor(x / TILE_SIZE)));
  const row = Math.max(0, Math.min(WORLD_ROWS - 1, Math.floor(y / TILE_SIZE)));
  const id = world.tiles[row][col];
  return ZONES[id] || ZONES.alkali;
}

export function updateResourceNodeRespawns(world, elapsedSec) {
  for (const node of world.nodes) {
    if (node.hitFlash > 0) node.hitFlash = Math.max(0, node.hitFlash - 0.08);
    if (node.hp <= 0 && node.respawnAt > 0 && elapsedSec >= node.respawnAt) {
      node.hp = node.maxHp;
      node.respawnAt = 0;
    }
  }
}
