// Permanent shop upgrades (saved in localStorage) and local achievements.

export interface UpgradeDef {
  id: string;
  name: string;
  description: string;
  maxRank: number;
  baseCost: number;
  costStep: number;
  perRankLabel: string;
}

export const PERMANENT_UPGRADES: UpgradeDef[] = [
  {
    id: 'vida',
    name: 'Temple Pasiego',
    description: 'Aumenta la vida máxima inicial.',
    maxRank: 5,
    baseCost: 50,
    costStep: 45,
    perRankLabel: '+15 Vida máxima',
  },
  {
    id: 'dano',
    name: 'Forja de Burgos',
    description: 'Incrementa el daño base de todas las armas.',
    maxRank: 5,
    baseCost: 70,
    costStep: 60,
    perRankLabel: '+6% Daño',
  },
  {
    id: 'velocidad',
    name: 'Paso de Guardia',
    description: 'Aumenta la velocidad de movimiento.',
    maxRank: 5,
    baseCost: 60,
    costStep: 50,
    perRankLabel: '+5% Velocidad',
  },
  {
    id: 'iman',
    name: 'Piedra Imán',
    description: 'Amplía el radio de recogida de gemas y oro.',
    maxRank: 5,
    baseCost: 45,
    costStep: 40,
    perRankLabel: '+18% Imán',
  },
  {
    id: 'armadura',
    name: 'Cota del Montero',
    description: 'Reduce el daño recibido de cada golpe.',
    maxRank: 5,
    baseCost: 85,
    costStep: 75,
    perRankLabel: '+1 Armadura',
  },
  {
    id: 'suerte',
    name: 'Fortuna de Espinosa',
    description: 'Mejora la probabilidad de críticos, oro y curación.',
    maxRank: 5,
    baseCost: 65,
    costStep: 55,
    perRankLabel: '+8% Suerte',
  },
];

export function getUpgradeCost(def: UpgradeDef, currentRank: number): number {
  return def.baseCost + currentRank * def.costStep;
}
