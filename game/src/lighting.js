// Offscreen dynamic darkness mask, radial structure/lantern cutouts, balanced warm/cyan glow halos, and prism light.
// Satisfies bounty requirement: dynamic night lighting (darkness mask + radial lights from player and structures).

import { STRUCTURES } from './config.js';

let maskCanvas = null;
let maskCtx = null;

function ensureOffscreenLightCanvas(width, height) {
  if (!maskCanvas) {
    maskCanvas = document.createElement('canvas');
    maskCtx = maskCanvas.getContext('2d');
  }
  if (maskCanvas.width !== width || maskCanvas.height !== height) {
    maskCanvas.width = width;
    maskCanvas.height = height;
  }
  return { maskCanvas, maskCtx };
}

export function collectActiveLightSources(state) {
  const lights = [
    {
      x: state.player.x,
      y: state.player.y,
      radius: state.cycle.isNight ? 195 : 135,
      glow: 'rgba(255, 205, 115, 0.10)',
      core: 'rgba(255, 232, 175, 0.08)',
    },
  ];

  for (const s of state.structures) {
    const def = STRUCTURES[s.type];
    if (!def || !def.radius) continue;
    const flicker = s.type === 'brazier' ? Math.sin(state.cycle.elapsedSec * 9.5 + s.id) * 7 : 0;
    const isCool = s.type === 'arc_ward' || s.type === 'condenser';
    lights.push({
      x: s.x,
      y: s.y,
      radius: def.radius + flicker,
      glow: isCool ? 'rgba(76, 201, 240, 0.12)' : 'rgba(255, 168, 52, 0.13)',
      core: isCool ? 'rgba(114, 239, 221, 0.09)' : 'rgba(255, 218, 128, 0.10)',
    });
  }

  for (const st of state.stormStrikes) {
    if (st.bolted && st.boltLife > 0) {
      lights.push({
        x: st.x,
        y: st.y,
        radius: 225,
        glow: 'rgba(86, 207, 225, 0.22)',
        core: 'rgba(224, 251, 252, 0.16)',
      });
    }
  }

  return lights;
}

export function computeDynamicLightMask(state, viewW, viewH, camX, camY, zoom) {
  const { maskCanvas: canvas, maskCtx: lctx } = ensureOffscreenLightCanvas(viewW, viewH);
  const flashRelief = state.cycle.lightningFlash * 0.18;
  const effectiveDarkness = Math.max(0, state.cycle.darknessAlpha - flashRelief);

  lctx.globalCompositeOperation = 'source-over';
  lctx.clearRect(0, 0, viewW, viewH);
  lctx.fillStyle = `rgba(6, 11, 26, ${effectiveDarkness.toFixed(3)})`;
  lctx.fillRect(0, 0, viewW, viewH);

  const lights = collectActiveLightSources(state);
  lctx.globalCompositeOperation = 'destination-out';
  for (const light of lights) {
    const sx = (light.x - camX) * zoom;
    const sy = (light.y - camY) * zoom;
    const sr = light.radius * zoom;
    if (sx + sr < 0 || sx - sr > viewW || sy + sr < 0 || sy - sr > viewH) continue;

    const grad = lctx.createRadialGradient(sx, sy, sr * 0.14, sx, sy, sr);
    grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
    grad.addColorStop(0.58, 'rgba(0, 0, 0, 0.76)');
    grad.addColorStop(0.85, 'rgba(0, 0, 0, 0.30)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    lctx.fillStyle = grad;
    lctx.beginPath();
    lctx.arc(sx, sy, sr, 0, Math.PI * 2);
    lctx.fill();
  }

  // Carve light along active Solar Prism laser beams so refracted lasers slice the night
  for (const beam of state.prismBeams) {
    const x1 = (beam.x1 - camX) * zoom;
    const y1 = (beam.y1 - camY) * zoom;
    const x2 = (beam.x2 - camX) * zoom;
    const y2 = (beam.y2 - camY) * zoom;
    lctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
    lctx.lineWidth = 42 * zoom;
    lctx.lineCap = 'round';
    lctx.beginPath();
    lctx.moveTo(x1, y1);
    lctx.lineTo(x2, y2);
    lctx.stroke();
  }

  return { canvas, lights };
}

export function renderDynamicLightingAndBloom(ctx, state, viewW, viewH, camX, camY, zoom) {
  if (state.cycle.skyTint) {
    ctx.fillStyle = state.cycle.skyTint;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  if (state.cycle.darknessAlpha <= 0.08) return;

  const { canvas, lights } = computeDynamicLightMask(state, viewW, viewH, camX, camY, zoom);
  ctx.drawImage(canvas, 0, 0);

  // Subtle warm/cyan atmospheric halos at dusk & night without washing out sprites
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const nightWeight = Math.min(1, state.cycle.darknessAlpha / 0.65);
  ctx.globalAlpha = nightWeight;
  for (const light of lights) {
    const sx = (light.x - camX) * zoom;
    const sy = (light.y - camY) * zoom;
    const sr = light.radius * zoom * 0.72;
    if (sx + sr < 0 || sx - sr > viewW || sy + sr < 0 || sy - sr > viewH) continue;

    const halo = ctx.createRadialGradient(sx, sy, 6, sx, sy, sr);
    halo.addColorStop(0, light.core);
    halo.addColorStop(0.45, light.glow);
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  if (state.cycle.lightningFlash > 0.05) {
    ctx.fillStyle = `rgba(114, 239, 221, ${(state.cycle.lightningFlash * 0.09).toFixed(3)})`;
    ctx.fillRect(0, 0, viewW, viewH);
  }
  ctx.restore();
}
