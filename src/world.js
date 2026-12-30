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
    this.materials = {
      grass: new THREE.MeshLambertMaterial({color:0x75ad62}),
      dirt: new THREE.MeshLambertMaterial({color:0x806044}),
      stone: new THREE.MeshLambertMaterial({color:0x858b91}),
      wood: new THREE.MeshLambertMaterial({color:0x987044}),
      leaves: new THREE.MeshLambertMaterial({color:0x4f8c50}),
      sand: new THREE.MeshLambertMaterial({color:0xd8c27a}),
      planks: new THREE.MeshLambertMaterial({color:0xb88950}),
      workbench: new THREE.MeshLambertMaterial({color:0x8a5c35}),
      campfire: new THREE.MeshLambertMaterial({color:0xe68a36}),
      water: new THREE.MeshLambertMaterial({color:0x398fca,transparent:true,opacity:.68})
    };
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
