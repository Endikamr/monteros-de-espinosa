// Detailed modular 3D architectural builders for Espinosa de los Monteros landmarks.

import * as THREE from 'three';
import type { WorldMaterials } from './TextureLoader';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  isRiver?: boolean;
}

export interface LanternPos {
  x: number;
  y: number;
  z: number;
  color: number;
  intensity: number;
  distance: number;
}

export function addBoxCollider(
  list: ColliderBox[],
  cx: number,
  cz: number,
  w: number,
  d: number,
  isRiver = false
): void {
  list.push({
    minX: cx - w * 0.5,
    maxX: cx + w * 0.5,
    minZ: cz - d * 0.5,
    maxZ: cz + d * 0.5,
    isRiver,
  });
}

let _lanternGlowTex: THREE.CanvasTexture | null = null;
function getLanternGlowTexture(): THREE.CanvasTexture {
  if (_lanternGlowTex) return _lanternGlowTex;
  const sz = 128;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(sz / 2, sz / 2, 2, sz / 2, sz / 2, sz / 2);
  grad.addColorStop(0, 'rgba(255, 178, 72, 0.58)');
  grad.addColorStop(0.35, 'rgba(255, 136, 36, 0.28)');
  grad.addColorStop(0.7, 'rgba(220, 102, 20, 0.08)');
  grad.addColorStop(1, 'rgba(180, 72, 10, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, sz, sz);
  _lanternGlowTex = new THREE.CanvasTexture(c);
  _lanternGlowTex.needsUpdate = true;
  return _lanternGlowTex;
}

export function createLantern(
  parent: THREE.Object3D,
  mats: WorldMaterials,
  lanterns: LanternPos[],
  x: number,
  z: number,
  height = 3.9,
  intensity = 10,
  distance = 20
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, height, 6), mats.iron);
  post.position.y = height * 0.5;
  post.castShadow = true;
  g.add(post);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.55, 6), mats.ashlarDark);
  base.position.y = 0.27;
  g.add(base);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.08), mats.iron);
  arm.position.set(0.32, height - 0.15, 0);
  g.add(arm);

  const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.55, 6), mats.iron);
  housing.position.set(0.58, height - 0.48, 0);
  g.add(housing);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.28, 6), mats.iron);
  cap.position.set(0.58, height - 0.1, 0);
  g.add(cap);

  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffb347 });
  const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), flameMat);
  flame.position.set(0.58, height - 0.48, 0);
  g.add(flame);

  // Feathered soft radial warm glow pool so every lantern reads warmly with no hard disc edge
  const glowMat = new THREE.MeshBasicMaterial({
    map: getLanternGlowTexture(),
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 11.5), glowMat);
  glow.rotation.x = -Math.PI * 0.5;
  glow.position.set(0.58, 0.055, 0);
  g.add(glow);

  parent.add(g);
  lanterns.push({ x: x + 0.58, y: height - 0.5, z, color: 0xff9b38, intensity, distance });
}

