// Inventory system managing an 8-slot hotbar, 16-slot backpack grid, item stacking, and consumption.
// Satisfies bounty requirement: inventory (hotbar + grid, stack counts) and item usage.

(function initSaltglassInventory(global) {
  const SG = (global.SG = global.SG || {});

  const HOTBAR_SIZE = 8;
  const BACKPACK_SIZE = 16;
  const TOTAL_SLOTS = HOTBAR_SIZE + BACKPACK_SIZE;

  function createInventory() {
    const slots = new Array(TOTAL_SLOTS).fill(null);
    return {
      slots,
      activeHotbarIndex: 0,
    };
  }

  function countItem(inv, itemId) {
    let total = 0;
    for (const slot of inv.slots) {
      if (slot && slot.id === itemId) total += slot.count;
    }
    return total;
  }

  function addItemToInventory(inv, itemId, amount) {
    const itemDef = SG.CONFIG.ITEMS[itemId];
    if (!itemDef || amount <= 0) return 0;
    let remaining = amount;

    for (let i = 0; i < inv.slots.length && remaining > 0; i++) {
      const slot = inv.slots[i];
      if (slot && slot.id === itemId && slot.count < itemDef.maxStack) {
        const space = itemDef.maxStack - slot.count;
        const add = Math.min(space, remaining);
        slot.count += add;
        remaining -= add;
      }
    }

    for (let i = 0; i < inv.slots.length && remaining > 0; i++) {
      if (!inv.slots[i]) {
        const add = Math.min(itemDef.maxStack, remaining);
        inv.slots[i] = { id: itemId, count: add };
        remaining -= add;
      }
    }

    return amount - remaining;
  }

  function removeItemFromInventory(inv, itemId, amount) {
    if (countItem(inv, itemId) < amount) return false;
    let remaining = amount;
    for (let i = inv.slots.length - 1; i >= 0 && remaining > 0; i--) {
      const slot = inv.slots[i];
      if (!slot || slot.id !== itemId) continue;
      const take = Math.min(slot.count, remaining);
      slot.count -= take;
      remaining -= take;
      if (slot.count <= 0) inv.slots[i] = null;
    }
    return true;
  }

  function getBestToolInInventory(inv) {
    let best = { id: 'hands', name: 'Bare Hands', tier: 0, damage: 11, harvest: 1, range: 56 };
    const activeSlot = inv.slots[inv.activeHotbarIndex];
    const checkSlot = (slot) => {
      if (!slot) return;
      const def = SG.CONFIG.ITEMS[slot.id];
      if (def && def.kind === 'tool' && def.tier > best.tier) {
        best = def;
      }
    };
    if (activeSlot) {
      const activeDef = SG.CONFIG.ITEMS[activeSlot.id];
      if (activeDef && activeDef.kind === 'tool') return activeDef;
    }
    for (const slot of inv.slots) checkSlot(slot);
    return best;
  }

  function swapInventorySlots(inv, idxA, idxB) {
    if (idxA < 0 || idxB < 0 || idxA >= inv.slots.length || idxB >= inv.slots.length) return;
    const temp = inv.slots[idxA];
    inv.slots[idxA] = inv.slots[idxB];
    inv.slots[idxB] = temp;
  }

  function consumeActiveSlot(state, slotIndex) {
    const idx = typeof slotIndex === 'number' ? slotIndex : state.inventory.activeHotbarIndex;
    const slot = state.inventory.slots[idx];
    if (!slot) return false;
    const def = SG.CONFIG.ITEMS[slot.id];
    if (!def || def.kind !== 'consumable') return false;

    const p = state.player;
    if (def.hunger) p.hunger = Math.min(100, p.hunger + def.hunger);
    if (def.hydration) p.hydration = Math.min(100, p.hydration + def.hydration);
    if (def.hp) p.hp = Math.max(1, Math.min(100, p.hp + def.hp));

    slot.count -= 1;
    if (slot.count <= 0) state.inventory.slots[idx] = null;

    SG.AUDIO.playPickupSound();
    SG.RENDER.spawnFloatingText(state, p.x, p.y - 28, `${def.short} used`, '#52b788');
    return true;
  }

  SG.INVENTORY = {
    HOTBAR_SIZE,
    BACKPACK_SIZE,
    createInventory,
    countItem,
    addItemToInventory,
    removeItemFromInventory,
    getBestToolInInventory,
    swapInventorySlots,
    consumeActiveSlot,
  };
})(window);
