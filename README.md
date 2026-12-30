# Vorlex Craft

An original browser voxel-survival prototype built with Three.js + JavaScript and a Blood-to-WebAssembly simulation bridge.

## Current gameplay milestone
- Camera-relative keyboard and mobile touch movement, jumping and sprinting.
- Procedurally generated terrain streamed in 16×16 chunks around the player. Only nearby chunks stay rendered.
- Block breaking (left click / BREAK), placing dirt (right click / PLACE), and placing water sources (WATER).
- World edits and player position/stats saved locally using browser localStorage, with periodic autosave.
- Pause/resume menu and respawn flow.
- Basic day/night lighting cycle.
- Roaming creatures can approach and damage the player.
- Simple roaming creature entities.
- Experimental water-flow simulation.
- Health, hunger and hydration meters; hunger/water depletion can reduce health.
- Blood WASM terrain-height export with JavaScript fallback.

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
- Left click / BREAK: break targeted block
- Right click / PLACE: place dirt on the targeted face
- E: drink (prototype hydration refill)
- Escape: pause/resume
- SAVE / LOAD: save or restore the local world and player state
- WATER: place a water source; nearby water cells spread downward and sideways on a capped simulation tick.
- Drag right side on touch: look around
- Touch D-pad / JUMP / BREAK / PLACE: mobile controls

## Blood
Blood source is in engine/. Install Blood using https://blood-lang.org. The browser bridge tries public/engine/vorlex.wasm and safely falls back to JS if unavailable. Blood is pre-alpha; validate the installed compiler's current WASM target and export ABI before relying on it.

## Known prototype limitations
This is a playable foundation, not a finished survival game. Chunk terrain is procedural and streamed, but terrain edits and water simulation are currently local to the browser session. Save data is local to one browser/device, not an online account or cloud sync. Mobs are simple roaming prototypes with no combat or advanced AI. Water flow is intentionally capped to a small number of updates per tick. Collision is terrain-height based rather than full voxel collision. Test on target devices before release.

## Project layout
- engine/: Blood source
- src/: Three.js world, player and bridge
- public/engine/: optional compiled WASM
- .github/workflows/pages.yml: GitHub Pages deployment workflow
