# saltglass-survival

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/hvd20xx/saltglass-survival/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/hvd20xx/saltglass-survival/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**SALTGLASS** — *Survive blinding alkali heatwaves by day and freezing glass-storms by night.*

An original offline browser survival game built for make.fun's *Make the best survival game* bounty. Zero network calls, zero external assets, procedural WebAudio, and cohesive generated canvas art.

## Premise & Distinctive Mechanics

1. **Scorching Day vs. Freezing Glass-Storm Night**: Midday heatwaves accelerate Hydration drain (`2.15x`), while night brings a freezing glass-shard storm that drains Health outside beacon warmth.
2. **4 Procedural Biomes**: Explore the central **Alkali Flats**, **Brine Pans**, **Silica Ridge**, and **Sunken Oasis**, each with distinct resource nodes and palettes.
3. **Cooling Shade vs. Warmth Shelter**: **Dew Condensers** cast a shade canopy that slashes heatwave thirst and passively distill Pure Water, while **Brazier Beacons** melt storm chill.
4. **Brine Purification Trade-off**: Drinking raw Brine Water hydrates at a Health penalty (`-10 HP`), whereas purifying it with Salt yields safe Pure Water (`+42 Hydration, +8 HP`).
5. **Light-Repelled Predators**: **Glass-Stalkers** hunt in the dark storm but visibly switch AI state to `FLEE` when driven into a Brazier Beacon's inner light radius.
6. **Automated Arc Ward Defense**: Craftable **Arc Wards** consume Silica and Iron Scrap to fire crackling lightning arcs at nearby Dune Beetles and Mirage Wisps.
7. **4 Tool/Weapon Tiers & Airship Win Condition**: Progress from Bone Pick and Silica Pickaxe to Glassblade Spear and Solar Lance, culminating in erecting the **Signal Obelisk**.

## Controls

- **WASD / Arrow Keys**: Move across the flats
- **Left Click**: Gather resources, melee strike, or place structure
- **Right Click / E**: Consume active food or water item (or cancel build mode)
- **1 - 8**: Select hotbar slot
- **C / B / I**: Open Crafting menu / Toggle Build ghost mode / Open Caravan Pack
- **Q**: Cycle structure blueprint in Build mode
- **Space**: Evade dash
- **P / Esc / M**: Pause menu / Toggle procedural WebAudio

## Feature Map

| Requirement | Module(s) | What the Player Sees |
| --- | --- | --- |
| Seeded procedural world & zones | [game/src/world.js](game/src/world.js) | 4 distinct zones with Salt Crust, Driftwood, Silica Spires, Brine Springs, Fig Trees, Cactus |
| Day/night cycle & dynamic lighting | [game/src/daynight.js](game/src/daynight.js), [game/src/lighting.js](game/src/lighting.js) | Sun shadows, heatwave tint, day/clock pill, offscreen night darkness mask & radial light halos |
| Player stats & vitals loop | [game/src/player.js](game/src/player.js), [game/src/hud.js](game/src/hud.js) | Health, Hunger, and Hydration bars with numeric readouts, heat/frost drain, fed regen |
| Inventory & tool-tier crafting | [game/src/inventory.js](game/src/inventory.js), [game/src/crafting.js](game/src/crafting.js) | 8-slot hotbar, 16-slot pack, stack counts, 4 tool/weapon tiers, rations & structures |
| Grid-snapped building & mechanics | [game/src/building.js](game/src/building.js) | Green/red ghost preview with range ring; Brazier, Dew Condenser, Salt Bastion, Arc Ward, Signal Obelisk |
| Enemy types, readable AI & combat | [game/src/enemies.js](game/src/enemies.js), [game/src/ai.js](game/src/ai.js) | Glass-Stalkers, Dune Beetles, Mirage Wisps with idle/patrol/chase/attack/flee states, knockback & hit flash |
| Progression, UI & persistence | [game/src/hud.js](game/src/hud.js), [game/src/save.js](game/src/save.js), [game/src/main.js](game/src/main.js) | Objectives checklist, title screen, pause, game over, victory, `localStorage` save/load |
| Cohesive visuals, audio & camera | [game/src/render.js](game/src/render.js), [game/src/audio.js](game/src/audio.js) | Procedural WebAudio SFX, particles, bouncing pickups, floating text, smooth camera, minimap |

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Or play locally in Chrome:

```sh
node serve.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=fz94yvxd&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
