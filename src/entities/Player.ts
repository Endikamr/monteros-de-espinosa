// 3D Player avatar (Montero de Espinosa with cloak, helm/hood, oil lantern, and halberd/staff).

import * as THREE from 'three';
import type { CharacterDef } from '../data/characters';

export interface PlayerStats {
  maxHp: number;
  armor: number;
  moveSpeed: number;
  damageMult: number;
  areaMult: number;
  cooldownMult: number;
  magnetRadius: number;
  knockbackMult: number;
  lightRadiusMult: number;
  regenPerSec: number;
  durationMult: number;
  luck: number;
  critChance: number;
}

export class Player {
  public readonly group = new THREE.Group();
  public x = 0;
  public z = 0;
  public facingAngle = 0;
  public facingX = 0;
  public facingZ = 1;
  public radius = 0.62;

  public hp = 120;
  public level = 1;
  public xp = 0;
  public xpToNext = 12;
  public invulnTimer = 0;
  public hasteTimer = 0;
  public inAtrium = false;
  public hitFlashTimer = 0;
  private walkPhase = 0;

  private readonly bodyGroup = new THREE.Group();
  private readonly leftArm = new THREE.Group();
  private readonly rightArm = new THREE.Group();
  private readonly cloakMesh: THREE.Mesh;
  private readonly armorMat: THREE.MeshStandardMaterial;
  private readonly cloakMat: THREE.MeshStandardMaterial;
  private readonly lanternFlame: THREE.Mesh;
  private readonly lanternGlowRing: THREE.Mesh;
  private readonly shadowRing: THREE.Mesh;

  public stats: PlayerStats = {
    maxHp: 120,
    armor: 1,
    moveSpeed: 6.4,
    damageMult: 1,
    areaMult: 1,
    cooldownMult: 1,
    magnetRadius: 4.5,
    knockbackMult: 1,
    lightRadiusMult: 1.35,
    regenPerSec: 0,
    durationMult: 1,
    luck: 0,
    critChance: 0.08,
  };

