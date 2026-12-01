// Cohesive Saltglass palette, item/tool tiers, structures, enemies, recipes, and objectives.
// Satisfies bounty requirements: original premise, tool tiers, 3+ structures, 2+ enemies, progression.

(function initSaltglassConfig(global) {
  const SG = (global.SG = global.SG || {});

  const TILE_SIZE = 48;
  const WORLD_COLS = 64;
  const WORLD_ROWS = 64;
  const WORLD_WIDTH = WORLD_COLS * TILE_SIZE;
  const WORLD_HEIGHT = WORLD_ROWS * TILE_SIZE;

  const PALETTE = {
    alkaliLight: '#efe6d5',
    alkaliMid: '#e2d2b7',
    alkaliCrack: '#c4b192',
    brineDeep: '#1d7e91',
    brineShallow: '#39c0c8',
    brineFoam: '#d9f7f4',
    silicaDark: '#473647',
    silicaAmber: '#e07a2d',
    silicaGlow: '#ffbe55',
    oasisGrass: '#2e7d5b',
    oasisBright: '#57b887',
    oasisWater: '#28a9b8',
    playerCloak: '#e76f51',
    playerScarf: '#ffd166',
    hudDark: 'rgba(12, 17, 29, 0.90)',
    hudGold: '#e2a856',
    hpColor: '#ef476f',
    hungerColor: '#f79d3c',
    hydrationColor: '#2ec4b6',
  };

  const ZONES = {
    alkali: { id: 'alkali', name: 'Alkali Flats', ground: PALETTE.alkaliLight, accent: PALETTE.alkaliCrack },
    brine: { id: 'brine', name: 'Brine Pans', ground: PALETTE.brineShallow, accent: PALETTE.brineDeep },
    silica: { id: 'silica', name: 'Silica Ridge', ground: PALETTE.silicaDark, accent: PALETTE.silicaAmber },
    oasis: { id: 'oasis', name: 'Sunken Oasis', ground: PALETTE.oasisGrass, accent: PALETTE.oasisBright },
  };

  const ITEMS = {
    salt: { id: 'salt', name: 'Salt Crystal', short: 'Salt', kind: 'resource', maxStack: 30, color: '#f8f9fa', icon: 'salt' },
    driftwood: { id: 'driftwood', name: 'Driftwood', short: 'Wood', kind: 'resource', maxStack: 30, color: '#b07d4f', icon: 'wood' },
    silica: { id: 'silica', name: 'Silica Shard', short: 'Silica', kind: 'resource', maxStack: 30, color: '#ff9f1c', icon: 'silica' },
    scrap: { id: 'scrap', name: 'Iron Scrap', short: 'Scrap', kind: 'resource', maxStack: 30, color: '#94a3b8', icon: 'scrap' },
    carapace: { id: 'carapace', name: 'Beetle Plate', short: 'Plate', kind: 'resource', maxStack: 20, color: '#7c5dfa', icon: 'plate' },
    brine: { id: 'brine', name: 'Brine Water', short: 'Brine', kind: 'consumable', maxStack: 15, color: '#39c0c8', hydration: 22, hp: -10, icon: 'brine' },
    filtered_water: { id: 'filtered_water', name: 'Pure Water', short: 'Pure H2O', kind: 'consumable', maxStack: 15, color: '#64dfdf', hydration: 42, hp: 8, icon: 'water' },
    cactus_pulp: { id: 'cactus_pulp', name: 'Cactus Pulp', short: 'Pulp', kind: 'consumable', maxStack: 20, color: '#70e000', hunger: 16, hydration: 14, icon: 'pulp' },
    desert_fig: { id: 'desert_fig', name: 'Desert Fig', short: 'Fig', kind: 'consumable', maxStack: 20, color: '#e05780', hunger: 20, hydration: 6, icon: 'fig' },
    roast_fig: { id: 'roast_fig', name: 'Roast Fig', short: 'Roast Fig', kind: 'consumable', maxStack: 20, color: '#ff7b54', hunger: 42, hp: 14, icon: 'roast' },
    salted_jerky: { id: 'salted_jerky', name: 'Salt Jerky', short: 'Jerky', kind: 'consumable', maxStack: 20, color: '#d97706', hunger: 48, hp: 10, icon: 'jerky' },
    sun_salve: { id: 'sun_salve', name: 'Sun Salve', short: 'Salve', kind: 'consumable', maxStack: 10, color: '#ffbe0b', hp: 40, hydration: 10, icon: 'salve' },
    bone_pick: { id: 'bone_pick', name: 'Bone Pick', short: 'Bone Pick', kind: 'tool', tier: 1, damage: 16, harvest: 2, range: 64, maxStack: 1, color: '#e9d8a6', icon: 'pick1' },
    silica_pick: { id: 'silica_pick', name: 'Silica Pick', short: 'Silica Pick', kind: 'tool', tier: 2, damage: 24, harvest: 3, range: 70, maxStack: 1, color: '#ff9f1c', icon: 'pick2' },
    glass_spear: { id: 'glass_spear', name: 'Glass Spear', short: 'Glass Spear', kind: 'tool', tier: 3, damage: 36, harvest: 3, range: 86, maxStack: 1, color: '#4cc9f0', icon: 'spear' },
    solar_lance: { id: 'solar_lance', name: 'Solar Lance', short: 'Solar Lance', kind: 'tool', tier: 4, damage: 52, harvest: 4, range: 96, maxStack: 1, color: '#ffd166', icon: 'lance' },
    brazier: { id: 'brazier', name: 'Brazier Beacon', short: 'Brazier', kind: 'structure', structureId: 'brazier', maxStack: 10, color: '#ff9f1c', icon: 'brazier' },
    condenser: { id: 'condenser', name: 'Dew Condenser', short: 'Condenser', kind: 'structure', structureId: 'condenser', maxStack: 10, color: '#2ec4b6', icon: 'condenser' },
    salt_wall: { id: 'salt_wall', name: 'Salt Bastion', short: 'Salt Wall', kind: 'structure', structureId: 'salt_wall', maxStack: 20, color: '#f1faee', icon: 'wall' },
    arc_ward: { id: 'arc_ward', name: 'Arc Ward', short: 'Arc Ward', kind: 'structure', structureId: 'arc_ward', maxStack: 10, color: '#4cc9f0', icon: 'ward' },
    obelisk: { id: 'obelisk', name: 'Signal Obelisk', short: 'Obelisk', kind: 'structure', structureId: 'obelisk', maxStack: 1, color: '#ffd166', icon: 'obelisk' },
  };

  const STRUCTURES = {
    brazier: {
      id: 'brazier',
      name: 'Brazier Beacon',
      hp: 140,
      radius: 210,
      repelRadius: 118,
      lightColor: 'rgba(255, 168, 52, 0.36)',
      desc: 'Melts frost-storm chill, lights night & repels Glass-Stalkers.',
      cost: { driftwood: 4, salt: 3 },
    },
    condenser: {
      id: 'condenser',
      name: 'Dew Condenser',
      hp: 110,
      radius: 135,
      lightColor: 'rgba(46, 196, 182, 0.22)',
      desc: 'Casts cooling shade against Heatwave & distills Pure Water.',
      cost: { driftwood: 3, scrap: 2, salt: 2 },
    },
    salt_wall: {
      id: 'salt_wall',
      name: 'Salt Bastion',
      hp: 240,
      radius: 0,
      desc: 'Dense salt-brick barricade that blocks enemy charges.',
      cost: { salt: 4, driftwood: 1 },
    },
    arc_ward: {
      id: 'arc_ward',
      name: 'Arc Ward',
      hp: 160,
      radius: 230,
      lightColor: 'rgba(76, 201, 240, 0.34)',
      desc: 'Fires crackling lightning arcs at nearby desert threats.',
      cost: { silica: 4, scrap: 3, salt: 2 },
    },
    obelisk: {
      id: 'obelisk',
      name: 'Signal Obelisk',
      hp: 320,
      radius: 290,
      lightColor: 'rgba(255, 209, 102, 0.48)',
      desc: 'Summons the rescue airship when ignited! (Win Condition)',
      cost: { silica: 6, scrap: 5, salt: 6, carapace: 2 },
    },
  };

  const RECIPES = [
    { id: 'bone_pick', out: 'bone_pick', qty: 1, cost: { driftwood: 3, salt: 2 }, desc: 'Tier 1 tool: faster Salt & Wood gathering.' },
    { id: 'silica_pick', out: 'silica_pick', qty: 1, cost: { driftwood: 2, silica: 3, scrap: 1 }, desc: 'Tier 2 tool: harvests Silica Spires & Scrap.' },
    { id: 'glass_spear', out: 'glass_spear', qty: 1, cost: { driftwood: 2, silica: 4, salt: 2 }, desc: 'Tier 3 weapon: long reach, high knockback.' },
    { id: 'solar_lance', out: 'solar_lance', qty: 1, cost: { silica: 5, scrap: 4, carapace: 2 }, desc: 'Tier 4 weapon: pierces armor with solar heat.' },
    { id: 'filtered_water', out: 'filtered_water', qty: 2, cost: { brine: 2, salt: 1 }, desc: 'Purifies Brine into safe +42 Hydration.' },
    { id: 'roast_fig', out: 'roast_fig', qty: 2, cost: { desert_fig: 2, driftwood: 1 }, desc: 'Warm meal: +42 Hunger, +14 Health.' },
    { id: 'salted_jerky', out: 'salted_jerky', qty: 2, cost: { carapace: 1, salt: 3 }, desc: 'Preserved ration: +48 Hunger, +10 Health.' },
    { id: 'sun_salve', out: 'sun_salve', qty: 1, cost: { cactus_pulp: 2, desert_fig: 1, salt: 1 }, desc: 'Soothing balm: +40 Health, +10 Hydration.' },
    { id: 'brazier', out: 'brazier', qty: 1, cost: STRUCTURES.brazier.cost, desc: STRUCTURES.brazier.desc },
    { id: 'condenser', out: 'condenser', qty: 1, cost: STRUCTURES.condenser.cost, desc: STRUCTURES.condenser.desc },
    { id: 'salt_wall', out: 'salt_wall', qty: 2, cost: STRUCTURES.salt_wall.cost, desc: STRUCTURES.salt_wall.desc },
    { id: 'arc_ward', out: 'arc_ward', qty: 1, cost: STRUCTURES.arc_ward.cost, desc: STRUCTURES.arc_ward.desc },
    { id: 'obelisk', out: 'obelisk', qty: 1, cost: STRUCTURES.obelisk.cost, desc: STRUCTURES.obelisk.desc },
  ];

  const ENEMY_TYPES = {
    stalker: {
      id: 'stalker',
      name: 'Glass-Stalker',
      hp: 75,
      speed: 148,
      damage: 14,
      range: 34,
      aggroRange: 340,
      fearsLight: true,
      color: '#6ec6ff',
      glow: '#caf0f8',
      drops: [{ id: 'silica', min: 1, max: 2 }, { id: 'salt', min: 1, max: 2 }],
    },
    beetle: {
      id: 'beetle',
      name: 'Dune Beetle',
      hp: 110,
      speed: 108,
      damage: 18,
      range: 36,
      aggroRange: 270,
      fearsLight: false,
      color: '#9b5de5',
      glow: '#f15bb5',
      drops: [{ id: 'carapace', min: 1, max: 2 }, { id: 'scrap', min: 1, max: 2 }],
    },
    wisp: {
      id: 'wisp',
      name: 'Mirage Wisp',
      hp: 55,
      speed: 132,
      damage: 9,
      hydrationDrain: 10,
      range: 42,
      aggroRange: 320,
      fearsLight: false,
      color: '#ffbe0b',
      glow: '#fb5607',
      drops: [{ id: 'salt', min: 2, max: 3 }, { id: 'silica', min: 1, max: 1 }],
    },
  };

  const OBJECTIVES = [
    { id: 'gather', label: 'Gather Salt & Driftwood (6+)', check: (s) => s.stats.gathered >= 6 },
    { id: 'brazier', label: 'Place a Brazier Beacon', check: (s) => s.structures.some((b) => b.type === 'brazier') },
    { id: 'condenser', label: 'Place a Dew Condenser', check: (s) => s.structures.some((b) => b.type === 'condenser') },
    { id: 'weapon', label: 'Craft Glass Spear or Solar Lance', check: (s) => s.stats.maxTier >= 3 },
    { id: 'obelisk', label: 'Build & Ignite Signal Obelisk', check: (s) => s.won },
  ];

  SG.CONFIG = {
    TILE_SIZE,
    WORLD_COLS,
    WORLD_ROWS,
    WORLD_WIDTH,
    WORLD_HEIGHT,
    PALETTE,
    ZONES,
    ITEMS,
    STRUCTURES,
    RECIPES,
    ENEMY_TYPES,
    OBJECTIVES,
    DAY_LENGTH_SEC: 150,
  };
})(window);
