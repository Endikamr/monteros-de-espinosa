// Three.js WebGL renderer setup with isometric-top-down camera, dynamic lantern pool, and quality presets.

import * as THREE from 'three';
import type { QualityPreset } from './SaveSystem';

export interface LightRequest {
  x: number;
  y: number;
  z: number;
  color: number;
  intensity: number;
  distance: number;
}

export class GameRenderer {
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly moonLight: THREE.DirectionalLight;
  public readonly hemiLight: THREE.HemisphereLight;
  public readonly playerLantern: THREE.PointLight;
  public readonly fog: THREE.FogExp2;

  private readonly dynamicPool: THREE.PointLight[] = [];
  private readonly camTarget = new THREE.Vector3(0, 0, 0);
  private readonly camPos = new THREE.Vector3(0, 22, 18);
  private shakeIntensity = 0;
  private shakeTime = 0;
  private quality: QualityPreset = 'balanced';
  private baseFov = 38;

  private readonly container: HTMLElement;
  private readonly boundResize: () => void;

  constructor(container: HTMLElement, quality: QualityPreset) {
    this.container = container;
    this.quality = quality;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0c141d);
    this.fog = new THREE.FogExp2(0x101a25, 0.0175);
    this.scene.fog = this.fog;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(this.baseFov, width / height, 0.5, 190);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);

    this.renderer = new THREE.WebGLRenderer({
      antialias: quality !== 'mobile',
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.24;
    this.renderer.shadowMap.enabled = quality !== 'mobile';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(width, height);
    container.appendChild(this.renderer.domElement);

    // Cold misty Castilian night hemisphere light
    this.hemiLight = new THREE.HemisphereLight(0x526b88, 0x241d17, 1.05);
    this.scene.add(this.hemiLight);

    // Moonlight directional light casting soft architectural shadows
    this.moonLight = new THREE.DirectionalLight(0x9cbbe0, 1.65);
    this.moonLight.position.set(-28, 42, -24);
    this.moonLight.castShadow = quality !== 'mobile';
    this.moonLight.shadow.mapSize.set(quality === 'high' ? 2048 : 1024, quality === 'high' ? 2048 : 1024);
    const d = 38;
    this.moonLight.shadow.camera.left = -d;
    this.moonLight.shadow.camera.right = d;
    this.moonLight.shadow.camera.top = d;
    this.moonLight.shadow.camera.bottom = -d;
    this.moonLight.shadow.camera.near = 5;
    this.moonLight.shadow.camera.far = 120;
    this.moonLight.shadow.bias = -0.0005;
    this.scene.add(this.moonLight);
    this.scene.add(this.moonLight.target);

    // Player's iconic Montero warm oil lantern light
    this.playerLantern = new THREE.PointLight(0xff9c38, 12.0, 26, 1.45);
    this.playerLantern.position.set(0, 2.6, 0);
    this.playerLantern.castShadow = false;
    this.scene.add(this.playerLantern);

    // Fixed pool of 4 dynamic point lights reassigned every frame (lanterns, explosions, lightning)
    for (let i = 0; i < 4; i++) {
      const pl = new THREE.PointLight(0xff9030, 0, 18, 1.5);
      pl.position.set(0, -100, 0);
      this.scene.add(pl);
      this.dynamicPool.push(pl);
    }

    this.applyQuality(quality);

    this.boundResize = () => this.resize();
    window.addEventListener('resize', this.boundResize);
  }

  public applyQuality(quality: QualityPreset): void {
    this.quality = quality;
    const dpr = window.devicePixelRatio || 1;
    if (quality === 'high') {
      this.renderer.setPixelRatio(Math.min(dpr, 2));
      this.renderer.shadowMap.enabled = true;
      this.moonLight.castShadow = true;
      this.moonLight.shadow.mapSize.set(2048, 2048);
      this.fog.density = 0.0155;
    } else if (quality === 'balanced') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.5));
      this.renderer.shadowMap.enabled = true;
      this.moonLight.castShadow = true;
      this.moonLight.shadow.mapSize.set(1024, 1024);
      this.fog.density = 0.0175;
    } else {
      this.renderer.setPixelRatio(Math.min(dpr, 1.15));
      this.renderer.shadowMap.enabled = false;
      this.moonLight.castShadow = false;
      this.fog.density = 0.020;
    }
    this.moonLight.shadow.map?.dispose();
    this.moonLight.shadow.map = null;
    this.resize();
  }

  public getQuality(): QualityPreset {
    return this.quality;
  }

  public getMaxAnisotropy(): number {
    const cap = this.quality === 'high' ? 8 : this.quality === 'balanced' ? 4 : 1;
    return Math.min(cap, this.renderer.capabilities.getMaxAnisotropy());
  }

  public resize(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    // Widen FOV slightly on narrow portrait phones so tactical awareness stays fair
    this.camera.fov = this.camera.aspect < 0.85 ? 46 : this.baseFov;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  public addShake(intensity: number, duration = 0.2): void {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  public updateCamera(
    targetX: number,
    targetZ: number,
    dt: number,
    menuMode = false,
    time = 0
  ): void {
    if (menuMode) {
      // Slow atmospheric orbit around Plaza de Sancho García & Santa Cecilia
      const radius = 30;
      const angle = time * 0.08 + 0.35;
      const desiredX = Math.sin(angle) * radius;
      const desiredZ = Math.cos(angle) * radius * 0.85;
      const desiredY = 17.5 + Math.sin(time * 0.2) * 1.4;
      this.camera.position.lerp(new THREE.Vector3(desiredX, desiredY, desiredZ), Math.min(1, dt * 1.2));
      this.camTarget.lerp(new THREE.Vector3(4, 2.2, -6), Math.min(1, dt * 1.2));
      this.camera.lookAt(this.camTarget);
      this.moonLight.position.set(this.camTarget.x - 28, 42, this.camTarget.z - 24);
      this.moonLight.target.position.copy(this.camTarget);
      return;
    }

    const isPortrait = this.camera.aspect < 0.85;
    const heightOffset = isPortrait ? 23.0 : 18.2;
    const backOffset = isPortrait ? 24.5 : 22.8;

    const smooth = 1 - Math.exp(-dt * 8.5);
    this.camTarget.x += (targetX - this.camTarget.x) * smooth;
    this.camTarget.z += (targetZ - this.camTarget.z) * smooth;
    this.camTarget.y += (0.8 - this.camTarget.y) * smooth;

    let sx = 0;
    let sy = 0;
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const decay = this.shakeTime > 0 ? this.shakeIntensity : 0;
      sx = (Math.random() * 2 - 1) * decay;
      sy = (Math.random() * 2 - 1) * decay;
      this.shakeIntensity *= Math.exp(-dt * 9);
    }

    this.camPos.set(
      this.camTarget.x + sx,
      heightOffset + sy,
      this.camTarget.z + backOffset
    );
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);

    // Keep shadow frustum centered on player for crisp shadows everywhere in the 220x220 town
    this.moonLight.position.set(targetX - 28, 42, targetZ - 24);
    this.moonLight.target.position.set(targetX, 0, targetZ);
  }

  public updateLanternPool(requests: LightRequest[]): void {
    const count = this.quality === 'mobile' ? 2 : this.dynamicPool.length;
    for (let i = 0; i < this.dynamicPool.length; i++) {
      const pl = this.dynamicPool[i];
      if (i < count && i < requests.length) {
        const r = requests[i];
        pl.position.set(r.x, r.y, r.z);
        pl.color.setHex(r.color);
        pl.intensity = r.intensity;
        pl.distance = r.distance;
      } else {
        pl.intensity = 0;
      }
    }
  }

  public projectToScreen(x: number, y: number, z: number, out: { x: number; y: number; visible: boolean }): void {
    const v = _projVec.set(x, y, z).project(this.camera);
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    out.x = (v.x * 0.5 + 0.5) * w;
    out.y = (-v.y * 0.5 + 0.5) * h;
    out.visible = v.z >= -1 && v.z <= 1;
  }

  public render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    window.removeEventListener('resize', this.boundResize);
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}

const _projVec = new THREE.Vector3();
