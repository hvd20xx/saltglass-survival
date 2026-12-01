// High-contrast canvas HUD (vitals, clock, objectives, hotbar, icons) and interactive DOM modals.
// Satisfies bounty requirements: health/hunger/premise HUD, clock, inventory, objectives, title/pause/end UI.

(function initSaltglassHud(global) {
  const SG = (global.SG = global.SG || {});

  function drawItemIcon(ctx, itemId, cx, cy, size) {
    const def = SG.CONFIG.ITEMS[itemId];
    if (!def) return;
    const r = size * 0.36;
    ctx.save();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#0c101b';
    ctx.fillStyle = def.color;

    if (def.icon === 'salt' || def.icon === 'silica') {
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r * 0.85, cy + r * 0.55);
      ctx.lineTo(cx - r * 0.85, cy + r * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (def.icon === 'wood') {
      ctx.beginPath();
      ctx.roundRect(cx - r, cy - r * 0.42, r * 2, r * 0.84, 3);
      ctx.fill();
      ctx.stroke();
    } else if (def.icon === 'brine' || def.icon === 'water') {
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.quadraticCurveTo(cx + r, cy + r * 0.2, cx, cy + r);
      ctx.quadraticCurveTo(cx - r, cy + r * 0.2, cx, cy - r);
      ctx.fill();
      ctx.stroke();
    } else if (def.icon === 'pick1' || def.icon === 'pick2') {
      ctx.strokeStyle = '#b07d4f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.75, cy + r * 0.75);
      ctx.lineTo(cx + r * 0.65, cy - r * 0.65);
      ctx.stroke();
      ctx.strokeStyle = def.color;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.2, cy - r * 0.85);
      ctx.quadraticCurveTo(cx + r * 0.8, cy - r * 0.8, cx + r * 0.85, cy + r * 0.2);
      ctx.stroke();
    } else if (def.icon === 'spear' || def.icon === 'lance') {
      ctx.strokeStyle = def.color;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.85, cy + r * 0.85);
      ctx.lineTo(cx + r * 0.85, cy - r * 0.85);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx + r * 0.65, cy - r * 0.65, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (def.icon === 'brazier' || def.icon === 'ward' || def.icon === 'obelisk') {
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.7, cy + r * 0.8);
      ctx.lineTo(cx, cy - r * 0.9);
      ctx.lineTo(cx + r * 0.7, cy + r * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function renderStatBar(ctx, x, y, w, h, label, value, color) {
    const pct = Math.max(0, Math.min(1, value / 100));
    ctx.fillStyle = '#1b2436';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.fill();
    ctx.stroke();

    if (pct > 0) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 2, Math.max(8, (w - 4) * pct), h - 4, 4);
      ctx.fill();
    }

    ctx.font = '800 13px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 9, y + h - 6);
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(value)}/100`, x + w - 9, y + h - 6);
  }

  function renderHudOverlay(ctx, state, viewW, viewH) {
    const p = state.player;
    const pal = SG.CONFIG.PALETTE;

    // 1. Top-Left Vitals Panel
    ctx.save();
    ctx.fillStyle = pal.hudDark;
    ctx.strokeStyle = pal.hudGold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(16, 16, 304, 128, 12);
    ctx.fill();
    ctx.stroke();

    renderStatBar(ctx, 28, 28, 280, 22, 'HEALTH', p.hp, pal.hpColor);
    renderStatBar(ctx, 28, 56, 280, 22, 'HUNGER', p.hunger, pal.hungerColor);
    renderStatBar(ctx, 28, 84, 280, 22, 'HYDRATION', p.hydration, pal.hydrationColor);

    const zone = SG.WORLD.getZoneAtPosition(state.world, p.x, p.y);
    ctx.font = '800 12px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = p.statusTag.includes('!') ? '#ff758f' : '#80ed99';
    ctx.fillText(p.statusTag, 30, 130);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(zone.name.toUpperCase(), 306, 130);
    ctx.restore();

    // 2. Top-Center Day/Night Clock Pill
    ctx.save();
    const pillW = 330;
    const pillX = (viewW - pillW) * 0.5;
    ctx.fillStyle = pal.hudDark;
    ctx.strokeStyle = state.cycle.isNight ? '#4cc9f0' : pal.hudGold;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(pillX, 16, pillW, 48, 24);
    ctx.fill();
    ctx.stroke();

    // Sun / Storm Moon emblem
    ctx.fillStyle = state.cycle.isNight ? '#4cc9f0' : '#ffd166';
    ctx.beginPath();
    ctx.arc(pillX + 28, 40, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '800 17px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8f2e4';
    ctx.fillText(`DAY ${state.cycle.day}  •  ${state.cycle.clockText}  •  ${state.cycle.phaseLabel}`, pillX + pillW * 0.56, 46);
    ctx.restore();

    // 3. Top-Right Objectives Panel
    ctx.save();
    const objW = 280;
    const objX = viewW - objW - 16;
    ctx.fillStyle = pal.hudDark;
    ctx.strokeStyle = pal.hudGold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(objX, 16, objW, 154, 12);
    ctx.fill();
    ctx.stroke();

    ctx.font = '800 14px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.textAlign = 'left';
    ctx.fillText('SURVIVAL OBJECTIVES', objX + 14, 38);

    ctx.font = '700 12.5px "Trebuchet MS", sans-serif';
    SG.CONFIG.OBJECTIVES.forEach((obj, idx) => {
      const done = obj.check(state);
      const y = 62 + idx * 23;
      ctx.fillStyle = done ? '#52b788' : '#334155';
      ctx.fillRect(objX + 14, y - 11, 14, 14);
      ctx.strokeStyle = done ? '#80ed99' : '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(objX + 14, y - 11, 14, 14);
      if (done) {
        ctx.fillStyle = '#0c101b';
        ctx.fillText('✓', objX + 16, y);
      }
      ctx.fillStyle = done ? '#95d5b2' : '#f8f2e4';
      ctx.fillText(obj.label, objX + 36, y);
    });
    ctx.restore();

    // 4. Minimap below Objectives
    SG.RENDER.renderMinimap(ctx, state, viewW);

    // 5. Build Mode Quick-Select Bar (when active)
    if (state.build.active) {
      const order = ['brazier', 'condenser', 'salt_wall', 'arc_ward', 'obelisk'];
      const slotStep = 142;
      const barW = order.length * slotStep + 16;
      const bx = (viewW - barW) * 0.5;
      const by = viewH - 166;
      ctx.save();
      ctx.fillStyle = pal.hudDark;
      ctx.strokeStyle = '#52b788';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, by, barW, 60, 10);
      ctx.fill();
      ctx.stroke();

      order.forEach((id, idx) => {
        const def = SG.CONFIG.STRUCTURES[id];
        const cx = bx + 11 + idx * slotStep;
        const selected = state.build.selectedType === id;
        const afford = SG.BUILDING.canAffordStructure(state, id);
        ctx.fillStyle = selected ? 'rgba(82, 183, 136, 0.30)' : 'rgba(255,255,255,0.04)';
        ctx.strokeStyle = selected ? '#80ed99' : afford ? '#64748b' : '#ef476f';
        ctx.lineWidth = selected ? 2.5 : 1;
        ctx.beginPath();
        ctx.roundRect(cx, by + 7, slotStep - 8, 46, 6);
        ctx.fill();
        ctx.stroke();

        ctx.font = '800 12px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = afford ? '#f8f2e4' : '#fca5a5';
        ctx.fillText(def.name, cx + (slotStep - 8) * 0.5, by + 24);
        const costStr = Object.entries(def.cost).map(([k, v]) => `${SG.CONFIG.ITEMS[k].short} ${v}`).join(' ');
        ctx.font = '600 10px "Trebuchet MS", sans-serif';
        ctx.fillStyle = '#ffd166';
        ctx.fillText(costStr, cx + (slotStep - 8) * 0.5, by + 43);
      });
      ctx.restore();
    }

    // 6. Bottom-Center 8-Slot Hotbar
    const slotW = 86;
    const gap = 8;
    const totalW = SG.INVENTORY.HOTBAR_SIZE * slotW + (SG.INVENTORY.HOTBAR_SIZE - 1) * gap;
    const startX = (viewW - totalW) * 0.5;
    const startY = viewH - 96;

    ctx.save();
    for (let i = 0; i < SG.INVENTORY.HOTBAR_SIZE; i++) {
      const sx = startX + i * (slotW + gap);
      const selected = state.inventory.activeHotbarIndex === i;
      const slot = state.inventory.slots[i];

      ctx.fillStyle = selected ? 'rgba(255, 159, 28, 0.25)' : pal.hudDark;
      ctx.strokeStyle = selected ? '#ffd166' : '#64748b';
      ctx.lineWidth = selected ? 3 : 2;
      ctx.beginPath();
      ctx.roundRect(sx, startY, slotW, 78, 10);
      ctx.fill();
      ctx.stroke();

      // Key number badge
      ctx.font = '800 11px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#b8b09c';
      ctx.fillText(String(i + 1), sx + 7, startY + 15);

      if (slot) {
        const def = SG.CONFIG.ITEMS[slot.id];
        drawItemIcon(ctx, slot.id, sx + slotW * 0.5, startY + 34, 42);
        ctx.font = '700 11.5px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#f8f2e4';
        ctx.fillText(def ? def.short : slot.id, sx + slotW * 0.5, startY + 67);
        if (slot.count > 1) {
          ctx.font = '800 13px "Trebuchet MS", sans-serif';
          ctx.textAlign = 'right';
          ctx.fillStyle = '#ffd166';
          ctx.fillText(`x${slot.count}`, sx + slotW - 7, startY + 17);
        }
      }
    }
    ctx.restore();
  }

  function renderDomOverlay(overlayEl, state, actions) {
    if (state.screen === 'title') {
      const hasSave = SG.SAVE.hasSavedGame();
      overlayEl.innerHTML = `
        <div class="sg-modal-backdrop">
          <div class="sg-panel sg-title-hero">
            <h1>SALTGLASS</h1>
            <div class="sg-tagline">Survive blinding alkali heatwaves by day and freezing glass-storms by night.</div>
            <div class="sg-controls-grid">
              <div><span class="sg-key">WASD / Arrows</span> Move across 4 zones</div>
              <div><span class="sg-key">Left Click</span> Gather / Attack / Place</div>
              <div><span class="sg-key">1 - 8</span> Select Hotbar Slot</div>
              <div><span class="sg-key">E / Right Click</span> Eat / Drink item</div>
              <div><span class="sg-key">C</span> Open Crafting &amp; Tool Tiers</div>
              <div><span class="sg-key">B / Q</span> Build Mode &amp; Cycle Blueprint</div>
              <div><span class="sg-key">Space</span> Dash Evade</div>
              <div><span class="sg-key">P / M</span> Pause / Toggle WebAudio</div>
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
          <div class="sg-panel" style="width: 380px; text-align: center;">
            <h2 style="color:#ffd166; margin-bottom:14px;">EXPEDITION PAUSED</h2>
            <p style="color:#b8b09c; font-size:14px; margin-bottom:18px;">Day ${state.cycle.day} • ${state.cycle.clockText} • ${state.stats.kills} threats defeated</p>
            <div class="sg-btn-row" style="flex-direction:column;">
              <button class="sg-btn" id="btn-resume">Resume</button>
              <button class="sg-btn sg-btn-secondary" id="btn-save-now">Save Progress (localStorage)</button>
              <button class="sg-btn sg-btn-secondary" id="btn-mute-pause">${SG.AUDIO.isSoundMuted() ? 'Unmute Sound' : 'Mute Sound'}</button>
              <button class="sg-btn sg-btn-secondary" id="btn-restart-pause">Restart Expedition</button>
            </div>
          </div>
        </div>
      `;
      overlayEl.querySelector('#btn-resume').onclick = () => { state.screen = 'playing'; actions.syncUi(); };
      overlayEl.querySelector('#btn-save-now').onclick = () => {
        SG.SAVE.saveGameState(state);
        SG.RENDER.spawnFloatingText(state, state.player.x, state.player.y - 30, 'Game Saved!', '#80ed99');
        state.screen = 'playing';
        actions.syncUi();
      };
      overlayEl.querySelector('#btn-mute-pause').onclick = () => { SG.AUDIO.toggleSoundMute(); actions.syncUi(); };
      overlayEl.querySelector('#btn-restart-pause').onclick = () => actions.startNewGame();
      return;
    }

    if (state.screen === 'gameover' || state.screen === 'victory') {
      const won = state.screen === 'victory';
      overlayEl.innerHTML = `
        <div class="sg-modal-backdrop">
          <div class="sg-panel" style="width: 480px; text-align: center;">
            <h2 style="color:${won ? '#80ed99' : '#ef476f'}; font-size:32px; margin-bottom:8px;">
              ${won ? 'RESCUE AIRSHIP SIGNALED!' : 'LOST TO THE FLATS'}
            </h2>
            <p style="color:#f8f2e4; margin-bottom:14px;">
              ${won ? 'The Signal Obelisk pierced the glass-storm and guided the caravan home.' : state.deathReason}
            </p>
            <p style="color:#ffd166; font-size:14px; margin-bottom:20px;">
              Survived ${state.cycle.day} Days • Gathered ${state.stats.gathered} • Built ${state.stats.built} • Defeated ${state.stats.kills}
            </p>
            <div class="sg-btn-row">
              <button class="sg-btn" id="btn-play-again">Play Again</button>
            </div>
          </div>
        </div>
      `;
      overlayEl.querySelector('#btn-play-again').onclick = () => actions.startNewGame();
      return;
    }

    // Playing state: persistent action pills + optional Craft / Bag modal
    let modalHtml = '';
    if (state.ui.modal === 'craft') {
      const cards = SG.CONFIG.RECIPES.map((r) => {
        const ready = SG.CRAFTING.canCraftRecipe(state, r);
        const outDef = SG.CONFIG.ITEMS[r.out];
        return `
          <div class="sg-recipe-card ${ready ? 'ready' : ''}">
            <div>
              <div class="sg-recipe-name">${outDef.name} ${r.qty > 1 ? `x${r.qty}` : ''}</div>
              <div class="sg-recipe-desc">${r.desc}</div>
              <div class="sg-recipe-cost">${SG.CRAFTING.formatRecipeCost(state, r)}</div>
            </div>
            <button class="sg-craft-btn" data-recipe="${r.id}" ${ready ? '' : 'disabled'}>Craft</button>
          </div>
        `;
      }).join('');
      const modalClass = 'sg-panel sg-craft-modal';
      const wrapperStyle = state.ui.compactCraft
        ? 'position:fixed; left:16px; top:154px; width:410px; padding:16px 18px; pointer-events:auto;'
        : '';
      modalHtml = `
        <div class="${state.ui.compactCraft ? '' : 'sg-modal-backdrop'}" style="${state.ui.compactCraft ? 'pointer-events:none;' : ''}">
          <div class="${modalClass}" style="${wrapperStyle}">
            <div class="sg-modal-header">
              <h2>WORKBENCH &amp; FORGE [C]</h2>
              <button class="sg-pill-btn" id="btn-close-modal">Close [Esc]</button>
            </div>
            <div class="sg-recipe-grid" style="${state.ui.compactCraft ? 'grid-template-columns:1fr; max-height:245px;' : ''}">${cards}</div>
          </div>
        </div>
      `;
    } else if (state.ui.modal === 'bag') {
      const slotsHtml = state.inventory.slots.map((s, idx) => {
        const def = s ? SG.CONFIG.ITEMS[s.id] : null;
        return `
          <div class="sg-bag-slot ${s ? 'filled' : ''}" data-slot="${idx}">
            <span style="font-size:10px; color:#94a3b8;">${idx < 8 ? `Key ${idx + 1}` : `Bag ${idx - 7}`}</span>
            <span class="name">${def ? def.short : 'Empty'}</span>
            <span class="count">${s ? `x${s.count}` : ''}</span>
          </div>
        `;
      }).join('');
      modalHtml = `
        <div class="sg-modal-backdrop">
          <div class="sg-panel sg-craft-modal">
            <div class="sg-modal-header">
              <h2>CARAVAN PACK [I]</h2>
              <button class="sg-pill-btn" id="btn-close-modal">Close [Esc]</button>
            </div>
            <p style="font-size:13px; color:#b8b09c;">Click any food/water item to consume, or click two slots to swap.</p>
            <div class="sg-bag-grid">${slotsHtml}</div>
          </div>
        </div>
      `;
    }

    const muted = SG.AUDIO.isSoundMuted();
    overlayEl.innerHTML = `
      <div class="sg-hud-actions">
        <button class="sg-pill-btn ${state.ui.modal === 'craft' ? 'active' : ''}" id="btn-hud-craft">[C] Craft</button>
        <button class="sg-pill-btn ${state.build.active ? 'active' : ''}" id="btn-hud-build">[B] Build</button>
        <button class="sg-pill-btn ${state.ui.modal === 'bag' ? 'active' : ''}" id="btn-hud-bag">[I] Pack</button>
        <button class="sg-pill-btn" id="btn-hud-pause">[P] Pause</button>
        <button class="sg-pill-btn" id="btn-hud-mute">${muted ? '[M] Muted' : '[M] Sound'}</button>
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
    overlayEl.querySelector('#btn-hud-mute').onclick = () => { SG.AUDIO.toggleSoundMute(); actions.syncUi(); };

    const closeBtn = overlayEl.querySelector('#btn-close-modal');
    if (closeBtn) closeBtn.onclick = () => { state.ui.modal = null; actions.syncUi(); };

    overlayEl.querySelectorAll('.sg-craft-btn').forEach((btn) => {
      btn.onclick = () => {
        SG.CRAFTING.craftRecipe(state, btn.getAttribute('data-recipe'));
        actions.syncUi();
      };
    });

    let selectedBagSlot = null;
    overlayEl.querySelectorAll('.sg-bag-slot').forEach((el) => {
      el.onclick = () => {
        const idx = Number(el.getAttribute('data-slot'));
        const slot = state.inventory.slots[idx];
        if (selectedBagSlot === null && slot && SG.CONFIG.ITEMS[slot.id]?.kind === 'consumable') {
          SG.INVENTORY.consumeActiveSlot(state, idx);
          actions.syncUi();
          return;
        }
        if (selectedBagSlot === null) {
          selectedBagSlot = idx;
          el.style.borderColor = '#ffd166';
        } else {
          SG.INVENTORY.swapInventorySlots(state.inventory, selectedBagSlot, idx);
          selectedBagSlot = null;
          actions.syncUi();
        }
      };
    });
  }

  SG.HUD = {
    drawItemIcon,
    renderHudOverlay,
    renderDomOverlay,
  };
})(window);
