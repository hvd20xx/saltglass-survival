// Day/night rhythm, storm forecast barometer, sun shadow sweep, and nocturnal glass-lightning strikes.
// Satisfies bounty requirement: smooth day/night cycle with sky tint, shadows, clock/day counter, and weather danger.

import { DAY_LENGTH_SEC, WORLD_WIDTH, WORLD_HEIGHT } from './config.js';
import { spawnFulguriteNodeAtStrike } from './world.js';

export function createDayNightState() {
  return {
    day: 1,
    timeOfDay: 0.34,
    elapsedSec: 0,
    phaseLabel: 'MORNING SUN',
    isNight: false,
    isHeatwave: false,
    isStorm: false,
    darknessAlpha: 0,
    shadowDx: 10,
    shadowDy: 6,
    skyTint: 'rgba(255, 240, 210, 0)',
    clockText: '08:10',
    stormCountdownSec: 66,
    barometerText: 'STORM IN 01:06',
    lightningFlash: 0,
    strikeCooldown: 4.5,
  };
}

export function formatDayClockText(timeOfDay) {
  const totalMinutes = Math.floor((((timeOfDay % 1) + 1) % 1) * 24 * 60);
  const hours = Math.floor(totalMinutes / 60) % 24;
  const mins = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function computeStormForecastBarometer(cycle) {
  const t = cycle.timeOfDay;
  const stormStart = 0.78;
  const dawnStart = 0.23;

  if (cycle.isStorm) {
    const remainingFrac = t >= stormStart ? (1 - t) + dawnStart : dawnStart - t;
    const sec = Math.max(0, Math.round(remainingFrac * DAY_LENGTH_SEC));
    cycle.stormCountdownSec = sec;
    const m = Math.floor(sec / 60);
    const s = String(sec % 60).padStart(2, '0');
    cycle.barometerText = `GLASS-STORM ACTIVE • DAWN ${m}:${s}`;
  } else {
    const untilStormFrac = stormStart - t;
    const sec = Math.max(0, Math.round(untilStormFrac * DAY_LENGTH_SEC));
    cycle.stormCountdownSec = sec;
    const m = Math.floor(sec / 60);
    const s = String(sec % 60).padStart(2, '0');
    cycle.barometerText = cycle.isHeatwave
      ? `HEATWAVE 2x THIRST • STORM ${m}:${s}`
      : `GLASS-STORM IN ${m}:${s}`;
  }
}

export function syncDerivedWeatherState(cycle) {
  const t = cycle.timeOfDay;
  cycle.clockText = formatDayClockText(t);

  const night = t >= 0.78 || t < 0.23;
  cycle.isNight = night;
  cycle.isStorm = night;
  cycle.isHeatwave = t >= 0.40 && t <= 0.68;

  let darkness = 0;
  let skyTint = 'rgba(0, 0, 0, 0)';
  let phaseLabel = 'DAYLIGHT';

  if (t >= 0.23 && t < 0.33) {
    const k = (t - 0.23) / 0.10;
    darkness = (1 - k) * 0.68;
    skyTint = `rgba(255, 162, 92, ${(0.20 * (1 - k * 0.5)).toFixed(3)})`;
    phaseLabel = 'AMBER DAWN';
  } else if (t >= 0.33 && t < 0.40) {
    darkness = 0.03;
    skyTint = 'rgba(255, 244, 214, 0.05)';
    phaseLabel = 'MORNING SUN';
  } else if (t >= 0.40 && t <= 0.68) {
    darkness = 0.01;
    skyTint = 'rgba(255, 192, 70, 0.11)';
    phaseLabel = 'SCORCHING SUN';
  } else if (t > 0.68 && t < 0.78) {
    const k = (t - 0.68) / 0.10;
    darkness = k * 0.68;
    skyTint = `rgba(224, 92, 54, ${(0.22 * Math.sin(k * Math.PI)).toFixed(3)})`;
    phaseLabel = 'DUSK GALE';
  } else {
    darkness = 0.76;
    skyTint = 'rgba(10, 20, 48, 0.24)';
    phaseLabel = 'GLASS-STORM';
  }

  cycle.darknessAlpha = darkness;
  cycle.skyTint = skyTint;
  cycle.phaseLabel = phaseLabel;

  const sunAngle = (t - 0.25) * Math.PI * 2;
  cycle.shadowDx = Math.cos(sunAngle) * 16;
  cycle.shadowDy = 6 + Math.abs(Math.sin(sunAngle)) * 8;
  computeStormForecastBarometer(cycle);
}

export function updateDayNightCycle(cycle, dt) {
  cycle.elapsedSec += dt;
  cycle.timeOfDay += dt / DAY_LENGTH_SEC;
  if (cycle.timeOfDay >= 1) {
    cycle.timeOfDay -= 1;
    cycle.day += 1;
  }
  if (cycle.lightningFlash > 0) {
    cycle.lightningFlash = Math.max(0, cycle.lightningFlash - dt * 3.2);
  }
  syncDerivedWeatherState(cycle);
}

export function updateGlassStormLightningStrikes(state, dt, callbacks) {
  const cycle = state.cycle;
  const strikes = state.stormStrikes;

  for (let i = strikes.length - 1; i >= 0; i--) {
    const st = strikes[i];
    if (!st.bolted) {
      st.telegraph -= dt;
      if (st.telegraph <= 0) {
        st.bolted = true;
        st.boltLife = 0.42;
        cycle.lightningFlash = 0.55;
        state.camera.shake = Math.max(state.camera.shake, 7);
        callbacks.onLightningBolt(st.x, st.y);
        spawnFulguriteNodeAtStrike(state.world, st.x, st.y);
      }
    } else {
      st.boltLife -= dt;
      if (st.boltLife <= 0) {
        strikes.splice(i, 1);
      }
    }
  }

  if (!cycle.isStorm && cycle.phaseLabel !== 'DUSK GALE') return;

  cycle.strikeCooldown -= dt;
  if (cycle.strikeCooldown <= 0 && strikes.length < 2) {
    cycle.strikeCooldown = 5.5 + Math.random() * 3.5;
    const angle = Math.random() * Math.PI * 2;
    const dist = 135 + Math.random() * 195;
    const tx = Math.max(96, Math.min(WORLD_WIDTH - 96, state.player.x + Math.cos(angle) * dist));
    const ty = Math.max(96, Math.min(WORLD_HEIGHT - 96, state.player.y + Math.sin(angle) * dist));
    strikes.push({
      x: tx,
      y: ty,
      radius: 46,
      telegraph: 1.35,
      maxTelegraph: 1.35,
      bolted: false,
      boltLife: 0,
      seed: Math.floor(Math.random() * 9999),
    });
  }
}
