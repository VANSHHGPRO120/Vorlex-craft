import * as THREE from "three";

const SIZE = 16;
const RENDER_RADIUS = 2;
const WATER_LEVEL = 4;
const key = (x,y,z) => `${x},${y},${z}`;
const chunkKey = (x,z) => `${x},${z}`;
const floorDiv = n => Math.floor(n / SIZE);

export class VoxelWorld {
  constructor(scene, simulation) {
    this.scene = scene;
    this.simulation = simulation;
    this.chunks = new Map();
    this.edits = new Map();
    this.water = new Map();
    this.geometry = new THREE.BoxGeometry(1,1,1);
    const palette = {
      grass:0x79ad55, dirt:0x8a6244, stone:0x92999f, wood:0x9a7048,
      leaves:0x4d9852, sand:0xe0c987, planks:0xb98955,
      workbench:0x91633b, campfire:0xe68a36
    };
    const makeTexture = (type, base, face="all") => {
      const canvas=document.createElement("canvas"); canvas.width=canvas.height=64;
      const ctx=canvas.getContext("2d");
      const rgb=n=>Math.max(0,Math.min(255,Math.round(n)));
      const r=(base>>16)&255,g=(base>>8)&255,b=base&255;
      const grassTop=type==="grass"&&face==="top";
      const grassSide=type==="grass"&&face==="side";
      const dirtSide=grassSide?0x765038:base;
      const c=grassSide?dirtSide:base,cr=(c>>16)&255,cg=(c>>8)&255,cb=c&255;
      ctx.fillStyle=`rgb(${cr},${cg},${cb})`;ctx.fillRect(0,0,64,64);
      let seed=(base^type.length*7919^(face.length*313))>>>0;
      const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
      if(grassTop){
        for(let i=0;i<520;i++){const x=rand()*64,y=rand()*64;ctx.fillStyle=rand()>.48?"rgba(25,90,35,.32)":"rgba(210,235,130,.18)";ctx.fillRect(x,y,1+rand()*3,1+rand()*3)}
      }else{
        for(let i=0;i<430;i++){
          const a=.035+rand()*.16,light=rand()>.5;
          ctx.fillStyle=light?`rgba(255,255,255,${a})`:`rgba(0,0,0,${a})`;
          const s=type==="stone"?2+Math.floor(rand()*6):1+Math.floor(rand()*4);
          ctx.fillRect(Math.floor(rand()*64),Math.floor(rand()*64),s,s);
        }
      }
      if(grassSide){
        ctx.fillStyle="#5f9b43";ctx.fillRect(0,0,64,9);
        for(let i=0;i<95;i++){ctx.fillStyle=rand()>.5?"#78b957":"#3e7839";ctx.fillRect(rand()*64,rand()*10,1+rand()*3,2+rand()*5)}
        for(let i=0;i<90;i++){ctx.fillStyle="rgba(35,22,12,.25)";ctx.fillRect(rand()*64,12+rand()*52,1+rand()*3,1+rand()*3)}
      }
      if(type==="stone"){
        ctx.strokeStyle="rgba(35,43,48,.28)";ctx.lineWidth=1;
        for(let i=0;i<9;i++){let x=rand()*64,y=rand()*64;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rand()*12-6,y+rand()*10);ctx.stroke()}
      }
      if(type==="planks"||type==="wood"){
        ctx.strokeStyle="rgba(40,22,10,.38)";ctx.lineWidth=2;
        for(let y=10;y<64;y+=16){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(64,y);ctx.stroke()}
        for(let i=0;i<14;i++){ctx.strokeStyle="rgba(255,220,160,.14)";ctx.beginPath();let x=rand()*64,y=rand()*64;ctx.moveTo(x,y);ctx.lineTo(x+rand()*15,y);ctx.stroke()}
      }
      const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
      tex.magFilter=THREE.NearestFilter;tex.minFilter=THREE.NearestMipmapLinearFilter;tex.anisotropy=4;
      return tex;
    };
    const mat=(type,color,face="all")=>new THREE.MeshStandardMaterial({map:makeTexture(type,color,face),roughness:type==="stone"?.98:.88});
    this.materials = Object.fromEntries(Object.entries(palette).map(([type,color]) => {
      if(type==="grass") return [type,[mat(type,color,"side"),mat(type,color,"side"),mat(type,color,"top"),mat("dirt",palette.dirt),mat(type,color,"side"),mat(type,color,"side")]];
      if(type==="wood") return [type,[mat(type,color),mat(type,color),mat(type,color,"top"),mat(type,color,"top"),mat(type,color),mat(type,color)]];
      return [type,mat(type,color)];
    }));
    this.materials.water = new THREE.MeshPhysicalMaterial({
      color:0x5bb8e8,transparent:true,opacity:.62,roughness:.22,
      metalness:.02,depthWrite:false
    });
    this.dummy = new THREE.Object3D();
  }

  terrainHeight(x,z) { return Math.max(3, Math.min(10, this.simulation.terrainHeight(x,z))); }
  getGroundHeight(x,z) {
    const bx=Math.round(x), bz=Math.round(z);
    for(let y=40;y>=0;y--) if(this.getBlock(bx,y,bz)) return y+1.05;
    return 1.05;
  }
  getSpawnHeight() { return this.getGroundHeight(0,0); }
  isSolid(x,y,z) { const b=this.getBlock(x,y,z); return !!b && b!=="water"; }
  collidesAt(x,feetY,z) {
    const minX=Math.floor(x-.28),maxX=Math.floor(x+.28),minZ=Math.floor(z-.28),maxZ=Math.floor(z+.28);
    const minY=Math.floor(feetY+.08),maxY=Math.floor(feetY+1.72);
    for(let bx=minX;bx<=maxX;bx++)for(let bz=minZ;bz<=maxZ;bz++)for(let by=minY;by<=maxY;by++)if(this.isSolid(bx,by,bz))return true;
    return false;
  }

  baseBlock(x,y,z) {
    const h=this.terrainHeight(x,z);
    if(y<0 || y>=h) return null;
    return y===h-1?"grass":y>=h-3?"dirt":"stone";
  }
  getBlock(x,y,z) {
    const k=key(x,y,z);
    if(this.edits.has(k)) return this.edits.get(k);
    if(this.water.has(k)) return "water";
    return this.baseBlock(x,y,z);
  }
  setBlock(x,y,z,type) {
    this.edits.set(key(x,y,z),type);
    this.rebuildAt(x,z);
  }
  rebuildAt(x,z) {
    const cx=floorDiv(x), cz=floorDiv(z);
    this.buildChunk(cx,cz,true);
    if(((x%SIZE)+SIZE)%SIZE===0) this.buildChunk(cx-1,cz,true);
    if(((x%SIZE)+SIZE)%SIZE===SIZE-1) this.buildChunk(cx+1,cz,true);
    if(((z%SIZE)+SIZE)%SIZE===0) this.buildChunk(cx,cz-1,true);
    if(((z%SIZE)+SIZE)%SIZE===SIZE-1) this.buildChunk(cx,cz+1,true);
  }
  buildChunk(cx,cz,replace=false) {
    const id=chunkKey(cx,cz);
    if(this.chunks.has(id) && !replace) return;
    if(this.chunks.has(id)) {
      const old=this.chunks.get(id);
      old.forEach(m=>{this.scene.remove(m);m.dispose?.();});
    }
    const positions={grass:[],dirt:[],stone:[],wood:[],leaves:[],sand:[],planks:[],workbench:[],campfire:[],water:[]};
    for(let x=cx*SIZE;x<(cx+1)*SIZE;x++) for(let z=cz*SIZE;z<(cz+1)*SIZE;z++) {
      const h=this.terrainHeight(x,z);
      for(let y=0;y<h;y++) {
        const type=this.getBlock(x,y,z);
        if(type && positions[type]) positions[type].push([x,y,z]);
      }
    }
    for(const [k,v] of this.edits) {
      if(!v) continue;
      const [x,y,z]=k.split(",").map(Number);
      if(y>=this.terrainHeight(x,z) && floorDiv(x)===cx && floorDiv(z)===cz && positions[v]) positions[v].push([x,y,z]);
    }
    for(const [k,v] of this.water) {
      const [x,y,z]=k.split(",").map(Number);
      if(floorDiv(x)===cx && floorDiv(z)===cz) positions.water.push([x,y,z]);
    }
    const meshes=[];
    for(const [type,coords] of Object.entries(positions)) {
      if(!coords.length) continue;
      const mesh=new THREE.InstancedMesh(this.geometry,this.materials[type],coords.length);
      mesh.userData.blockType=type;
      coords.forEach(([x,y,z],i)=>{
        this.dummy.position.set(x,y,z);this.dummy.updateMatrix();mesh.setMatrixAt(i,this.dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate=true;
      mesh.computeBoundingSphere();
      mesh.castShadow=true;mesh.receiveShadow=true;
      this.scene.add(mesh);meshes.push(mesh);
    }
    this.chunks.set(id,meshes);
  }
  updateAround(x,z) {
    const cx=floorDiv(Math.floor(x)),cz=floorDiv(Math.floor(z));
    for(let dx=-RENDER_RADIUS;dx<=RENDER_RADIUS;dx++)
      for(let dz=-RENDER_RADIUS;dz<=RENDER_RADIUS;dz++) this.buildChunk(cx+dx,cz+dz);
    for(const [id,meshes] of this.chunks) {
      const [a,b]=id.split(",").map(Number);
      if(Math.abs(a-cx)>RENDER_RADIUS+1 || Math.abs(b-cz)>RENDER_RADIUS+1) {
        meshes.forEach(m=>this.scene.remove(m));this.chunks.delete(id);
      }
    }
  }
  raycast(camera,maxDistance=6) {
    const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(0,0),camera);ray.far=maxDistance;
    const meshes=[...this.chunks.values()].flat();
    const hits=ray.intersectObjects(meshes,false);
    if(!hits.length) return null;
    const hit=hits[0], p=hit.point, n=hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    const bx=Math.round(p.x-n.x*.5),by=Math.round(p.y-n.y*.5),bz=Math.round(p.z-n.z*.5);
    return {x:bx,y:by,z:bz,place:{x:Math.round(p.x+n.x*.5),y:Math.round(p.y+n.y*.5),z:Math.round(p.z+n.z*.5)}};
  }
  breakBlock(hit) {
    if(!hit) return false;
    const type=this.getBlock(hit.x,hit.y,hit.z);
    if(!type || hit.y<=0) return false;
    this.setBlock(hit.x,hit.y,hit.z,null);
    return type;
  }
  placeBlock(hit,type="dirt") {
    if(!hit) return false;
    const p=hit.place;
    if(p.y<0 || p.y>40 || this.getBlock(p.x,p.y,p.z)) return false;
    if(type==="water") { this.water.set(key(p.x,p.y,p.z),"water"); this.rebuildAt(p.x,p.z); }
    else this.setBlock(p.x,p.y,p.z,type);
    return true;
  }
  save() { return {edits:[...this.edits],water:[...this.water]}; }
  load(data) {
    this.edits=new Map(data?.edits||[]);this.water=new Map(data?.water||[]);
    for(const id of this.chunks.keys()) { const [x,z]=id.split(",").map(Number);this.buildChunk(x,z,true); }
  }
  tickFluids() {
    let changed=0;
    for(const [k,v] of [...this.water]) {
      const [x,y,z]=k.split(",").map(Number);
      const below=key(x,y-1,z);
      if(y>0 && !this.getBlock(x,y-1,z) && !this.water.has(below)) {
        this.water.delete(k);this.water.set(below,"water");this.rebuildAt(x,z);changed++;
      } else {
        for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const side=key(x+dx,y,z+dz);
          if(!this.getBlock(x+dx,y,z+dz) && !this.water.has(side)) {
            this.water.set(side,"water");this.rebuildAt(x+dx,z+dz);changed++;break;
          }
        }
      }
      if(changed>=2) break;
    }
  }
}
