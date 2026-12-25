// 8 unique weapons + 8 legendary evolutions paired with passive synergies.

export interface WeaponDef {
  id: string;
  name: string;
  description: string;
  evolvedName: string;
  evolvedDescription: string;
  passiveId: string;
  maxLevel: number;
  baseDamage: number;
  baseCooldown: number;
  baseRange: number;
  baseCount: number;
  accentColor: string;
}

export const WEAPONS: WeaponDef[] = [
  {
    id: 'alabarda',
    name: 'Alabarda del Montero',
    description: 'Tajos frontales amplios con acero templado que repelen a las hordas.',
    evolvedName: 'Alabarda de la Guardia Real',
    evolvedDescription: 'Dobles tajos dorados de alcance inmenso con sangrado y empuje letal.',
    passiveId: 'piedra_afilar',
    maxLevel: 8,
    baseDamage: 26,
    baseCooldown: 1.05,
    baseRange: 4.8,
    baseCount: 1,
    accentColor: '#cbd5e1',
  },
  {
    id: 'farol',
    name: 'Farol de Aceite Real',
    description: 'Aura ardiente que quema enemigos cercanos y abre la niebla nocturna.',
    evolvedName: 'Faro Eterno de Espinosa',
    evolvedDescription: 'Tormenta solar en torno al Montero que incinera y ilumina toda la plaza.',
    passiveId: 'aceite_santo',
    maxLevel: 8,
    baseDamage: 11,
    baseCooldown: 0.48,
    baseRange: 4.6,
    baseCount: 1,
    accentColor: '#f59e0b',
  },
  {
    id: 'honda',
    name: 'Honda Pasiega',
    description: 'Lanza guijarros veloces que rebotan entre las criaturas del hayedo.',
    evolvedName: 'Granizo de los Montes',
    evolvedDescription: 'Descarga continua de cantos afilados con múltiples rebotes críticos.',
    passiveId: 'botas_montanesas',
    maxLevel: 8,
    baseDamage: 20,
    baseCooldown: 1.15,
    baseRange: 18,
    baseCount: 1,
    accentColor: '#b08968',
  },
  {
    id: 'campana',
    name: 'Campana de Santa Cecilia',
    description: 'Onda expansiva de bronce que daña, empuja y aturde a la oscuridad.',
    evolvedName: 'Tañido del Juicio',
    evolvedDescription: 'Dobles ondas sagradas que destrozan y paralizan manadas enteras.',
    passiveId: 'bronce_consagrado',
    maxLevel: 8,
    baseDamage: 24,
    baseCooldown: 2.35,
    baseRange: 6.4,
    baseCount: 1,
    accentColor: '#e5b869',
  },
  {
    id: 'esporas',
    name: 'Esporas de Amanita',
    description: 'Viales tóxicos que crean charcos venenosos persistentes en el suelo.',
    evolvedName: 'Plaga de los Hayedos',
    evolvedDescription: 'Nubes corrosivas masivas que ralentizan y disuelven sin descanso.',
    passiveId: 'herbario',
    maxLevel: 8,
    baseDamage: 12,
    baseCooldown: 2.1,
    baseRange: 12,
    baseCount: 1,
    accentColor: '#84cc16',
  },
  {
    id: 'ballesta',
    name: 'Ballesta de Torreón',
    description: 'Virotes perforantes dirigidos automáticamente al enemigo más cercano.',
    evolvedName: 'Arbalesta de Chiloeches',
    evolvedDescription: 'Salvas rápidas de virotes de acero rúnico con perforación infinita.',
    passiveId: 'cuerda_tensa',
    maxLevel: 8,
    baseDamage: 28,
    baseCooldown: 1.25,
    baseRange: 22,
    baseCount: 1,
    accentColor: '#94a3b8',
  },
  {
    id: 'escudo',
    name: 'Escudo de Sancho García',
    description: 'Escudos heráldicos orbitales que protegen al guardia y golpean al girar.',
    evolvedName: 'Égida del Conde',
    evolvedDescription: 'Círculo impenetrable de escudos dorados girando a gran velocidad.',
    passiveId: 'cota_velasco',
    maxLevel: 8,
    baseDamage: 18,
    baseCooldown: 0.25,
    baseRange: 3.7,
    baseCount: 2,
    accentColor: '#d9a84e',
  },
  {
    id: 'tormenta',
    name: 'Tormenta de Lunada',
    description: 'Invoca relámpagos aleatorios de alto daño con destello en la niebla.',
    evolvedName: 'Ira del Puerto de Lunada',
    evolvedDescription: 'Tempestad incesante de rayos encadenados que sacuden el valle.',
    passiveId: 'amuleto_lunada',
    maxLevel: 8,
    baseDamage: 52,
    baseCooldown: 2.8,
    baseRange: 15,
    baseCount: 1,
    accentColor: '#7dd3fc',
  },
];

export function getWeaponDef(id: string): WeaponDef {
  return WEAPONS.find((w) => w.id === id) ?? WEAPONS[0];
}
