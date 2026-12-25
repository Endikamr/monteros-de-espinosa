// Atmospheric weather: drifting low mist over the Trueba & plaza, optional fine rain, and warm embers/leaves.

import * as THREE from 'three';
import type { QualityPreset } from '../engine/SaveSystem';

function createSoftMistTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(130, 156, 182, 0.24)');
  grad.addColorStop(0.5, 'rgba(92, 118, 144, 0.11)');
  grad.addColorStop(1, 'rgba(40, 58, 76, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export class WeatherSystem {
  private readonly group = new THREE.Group();
  private rainLines: THREE.LineSegments | null = null;
  private rainPositions!: Float32Array;
  private rainCount = 0;

  private embers: THREE.Points | null = null;
  private emberPositions!: Float32Array;
  private emberSpeeds!: Float32Array;
  private emberCount = 0;

  private readonly mistPlanes: { mesh: THREE.Mesh; baseX: number; baseZ: number; speed: number; phase: number }[] = [];
  private rainEnabled = true;

  constructor(scene: THREE.Scene, quality: QualityPreset, rainEnabled: boolean) {
    this.rainEnabled = rainEnabled;
    scene.add(this.group);
    this.buildMist(quality);
    this.buildRain(quality);
    this.buildEmbers(quality);
  }

  private buildMist(quality: QualityPreset): void {
    const tex = createSoftMistTexture();
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      opacity: quality === 'mobile' ? 0.32 : 0.42,
      blending: THREE.NormalBlending,
    });
    const geo = new THREE.PlaneGeometry(34, 24);
    const count = quality === 'mobile' ? 8 : 16;

    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.rotation.x = -Math.PI * 0.5;
      // Concentrate half the mist along the Río Trueba channel (z ~ 34..46)
      const isRiver = i < count * 0.55;
      const baseX = isRiver ? -80 + (i / (count * 0.55)) * 160 : (Math.random() - 0.5) * 140;
      const baseZ = isRiver ? 37 + (Math.random() - 0.5) * 10 : (Math.random() - 0.5) * 110;
      m.position.set(baseX, isRiver ? 0.9 + Math.random() * 0.6 : 0.45 + Math.random() * 0.4, baseZ);
      const scale = 0.8 + Math.random() * 0.9;
      m.scale.set(scale, scale, 1);
      this.group.add(m);
      this.mistPlanes.push({
        mesh: m,
        baseX,
        baseZ,
        speed: 0.35 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private buildRain(quality: QualityPreset): void {
    this.rainCount = quality === 'high' ? 420 : quality === 'balanced' ? 240 : 90;
    this.rainPositions = new Float32Array(this.rainCount * 6);

    for (let i = 0; i < this.rainCount; i++) {
      const x = (Math.random() - 0.5) * 44;
      const y = Math.random() * 24;
      const z = (Math.random() - 0.5) * 40;
      this.setRainDrop(i, x, y, z);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0x9bb7d4,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(geo, mat);
    this.rainLines.frustumCulled = false;
    this.rainLines.visible = this.rainEnabled;
    this.group.add(this.rainLines);
  }

  private setRainDrop(i: number, x: number, y: number, z: number): void {
    const o = i * 6;
    this.rainPositions[o] = x;
    this.rainPositions[o + 1] = y;
    this.rainPositions[o + 2] = z;
    this.rainPositions[o + 3] = x - 0.18;
    this.rainPositions[o + 4] = y - 1.35;
    this.rainPositions[o + 5] = z + 0.12;
  }

  private buildEmbers(quality: QualityPreset): void {
    this.emberCount = quality === 'high' ? 90 : quality === 'balanced' ? 50 : 24;
    this.emberPositions = new Float32Array(this.emberCount * 3);
    this.emberSpeeds = new Float32Array(this.emberCount);

    for (let i = 0; i < this.emberCount; i++) {
      this.emberPositions[i * 3] = (Math.random() - 0.5) * 34;
      this.emberPositions[i * 3 + 1] = Math.random() * 8;
      this.emberPositions[i * 3 + 2] = (Math.random() - 0.5) * 32;
      this.emberSpeeds[i] = 0.6 + Math.random() * 1.1;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.emberPositions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffa43b,
      size: 0.22,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.embers = new THREE.Points(geo, mat);
    this.embers.frustumCulled = false;
    this.group.add(this.embers);
  }

  public setRainEnabled(enabled: boolean): void {
    this.rainEnabled = enabled;
    if (this.rainLines) this.rainLines.visible = enabled;
  }

  public update(dt: number, elapsed: number, centerX: number, centerZ: number): void {
    // Drift low mist across the town and Río Trueba
    for (let i = 0; i < this.mistPlanes.length; i++) {
      const p = this.mistPlanes[i];
      p.mesh.position.x = p.baseX + Math.sin(elapsed * 0.12 * p.speed + p.phase) * 9;
      p.mesh.position.z = p.baseZ + Math.cos(elapsed * 0.08 * p.speed + p.phase) * 2.5;
    }

    // Update falling rain around player
    if (this.rainLines && this.rainEnabled) {
      this.rainLines.position.set(centerX, 0, centerZ);
      const pos = this.rainPositions;
      const fall = 27 * dt;
      for (let i = 0; i < this.rainCount; i++) {
        const o = i * 6;
        let x = pos[o] - 3.6 * dt;
        let y = pos[o + 1] - fall;
        let z = pos[o + 2] + 2.4 * dt;
        if (y < 0) {
          x = (Math.random() - 0.5) * 44;
          y = 22 + Math.random() * 6;
          z = (Math.random() - 0.5) * 40;
        }
        this.setRainDrop(i, x, y, z);
      }
      this.rainLines.geometry.attributes.position.needsUpdate = true;
    }

    // Warm drifting lantern embers & wind-blown leaves
    if (this.embers) {
      this.embers.position.set(centerX, 0, centerZ);
      const ep = this.emberPositions;
      for (let i = 0; i < this.emberCount; i++) {
        const o = i * 3;
        ep[o] += Math.sin(elapsed * 1.1 + i) * dt * 0.7;
        ep[o + 1] += this.emberSpeeds[i] * dt;
        ep[o + 2] += Math.cos(elapsed * 0.9 + i) * dt * 0.5;
        if (ep[o + 1] > 9) {
          ep[o] = (Math.random() - 0.5) * 32;
          ep[o + 1] = 0.2;
          ep[o + 2] = (Math.random() - 0.5) * 30;
        }
      }
      this.embers.geometry.attributes.position.needsUpdate = true;
    }
  }
}
