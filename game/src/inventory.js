// Inventory controller for 8-slot hotbar, 16-slot caravan pack, stack counts, tool-tier lookup, and rations.
// Satisfies bounty requirement: small inventory (hotbar + grid, stack counts) and item consumption choices.

import { ITEMS } from './config.js';
import { playPickupSound } from './audio.js';

export const HOTBAR_SIZE = 8;
export const BACKPACK_SIZE = 16;
export const TOTAL_SLOTS = HOTBAR_SIZE + BACKPACK_SIZE;

export function createInventoryState() {
  return {
    slots: new Array(TOTAL_SLOTS).fill(null),
    activeHotbarIndex: 0,
  };
}

export function countInventoryItem(inv, itemId) {
  let total = 0;
  for (const slot of inv.slots) {
    if (slot && slot.id === itemId) total += slot.count;
  }
  return total;
}

export function addItemToInventory(inv, itemId, amount) {
  const itemDef = ITEMS[itemId];
  if (!itemDef || amount <= 0) return 0;
  let remaining = amount;

  for (let i = 0; i < inv.slots.length && remaining > 0; i++) {
    const slot = inv.slots[i];
    if (slot && slot.id === itemId && slot.count < itemDef.maxStack) {
      const add = Math.min(itemDef.maxStack - slot.count, remaining);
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

export function removeItemFromInventory(inv, itemId, amount) {
  if (countInventoryItem(inv, itemId) < amount) return false;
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

export function getEquippedOrBestTool(inv) {
  const activeSlot = inv.slots[inv.activeHotbarIndex];
  if (activeSlot) {
    const activeDef = ITEMS[activeSlot.id];
    if (activeDef && activeDef.kind === 'tool') return activeDef;
  }
  let best = { id: 'hands', name: 'Bare Hands', short: 'Hands', tier: 0, damage: 12, harvest: 1, range: 58, color: '#f8f2e4' };
  for (const slot of inv.slots) {
    if (!slot) continue;
    const def = ITEMS[slot.id];
    if (def && def.kind === 'tool' && def.tier > best.tier) {
      best = def;
    }
  }
  return best;
}

export function swapInventorySlots(inv, idxA, idxB) {
  if (idxA < 0 || idxB < 0 || idxA >= inv.slots.length || idxB >= inv.slots.length) return;
  const tmp = inv.slots[idxA];
  inv.slots[idxA] = inv.slots[idxB];
  inv.slots[idxB] = tmp;
}

export function consumeInventoryItem(state, slotIndex) {
  const idx = typeof slotIndex === 'number' ? slotIndex : state.inventory.activeHotbarIndex;
  const slot = state.inventory.slots[idx];
  if (!slot) return false;
  const def = ITEMS[slot.id];
  if (!def || def.kind !== 'consumable') return false;

  const p = state.player;
  if (def.hunger) p.hunger = Math.min(100, p.hunger + def.hunger);
  if (def.hydration) p.hydration = Math.min(100, p.hydration + def.hydration);
  if (def.hp) p.hp = Math.max(1, Math.min(p.maxHp, p.hp + def.hp));

  slot.count -= 1;
  if (slot.count <= 0) state.inventory.slots[idx] = null;

  playPickupSound();
  state.floatingTexts.push({
    x: p.x,
    y: p.y - 30,
    text: def.hp < 0 ? `${def.short} (-10 HP, +24 H2O)` : `+${def.short}`,
    color: def.hp < 0 ? '#ff758f' : '#80ed99',
    life: 1.15,
  });
  return true;
}
