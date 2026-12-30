import * as THREE from "three";
import { createSimulation } from "./blood-bridge.js";
import { VoxelWorld } from "./world.js";
import { Player } from "./player.js";

const $ = id => document.getElementById(id);
const loading = $("loading");
const hud = $("hud");
const errorBox = $("error");

function showError(error) {
  errorBox.textContent = "Vorlex could not start: " + (error?.message || String(error));
  errorBox.classList.remove("hidden");
  console.error(error);
}

function updateMeter(name, value) {
  $(name + "-fill").style.width = value + "%";
  $(name + "-value").textContent = Math.round(value);
}

async function start() {
  const simulation = await createSimulation();
  $("engine-status").textContent = simulation.mode;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9bc8d4);
  scene.fog = new THREE.Fog(0x9bc8d4, 22, 58);

  const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.1, 100);
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  $("game").prepend(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xd9f2ff, 0x56634b, 2.0));
  const sun = new THREE.DirectionalLight(0xffedc7, 2.2);
  sun.position.set(-12, 24, 10);
  scene.add(sun);

  const world = new VoxelWorld(scene, simulation);
  const player = new Player(camera, world);

  $("health-fill").style.width = "100%";
  $("hunger-fill").style.width = "100%";
  $("water-fill").style.width = "100%";
  loading.classList.add("hidden");
  hud.classList.remove("hidden");
  $("crosshair").classList.remove("hidden");
  $("hint").classList.remove("hidden");
  $("touch-controls").classList.remove("hidden");

  const clock = new THREE.Clock();
  let frame = 0;
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    player.update(dt);
    if ((frame++ % 6) === 0) {
      updateMeter("health", player.health);
      updateMeter("hunger", player.hunger);
      updateMeter("water", player.water);
    }
    renderer.render(scene, camera);
  }
  animate();

  addEventListener("resize", () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
  });
}

start().catch(showError);