export function buildCasona(
  parent: THREE.Object3D,
  mats: WorldMaterials,
  colliders: ColliderBox[],
  lanterns: LanternPos[],
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  rotY = 0,
  hasArcade = false
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  // Main ashlar stone body
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.ashlar);
  body.position.y = h * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Lower plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 1.1, d + 0.3), mats.ashlarDark);
  plinth.position.y = 0.55;
  g.add(plinth);

  // Sloped Arabic tile roof (gable-style prism)
  const roofShape = new THREE.Shape();
  const roofH = Math.min(3.4, d * 0.42);
  roofShape.moveTo(-d * 0.54, 0);
  roofShape.lineTo(0, roofH);
  roofShape.lineTo(d * 0.54, 0);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: w + 0.9,
    bevelEnabled: false,
  });
  roofGeo.translate(0, 0, -(w + 0.9) * 0.5);
  roofGeo.rotateY(Math.PI * 0.5);
  const roofMesh = new THREE.Mesh(roofGeo, mats.roof);
  roofMesh.position.y = h;
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  g.add(roofMesh);

  // Timber eaves beam
  const eaves = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.28, d + 0.5), mats.wood);
  eaves.position.y = h;
  g.add(eaves);

  // Heraldic crest (blason) on front facade
  const crest = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.45, 0.26), mats.goldCrest);
  crest.position.set(0, h * 0.66, d * 0.5 + 0.12);
  g.add(crest);

  // Warm illuminated medieval windows & wrought-iron balconies on front
  const winCols = Math.max(2, Math.floor(w / 4.2));
  const spacing = w / (winCols + 1);
  for (let i = 0; i < winCols; i++) {
    const wx = -w * 0.5 + spacing * (i + 1);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.75, 0.22), mats.wood);
    frame.position.set(wx, h * 0.62, d * 0.5 + 0.05);
    g.add(frame);

    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.4), mats.warmWindow);
    glass.position.set(wx, h * 0.62, d * 0.5 + 0.17);
    g.add(glass);

    // Small wrought-iron balcony railing
    const balcFloor = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 0.72), mats.ashlarDark);
    balcFloor.position.set(wx, h * 0.49, d * 0.5 + 0.35);
    g.add(balcFloor);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.55, 0.08), mats.iron);
    rail.position.set(wx, h * 0.53, d * 0.5 + 0.68);
    g.add(rail);
  }

  // Optional front soportal (arcade columns + arches)
  if (hasArcade) {
    const arcD = 2.8;
    const arcCols = Math.max(3, Math.floor(w / 3.8) + 1);
    const colSpacing = w / (arcCols - 1);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.9, arcD), mats.ashlarDark);
    beam.position.set(0, 3.6, d * 0.5 + arcD * 0.5);
    beam.castShadow = true;
    g.add(beam);

    for (let i = 0; i < arcCols; i++) {
      const px = -w * 0.5 + colSpacing * i;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.33, 3.4, 8), mats.ashlar);
      col.position.set(px, 1.7, d * 0.5 + arcD - 0.35);
      col.castShadow = true;
      g.add(col);
    }

    // Small hanging lantern under the soportal
    const lGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: 0xffaa44 }));
    lGlow.position.set(0, 3.05, d * 0.5 + arcD - 0.4);
    g.add(lGlow);
    const wxWorld = x + Math.sin(rotY) * (d * 0.5 + arcD - 0.4);
    const wzWorld = z + Math.cos(rotY) * (d * 0.5 + arcD - 0.4);
    lanterns.push({ x: wxWorld, y: 3.1, z: wzWorld, color: 0xff9a36, intensity: 8.5, distance: 16 });
  }

  parent.add(g);

  // Collider approximated in world space aligned with 90-degree rotations
  const rotated = Math.abs(Math.sin(rotY)) > 0.7;
  const cw = rotated ? d : w;
  const cd = rotated ? w : d;
  addBoxCollider(colliders, x, z, cw + 0.3, cd + 0.3);
}

