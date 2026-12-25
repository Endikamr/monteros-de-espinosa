// Playable Monteros de Espinosa characters (1 initial + 2 unlockable).

export interface CharacterDef {
  id: string;
  name: string;
  title: string;
  lore: string;
  portrait: string;
  startingWeapon: string;
  unlockCost: number;
  unlockHint: string;
  cloakColor: number;
  armorColor: number;
  lanternColor: number;
  bonuses: {
    maxHp: number;
    armor: number;
    moveSpeedMult: number;
    damageMult: number;
    areaMult: number;
    cooldownMult: number;
    magnetMult: number;
    knockbackMult: number;
    lightRadiusMult: number;
  };
  perkLabels: string[];
}

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'sancho',
    name: 'Sancho el Montero',
    title: 'Guardia de la Noche Real',
    lore: 'Veterano de la vigilia de 1006. Su farol disipa la bruma de Lunada y su alabarda defiende la Plaza Mayor.',
    portrait: './assets/portraits/sancho.jpg',
    startingWeapon: 'alabarda',
    unlockCost: 0,
    unlockHint: 'Disponible desde el inicio',
    cloakColor: 0x262930,
    armorColor: 0x767f8a,
    lanternColor: 0xff9d3a,
    bonuses: {
      maxHp: 120,
      armor: 1,
      moveSpeedMult: 1.0,
      damageMult: 1.0,
      areaMult: 1.0,
      cooldownMult: 1.0,
      magnetMult: 1.0,
      knockbackMult: 1.0,
      lightRadiusMult: 1.35,
    },
    perkLabels: ['Alabarda del Montero', '+35% Luz del farol', '+1 Armadura · 120 Vida'],
  },
  {
    id: 'ines',
    name: 'Inés la Herbolaria',
    title: 'Custodia de las Merindades',
    lore: 'Conoce cada raíz del hayedo y cada espora de los montes de Ordunte. Rápida como la niebla del alba.',
    portrait: './assets/portraits/ines.jpg',
    startingWeapon: 'esporas',
    unlockCost: 300,
    unlockHint: 'Alcanza Nivel 10, vence al 1er mini-jefe o desbloquea por 300 oro',
    cloakColor: 0x2c3c2e,
    armorColor: 0x5c5346,
    lanternColor: 0xa6e86c,
    bonuses: {
      maxHp: 96,
      armor: 0,
      moveSpeedMult: 1.18,
      damageMult: 1.02,
      areaMult: 1.05,
      cooldownMult: 0.9,
      magnetMult: 1.25,
      knockbackMult: 0.95,
      lightRadiusMult: 1.1,
    },
    perkLabels: ['Esporas de Amanita', '+18% Velocidad · +25% Imán', '-10% Recarga'],
  },
  {
    id: 'martin',
    name: 'Martín el Campanero',
    title: 'Voz de Santa Cecilia',
    lore: 'Conoce el tañido que espanta a los espectros del Trueba. Su presencia hace retumbar el adoquín.',
    portrait: './assets/portraits/martin.jpg',
    startingWeapon: 'campana',
    unlockCost: 500,
    unlockHint: 'Sobrevive 8 min, vence 2 mini-jefes o desbloquea por 500 oro',
    cloakColor: 0x3b2c20,
    armorColor: 0x8d6e3f,
    lanternColor: 0xffb347,
    bonuses: {
      maxHp: 112,
      armor: 1,
      moveSpeedMult: 0.96,
      damageMult: 1.15,
      areaMult: 1.25,
      cooldownMult: 1.02,
      magnetMult: 1.05,
      knockbackMult: 1.35,
      lightRadiusMult: 1.15,
    },
    perkLabels: ['Campana de Santa Cecilia', '+25% Área · +35% Empuje', '+15% Daño'],
  },
];

export function getCharacterById(id: string): CharacterDef {
  return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
}