  constructor(scene: THREE.Scene) {
    this.cloakMat = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.85, metalness: 0.08 });
    this.armorMat = new THREE.MeshStandardMaterial({ color: 0x767f8a, roughness: 0.35, metalness: 0.78 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xc89a78, roughness: 0.75 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x4b3320, roughness: 0.8 });

    // Ground contact shadow + visibility ring so player never blends into dark cobblestones
    this.shadowRing = new THREE.Mesh(
      new THREE.CircleGeometry(0.95, 20),
      new THREE.MeshBasicMaterial({ color: 0x05080c, transparent: true, opacity: 0.52, depthWrite: false })
    );
    this.shadowRing.rotation.x = -Math.PI * 0.5;
    this.shadowRing.position.y = 0.03;
    this.group.add(this.shadowRing);

    this.lanternGlowRing = new THREE.Mesh(
      new THREE.RingGeometry(0.88, 1.04, 28),
      new THREE.MeshBasicMaterial({
        color: 0xffb347,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.lanternGlowRing.rotation.x = -Math.PI * 0.5;
    this.lanternGlowRing.position.y = 0.05;
    this.group.add(this.lanternGlowRing);

    // Body group (bobs with walking stride)
    this.group.add(this.bodyGroup);

    // Wool cloak / tunic skirt
    this.cloakMesh = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.75, 9), this.cloakMat);
    this.cloakMesh.position.y = 0.9;
    this.cloakMesh.castShadow = true;
    this.bodyGroup.add(this.cloakMesh);

    // Armored torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.76, 0.48), this.armorMat);
    torso.position.y = 1.42;
    torso.castShadow = true;
    this.bodyGroup.add(torso);

    // Shoulders
    const shoulders = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.28, 0.56), this.cloakMat);
    shoulders.position.y = 1.72;
    shoulders.castShadow = true;
    this.bodyGroup.add(shoulders);

    // Head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), skinMat);
    head.position.y = 2.08;
    head.castShadow = true;
    this.bodyGroup.add(head);

    // Kettle helm / hood rim
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.44, 0.24, 10), this.armorMat);
    helm.position.y = 2.24;
    helm.castShadow = true;
    this.bodyGroup.add(helm);

    // Left arm holding glowing wrought-iron lantern
    this.leftArm.position.set(-0.56, 1.56, 0.24);
    const lanternBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.34, 6), new THREE.MeshStandardMaterial({ color: 0x1e2228, metalness: 0.85, roughness: 0.35 }));
    lanternBody.position.set(0, -0.18, 0.35);
    this.leftArm.add(lanternBody);
    this.lanternFlame = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.12, 0),
      new THREE.MeshBasicMaterial({ color: 0xffc65c })
    );
    this.lanternFlame.position.set(0, -0.18, 0.35);
    this.leftArm.add(this.lanternFlame);
    this.bodyGroup.add(this.leftArm);

    // Right arm holding Montero's halberd
    this.rightArm.position.set(0.56, 1.52, 0.18);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 2.7, 6), woodMat);
    pole.position.set(0, 0.25, 0.28);
    pole.rotation.x = 0.28;
    this.rightArm.add(pole);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.38), this.armorMat);
    blade.position.set(0, 1.25, 0.58);
    blade.rotation.x = 0.28;
    this.rightArm.add(blade);
    this.bodyGroup.add(this.rightArm);

    scene.add(this.group);
  }

  public applyCharacterAppearance(char: CharacterDef): void {
    this.cloakMat.color.setHex(char.cloakColor);
    this.armorMat.color.setHex(char.armorColor);
    (this.lanternFlame.material as THREE.MeshBasicMaterial).color.setHex(char.lanternColor);
    (this.lanternGlowRing.material as THREE.MeshBasicMaterial).color.setHex(char.lanternColor);
  }

  public reset(x: number, z: number, stats: PlayerStats): void {
    this.x = x;
    this.z = z;
    this.facingAngle = 0;
    this.facingX = 0;
    this.facingZ = 1;
    this.stats = { ...stats };
    this.hp = stats.maxHp;
    this.level = 1;
    this.xp = 0;
    this.xpToNext = 10;
    this.invulnTimer = 0;
    this.hasteTimer = 0;
    this.inAtrium = false;
    this.hitFlashTimer = 0;
    this.group.position.set(x, 0, z);
    this.bodyGroup.rotation.y = 0;
  }

  public addXp(amount: number): boolean {
    this.xp += amount;
    if (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext;
      this.level += 1;
      // Smooth Vampire Survivors XP curve
      this.xpToNext = Math.floor(10 + this.level * 7.5 + Math.pow(this.level, 1.38) * 1.1);
      return true;
    }
    return false;
  }

  public takeDamage(rawDamage: number): { took: boolean; actual: number; dead: boolean } {
    if (this.invulnTimer > 0 || this.hp <= 0) return { took: false, actual: 0, dead: false };
    const atriumMult = this.inAtrium ? 0.8 : 1.0;
    const mitigated = Math.max(2, Math.round(rawDamage * atriumMult - this.stats.armor * 1.25));
    this.hp = Math.max(0, this.hp - mitigated);
    this.invulnTimer = 0.55;
    this.hitFlashTimer = 0.16;
    return { took: true, actual: mitigated, dead: this.hp <= 0 };
  }

  public heal(amount: number): number {
    const before = this.hp;
    this.hp = Math.min(this.stats.maxHp, this.hp + amount);
    return Math.round(this.hp - before);
  }

  public updateVisuals(dt: number, elapsed: number, moveMag: number, moveX: number, moveZ: number): void {
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.hasteTimer > 0) this.hasteTimer = Math.max(0, this.hasteTimer - dt);
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);

    // Passive & Santa Cecilia atrium HP regeneration
    const regen = this.stats.regenPerSec + (this.inAtrium ? 1.1 : 0);
    if (regen > 0 && this.hp > 0 && this.hp < this.stats.maxHp) {
      this.hp = Math.min(this.stats.maxHp, this.hp + regen * dt);
    }

    if (moveMag > 0.05) {
      this.facingX = moveX;
      this.facingZ = moveZ;
      const targetAngle = Math.atan2(moveX, moveZ);
      let diff = targetAngle - this.facingAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.facingAngle += diff * Math.min(1, dt * 14);
      this.walkPhase += dt * (9.5 + moveMag * 3);
      this.bodyGroup.position.y = Math.abs(Math.sin(this.walkPhase)) * 0.12;
      this.rightArm.rotation.x = Math.sin(this.walkPhase) * 0.18;
      this.leftArm.rotation.x = -Math.sin(this.walkPhase) * 0.12;
    } else {
      this.bodyGroup.position.y = Math.sin(elapsed * 2.2) * 0.03;
      this.rightArm.rotation.x *= 0.9;
      this.leftArm.rotation.x *= 0.9;
    }

    this.group.position.set(this.x, 0, this.z);
    this.bodyGroup.rotation.y = this.facingAngle;

    // Flicker lantern flame & ring subtly
    const flick = 0.92 + Math.sin(elapsed * 17.3) * 0.06 + Math.cos(elapsed * 29.1) * 0.04;
    this.lanternFlame.scale.setScalar(flick);
    (this.lanternGlowRing.material as THREE.MeshBasicMaterial).opacity =
      (this.inAtrium ? 0.52 : 0.28) + Math.sin(elapsed * 3.1) * 0.06;

    // Hit flash tint
    if (this.hitFlashTimer > 0) {
      this.cloakMesh.scale.set(1.06, 1.0, 1.06);
      this.armorMat.emissive.setHex(0x881111);
      this.armorMat.emissiveIntensity = 1.6;
    } else {
      this.cloakMesh.scale.set(1, 1, 1);
      this.armorMat.emissive.setHex(0x000000);
      this.armorMat.emissiveIntensity = 0;
    }
  }
}
