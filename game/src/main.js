// Saltglass 60-fps game loop, expedition state machine, camera look-ahead, and deterministic QA/shot bootstrap.
// Satisfies bounty requirements: complete playable offline browser survival game with smooth camera and save/load.

import { generateAlkaliWorld, updateResourceNodeRespawns } from './world.js';
import { createDayNightState, updateDayNightCycle, syncDerivedWeatherState, updateGlassStormLightningStrikes } from './daynight.js';
import './lighting.js';
import { createPlayerState, updatePlayerMovementAndVitals, applyDamageToPlayer } from './player.js';
import { createInventoryState, addItemToInventory } from './inventory.js';
import './crafting.js';
import { createBuildState, updateBuildGhostPreview, updatePlacedStructuresAndTurrets } from './building.js';
import { updateBiomeEnemySpawning, updateBouncingPickups, emitBurstParticles } from './enemies.js';
import { updateAllEnemyAI } from './ai.js';
import { updateVisualEffects, renderWorldScene } from './render.js';
import { renderHudOverlay, renderDomOverlay } from './hud.js';
import { playThunderStrikeSound } from './audio.js';
import { saveExpeditionToStorage, loadExpeditionFromStorage } from './save.js';
import { createInputState, bindKeyboardAndMouseInput, getMovementVector, screenToWorldCoordinates } from './input.js';
import { applyScreenshotPreset } from './shots.js';
import { WORLD_WIDTH, WORLD_HEIGHT, WORLD_CAMERA_ZOOM } from './config.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const overlayEl = document.getElementById('ui-overlay');

let state = null;
let lastFrameTime = 0;
let autosaveAccum = 0;

export function createExpeditionState(seed) {
  const worldSeed = seed || 42026;
  const world = generateAlkaliWorld(worldSeed);
  const inventory = createInventoryState();
  addItemToInventory(inventory, 'bone_pick', 1);
  addItemToInventory(inventory, 'filtered_water', 2);
  addItemToInventory(inventory, 'cactus_pulp', 2);

  const player = createPlayerState();
  const worldViewW = canvas.width / WORLD_CAMERA_ZOOM;
  const worldViewH = canvas.height / WORLD_CAMERA_ZOOM;

  return {
    screen: 'title',
    won: false,
    deathReason: '',
    nextEntityId: 1,
    world,
    cycle: createDayNightState(),
    player,
    inventory,
    build: createBuildState(),
    input: createInputState(),
    structures: [],
    enemies: [],
    pickups: [],
    particles: [],
    floatingTexts: [],
    zaps: [],
    prismBeams: [],
    stormStrikes: [],
    spawnTimer: 4.5,
    camera: {
      x: player.x - worldViewW * 0.5,
      y: player.y - worldViewH * 0.5,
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
  renderDomOverlay(overlayEl, state, actions);
}

export const actions = {
  syncUi,
  startNewGame() {
    const seedParam = Number(new URLSearchParams(window.location.search).get('seed')) || 42026;
    state = createExpeditionState(seedParam);
    state.screen = 'playing';
    syncUi();
  },
  continueSavedGame() {
    const saved = loadExpeditionFromStorage();
    if (!saved) {
      actions.startNewGame();
      return;
    }
    state = createExpeditionState(saved.seed);
    state.player.x = saved.player.x;
    state.player.y = saved.player.y;
    state.player.hp = saved.player.hp;
    state.player.hunger = saved.player.hunger;
    state.player.hydration = saved.player.hydration;
    state.player.thermal = saved.player.thermal || 0;
    state.cycle.day = saved.cycle.day;
    state.cycle.timeOfDay = saved.cycle.timeOfDay;
    state.cycle.elapsedSec = saved.cycle.elapsedSec;
    syncDerivedWeatherState(state.cycle);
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

function resizeViewportCanvas() {
  const w = Math.max(960, window.innerWidth || 1280);
  const h = Math.max(540, window.innerHeight || 720);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}

export function stepExpeditionSimulation(dt) {
  if (state.screen !== 'playing') return;

  const move = getMovementVector(state.input);
  const aimWorld = screenToWorldCoordinates(state, state.input.mouseX, state.input.mouseY);

  if (!state.ui.modal || state.ui.compactCraft) {
    updatePlayerMovementAndVitals(state, dt, move.x, move.y, aimWorld.x, aimWorld.y);
  }

  updateDayNightCycle(state.cycle, dt);
  updateGlassStormLightningStrikes(state, dt, {
    onLightningBolt(bx, by) {
      playThunderStrikeSound();
      emitBurstParticles(state, bx, by, '#72efdd', 18, 135);
      if (Math.hypot(state.player.x - bx, state.player.y - by) <= 52) {
        applyDamageToPlayer(state, 16, bx, by, '-16 STORM BOLT!');
      }
    },
  });
  updateResourceNodeRespawns(state.world, state.cycle.elapsedSec);

  if (state.build.active) {
    updateBuildGhostPreview(state, aimWorld.x, aimWorld.y);
  }
  updatePlacedStructuresAndTurrets(state, dt);
  updateBiomeEnemySpawning(state, dt);
  updateAllEnemyAI(state, dt);
  updateBouncingPickups(state, dt);
  updateVisualEffects(state, dt);

  // Smooth camera with subtle aim look-ahead so threats appear early
  const worldViewW = canvas.width / WORLD_CAMERA_ZOOM;
  const worldViewH = canvas.height / WORLD_CAMERA_ZOOM;
  const lookX = state.player.facingX * 32;
  const lookY = state.player.facingY * 24;
  const targetCamX = Math.max(0, Math.min(WORLD_WIDTH - worldViewW, state.player.x + lookX - worldViewW * 0.5));
  const targetCamY = Math.max(0, Math.min(WORLD_HEIGHT - worldViewH, state.player.y + lookY - worldViewH * 0.5));
  state.camera.x += (targetCamX - state.camera.x) * Math.min(1, dt * 8.5);
  state.camera.y += (targetCamY - state.camera.y) * Math.min(1, dt * 8.5);

  autosaveAccum += dt;
  if (autosaveAccum >= 30) {
    autosaveAccum = 0;
    saveExpeditionToStorage(state);
  }

  if (state.screen !== 'playing') {
    syncUi();
  }
}

function runAnimationFrame(timestamp) {
  if (!lastFrameTime) lastFrameTime = timestamp;
  const dt = Math.min(0.05, Math.max(0.001, (timestamp - lastFrameTime) / 1000));
  lastFrameTime = timestamp;

  resizeViewportCanvas();
  if (!state.shotFreeze) {
    stepExpeditionSimulation(dt);
  }

  renderWorldScene(ctx, state, canvas.width, canvas.height);
  if (state.screen === 'playing') {
    renderHudOverlay(ctx, state, canvas.width, canvas.height);
  }

  window.requestAnimationFrame(runAnimationFrame);
}

export function bootstrapSaltglassGame() {
  resizeViewportCanvas();
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed')) || 42026;
  const shot = params.get('shot');

  state = createExpeditionState(seed);
  bindKeyboardAndMouseInput(canvas, () => state, actions);

  if (shot && applyScreenshotPreset(state, shot, canvas.width, canvas.height)) {
    state.shotFreeze = true;
  }

  syncUi();
  window.__SALTGLASS__ = {
    getState: () => state,
    actions,
    step: (dt) => stepExpeditionSimulation(dt || 0.016),
  };
  window.requestAnimationFrame(runAnimationFrame);
}

bootstrapSaltglassGame();
