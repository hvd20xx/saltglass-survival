// Desert-brass & obsidian Canvas HUD (vitals, thermal barometer, clock, objectives, hotbar) and DOM modals.
// Satisfies bounty requirements: health & hunger readouts, inventory, day/night state,HUD in the world's art style.

import { PALETTE, ITEMS, STRUCTURES, RECIPES, OBJECTIVES } from './config.js';
import { getBiomeAtPosition } from './world.js';
import { HOTBAR_SIZE, consumeInventoryItem, swapInventorySlots } from './inventory.js';
import { canCraftRecipe, craftSelectedRecipe, formatRecipeCostSummary } from './crafting.js';
import { BUILD_ORDER, canAffordStructure } from './building.js';
import { isSoundMuted, toggleSoundMute } from './audio.js';
import { hasSavedExpedition, saveExpeditionToStorage } from './save.js';
import { renderMinimapRadar } from './render.js';

export function drawFacetedBrassPanel(ctx, x, y, w, h, borderColor) {
  ctx.save();
  ctx.fillStyle = PALETTE.hudObsidian;
  ctx.strokeStyle = borderColor || PALETTE.hudBrass;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 11);
  ctx.fill();
  ctx.stroke();

  // Subtle inner trim line + brass corner rivets
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.20)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 4, w - 8, h - 8, 8);
  ctx.stroke();

  ctx.fillStyle = borderColor || PALETTE.hudBrassBright;
  for (const [rx, ry] of [[x + 7, y + 7], [x + w - 7, y + 7], [x + 7, y + h - 7], [x + w - 7, y + h - 7]]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawDetailedItemIcon(ctx, itemId, cx, cy, size) {
  const def = ITEMS[itemId];
  if (!def) return;
  const r = size * 0.38;
  ctx.save();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#0c101b';
  ctx.fillStyle = def.color;

  if (def.icon === 'salt' || def.icon === 'silica') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 1.05);
    ctx.lineTo(cx + r * 0.8, cy + r * 0.65);
    ctx.lineTo(cx - r * 0.8, cy + r * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.85);
    ctx.lineTo(cx + r * 0.35, cy + r * 0.4);
    ctx.lineTo(cx - r * 0.1, cy + r * 0.4);
    ctx.closePath();
    ctx.fill();
  } else if (def.icon === 'fulgurite') {
    ctx.beginPath();
    ctx.moveTo(cx + 2, cy - r * 1.1);
    ctx.lineTo(cx - r * 0.65, cy + 1);
    ctx.lineTo(cx - 1, cy + 1);
    ctx.lineTo(cx - 4, cy + r * 1.05);
    ctx.lineTo(cx + r * 0.7, cy - 2);
    ctx.lineTo(cx + 1, cy - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (def.icon === 'wood') {
    ctx.beginPath();
    ctx.roundRect(cx - r, cy - r * 0.42, r * 2, r * 0.84, 4);
    ctx.fill();
    ctx.stroke();
  } else if (def.icon === 'brine' || def.icon === 'water') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.quadraticCurveTo(cx + r * 0.95, cy + r * 0.25, cx, cy + r);
    ctx.quadraticCurveTo(cx - r * 0.95, cy + r * 0.25, cx, cy - r);
    ctx.fill();
    ctx.stroke();
  } else if (def.icon === 'pick1' || def.icon === 'pick2') {
    ctx.strokeStyle = '#c08552';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.75, cy + r * 0.75);
    ctx.lineTo(cx + r * 0.65, cy - r * 0.65);
    ctx.stroke();
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.2, cy - r * 0.88);
    ctx.quadraticCurveTo(cx + r * 0.85, cy - r * 0.8, cx + r * 0.88, cy + r * 0.22);
    ctx.stroke();
  } else if (def.icon === 'spear' || def.icon === 'lance') {
    ctx.strokeStyle = '#c08552';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.85, cy + r * 0.85);
    ctx.lineTo(cx + r * 0.45, cy - r * 0.45);
    ctx.stroke();
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.95, cy - r * 0.95);
    ctx.lineTo(cx + r * 0.15, cy - r * 0.55);
    ctx.lineTo(cx + r * 0.55, cy - r * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (def.icon === 'prism') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r * 0.85, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r * 0.85, cy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (def.icon === 'brazier' || def.icon === 'condenser' || def.icon === 'ward' || def.icon === 'obelisk') {
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.75, cy + r * 0.82);
    ctx.lineTo(cx, cy - r * 0.95);
    ctx.lineTo(cx + r * 0.75, cy + r * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function renderVitalBarRow(ctx, x, y, w, h, label, value, color) {
  const pct = Math.max(0, Math.min(1, value / 100));
  ctx.fillStyle = '#162033';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.stroke();

  if (pct > 0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, Math.max(10, (w - 4) * pct), h - 4, 4);
    ctx.fill();
  }

  ctx.font = '900 13.5px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#0c101b';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 10, y + h - 5);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, x + 9, y + h - 6);

  const valStr = `${Math.round(value)}/100`;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0c101b';
  ctx.fillText(valStr, x + w - 8, y + h - 5);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(valStr, x + w - 9, y + h - 6);
}

