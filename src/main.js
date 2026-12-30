import * as THREE from "three";
import {createSimulation} from "./blood-bridge.js";
import {VoxelWorld} from "./world.js";
import {Player} from "./player.js";
import {Inventory,DropField,RECIPES} from "./survival.js";
const $=id=>document.getElementById(id);
const loading=$("loading"),hud=$("hud"),errorBox=$("error");
function showError(e){errorBox.textContent="Vorlex could not start: "+(e?.message||String(e));errorBox.classList.remove("hidden");console.error(e)}
function meter(n,v){$(n+"-fill").style.width=v+"%";$(n+"-value").textContent=Math.round(v)}
async function start(){
 const simulation=await createSimulation(),scene=new THREE.Scene();
 $("engine-status").textContent=simulation.mode;
 scene.background=new THREE.Color(0x9bc8d4);scene.fog=new THREE.Fog(0x9bc8d4,28,76);
 const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.1,120);
 const renderer=new THREE.WebGLRenderer({antialias:innerWidth>700,powerPreference:"high-performance"});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));renderer.setSize(innerWidth,innerHeight);
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;$("game").prepend(renderer.domElement);
 const hemi=new THREE.HemisphereLight(0xd9f2ff,0x526047,1.65);scene.add(hemi);
 const sun=new THREE.DirectionalLight(0xffe3b0,2.6);sun.position.set(-18,28,12);
 sun.castShadow=true;sun.shadow.mapSize.set(innerWidth<700?512:1024,innerWidth<700?512:1024);
 sun.shadow.camera.left=-34;sun.shadow.camera.right=34;sun.shadow.camera.top=34;sun.shadow.camera.bottom=-34;
 sun.shadow.bias=-0.00025;sun.shadow.normalBias=.035;scene.add(sun);
 const fill=new THREE.DirectionalLight(0x9bc8ff,.55);fill.position.set(12,9,-14);scene.add(fill);
 // Atmospheric sky dome, warm sun disc and drifting volumetric-style cloud clusters.
 const sky=new THREE.Mesh(new THREE.SphereGeometry(170,32,20),new THREE.ShaderMaterial({
  side:THREE.BackSide,depthWrite:false,
  vertexShader:"varying vec3 vWorld; void main(){vec4 p=modelMatrix*vec4(position,1.0);vWorld=normalize(p.xyz-cameraPosition);gl_Position=projectionMatrix*viewMatrix*p;}",
  fragmentShader:"varying vec3 vWorld; void main(){float h=max(vWorld.y,0.0);vec3 horizon=vec3(0.72,0.83,0.86);vec3 zenith=vec3(0.12,0.36,0.62);gl_FragColor=vec4(mix(horizon,zenith,pow(h,0.72)),1.0);}"
 }));scene.add(sky);
 const sunDisc=new THREE.Mesh(new THREE.SphereGeometry(2.4,20,16),new THREE.MeshBasicMaterial({color:0xffe6ad}));
 sunDisc.position.copy(sun.position).normalize().multiplyScalar(105);scene.add(sunDisc);
 const clouds=new THREE.Group(),cloudMat=new THREE.MeshStandardMaterial({color:0xf0f5f2,roughness:1,transparent:true,opacity:.78});
 const cloudGeo=new THREE.BoxGeometry(1,1,1);
 for(let i=0;i<18;i++){
  const cloud=new THREE.Group(),parts=4+Math.floor(Math.random()*4);
  for(let j=0;j<parts;j++){const puff=new THREE.Mesh(cloudGeo,cloudMat);puff.position.set((j-parts/2)*1.35,Math.random()*.45,Math.random()*.65);puff.scale.set(1.8+Math.random()*1.8,.45+Math.random()*.45,1.2+Math.random());cloud.add(puff)}
  cloud.position.set((Math.random()-.5)*105,17+Math.random()*8,(Math.random()-.5)*105);cloud.userData.speed=.35+Math.random()*.35;clouds.add(cloud);
 }
 scene.add(clouds);
 const world=new VoxelWorld(scene,simulation),player=new Player(camera,world),inventory=new Inventory(),drops=new DropField();
 world.updateAround(0,0);
 const saveKey="vorlex-craft-world-v3";
 try{const d=JSON.parse(localStorage.getItem(saveKey)||"null");if(d){world.load(d.world);player.load(d.player);inventory.load(d.inventory);drops.load(d.drops)}}catch(e){console.warn("Save load failed",e)}
 let paused=false,craftOpen=false,worldTime=0,saveTimer=0,fluidTimer=0,mobTimer=0,attackCooldown=0,audio=null;
 const mobs=[],mobMaterial=new THREE.MeshLambertMaterial({color:0xc9a56a});
 function spawnMob(x,z){const mesh=new THREE.Mesh(new THREE.BoxGeometry(.7,.9,.7),mobMaterial.clone());mesh.position.set(x,world.getGroundHeight(x,z)+.45,z);scene.add(mesh);mobs.push({mesh,x,z,hp:30,phase:Math.random()*6,attack:0})}
 for(let i=0;i<5;i++)spawnMob((i-2)*5,(i%2?7:-7));
 function sound(freq=220,duration=.07){try{audio??=new (window.AudioContext||window.webkitAudioContext)();const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=freq;g.gain.setValueAtTime(.035,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+duration)}catch{}}
 function renderInventory(){const el=$("inventory-slots");if(!el)return;el.innerHTML="";inventory.slots.forEach((item,i)=>{const b=document.createElement("button");b.className="slot"+(inventory.selected===i?" selected":"");b.innerHTML="<b>"+item.replace("_"," ")+"</b><small>"+(inventory.items[item]||0)+"</small>";b.onclick=()=>{inventory.selected=i;renderInventory()};el.append(b)})}
 function renderRecipes(){const el=$("recipes");if(!el)return;el.innerHTML="";RECIPES.forEach(r=>{const b=document.createElement("button");b.textContent=r.name+" · "+Object.entries(r.cost).map(([k,v])=>v+" "+k).join(", ");b.disabled=!inventory.has(r.cost);b.onclick=()=>{if(inventory.craft(r)){sound(520);renderInventory();renderRecipes()}};el.append(b)})}
 renderInventory();renderRecipes();
 function selectedItem(){return inventory.slots[inventory.selected]||"dirt"}
 function saveGame(){try{localStorage.setItem(saveKey,JSON.stringify({version:3,world:world.save(),player:player.save(),inventory:inventory.save(),drops:drops.save()}));return true}catch(e){console.warn("Save failed",e);return false}}
 function interact(place){if(paused||craftOpen||player.dead)return;const hit=world.raycast(camera);if(!hit)return;if(place){const item=selectedItem();const block=["dirt","wood","stone","sand","leaves","planks","workbench","campfire"].includes(item)?item:"dirt";if(inventory.take(block)&&!world.placeBlock(hit,block))inventory.add(block);else sound(330)}else{const type=world.breakBlock(hit);if(type){const drop=type==="grass"?"dirt":type;if(drop) drops.spawn(drop,hit.x,hit.y,hit.z);sound(160);renderInventory()}}}
 renderer.domElement.addEventListener("contextmenu",e=>e.preventDefault());
 renderer.domElement.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&e.button===2)interact(true);else if(e.pointerType==="mouse"&&e.button===0)interact(false)});
 $("break-button")?.addEventListener("click",()=>interact(false));$("place-button")?.addEventListener("click",()=>interact(true));
 $("water-button")?.addEventListener("click",()=>{const hit=world.raycast(camera);if(hit){const p=hit.place;if(!world.getBlock(p.x,p.y,p.z)){world.water.set(`${p.x},${p.y},${p.z}`,"water");world.rebuildAt(p.x,p.z)}}});
 $("save-button")?.addEventListener("click",()=>{const ok=saveGame();$("save-button").textContent=ok?"SAVED":"ERROR";setTimeout(()=>$("save-button").textContent="SAVE",1000)});
 $("load-button")?.addEventListener("click",()=>{try{const d=JSON.parse(localStorage.getItem(saveKey)||"null");if(d){world.load(d.world);player.load(d.player);inventory.load(d.inventory);drops.load(d.drops);renderInventory()}}catch(e){console.warn(e)}});
 function setPaused(v){paused=v;$("pause-menu").classList.toggle("hidden",!v);if(v)document.exitPointerLock?.()}
 $("resume-button")?.addEventListener("click",()=>setPaused(false));$("menu-save-button")?.addEventListener("click",saveGame);
 $("respawn-button")?.addEventListener("click",()=>{player.respawn();$("death-menu").classList.add("hidden");saveGame()});
 $("craft-button")?.addEventListener("click",()=>{craftOpen=!craftOpen;$("craft-menu").classList.toggle("hidden",!craftOpen);if(craftOpen){renderRecipes();document.exitPointerLock?.()}});
 $("craft-close")?.addEventListener("click",()=>{craftOpen=false;$("craft-menu").classList.add("hidden")});
 addEventListener("keydown",e=>{if(e.code==="Escape"){if(craftOpen){craftOpen=false;$("craft-menu").classList.add("hidden")}else setPaused(!paused)}if(e.code.startsWith("Digit")){const n=Number(e.code.slice(5))-1;if(n>=0&&n<inventory.slots.length){inventory.selected=n;renderInventory()}}if(e.code==="KeyF"&&!paused&&!craftOpen){let target=null,best=3;for(const m of mobs){const d=Math.hypot(player.position.x-m.x,player.position.z-m.z);if(d<best){best=d;target=m}}if(target){target.hp-=12;sound(90);if(target.hp<=0){scene.remove(target.mesh);mobs.splice(mobs.indexOf(target),1);drops.spawn("stone",target.x,target.mesh.position.y,target.z,2)}}}});
 loading.classList.add("hidden");hud.classList.remove("hidden");$("crosshair").classList.remove("hidden");$("hint").classList.remove("hidden");$("touch-controls").classList.remove("hidden");
 const clock=new THREE.Clock();let frames=0;
 function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);if(paused||craftOpen){renderer.render(scene,camera);return}
 sky.position.copy(camera.position);player.update(dt);if(player.dead){$("death-menu").classList.remove("hidden");document.exitPointerLock?.()}
 world.updateAround(player.position.x,player.position.z);worldTime+=dt;const day=(Math.sin(worldTime*.025)+1)/2;sun.intensity=.35+day*2.0;hemi.intensity=.75+day*.85;sunDisc.material.color.setHex(day>.25?0xffe6ad:0x9ab8e8);sunDisc.visible=day>.08;sunDisc.position.set(-18,28,12).normalize().multiplyScalar(105);clouds.children.forEach(c=>{c.position.x+=c.userData.speed*dt;if(c.position.x>65)c.position.x=-65});scene.fog.color.setRGB(.22+.45*day,.31+.48*day,.4+.48*day);scene.background.copy(scene.fog.color);
 fluidTimer+=dt;saveTimer+=dt;mobTimer+=dt;if(fluidTimer>1.2){world.tickFluids();fluidTimer=0}if(saveTimer>15){saveGame();saveTimer=0}
 drops.update(dt,{x:player.position.x,y:player.position.y,z:player.position.z},inventory);
 if(mobTimer>.25){for(const m of mobs){const dx=player.position.x-m.x,dz=player.position.z-m.z,d=Math.hypot(dx,dz);if(d<10&&d>.001){m.x+=dx/d*.1;m.z+=dz/d*.1}else{m.phase+=.3;m.x+=Math.sin(m.phase)*.04;m.z+=Math.cos(m.phase)*.04}m.mesh.position.set(m.x,world.getGroundHeight(m.x,m.z)+.45,m.z);if(d<1.1&&m.attack<=0&&!player.dead){player.health=Math.max(0,player.health-5);m.attack=2.2}else m.attack=Math.max(0,m.attack-.25)}mobTimer=0}
 if((frames++%6)===0){meter("health",player.health);meter("hunger",player.hunger);meter("water",player.water);renderInventory()}
 renderer.render(scene,camera)}
 animate();addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5))});
}
start().catch(showError);