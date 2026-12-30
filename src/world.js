import * as THREE from "three";

const WORLD_SIZE = 32;
const HALF = WORLD_SIZE / 2;
const MAX_BLOCKS = WORLD_SIZE * WORLD_SIZE * 12;

export class VoxelWorld {
  constructor(scene, simulation) {
    this.scene = scene;
    this.simulation = simulation;
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.blockGeometry = new THREE.BoxGeometry(1, 1, 1);
    this.materials = {
      grass: new THREE.MeshStandardMaterial({ color: 0x70a95b, roughness: 1 }),
      dirt: new THREE.MeshStandardMaterial({ color: 0x806044, roughness: 1 }),
      stone: new THREE.MeshStandardMaterial({ color: 0x858b91, roughness: 1 })
    };
    this.blockMeshes = [];
    this.build();
  }

  build() {
    const positions = { grass: [], dirt: [], stone: [] };
    for (let x = -HALF; x < HALF; x++) {
      for (let z = -HALF; z < HALF; z++) {
        const height = Math.max(3, Math.min(10, this.simulation.terrainHeight(x, z)));
        for (let y = 0; y < height; y++) {
          const type = y === height - 1 ? "grass" : y >= height - 3 ? "dirt" : "stone";
          positions[type].push([x, y, z]);
        }
      }
    }

    const dummy = new THREE.Object3D();
    for (const [type, coords] of Object.entries(positions)) {
      const mesh = new THREE.InstancedMesh(this.blockGeometry, this.materials[type], Math.max(1, coords.length));
      mesh.name = type;
      mesh.castShadow = type === "grass";
      mesh.receiveShadow = true;
      coords.forEach(([x, y, z], index) => {
        dummy.position.set(x, y, z);
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      this.group.add(mesh);
      this.blockMeshes.push(mesh);
    }
  }

  getSpawnHeight() {
    return this.simulation.terrainHeight(0, 0) + 1.05;
  }
}