export function renderHudOverlay(ctx, state, viewW, viewH) {
  const p = state.player;

  // 1. Top-Left Vitals + Thermal Equilibrium Panel
  drawFacetedBrassPanel(ctx, 14, 14, 318, 152, PALETTE.hudBrass);
  renderVitalBarRow(ctx, 28, 26, 290, 24, 'HEALTH', p.hp, PALETTE.hpColor);
  renderVitalBarRow(ctx, 28, 55, 290, 24, 'HUNGER', p.hunger, PALETTE.hungerColor);
  renderVitalBarRow(ctx, 28, 84, 290, 24, 'THIRST', p.hydration, PALETTE.hydrationColor);

  // Body Thermal Gauge (-100 Frost .. +100 Heat)
  const thermX = 28;
  const thermY = 115;
  const thermW = 290;
  const thermGrad = ctx.createLinearGradient(thermX, 0, thermX + thermW, 0);
  thermGrad.addColorStop(0, '#4cc9f0');
  thermGrad.addColorStop(0.5, '#52b788');
  thermGrad.addColorStop(1, '#ff6b35');
  ctx.fillStyle = thermGrad;
  ctx.beginPath();
  ctx.roundRect(thermX, thermY, thermW, 10, 5);
  ctx.fill();

  const needleX = thermX + ((Math.max(-100, Math.min(100, p.thermal)) + 100) / 200) * thermW;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0c101b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(needleX, thermY + 5, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const zone = getBiomeAtPosition(state.world, p.x, p.y);
  ctx.font = '800 12.5px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = p.statusTag.includes('!') ? '#ff758f' : '#80ed99';
  ctx.fillText(p.statusTag, 28, 152);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(zone.name.toUpperCase(), 318, 152);

  // 2. Top-Center Day/Night Clock & Storm Barometer Banner
  const pillW = 376;
  const pillX = (viewW - pillW) * 0.5;
  drawFacetedBrassPanel(ctx, pillX, 14, pillW, 66, state.cycle.isNight ? '#4cc9f0' : PALETTE.hudBrassBright);

  ctx.save();
  ctx.fillStyle = state.cycle.isNight ? '#4cc9f0' : '#ffd166';
  ctx.beginPath();
  ctx.arc(pillX + 28, 38, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '900 17.5px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`DAY ${state.cycle.day}  •  ${state.cycle.clockText}  •  ${state.cycle.phaseLabel}`, pillX + pillW * 0.54, 42);

  ctx.font = '800 12px "Trebuchet MS", sans-serif';
  ctx.fillStyle = state.cycle.isStorm ? '#72efdd' : state.cycle.isHeatwave ? '#ffb703' : '#e2e8f0';
  ctx.fillText(state.cycle.barometerText, pillX + pillW * 0.54, 66);
  ctx.restore();

  // 3. Top-Right Survival Objectives & Win Goal Panel
  const objW = 296;
  const objX = viewW - objW - 14;
  drawFacetedBrassPanel(ctx, objX, 14, objW, 162, PALETTE.hudBrass);

  ctx.save();
  ctx.font = '900 13.5px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.textAlign = 'left';
  ctx.fillText('SURVIVAL OBJECTIVES & GOAL', objX + 14, 34);

  ctx.font = '700 12px "Trebuchet MS", sans-serif';
  OBJECTIVES.forEach((obj, idx) => {
    const done = obj.check(state);
    const y = 55 + idx * 20;
    ctx.fillStyle = done ? '#52b788' : '#243046';
    ctx.fillRect(objX + 14, y - 11, 13, 13);
    ctx.strokeStyle = done ? '#80ed99' : '#94a3b8';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(objX + 14, y - 11, 13, 13);
    if (done) {
      ctx.fillStyle = '#0c101b';
      ctx.fillText('✓', objX + 16, y - 1);
    }
    ctx.fillStyle = done ? '#95d5b2' : idx === OBJECTIVES.length - 1 ? '#ffd166' : '#f8f2e4';
    ctx.fillText(obj.label, objX + 34, y);
  });
  ctx.restore();

  // 4. Biome Minimap Radar
  renderMinimapRadar(ctx, state, viewW);

  // 5. Build Blueprint Bar (when Build Mode [B] is active)
  if (state.build.active) {
    const slotStep = 148;
    const barW = BUILD_ORDER.length * slotStep + 16;
    const bx = (viewW - barW) * 0.5;
    const by = viewH - 164;
    drawFacetedBrassPanel(ctx, bx, by, barW, 56, '#80ed99');

    const shortToken = { driftwood: 'Wood', salt: 'Salt', silica: 'Sil', scrap: 'Scr', fulgurite: 'Fulg', carapace: 'Chit' };
    ctx.save();
    BUILD_ORDER.forEach((id, idx) => {
      const def = STRUCTURES[id];
      const cx = bx + 10 + idx * slotStep;
      const selected = state.build.selectedType === id;
      const afford = canAffordStructure(state, id);
      ctx.fillStyle = selected ? 'rgba(82, 183, 136, 0.34)' : 'rgba(255,255,255,0.04)';
      ctx.strokeStyle = selected ? '#80ed99' : afford ? '#64748b' : '#ff4d6d';
      ctx.lineWidth = selected ? 2.4 : 1.2;
      ctx.beginPath();
      ctx.roundRect(cx, by + 6, slotStep - 6, 44, 6);
      ctx.fill();
      ctx.stroke();

      ctx.font = '800 12px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = afford ? '#ffffff' : '#fca5a5';
      ctx.fillText(def.name, cx + (slotStep - 6) * 0.5, by + 23);

      const costStr = Object.entries(def.cost)
        .map(([k, v]) => `${v} ${shortToken[k] || ITEMS[k].short}`)
        .join(' · ');
      ctx.font = '700 10px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#ffd166';
      ctx.fillText(costStr, cx + (slotStep - 6) * 0.5, by + 41);
    });
    ctx.restore();
  }

  // 6. Bottom-Center 8-Slot Inventory Hotbar
  const slotW = 90;
  const gap = 8;
  const totalW = HOTBAR_SIZE * slotW + (HOTBAR_SIZE - 1) * gap;
  const startX = (viewW - totalW) * 0.5;
  const startY = viewH - 98;

  ctx.save();
  for (let i = 0; i < HOTBAR_SIZE; i++) {
    const sx = startX + i * (slotW + gap);
    const selected = state.inventory.activeHotbarIndex === i;
    const slot = state.inventory.slots[i];

    ctx.fillStyle = selected ? 'rgba(229, 169, 82, 0.28)' : PALETTE.hudObsidian;
    ctx.strokeStyle = selected ? '#ffd166' : '#64748b';
    ctx.lineWidth = selected ? 3 : 2;
    ctx.beginPath();
    ctx.roundRect(sx, startY, slotW, 82, 10);
    ctx.fill();
    ctx.stroke();

    ctx.font = '800 11.5px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(String(i + 1), sx + 7, startY + 16);

    if (slot) {
      const def = ITEMS[slot.id];
      drawDetailedItemIcon(ctx, slot.id, sx + slotW * 0.5, startY + 36, 44);
      ctx.font = '800 12px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(def ? def.short : slot.id, sx + slotW * 0.5, startY + 71);

      if (slot.count > 1) {
        ctx.font = '900 13.5px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillStyle = '#ffd166';
        ctx.fillText(`x${slot.count}`, sx + slotW - 7, startY + 17);
      }
    }
  }
  ctx.restore();
}

export function renderDomOverlay(overlayEl, state, actions) {
  if (state.screen === 'title') {
    const hasSave = hasSavedExpedition();
    overlayEl.innerHTML = `
      <div class="sg-modal-backdrop">
        <div class="sg-panel sg-title-hero">
          <h1>SALTGLASS</h1>
          <div class="sg-tagline">Alkali Heatwaves by Day • Freezing Glass-Storms &amp; Prism Lasers by Night</div>
          <div class="sg-controls-grid">
            <div><span class="sg-key">WASD / Arrows</span> Traverse 4 Desert Biomes</div>
            <div><span class="sg-key">Left Click</span> Harvest / Strike / Build</div>
            <div><span class="sg-key">1 - 8</span> Equip Hotbar Tool or Structure</div>
            <div><span class="sg-key">E / Right Click</span> Drink H2O or Eat Ration</div>
            <div><span class="sg-key">C</span> Forge 4 Tool Tiers &amp; Prisms</div>
            <div><span class="sg-key">B / Q</span> Grid Build Mode &amp; Cycle</div>
            <div><span class="sg-key">Space</span> Nomad Sand-Dash</div>
            <div><span class="sg-key">P / M</span> Pause &amp; Save / Mute Audio</div>
          </div>
          <div class="sg-btn-row">
            <button class="sg-btn" id="btn-start-new">Start Expedition</button>
            ${hasSave ? '<button class="sg-btn sg-btn-secondary" id="btn-continue-save">Continue Saved Run</button>' : ''}
          </div>
        </div>
      </div>
    `;
    overlayEl.querySelector('#btn-start-new').onclick = () => actions.startNewGame();
    const cont = overlayEl.querySelector('#btn-continue-save');
    if (cont) cont.onclick = () => actions.continueSavedGame();
    return;
  }

  if (state.screen === 'paused') {
    overlayEl.innerHTML = `
      <div class="sg-modal-backdrop">
        <div class="sg-panel" style="width: 400px; text-align: center;">
          <h2 style="color:#ffd166; margin-bottom:12px;">EXPEDITION PAUSED</h2>
          <p style="color:#cbd5e1; font-size:14px; margin-bottom:18px;">Day ${state.cycle.day} • ${state.cycle.clockText} • ${state.stats.kills} Threats Defeated</p>
          <div class="sg-btn-row" style="flex-direction:column;">
            <button class="sg-btn" id="btn-resume">Resume Expedition</button>
            <button class="sg-btn sg-btn-secondary" id="btn-save-now">Save to localStorage</button>
            <button class="sg-btn sg-btn-secondary" id="btn-mute-pause">${isSoundMuted() ? 'Unmute WebAudio' : 'Mute WebAudio'}</button>
            <button class="sg-btn sg-btn-secondary" id="btn-restart-pause">Restart New Run</button>
          </div>
        </div>
      </div>
    `;
    overlayEl.querySelector('#btn-resume').onclick = () => { state.screen = 'playing'; actions.syncUi(); };
    overlayEl.querySelector('#btn-save-now').onclick = () => {
      saveExpeditionToStorage(state);
      state.floatingTexts.push({ x: state.player.x, y: state.player.y - 30, text: 'Expedition Saved!', color: '#80ed99', life: 1.1 });
      state.screen = 'playing';
      actions.syncUi();
    };
    overlayEl.querySelector('#btn-mute-pause').onclick = () => { toggleSoundMute(); actions.syncUi(); };
    overlayEl.querySelector('#btn-restart-pause').onclick = () => actions.startNewGame();
    return;
  }

  if (state.screen === 'gameover' || state.screen === 'victory') {
    const won = state.screen === 'victory';
    overlayEl.innerHTML = `
      <div class="sg-modal-backdrop">
        <div class="sg-panel" style="width: 500px; text-align: center;">
          <h2 style="color:${won ? '#80ed99' : '#ff4d6d'}; font-size:32px; margin-bottom:8px;">
            ${won ? 'RESCUE AIRSHIP SIGNALED!' : 'CLAIMED BY THE FLATS'}
          </h2>
          <p style="color:#f8f2e4; margin-bottom:14px;">
            ${won ? 'Your Signal Obelisk split the glass-storm sky and guided the sky-barge to your homestead.' : state.deathReason}
          </p>
          <p style="color:#ffd166; font-size:14px; margin-bottom:20px;">
            Survived ${state.cycle.day} Days • Gathered ${state.stats.gathered} • Built ${state.stats.built} • Defeated ${state.stats.kills}
          </p>
          <div class="sg-btn-row">
            <button class="sg-btn" id="btn-play-again">Start New Expedition</button>
          </div>
        </div>
      </div>
    `;
    overlayEl.querySelector('#btn-play-again').onclick = () => actions.startNewGame();
    return;
  }

  let modalHtml = '';
  if (state.ui.modal === 'craft') {
    const recipesList = state.ui.compactCraft
      ? [RECIPES[1], RECIPES[2], RECIPES[4], RECIPES[12]]
      : RECIPES;
    const cards = recipesList.map((r) => {
      const ready = canCraftRecipe(state, r);
      const outDef = ITEMS[r.out];
      return `
        <div class="sg-recipe-card ${ready ? 'ready' : ''}">
          <div>
            <div class="sg-recipe-name">${outDef.name} ${r.qty > 1 ? `x${r.qty}` : ''} <span class="sg-cat-pill">${r.category}</span></div>
            <div class="sg-recipe-desc">${r.desc}</div>
            <div class="sg-recipe-cost">${formatRecipeCostSummary(state, r)}</div>
          </div>
          <button class="sg-craft-btn" data-recipe="${r.id}" ${ready ? '' : 'disabled'}>Craft</button>
        </div>
      `;
    }).join('');
    const wrapperStyle = state.ui.compactCraft
      ? 'position:fixed; left:14px; top:168px; width:408px; padding:12px 14px; pointer-events:auto;'
      : '';
    modalHtml = `
      <div class="${state.ui.compactCraft ? '' : 'sg-modal-backdrop'}" style="${state.ui.compactCraft ? 'pointer-events:none;' : ''}">
        <div class="sg-panel sg-craft-modal" style="${wrapperStyle}">
          <div class="sg-modal-header">
            <h2>ARTISAN FORGE [C]</h2>
            <button class="sg-pill-btn" id="btn-close-modal">Close [Esc]</button>
          </div>
          <div class="sg-recipe-grid" style="${state.ui.compactCraft ? 'grid-template-columns:1fr; max-height:324px; gap:6px;' : ''}">${cards}</div>
        </div>
      </div>
    `;
  } else if (state.ui.modal === 'bag') {
    const slotsHtml = state.inventory.slots.map((s, idx) => {
      const def = s ? ITEMS[s.id] : null;
      return `
        <div class="sg-bag-slot ${s ? 'filled' : ''}" data-slot="${idx}">
          <span style="font-size:10px; color:#94a3b8;">${idx < 8 ? `Hotbar ${idx + 1}` : `Pack ${idx - 7}`}</span>
          <span class="name">${def ? def.short : 'Empty'}</span>
          <span class="count">${s ? `x${s.count}` : ''}</span>
        </div>
      `;
    }).join('');
    modalHtml = `
      <div class="sg-modal-backdrop">
        <div class="sg-panel sg-craft-modal">
          <div class="sg-modal-header">
            <h2>CARAVAN PACK (24 SLOTS) [I]</h2>
            <button class="sg-pill-btn" id="btn-close-modal">Close [Esc]</button>
          </div>
          <p style="font-size:13px; color:#cbd5e1;">Click any ration/water to consume immediately, or click two slots to swap.</p>
          <div class="sg-bag-grid">${slotsHtml}</div>
        </div>
      </div>
    `;
  }

  const muted = isSoundMuted();
  overlayEl.innerHTML = `
    <div class="sg-hud-actions">
      <button class="sg-pill-btn ${state.ui.modal === 'craft' ? 'active' : ''}" id="btn-hud-craft">[C] Forge</button>
      <button class="sg-pill-btn ${state.build.active ? 'active' : ''}" id="btn-hud-build">[B] Build</button>
      <button class="sg-pill-btn ${state.ui.modal === 'bag' ? 'active' : ''}" id="btn-hud-bag">[I] Pack</button>
      <button class="sg-pill-btn" id="btn-hud-pause">[P] Pause</button>
      <button class="sg-pill-btn" id="btn-hud-mute">${muted ? '[M] Muted' : '[M] Audio'}</button>
    </div>
    ${modalHtml}
  `;

  overlayEl.querySelector('#btn-hud-craft').onclick = () => {
    state.ui.compactCraft = false;
    state.ui.modal = state.ui.modal === 'craft' ? null : 'craft';
    actions.syncUi();
  };
  overlayEl.querySelector('#btn-hud-build').onclick = () => {
    state.ui.modal = null;
    state.build.active = !state.build.active;
    actions.syncUi();
  };
  overlayEl.querySelector('#btn-hud-bag').onclick = () => {
    state.ui.modal = state.ui.modal === 'bag' ? null : 'bag';
    actions.syncUi();
  };
  overlayEl.querySelector('#btn-hud-pause').onclick = () => { state.screen = 'paused'; actions.syncUi(); };
  overlayEl.querySelector('#btn-hud-mute').onclick = () => { toggleSoundMute(); actions.syncUi(); };

  const closeBtn = overlayEl.querySelector('#btn-close-modal');
  if (closeBtn) closeBtn.onclick = () => { state.ui.modal = null; actions.syncUi(); };

  overlayEl.querySelectorAll('.sg-craft-btn').forEach((btn) => {
    btn.onclick = () => {
      craftSelectedRecipe(state, btn.getAttribute('data-recipe'));
      actions.syncUi();
    };
  });

  let selectedBagSlot = null;
  overlayEl.querySelectorAll('.sg-bag-slot').forEach((el) => {
    el.onclick = () => {
      const idx = Number(el.getAttribute('data-slot'));
      const slot = state.inventory.slots[idx];
      if (selectedBagSlot === null && slot && ITEMS[slot.id]?.kind === 'consumable') {
        consumeInventoryItem(state, idx);
        actions.syncUi();
        return;
      }
      if (selectedBagSlot === null) {
        selectedBagSlot = idx;
        el.style.borderColor = '#ffd166';
      } else {
        swapInventorySlots(state.inventory, selectedBagSlot, idx);
        selectedBagSlot = null;
        actions.syncUi();
      }
    };
  });
}