export function buildSantaCecilia(
  parent: THREE.Object3D,
  mats: WorldMaterials,
  colliders: ColliderBox[],
  lanterns: LanternPos[],
  x: number,
  z: number
): { atriumCenter: THREE.Vector2; atriumRadius: number; auraRing: THREE.Mesh } {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  // Main nave
  const nave = new THREE.Mesh(new THREE.BoxGeometry(18, 10.5, 13), mats.ashlar);
  nave.position.set(-2, 5.25, 0);
  nave.castShadow = true;
  nave.receiveShadow = true;
  g.add(nave);

  // Pitched nave roof
  const rShape = new THREE.Shape();
  rShape.moveTo(-7.2, 0);
  rShape.lineTo(0, 4.4);
  rShape.lineTo(7.2, 0);
  rShape.closePath();
  const rGeo = new THREE.ExtrudeGeometry(rShape, { depth: 19, bevelEnabled: false });
  rGeo.translate(0, 0, -9.5);
  rGeo.rotateY(Math.PI * 0.5);
  const roof = new THREE.Mesh(rGeo, mats.roof);
  roof.position.set(-2, 10.5, 0);
  roof.castShadow = true;
  g.add(roof);

  // Buttresses along south facade
  for (let i = -2; i <= 1; i++) {
    const butt = new THREE.Mesh(new THREE.BoxGeometry(1.1, 7.6, 1.5), mats.ashlarDark);
    butt.position.set(-2 + i * 4.2, 3.8, 7.0);
    butt.castShadow = true;
    g.add(butt);
  }

  // Tall iconic bell tower (Torre Campanario de Santa Cecilia)
  const towerH = 22;
  const tower = new THREE.Mesh(new THREE.BoxGeometry(7.2, towerH, 7.2), mats.ashlar);
  tower.position.set(8.8, towerH * 0.5, 1.2);
  tower.castShadow = true;
  tower.receiveShadow = true;
  g.add(tower);

  // Tower cornices
  for (const cy of [10, 15.5, 21.8]) {
    const corn = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.55, 7.9), mats.ashlarDark);
    corn.position.set(8.8, cy, 1.2);
    g.add(corn);
  }

  // Belfry openings with bronze bells
  for (const side of [-1, 1]) {
    for (const offset of [-1.45, 1.45]) {
      const arch = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.8, 0.6), mats.iron);
      arch.position.set(8.8 + offset, 18.6, 1.2 + side * 3.55);
      g.add(arch);
      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.05, 8), mats.bronze);
      bell.position.set(8.8 + offset, 18.2, 1.2 + side * 3.4);
      g.add(bell);
    }
  }

  // Pyramidal stone/tile spire
  const spire = new THREE.Mesh(new THREE.ConeGeometry(5.6, 5.8, 4), mats.roof);
  spire.rotation.y = Math.PI * 0.25;
  spire.position.set(8.8, towerH + 2.9, 1.2);
  spire.castShadow = true;
  g.add(spire);

  // Wrought-iron cross atop Santa Cecilia
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.2, 0.24), mats.goldCrest);
  crossV.position.set(8.8, towerH + 6.6, 1.2);
  g.add(crossV);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.22, 0.22), mats.goldCrest);
  crossH.position.set(8.8, towerH + 7.1, 1.2);
  g.add(crossH);

  // South portal with archivolts + warm light spilling onto the atrium
  const portal = new THREE.Mesh(new THREE.BoxGeometry(4.2, 5.1, 1.1), mats.ashlarDark);
  portal.position.set(-1.8, 2.55, 6.9);
  g.add(portal);
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.8, 0.4), mats.wood);
  door.position.set(-1.8, 1.9, 7.35);
  g.add(door);

  // Glowing stained rose window
  const roseFrame = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.25, 8, 18), mats.ashlarDark);
  roseFrame.position.set(-1.8, 7.6, 6.62);
  g.add(roseFrame);
  const roseGlass = new THREE.Mesh(new THREE.CircleGeometry(1.62, 18), mats.warmWindow);
  roseGlass.position.set(-1.8, 7.6, 6.55);
  g.add(roseGlass);

  // Protective Atrium floor aura (Atrio de Santa Cecilia)
  const atriumCenter = new THREE.Vector2(x - 1.5, z + 15.5);
  const atriumRadius = 11.2;
  const atriumMap = mats.cobblestone.map ? mats.cobblestone.map.clone() : null;
  if (atriumMap) {
    atriumMap.wrapS = THREE.RepeatWrapping;
    atriumMap.wrapT = THREE.RepeatWrapping;
    atriumMap.repeat.set(3, 3);
    atriumMap.needsUpdate = true;
  }
  const atriumPaving = new THREE.Mesh(
    new THREE.CircleGeometry(atriumRadius, 48),
    new THREE.MeshStandardMaterial({
      color: 0xaba292,
      roughness: 0.74,
      metalness: 0.14,
      map: atriumMap,
    })
  );
  atriumPaving.rotation.x = -Math.PI * 0.5;
  atriumPaving.position.set(-1.5, 0.025, 15.5);
  atriumPaving.receiveShadow = true;
  g.add(atriumPaving);

  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(atriumRadius - 0.24, atriumRadius, 64),
    new THREE.MeshBasicMaterial({
      color: 0xf0b85b,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  auraRing.rotation.x = -Math.PI * 0.5;
  auraRing.position.set(-1.5, 0.055, 15.5);
  g.add(auraRing);

  parent.add(g);

  addBoxCollider(colliders, x - 2, z, 18.4, 13.6);
  addBoxCollider(colliders, x + 8.8, z + 1.2, 7.5, 7.5);

  createLantern(parent, mats, lanterns, x - 7.5, z + 10.5, 4.1, 13, 24);
  createLantern(parent, mats, lanterns, x + 4.5, z + 10.5, 4.1, 13, 24);
  createLantern(parent, mats, lanterns, x - 1.5, z + 21.5, 3.8, 10, 18);

  return { atriumCenter, atriumRadius, auraRing };
}

export function buildPalacioChiloechesAndVelasco(
  parent: THREE.Object3D,
  mats: WorldMaterials,
  colliders: ColliderBox[],
  lanterns: LanternPos[]
): void {
  // Palacio de Chiloeches (Renaissance palace with twin corner towers)
  const px = -44;
  const pz = -42;
  const pg = new THREE.Group();
  pg.position.set(px, 0, pz);

  const mainHall = new THREE.Mesh(new THREE.BoxGeometry(19, 9.5, 11), mats.ashlar);
  mainHall.position.y = 4.75;
  mainHall.castShadow = true;
  mainHall.receiveShadow = true;
  pg.add(mainHall);

  const hallRoof = new THREE.Mesh(new THREE.BoxGeometry(19.6, 1.4, 11.6), mats.roof);
  hallRoof.position.y = 10.0;
  hallRoof.castShadow = true;
  pg.add(hallRoof);

  // Twin corner towers
  for (const side of [-1, 1]) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(5.6, 14.5, 6.2), mats.ashlarDark);
    t.position.set(side * 10.5, 7.25, 0.8);
    t.castShadow = true;
    pg.add(t);
    const tCap = new THREE.Mesh(new THREE.ConeGeometry(4.6, 3.8, 4), mats.roof);
    tCap.rotation.y = Math.PI * 0.25;
    tCap.position.set(side * 10.5, 16.4, 0.8);
    tCap.castShadow = true;
    pg.add(tCap);
    // Warm tower window
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.5), mats.warmWindow);
    win.position.set(side * 10.5, 10.2, 3.95);
    pg.add(win);
  }

  // Grand noble entrance with pediment & crest
  const portico = new THREE.Mesh(new THREE.BoxGeometry(4.6, 5.8, 1.3), mats.ashlarDark);
  portico.position.set(0, 2.9, 6.0);
  pg.add(portico);
  const pediment = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.9, 3), mats.goldCrest);
  pediment.scale.set(1, 0.7, 0.35);
  pediment.position.set(0, 6.3, 6.1);
  pg.add(pediment);

  parent.add(pg);
  addBoxCollider(colliders, px, pz, 26.6, 12.2);

  // Torre de los Velasco (medieval crenellated stone keep)
  const vx = -54;
  const vz = -16;
  const vg = new THREE.Group();
  vg.position.set(vx, 0, vz);

  const keep = new THREE.Mesh(new THREE.BoxGeometry(10.5, 17.5, 10.5), mats.ashlarDark);
  keep.position.y = 8.75;
  keep.castShadow = true;
  keep.receiveShadow = true;
  vg.add(keep);

  // Crenellations / merlons around the top
  for (let i = -2; i <= 2; i += 2) {
    for (const edge of [-4.8, 4.8]) {
      const m1 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 0.9), mats.ashlar);
      m1.position.set(i * 1.9, 18.2, edge);
      vg.add(m1);
      const m2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.5, 1.5), mats.ashlar);
      m2.position.set(edge, 18.2, i * 1.9);
      vg.add(m2);
    }
  }

  // Narrow arrow slits (saeteras) glowing dimly
  for (const sy of [6.5, 11.5]) {
    const slit = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 1.7), mats.warmWindow);
    slit.position.set(0, sy, 5.29);
    vg.add(slit);
    const slitE = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 1.7), mats.warmWindow);
    slitE.rotation.y = Math.PI * 0.5;
    slitE.position.set(5.29, sy, 0);
    vg.add(slitE);
  }

  parent.add(vg);
  addBoxCollider(colliders, vx, vz, 11, 11);

  createLantern(parent, mats, lanterns, -38, -28, 3.8, 10, 19);
  createLantern(parent, mats, lanterns, -44, -22, 3.8, 10, 18);
  createLantern(parent, mats, lanterns, -50, -32, 3.7, 9, 17);
}

