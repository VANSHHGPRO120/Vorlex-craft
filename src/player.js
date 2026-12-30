import * as THREE from "three";

export class Player {
  constructor(camera, world) {
    this.camera = camera;
    this.world = world;
    this.position = new THREE.Vector3(0, world.getSpawnHeight(), 0);
    this.velocity = new THREE.Vector3();
    this.keys = new Set();
    this.touch = new Set();
    this.yaw = 0;
    this.pitch = -0.22;
    this.onGround = false;
    this.health = 100;
    this.hunger = 100;
    this.water = 100;
    this.elapsed = 0;
    this.bindInput();
    this.camera.position.copy(this.position);
    this.camera.rotation.order = "YXZ";
  }

  bindInput() {
    window.addEventListener("keydown", e => {
      if (["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code)) e.preventDefault();
      this.keys.add(e.code);
    });
    window.addEventListener("keyup", e => this.keys.delete(e.code));

    document.querySelectorAll("[data-move]").forEach(button => {
      const key = button.dataset.move;
      const down = e => { e.preventDefault(); this.touch.add(key); };
      const up = e => { e.preventDefault(); this.touch.delete(key); };
      button.addEventListener("pointerdown", down);
      button.addEventListener("pointerup", up);
      button.addEventListener("pointercancel", up);
      button.addEventListener("pointerleave", up);
    });
    const jump = document.getElementById("jump-button");
    jump?.addEventListener("pointerdown", e => { e.preventDefault(); this.keys.add("Space"); });
    ["pointerup","pointercancel","pointerleave"].forEach(type => jump?.addEventListener(type, () => this.keys.delete("Space")));

    let last = null;
    window.addEventListener("pointerdown", e => {
      if (e.pointerType === "mouse" || e.target.closest("button")) return;
      if (e.clientX < window.innerWidth * 0.45) return;
      last = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener("pointermove", e => {
      if (!last || e.pointerType === "mouse") return;
      this.look((e.clientX - last.x) * 0.006, (e.clientY - last.y) * 0.006);
      last = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener("pointerup", () => { last = null; });
    window.addEventListener("mousemove", e => {
      if (document.pointerLockElement === document.body) this.look(e.movementX * 0.002, e.movementY * 0.002);
    });
    document.body.addEventListener("click", () => {
      if (window.matchMedia("(hover:hover) and (pointer:fine)").matches && !document.pointerLockElement) {
        document.body.requestPointerLock?.();
      }
    });
  }

  look(dx, dy) {
    this.yaw -= dx;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy, -1.1, 0.65);
  }

  update(dt) {
    const forward = this.keys.has("KeyW") || this.keys.has("ArrowUp") || this.touch.has("forward");
    const back = this.keys.has("KeyS") || this.keys.has("ArrowDown") || this.touch.has("back");
    const left = this.keys.has("KeyA") || this.keys.has("ArrowLeft") || this.touch.has("left");
    const right = this.keys.has("KeyD") || this.keys.has("ArrowRight") || this.touch.has("right");
    const sprint = this.keys.has("ShiftLeft") || this.keys.has("ShiftRight");
    const speed = sprint ? 7 : 4.5;
    const direction = new THREE.Vector3(Number(right)-Number(left), 0, Number(back)-Number(forward));
    if (direction.lengthSq() > 0) direction.normalize().applyAxisAngle(new THREE.Vector3(0,1,0), this.yaw);
    this.velocity.x = direction.x * speed;
    this.velocity.z = direction.z * speed;

    if (this.keys.has("Space") && this.onGround) {
      this.velocity.y = 7.2;
      this.onGround = false;
    }
    this.velocity.y -= 19 * dt;
    this.position.x += this.velocity.x * dt;
    this.position.z += this.velocity.z * dt;
    this.position.y += this.velocity.y * dt;

    // Starter terrain collision. Streamed chunk collision replaces this in the next milestone.
    const ground = this.world.simulation.terrainHeight(Math.round(this.position.x), Math.round(this.position.z)) + 0.95;
    if (this.position.y <= ground) {
      this.position.y = ground;
      this.velocity.y = 0;
      this.onGround = true;
    }
    this.position.x = THREE.MathUtils.clamp(this.position.x, -15.2, 15.2);
    this.position.z = THREE.MathUtils.clamp(this.position.z, -15.2, 15.2);

    this.elapsed += dt;
    if (this.elapsed >= 8) {
      this.elapsed = 0;
      this.hunger = Math.max(0, this.hunger - 0.25);
      this.water = Math.max(0, this.water - 0.45);
      if (this.hunger === 0 || this.water === 0) this.health = Math.max(0, this.health - 1);
    }

    this.camera.position.copy(this.position);
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }
}
