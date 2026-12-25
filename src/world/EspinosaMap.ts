// Full 220x220 playable Espinosa de los Monteros map with 5 recognizable zones, collisions, beech forest instancing, and relic altars.

import * as THREE from 'three';
import { createWorldMaterials, type WorldMaterials } from './TextureLoader';
import {
  addBoxCollider,
  buildCasona,
  buildPalacioChiloechesAndVelasco,
  buildRiverTruebaAndBridge,
  buildSantaCecilia,
  createLantern,
  type ColliderBox,
  type LanternPos,
} from './Landmarks';

export interface ZoneInfo {
  id: string;
  name: string;
  subtitle: string;
  x: number;
  z: number;
}

export interface AltarSpot {
  x: number;
  z: number;
  used: boolean;
  mesh: THREE.Group;
  ring: THREE.Mesh;
}

export const WORLD_SIZE = 220;
export const WORLD_HALF = 104;

export class EspinosaMap {
  public readonly group = new THREE.Group();
  public readonly materials: WorldMaterials;
  public readonly colliders: ColliderBox[] = [];
  public readonly lanterns: LanternPos[] = [];
  public readonly altars: AltarSpot[] = [];
  public readonly atriumCenter: THREE.Vector2;
  public readonly atriumRadius: number;
  private readonly auraRing: THREE.Mesh;
  private readonly waterMat: THREE.MeshStandardMaterial;

  public readonly landmarks: ZoneInfo[] = [
    { id: 'plaza', name: 'Plaza de Sancho García', subtitle: 'Corazón de la Villa · Soportales Reales', x: 0, z: 0 },
    { id: 'iglesia', name: 'Iglesia de Santa Cecilia', subtitle: 'Atrio Sagrado · Aura Defensiva', x: 34, z: -24 },
    { id: 'palacio', name: 'Palacio de Chiloeches', subtitle: 'Callejuelas Nobles · Reliquias', x: -44, z: -32 },
    { id: 'velasco', name: 'Torre de los Velasco', subtitle: 'Torreón Medieval de Vigilancia', x: -54, z: -16 },
    { id: 'puente', name: 'Puente del Río Trueba', subtitle: 'Cuello de Botella sobre el Cauce', x: 16, z: 40 },
    { id: 'hayedo', name: 'Lindes de Lunada y Hayedos', subtitle: 'Cotos de Élite · Camino del Puerto', x: 0, z: -76 },
  ];

  constructor(scene: THREE.Scene, anisotropy: number) {
    this.materials = createWorldMaterials(anisotropy);
    scene.add(this.group);

    this.buildTerrainAndRoads();
    this.buildPlazaDeSanchoGarcia();
    const church = buildSantaCecilia(this.group, this.materials, this.colliders, this.lanterns, 34, -36);
    this.atriumCenter = church.atriumCenter;
    this.atriumRadius = church.atriumRadius;
    this.auraRing = church.auraRing;

    buildPalacioChiloechesAndVelasco(this.group, this.materials, this.colliders, this.lanterns);
    const river = buildRiverTruebaAndBridge(this.group, this.materials, this.colliders, this.lanterns);
    this.waterMat = river.waterMat;

    this.buildBeechForestAndRocks();
    this.buildRelicAltars();
  }

  private buildTerrainAndRoads(): void {
    // Base damp beech forest ground
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(WORLD_SIZE + 40, WORLD_SIZE + 40), this.materials.forestGround);
    ground.rotation.x = -Math.PI * 0.5;
    ground.position.y = -0.05;
    ground.receiveShadow = true;
    this.group.add(ground);

    // Central wet cobblestone plaza (Plaza de Sancho García)
    const plazaMesh = new THREE.Mesh(new THREE.PlaneGeometry(58, 52), this.materials.cobblestone);
    plazaMesh.rotation.x = -Math.PI * 0.5;
    plazaMesh.position.set(0, 0.01, 0);
    plazaMesh.receiveShadow = true;
    this.group.add(plazaMesh);

