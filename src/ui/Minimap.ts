// Discreet Espinosa de los Monteros minimap rendering landmarks, Río Trueba, altars, chests, boss, and player.

import type { EspinosaMap } from '../world/EspinosaMap';
import { WORLD_SIZE } from '../world/EspinosaMap';

export class Minimap {
  public readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'minimap-canvas';
    this.canvas.width = 160;
    this.canvas.height = 160;
    this.ctx = this.canvas.getContext('2d')!;
  }

  private toMap(v: number): number {
    return ((v + WORLD_SIZE * 0.5) / WORLD_SIZE) * 160;
  }

  public render(
    map: EspinosaMap,
    playerX: number,
    playerZ: number,
    chests: { x: number; z: number }[],
    bossPos: { x: number; z: number } | null
  ): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, 160, 160);

    // Forest ground backdrop
    ctx.fillStyle = '#121915';
    ctx.fillRect(0, 0, 160, 160);

    // Río Trueba horizontal band (z: 34..46)
    const rTop = this.toMap(34);
    const rBot = this.toMap(46);
    ctx.fillStyle = '#1b3b4f';
    ctx.fillRect(0, rTop, 160, rBot - rTop);

    // Rocky ford (x=-46) & Medieval bridge (x=16)
    ctx.fillStyle = '#756857';
    ctx.fillRect(this.toMap(-51), rTop - 1, 8, rBot - rTop + 2);
    ctx.fillStyle = '#b49464';
    ctx.fillRect(this.toMap(10), rTop - 2, 9, rBot - rTop + 4);

    // Plaza de Sancho García
    ctx.fillStyle = '#33302b';
    ctx.fillRect(this.toMap(-29), this.toMap(-26), this.toMap(29) - this.toMap(-29), this.toMap(26) - this.toMap(-26));

    // Santa Cecilia defensive atrium ring
    const ax = this.toMap(map.atriumCenter.x);
    const az = this.toMap(map.atriumCenter.y);
    ctx.strokeStyle = 'rgba(242, 207, 132, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(ax, az, 8, 0, Math.PI * 2);
    ctx.stroke();

    // Landmarks markers
    const drawMarker = (x: number, z: number, color: string, label: string) => {
      const mx = this.toMap(x);
      const mz = this.toMap(z);
      ctx.fillStyle = color;
      ctx.fillRect(mx - 2.5, mz - 2.5, 5, 5);
      ctx.fillStyle = 'rgba(236, 226, 208, 0.8)';
      ctx.font = 'bold 7px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, mx, mz - 4);
    };
    drawMarker(34, -36, '#e5b869', 'S.C.');
    drawMarker(-38, -44, '#c89d66', 'Pal.');
    drawMarker(-48, -14, '#94a3b8', 'Torre');
    drawMarker(16, 40, '#93c5fd', 'Pte.');

    // Unused relic altars
    for (const a of map.altars) {
      if (a.used) continue;
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(this.toMap(a.x), this.toMap(a.z), 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Active boss chests
    for (const c of chests) {
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(this.toMap(c.x) - 3.5, this.toMap(c.z) - 3.5, 7, 7);
    }

    // Boss marker
    if (bossPos) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(this.toMap(bossPos.x), this.toMap(bossPos.z), 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player marker
    const px = this.toMap(playerX);
    const pz = this.toMap(playerZ);
    ctx.fillStyle = '#fff3cf';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px, pz, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}