export function buildRiverTruebaAndBridge(
  parent: THREE.Object3D,
  mats: WorldMaterials,
  colliders: ColliderBox[],
  lanterns: LanternPos[]
): { waterMat: THREE.MeshStandardMaterial } {
  const riverZ = 40;
  const riverWidth = 12;

  // River bed slightly darkened
  const bed = new THREE.Mesh(
    new THREE.PlaneGeometry(230, riverWidth + 2),
    new THREE.MeshStandardMaterial({ color: 0x0d151a, roughness: 0.95 })
  );
  bed.rotation.x = -Math.PI * 0.5;
  bed.position.set(0, -0.35, riverZ);
  parent.add(bed);

  // Animated dark river water surface with independent cloned normalMap so cobblestone UVs stay static
  const waterNorm = mats.cobblestone.normalMap ? mats.cobblestone.normalMap.clone() : null;
  if (waterNorm) {
    waterNorm.wrapS = THREE.RepeatWrapping;
    waterNorm.wrapT = THREE.RepeatWrapping;
    waterNorm.repeat.set(36, 3);
    waterNorm.needsUpdate = true;
  }
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x18374c,
    emissive: new THREE.Color(0x0d2638),
    emissiveIntensity: 0.7,
    roughness: 0.12,
    metalness: 0.72,
    normalMap: waterNorm,
    normalScale: new THREE.Vector2(0.32, 0.32),
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(230, riverWidth), waterMat);
  water.rotation.x = -Math.PI * 0.5;
  water.position.set(0, 0.035, riverZ);
  water.receiveShadow = true;
  parent.add(water);

  // Stone river banks
  for (const bankSide of [-1, 1]) {
    const bank = new THREE.Mesh(new THREE.BoxGeometry(224, 0.55, 1.3), mats.mossStone);
    bank.position.set(0, 0.16, riverZ + bankSide * (riverWidth * 0.5 + 0.55));
    bank.receiveShadow = true;
    parent.add(bank);
  }

  // Medieval 3-arch stone bridge at x = 16, z = 40 (wide tactical bottleneck: 11m wide!)
  const bx = 16;
  const bridgeW = 11.4;
  const bridgeLen = riverWidth + 5.6;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(bridgeW, 0.72, bridgeLen), mats.cobblestone);
  deck.position.set(bx, 0.12, riverZ);
  deck.receiveShadow = true;
  parent.add(deck);

  // Side parapets & cutwaters (tajamares)
  for (const side of [-1, 1]) {
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.35, bridgeLen), mats.ashlarDark);
    parapet.position.set(bx + side * (bridgeW * 0.5 - 0.42), 0.72, riverZ);
    parapet.castShadow = true;
    parent.add(parapet);
    addBoxCollider(colliders, bx + side * (bridgeW * 0.5 - 0.2), riverZ, 1.1, bridgeLen);

    // Triangular stone cutwaters protruding into the Trueba
    for (const tz of [-3.6, 3.6]) {
      const cut = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 1.2, 3), mats.ashlar);
      cut.position.set(bx + side * (bridgeW * 0.5 + 0.65), 0.3, riverZ + tz);
      cut.rotation.y = side > 0 ? 0 : Math.PI;
      parent.add(cut);
    }
  }

  createLantern(parent, mats, lanterns, bx - 5.1, riverZ - 6.8, 3.6, 11, 20);
  createLantern(parent, mats, lanterns, bx + 5.1, riverZ - 6.8, 3.6, 11, 20);
  createLantern(parent, mats, lanterns, bx - 5.1, riverZ + 6.8, 3.6, 11, 20);
  createLantern(parent, mats, lanterns, bx + 5.1, riverZ + 6.8, 3.6, 11, 20);

  // Rocky shallow ford (vado) at x = -46 so the player is never trapped
  const fordX = -46;
  const fordW = 9.5;
  for (let i = 0; i < 16; i++) {
    const rx = fordX + (Math.random() - 0.5) * (fordW - 1.5);
    const rz = riverZ + (Math.random() - 0.5) * (riverWidth - 1.4);
    const stone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9 + Math.random() * 0.8, 1.1 + Math.random() * 0.8, 0.34, 7),
      mats.mossStone
    );
    stone.position.set(rx, 0.06, rz);
    stone.receiveShadow = true;
    parent.add(stone);
  }
  createLantern(parent, mats, lanterns, fordX - 5.5, riverZ - 7.0, 3.3, 8, 16);

  // River colliders (split around the bridge and the rocky ford)
  const segments: [number, number][] = [
    [-112, fordX - fordW * 0.5],
    [fordX + fordW * 0.5, bx - bridgeW * 0.5],
    [bx + bridgeW * 0.5, 112],
  ];
  for (const [minX, maxX] of segments) {
    colliders.push({
      minX,
      maxX,
      minZ: riverZ - riverWidth * 0.5 + 0.5,
      maxZ: riverZ + riverWidth * 0.5 - 0.5,
      isRiver: true,
    });
  }

  return { waterMat };
}
