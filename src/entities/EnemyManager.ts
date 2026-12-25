// Pooled EnemyManager with InstancedMesh silhouettes, SpatialHash crowd separation, elite variants, boar charges, and Boss telegraphed attacks.

import * as THREE from 'three';
import { ENEMY_DEFS, type EnemyArchetype } from '../data/enemies';
import { SpatialHash } from '../engine/SpatialHash';
import type { EspinosaMap } from '../world/EspinosaMap';

export const MAX_ENEMIES = 320;

export interface EnemyHitCallback {
  (x: number, z: number, amount: number, isCrit: boolean, killed: boolean, archetype: EnemyArchetype, isElite: boolean): void;
}

export interface BossHazard {
  kind: 'nova' | 'line';
  x: number;
  z: number;
  dirX: number;
  dirZ: number;
  radius: number;
  timer: number;
  maxTimer: number;
  mesh: THREE.Mesh;
}

export class EnemyManager {
  public readonly active = new Uint8Array(MAX_ENEMIES);
  public readonly archetype: EnemyArchetype[] = new Array(MAX_ENEMIES).fill('lobo');
  public readonly px = new Float32Array(MAX_ENEMIES);
  public readonly pz = new Float32Array(MAX_ENEMIES);
  public readonly hp = new Float32Array(MAX_ENEMIES);
  public readonly maxHp = new Float32Array(MAX_ENEMIES);
  public readonly speed = new Float32Array(MAX_ENEMIES);
  public readonly radius = new Float32Array(MAX_ENEMIES);
  public readonly damage = new Float32Array(MAX_ENEMIES);
  public readonly isElite = new Uint8Array(MAX_ENEMIES);
  public readonly stunTimer = new Float32Array(MAX_ENEMIES);
  public readonly slowTimer = new Float32Array(MAX_ENEMIES);
  public readonly flashTimer = new Float32Array(MAX_ENEMIES);
  public readonly knockX = new Float32Array(MAX_ENEMIES);
  public readonly knockZ = new Float32Array(MAX_ENEMIES);
  public readonly chargeTimer = new Float32Array(MAX_ENEMIES);
  public readonly chargeDirX = new Float32Array(MAX_ENEMIES);
  public readonly chargeDirZ = new Float32Array(MAX_ENEMIES);
  public readonly animPhase = new Float32Array(MAX_ENEMIES);

  public readonly spatialHash: SpatialHash;
  public activeCount = 0;
  public bossIndex = -1;
  public bossName = '';
  public bossHp = 0;
  public bossMaxHp = 1;
  public readonly bossHazards: BossHazard[] = [];

  private readonly bodyMesh: THREE.InstancedMesh;
  private readonly eyeMesh: THREE.InstancedMesh;
  private readonly wingMesh: THREE.InstancedMesh;
  private readonly bossMesh: THREE.Group;
  private readonly hazardGroup = new THREE.Group();
  private readonly dummy = new THREE.Object3D();
  private readonly tmpColor = new THREE.Color();
  private readonly neighborBuf = new Int32Array(48);
  private bossAttackTimer = 3.2;

