// Procedural 2D Canvas renderer for zones, nodes, structures, enemies, particles, weather, and minimap.
// Satisfies bounty requirements: cohesive generated art, shadows, hit feedback, particles, minimap.

(function initSaltglassRender(global) {
  const SG = (global.SG = global.SG || {});

  function spawnParticles(state, x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * (speed || 90);
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 2.5 + Math.random() * 3.5,
        color,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
      });
    }
  }

  function spawnFloatingText(state, x, y, text, color) {
    state.floatingTexts.push({
      x,
      y,
      text,
      color: color || '#ffffff',
      life: 1.05,
    });
  }

  function updateVisualEffects(state, dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.y -= 28 * dt;
      ft.life -= dt;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }
    for (let i = state.zaps.length - 1; i >= 0; i--) {
      state.zaps[i].life -= dt;
      if (state.zaps[i].life <= 0) state.zaps.splice(i, 1);
    }
    if (state.camera.shake > 0) {
      state.camera.shake = Math.max(0, state.camera.shake - dt * 26);
    }
  }

  function renderTerrainTiles(ctx, state, camX, camY, viewW, viewH) {
    const tile = SG.CONFIG.TILE_SIZE;
    const startCol = Math.max(0, Math.floor(camX / tile));
    const endCol = Math.min(SG.CONFIG.WORLD_COLS - 1, Math.ceil((camX + viewW) / tile));
    const startRow = Math.max(0, Math.floor(camY / tile));
    const endRow = Math.min(SG.CONFIG.WORLD_ROWS - 1, Math.ceil((camY + viewH) / tile));
    const zones = SG.CONFIG.ZONES;

    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const zId = state.world.tiles[r][c];
        const z = zones[zId] || zones.alkali;
        const sx = c * tile - camX;
        const sy = r * tile - camY;
        const checker = ((c + r) & 1) === 0;

        ctx.fillStyle = z.ground;
        ctx.fillRect(sx, sy, tile + 1, tile + 1);

        if (checker) {
          ctx.fillStyle = zId === 'brine' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.045)';
          ctx.fillRect(sx, sy, tile, tile);
        }

        // Crisp desert crack / ripple details per zone
        if ((c * 13 + r * 7) % 5 === 0) {
          ctx.strokeStyle = z.accent;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          if (zId === 'brine') {
            ctx.moveTo(sx + 8, sy + 20);
            ctx.quadraticCurveTo(sx + 24, sy + 14, sx + 40, sy + 20);
          } else {
            ctx.moveTo(sx + 10, sy + 14);
            ctx.lineTo(sx + 22, sy + 24);
            ctx.lineTo(sx + 34, sy + 18);
          }
          ctx.stroke();
        }
      }
    }
  }

  function renderResourceNode(ctx, node, sx, sy, sdx, sdy) {
    if (node.hp <= 0) return;

    // Ground shadow
    ctx.fillStyle = 'rgba(10, 12, 22, 0.28)';
    ctx.beginPath();
    ctx.ellipse(sx + sdx * 0.55, sy + sdy * 0.55 + 8, node.radius * 0.9, node.radius * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    if (node.hitFlash > 0) {
      ctx.translate((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4);
    }

    if (node.kind === 'salt_crust') {
      ctx.fillStyle = node.hitFlash > 0 ? '#ffffff' : '#f8f9fa';
      ctx.strokeStyle = '#9aa5b4';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx - 16, sy + 10);
      ctx.lineTo(sx - 8, sy - 16);
      ctx.lineTo(sx + 4, sy - 20);
      ctx.lineTo(sx + 17, sy + 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#dbeafe';
      ctx.beginPath();
      ctx.moveTo(sx - 2, sy - 15);
      ctx.lineTo(sx + 10, sy + 4);
      ctx.lineTo(sx - 6, sy + 6);
      ctx.closePath();
      ctx.fill();
    } else if (node.kind === 'silica_spire') {
      ctx.fillStyle = node.hitFlash > 0 ? '#fff3b0' : '#ff9f1c';
      ctx.strokeStyle = '#5f2f1f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx - 15, sy + 14);
      ctx.lineTo(sx - 5, sy - 24);
      ctx.lineTo(sx + 8, sy - 18);
      ctx.lineTo(sx + 16, sy + 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(sx - 3, sy - 18);
      ctx.lineTo(sx + 5, sy - 14);
      ctx.lineTo(sx + 2, sy + 8);
      ctx.closePath();
      ctx.fill();
    } else if (node.kind === 'brine_pool') {
      ctx.fillStyle = '#1d7e91';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 2, 23, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#64dfdf';
      ctx.beginPath();
      ctx.ellipse(sx - 2, sy, 16, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (node.kind === 'driftwood') {
      ctx.strokeStyle = '#4a2e16';
      ctx.lineWidth = 2;
      ctx.fillStyle = node.hitFlash > 0 ? '#ffe8cc' : '#9c6644';
      ctx.beginPath();
      ctx.roundRect(sx - 18, sy - 7, 36, 13, 5);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sx - 6, sy - 6);
      ctx.lineTo(sx + 6, sy - 17);
      ctx.lineTo(sx + 12, sy - 12);
      ctx.lineTo(sx + 2, sy - 4);
      ctx.fill();
      ctx.stroke();
    } else if (node.kind === 'scrap_wreck') {
      ctx.fillStyle = node.hitFlash > 0 ? '#ffffff' : '#64748b';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.fillRect(sx - 15, sy - 12, 30, 22);
      ctx.strokeRect(sx - 15, sy - 12, 30, 22);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(sx - 8, sy - 4, 16, 6);
    } else if (node.kind === 'fig_tree') {
      ctx.fillStyle = '#7f4f24';
      ctx.fillRect(sx - 5, sy - 8, 10, 22);
      ctx.fillStyle = '#2d6a4f';
      ctx.beginPath();
      ctx.arc(sx, sy - 14, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e05780';
      ctx.beginPath();
      ctx.arc(sx - 7, sy - 12, 4, 0, Math.PI * 2);
      ctx.arc(sx + 8, sy - 16, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Alkali Cactus
      ctx.fillStyle = node.hitFlash > 0 ? '#d8f3dc' : '#55a630';
      ctx.strokeStyle = '#1b4332';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(sx - 7, sy - 18, 14, 30, 6);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(sx - 17, sy - 10, 10, 7, 3);
      ctx.roundRect(sx + 7, sy - 13, 10, 7, 3);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function renderStructure(ctx, s, sx, sy, elapsedSec) {
    const def = SG.CONFIG.STRUCTURES[s.type];
    if (s.type === 'brazier') {
      ctx.strokeStyle = 'rgba(255, 168, 52, 0.28)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.arc(sx, sy, def.repelRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy + 2, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const pulse = Math.sin(elapsedSec * 10 + s.id) * 3;
      ctx.fillStyle = '#ff6b00';
      ctx.beginPath();
      ctx.arc(sx, sy - 2, 12 + pulse * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(sx, sy - 4, 7 + pulse * 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (s.type === 'condenser') {
      // Cooling shade canopy ring
      ctx.fillStyle = 'rgba(46, 196, 182, 0.14)';
      ctx.strokeStyle = 'rgba(46, 196, 182, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, def.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1d3557';
      ctx.strokeStyle = '#a8dadc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx - 20, sy + 8);
      ctx.lineTo(sx, sy - 20);
      ctx.lineTo(sx + 20, sy + 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#64dfdf';
      ctx.fillRect(sx - 8, sy + 2, 16, 8);
    } else if (s.type === 'salt_wall') {
      ctx.fillStyle = s.hitFlash > 0 ? '#ffffff' : '#e2e8f0';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(sx - 21, sy - 21, 42, 42, 6);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(sx - 20, sy);
      ctx.lineTo(sx + 20, sy);
      ctx.moveTo(sx, sy - 20);
      ctx.lineTo(sx, sy);
      ctx.stroke();
    } else if (s.type === 'arc_ward') {
      ctx.strokeStyle = 'rgba(76, 201, 240, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, def.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#4cc9f0';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(sx - 12, sy - 10, 24, 24, 5);
      ctx.fill();
      ctx.stroke();

      const orbPulse = 7 + Math.sin(elapsedSec * 7) * 2;
      ctx.fillStyle = '#4cc9f0';
      ctx.beginPath();
      ctx.arc(sx, sy - 18, orbPulse, 0, Math.PI * 2);
      ctx.fill();
    } else if (s.type === 'obelisk') {
      ctx.fillStyle = '#1f2937';
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx - 18, sy + 18);
      ctx.lineTo(sx - 7, sy - 34);
      ctx.lineTo(sx, sy - 46);
      ctx.lineTo(sx + 7, sy - 34);
      ctx.lineTo(sx + 18, sy + 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(sx, sy - 22, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Clear structure label
    ctx.font = '700 12px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    const labelW = Math.max(76, ctx.measureText(def.name).width + 14);
    ctx.fillStyle = 'rgba(10,14,24,0.84)';
    ctx.fillRect(sx - labelW * 0.5, sy + 24, labelW, 18);
    ctx.fillStyle = '#f8f2e4';
    ctx.fillText(def.name, sx, sy + 37);
  }

  function renderEnemy(ctx, e, sx, sy, elapsedSec) {
    ctx.fillStyle = 'rgba(10,12,22,0.35)';
    ctx.beginPath();
    ctx.ellipse(sx + 4, sy + 13, e.radius * 0.85, e.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    if (e.type === 'stalker') {
      // Crystalline shard predator
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.color;
      ctx.strokeStyle = '#0c101b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 21);
      ctx.lineTo(sx + 16, sy + 3);
      ctx.lineTo(sx + 6, sy + 16);
      ctx.lineTo(sx - 6, sy + 16);
      ctx.lineTo(sx - 16, sy + 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = e.aiState === 'flee' ? '#ffd166' : '#ef476f';
      ctx.fillRect(sx - 6, sy - 5, 4, 4);
      ctx.fillRect(sx + 2, sy - 5, 4, 4);
    } else if (e.type === 'beetle') {
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.color;
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sx, sy, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = e.glow;
      ctx.beginPath();
      ctx.arc(sx, sy - 2, 7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const hover = Math.sin(elapsedSec * 6 + e.id) * 4;
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.color;
      ctx.beginPath();
      ctx.arc(sx, sy + hover, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = e.glow;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sx, sy + hover, 19, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // High-contrast enemy label + health bar
    const barW = 54;
    const hpRatio = Math.max(0, e.hp / e.maxHp);
    ctx.fillStyle = 'rgba(10, 14, 24, 0.85)';
    ctx.fillRect(sx - barW / 2 - 2, sy - 38, barW + 4, 22);
    ctx.fillStyle = '#334155';
    ctx.fillRect(sx - barW / 2, sy - 23, barW, 5);
    ctx.fillStyle = e.aiState === 'flee' ? '#ffd166' : '#ef476f';
    ctx.fillRect(sx - barW / 2, sy - 23, barW * hpRatio, 5);

    ctx.font = '700 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = e.aiState === 'flee' ? '#ffd166' : '#f8f2e4';
    const tag = e.aiState === 'flee' ? 'FLEE' : e.name;
    ctx.fillText(tag, sx, sy - 27);
  }

  function renderPlayer(ctx, state, sx, sy) {
    const p = state.player;
    const tool = SG.INVENTORY.getBestToolInInventory(state.inventory);

    ctx.fillStyle = 'rgba(10,12,22,0.34)';
    ctx.beginPath();
    ctx.ellipse(sx + state.cycle.shadowDx * 0.4, sy + 14, 15, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Swing arc feedback
    if (p.swingTimer > 0) {
      ctx.save();
      ctx.strokeStyle = tool.tier >= 3 ? '#4cc9f0' : '#ffd166';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(sx, sy, tool.range * 0.72, p.swingAngle - 0.8, p.swingAngle + 0.8);
      ctx.stroke();
      ctx.restore();
    }

    // Caravan coat + desert cowl
    ctx.fillStyle = p.hitFlash > 0.2 ? '#ffffff' : SG.CONFIG.PALETTE.playerCloak;
    ctx.strokeStyle = '#0c101b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(sx, sy, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Scarf pointing along aim
    ctx.fillStyle = SG.CONFIG.PALETTE.playerScarf;
    ctx.beginPath();
    ctx.arc(sx + p.facingX * 7, sy + p.facingY * 7, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Held weapon/tool line
    const wx = sx + p.facingX * 22;
    const wy = sy + p.facingY * 22;
    ctx.strokeStyle = tool.color || '#ffd166';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sx + p.facingX * 8, sy + p.facingY * 8);
    ctx.lineTo(wx, wy);
    ctx.stroke();
  }

  function renderBuildGhost(ctx, state, camX, camY) {
    if (!state.build.active) return;
    const tile = SG.CONFIG.TILE_SIZE;
    const gx = state.build.ghostX - camX;
    const gy = state.build.ghostY - camY;
    const def = SG.CONFIG.STRUCTURES[state.build.selectedType];

    ctx.save();
    ctx.fillStyle = state.build.valid ? 'rgba(82, 183, 136, 0.35)' : 'rgba(239, 71, 111, 0.35)';
    ctx.strokeStyle = state.build.valid ? '#52b788' : '#ef476f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(gx - tile / 2 + 2, gy - tile / 2 + 2, tile - 4, tile - 4, 8);
    ctx.fill();
    ctx.stroke();

    if (def && def.radius > 0) {
      ctx.strokeStyle = state.build.valid ? 'rgba(82, 183, 136, 0.55)' : 'rgba(239, 71, 111, 0.45)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(gx, gy, def.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.font = '700 13px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    const ghostText = `${def.name}: ${state.build.reason}`;
    const boxW = Math.max(150, ctx.measureText(ghostText).width + 18);
    ctx.fillStyle = 'rgba(12, 17, 29, 0.92)';
    ctx.fillRect(gx - boxW * 0.5, gy - 50, boxW, 24);
    ctx.fillStyle = state.build.valid ? '#80ed99' : '#ff758f';
    ctx.fillText(ghostText, gx, gy - 34);
    ctx.restore();
  }

  function renderWeatherOverlay(ctx, state, viewW, viewH) {
    if (state.cycle.isStorm) {
      ctx.save();
      ctx.strokeStyle = 'rgba(173, 232, 244, 0.35)';
      ctx.lineWidth = 1.6;
      const t = state.cycle.elapsedSec;
      for (let i = 0; i < 42; i++) {
        const x = ((i * 197 + t * 520) % (viewW + 120)) - 60;
        const y = ((i * 113 + t * 340) % (viewH + 120)) - 60;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 22, y + 14);
        ctx.stroke();
      }
      ctx.restore();
    } else if (state.cycle.isHeatwave) {
      const grad = ctx.createRadialGradient(viewW / 2, viewH / 2, viewH * 0.28, viewW / 2, viewH / 2, viewW * 0.65);
      grad.addColorStop(0, 'rgba(255, 220, 120, 0)');
      grad.addColorStop(1, 'rgba(255, 145, 35, 0.16)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, viewW, viewH);
    }
  }

  function renderMinimap(ctx, state, viewW) {
    const size = 128;
    const x0 = viewW - size - 18;
    const y0 = 186;
    const cfg = SG.CONFIG;

    ctx.save();
    ctx.fillStyle = 'rgba(12, 17, 29, 0.88)';
    ctx.strokeStyle = SG.CONFIG.PALETTE.hudGold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x0 - 3, y0 - 3, size + 6, size + 6, 8);
    ctx.fill();
    ctx.stroke();

    const step = 4;
    const cellW = size / (cfg.WORLD_COLS / step);
    const cellH = size / (cfg.WORLD_ROWS / step);
    for (let r = 0; r < cfg.WORLD_ROWS; r += step) {
      for (let c = 0; c < cfg.WORLD_COLS; c += step) {
        const z = cfg.ZONES[state.world.tiles[r][c]];
        ctx.fillStyle = z.ground;
        ctx.fillRect(x0 + (c / step) * cellW, y0 + (r / step) * cellH, cellW + 0.5, cellH + 0.5);
      }
    }

    for (const s of state.structures) {
      ctx.fillStyle = s.type === 'brazier' ? '#ff9f1c' : s.type === 'arc_ward' ? '#4cc9f0' : '#ffffff';
      ctx.fillRect(x0 + (s.x / cfg.WORLD_WIDTH) * size - 2, y0 + (s.y / cfg.WORLD_HEIGHT) * size - 2, 4, 4);
    }
    for (const e of state.enemies) {
      ctx.fillStyle = '#ef476f';
      ctx.fillRect(x0 + (e.x / cfg.WORLD_WIDTH) * size - 2, y0 + (e.y / cfg.WORLD_HEIGHT) * size - 2, 4, 4);
    }
    ctx.fillStyle = '#80ed99';
    ctx.beginPath();
    ctx.arc(x0 + (state.player.x / cfg.WORLD_WIDTH) * size, y0 + (state.player.y / cfg.WORLD_HEIGHT) * size, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function renderWorldFrame(ctx, state, viewW, viewH) {
    const shakeX = state.camera.shake > 0 ? (Math.random() - 0.5) * state.camera.shake : 0;
    const shakeY = state.camera.shake > 0 ? (Math.random() - 0.5) * state.camera.shake : 0;
    const camX = state.camera.x + shakeX;
    const camY = state.camera.y + shakeY;

    ctx.clearRect(0, 0, viewW, viewH);
    renderTerrainTiles(ctx, state, camX, camY, viewW, viewH);

    // Resource nodes
    for (const node of state.world.nodes) {
      const sx = node.x - camX;
      const sy = node.y - camY;
      if (sx < -60 || sy < -60 || sx > viewW + 60 || sy > viewH + 60) continue;
      renderResourceNode(ctx, node, sx, sy, state.cycle.shadowDx, state.cycle.shadowDy);
    }

    // Pickups
    for (const item of state.pickups) {
      const sx = item.x - camX;
      const sy = item.y - camY - item.z - Math.sin(item.bobPhase) * 3;
      const def = SG.CONFIG.ITEMS[item.itemId];
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(item.x - camX, item.y - camY + 5, 8, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def ? def.color : '#ffffff';
      ctx.strokeStyle = '#0c101b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Structures
    for (const s of state.structures) {
      renderStructure(ctx, s, s.x - camX, s.y - camY, state.cycle.elapsedSec);
    }

    // Build ghost preview
    renderBuildGhost(ctx, state, camX, camY);

    // Player
    renderPlayer(ctx, state, state.player.x - camX, state.player.y - camY);

    // Enemies
    for (const e of state.enemies) {
      renderEnemy(ctx, e, e.x - camX, e.y - camY, state.cycle.elapsedSec);
    }

    // Arc Ward lightning bolts
    for (const zap of state.zaps) {
      ctx.strokeStyle = '#80ffdb';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(zap.x1 - camX, zap.y1 - camY);
      const midX = (zap.x1 + zap.x2) * 0.5 + (Math.random() - 0.5) * 18 - camX;
      const midY = (zap.y1 + zap.y2) * 0.5 + (Math.random() - 0.5) * 18 - camY;
      ctx.lineTo(midX, midY);
      ctx.lineTo(zap.x2 - camX, zap.y2 - camY);
      ctx.stroke();
    }

    // Particles
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x - camX, pt.y - camY, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Night lighting + weather
    SG.LIGHTING.renderDynamicLighting(ctx, state, viewW, viewH, camX, camY);
    renderWeatherOverlay(ctx, state, viewW, viewH);

    // Floating combat/gather text above darkness mask for crystal legibility
    ctx.font = '800 15px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    for (const ft of state.floatingTexts) {
      ctx.globalAlpha = Math.min(1, ft.life * 1.3);
      ctx.fillStyle = '#0c101b';
      ctx.fillText(ft.text, ft.x - camX + 1.5, ft.y - camY + 1.5);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x - camX, ft.y - camY);
    }
    ctx.globalAlpha = 1;
  }

  SG.RENDER = {
    spawnParticles,
    spawnFloatingText,
    updateVisualEffects,
    renderWorldFrame,
    renderMinimap,
  };
})(window);
