// Complete weapon system implementing all 8 unique weapons + 8 legendary evolutions with pooled 3D VFX.

import * as THREE from 'three';
import { getWeaponDef } from '../data/weapons';
import type { SoundEngine } from '../audio/SoundEngine';
import type { EnemyHitCallback, EnemyManager } from '../entities/EnemyManager';
import type { Player } from '../entities/Player';
import type { ParticleManager } from '../entities/ParticleManager';
import type { BreakableManager } from '../entities/BreakableManager';
import type { PickupKind } from '../entities/PickupManager';

export interface ActiveWeapon {
  id: string;
  level: number;
  evolved: boolean;
  cooldown: number;
}

interface Projectile {
  kind: 'honda' | 'ballesta';
  x: number;
  z: number;
  vx: number;
  vz: number;
  damage: number;
  life: number;
  pierce: number;
  bounces: number;
  hitSet: Set<number>;
  mesh: THREE.Mesh;
}

interface HazardPool {
  kind: 'esporas';
  x: number;
  z: number;
  radius: number;
  damage: number;
  life: number;
  tickTimer: number;
  evolved: boolean;
  mesh: THREE.Mesh;
}

interface ExpandingRing {
  x: number;
  z: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  mesh: THREE.Mesh;
}

export class WeaponSystem {
  public readonly weapons: ActiveWeapon[] = [];
  public readonly passives: Record<string, number> = {};

  private readonly vfxGroup = new THREE.Group();
  private readonly projectiles: Projectile[] = [];
  private readonly pools: HazardPool[] = [];
  private readonly rings: ExpandingRing[] = [];
  private readonly shieldMeshes: THREE.Mesh[] = [];
  private readonly farolRing: THREE.Mesh;
  private readonly slashArc: THREE.Mesh;
  private readonly lightningBolt: THREE.Mesh;

  private slashTimer = 0;
  private lightningTimer = 0;
  private shieldAngle = 0;
  private shieldHitCooldown = 0;
  private readonly queryBuf = new Int32Array(128);

  public lightningFlashX = 0;
  public lightningFlashZ = 0;
  public lightningFlashIntensity = 0;

