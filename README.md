# Vorlex Craft

An original browser-based voxel survival prototype using **Three.js + JavaScript**, with a **Blood → WebAssembly** simulation module.

> Blood is early pre-alpha. The game therefore includes a JavaScript fallback so the playable prototype does not depend on a successful Blood/WASM build.

## Current milestone

- Three.js 3D scene with lighting, fog and a voxel terrain prototype.
- Keyboard and touch movement controls.
- Basic player movement, jumping and terrain collision.
- Health, hunger and hydration HUD.
- Blood engine source and a JavaScript fallback for terrain-height calculations.
- A small fixed starter area. Chunk streaming, persistence, mobs, fluids and full survival gameplay are later milestones.

## Run locally

This is an ES-module web app. Serve the repository with any static HTTP server; do not open `index.html` as a `file://` URL.

For example, with Python installed:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

Three.js is loaded from the jsDelivr CDN using an import map in `index.html`, so an internet connection is required.

## Blood engine

The source package is in `engine/`.

Install Blood using the official instructions at https://blood-lang.org, then try:

```bash
cd engine
blood check
blood test
mkdir -p ../public/engine
blood build vorlex_engine.main --target wasm32-unknown-unknown --emit cdylib -o ../public/engine/vorlex.wasm
```

The browser bridge looks for `public/engine/vorlex.wasm`. If the file is absent or fails to instantiate, Vorlex automatically uses the JS terrain fallback.

**Important:** Blood is pre-alpha and its compiler/toolchain can change before 1.0. The WASM build command and ABI should be verified against the installed Blood release before treating the module as production-ready.

## Controls

- **W / A / S / D** or arrow keys: move
- **Space**: jump
- **Shift**: move faster
- **Touch buttons**: move and jump on mobile
- Drag on the right side of the screen: rotate camera

## Project structure

```
engine/             Blood simulation package
src/                Browser game modules
public/engine/      Optional compiled Blood WebAssembly module
index.html          App shell
styles.css          Responsive HUD and touch controls
```

## Roadmap

1. Validate Blood/WASM ABI on the current Blood release.
2. Move deterministic terrain and block simulation into Blood.
3. Add streamed chunks with a bounded render distance.
4. Add block breaking/placement, inventory and world persistence.
5. Add mobs and complete survival systems.
6. Profile on Android and desktop; tune chunk budgets and draw calls.

## License

MIT
