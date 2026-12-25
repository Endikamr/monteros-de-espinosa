// 8 passive relics paired with the 8 weapons to trigger legendary evolutions.

export interface PassiveDef {
  id: string;
  name: string;
  description: string;
  perLevelLabel: string;
  weaponId: string;
  maxLevel: number;
}

export const PASSIVES: PassiveDef[] = [
  {
    id: 'piedra_afilar',
    name: 'Piedra de Afilar',
    description: 'Aumenta el daño de todas las armas.',
    perLevelLabel: '+12% Daño por nivel',
    weaponId: 'alabarda',
    maxLevel: 5,
  },
  {
    id: 'aceite_santo',
    name: 'Aceite de Santa Cecilia',
    description: 'Amplía la luz del farol y la atracción de gemas.',
    perLevelLabel: '+15% Luz · +18% Imán por nivel',
    weaponId: 'farol',
    maxLevel: 5,
  },
  {
    id: 'botas_montanesas',
    name: 'Botas Montañesas',
    description: 'Aumenta la velocidad de movimiento por adoquín y lodo.',
    perLevelLabel: '+9% Velocidad por nivel',
    weaponId: 'honda',
    maxLevel: 5,
  },
  {
    id: 'bronce_consagrado',
    name: 'Bronce Consagrado',
    description: 'Incrementa el área de impacto y el empuje.',
    perLevelLabel: '+12% Área · +15% Empuje por nivel',
    weaponId: 'campana',
    maxLevel: 5,
  },
  {
    id: 'herbario',
    name: 'Herbario de las Merindades',
    description: 'Aumenta la duración de efectos y la regeneración.',
    perLevelLabel: '+18% Duración · +0.6 Vida/s por nivel',
    weaponId: 'esporas',
    maxLevel: 5,
  },
  {
    id: 'cuerda_tensa',
    name: 'Cuerda de Cáñamo Tensa',
    description: 'Reduce el tiempo de recarga de todas las armas.',
    perLevelLabel: '-8% Recarga por nivel',
    weaponId: 'ballesta',
    maxLevel: 5,
  },
  {
    id: 'cota_velasco',
    name: 'Cota de los Velasco',
    description: 'Reduce el daño recibido y añade vida máxima.',
    perLevelLabel: '+1 Armadura · +16 Vida por nivel',
    weaponId: 'escudo',
    maxLevel: 5,
  },
  {
    id: 'amuleto_lunada',
    name: 'Amuleto de Lunada',
    description: 'Aumenta la suerte, los críticos y el oro hallado.',
    perLevelLabel: '+12% Suerte · +5% Crítico por nivel',
    weaponId: 'tormenta',
    maxLevel: 5,
  },
];

export function getPassiveDef(id: string): PassiveDef {
  return PASSIVES.find((p) => p.id === id) ?? PASSIVES[0];
}
