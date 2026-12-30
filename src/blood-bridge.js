const WASM_URL = new URL("../public/engine/vorlex.wasm", import.meta.url);

function fallbackHeight(x, z) {
  const ax = Math.abs(Math.trunc(x));
  const az = Math.abs(Math.trunc(z));
  return 5 + ((ax * 17 + az * 31) % 5);
}

export async function createSimulation() {
  try {
    const response = await fetch(WASM_URL);
    if (!response.ok) throw new Error("WASM module not found");
    const bytes = await response.arrayBuffer();
    const { instance } = await WebAssembly.instantiate(bytes, {});
    const heightFn = instance.exports.vorlex_terrain_height;
    if (typeof heightFn !== "function") throw new Error("Expected terrain export is missing");

    return {
      mode: "BLOOD WASM",
      terrainHeight(x, z) {
        return heightFn(Math.trunc(x), Math.trunc(z));
      }
    };
  } catch (error) {
    console.info("[Vorlex] Blood WASM unavailable; using JS simulation.", error.message);
    return { mode: "JS FALLBACK", terrainHeight: fallbackHeight };
  }
}
