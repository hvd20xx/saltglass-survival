# saltglass-survival

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/hvd20xx/saltglass-survival/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/hvd20xx/saltglass-survival/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**SALTGLASS** — *Survive blinding alkali heatwaves by day and freezing glass-storms & prism-laser sieges by night.*

An original offline desktop-browser survival game built for make.fun's *Make the best survival game* bounty. Runs directly from static ES modules under `game/` with zero network requests, zero external assets, procedural WebAudio synthesis, and custom 2D Canvas desert-brass & crystal art.

## Premise & Distinctive Mechanics

1. **Thermal & Storm Barometer Loop**: Midday **Scorching Sun** doubles Thirst drain (`2.15x`), while night unleashes a freezing **Glass-Storm** tracked live on a HUD countdown barometer and body thermal needle (`-100` Frost to `+100` Heat).
2. **Glass-Lightning Fulgurite Fusion**: Nocturnal storms telegraph ground warning rings before striking with forked cyan lightning bolts that fuse desert sand into harvestable **Storm Fulgurite** crystals.
3. **Solar Prism Laser Refraction**: Craftable **Solar Prisms** capture daylight or nearby **Brazier Beacon** firelight and refract it into a searing prismatic laser beam that melts armored threats and carves light through the storm mask.
4. **4 Procedural Biomes**: Traverse polygonal **Alkali Flats**, shimmering shorelined **Brine Pools**, terraced **Silica Crags**, and lush **Sunken Oases**, tracked on a live Biome Radar minimap.
5. **Shade Canopy vs. Beacon Sanctuary**: **Shade Condensers** slash heatwave thirst by `65%` while distilling Pure Water, whereas **Brazier Beacons** melt storm frost and force nocturnal **Glass-Stalkers** into `FLEE!` panic.
6. **Brine Purification & Resource Trade-offs**: Drinking **Raw Brine** restores Thirst at a `-10 HP` penalty; spending **Salt** purifies it into `+45 Thirst, +10 HP` **Pure Water** or cures **Chitin** into **Salt-Cured Jerky**.
7. **4 Tool/Weapon Tiers, 4 Creature Silhouettes & Rescue Win Goal**: Upgrade from **Saltbone Pick** and **Silica Pickaxe** to **Glassblade Spear** and **Prismatic Lance**, battle **Glass-Stalkers**, **Dune Scarabs**, **Mirage Wisps**, and segmented **Shard-Wurms**, and ignite the **Signal Obelisk** to summon the rescue airship.

## Controls

- **WASD / Arrow Keys**: Move across the 4 desert biomes
- **Left Click**: Harvest resource nodes, melee cleave, or place grid-snapped structure
- **Right Click / E**: Consume equipped water, ration, or salve (or cancel Build mode)
- **1 - 8**: Equip Hotbar slot (selecting a structure blueprint opens Build preview)
- **C / B / I**: Open Artisan Forge / Toggle Grid Build Mode / Open 24-slot Caravan Pack
- **Q**: Cycle structure blueprint in Build Mode
- **Space**: Nomad sand-dash evade
- **P / Esc / M**: Pause & save menu / Toggle procedural WebAudio

## Feature Map

| Bounty Requirement | Source File(s) | What the Player Sees |
| --- | --- | --- |
| Seeded procedural world & biomes | [game/src/world.js](game/src/world.js), [game/src/config.js](game/src/config.js) | 4 distinct biomes, polygonal salt-crust plates, shorelined Brine Pools, 8 node types incl. lightning-born Fulgurite |
| Day/night rhythm, weather & barometer | [game/src/daynight.js](game/src/daynight.js), [game/src/lighting.js](game/src/lighting.js) | Rotating sun shadows, Storm Barometer countdown, forked Glass-Lightning bolts, offscreen night mask & bloom halos |
| Health, Hunger, Thirst & Thermal stats | [game/src/player.js](game/src/player.js), [game/src/hud.js](game/src/hud.js) | Numeric bars (`86/100`), Frost/Heat thermal needle, starvation/frost drain, fed & sheltered regen |
| Hotbar, pack grid & 14 forge recipes | [game/src/inventory.js](game/src/inventory.js), [game/src/crafting.js](game/src/crafting.js) | 8-slot hotbar with vector icons & stack counts, 16-slot pack, 4 tool/weapon tiers, Brine purification & rations |
| Grid-snapped building & prism beams | [game/src/building.js](game/src/building.js) | Green/red ghost preview & radius ring; Brazier, Shade Condenser, Salt Bastion, Arc Pylon, Solar Prism, Signal Obelisk |
| 4 distinct creatures & readable AI | [game/src/enemies.js](game/src/enemies.js), [game/src/ai.js](game/src/ai.js) | Glass-Stalker (`FLEE!` in light), 6-legged Dune Scarab, Mirage Wisp (`-H2O`), segmented Shard-Wurm, knockback & popups |
| Objectives, win goal & persistence | [game/src/hud.js](game/src/hud.js), [game/src/save.js](game/src/save.js), [game/src/main.js](game/src/main.js) | 6-item Objectives & Signal Obelisk win tracker, title, pause, game over, victory, `localStorage` save/load |
| Cohesive art, WebAudio & look-ahead | [game/src/render.js](game/src/render.js), [game/src/audio.js](game/src/audio.js), [game/src/shots.js](game/src/shots.js) | Desert-brass HUD, non-overlapping labels, procedural footsteps/thunder/prism SFX, smooth look-ahead camera, Biome Radar |

## Build Dossier & Play Locally

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
node serve.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=fz94yvxd&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
