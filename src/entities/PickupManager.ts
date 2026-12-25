// Pooled pickups: XP gems (3 tiers), gold coins, Sobao Pasiego, Quesada, Global Magnet, Purifying Flash, and Boss Chests.

import * as THREE from 'three';

export type PickupKind = 'xp_blue' | 'xp_green' | 'xp_red' | 'gold' | 'sobao' | 'quesada' | 'magnet' | 'flash' | 'chest';

export interface PickupEvent {
  kind: PickupKind;
  value: number;
  x: number;
  z: number;
}

const MAX_PICKUPS = 280;

export class PickupManager {
  private readonly gemMesh: THREE.InstancedMesh;
  private readonly chestGroup = new THREE.Group();
  private readonly active = new Uint8Array(MAX_PICKUPS);
  private readonly kinds: PickupKind[] = new Array(MAX_PICKUPS).fill('xp_blue');
  private readonly px = new Float32Array(MAX_PICKUPS);
  private readonly pz = new Float32Array(MAX_PICKUPS);
  private readonly val = new Float32Array(MAX_PICKUPS);
  private readonly magnetized = new Uint8Array(MAX_PICKUPS);
  private readonly phase = new Float32Array(MAX_PICKUPS);

  public readonly chestMarkers: { x: number; z: number }[] = [];
  private readonly chestMeshes: { idx: number; mesh: THREE.Group }[] = [];
  private readonly dummy = new THREE.Object3D();
  private readonly tmpColor = new THREE.Color();

