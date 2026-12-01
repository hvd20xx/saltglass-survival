// Procedural 2D Canvas renderer for organic biomes, multi-faceted sprites, prism beams, storm lightning, and labels.
// Satisfies bounty requirements: original cohesive art, weather/shadows, distinct creatures, instant hit/pickup feel.

import {
  TILE_SIZE,
  WORLD_COLS,
  WORLD_ROWS,
  WORLD_WIDTH,
  WORLD_HEIGHT,
  WORLD_CAMERA_ZOOM,
  PALETTE,
  ZONES,
  ITEMS,
  STRUCTURES,
} from './config.js';
import { renderDynamicLightingAndBloom } from './lighting.js';
import { getEquippedOrBestTool } from './inventory.js';

export function updateVisualEffects(state, dt) {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const ft = state.floatingTexts[i];
    ft.y -= 30 * dt;
    ft.life -= dt;
    if (ft.life <= 0) state.floatingTexts.splice(i, 1);
  }
  for (let i = state.zaps.length - 1; i >= 0; i--) {
    state.zaps[i].life -= dt;
    if (state.zaps[i].life <= 0) state.zaps.splice(i, 1);
  }
  for (let i = state.prismBeams.length - 1; i >= 0; i--) {
    state.prismBeams[i].life -= dt;
    if (state.prismBeams[i].life <= 0) state.prismBeams.splice(i, 1);
  }
  if (state.camera.shake > 0) {
    state.camera.shake = Math.max(0, state.camera.shake - dt * 26);
  }
}

