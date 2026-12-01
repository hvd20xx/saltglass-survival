// Crafting system validating material costs, upgrading tool tiers, and crafting structures/rations.
// Satisfies bounty requirement: crafting menu with tool tiers and resource choices.

(function initSaltglassCrafting(global) {
  const SG = (global.SG = global.SG || {});

  function canCraftRecipe(state, recipe) {
    for (const [itemId, qty] of Object.entries(recipe.cost)) {
      if (SG.INVENTORY.countItem(state.inventory, itemId) < qty) {
        return false;
      }
    }
    return true;
  }

  function craftRecipe(state, recipeId) {
    const recipe = SG.CONFIG.RECIPES.find((r) => r.id === recipeId);
    if (!recipe || !canCraftRecipe(state, recipe)) return false;

    for (const [itemId, qty] of Object.entries(recipe.cost)) {
      SG.INVENTORY.removeItemFromInventory(state.inventory, itemId, qty);
    }

    const added = SG.INVENTORY.addItemToInventory(state.inventory, recipe.out, recipe.qty);
    if (added <= 0) {
      for (const [itemId, qty] of Object.entries(recipe.cost)) {
        SG.INVENTORY.addItemToInventory(state.inventory, itemId, qty);
      }
      SG.RENDER.spawnFloatingText(state, state.player.x, state.player.y - 28, 'Inventory Full!', '#ef476f');
      return false;
    }

    const outDef = SG.CONFIG.ITEMS[recipe.out];
    if (outDef && outDef.kind === 'tool' && outDef.tier > state.stats.maxTier) {
      state.stats.maxTier = outDef.tier;
    }
    if (outDef && outDef.kind === 'structure') {
      state.build.selectedType = outDef.structureId;
    }

    state.stats.crafted += 1;
    SG.AUDIO.playCraftSound();
    SG.RENDER.spawnFloatingText(state, state.player.x, state.player.y - 30, `+${recipe.qty} ${outDef.short}`, '#ffd166');
    return true;
  }

  function formatRecipeCost(state, recipe) {
    return Object.entries(recipe.cost)
      .map(([itemId, qty]) => {
        const have = SG.INVENTORY.countItem(state.inventory, itemId);
        const label = SG.CONFIG.ITEMS[itemId]?.short || itemId;
        return `${label} ${have}/${qty}`;
      })
      .join(' • ');
  }

  SG.CRAFTING = {
    canCraftRecipe,
    craftRecipe,
    formatRecipeCost,
  };
})(window);