  constructor(scene: THREE.Scene) {
    const gemGeo = new THREE.OctahedronGeometry(0.28, 0);
    const gemMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.2,
      metalness: 0.45,
      emissive: new THREE.Color(0x222222),
      emissiveIntensity: 0.85,
    });
    this.gemMesh = new THREE.InstancedMesh(gemGeo, gemMat, MAX_PICKUPS);
    this.gemMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.gemMesh.frustumCulled = false;

    for (let i = 0; i < MAX_PICKUPS; i++) {
      this.dummy.scale.set(0, 0, 0);
      this.dummy.updateMatrix();
      this.gemMesh.setMatrixAt(i, this.dummy.matrix);
      this.gemMesh.setColorAt(i, this.tmpColor.setHex(0x60a5fa));
    }
    scene.add(this.gemMesh);
    scene.add(this.chestGroup);
  }

  public clear(): void {
    this.active.fill(0);
    this.magnetized.fill(0);
    this.dummy.scale.set(0, 0, 0);
    this.dummy.updateMatrix();
    for (let i = 0; i < MAX_PICKUPS; i++) {
      this.gemMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.gemMesh.instanceMatrix.needsUpdate = true;
    for (const c of this.chestMeshes) {
      this.chestGroup.remove(c.mesh);
    }
    this.chestMeshes.length = 0;
    this.chestMarkers.length = 0;
  }

  private getColor(kind: PickupKind): number {
    switch (kind) {
      case 'xp_blue': return 0x60a5fa;
      case 'xp_green': return 0x4ade80;
      case 'xp_red': return 0xf87171;
      case 'gold': return 0xfbbf24;
      case 'sobao': return 0xe09f3e;
      case 'quesada': return 0xfef3c7;
      case 'magnet': return 0x38bdf8;
      case 'flash': return 0xfef08a;
      case 'chest': return 0xd9a84e;
    }
  }

  private buildChestMesh(x: number, z: number): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.72, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x5c3416, roughness: 0.7 })
    );
    body.position.y = 0.36;
    body.castShadow = true;
    g.add(body);
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(1.22, 0.14, 0.86),
      new THREE.MeshStandardMaterial({ color: 0xe5b869, metalness: 0.8, roughness: 0.3 })
    );
    trim.position.y = 0.62;
    g.add(trim);
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.45, 7, 8, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffc65a,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    beacon.position.y = 3.5;
    g.add(beacon);
    this.chestGroup.add(g);
    return g;
  }

  public spawn(kind: PickupKind, x: number, z: number, value: number): void {
    // Merge into nearest XP gem if pool is nearly full
    let slot = -1;
    for (let i = 0; i < MAX_PICKUPS; i++) {
      if (!this.active[i]) {
        slot = i;
        break;
      }
    }
    if (slot === -1) {
      if (kind.startsWith('xp_')) {
        this.val[0] += value;
        return;
      }
      slot = 0;
    }

    this.active[slot] = 1;
    this.kinds[slot] = kind;
    this.px[slot] = x;
    this.pz[slot] = z;
    this.val[slot] = value;
    this.magnetized[slot] = 0;
    this.phase[slot] = Math.random() * Math.PI * 2;
    this.tmpColor.setHex(this.getColor(kind));
    this.gemMesh.setColorAt(slot, this.tmpColor);
    if (this.gemMesh.instanceColor) this.gemMesh.instanceColor.needsUpdate = true;

    if (kind === 'chest') {
      const m = this.buildChestMesh(x, z);
      this.chestMeshes.push({ idx: slot, mesh: m });
    }
  }

  public triggerGlobalMagnet(): void {
    for (let i = 0; i < MAX_PICKUPS; i++) {
      if (this.active[i] && (this.kinds[i].startsWith('xp_') || this.kinds[i] === 'gold')) {
        this.magnetized[i] = 1;
      }
    }
  }

  public update(
    dt: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    magnetRadius: number,
    onCollect: (ev: PickupEvent) => void
  ): void {
    this.chestMarkers.length = 0;
    const magSq = magnetRadius * magnetRadius;
    const pickupSq = 1.15 * 1.15;

    for (let i = 0; i < MAX_PICKUPS; i++) {
      if (!this.active[i]) continue;
      const kind = this.kinds[i];
      const dx = playerX - this.px[i];
      const dz = playerZ - this.pz[i];
      const distSq = dx * dx + dz * dz;

      if (kind === 'chest') {
        this.chestMarkers.push({ x: this.px[i], z: this.pz[i] });
        if (distSq <= 1.75 * 1.75) {
          this.active[i] = 0;
          const cmIdx = this.chestMeshes.findIndex((c) => c.idx === i);
          if (cmIdx >= 0) {
            this.chestGroup.remove(this.chestMeshes[cmIdx].mesh);
            this.chestMeshes.splice(cmIdx, 1);
          }
          onCollect({ kind, value: this.val[i], x: this.px[i], z: this.pz[i] });
        }
        continue;
      }

      if (distSq <= magSq && (kind.startsWith('xp_') || kind === 'gold')) {
        this.magnetized[i] = 1;
      }

      if (this.magnetized[i]) {
        const dist = Math.max(0.05, Math.sqrt(distSq));
        const pullSpeed = 14.5 + Math.min(12, magnetRadius * 0.8);
        this.px[i] += (dx / dist) * pullSpeed * dt;
        this.pz[i] += (dz / dist) * pullSpeed * dt;
      }

      if (distSq <= pickupSq) {
        this.active[i] = 0;
        this.dummy.scale.set(0, 0, 0);
        this.dummy.updateMatrix();
        this.gemMesh.setMatrixAt(i, this.dummy.matrix);
        onCollect({ kind, value: this.val[i], x: this.px[i], z: this.pz[i] });
        continue;
      }

      const scale = kind === 'xp_blue' ? 0.78 : kind === 'xp_green' ? 0.96 : kind === 'xp_red' ? 1.15 : kind === 'gold' ? 0.82 : 1.45;
      const bob = 0.42 + Math.sin(elapsed * 3.5 + this.phase[i]) * 0.14;
      this.dummy.position.set(this.px[i], bob, this.pz[i]);
      this.dummy.rotation.set(0, elapsed * 2.2 + this.phase[i], kind === 'gold' ? Math.PI * 0.5 : 0);
      this.dummy.scale.setScalar(scale);
      this.dummy.updateMatrix();
      this.gemMesh.setMatrixAt(i, this.dummy.matrix);
    }

    this.gemMesh.instanceMatrix.needsUpdate = true;

    for (const c of this.chestMeshes) {
      c.mesh.rotation.y = Math.sin(elapsed * 1.2) * 0.08;
    }
  }
}
