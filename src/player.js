import * as THREE from "three";

export class Player {
  constructor(camera,world) {
    this.camera=camera;this.world=world;
    this.position=new THREE.Vector3(0,world.getSpawnHeight(),0);
    this.velocity=new THREE.Vector3();this.keys=new Set();this.touch=new Set();
    this.yaw=0;this.pitch=-.22;this.onGround=false;
    this.health=100;this.hunger=100;this.water=100;this.elapsed=0;this.dead=false;
    this.bindInput();this.camera.position.copy(this.position);this.camera.rotation.order="YXZ";
  }
  bindInput() {
    window.addEventListener("keydown",e=>{
      if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code)) e.preventDefault();
      this.keys.add(e.code);
      if(e.code==="KeyE") this.water=Math.min(100,this.water+22);
    });
    window.addEventListener("keyup",e=>this.keys.delete(e.code));
    // Hold-to-move touch controls. Capture the pointer so a finger can drift
    // slightly outside a button without cancelling movement mid-press.
    document.querySelectorAll("[data-move]").forEach(b=>{
      const k=b.dataset.move;
      b.style.touchAction="none";
      b.addEventListener("contextmenu",e=>e.preventDefault());
      b.addEventListener("pointerdown",e=>{
        e.preventDefault();
        try{b.setPointerCapture(e.pointerId)}catch{}
        this.touch.add(k);
      });
      const release=e=>{e.preventDefault();this.touch.delete(k)};
      b.addEventListener("pointerup",release);
      b.addEventListener("pointercancel",release);
      b.addEventListener("lostpointercapture",()=>this.touch.delete(k));
    });
    const jump=document.getElementById("jump-button");
    if(jump){
      jump.style.touchAction="none";
      jump.addEventListener("pointerdown",e=>{
        e.preventDefault();
        try{jump.setPointerCapture(e.pointerId)}catch{}
        this.keys.add("Space");
      });
      const releaseJump=e=>{e.preventDefault();this.keys.delete("Space")};
      jump.addEventListener("pointerup",releaseJump);
      jump.addEventListener("pointercancel",releaseJump);
      jump.addEventListener("lostpointercapture",()=>this.keys.delete("Space"));
    }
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
    if(this.dead){this.camera.position.copy(this.position);this.camera.rotation.set(this.pitch,this.yaw,0);return;}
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
    const nextX=this.position.x+this.velocity.x*dt,nextZ=this.position.z+this.velocity.z*dt;
    if(!this.world.collidesAt(nextX,this.position.y,this.position.z))this.position.x=nextX;else this.velocity.x=0;
    if(!this.world.collidesAt(this.position.x,this.position.y,nextZ))this.position.z=nextZ;else this.velocity.z=0;
    this.position.y+=this.velocity.y*dt;
    const ground=this.world.getGroundHeight(this.position.x,this.position.z);
    if(this.position.y<=ground){this.position.y=ground;this.velocity.y=0;this.onGround=true}
    if(this.position.y < -12) this.position.y=this.world.getGroundHeight(this.position.x,this.position.z);
    this.elapsed+=dt;
    if(this.elapsed>=7){this.elapsed=0;this.hunger=Math.max(0,this.hunger-.18);this.water=Math.max(0,this.water-.32);
      if(this.hunger===0||this.water===0)this.health=Math.max(0,this.health-.5);
      if(this.health<=0) this.dead=true;
    }
    this.camera.position.copy(this.position);this.camera.rotation.set(this.pitch,this.yaw,0);
  }
  save(){return {x:this.position.x,y:this.position.y,z:this.position.z,yaw:this.yaw,pitch:this.pitch,health:this.health,hunger:this.hunger,water:this.water};}
  load(data){if(!data)return;this.position.set(Number(data.x)||0,Number(data.y)||this.world.getSpawnHeight(),Number(data.z)||0);this.yaw=Number(data.yaw)||0;this.pitch=Number(data.pitch)||-.22;this.health=THREE.MathUtils.clamp(Number.isFinite(Number(data.health))?Number(data.health):100,0,100);this.hunger=THREE.MathUtils.clamp(Number.isFinite(Number(data.hunger))?Number(data.hunger):100,0,100);this.water=THREE.MathUtils.clamp(Number.isFinite(Number(data.water))?Number(data.water):100,0,100);this.dead=this.health<=0;this.velocity.set(0,0,0);}
  respawn(){this.position.set(0,this.world.getSpawnHeight(),0);this.velocity.set(0,0,0);this.health=100;this.hunger=100;this.water=100;this.dead=false;this.yaw=0;this.pitch=-.22;}
}
