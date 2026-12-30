import * as THREE from "three";

export class Player {
  constructor(camera,world) {
    this.camera=camera;this.world=world;
    this.position=new THREE.Vector3(0,world.getSpawnHeight(),0);
    this.velocity=new THREE.Vector3();this.keys=new Set();this.touch=new Set();
    this.yaw=0;this.pitch=-.22;this.onGround=false;
    this.health=100;this.hunger=100;this.water=100;this.elapsed=0;
    this.bindInput();this.camera.position.copy(this.position);this.camera.rotation.order="YXZ";
  }
  bindInput() {
    window.addEventListener("keydown",e=>{
      if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code)) e.preventDefault();
      this.keys.add(e.code);
      if(e.code==="KeyE") this.water=Math.min(100,this.water+22);
    });
    window.addEventListener("keyup",e=>this.keys.delete(e.code));
    document.querySelectorAll("[data-move]").forEach(b=>{
      const k=b.dataset.move,down=e=>{e.preventDefault();this.touch.add(k)},up=e=>{e.preventDefault();this.touch.delete(k)};
      b.addEventListener("pointerdown",down);["pointerup","pointercancel","pointerleave"].forEach(t=>b.addEventListener(t,up));
    });
    const jump=document.getElementById("jump-button");
    jump?.addEventListener("pointerdown",e=>{e.preventDefault();this.keys.add("Space")});
    ["pointerup","pointercancel","pointerleave"].forEach(t=>jump?.addEventListener(t,()=>this.keys.delete("Space")));
    let last=null;
    window.addEventListener("pointerdown",e=>{
      if(e.target.closest("button") || e.pointerType==="mouse" || e.clientX<innerWidth*.42)return;
      last={x:e.clientX,y:e.clientY};
    });
    window.addEventListener("pointermove",e=>{
      if(!last||e.pointerType==="mouse")return;
      this.look((e.clientX-last.x)*.006,(e.clientY-last.y)*.006);last={x:e.clientX,y:e.clientY};
    });
    window.addEventListener("pointerup",()=>last=null);
    window.addEventListener("mousemove",e=>{
      if(document.pointerLockElement===document.body)this.look(e.movementX*.002,e.movementY*.002);
    });
    document.body.addEventListener("click",e=>{
      if(e.target.closest("button"))return;
      if(matchMedia("(hover:hover) and (pointer:fine)").matches&&!document.pointerLockElement)document.body.requestPointerLock?.();
    });
  }
  look(dx,dy){this.yaw-=dx;this.pitch=THREE.MathUtils.clamp(this.pitch-dy,-1.1,.65)}
  update(dt) {
    const f=this.keys.has("KeyW")||this.keys.has("ArrowUp")||this.touch.has("forward");
    const b=this.keys.has("KeyS")||this.keys.has("ArrowDown")||this.touch.has("back");
    const l=this.keys.has("KeyA")||this.keys.has("ArrowLeft")||this.touch.has("left");
    const r=this.keys.has("KeyD")||this.keys.has("ArrowRight")||this.touch.has("right");
    const speed=(this.keys.has("ShiftLeft")?6.5:4.3)*(this.hunger<15?.8:1);
    const d=new THREE.Vector3(Number(r)-Number(l),0,Number(b)-Number(f));
    if(d.lengthSq())d.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),this.yaw);
    this.velocity.x=d.x*speed;this.velocity.z=d.z*speed;
    if(this.keys.has("Space")&&this.onGround){this.velocity.y=7;this.onGround=false}
    this.velocity.y-=19*dt;
    this.position.x+=this.velocity.x*dt;this.position.z+=this.velocity.z*dt;this.position.y+=this.velocity.y*dt;
    const ground=this.world.getGroundHeight(this.position.x,this.position.z);
    if(this.position.y<=ground){this.position.y=ground;this.velocity.y=0;this.onGround=true}
    this.position.y=Math.max(this.position.y,-12);
    this.elapsed+=dt;
    if(this.elapsed>=7){this.elapsed=0;this.hunger=Math.max(0,this.hunger-.18);this.water=Math.max(0,this.water-.32);
      if(this.hunger===0||this.water===0)this.health=Math.max(0,this.health-.5);
    }
    this.camera.position.copy(this.position);this.camera.rotation.set(this.pitch,this.yaw,0);
  }
}
