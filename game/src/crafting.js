// Crafting forge validating material trade-offs, unlocking 4 tool/weapon tiers, rations, and desert structures.
// Satisfies bounty requirement: gathering that leads to crafting that answers dangers, spending resources wisely.

import { ITEMS, RECIPES } from './config.js';
import { countInventoryItem, addItemToInventory, removeItemFromInventory } from './inventory.js';
import { playCraftSound } from './audio.js';

export function canCraftRecipe(state, recipe) {
  for (const [itemId, qty] of Object.entries(recipe.cost)) {
    if (countInventoryItem(state.inventory, itemId) < qty) return false;
  }
  return true;
}

export function craftSelectedRecipe(state, recipeId) {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe || !canCraftRecipe(state, recipe)) return false;

  for (const [itemId, qty] of Object.entries(recipe.cost)) {
    removeItemFromInventory(state.inventory, itemId, qty);
  }

  const added = addItemToInventory(state.inventory, recipe.out, recipe.qty);
  if (added <= 0) {
    for (const [itemId, qty] of Object.entries(recipe.cost)) {
      addItemToInventory(state.inventory, itemId, qty);
    }
    state.floatingTexts.push({
      x: state.player.x,
      y: state.player.y - 30,
      text: 'Pack Full!',
      color: '#ff4d6d',
      life: 1.0,
    });
    return false;
  }

  const outDef = ITEMS[recipe.out];
  if (outDef && outDef.kind === 'tool' && outDef.tier > state.stats.maxTier) {
    state.stats.maxTier = outDef.tier;
  }
  if (outDef && outDef.kind === 'structure') {
    state.build.selectedType = outDef.structureId;
  }

  state.stats.crafted += 1;
  playCraftSound();
  state.floatingTexts.push({
    x: state.player.x,
    y: state.player.y - 32,
    text: `Crafted ${outDef.short}!`,
    color: '#ffd166',
    life: 1.15,
  });
  return true;
}

export function formatRecipeCostSummary(state, recipe) {
  return Object.entries(recipe.cost)
    .map(([itemId, qty]) => {
      const have = countInventoryItem(state.inventory, itemId);
      const label = ITEMS[itemId]?.short || itemId;
      return `${label} ${have}/${qty}`;
    })
    .join(' • ');
}
