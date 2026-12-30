# Vorlex Craft

An original browser-based voxel survival adventure built with Three.js, JavaScript, and an optional Blood-to-WebAssembly simulation bridge.

## Included gameplay systems
- Procedurally generated terrain streamed in 16×16 chunks around the player.
- Keyboard and mobile touch movement, jumping, sprinting, camera look, and basic voxel body collision.
- Break and place blocks; expanded block palette includes grass, dirt, stone, wood, leaves, sand, and crafted utility blocks.
- Eight-slot hotbar with number-key selection and item counts.
- Item drops from mining, proximity pickup, and a basic crafting menu.
- Recipes for planks, sticks, workbench, stone tool, and campfire.
- Hostile roaming creatures with proximity attacks, player damage, player melee attack, creature health, and drops.
- Health, hunger, and hydration meters, plus drinking.
- Experimental capped water-flow simulation and day/night lighting.
- Pause, respawn, manual save/load, and periodic local autosave.
- Local world, player, inventory, and item-drop persistence using browser localStorage.
- Small synthesized interaction sound effects.

## Run
Serve the repository with a static HTTP server (do not use file://):
```bash
python -m http.server 8000
```
Open http://localhost:8000. Three.js currently loads from jsDelivr, so an internet connection is needed.

## Controls
- WASD / arrow keys: move
- Space: jump
- Shift: sprint
- Left click / BREAK: mine targeted block
- Right click / PLACE: place selected hotbar block
- 1–8: select hotbar slot
- F: melee attack nearby creature
- E: drink (prototype hydration refill)
- Escape: pause/resume
- CRAFT: open crafting menu
- SAVE / LOAD: save or restore the local world and player state
- WATER: place a water source
- Drag the right side on touch: look around
- Touch D-pad / JUMP / BREAK / PLACE / HIT: mobile controls

## Blood
Blood source is in engine/. Install Blood using https://blood-lang.org. The browser bridge tries public/engine/vorlex.wasm and safely falls back to JavaScript if unavailable. Blood is pre-alpha; validate the installed compiler's current WASM target and export ABI before relying on it.

## Important limitations
This is a larger playable prototype, not a verified finished release. Crafting and progression are intentionally small; the workbench and campfire are craftable items but do not yet open dedicated stations. Collision is improved but is not a complete physics engine; mobs are simple prototypes; water flow is capped and can spread indefinitely if left unchecked. There is no online account, cloud sync, or multiplayer. Saves are local to the browser/device and can be lost if browser site data is cleared. Three.js requires an internet connection. Test on target devices before release.

## Project layout
- engine/: Blood source
- src/: Three.js world, player, simulation bridge, inventory, crafting, and drops
- public/engine/: optional compiled WASM
- .github/workflows/pages.yml: GitHub Pages deployment workflow
