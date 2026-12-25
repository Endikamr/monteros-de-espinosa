// Loads generated seamless PBR texture sets (albedo, normal, roughness) with proper color spaces.

import * as THREE from 'three';

export interface PBRMaterialMaps {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
}

export interface WorldMaterials {
  cobblestone: THREE.MeshStandardMaterial;
  ashlar: THREE.MeshStandardMaterial;
  ashlarDark: THREE.MeshStandardMaterial;
  roof: THREE.MeshStandardMaterial;
  forestGround: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  iron: THREE.MeshStandardMaterial;
  bronze: THREE.MeshStandardMaterial;
  warmWindow: THREE.MeshStandardMaterial;
  goldCrest: THREE.MeshStandardMaterial;
  mossStone: THREE.MeshStandardMaterial;
  treeTrunk: THREE.MeshStandardMaterial;
  beechFoliage: THREE.MeshStandardMaterial;
  allTextures: THREE.Texture[];
}

function loadTex(
  loader: THREE.TextureLoader,
  url: string,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
  anisotropy: number
): THREE.Texture {
  const tex = loader.load(url);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return tex;
}

export function createWorldMaterials(anisotropy: number): WorldMaterials {
  const loader = new THREE.TextureLoader();
  const allTextures: THREE.Texture[] = [];

  const track = (t: THREE.Texture) => {
    allTextures.push(t);
    return t;
  };

  // Wet cobblestone for Plaza de Sancho García & streets
  const cobMap = track(loadTex(loader, './assets/textures/cobblestone_albedo.jpg', 10, 10, true, anisotropy));
  const cobNorm = track(loadTex(loader, './assets/textures/cobblestone_normal.png', 10, 10, false, anisotropy));
  const cobRough = track(loadTex(loader, './assets/textures/cobblestone_roughness.jpg', 10, 10, false, anisotropy));
  const cobblestone = new THREE.MeshStandardMaterial({
    map: cobMap,
    normalMap: cobNorm,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: cobRough,
    roughness: 0.72,
    metalness: 0.14,
  });

  // Golden-gray Castilian ashlar limestone
  const ashMap = track(loadTex(loader, './assets/textures/ashlar_stone_albedo.jpg', 2, 1.5, true, anisotropy));
  const ashNorm = track(loadTex(loader, './assets/textures/ashlar_stone_normal.png', 2, 1.5, false, anisotropy));
  const ashRough = track(loadTex(loader, './assets/textures/ashlar_stone_roughness.jpg', 2, 1.5, false, anisotropy));
  const ashlar = new THREE.MeshStandardMaterial({
    map: ashMap,
    normalMap: ashNorm,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: ashRough,
    roughness: 0.88,
    metalness: 0.04,
  });

  const ashlarDark = new THREE.MeshStandardMaterial({
    map: ashMap,
    normalMap: ashNorm,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughnessMap: ashRough,
    color: new THREE.Color(0x9b9588),
    roughness: 0.86,
    metalness: 0.06,
  });

  // Dark Arabic clay roof tiles
  const roofMap = track(loadTex(loader, './assets/textures/roof_tiles_albedo.jpg', 3, 2, true, anisotropy));
  const roofNorm = track(loadTex(loader, './assets/textures/roof_tiles_normal.png', 3, 2, false, anisotropy));
  const roofRough = track(loadTex(loader, './assets/textures/roof_tiles_roughness.jpg', 3, 2, false, anisotropy));
  const roof = new THREE.MeshStandardMaterial({
    map: roofMap,
    normalMap: roofNorm,
    normalScale: new THREE.Vector2(1.3, 1.3),
    roughnessMap: roofRough,
    roughness: 0.65,
    metalness: 0.12,
  });

  // Beech forest floor (periphery & Lunada outskirts)
  const forMap = track(loadTex(loader, './assets/textures/forest_ground_albedo.jpg', 32, 32, true, anisotropy));
  const forNorm = track(loadTex(loader, './assets/textures/forest_ground_normal.png', 32, 32, false, anisotropy));
  const forRough = track(loadTex(loader, './assets/textures/forest_ground_roughness.jpg', 32, 32, false, anisotropy));
  const forestGround = new THREE.MeshStandardMaterial({
    map: forMap,
    normalMap: forNorm,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: forRough,
    roughness: 0.92,
    metalness: 0.04,
  });

  const wood = new THREE.MeshStandardMaterial({
    color: 0x3b2a1c,
    roughness: 0.85,
    metalness: 0.05,
  });

  const iron = new THREE.MeshStandardMaterial({
    color: 0x22262c,
    roughness: 0.45,
    metalness: 0.82,
  });

  const bronze = new THREE.MeshStandardMaterial({
    color: 0x8f6b32,
    roughness: 0.38,
    metalness: 0.78,
  });

  const warmWindow = new THREE.MeshStandardMaterial({
    color: 0xffb34d,
    emissive: new THREE.Color(0xff8c1a),
    emissiveIntensity: 1.85,
    roughness: 0.3,
    metalness: 0.1,
  });

  const goldCrest = new THREE.MeshStandardMaterial({
    color: 0xc8a45e,
    roughness: 0.42,
    metalness: 0.65,
  });

  const mossStone = new THREE.MeshStandardMaterial({
    color: 0x4b534c,
    roughness: 0.92,
    metalness: 0.05,
  });

  const treeTrunk = new THREE.MeshStandardMaterial({
    color: 0x352c24,
    roughness: 0.95,
    metalness: 0.02,
  });

  const beechFoliage = new THREE.MeshStandardMaterial({
    color: 0x263222,
    roughness: 0.88,
    metalness: 0.02,
  });

  return {
    cobblestone,
    ashlar,
    ashlarDark,
    roof,
    forestGround,
    wood,
    iron,
    bronze,
    warmWindow,
    goldCrest,
    mossStone,
    treeTrunk,
    beechFoliage,
    allTextures,
  };
}