  constructor(scene: THREE.Scene) {
    scene.add(this.vfxGroup);

    // Persistent Farol de Aceite Real fire aura ring
    this.farolRing = new THREE.Mesh(
      new THREE.RingGeometry(0.1, 1.0, 36),
      new THREE.MeshBasicMaterial({
        color: 0xff8c2b,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.farolRing.rotation.x = -Math.PI * 0.5;
    this.farolRing.position.y = 0.08;
    this.farolRing.visible = false;
    this.vfxGroup.add(this.farolRing);

    // Halberd frontal slash arc
    this.slashArc = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 3.8, 22, 1, -0.95, 1.9),
      new THREE.MeshBasicMaterial({
        color: 0xe2e8f0,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.slashArc.rotation.x = -Math.PI * 0.5;
    this.slashArc.position.y = 1.1;
    this.slashArc.visible = false;
    this.vfxGroup.add(this.slashArc);

    // Vertical lightning bolt mesh
    this.lightningBolt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.75, 22, 6),
      new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.lightningBolt.visible = false;
    this.vfxGroup.add(this.lightningBolt);

    // Up to 6 orbital shields for Escudo de Sancho García
    const shieldGeo = new THREE.BoxGeometry(0.75, 1.05, 0.18);
    const shieldMat = new THREE.MeshStandardMaterial({
      color: 0xd9a84e,
      emissive: new THREE.Color(0x6b4b16),
      emissiveIntensity: 0.65,
      metalness: 0.85,
      roughness: 0.25,
    });
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Mesh(shieldGeo, shieldMat);
      s.visible = false;
      this.vfxGroup.add(s);
      this.shieldMeshes.push(s);
    }
  }

  public clear(): void {
    this.weapons.length = 0;
    for (const k of Object.keys(this.passives)) delete this.passives[k];
    for (const p of this.projectiles) this.vfxGroup.remove(p.mesh);
    this.projectiles.length = 0;
    for (const h of this.pools) this.vfxGroup.remove(h.mesh);
    this.pools.length = 0;
    for (const r of this.rings) this.vfxGroup.remove(r.mesh);
    this.rings.length = 0;
    for (const s of this.shieldMeshes) s.visible = false;
    this.farolRing.visible = false;
    this.slashArc.visible = false;
    this.lightningBolt.visible = false;
    this.lightningFlashIntensity = 0;
  }

  public addOrUpgradeWeapon(id: string): void {
    const existing = this.weapons.find((w) => w.id === id);
    if (existing) {
      const def = getWeaponDef(id);
      existing.level = Math.min(def.maxLevel, existing.level + 1);
    } else if (this.weapons.length < 6) {
      this.weapons.push({ id, level: 1, evolved: false, cooldown: 0.15 });
    }
  }

  public addOrUpgradePassive(id: string): void {
    this.passives[id] = Math.min(5, (this.passives[id] ?? 0) + 1);
  }

  public getEvolvableWeapon(): ActiveWeapon | null {
    for (const w of this.weapons) {
      if (w.evolved) continue;
      const def = getWeaponDef(w.id);
      if (w.level >= def.maxLevel && (this.passives[def.passiveId] ?? 0) >= 1) {
        return w;
      }
    }
    return null;
  }

  public evolveWeapon(id: string): boolean {
    const w = this.weapons.find((item) => item.id === id);
    if (!w || w.evolved) return false;
    w.evolved = true;
    return true;
  }

  private spawnRing(x: number, z: number, maxRadius: number, color: number, duration = 0.42): void {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.72, 1.0, 32),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    mesh.rotation.x = -Math.PI * 0.5;
    mesh.position.set(x, 0.16, z);
    mesh.scale.setScalar(0.3);
    this.vfxGroup.add(mesh);
    this.rings.push({ x, z, radius: 0.3, maxRadius, life: duration, maxLife: duration, mesh });
  }

  private rollCrit(baseDmg: number, critChance: number): { dmg: number; crit: boolean } {
    const crit = Math.random() < critChance;
    return { dmg: crit ? baseDmg * 1.9 : baseDmg, crit };
  }

  public update(
    dt: number,
    player: Player,
    enemies: EnemyManager,
    particles: ParticleManager,
    breakables: BreakableManager,
    sound: SoundEngine,
    onEnemyHit: EnemyHitCallback,
    onBreakDrop: (x: number, z: number, drop: PickupKind, value: number) => void,
    onScreenFlash: (color: string, opacity: number) => void
  ): void {
    if (this.slashTimer > 0) {
      this.slashTimer -= dt;
      if (this.slashTimer <= 0) this.slashArc.visible = false;
      else (this.slashArc.material as THREE.MeshBasicMaterial).opacity = this.slashTimer / 0.18 * 0.85;
    }

    if (this.lightningTimer > 0) {
      this.lightningTimer -= dt;
      this.lightningFlashIntensity = Math.max(0, this.lightningTimer * 90);
      if (this.lightningTimer <= 0) this.lightningBolt.visible = false;
    } else {
      this.lightningFlashIntensity = 0;
    }

    // Update orbital shields even before main loop cooldown checks
    const shieldWeapon = this.weapons.find((w) => w.id === 'escudo');
    if (shieldWeapon) {
      const count = shieldWeapon.evolved ? 6 : Math.min(5, 1 + Math.ceil(shieldWeapon.level * 0.55));
      const orbitR = (shieldWeapon.evolved ? 4.4 : 3.4 + shieldWeapon.level * 0.16) * player.stats.areaMult;
      this.shieldAngle += dt * (shieldWeapon.evolved ? 4.1 : 2.9);
      this.shieldHitCooldown -= dt;
      const canHit = this.shieldHitCooldown <= 0;
      if (canHit) this.shieldHitCooldown = shieldWeapon.evolved ? 0.2 : 0.34;

      for (let i = 0; i < this.shieldMeshes.length; i++) {
        const sm = this.shieldMeshes[i];
        if (i >= count) {
          sm.visible = false;
          continue;
        }
        sm.visible = true;
        const a = this.shieldAngle + (i / count) * Math.PI * 2;
        const sx = player.x + Math.cos(a) * orbitR;
        const sz = player.z + Math.sin(a) * orbitR;
        sm.position.set(sx, 1.1, sz);
        sm.rotation.y = -a + Math.PI * 0.5;
        (sm.material as THREE.MeshStandardMaterial).color.setHex(shieldWeapon.evolved ? 0xffd166 : 0xd9a84e);

        if (canHit) {
          const dmgBase = (18 + shieldWeapon.level * 6) * (shieldWeapon.evolved ? 1.8 : 1) * player.stats.damageMult;
          const cnt = enemies.spatialHash.queryInto(sx, sz, 1.45, this.queryBuf);
          for (let q = 0; q < cnt; q++) {
            const idx = this.queryBuf[q];
            if (!enemies.active[idx]) continue;
            const dx = enemies.px[idx] - sx;
            const dz = enemies.pz[idx] - sz;
            if (dx * dx + dz * dz <= (enemies.radius[idx] + 0.9) ** 2) {
              const { dmg, crit } = this.rollCrit(dmgBase, player.stats.critChance);
              const d = Math.max(0.1, Math.hypot(dx, dz));
              enemies.damageEnemy(idx, dmg, crit, (dx / d) * 6 * player.stats.knockbackMult, (dz / d) * 6 * player.stats.knockbackMult, 0.08, 0, onEnemyHit);
              particles.burst(enemies.px[idx], 0.9, enemies.pz[idx], 0xfbbf24, 3, 3.2, 0.7);
            }
          }
          breakables.hitInRadius(sx, sz, 1.1, dmgBase, player.stats.luck, onBreakDrop);
        }
      }
    } else {
      for (const sm of this.shieldMeshes) sm.visible = false;
    }

    // Update Farol aura visual
    const farol = this.weapons.find((w) => w.id === 'farol');
    if (farol) {
      const auraR = (4.2 + farol.level * 0.48) * (farol.evolved ? 1.45 : 1) * player.stats.areaMult;
      this.farolRing.visible = true;
      this.farolRing.position.set(player.x, 0.08, player.z);
      this.farolRing.scale.setScalar(auraR);
      (this.farolRing.material as THREE.MeshBasicMaterial).color.setHex(farol.evolved ? 0xffd166 : 0xff8c2b);
      (this.farolRing.material as THREE.MeshBasicMaterial).opacity = farol.evolved ? 0.24 : 0.14;
    } else {
      this.farolRing.visible = false;
    }

    // Execute active weapon timers
    for (const w of this.weapons) {
      if (w.id === 'escudo') continue;
      w.cooldown -= dt;
      if (w.cooldown > 0) continue;

      const def = getWeaponDef(w.id);
      const evoMult = w.evolved ? 1.65 : 1.0;
      const lvl = w.level;
      const baseCd = Math.max(0.22, def.baseCooldown * Math.pow(0.92, lvl - 1) * (w.evolved ? 0.72 : 1) * player.stats.cooldownMult);
      w.cooldown = baseCd;

      const dmgBase = (def.baseDamage + (lvl - 1) * def.baseDamage * 0.28) * evoMult * player.stats.damageMult;
      const range = (def.baseRange + (lvl - 1) * 0.42) * (w.evolved ? 1.32 : 1) * player.stats.areaMult;

      if (w.id === 'alabarda') {
        sound.playSlash();
        const fx = player.facingX;
        const fz = player.facingZ;
        const angle = Math.atan2(fx, fz);
        this.slashArc.visible = true;
        this.slashArc.position.set(player.x + fx * 0.6, 1.15, player.z + fz * 0.6);
        this.slashArc.rotation.set(-Math.PI * 0.5, 0, angle - Math.PI * 0.5);
        this.slashArc.scale.setScalar(range / 3.6);
        (this.slashArc.material as THREE.MeshBasicMaterial).color.setHex(w.evolved ? 0xffd166 : 0xe2e8f0);
        this.slashTimer = 0.18;

        const sweepCount = w.evolved ? 2 : 1;
        for (let sw = 0; sw < sweepCount; sw++) {
          const dirSign = sw === 0 ? 1 : -1;
          const cnt = enemies.spatialHash.queryInto(player.x, player.z, range + 1.5, this.queryBuf);
          for (let q = 0; q < cnt; q++) {
            const idx = this.queryBuf[q];
            if (!enemies.active[idx]) continue;
            const dx = enemies.px[idx] - player.x;
            const dz = enemies.pz[idx] - player.z;
            const d = Math.hypot(dx, dz);
            if (d > range + enemies.radius[idx]) continue;
            const dot = (dx * fx * dirSign + dz * fz * dirSign) / Math.max(0.01, d);
            if (dot >= -0.15 || d < 1.8) {
              const { dmg, crit } = this.rollCrit(dmgBase, player.stats.critChance);
              const kb = (w.evolved ? 11.5 : 8.5) * player.stats.knockbackMult;
              enemies.damageEnemy(idx, dmg, crit, (dx / Math.max(0.1, d)) * kb, (dz / Math.max(0.1, d)) * kb, w.evolved ? 0.18 : 0.08, 0, onEnemyHit);
              particles.burst(enemies.px[idx], 0.9, enemies.pz[idx], w.evolved ? 0xfbbf24 : 0xcbd5e1, 3, 4.2, 0.75);
            }
          }
          breakables.hitInRadius(player.x + fx * 1.9 * dirSign, player.z + fz * 1.9 * dirSign, range * 0.75, dmgBase, player.stats.luck, onBreakDrop);
        }
      } else if (w.id === 'farol') {
        const cnt = enemies.spatialHash.queryInto(player.x, player.z, range + 1, this.queryBuf);
        for (let q = 0; q < cnt; q++) {
          const idx = this.queryBuf[q];
          if (!enemies.active[idx]) continue;
          const dx = enemies.px[idx] - player.x;
          const dz = enemies.pz[idx] - player.z;
          const d = Math.hypot(dx, dz);
          if (d <= range + enemies.radius[idx]) {
            const { dmg, crit } = this.rollCrit(dmgBase, player.stats.critChance);
            enemies.damageEnemy(idx, dmg, crit, (dx / Math.max(0.1, d)) * 2.5, (dz / Math.max(0.1, d)) * 2.5, 0, 0.35, onEnemyHit);
            if (Math.random() < 0.25) particles.burst(enemies.px[idx], 0.6, enemies.pz[idx], 0xff9d3a, 2, 2.2, 0.65);
          }
        }
        breakables.hitInRadius(player.x, player.z, range * 0.85, dmgBase * 0.8, player.stats.luck, onBreakDrop);
      } else if (w.id === 'campana') {
        sound.playChurchBell(w.evolved);
        this.spawnRing(player.x, player.z, range, w.evolved ? 0xffd166 : 0xe5b869, 0.48);
        const cnt = enemies.spatialHash.queryInto(player.x, player.z, range + 1.2, this.queryBuf);
        for (let q = 0; q < cnt; q++) {
          const idx = this.queryBuf[q];
          if (!enemies.active[idx]) continue;
          const dx = enemies.px[idx] - player.x;
          const dz = enemies.pz[idx] - player.z;
          const d = Math.hypot(dx, dz);
          if (d <= range + enemies.radius[idx]) {
            const { dmg, crit } = this.rollCrit(dmgBase, player.stats.critChance);
            const kb = (w.evolved ? 15 : 11) * player.stats.knockbackMult;
            enemies.damageEnemy(idx, dmg, crit, (dx / Math.max(0.1, d)) * kb, (dz / Math.max(0.1, d)) * kb, w.evolved ? 0.85 : 0.45, 0, onEnemyHit);
          }
        }
        breakables.hitInRadius(player.x, player.z, range, dmgBase, player.stats.luck, onBreakDrop);
      } else if (w.id === 'honda' || w.id === 'ballesta') {
        const shots = w.evolved ? 3 + Math.floor(lvl / 3) : 1 + Math.floor((lvl - 1) / 3);
        const isBallesta = w.id === 'ballesta';
        if (isBallesta) sound.playCrossbow();
        else sound.playSling();

        for (let s = 0; s < shots; s++) {
          const targetIdx = enemies.findNearest(player.x, player.z, 24);
          let dx = player.facingX;
          let dz = player.facingZ;
          if (targetIdx !== -1) {
            dx = enemies.px[targetIdx] - player.x;
            dz = enemies.pz[targetIdx] - player.z;
          }
          const baseAng = Math.atan2(dx, dz);
          const spread = (s - (shots - 1) * 0.5) * 0.16;
          const spd = isBallesta ? 22 : 16.5;
          const mesh = new THREE.Mesh(
            isBallesta ? new THREE.BoxGeometry(0.16, 0.14, 1.05) : new THREE.DodecahedronGeometry(0.24, 0),
            new THREE.MeshBasicMaterial({ color: w.evolved ? 0xffd166 : isBallesta ? 0xe2e8f0 : 0xc8b298 })
          );
          mesh.position.set(player.x, 1.0, player.z);
          mesh.rotation.y = baseAng + spread;
          this.vfxGroup.add(mesh);
          this.projectiles.push({
            kind: w.id,
            x: player.x,
            z: player.z,
            vx: Math.sin(baseAng + spread) * spd,
            vz: Math.cos(baseAng + spread) * spd,
            damage: dmgBase,
            life: isBallesta ? 1.55 : 1.75,
            pierce: isBallesta ? (w.evolved ? 99 : 2 + Math.floor(lvl / 2)) : 1,
            bounces: isBallesta ? 0 : (w.evolved ? 5 : 2 + Math.floor(lvl / 3)),
            hitSet: new Set<number>(),
            mesh,
          });
        }
      } else if (w.id === 'esporas') {
        sound.playSpore();
        const count = w.evolved ? 3 : 1 + Math.floor(lvl / 4);
        for (let s = 0; s < count; s++) {
          const targetIdx = enemies.findNearest(player.x, player.z, 15);
          let tx = player.x + (Math.random() - 0.5) * 10;
          let tz = player.z + (Math.random() - 0.5) * 10;
          if (targetIdx !== -1 && s === 0) {
            tx = enemies.px[targetIdx];
            tz = enemies.pz[targetIdx];
          }
          const poolR = (w.evolved ? 4.4 : 2.9 + lvl * 0.22) * player.stats.areaMult;
          const mesh = new THREE.Mesh(
            new THREE.CircleGeometry(poolR, 22),
            new THREE.MeshBasicMaterial({
              color: w.evolved ? 0xa3e635 : 0x65a30d,
              transparent: true,
              opacity: 0.44,
              depthWrite: false,
            })
          );
          mesh.rotation.x = -Math.PI * 0.5;
          mesh.position.set(tx, 0.06, tz);
          this.vfxGroup.add(mesh);
          this.pools.push({
            kind: 'esporas',
            x: tx,
            z: tz,
            radius: poolR,
            damage: dmgBase,
            life: (w.evolved ? 6.0 : 4.2) * player.stats.durationMult,
            tickTimer: 0.1,
            evolved: w.evolved,
            mesh,
          });
        }
      } else if (w.id === 'tormenta') {
        sound.playThunder();
        onScreenFlash('rgba(186,230,253,0.9)', w.evolved ? 0.26 : 0.15);
        const strikes = w.evolved ? 4 : 1 + Math.floor(lvl / 3);
        for (let s = 0; s < strikes; s++) {
          let tx = player.x + (Math.random() - 0.5) * 18;
          let tz = player.z + (Math.random() - 0.5) * 14;
          const nearest = enemies.findNearest(tx, tz, 12);
          if (nearest !== -1) {
            tx = enemies.px[nearest];
            tz = enemies.pz[nearest];
          }
          if (s === 0) {
            this.lightningBolt.visible = true;
            this.lightningBolt.position.set(tx, 10.5, tz);
            this.lightningTimer = 0.22;
            this.lightningFlashX = tx;
            this.lightningFlashZ = tz;
            this.lightningFlashIntensity = 24;
          }
          const blastR = (w.evolved ? 4.4 : 3.2) * player.stats.areaMult;
          this.spawnRing(tx, tz, blastR, 0xbae6fd, 0.35);
          particles.burst(tx, 1.0, tz, 0xe0f2fe, 9, 6.5, 0.9);
          const cnt = enemies.spatialHash.queryInto(tx, tz, blastR + 1, this.queryBuf);
          for (let q = 0; q < cnt; q++) {
            const idx = this.queryBuf[q];
            if (!enemies.active[idx]) continue;
            const d = Math.hypot(enemies.px[idx] - tx, enemies.pz[idx] - tz);
            if (d <= blastR + enemies.radius[idx]) {
              const { dmg, crit } = this.rollCrit(dmgBase, player.stats.critChance + 0.12);
              enemies.damageEnemy(idx, dmg, crit, 0, 0, 0.28, 0, onEnemyHit);
            }
          }
          breakables.hitInRadius(tx, tz, blastR, dmgBase, player.stats.luck, onBreakDrop);
        }
      }
    }

    // Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, 1.0, p.z);

      let remove = p.life <= 0;
      if (!remove) {
        const cnt = enemies.spatialHash.queryInto(p.x, p.z, 1.5, this.queryBuf);
        for (let q = 0; q < cnt; q++) {
          const idx = this.queryBuf[q];
          if (!enemies.active[idx] || p.hitSet.has(idx)) continue;
          const d = Math.hypot(enemies.px[idx] - p.x, enemies.pz[idx] - p.z);
          if (d <= enemies.radius[idx] + 0.55) {
            p.hitSet.add(idx);
            const { dmg, crit } = this.rollCrit(p.damage, player.stats.critChance);
            enemies.damageEnemy(idx, dmg, crit, p.vx * 0.22, p.vz * 0.22, 0.05, 0, onEnemyHit);
            particles.burst(p.x, 0.9, p.z, p.kind === 'ballesta' ? 0xe0f2fe : 0xd4a373, 3, 3.8, 0.65);

            if (p.kind === 'honda' && p.bounces > 0) {
              p.bounces -= 1;
              const nextIdx = enemies.findNearest(p.x, p.z, 10);
              if (nextIdx !== -1 && nextIdx !== idx) {
                const ndx = enemies.px[nextIdx] - p.x;
                const ndz = enemies.pz[nextIdx] - p.z;
                const nd = Math.max(0.1, Math.hypot(ndx, ndz));
                p.vx = (ndx / nd) * 16.5;
                p.vz = (ndz / nd) * 16.5;
              } else {
                p.vx = -p.vx;
                p.vz = -p.vz;
              }
            } else {
              p.pierce -= 1;
              if (p.pierce <= 0) {
                remove = true;
                break;
              }
            }
          }
        }
        breakables.hitInRadius(p.x, p.z, 0.7, p.damage, player.stats.luck, onBreakDrop);
      }

      if (remove) {
        this.vfxGroup.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // Update toxic spore pools
    for (let i = this.pools.length - 1; i >= 0; i--) {
      const pool = this.pools[i];
      pool.life -= dt;
      pool.tickTimer -= dt;
      (pool.mesh.material as THREE.MeshBasicMaterial).opacity = Math.min(0.45, pool.life * 0.28);
      if (pool.tickTimer <= 0) {
        pool.tickTimer = 0.42;
        const cnt = enemies.spatialHash.queryInto(pool.x, pool.z, pool.radius + 1, this.queryBuf);
        for (let q = 0; q < cnt; q++) {
          const idx = this.queryBuf[q];
          if (!enemies.active[idx]) continue;
          const d = Math.hypot(enemies.px[idx] - pool.x, enemies.pz[idx] - pool.z);
          if (d <= pool.radius + enemies.radius[idx]) {
            const { dmg, crit } = this.rollCrit(pool.damage, player.stats.critChance * 0.5);
            enemies.damageEnemy(idx, dmg, crit, 0, 0, 0, pool.evolved ? 0.8 : 0.45, onEnemyHit);
          }
        }
        breakables.hitInRadius(pool.x, pool.z, pool.radius * 0.7, pool.damage, player.stats.luck, onBreakDrop);
      }
      if (pool.life <= 0) {
        this.vfxGroup.remove(pool.mesh);
        this.pools.splice(i, 1);
      }
    }

    // Update expanding shockwave rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      const t = 1 - Math.max(0, r.life / r.maxLife);
      r.mesh.scale.setScalar(0.3 + t * r.maxRadius);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.8;
      if (r.life <= 0) {
        this.vfxGroup.remove(r.mesh);
        this.rings.splice(i, 1);
      }
    }
  }
}
