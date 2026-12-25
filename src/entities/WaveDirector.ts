// 15-minute wave progression director with mini-bosses every 3 min and El Señor de la Niebla de Lunada at 15:00.

import type { EnemyArchetype } from '../data/enemies';
import type { EnemyManager } from './EnemyManager';
import type { EspinosaMap } from '../world/EspinosaMap';

export const FINAL_BOSS_TIME = 15 * 60; // 15:00

export class WaveDirector {
  private spawnAccum = 0;
  private nextMiniBossSec = 180;
  private finalBossSpawned = false;

  public reset(): void {
    this.spawnAccum = 0;
    this.nextMiniBossSec = 180;
    this.finalBossSpawned = false;
  }

  public isFinalBossSpawned(): boolean {
    return this.finalBossSpawned;
  }

  private pickSpawnPos(playerX: number, playerZ: number, map: EspinosaMap, flying: boolean): { x: number; z: number } {
    for (let attempt = 0; attempt < 6; attempt++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 20 + Math.random() * 11;
      const tx = playerX + Math.cos(angle) * dist;
      const tz = playerZ + Math.sin(angle) * dist;
      const r = map.resolveCollisions(tx, tz, 1.0, flying);
      if (Math.hypot(r.x - playerX, r.z - playerZ) > 13) return r;
    }
    return map.resolveCollisions(playerX + 20, playerZ, 1.0, flying);
  }

  private pickArchetype(timeSec: number, inForest: boolean): EnemyArchetype {
    const r = Math.random();
    if (timeSec < 90) {
      return r < 0.72 ? 'lobo' : 'murcielago';
    }
    if (timeSec < 210) {
      if (r < 0.4) return 'lobo';
      if (r < 0.68) return 'murcielago';
      return 'sombra';
    }
    if (timeSec < 420) {
      if (r < 0.25) return 'lobo';
      if (r < 0.45) return 'murcielago';
      if (r < 0.7) return 'sombra';
      if (r < 0.88) return 'espectro';
      return 'jabali';
    }
    if (inForest && r < 0.35) return 'caballero';
    if (r < 0.18) return 'lobo';
    if (r < 0.32) return 'murcielago';
    if (r < 0.48) return 'sombra';
    if (r < 0.68) return 'espectro';
    if (r < 0.85) return 'jabali';
    return 'caballero';
  }

  public update(
    dt: number,
    timeSec: number,
    playerX: number,
    playerZ: number,
    map: EspinosaMap,
    enemies: EnemyManager,
    onBossSpawned: (name: string, isFinal: boolean) => void
  ): void {
    // Mini-boss every 3 minutes (3:00, 6:00, 9:00, 12:00)
    if (timeSec >= this.nextMiniBossSec && this.nextMiniBossSec < FINAL_BOSS_TIME && enemies.bossIndex === -1) {
      this.nextMiniBossSec += 180;
      const pos = this.pickSpawnPos(playerX, playerZ, map, false);
      const hpMult = 1 + (timeSec / 180) * 0.48;
      enemies.spawn('miniboss', pos.x, pos.z, hpMult, false);
      onBossSpawned('Comendador de la Bruma', false);
    }

    // Final boss at 15:00
    if (timeSec >= FINAL_BOSS_TIME && !this.finalBossSpawned) {
      this.finalBossSpawned = true;
      const pos = this.pickSpawnPos(playerX, playerZ, map, true);
      enemies.spawn('boss_lunada', pos.x, pos.z, 1.0, false);
      onBossSpawned('El Señor de la Niebla de Lunada', true);
    }

    // Continuous escalating spawn pacing
    const minutes = timeSec / 60;
    const ratePerSec = Math.min(9.5, 1.45 + minutes * 0.68);
    const maxCap = Math.min(260, 48 + Math.floor(minutes * 22));
    this.spawnAccum += dt * ratePerSec;

    const inForest = Math.hypot(playerX, playerZ) > 58 || playerZ < -54 || playerZ > 56;
    const hpMult = 1 + minutes * 0.24 + (minutes > 10 ? (minutes - 10) * 0.16 : 0);

    while (this.spawnAccum >= 1) {
      this.spawnAccum -= 1;
      if (enemies.activeCount >= maxCap) break;
      const arch = this.pickArchetype(timeSec, inForest);
      const isFlying = arch === 'murcielago' || arch === 'espectro';
      const pos = this.pickSpawnPos(playerX, playerZ, map, isFlying);
      const eliteChance = (inForest ? 0.14 : 0.05) + Math.min(0.1, minutes * 0.008);
      const elite = timeSec > 60 && Math.random() < eliteChance;
      enemies.spawn(arch, pos.x, pos.z, hpMult, elite);
    }
  }
}
