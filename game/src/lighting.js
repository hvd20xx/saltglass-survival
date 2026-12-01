// Offscreen dynamic darkness mask and radial light cutouts for player lantern and placed structures.
// Satisfies bounty requirement: dynamic lighting at night (darkness mask + radial lights).

(function initSaltglassLighting(global) {
  const SG = (global.SG = global.SG || {});

  let maskCanvas = null;
  let maskCtx = null;

  function ensureLightMaskCanvas(width, height) {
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

  function gatherLightSources(state) {
    const lights = [
      {
        x: state.player.x,
        y: state.player.y,
        radius: state.cycle.isNight ? 185 : 130,
        glow: 'rgba(255, 214, 140, 0.22)',
      },
    ];

    for (const s of state.structures) {
      const def = SG.CONFIG.STRUCTURES[s.type];
      if (!def || !def.radius) continue;
      if (s.type === 'brazier' || s.type === 'arc_ward' || s.type === 'obelisk' || s.type === 'condenser') {
        const flicker = s.type === 'brazier' ? Math.sin(state.cycle.elapsedSec * 9 + s.id) * 6 : 0;
        lights.push({
          x: s.x,
          y: s.y,
          radius: def.radius + flicker,
          glow: def.lightColor || 'rgba(255, 180, 90, 0.24)',
        });
      }
    }
    return lights;
  }

  function computeLightMask(state, viewWidth, viewHeight, camX, camY) {
    const { maskCanvas: canvas, maskCtx: lctx } = ensureLightMaskCanvas(viewWidth, viewHeight);
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, viewWidth, viewHeight);
    lctx.fillStyle = `rgba(6, 11, 26, ${state.cycle.darknessAlpha.toFixed(3)})`;
    lctx.fillRect(0, 0, viewWidth, viewHeight);

    const lights = gatherLightSources(state);
    lctx.globalCompositeOperation = 'destination-out';
    for (const light of lights) {
      const sx = light.x - camX;
      const sy = light.y - camY;
      if (sx + light.radius < 0 || sx - light.radius > viewWidth || sy + light.radius < 0 || sy - light.radius > viewHeight) {
        continue;
      }
      const grad = lctx.createRadialGradient(sx, sy, light.radius * 0.18, sx, sy, light.radius);
      grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
      grad.addColorStop(0.65, 'rgba(0, 0, 0, 0.72)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      lctx.fillStyle = grad;
      lctx.beginPath();
      lctx.arc(sx, sy, light.radius, 0, Math.PI * 2);
      lctx.fill();
    }
    return { canvas, lights };
  }

  function renderDynamicLighting(ctx, state, viewWidth, viewHeight, camX, camY) {
    if (state.cycle.skyTint) {
      ctx.fillStyle = state.cycle.skyTint;
      ctx.fillRect(0, 0, viewWidth, viewHeight);
    }

    if (state.cycle.darknessAlpha <= 0.03) return;

    const { canvas, lights } = computeLightMask(state, viewWidth, viewHeight, camX, camY);
    ctx.drawImage(canvas, 0, 0);

    // Warm/cyan additive bloom halos around beacons and wards
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const light of lights) {
      const sx = light.x - camX;
      const sy = light.y - camY;
      const halo = ctx.createRadialGradient(sx, sy, 8, sx, sy, light.radius * 0.78);
      halo.addColorStop(0, light.glow);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(sx, sy, light.radius * 0.78, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  SG.LIGHTING = {
    computeLightMask,
    renderDynamicLighting,
  };
})(window);
