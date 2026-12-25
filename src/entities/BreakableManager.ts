// Breakable barrels and wooden crates scattered through Espinosa streets dropping Sobao, Quesada, gold, magnet, or purifying flash.

import * as THREE from 'three';
import type { PickupKind } from './PickupManager';

export interface BreakableItem {
  x: number;
  z: number;
  hp: number;
  alive: boolean;
  mesh: THREE.Group;
}

export class BreakableManager {
  public readonly items: BreakableItem[] = [];
  private readonly group = new THREE.Group();

  constructor(scene: THREE.Scene) {
    scene.add(this.group);
  }

  public reset(resolve: (x: number, z: number, r: number) => { x: number; z: number }): void {
    for (const it of this.items) this.group.remove(it.mesh);
    this.items.length = 0;

    const spots: [number, number][] = [
      [-18, -14], [18, -12], [-16, 15], [15, 16], [28, -22], [44, -18],
      [-38, -24], [-42, -8], [-22, -2], [22, -3], [11, 28], [21, 51],
      [-12, -46], [14, -52], [-56, 22], [-34, 26], [34, 26], [42, 54],
      [-28, -56], [52, -32], [2, 24], [-22, 56],
    ];

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x563922, roughness: 0.85 });
    const bandMat = new THREE.MeshStandardMaterial({ color: 0x26292e, metalness: 0.78, roughness: 0.45 });

    spots.forEach(([sx, sz], idx) => {
      const p = resolve(sx, sz, 0.75);
      const g = new THREE.Group();
      g.position.set(p.x, 0, p.z);

      if (idx % 2 === 0) {
        // Barrel
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.4, 0.96, 8), woodMat);
        barrel.position.y = 0.48;
        barrel.castShadow = true;
        g.add(barrel);
        const hoop = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.1, 8), bandMat);
        hoop.position.y = 0.72;
        g.add(hoop);
      } else {
        // Wooden crate
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.76, 0.84), woodMat);
        crate.position.y = 0.38;
        crate.castShadow = true;
        g.add(crate);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.08, 0.88), bandMat);
        trim.position.y = 0.62;
        g.add(trim);
      }

      this.group.add(g);
      this.items.push({ x: p.x, z: p.z, hp: 18, alive: true, mesh: g });
    });
  }

  public hitInRadius(
    x: number,
    z: number,
    radius: number,
    damage: number,
    luck: number,
    onBreak: (x: number, z: number, drop: PickupKind, value: number) => void
  ): void {
    const rSq = (radius + 0.65) * (radius + 0.65);
    for (const it of this.items) {
      if (!it.alive) continue;
      const dx = it.x - x;
      const dz = it.z - z;
      if (dx * dx + dz * dz <= rSq) {
        it.hp -= damage;
        if (it.hp <= 0) {
          it.alive = false;
          it.mesh.visible = false;
          const roll = Math.random() + luck * 0.03;
          let drop: PickupKind = 'gold';
          let value = 12;
          if (roll > 0.92) {
            drop = 'quesada';
            value = 55;
          } else if (roll > 0.72) {
            drop = 'sobao';
            value = 28;
          } else if (roll > 0.63) {
            drop = 'flash';
            value = 1;
          } else if (roll > 0.54) {
            drop = 'magnet';
            value = 1;
          }
          onBreak(it.x, it.z, drop, value);
        }
      }
    }
  }
}