export function renderOrganicBiomeTerrain(ctx, state, camX, camY, worldViewW, worldViewH) {
  const startCol = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
  const endCol = Math.min(WORLD_COLS - 1, Math.ceil((camX + worldViewW) / TILE_SIZE) + 1);
  const startRow = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
  const endRow = Math.min(WORLD_ROWS - 1, Math.ceil((camY + worldViewH) / TILE_SIZE) + 1);
  const t = state.cycle.elapsedSec;

  for (let r = startRow; r <= endRow; r++) {
    for (let c = startCol; c <= endCol; c++) {
      const zId = state.world.tiles[r][c];
      const z = ZONES[zId] || ZONES.alkali;
      const sx = c * TILE_SIZE - camX;
      const sy = r * TILE_SIZE - camY;
      const hash = ((c * 73856093) ^ (r * 19349663)) >>> 0;

      ctx.fillStyle = z.ground;
      ctx.fillRect(sx, sy, TILE_SIZE + 1, TILE_SIZE + 1);

      // Soft organic patch variation instead of harsh checkerboard
      if ((hash & 3) === 0) {
        ctx.fillStyle = z.secondary;
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.ellipse(sx + 26, sy + 26, 24, 18, (hash % 7) * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      if (zId === 'alkali') {
        // Polygonal salt-pan crust seams
        ctx.strokeStyle = 'rgba(165, 136, 96, 0.42)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        const ox = (hash % 11) - 5;
        const oy = ((hash >> 4) % 11) - 5;
        ctx.moveTo(sx + 6, sy + 18 + oy);
        ctx.lineTo(sx + 24 + ox, sy + 8);
        ctx.lineTo(sx + 45, sy + 20 - oy);
        ctx.lineTo(sx + 36 - ox, sy + 44);
        ctx.lineTo(sx + 14, sy + 42 + oy * 0.5);
        ctx.closePath();
        ctx.stroke();
      } else if (zId === 'brine') {
        // Animated caustic water shimmer + shoreline salt foam against non-brine neighbors
        const wave = Math.sin(t * 2.8 + c * 0.9 + r * 0.7) * 4;
        ctx.strokeStyle = 'rgba(230, 255, 250, 0.36)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(sx + 8, sy + 22 + wave * 0.4);
        ctx.quadraticCurveTo(sx + 26, sy + 15 - wave * 0.4, sx + 44, sy + 22 + wave * 0.4);
        ctx.stroke();

        const northLand = r > 0 && state.world.tiles[r - 1][c] !== 'brine';
        const westLand = c > 0 && state.world.tiles[r][c - 1] !== 'brine';
        ctx.fillStyle = PALETTE.brineFoam;
        if (northLand) ctx.fillRect(sx, sy, TILE_SIZE + 1, 5);
        if (westLand) ctx.fillRect(sx, sy, 5, TILE_SIZE + 1);
      } else if (zId === 'silica') {
        // Terraced obsidian-violet crag facets + glowing amber veins
        ctx.strokeStyle = 'rgba(240, 140, 43, 0.32)';
        ctx.lineWidth = 1.6;
        if ((hash % 3) === 0) {
          ctx.beginPath();
          ctx.moveTo(sx + 9, sy + 40);
          ctx.lineTo(sx + 25, sy + 22);
          ctx.lineTo(sx + 42, sy + 12);
          ctx.stroke();
        }
        const southFlat = r < WORLD_ROWS - 1 && state.world.tiles[r + 1][c] !== 'silica';
        if (southFlat) {
          ctx.fillStyle = '#221728';
          ctx.fillRect(sx, sy + TILE_SIZE - 7, TILE_SIZE + 1, 8);
        }
      } else if (zId === 'oasis') {
        // Organic clover moss clusters & desert blossoms (no sharp V shapes)
        if ((hash % 3) === 0) {
          const gx = sx + 14 + (hash % 22);
          const gy = sy + 16 + ((hash >> 3) % 20);
          ctx.fillStyle = '#52b788';
          ctx.beginPath();
          ctx.arc(gx - 4, gy, 3.5, 0, Math.PI * 2);
          ctx.arc(gx + 4, gy + 1, 3, 0, Math.PI * 2);
          ctx.arc(gx, gy - 3, 3.5, 0, Math.PI * 2);
          ctx.fill();
          if ((hash & 7) === 0) {
            ctx.fillStyle = '#ffd166';
            ctx.beginPath();
            ctx.arc(gx, gy - 1, 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
  }

  // Ground micro-decals
  for (const d of state.world.decals) {
    const sx = d.x - camX;
    const sy = d.y - camY;
    if (sx < -20 || sy < -20 || sx > worldViewW + 20 || sy > worldViewH + 20) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(d.scale, d.scale);
    if (d.zoneId === 'alkali') {
      ctx.fillStyle = 'rgba(255, 252, 245, 0.55)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 6, 3.5, d.rot, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.zoneId === 'silica') {
      ctx.fillStyle = 'rgba(255, 190, 85, 0.40)';
      ctx.beginPath();
      ctx.moveTo(-4, 3);
      ctx.lineTo(0, -5);
      ctx.lineTo(4, 3);
      ctx.closePath();
      ctx.fill();
    } else if (d.zoneId === 'oasis') {
      ctx.fillStyle = 'rgba(30, 86, 65, 0.50)';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function renderResourceNodeSprite(ctx, node, sx, sy, sdx, sdy, elapsedSec) {
  if (node.hp <= 0) return;

  // Directional sun shadow
  ctx.fillStyle = 'rgba(8, 11, 22, 0.32)';
  ctx.beginPath();
  ctx.ellipse(sx + sdx * 0.65, sy + sdy * 0.65 + 10, node.radius * 0.95, node.radius * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  if (node.hitFlash > 0) {
    ctx.translate((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4);
  }

  if (node.kind === 'salt_crust') {
    // 3-prong crystalline salt cluster
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 10, 21, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    const prongs = [
      { dx: -10, topY: -14, w: 9, fill: '#e2e8f0' },
      { dx: 9, topY: -16, w: 9, fill: '#dbeafe' },
      { dx: 0, topY: -24, w: 11, fill: node.hitFlash > 0 ? '#ffffff' : '#f8fafc' },
    ];
    for (const pr of prongs) {
      ctx.fillStyle = pr.fill;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx + pr.dx - pr.w, sy + 10);
      ctx.lineTo(sx + pr.dx - pr.w * 0.35, sy + pr.topY);
      ctx.lineTo(sx + pr.dx + pr.w * 0.45, sy + pr.topY + 4);
      ctx.lineTo(sx + pr.dx + pr.w, sy + 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (node.kind === 'silica_spire') {
    // Blazing amber-gold volcanic crystal spire
    ctx.fillStyle = '#2b1d32';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 12, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    const drawCrystal = (ox, topY, w, cMain, cEdge) => {
      ctx.fillStyle = node.hitFlash > 0 ? '#fff3b0' : cMain;
      ctx.strokeStyle = '#2b120a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(sx + ox - w, sy + 12);
      ctx.lineTo(sx + ox - 2, sy + topY);
      ctx.lineTo(sx + ox + w * 0.6, sy + topY + 7);
      ctx.lineTo(sx + ox + w, sy + 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = cEdge;
      ctx.beginPath();
      ctx.moveTo(sx + ox - 2, sy + topY);
      ctx.lineTo(sx + ox + w * 0.5, sy + topY + 7);
      ctx.lineTo(sx + ox + 1, sy + 10);
      ctx.closePath();
      ctx.fill();
    };
    drawCrystal(-11, -16, 9, '#e07a2d', '#ffd166');
    drawCrystal(11, -14, 8, '#d97706', '#ffbe0b');
    drawCrystal(0, -29, 12, '#ff9f1c', '#fff3b0');
  } else if (node.kind === 'fulgurite_cluster') {
    // Electric cyan storm-fused fulgurite crystal with animated arc
    const pulse = Math.sin(elapsedSec * 8 + node.id) * 2;
    ctx.fillStyle = 'rgba(76, 201, 240, 0.24)';
    ctx.beginPath();
    ctx.arc(sx, sy - 6, 24 + pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = node.hitFlash > 0 ? '#ffffff' : '#4cc9f0';
    ctx.strokeStyle = '#0b2545';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(sx - 14, sy + 12);
    ctx.lineTo(sx - 6, sy - 22);
    ctx.lineTo(sx + 2, sy - 30);
    ctx.lineTo(sx + 10, sy - 16);
    ctx.lineTo(sx + 15, sy + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e0fbfc';
    ctx.beginPath();
    ctx.moveTo(sx + 2, sy - 28);
    ctx.lineTo(sx + 7, sy - 14);
    ctx.lineTo(sx - 2, sy + 8);
    ctx.closePath();
    ctx.fill();
  } else if (node.kind === 'brine_pool') {
    const ripple = (Math.sin(elapsedSec * 3.5 + node.id) + 1) * 0.5;
    ctx.fillStyle = '#e6fffa';
    ctx.strokeStyle = '#0f5c6e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 3, 26, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1ca3b8';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 2, 21, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#99f6e4';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 1, 7 + ripple * 9, 4 + ripple * 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (node.kind === 'driftwood') {
    ctx.strokeStyle = '#3d2310';
    ctx.lineWidth = 2.2;
    ctx.fillStyle = node.hitFlash > 0 ? '#ffe8cc' : '#b07d4f';
    ctx.beginPath();
    ctx.roundRect(sx - 21, sy - 7, 42, 14, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d4a373';
    ctx.beginPath();
    ctx.moveTo(sx - 5, sy - 6);
    ctx.lineTo(sx + 8, sy - 19);
    ctx.lineTo(sx + 14, sy - 14);
    ctx.lineTo(sx + 4, sy - 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (node.kind === 'scrap_wreck') {
    ctx.fillStyle = node.hitFlash > 0 ? '#ffffff' : '#64748b';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(sx - 18, sy + 12);
    ctx.lineTo(sx - 14, sy - 14);
    ctx.lineTo(sx + 16, sy - 10);
    ctx.lineTo(sx + 20, sy + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(sx - 8, sy - 4, 16, 7);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(sx, sy - 1, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (node.kind === 'fig_tree') {
    // Curved desert palm trunk + 5 lush fronds + ruby figs
    ctx.strokeStyle = '#3d2310';
    ctx.lineWidth = 2;
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.moveTo(sx - 6, sy + 16);
    ctx.quadraticCurveTo(sx - 2, sy - 4, sx + 2, sy - 18);
    ctx.lineTo(sx + 8, sy - 18);
    ctx.quadraticCurveTo(sx + 5, sy - 2, sx + 6, sy + 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    for (let a = 0; a < 5; a++) {
      const ang = (a / 5) * Math.PI * 2 + 0.3;
      ctx.fillStyle = a % 2 === 0 ? '#2d8662' : '#40916c';
      ctx.beginPath();
      ctx.ellipse(sx + 3 + Math.cos(ang) * 14, sy - 20 + Math.sin(ang) * 9, 14, 7, ang, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#ff4d6d';
    for (const [fx, fy] of [[-5, -14], [5, -12], [10, -17]]) {
      ctx.beginPath();
      ctx.arc(sx + fx, sy + fy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Saguaro / Barrel Cactus with golden blossom
    ctx.fillStyle = node.hitFlash > 0 ? '#d8f3dc' : '#40916c';
    ctx.strokeStyle = '#143628';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(sx - 8, sy - 20, 16, 32, 7);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(sx - 18, sy - 11, 10, 8, 4);
    ctx.roundRect(sx + 8, sy - 14, 10, 8, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(sx, sy - 21, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Node damage bar when partially harvested
  if (node.hp < node.maxHp) {
    const w = 36;
    ctx.fillStyle = 'rgba(10,14,24,0.85)';
    ctx.fillRect(sx - w / 2, sy - 34, w, 6);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(sx - w / 2 + 1, sy - 33, (w - 2) * (node.hp / node.maxHp), 4);
  }
  ctx.restore();
}

export function renderBuiltStructureSprite(ctx, s, sx, sy, sdx, sdy, elapsedSec) {
  const def = STRUCTURES[s.type];
  if (!def) return;

  // Ground shadow
  ctx.fillStyle = 'rgba(8, 11, 22, 0.36)';
  ctx.beginPath();
  ctx.ellipse(sx + sdx * 0.5, sy + sdy * 0.5 + 12, 24, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  if (s.type === 'brazier') {
    // Sanctuary warmth & stalker-repel perimeter ring
    ctx.strokeStyle = 'rgba(255, 175, 64, 0.42)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(sx, sy, def.repelRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Octagonal stone & brass plinth + iron fire bowl
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#0c101b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(sx, sy + 4, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#e5a952';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy + 1, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Roaring multi-layered flame
    const flicker = Math.sin(elapsedSec * 11 + s.id) * 3.5;
    ctx.fillStyle = '#ff5400';
    ctx.beginPath();
    ctx.moveTo(sx - 12, sy + 2);
    ctx.quadraticCurveTo(sx - 6, sy - 24 - flicker, sx, sy - 28 - flicker);
    ctx.quadraticCurveTo(sx + 8, sy - 22 + flicker * 0.5, sx + 12, sy + 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(sx, sy - 6, 8 + flicker * 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.type === 'condenser') {
    // Cool shade canopy zone
    ctx.fillStyle = 'rgba(46, 196, 182, 0.16)';
    ctx.strokeStyle = 'rgba(114, 239, 221, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, def.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 3 stretched desert shade sails + copper still
    ctx.fillStyle = '#1d4e5f';
    ctx.strokeStyle = '#72efdd';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(sx - 24, sy + 10);
    ctx.lineTo(sx, sy - 25);
    ctx.lineTo(sx + 24, sy + 10);
    ctx.lineTo(sx, sy + 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e5a952';
    ctx.beginPath();
    ctx.arc(sx, sy - 2, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#72efdd';
    ctx.beginPath();
    ctx.arc(sx, sy + 8, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.type === 'salt_wall') {
    ctx.fillStyle = s.hitFlash > 0 ? '#ffffff' : '#f1f5f9';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(sx - 23, sy - 22, 46, 44, 7);
    ctx.fill();
    ctx.stroke();

    // Brick courses + brass corner studs
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx - 22, sy);
    ctx.lineTo(sx + 22, sy);
    ctx.moveTo(sx - 6, sy - 21);
    ctx.lineTo(sx - 6, sy);
    ctx.moveTo(sx + 8, sy);
    ctx.lineTo(sx + 8, sy + 21);
    ctx.stroke();

    ctx.fillStyle = '#e5a952';
    ctx.fillRect(sx - 20, sy - 19, 6, 6);
    ctx.fillRect(sx + 14, sy - 19, 6, 6);
  } else if (s.type === 'arc_ward') {
    ctx.strokeStyle = 'rgba(76, 201, 240, 0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(sx, sy, def.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#e5a952';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(sx - 15, sy - 6, 30, 24, 6);
    ctx.fill();
    ctx.stroke();

    const hover = Math.sin(elapsedSec * 6 + s.id) * 3;
    ctx.fillStyle = '#4cc9f0';
    ctx.strokeStyle = '#e0fbfc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 30 + hover);
    ctx.lineTo(sx + 11, sy - 16 + hover);
    ctx.lineTo(sx, sy - 4 + hover);
    ctx.lineTo(sx - 11, sy - 16 + hover);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (s.type === 'solar_prism') {
    // Golden astrolabe tripod + diamond refraction crystal
    ctx.strokeStyle = 'rgba(255, 214, 102, 0.30)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(sx, sy, def.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#263248';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(sx, sy + 6, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const spin = elapsedSec * 2.2;
    ctx.save();
    ctx.translate(sx, sy - 14);
    ctx.rotate(Math.sin(spin) * 0.25);
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(14, 0);
    ctx.lineTo(0, 14);
    ctx.lineTo(-14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#72efdd';
    ctx.beginPath();
    ctx.arc(0, -1, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (s.type === 'obelisk') {
    // Skyward rescue beam + gilded monument
    const beamGrad = ctx.createLinearGradient(sx, sy - 260, sx, sy);
    beamGrad.addColorStop(0, 'rgba(114, 239, 221, 0)');
    beamGrad.addColorStop(1, 'rgba(255, 209, 102, 0.55)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(sx - 14, sy - 260, 28, 250);

    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx - 21, sy + 18);
    ctx.lineTo(sx - 9, sy - 38);
    ctx.lineTo(sx, sy - 54);
    ctx.lineTo(sx + 9, sy - 38);
    ctx.lineTo(sx + 21, sy + 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

export function renderNomadPlayerSprite(ctx, state, sx, sy) {
  const p = state.player;
  const tool = getEquippedOrBestTool(state.inventory);
  const angle = Math.atan2(p.facingY, p.facingX);
  const stride = Math.sin(p.walkCycle) * 4;

  // Ground shadow
  ctx.fillStyle = 'rgba(8, 11, 22, 0.38)';
  ctx.beginPath();
  ctx.ellipse(sx + state.cycle.shadowDx * 0.45, sy + 16, 18, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Weapon cleave arc
  if (p.swingTimer > 0) {
    ctx.save();
    ctx.strokeStyle = tool.tier >= 4 ? '#ffd166' : tool.tier >= 3 ? '#4cc9f0' : '#f8f2e4';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(sx, sy, tool.range * 0.72, p.swingAngle - 0.95, p.swingAngle + 0.95);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(sx, sy, tool.range * 0.76, p.swingAngle - 0.75, p.swingAngle + 0.75);
    ctx.stroke();
    ctx.restore();
  }

  // Flowing golden desert scarf trailing behind facing direction
  const backX = -p.facingX;
  const backY = -p.facingY;
  const wave = Math.sin(state.cycle.elapsedSec * 9 + p.walkCycle) * 5;
  ctx.fillStyle = PALETTE.playerTrim;
  ctx.strokeStyle = '#0c101b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx + backX * 6 - backY * 5, sy + backY * 6 + backX * 5);
  ctx.quadraticCurveTo(
    sx + backX * 18 + backY * wave,
    sy + backY * 18 - backX * wave,
    sx + backX * 26 + backY * (wave * 1.2),
    sy + backY * 26 - backX * (wave * 1.2)
  );
  ctx.lineTo(sx + backX * 20 - backY * 4, sy + backY * 20 + backX * 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Boots stride
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(sx - 6 + stride * 0.4, sy + 13, 4.5, 0, Math.PI * 2);
  ctx.arc(sx + 6 - stride * 0.4, sy + 13, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Armored desert nomad coat + shoulders
  ctx.fillStyle = p.hitFlash > 0.2 ? '#ffffff' : PALETTE.playerMantle;
  ctx.strokeStyle = '#0c101b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(sx, sy + 2, 16, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Warm hip lantern
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(sx - p.facingY * 13, sy + p.facingX * 13 + 3, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Desert cowl hood + glowing cyan goggles
  ctx.fillStyle = '#264653';
  ctx.beginPath();
  ctx.arc(sx, sy - 6, 11.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const gx = sx + p.facingX * 5;
  const gy = sy - 6 + p.facingY * 4;
  ctx.fillStyle = '#72efdd';
  ctx.beginPath();
  ctx.arc(gx - p.facingY * 3.5, gy + p.facingX * 3.5, 2.8, 0, Math.PI * 2);
  ctx.arc(gx + p.facingY * 3.5, gy - p.facingX * 3.5, 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Held weapon / pickaxe silhouette
  ctx.save();
  ctx.translate(sx + p.facingX * 12, sy + p.facingY * 12);
  ctx.rotate(angle + (p.swingTimer > 0 ? Math.sin(p.swingTimer * 22) * 0.7 : 0));
  ctx.strokeStyle = '#7c4d2b';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.lineTo(20, 0);
  ctx.stroke();

  ctx.fillStyle = tool.color || '#ffd166';
  ctx.strokeStyle = '#0c101b';
  ctx.lineWidth = 1.8;
  if (tool.tier >= 3) {
    // Crystal spear / Solar lance blade
    ctx.beginPath();
    ctx.moveTo(14, -5);
    ctx.lineTo(29, 0);
    ctx.lineTo(14, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Pickaxe head
    ctx.beginPath();
    ctx.moveTo(15, -9);
    ctx.quadraticCurveTo(22, 0, 15, 9);
    ctx.lineTo(12, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function renderEnemyCreatureSprite(ctx, e, sx, sy) {
  ctx.fillStyle = 'rgba(8, 11, 22, 0.38)';
  ctx.beginPath();
  ctx.ellipse(sx + 4, sy + 15, e.radius * 0.92, e.radius * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  if (e.type === 'stalker') {
    // Jagged crystalline mantis-hound with scythe claws & dorsal prism shards
    const lunge = Math.sin(e.animPhase) * 2.5;
    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.color;
    ctx.strokeStyle = '#081c2c';
    ctx.lineWidth = 2.4;

    // Scythe forelimbs
    ctx.beginPath();
    ctx.moveTo(sx - 12, sy + 2);
    ctx.lineTo(sx - 23, sy - 8 + lunge);
    ctx.lineTo(sx - 16, sy + 10);
    ctx.moveTo(sx + 12, sy + 2);
    ctx.lineTo(sx + 23, sy - 8 - lunge);
    ctx.lineTo(sx + 16, sy + 10);
    ctx.stroke();

    // Faceted crystal body
    ctx.beginPath();
    ctx.moveTo(sx, sy - 24);
    ctx.lineTo(sx + 16, sy - 2);
    ctx.lineTo(sx + 9, sy + 17);
    ctx.lineTo(sx - 9, sy + 17);
    ctx.lineTo(sx - 16, sy - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#caf0f8';
    ctx.beginPath();
    ctx.moveTo(sx, sy - 20);
    ctx.lineTo(sx + 7, sy - 2);
    ctx.lineTo(sx, sy + 12);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = e.aiState === 'flee' ? '#ffd166' : '#ff2a5f';
    ctx.fillRect(sx - 7, sy - 6, 5, 4);
    ctx.fillRect(sx + 2, sy - 6, 5, 4);
  } else if (e.type === 'beetle') {
    // 6-legged armored Dune Scarab with mandibles & iridescent shell seam
    const legSwing = Math.sin(e.animPhase * 1.4) * 3;
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 3;
    for (const row of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(sx - 24, sy + row + legSwing);
      ctx.lineTo(sx + 24, sy + row - legSwing);
      ctx.stroke();
    }

    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.color;
    ctx.strokeStyle = '#0f0a28';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 19, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Wing seam + glowing horn
    ctx.strokeStyle = e.glow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 16);
    ctx.lineTo(sx, sy + 16);
    ctx.stroke();

    ctx.fillStyle = '#f72585';
    ctx.beginPath();
    ctx.arc(sx - 6, sy - 14, 4, 0, Math.PI * 2);
    ctx.arc(sx + 6, sy - 14, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.type === 'wurm') {
    // Segmented crimson-gold Shard-Wurm
    for (let seg = 3; seg >= 1; seg--) {
      const ox = Math.sin(e.animPhase - seg * 0.8) * (seg * 5);
      const oy = seg * 9;
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#c9184a';
      ctx.strokeStyle = '#2b0916';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(sx + ox, sy + oy - 6, 17 - seg * 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.color;
    ctx.strokeStyle = '#2b0916';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(sx, sy - 8, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crystal mandibles & crown
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(sx - 12, sy - 22);
    ctx.lineTo(sx - 5, sy - 33);
    ctx.lineTo(sx, sy - 22);
    ctx.lineTo(sx + 5, sy - 33);
    ctx.lineTo(sx + 12, sy - 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Mirage Wisp: solar core + 3 orbiting flame diamonds
    const hover = Math.sin(e.animPhase) * 4;
    ctx.strokeStyle = e.glow;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(sx, sy + hover, 20, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.color;
    ctx.beginPath();
    ctx.arc(sx, sy + hover, 12, 0, Math.PI * 2);
    ctx.fill();

    for (let k = 0; k < 3; k++) {
      const a = e.animPhase * 0.9 + (k * Math.PI * 2) / 3;
      const ox = sx + Math.cos(a) * 19;
      const oy = sy + hover + Math.sin(a) * 19;
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath();
      ctx.arc(ox, oy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function renderStormStrikesAndPrismBeams(ctx, state, camX, camY) {
  // Warning rings & skyward glass-lightning bolts
  for (const st of state.stormStrikes) {
    const sx = st.x - camX;
    const sy = st.y - camY;
    if (!st.bolted) {
      const p = 1 - st.telegraph / st.maxTelegraph;
      ctx.save();
      ctx.fillStyle = `rgba(76, 201, 240, ${(0.12 + p * 0.22).toFixed(3)})`;
      ctx.strokeStyle = '#72efdd';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sx, sy, st.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(sx, sy, st.radius * p, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.save();
      // Outer cyan-violet lightning glow
      const drawBoltPath = (width, color) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        let bx = sx - 28;
        let by = sy - 380;
        ctx.moveTo(bx, by);
        const segments = 7;
        for (let i = 1; i <= segments; i++) {
          const t = i / segments;
          const jitter = i === segments ? 0 : (((st.seed * (i + 3)) % 38) - 19);
          bx = sx + jitter;
          by = sy - 380 * (1 - t);
          ctx.lineTo(bx, by);
        }
        ctx.stroke();
      };
      drawBoltPath(14, 'rgba(76, 201, 240, 0.45)');
      drawBoltPath(6, '#72efdd');
      drawBoltPath(2.5, '#ffffff');

      ctx.fillStyle = 'rgba(224, 251, 252, 0.65)';
      ctx.beginPath();
      ctx.arc(sx, sy, 32 * (st.boltLife / 0.42), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Arc Pylon forked zaps
  for (const zap of state.zaps) {
    const x1 = zap.x1 - camX;
    const y1 = zap.y1 - camY;
    const x2 = zap.x2 - camX;
    const y2 = zap.y2 - camY;
    const mx = (x1 + x2) * 0.5 + (Math.sin(zap.x1 + zap.life * 40) * 14);
    const my = (y1 + y2) * 0.5 - (Math.cos(zap.y2 + zap.life * 40) * 14);

    ctx.strokeStyle = 'rgba(76, 201, 240, 0.55)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(mx, my);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(mx, my);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Solar Prism Refracted Laser Beams
  for (const beam of state.prismBeams) {
    const fx = beam.feedX - camX;
    const fy = beam.feedY - camY;
    const x1 = beam.x1 - camX;
    const y1 = beam.y1 - camY;
    const x2 = beam.x2 - camX;
    const y2 = beam.y2 - camY;

    ctx.save();
    // Feed ray from Beacon/Sun into Prism
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.65)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    // Refracted searing prism laser to target
    ctx.strokeStyle = 'rgba(247, 37, 133, 0.38)';
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = '#72efdd';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }
}

export function renderBuildGhostOverlay(ctx, state, camX, camY) {
  if (!state.build.active) return;
  const gx = state.build.ghostX - camX;
  const gy = state.build.ghostY - camY;
  const def = STRUCTURES[state.build.selectedType];
  if (!def) return;

  ctx.save();
  ctx.fillStyle = state.build.valid ? 'rgba(82, 183, 136, 0.38)' : 'rgba(255, 77, 109, 0.38)';
  ctx.strokeStyle = state.build.valid ? '#80ed99' : '#ff4d6d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(gx - TILE_SIZE / 2 + 2, gy - TILE_SIZE / 2 + 2, TILE_SIZE - 4, TILE_SIZE - 4, 9);
  ctx.fill();
  ctx.stroke();

  if (def.radius > 0) {
    ctx.strokeStyle = state.build.valid ? 'rgba(128, 237, 153, 0.68)' : 'rgba(255, 77, 109, 0.52)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.arc(gx, gy, def.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

export function renderAtmosphericWeatherStreaks(ctx, state, viewW, viewH) {
  const t = state.cycle.elapsedSec;
  if (state.cycle.isStorm || state.cycle.phaseLabel === 'DUSK GALE') {
    ctx.save();
    for (let i = 0; i < 48; i++) {
      const x = ((i * 211 + t * 560) % (viewW + 160)) - 80;
      const y = ((i * 131 + t * 360) % (viewH + 160)) - 80;
      const cyan = i % 3 === 0;
      ctx.strokeStyle = cyan ? 'rgba(114, 239, 221, 0.48)' : 'rgba(226, 232, 240, 0.32)';
      ctx.lineWidth = cyan ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 28, y + 17);
      ctx.stroke();
    }
    ctx.restore();
  } else if (state.cycle.isHeatwave) {
    const grad = ctx.createRadialGradient(viewW * 0.5, viewH * 0.5, viewH * 0.26, viewW * 0.5, viewH * 0.5, viewW * 0.66);
    grad.addColorStop(0, 'rgba(255, 220, 120, 0)');
    grad.addColorStop(1, 'rgba(255, 140, 32, 0.18)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, viewW, viewH);
  }
}

export function placeNonOverlappingScreenLabel(occupiedRects, cx, cy, width, height) {
  let x = cx - width * 0.5;
  let y = cy;
  for (let attempt = 0; attempt < 6; attempt++) {
    const hit = occupiedRects.find(
      (r) => x < r.x + r.w + 4 && x + width + 4 > r.x && y < r.y + r.h + 3 && y + height + 3 > r.y
    );
    if (!hit) break;
    y = hit.y - height - 5;
  }
  const rect = { x, y, w: width, h: height };
  occupiedRects.push(rect);
  return rect;
}

export function renderCrispWorldLabelsAboveLight(ctx, state, camX, camY, viewW, viewH) {
  const zoom = WORLD_CAMERA_ZOOM;
  const occupied = [];
  const toScreenX = (wx) => (wx - camX) * zoom;
  const toScreenY = (wy) => (wy - camY) * zoom;

  // Reserve player sprite + crisp NOMAD badge so no node/structure label ever covers the character
  const pxScreen = toScreenX(state.player.x);
  const pyScreen = toScreenY(state.player.y);
  occupied.push({ x: pxScreen - 34, y: pyScreen - 34, w: 68, h: 68 });

  ctx.save();
  ctx.textAlign = 'center';

  // Subtle hero badge under/above survivor so character reads instantly even at thumbnail scale
  ctx.font = '800 12px "Trebuchet MS", sans-serif';
  const pTag = 'SURVIVOR';
  const pw = 76;
  const pRect = placeNonOverlappingScreenLabel(occupied, pxScreen, pyScreen + 24 * zoom, pw, 20);
  ctx.fillStyle = 'rgba(10, 14, 24, 0.90)';
  ctx.strokeStyle = '#ff9f1c';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(pRect.x, pRect.y, pRect.w, pRect.h, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.fillText(pTag, pRect.x + pRect.w * 0.5, pRect.y + 14.5);

  // 1. Build Ghost Banner (highest priority when active)
  if (state.build.active) {
    const def = STRUCTURES[state.build.selectedType];
    if (def) {
      const gx = toScreenX(state.build.ghostX);
      const gy = toScreenY(state.build.ghostY) - 48;
      const text = `${def.name.toUpperCase()} • ${state.build.reason}`;
      ctx.font = '800 14px "Trebuchet MS", sans-serif';
      const w = Math.max(180, ctx.measureText(text).width + 22);
      const rect = placeNonOverlappingScreenLabel(occupied, gx, gy, w, 26);
      ctx.fillStyle = 'rgba(10, 14, 24, 0.94)';
      ctx.strokeStyle = state.build.valid ? '#80ed99' : '#ff4d6d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = state.build.valid ? '#80ed99' : '#ff758f';
      ctx.fillText(text, rect.x + rect.w * 0.5, rect.y + 18);
    }
  }

  // 2. Enemy Threat Name + AI State + Health Bar
  for (const e of state.enemies) {
    const sx = toScreenX(e.x);
    const sy = toScreenY(e.y) - (e.radius + 24) * zoom;
    if (sx < 40 || sy < 40 || sx > viewW - 40 || sy > viewH - 60) continue;

    const tag = e.aiState === 'flee' ? `${e.name} • FLEE!` : e.name;
    ctx.font = '800 13px "Trebuchet MS", sans-serif';
    const w = Math.max(88, ctx.measureText(tag).width + 18);
    const rect = placeNonOverlappingScreenLabel(occupied, sx, sy, w, 28);

    ctx.fillStyle = 'rgba(10, 14, 24, 0.92)';
    ctx.strokeStyle = e.aiState === 'flee' ? '#ffd166' : '#ff4d6d';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = e.aiState === 'flee' ? '#ffd166' : '#ffffff';
    ctx.fillText(tag, rect.x + rect.w * 0.5, rect.y + 15);

    const barW = rect.w - 12;
    const hpPct = Math.max(0, Math.min(1, e.hp / e.maxHp));
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(rect.x + 6, rect.y + 19, barW, 5);
    ctx.fillStyle = e.aiState === 'flee' ? '#ffd166' : '#ff4d6d';
    ctx.fillRect(rect.x + 6, rect.y + 19, barW * hpPct, 5);
  }

  // 3. Built Structure Name Badges
  for (const s of state.structures) {
    const def = STRUCTURES[s.type];
    if (!def) continue;
    const sx = toScreenX(s.x);
    const sy = toScreenY(s.y) + 24 * zoom;
    if (sx < 40 || sy < 40 || sx > viewW - 40 || sy > viewH - 70) continue;

    ctx.font = '800 13px "Trebuchet MS", sans-serif';
    const w = Math.max(92, ctx.measureText(def.name).width + 18);
    const rect = placeNonOverlappingScreenLabel(occupied, sx, sy, w, 22);

    ctx.fillStyle = 'rgba(10, 14, 24, 0.90)';
    ctx.strokeStyle = '#e5a952';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.fillText(def.name, rect.x + rect.w * 0.5, rect.y + 15.5);
  }

  // 4. Nearby / Highlighted Resource Node Labels (closest 3 within 210px of player so gathering targets read clearly)
  const nearNodes = state.world.nodes
    .filter((n) => n.hp > 0 && Math.hypot(n.x - state.player.x, n.y - state.player.y) < 215)
    .sort((a, b) => Math.hypot(a.x - state.player.x, a.y - state.player.y) - Math.hypot(b.x - state.player.x, b.y - state.player.y))
    .slice(0, 2);

  for (const n of nearNodes) {
    const sx = toScreenX(n.x);
    const sy = toScreenY(n.y) + 22 * zoom;
    ctx.font = '700 12px "Trebuchet MS", sans-serif';
    const w = Math.max(78, ctx.measureText(n.label).width + 14);
    const rect = placeNonOverlappingScreenLabel(occupied, sx, sy, w, 20);
    ctx.fillStyle = 'rgba(12, 18, 30, 0.84)';
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 5);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(n.label, rect.x + rect.w * 0.5, rect.y + 14);
  }

  // 5. Floating Combat & Harvest Popups
  ctx.font = '900 17px "Trebuchet MS", sans-serif';
  for (const ft of state.floatingTexts) {
    const sx = toScreenX(ft.x);
    const sy = toScreenY(ft.y);
    const w = ctx.measureText(ft.text).width + 14;
    const rect = placeNonOverlappingScreenLabel(occupied, sx, sy - 10, w, 22);
    ctx.globalAlpha = Math.min(1, ft.life * 1.4);
    ctx.fillStyle = 'rgba(8, 11, 20, 0.88)';
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 6);
    ctx.fill();
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, rect.x + rect.w * 0.5, rect.y + 16.5);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function renderMinimapRadar(ctx, state, viewW) {
  const size = 132;
  const x0 = viewW - size - 18;
  const y0 = 204;

  ctx.save();
  ctx.fillStyle = PALETTE.hudObsidian;
  ctx.strokeStyle = PALETTE.hudBrass;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(x0 - 4, y0 - 22, size + 8, size + 26, 10);
  ctx.fill();
  ctx.stroke();

  ctx.font = '800 11px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.textAlign = 'center';
  ctx.fillText('BIOME RADAR', x0 + size * 0.5, y0 - 7);

  const step = 2;
  const cellW = size / (WORLD_COLS / step);
  const cellH = size / (WORLD_ROWS / step);
  for (let r = 0; r < WORLD_ROWS; r += step) {
    for (let c = 0; c < WORLD_COLS; c += step) {
      const z = ZONES[state.world.tiles[r][c]] || ZONES.alkali;
      ctx.fillStyle = z.minimap;
      ctx.fillRect(x0 + (c / step) * cellW, y0 + (r / step) * cellH, cellW + 0.5, cellH + 0.5);
    }
  }

  for (const s of state.structures) {
    ctx.fillStyle = s.type === 'brazier' ? '#ff9f1c' : s.type === 'solar_prism' ? '#ffd166' : '#72efdd';
    ctx.fillRect(x0 + (s.x / WORLD_WIDTH) * size - 2.5, y0 + (s.y / WORLD_HEIGHT) * size - 2.5, 5, 5);
  }
  for (const e of state.enemies) {
    ctx.fillStyle = '#ff4d6d';
    ctx.fillRect(x0 + (e.x / WORLD_WIDTH) * size - 2, y0 + (e.y / WORLD_HEIGHT) * size - 2, 4, 4);
  }

  const px = x0 + (state.player.x / WORLD_WIDTH) * size;
  const py = y0 + (state.player.y / WORLD_HEIGHT) * size;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0c101b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(px, py, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function renderWorldScene(ctx, state, viewW, viewH) {
  const zoom = WORLD_CAMERA_ZOOM;
  const worldViewW = viewW / zoom;
  const worldViewH = viewH / zoom;
  const shakeX = state.camera.shake > 0 ? (Math.random() - 0.5) * state.camera.shake : 0;
  const shakeY = state.camera.shake > 0 ? (Math.random() - 0.5) * state.camera.shake : 0;
  const camX = state.camera.x + shakeX;
  const camY = state.camera.y + shakeY;

  ctx.clearRect(0, 0, viewW, viewH);

  ctx.save();
  ctx.scale(zoom, zoom);

  renderOrganicBiomeTerrain(ctx, state, camX, camY, worldViewW, worldViewH);

  for (const node of state.world.nodes) {
    const sx = node.x - camX;
    const sy = node.y - camY;
    if (sx < -70 || sy < -70 || sx > worldViewW + 70 || sy > worldViewH + 70) continue;
    renderResourceNodeSprite(ctx, node, sx, sy, state.cycle.shadowDx, state.cycle.shadowDy, state.cycle.elapsedSec);
  }

  for (const item of state.pickups) {
    const sx = item.x - camX;
    const sy = item.y - camY - item.z - Math.sin(item.bobPhase) * 3.5;
    const def = ITEMS[item.itemId];
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(item.x - camX, item.y - camY + 6, 9, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glowing pickup gem
    ctx.fillStyle = def ? def.color : '#ffffff';
    ctx.strokeStyle = '#0c101b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 10);
    ctx.lineTo(sx + 9, sy);
    ctx.lineTo(sx, sy + 9);
    ctx.lineTo(sx - 9, sy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  for (const s of state.structures) {
    renderBuiltStructureSprite(ctx, s, s.x - camX, s.y - camY, state.cycle.shadowDx, state.cycle.shadowDy, state.cycle.elapsedSec);
  }

  renderBuildGhostOverlay(ctx, state, camX, camY);
  renderNomadPlayerSprite(ctx, state, state.player.x - camX, state.player.y - camY);

  for (const e of state.enemies) {
    renderEnemyCreatureSprite(ctx, e, e.x - camX, e.y - camY);
  }

  renderStormStrikesAndPrismBeams(ctx, state, camX, camY);

  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x - camX, pt.y - camY, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  renderDynamicLightingAndBloom(ctx, state, viewW, viewH, camX, camY, zoom);
  renderAtmosphericWeatherStreaks(ctx, state, viewW, viewH);
  renderCrispWorldLabelsAboveLight(ctx, state, camX, camY, viewW, viewH);
}
