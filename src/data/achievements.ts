// Local achievements unlocked during play.

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  rewardGold: number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'primera_guardia', name: 'Primera Guardia', description: 'Derrota a 50 criaturas de la niebla.', rewardGold: 40 },
  { id: 'cazador_nocturno', name: 'Cazador de las Merindades', description: 'Derrota a 250 enemigos en una partida.', rewardGold: 90 },
  { id: 'eco_campana', name: 'Eco de Santa Cecilia', description: 'Derrota a tu primer mini-jefe.', rewardGold: 100 },
  { id: 'evolucion_legendaria', name: 'Reliquia Forjada', description: 'Evoluciona un arma al abrir un cofre de jefe.', rewardGold: 120 },
  { id: 'vigilia_5', name: 'Cinco Minutos de Vigilia', description: 'Sobrevive 5 minutos en Espinosa.', rewardGold: 75 },
  { id: 'vigilia_10', name: 'Diez Minutos de Vigilia', description: 'Sobrevive 10 minutos en Espinosa.', rewardGold: 130 },
  { id: 'nivel_15', name: 'Veterano del Farol', description: 'Alcanza el nivel 15 en una partida.', rewardGold: 90 },
  { id: 'herbolaria_libre', name: 'Botica de los Hayedos', description: 'Desbloquea a Inés la Herbolaria.', rewardGold: 60 },
  { id: 'campanero_libre', name: 'Maestro del Campanario', description: 'Desbloquea a Martín el Campanero.', rewardGold: 80 },
  { id: 'alba_espinosa', name: 'El Alba sobre Espinosa', description: 'Derrota al Señor de la Niebla de Lunada.', rewardGold: 300 },
];
