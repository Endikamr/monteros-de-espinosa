// Zero-GC pooled InstancedMesh particle manager for sparks, mist blood, spores, wood splinters, and impacts.

import * as THREE from 'three';

const MAX_PARTICLES = 260;

export class ParticleManager {
  private readonly mesh: THREE.InstancedMesh;
  private readonly px = new Float32Array(MAX_PARTICLES);
  private readonly py = new Float32Array(MAX_PARTICLES);
  private readonly pz = new Float32Array(MAX_PARTICLES);
  private readonly vx = new Float32Array(MAX_PARTICLES);
  private readonly vy = new Float32Array(MAX_PARTICLES);
  private readonly vz = new Float32Array(MAX_PARTICLES);
  private readonly life = new Float32Array(MAX_PARTICLES);
  private readonly maxLife = new Float32Array(MAX_PARTICLES);
  private readonly size = new Float32Array(MAX_PARTICLES);
  private readonly active = new Uint8Array(MAX_PARTICLES);
  private cursor = 0;
  private readonly dummy = new THREE.Object3D();
  private readonly tmpColor = new THREE.Color();

  constructor(scene: THREE.Scene) {
    const geo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
    this.mesh = new THREE.InstancedMesh(geo, mat, MAX_PARTICLES);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.dummy.scale.set(0, 0, 0);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      this.mesh.setColorAt(i, this.tmpColor.setHex(0xffffff));
    }
    scene.add(this.mesh);
  }

  public burst(x: number, y: number, z: number, colorHex: number, count: number, speed = 4.5, size = 1.0): void {
    this.tmpColor.setHex(colorHex);
    for (let n = 0; n < count; n++) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % MAX_PARTICLES;
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.85) * speed;
      this.px[i] = x + (Math.random() - 0.5) * 0.3;
      this.py[i] = y + Math.random() * 0.35;
      this.pz[i] = z + (Math.random() - 0.5) * 0.3;
      this.vx[i] = Math.cos(angle) * spd;
      this.vy[i] = 1.8 + Math.random() * 3.5;
      this.vz[i] = Math.sin(angle) * spd;
      this.life[i] = 0.25 + Math.random() * 0.38;
      this.maxLife[i] = this.life[i];
      this.size[i] = size * (0.65 + Math.random() * 0.7);
      this.active[i] = 1;
      this.mesh.setColorAt(i, this.tmpColor);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public clear(): void {
    this.active.fill(0);
    this.dummy.scale.set(0, 0, 0);
    this.dummy.updateMatrix();
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  public update(dt: number): void {
    let anyChanged = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      if (!this.active[i]) continue;
      anyChanged = true;
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        this.active[i] = 0;
        this.dummy.scale.set(0, 0, 0);
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      this.vy[i] -= 11.5 * dt;
      this.px[i] += this.vx[i] * dt;
      this.py[i] = Math.max(0.05, this.py[i] + this.vy[i] * dt);
      this.pz[i] += this.vz[i] * dt;

      const s = (this.life[i] / this.maxLife[i]) * this.size[i];
      this.dummy.position.set(this.px[i], this.py[i], this.pz[i]);
      this.dummy.rotation.set(this.life[i] * 8, this.life[i] * 6, 0);
      this.dummy.scale.set(s, s, s);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    if (anyChanged) {
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
