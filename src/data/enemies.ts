// Bestiary: 6 enemy archetypes + Mini-Boss + Final Boss (El Señor de la Niebla de Lunada).

export type EnemyArchetype =
  | 'lobo'
  | 'murcielago'
  | 'sombra'
  | 'espectro'
  | 'jabali'
  | 'caballero'
  | 'miniboss'
  | 'boss_lunada';

export interface EnemyDef {
  id: EnemyArchetype;
  name: string;
  lore: string;
  zone: string;
  hp: number;
  speed: number;
  damage: number;
  radius: number;
  xp: number;
  goldChance: number;
  flying: boolean;
  color: number;
  eyeColor: number;
  scale: number;
}

export const ENEMY_DEFS: Record<EnemyArchetype, EnemyDef> = {
  lobo: {
    id: 'lobo',
    name: 'Lobo de la Niebla',
    lore: 'Bestia veloz que baja en manada desde el Puerto de Lunada cuando cae la bruma.',
    zone: 'Lindes de Lunada',
    hp: 26,
    speed: 4.3,
    damage: 9,
    radius: 0.65,
    xp: 2,
    goldChance: 0.08,
    flying: false,
    color: 0x3b424c,
    eyeColor: 0xffd166,
    scale: 1.0,
  },
  murcielago: {
    id: 'murcielago',
    name: 'Murciélago de Ojo Guareña',
    lore: 'Enjambres oscuros que emergen de las cuevas kársticas sobrevolando muros y río.',
    zone: 'Cielos de Espinosa',
    hp: 16,
    speed: 5.1,
    damage: 7,
    radius: 0.55,
    xp: 2,
    goldChance: 0.06,
    flying: true,
    color: 0x26232b,
    eyeColor: 0xff595e,
    scale: 0.9,
  },
  sombra: {
    id: 'sombra',
    name: 'Sombra de los Soportales',
    lore: 'Ecos encapuchados de antiguos bandoleros que acechan bajo los arcos de piedra.',
    zone: 'Plaza de Sancho García',
    hp: 48,
    speed: 3.1,
    damage: 12,
    radius: 0.72,
    xp: 3,
    goldChance: 0.14,
    flying: false,
    color: 0x1c2128,
    eyeColor: 0x7dd3fc,
    scale: 1.05,
  },
  espectro: {
    id: 'espectro',
    name: 'Espectro del Trueba',
    lore: 'Almas ahogadas en el cauce frío que flotan por encima del puente y los muros.',
    zone: 'Río Trueba',
    hp: 62,
    speed: 3.35,
    damage: 14,
    radius: 0.78,
    xp: 4,
    goldChance: 0.16,
    flying: true,
    color: 0x476b7c,
    eyeColor: 0x99f6e4,
    scale: 1.15,
  },
  jabali: {
    id: 'jabali',
    name: 'Jabalí de Ordunte',
    lore: 'Fiera de colmillos curvos que fija su objetivo y embiste con furia en línea recta.',
    zone: 'Montes de Ordunte',
    hp: 86,
    speed: 2.8,
    damage: 19,
    radius: 0.85,
    xp: 5,
    goldChance: 0.18,
    flying: false,
    color: 0x3f2d21,
    eyeColor: 0xfb923c,
    scale: 1.22,
  },
  caballero: {
    id: 'caballero',
    name: 'Caballero Maldito',
    lore: 'Armadura hueca de la vieja frontera castellana, implacable y pesada.',
    zone: 'Torre de los Velasco',
    hp: 155,
    speed: 2.45,
    damage: 24,
    radius: 0.92,
    xp: 7,
    goldChance: 0.25,
    flying: false,
    color: 0x4b5563,
    eyeColor: 0xef4444,
    scale: 1.35,
  },
  miniboss: {
    id: 'miniboss',
    name: 'Comendador de la Bruma',
    lore: 'Paladín caído convocado cada tres minutos. Guarda un cofre con reliquias de evolución.',
    zone: 'Toda la Villa',
    hp: 1150,
    speed: 2.9,
    damage: 30,
    radius: 1.45,
    xp: 45,
    goldChance: 1.0,
    flying: false,
    color: 0x5c3728,
    eyeColor: 0xffa73b,
    scale: 2.15,
  },
  boss_lunada: {
    id: 'boss_lunada',
    name: 'El Señor de la Niebla de Lunada',
    lore: 'Entidad ancestral que desciende de los altos puertos al minuto 15. Su caída libera la villa.',
    zone: 'Plaza de Sancho García',
    hp: 7800,
    speed: 2.55,
    damage: 38,
    radius: 2.1,
    xp: 200,
    goldChance: 1.0,
    flying: true,
    color: 0x1b2633,
    eyeColor: 0x7dd3fc,
    scale: 3.1,
  },
};

export const BESTIARY_ORDER: EnemyArchetype[] = [
  'lobo',
  'murcielago',
  'sombra',
  'espectro',
  'jabali',
  'caballero',
  'miniboss',
  'boss_lunada',
];