  constructor(scene: THREE.Scene) {
    this.spatialHash = new SpatialHash(240, 4.0, MAX_ENEMIES);

    // Core dark silhouette capsule/cone body instanced across all regular enemies
    const bodyGeo = new THREE.CylinderGeometry(0.32, 0.56, 1.38, 7);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.65,
      metalness: 0.25,
    });
    this.bodyMesh = new THREE.InstancedMesh(bodyGeo, bodyMat, MAX_ENEMIES);
    this.bodyMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.bodyMesh.frustumCulled = false;

    // Glowing menacing eyes / crest
    const eyeGeo = new THREE.BoxGeometry(0.46, 0.14, 0.26);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.eyeMesh = new THREE.InstancedMesh(eyeGeo, eyeMat, MAX_ENEMIES);
    this.eyeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.eyeMesh.frustumCulled = false;

    // Wings / horns / pauldrons accent for bats, wolves, knights & wraiths
    const wingGeo = new THREE.BoxGeometry(1.45, 0.14, 0.42);
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.55,
      metalness: 0.35,
    });
    this.wingMesh = new THREE.InstancedMesh(wingGeo, wingMat, MAX_ENEMIES);
    this.wingMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.wingMesh.frustumCulled = false;

    for (let i = 0; i < MAX_ENEMIES; i++) {
      this.dummy.scale.set(0, 0, 0);
      this.dummy.updateMatrix();
      this.bodyMesh.setMatrixAt(i, this.dummy.matrix);
      this.eyeMesh.setMatrixAt(i, this.dummy.matrix);
      this.wingMesh.setMatrixAt(i, this.dummy.matrix);
      this.bodyMesh.setColorAt(i, this.tmpColor.setHex(0x333333));
      this.eyeMesh.setColorAt(i, this.tmpColor.setHex(0xffcc66));
      this.wingMesh.setColorAt(i, this.tmpColor.setHex(0x222222));
    }

    scene.add(this.bodyMesh);
    scene.add(this.eyeMesh);
    scene.add(this.wingMesh);

    // Imposing composite Boss mesh (El Señor de la Niebla de Lunada / Mini-boss)
    this.bossMesh = this.buildBossComposite();
    this.bossMesh.visible = false;
    scene.add(this.bossMesh);
    scene.add(this.hazardGroup);
  }

  private buildBossComposite(): THREE.Group {
    const g = new THREE.Group();
    const robeMat = new THREE.MeshStandardMaterial({ color: 0x1a222d, roughness: 0.5, metalness: 0.4 });
    const armorMat = new THREE.MeshStandardMaterial({ color: 0x627080, roughness: 0.3, metalness: 0.85 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });

    const robe = new THREE.Mesh(new THREE.ConeGeometry(1.45, 3.6, 8), robeMat);
    robe.position.y = 1.85;
    robe.castShadow = true;
    g.add(robe);

    const chest = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.5, 1.15), armorMat);
    chest.position.y = 2.85;
    chest.castShadow = true;
    g.add(chest);

    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), armorMat);
    head.position.y = 4.1;
    g.add(head);

    // Antlers / crown of Lunada
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.85, 5), armorMat);
      horn.position.set(side * 0.72, 4.95, 0);
      horn.rotation.z = -side * 0.48;
      g.add(horn);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 6), glowMat);
      eye.position.set(side * 0.25, 4.12, 0.58);
      g.add(eye);
    }

    const aura = new THREE.Mesh(
      new THREE.RingGeometry(1.8, 2.35, 32),
      new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    aura.rotation.x = -Math.PI * 0.5;
    aura.position.y = 0.08;
    aura.name = 'aura';
    g.add(aura);

    return g;
  }

  public clear(): void {
    this.active.fill(0);
    this.activeCount = 0;
    this.bossIndex = -1;
    this.bossName = '';
    this.bossHp = 0;
    this.bossMesh.visible = false;
    this.clearHazards();
    this.spatialHash.clear();
    this.dummy.scale.set(0, 0, 0);
    this.dummy.updateMatrix();
    for (let i = 0; i < MAX_ENEMIES; i++) {
      this.bodyMesh.setMatrixAt(i, this.dummy.matrix);
      this.eyeMesh.setMatrixAt(i, this.dummy.matrix);
      this.wingMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.bodyMesh.instanceMatrix.needsUpdate = true;
    this.eyeMesh.instanceMatrix.needsUpdate = true;
    this.wingMesh.instanceMatrix.needsUpdate = true;
  }

  private clearHazards(): void {
    for (const h of this.bossHazards) this.hazardGroup.remove(h.mesh);
    this.bossHazards.length = 0;
  }

  public spawn(type: EnemyArchetype, x: number, z: number, hpMult = 1.0, elite = false): number {
    let slot = -1;
    for (let i = 0; i < MAX_ENEMIES; i++) {
      if (!this.active[i]) {
        slot = i;
        break;
      }
    }
    if (slot === -1) return -1;

    const def = ENEMY_DEFS[type];
    const eliteScale = elite ? 2.4 : 1.0;
    this.active[slot] = 1;
    this.archetype[slot] = type;
    this.px[slot] = x;
    this.pz[slot] = z;
    this.maxHp[slot] = Math.round(def.hp * hpMult * eliteScale);
    this.hp[slot] = this.maxHp[slot];
    this.speed[slot] = def.speed * (elite ? 1.12 : 1.0);
    this.radius[slot] = def.radius * (elite ? 1.3 : 1.0);
    this.damage[slot] = Math.round(def.damage * (elite ? 1.35 : 1.0) * (0.85 + Math.min(0.9, (hpMult - 1) * 0.2)));
    this.isElite[slot] = elite ? 1 : 0;
    this.stunTimer[slot] = 0;
    this.slowTimer[slot] = 0;
    this.flashTimer[slot] = 0;
    this.knockX[slot] = 0;
    this.knockZ[slot] = 0;
    this.chargeTimer[slot] = type === 'jabali' ? 2.4 + Math.random() * 1.5 : 0;
    this.animPhase[slot] = Math.random() * Math.PI * 2;
    this.activeCount += 1;

    if (type === 'miniboss' || type === 'boss_lunada') {
      this.bossIndex = slot;
      this.bossName = def.name;
      this.bossMaxHp = this.maxHp[slot];
      this.bossHp = this.hp[slot];
      this.bossMesh.visible = true;
      const s = type === 'boss_lunada' ? 1.32 : 0.92;
      this.bossMesh.scale.setScalar(s);
      this.bossAttackTimer = 2.6;
      const aura = this.bossMesh.getObjectByName('aura') as THREE.Mesh | undefined;
      if (aura) {
        (aura.material as THREE.MeshBasicMaterial).color.setHex(type === 'boss_lunada' ? 0x7dd3fc : 0xffa73b);
      }
    }

    this.bodyMesh.setColorAt(slot, this.tmpColor.setHex(elite ? 0xb58a38 : def.color));
    this.eyeMesh.setColorAt(slot, this.tmpColor.setHex(elite ? 0xffffff : def.eyeColor));
    this.wingMesh.setColorAt(slot, this.tmpColor.setHex(elite ? 0xf59e0b : def.color));
    if (this.bodyMesh.instanceColor) this.bodyMesh.instanceColor.needsUpdate = true;
    if (this.eyeMesh.instanceColor) this.eyeMesh.instanceColor.needsUpdate = true;
    if (this.wingMesh.instanceColor) this.wingMesh.instanceColor.needsUpdate = true;

    return slot;
  }

  public damageEnemy(
    idx: number,
    amount: number,
    isCrit: boolean,
    knockX: number,
    knockZ: number,
    stunSec: number,
    slowSec: number,
    onHit: EnemyHitCallback
  ): void {
    if (!this.active[idx]) return;
    const type = this.archetype[idx];
    const isBoss = type === 'miniboss' || type === 'boss_lunada';
    this.hp[idx] -= amount;
    this.flashTimer[idx] = 0.11;
    const kbResist = isBoss ? 0.15 : type === 'caballero' ? 0.45 : 1.0;
    this.knockX[idx] += knockX * kbResist;
    this.knockZ[idx] += knockZ * kbResist;
    if (stunSec > 0 && !isBoss) this.stunTimer[idx] = Math.max(this.stunTimer[idx], stunSec);
    if (slowSec > 0) this.slowTimer[idx] = Math.max(this.slowTimer[idx], slowSec);

    if (idx === this.bossIndex) {
      this.bossHp = Math.max(0, this.hp[idx]);
    }

    if (this.hp[idx] <= 0) {
      this.active[idx] = 0;
      this.activeCount = Math.max(0, this.activeCount - 1);
      if (idx === this.bossIndex) {
        this.bossIndex = -1;
        this.bossName = '';
        this.bossHp = 0;
        this.bossMesh.visible = false;
        this.clearHazards();
      }
      this.dummy.scale.set(0, 0, 0);
      this.dummy.updateMatrix();
      this.bodyMesh.setMatrixAt(idx, this.dummy.matrix);
      this.eyeMesh.setMatrixAt(idx, this.dummy.matrix);
      this.wingMesh.setMatrixAt(idx, this.dummy.matrix);
      onHit(this.px[idx], this.pz[idx], Math.round(amount), isCrit, true, type, this.isElite[idx] === 1);
    } else {
      onHit(this.px[idx], this.pz[idx], Math.round(amount), isCrit, false, type, this.isElite[idx] === 1);
    }
  }

  public findNearest(x: number, z: number, maxRange: number): number {
    const count = this.spatialHash.queryInto(x, z, maxRange, this.neighborBuf);
    let bestIdx = -1;
    let bestDistSq = maxRange * maxRange;
    for (let i = 0; i < count; i++) {
      const idx = this.neighborBuf[i];
      if (!this.active[idx]) continue;
      const dx = this.px[idx] - x;
      const dz = this.pz[idx] - z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = idx;
      }
    }
    if (bestIdx !== -1) return bestIdx;

    // Fallback scan for wide range queries (crossbow / boss far away)
    for (let i = 0; i < MAX_ENEMIES; i++) {
      if (!this.active[i]) continue;
      const dx = this.px[i] - x;
      const dz = this.pz[i] - z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  public killAllNonBoss(onHit: EnemyHitCallback): void {
    for (let i = 0; i < MAX_ENEMIES; i++) {
      if (!this.active[i]) continue;
      const t = this.archetype[i];
      if (t === 'miniboss' || t === 'boss_lunada') {
        this.damageEnemy(i, 160, true, 0, 0, 0, 0, onHit);
      } else {
        this.damageEnemy(i, 99999, true, 0, 0, 0, 0, onHit);
      }
    }
  }

  private spawnBossHazard(bx: number, bz: number, playerX: number, playerZ: number, isFinal: boolean): void {
    if (this.bossHazards.length >= 4) return;
    if (Math.random() < 0.55 || !isFinal) {
      // Telegraphed frost/fog nova ring
      const radius = isFinal ? 6.2 : 4.8;
      const mesh = new THREE.Mesh(
        new THREE.RingGeometry(0.4, radius, 32),
        new THREE.MeshBasicMaterial({
          color: isFinal ? 0x7dd3fc : 0xf97316,
          transparent: true,
          opacity: 0.35,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      mesh.rotation.x = -Math.PI * 0.5;
      mesh.position.set(playerX, 0.08, playerZ);
      this.hazardGroup.add(mesh);
      this.bossHazards.push({
        kind: 'nova',
        x: playerX,
        z: playerZ,
        dirX: 0,
        dirZ: 0,
        radius,
        timer: 1.45,
        maxTimer: 1.45,
        mesh,
      });
    } else {
      // Telegraphed line of frost from boss toward player
      const dx = playerX - bx;
      const dz = playerZ - bz;
      const dist = Math.max(0.1, Math.hypot(dx, dz));
      const nx = dx / dist;
      const nz = dz / dist;
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.8, 18),
        new THREE.MeshBasicMaterial({
          color: 0x7dd3fc,
          transparent: true,
          opacity: 0.34,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      mesh.rotation.x = -Math.PI * 0.5;
      mesh.rotation.z = -Math.atan2(nx, nz);
      mesh.position.set(bx + nx * 9, 0.08, bz + nz * 9);
      this.hazardGroup.add(mesh);
      this.bossHazards.push({
        kind: 'line',
        x: bx,
        z: bz,
        dirX: nx,
        dirZ: nz,
        radius: 1.8,
        timer: 1.35,
        maxTimer: 1.35,
        mesh,
      });
    }
  }

  public update(
    dt: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    playerRadius: number,
    map: EspinosaMap,
    onPlayerContact: (damage: number) => void,
    onSummonWolves: (x: number, z: number) => void
  ): void {
    // Rebuild spatial hash with zero allocations
    this.spatialHash.clear();
    for (let i = 0; i < MAX_ENEMIES; i++) {
      if (this.active[i]) {
        this.spatialHash.insert(i, this.px[i], this.pz[i]);
      }
    }

    let colorDirty = false;
    for (let i = 0; i < MAX_ENEMIES; i++) {
      if (!this.active[i]) continue;

      const type = this.archetype[i];
      const def = ENEMY_DEFS[type];
      const isBoss = type === 'miniboss' || type === 'boss_lunada';

      if (this.flashTimer[i] > 0) {
        this.flashTimer[i] -= dt;
        if (this.flashTimer[i] <= 0) {
          this.bodyMesh.setColorAt(i, this.tmpColor.setHex(this.isElite[i] ? 0xb58a38 : def.color));
          colorDirty = true;
        } else {
          this.bodyMesh.setColorAt(i, this.tmpColor.setHex(0xffffff));
          colorDirty = true;
        }
      }

      if (this.slowTimer[i] > 0) this.slowTimer[i] -= dt;

      let vx = 0;
      let vz = 0;
      const dx = playerX - this.px[i];
      const dz = playerZ - this.pz[i];
      const dist = Math.max(0.01, Math.hypot(dx, dz));
      const nx = dx / dist;
      const nz = dz / dist;

      if (this.stunTimer[i] > 0) {
        this.stunTimer[i] -= dt;
      } else {
        const spdMult = this.slowTimer[i] > 0 ? 0.55 : 1.0;
        let moveSpd = this.speed[i] * spdMult;

        if (type === 'jabali') {
          this.chargeTimer[i] -= dt;
          if (this.chargeTimer[i] <= 0 && this.chargeTimer[i] > -0.75) {
            // Telegraph & charge in a straight line
            if (Math.abs(this.chargeTimer[i] + dt) > 0 && this.chargeTimer[i] + dt > 0) {
              this.chargeDirX[i] = nx;
              this.chargeDirZ[i] = nz;
            }
            vx = this.chargeDirX[i] * moveSpd * 3.1;
            vz = this.chargeDirZ[i] * moveSpd * 3.1;
          } else if (this.chargeTimer[i] <= -0.75) {
            this.chargeTimer[i] = 3.2 + Math.random() * 1.2;
          } else {
            vx = nx * moveSpd;
            vz = nz * moveSpd;
          }
        } else {
          vx = nx * moveSpd;
          vz = nz * moveSpd;
        }
      }

      // Soft separation against neighbors via spatial hash
      if (!isBoss) {
        const nCount = this.spatialHash.queryInto(this.px[i], this.pz[i], this.radius[i] * 2.1, this.neighborBuf);
        let sepX = 0;
        let sepZ = 0;
        for (let k = 0; k < nCount; k++) {
          const j = this.neighborBuf[k];
          if (j === i || !this.active[j]) continue;
          const sx = this.px[i] - this.px[j];
          const sz = this.pz[i] - this.pz[j];
          const minSep = this.radius[i] + this.radius[j];
          const sdSq = sx * sx + sz * sz;
          if (sdSq > 0.0001 && sdSq < minSep * minSep) {
            const sd = Math.sqrt(sdSq);
            const push = (minSep - sd) * 3.8;
            sepX += (sx / sd) * push;
            sepZ += (sz / sd) * push;
          }
        }
        vx += sepX;
        vz += sepZ;
      }

      // Knockback decay
      vx += this.knockX[i];
      vz += this.knockZ[i];
      const decay = Math.exp(-dt * 9);
      this.knockX[i] *= decay;
      this.knockZ[i] *= decay;

      const resolved = map.resolveCollisions(
        this.px[i] + vx * dt,
        this.pz[i] + vz * dt,
        this.radius[i],
        def.flying
      );
      this.px[i] = resolved.x;
      this.pz[i] = resolved.z;

      // Contact damage check
      const cdx = playerX - this.px[i];
      const cdz = playerZ - this.pz[i];
      const hitRad = playerRadius + this.radius[i] * 0.85;
      if (cdx * cdx + cdz * cdz <= hitRad * hitRad) {
        onPlayerContact(this.damage[i]);
      }

      // Update boss composite mesh + telegraphed attacks
      if (isBoss) {
        this.bossMesh.position.set(this.px[i], Math.sin(elapsed * 2.5) * 0.16, this.pz[i]);
        this.bossMesh.rotation.y = Math.atan2(nx, nz);
        this.dummy.scale.set(0, 0, 0);
        this.dummy.updateMatrix();
        this.bodyMesh.setMatrixAt(i, this.dummy.matrix);
        this.eyeMesh.setMatrixAt(i, this.dummy.matrix);
        this.wingMesh.setMatrixAt(i, this.dummy.matrix);

        this.bossAttackTimer -= dt;
        if (this.bossAttackTimer <= 0) {
          this.bossAttackTimer = type === 'boss_lunada' ? 3.2 : 4.6;
          this.spawnBossHazard(this.px[i], this.pz[i], playerX, playerZ, type === 'boss_lunada');
          if (type === 'boss_lunada' && Math.random() < 0.45) {
            onSummonWolves(this.px[i], this.pz[i]);
          }
        }
        continue;
      }

      // Regular instanced silhouette transforms
      const s = def.scale * (this.isElite[i] ? 1.28 : 1.0);
      const bob = def.flying
        ? 1.5 + Math.sin(elapsed * 8.5 + this.animPhase[i]) * 0.32
        : 0.68 * s + Math.abs(Math.sin(elapsed * 7.2 + this.animPhase[i])) * 0.12;
      const yaw = Math.atan2(nx, nz);

      this.dummy.position.set(this.px[i], bob, this.pz[i]);
      this.dummy.rotation.set(type === 'lobo' || type === 'jabali' ? 0.55 : 0, yaw, 0);
      this.dummy.scale.set(s * (type === 'caballero' ? 1.1 : 0.92), s * (type === 'lobo' ? 0.72 : 1.05), s * 0.95);
      this.dummy.updateMatrix();
      this.bodyMesh.setMatrixAt(i, this.dummy.matrix);

      // Eyes oriented toward player
      this.dummy.position.set(this.px[i] + nx * 0.32 * s, bob + 0.34 * s, this.pz[i] + nz * 0.32 * s);
      this.dummy.rotation.set(0, yaw, 0);
      this.dummy.scale.set(s * 0.9, s * 0.85, s * 0.8);
      this.dummy.updateMatrix();
      this.eyeMesh.setMatrixAt(i, this.dummy.matrix);

      // Wings / shoulders / pauldrons
      const hasWings = type === 'murcielago' || type === 'espectro' || type === 'caballero';
      if (hasWings) {
        const flap = type === 'murcielago' ? Math.sin(elapsed * 18 + this.animPhase[i]) * 0.55 : 0;
        this.dummy.position.set(this.px[i], bob + (type === 'caballero' ? 0.35 * s : 0.12), this.pz[i]);
        this.dummy.rotation.set(0, yaw, flap);
        this.dummy.scale.set(s * (type === 'murcielago' ? 1.25 : 0.95), s, s);
        this.dummy.updateMatrix();
        this.wingMesh.setMatrixAt(i, this.dummy.matrix);
      } else {
        this.dummy.scale.set(0, 0, 0);
        this.dummy.updateMatrix();
        this.wingMesh.setMatrixAt(i, this.dummy.matrix);
      }
    }

    // Update telegraphed boss hazards
    for (let h = this.bossHazards.length - 1; h >= 0; h--) {
      const haz = this.bossHazards[h];
      haz.timer -= dt;
      const pct = 1 - Math.max(0, haz.timer / haz.maxTimer);
      (haz.mesh.material as THREE.MeshBasicMaterial).opacity = 0.2 + pct * 0.65;
      if (haz.timer <= 0) {
        // Trigger damage if player stands inside telegraphed zone
        if (haz.kind === 'nova') {
          const d = Math.hypot(playerX - haz.x, playerZ - haz.z);
          if (d <= haz.radius) onPlayerContact(28);
        } else {
          const relX = playerX - haz.x;
          const relZ = playerZ - haz.z;
          const proj = relX * haz.dirX + relZ * haz.dirZ;
          if (proj >= 0 && proj <= 18) {
            const perp = Math.abs(relX * -haz.dirZ + relZ * haz.dirX);
            if (perp <= 1.7) onPlayerContact(32);
          }
        }
        this.hazardGroup.remove(haz.mesh);
        this.bossHazards.splice(h, 1);
      }
    }

    this.bodyMesh.instanceMatrix.needsUpdate = true;
    this.eyeMesh.instanceMatrix.needsUpdate = true;
    this.wingMesh.instanceMatrix.needsUpdate = true;
    if (colorDirty && this.bodyMesh.instanceColor) {
      this.bodyMesh.instanceColor.needsUpdate = true;
    }
  }
}