    // Circular carved stone medallion in center of the plaza
    const med = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 5.8, 36),
      this.materials.ashlarDark
    );
    med.rotation.x = -Math.PI * 0.5;
    med.position.set(0, 0.024, 0);
    med.receiveShadow = true;
    this.group.add(med);

    const innerMed = new THREE.Mesh(
      new THREE.RingGeometry(2.15, 2.48, 32),
      this.materials.goldCrest
    );
    innerMed.rotation.x = -Math.PI * 0.5;
    innerMed.position.set(0, 0.028, 0);
    this.group.add(innerMed);

    // Cobblestone streets connecting landmarks
    const roadMat = this.materials.cobblestone;
    const makeRoad = (x: number, z: number, w: number, d: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), roadMat);
      m.rotation.x = -Math.PI * 0.5;
      m.position.set(x, 0.008, z);
      m.receiveShadow = true;
      this.group.add(m);
    };
    makeRoad(16, 48, 10, 88); // Camino real toward bridge & south Lunada road
    makeRoad(-40, -18, 34, 9); // Plaza -> Torre de los Velasco
    makeRoad(-28, -32, 32, 8); // Alley toward Palacio de Chiloeches
    makeRoad(26, -18, 30, 8); // Plaza -> Santa Cecilia atrium
    makeRoad(0, -58, 9, 68); // North road toward Puerto de Lunada
    makeRoad(-46, 30, 8, 52); // Western path to the rocky ford
  }

  private buildPlazaDeSanchoGarcia(): void {
    // Arcaded casonas framing the north and west edges of the plaza (keeping south/camera view clear!)
    buildCasona(this.group, this.materials, this.colliders, this.lanterns, -12, -29, 17, 7.5, 7.6, 0, true);
    buildCasona(this.group, this.materials, this.colliders, this.lanterns, 10, -29, 14, 7.5, 7.2, 0, true);
    buildCasona(this.group, this.materials, this.colliders, this.lanterns, -33, -2, 16, 7.5, 7.4, Math.PI * 0.5, true);
    buildCasona(this.group, this.materials, this.colliders, this.lanterns, -32, 16, 13, 7.0, 6.8, Math.PI * 0.5, false);

    // East side noble houses (south-facing open gap to Santa Cecilia)
    buildCasona(this.group, this.materials, this.colliders, this.lanterns, 33, 6, 14, 7.5, 7.2, -Math.PI * 0.5, true);
    buildCasona(this.group, this.materials, this.colliders, this.lanterns, 33, 21, 11, 6.8, 6.6, -Math.PI * 0.5, false);

    // Four wrought-iron plaza lanterns
    createLantern(this.group, this.materials, this.lanterns, -11, -9, 4.0, 12, 22);
    createLantern(this.group, this.materials, this.lanterns, 11, -9, 4.0, 12, 22);
    createLantern(this.group, this.materials, this.lanterns, -11, 10, 4.0, 11, 21);
    createLantern(this.group, this.materials, this.lanterns, 11, 10, 4.0, 11, 21);
  }

  private buildBeechForestAndRocks(): void {
    // Instanced beech trees (hayas) framing the outskirts & Camino de Lunada
    const trunkPositions: { x: number; z: number; s: number; rot: number }[] = [];
    const rockPositions: { x: number; z: number; s: number; rot: number }[] = [];

    const rng = (() => {
      let seed = 1006;
      return () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
    })();

    const isClearZone = (x: number, z: number): boolean => {
      // Keep town core, river, roads, bridge, and rocky ford free of trees
      if (Math.abs(x) < 44 && z > -38 && z < 32) return true;
      if (z > 31 && z < 49) return true; // Río Trueba band
      if (x > 16 && x < 54 && z > -50 && z < -8) return true; // Santa Cecilia
      if (x > -66 && x < -26 && z > -54 && z < -6) return true; // Chiloeches + Velasco
      if (Math.abs(x - 16) < 10 && z > 20) return true; // Bridge road
      if (Math.abs(x) < 8 && z < -18) return true; // North Lunada road
      if (Math.abs(x + 46) < 9 && z > 10 && z < 65) return true; // Western ford path
      return false;
    };

    for (let i = 0; i < 240; i++) {
      const x = (rng() - 0.5) * 204;
      const z = (rng() - 0.5) * 204;
      if (isClearZone(x, z)) continue;
      // Avoid clustering in direct playable plaza border
      if (Math.hypot(x, z) < 52 && z < 30) continue;
      trunkPositions.push({ x, z, s: 0.8 + rng() * 0.7, rot: rng() * Math.PI * 2 });
    }

    for (let i = 0; i < 85; i++) {
      const x = (rng() - 0.5) * 196;
      const z = (rng() - 0.5) * 196;
      if (isClearZone(x, z)) continue;
      rockPositions.push({ x, z, s: 0.7 + rng() * 1.4, rot: rng() * Math.PI * 2 });
    }

    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.48, 5.2, 7);
    const trunkMesh = new THREE.InstancedMesh(trunkGeo, this.materials.treeTrunk, trunkPositions.length);
    trunkMesh.castShadow = true;
    trunkMesh.receiveShadow = true;

    const canopyGeo = new THREE.DodecahedronGeometry(2.8, 1);
    const canopyMesh = new THREE.InstancedMesh(canopyGeo, this.materials.beechFoliage, trunkPositions.length);
    canopyMesh.castShadow = true;

    const dummy = new THREE.Object3D();
    trunkPositions.forEach((t, i) => {
      dummy.position.set(t.x, 2.5 * t.s, t.z);
      dummy.rotation.set(0, t.rot, 0);
      dummy.scale.set(t.s, t.s, t.s);
      dummy.updateMatrix();
      trunkMesh.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, 5.9 * t.s, t.z);
      dummy.scale.set(t.s * 1.05, t.s * 0.88, t.s * 1.05);
      dummy.updateMatrix();
      canopyMesh.setMatrixAt(i, dummy.matrix);

      // Soft trunk collider
      if (Math.hypot(t.x, t.z) < 96) {
        addBoxCollider(this.colliders, t.x, t.z, 1.15 * t.s, 1.15 * t.s);
      }
    });
    trunkMesh.instanceMatrix.needsUpdate = true;
    canopyMesh.instanceMatrix.needsUpdate = true;
    this.group.add(trunkMesh);
    this.group.add(canopyMesh);

    const rockGeo = new THREE.DodecahedronGeometry(1.15, 0);
    const rockMesh = new THREE.InstancedMesh(rockGeo, this.materials.mossStone, rockPositions.length);
    rockMesh.castShadow = true;
    rockMesh.receiveShadow = true;
    rockPositions.forEach((r, i) => {
      dummy.position.set(r.x, 0.35 * r.s, r.z);
      dummy.rotation.set(r.rot * 0.3, r.rot, 0);
      dummy.scale.set(r.s * 1.2, r.s * 0.65, r.s);
      dummy.updateMatrix();
      rockMesh.setMatrixAt(i, dummy.matrix);
    });
    rockMesh.instanceMatrix.needsUpdate = true;
    this.group.add(rockMesh);
  }

  private buildRelicAltars(): void {
    // 3 glowing medieval stone altars tucked in scenic spots (Chiloeches alley, Lunada road, south bank)
    const coords = [
      { x: -42, z: -26 },
      { x: 0, z: -64 },
      { x: 34, z: 62 },
    ];
    for (const c of coords) {
      const g = new THREE.Group();
      g.position.set(c.x, 0, c.z);

      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.15, 1.35, 6), this.materials.ashlar);
      ped.position.y = 0.68;
      ped.castShadow = true;
      g.add(ped);

      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42, 0),
        new THREE.MeshBasicMaterial({ color: 0xffd06a })
      );
      orb.position.y = 1.9;
      orb.name = 'orb';
      g.add(orb);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.8, 2.2, 24),
        new THREE.MeshBasicMaterial({
          color: 0xf4bd55,
          transparent: true,
          opacity: 0.65,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      ring.rotation.x = -Math.PI * 0.5;
      ring.position.y = 0.05;
      g.add(ring);

      this.group.add(g);
      this.altars.push({ x: c.x, z: c.z, used: false, mesh: g, ring });
      this.lanterns.push({ x: c.x, y: 2.1, z: c.z, color: 0xffc65a, intensity: 9.5, distance: 16 });
    }
  }

  public isInSantaCeciliaAtrium(x: number, z: number): boolean {
    const dx = x - this.atriumCenter.x;
    const dz = z - this.atriumCenter.y;
    return dx * dx + dz * dz <= this.atriumRadius * this.atriumRadius;
  }

  public getCurrentZone(x: number, z: number): ZoneInfo {
    if (this.isInSantaCeciliaAtrium(x, z) || (x > 16 && z < -8 && z > -56 && x < 58)) {
      return this.landmarks[1];
    }
    if (x < -28 && z < -24) return this.landmarks[2];
    if (x < -36 && z >= -24 && z < 4) return this.landmarks[3];
    if (z > 28 && z < 52) return this.landmarks[4];
    if (Math.abs(x) < 34 && Math.abs(z) < 28) return this.landmarks[0];
    return this.landmarks[5];
  }

  public resolveCollisions(
    x: number,
    z: number,
    radius: number,
    flying = false
  ): { x: number; z: number } {
    let rx = Math.max(-WORLD_HALF, Math.min(WORLD_HALF, x));
    let rz = Math.max(-WORLD_HALF, Math.min(WORLD_HALF, z));
    if (flying) return { x: rx, z: rz };

    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      const closestX = Math.max(c.minX, Math.min(rx, c.maxX));
      const closestZ = Math.max(c.minZ, Math.min(rz, c.maxZ));
      const dx = rx - closestX;
      const dz = rz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 0.00001) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          rx += (dx / dist) * push;
          rz += (dz / dist) * push;
        } else {
          // Inside box: push out along nearest edge
          const dLeft = Math.abs(rx - c.minX);
          const dRight = Math.abs(c.maxX - rx);
          const dTop = Math.abs(rz - c.minZ);
          const dBottom = Math.abs(c.maxZ - rz);
          const minEdge = Math.min(dLeft, dRight, dTop, dBottom);
          if (minEdge === dLeft) rx = c.minX - radius;
          else if (minEdge === dRight) rx = c.maxX + radius;
          else if (minEdge === dTop) rz = c.minZ - radius;
          else rz = c.maxZ + radius;
        }
      }
    }
    return { x: rx, z: rz };
  }

  public update(elapsed: number): void {
    // Animate Río Trueba flowing texture
    if (this.waterMat.normalMap) {
      this.waterMat.normalMap.offset.x = (elapsed * 0.08) % 1;
      this.waterMat.normalMap.offset.y = (elapsed * 0.015) % 1;
    }

    // Subtle pulse on Santa Cecilia defensive atrium ring
    const ringMat = this.auraRing.material as THREE.MeshBasicMaterial;
    ringMat.opacity = 0.34 + Math.sin(elapsed * 2.1) * 0.14;

    // Bob active altar orbs
    for (const a of this.altars) {
      if (a.used) continue;
      const orb = a.mesh.getObjectByName('orb');
      if (orb) {
        orb.rotation.y = elapsed * 1.4;
        orb.position.y = 1.9 + Math.sin(elapsed * 2.6) * 0.18;
      }
      const rMat = a.ring.material as THREE.MeshBasicMaterial;
      rMat.opacity = 0.42 + Math.sin(elapsed * 3.0) * 0.2;
    }
  }
}
