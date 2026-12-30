import * as THREE from "three";
import {createSimulation} from "./blood-bridge.js";
import {VoxelWorld} from "./world.js";
import {Player} from "./player.js";

const $=id=>document.getElementById(id);
const loading=$("loading"),hud=$("hud"),errorBox=$("error");
function showError(e){errorBox.textContent="Vorlex could not start: "+(e?.message||String(e));errorBox.classList.remove("hidden");console.error(e)}
function meter(n,v){$(n+"-fill").style.width=v+"%";$(n+"-value").textContent=Math.round(v)}
async function start(){
  const simulation=await createSimulation();
  $("engine-status").textContent=simulation.mode;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x9bc8d4);scene.fog=new THREE.Fog(0x9bc8d4,28,76);
  const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.1,120);
  const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;
  $("game").prepend(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xd9f2ff,0x56634b,2));
  const sun=new THREE.DirectionalLight(0xffedc7,2);sun.position.set(-12,24,10);scene.add(sun);
  const world=new VoxelWorld(scene,simulation),player=new Player(camera,world);
  world.updateAround(0,0);
  const saveKey="vorlex-craft-world-v2";
  try{const saved=localStorage.getItem(saveKey);if(saved)world.load(JSON.parse(saved))}catch(e){console.warn("Save could not be loaded",e)}
  let saveTimer=0,fluidTimer=0,mobTimer=0;
  const mobs=[];
  const mobMat=new THREE.MeshLambertMaterial({color:0xc9a56a});
  function spawnMob(x,z){
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(.7,.9,.7),mobMat);
    mesh.position.set(x,world.getGroundHeight(x,z)+.45,z);scene.add(mesh);
    mobs.push({mesh,x,z,phase:Math.random()*6});
  }
  for(let i=0;i<5;i++)spawnMob((i-2)*5,(i%2?7:-7));
  const raycaster=new THREE.Raycaster();
  function interact(place){
    const hit=world.raycast(camera);if(!hit)return;
    if(place){if(world.placeBlock(hit,"dirt")){}}
    else world.breakBlock(hit);
  }
  addEventListener("contextmenu",e=>e.preventDefault());
  renderer.domElement.addEventListener("pointerdown",e=>{
    if(e.pointerType==="mouse"&&e.button===2)interact(true);
    else if(e.pointerType==="mouse"&&e.button===0)interact(false);
  });
  renderer.domElement.addEventListener("dblclick",()=>interact(true));
  $("break-button")?.addEventListener("click",()=>interact(false));
  $("place-button")?.addEventListener("click",()=>interact(true));
  $("water-button")?.addEventListener("click",()=>{const hit=world.raycast(camera);if(hit){const p=hit.place;if(!world.getBlock(p.x,p.y,p.z)){world.water.set(`${p.x},${p.y},${p.z}`,"water");world.rebuildAt(p.x,p.z)}}});
  $("save-button")?.addEventListener("click",()=>{localStorage.setItem(saveKey,JSON.stringify(world.save()));$("save-button").textContent="SAVED";setTimeout(()=>$("save-button").textContent="SAVE",1200)});
  $("load-button")?.addEventListener("click",()=>{try{const d=JSON.parse(localStorage.getItem(saveKey)||"null");if(d)world.load(d)}catch(e){console.warn(e)}});
  loading.classList.add("hidden");hud.classList.remove("hidden");$("crosshair").classList.remove("hidden");$("hint").classList.remove("hidden");$("touch-controls").classList.remove("hidden");
  const clock=new THREE.Clock();let frames=0;
  function animate(){
    requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);player.update(dt);
    world.updateAround(player.position.x,player.position.z);
    fluidTimer+=dt;saveTimer+=dt;mobTimer+=dt;
    if(fluidTimer>1.2){world.tickFluids();fluidTimer=0}
    if(saveTimer>12){try{localStorage.setItem(saveKey,JSON.stringify(world.save()))}catch(e){}saveTimer=0}
    if(mobTimer>1.5){for(const mob of mobs){mob.phase+=.5;mob.x+=Math.sin(mob.phase)*.18;mob.z+=Math.cos(mob.phase)*.18;mob.mesh.position.set(mob.x,world.getGroundHeight(mob.x,mob.z)+.45,mob.z)}mobTimer=0}
    if((frames++%6)===0){meter("health",player.health);meter("hunger",player.hunger);meter("water",player.water)}
    renderer.render(scene,camera);
  }
  animate();
  addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5))});
}
start().catch(showError);
