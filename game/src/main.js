// Entry game loop, state machine (title, playing, paused, gameover, victory), and deterministic QA hooks.
// Satisfies bounty requirement: 60 fps loop, restart, pause, title screen, and offline entry point.

(function initSaltglassMain(global) {
  const SG = (global.SG = global.SG || {});

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const overlayEl = document.getElementById('ui-overlay');

  let state = null;
  let lastTime = 0;
  let autosaveTimer = 0;

  function createFreshState(seed) {
    const worldSeed = seed || 42026;
    const world = SG.WORLD.generateSurvivalWorld(worldSeed);
    const inventory = SG.INVENTORY.createInventory();
    SG.INVENTORY.addItemToInventory(inventory, 'bone_pick', 1);
    SG.INVENTORY.addItemToInventory(inventory, 'filtered_water', 2);
    SG.INVENTORY.addItemToInventory(inventory, 'cactus_pulp', 2);

    const player = SG.PLAYER.createPlayerState();
    return {
      screen: 'title',
      won: false,
      deathReason: '',
      nextEntityId: 1,
      world,
      cycle: SG.DAYNIGHT.createDayNightState(),
      player,
      inventory,
      build: SG.BUILDING.createBuildState(),
      input: SG.INPUT.createInputState(),
      structures: [],
      enemies: [],
      pickups: [],
      particles: [],
      floatingTexts: [],
      zaps: [],
      spawnTimer: 5,
      camera: {
        x: player.x - canvas.width * 0.5,
        y: player.y - canvas.height * 0.5,
        shake: 0,
      },
      ui: {
        modal: null,
        compactCraft: false,
      },
      stats: {
        gathered: 0,
        crafted: 0,
        built: 0,
        kills: 0,
        maxTier: 1,
      },
    };
  }

  function syncUi() {
    SG.HUD.renderDomOverlay(overlayEl, state, actions);
  }

  const actions = {
    syncUi,
    startNewGame() {
      const seedParam = Number(new URLSearchParams(global.location.search).get('seed')) || 42026;
      state = createFreshState(seedParam);
      state.screen = 'playing';
      syncUi();
    },
    continueSavedGame() {
      const saved = SG.SAVE.loadGameState();
      if (!saved) {
        actions.startNewGame();
        return;
      }
      state = createFreshState(saved.seed);
      state.player.x = saved.player.x;
      state.player.y = saved.player.y;
      state.player.hp = saved.player.hp;
      state.player.hunger = saved.player.hunger;
      state.player.hydration = saved.player.hydration;
      state.cycle.day = saved.cycle.day;
      state.cycle.timeOfDay = saved.cycle.timeOfDay;
      state.cycle.elapsedSec = saved.cycle.elapsedSec;
      SG.DAYNIGHT.syncDerivedWeather(state.cycle);
      state.inventory = saved.inventory;
      state.structures = saved.structures || [];
      state.stats = saved.stats || state.stats;
      if (Array.isArray(saved.nodesState)) {
        const map = new Map(saved.nodesState.map((n) => [n.id, n]));
        for (const node of state.world.nodes) {
          const rec = map.get(node.id);
          if (rec) {
            node.hp = rec.hp;
            node.respawnAt = rec.respawnAt;
          }
        }
      }
      state.screen = 'playing';
      syncUi();
    },
  };

  function resizeCanvas() {
    const w = Math.max(960, global.innerWidth || 1280);
    const h = Math.max(540, global.innerHeight || 720);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  function stepSimulation(dt) {
    if (state.screen !== 'playing') return;

    const move = SG.INPUT.getMovementVector(state.input);
    const aimWorldX = state.camera.x + state.input.mouseX;
    const aimWorldY = state.camera.y + state.input.mouseY;

    if (!state.ui.modal) {
      SG.PLAYER.updatePlayer(state, dt, move.x, move.y, aimWorldX, aimWorldY);
    }

    SG.DAYNIGHT.updateDayNightCycle(state.cycle, dt);
    SG.WORLD.updateResourceRespawns(state.world, state.cycle.elapsedSec);

    if (state.build.active) {
      SG.BUILDING.updateBuildGhost(state, aimWorldX, aimWorldY);
    }
    SG.BUILDING.updateStructures(state, dt);
    SG.ENEMIES.updateEnemySpawning(state, dt);
    SG.AI.updateEnemyAI(state, dt);
    SG.ENEMIES.updatePickups(state, dt);
    SG.RENDER.updateVisualEffects(state, dt);

    // Smooth camera tracking
    const targetCamX = Math.max(0, Math.min(SG.CONFIG.WORLD_WIDTH - canvas.width, state.player.x - canvas.width * 0.5));
    const targetCamY = Math.max(0, Math.min(SG.CONFIG.WORLD_HEIGHT - canvas.height, state.player.y - canvas.height * 0.5));
    state.camera.x += (targetCamX - state.camera.x) * Math.min(1, dt * 8);
    state.camera.y += (targetCamY - state.camera.y) * Math.min(1, dt * 8);

    autosaveTimer += dt;
    if (autosaveTimer >= 30) {
      autosaveTimer = 0;
      SG.SAVE.saveGameState(state);
    }

    if (state.screen !== 'playing') {
      syncUi();
    }
  }

  function startGameLoop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const dt = Math.min(0.05, Math.max(0.001, (timestamp - lastTime) / 1000));
    lastTime = timestamp;

    resizeCanvas();
    if (!state.shotFreeze) {
      stepSimulation(dt);
    }

    SG.RENDER.renderWorldFrame(ctx, state, canvas.width, canvas.height);
    if (state.screen === 'playing') {
      SG.HUD.renderHudOverlay(ctx, state, canvas.width, canvas.height);
    }

    global.requestAnimationFrame(startGameLoop);
  }

  function bootstrap() {
    resizeCanvas();
    const params = new URLSearchParams(global.location.search);
    const seed = Number(params.get('seed')) || 42026;
    const shot = params.get('shot');

    state = createFreshState(seed);
    SG.INPUT.bindInputListeners(canvas, () => state, actions);

    if (shot && SG.SHOTS.applyScreenshotPreset(state, shot)) {
      state.shotFreeze = true;
    }

    syncUi();
    global.__SALTGLASS__ = {
      getState: () => state,
      actions,
      step: (dt) => stepSimulation(dt || 0.016),
    };
    global.requestAnimationFrame(startGameLoop);
  }

  bootstrap();
})(window);
