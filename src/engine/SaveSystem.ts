// LocalStorage persistence for gold, permanent upgrades, characters, bestiary, achievements, records, and settings.

export type QualityPreset = 'high' | 'balanced' | 'mobile';

export interface RunRecord {
  date: string;
  characterId: string;
  timeSec: number;
  kills: number;
  level: number;
  gold: number;
  victory: boolean;
}

export interface GameSettings {
  quality: QualityPreset;
  rain: boolean;
  volume: number;
  muted: boolean;
  showFps: boolean;
}

export interface SaveData {
  version: number;
  gold: number;
  upgrades: Record<string, number>;
  unlockedCharacters: string[];
  bestiary: Record<string, { discovered: boolean; kills: number }>;
  achievements: string[];
  records: RunRecord[];
  bestTimeSec: number;
  bestKills: number;
  bestLevel: number;
  totalRuns: number;
  totalKills: number;
  totalMiniBosses: number;
  totalEvolutions: number;
  victories: number;
  settings: GameSettings;
}

const SAVE_KEY = 'monteros_espinosa_save_v1';

function detectDefaultQuality(): QualityPreset {
  const isTouch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const smallScreen = Math.min(window.innerWidth, window.innerHeight) < 700;
  if (isTouch || smallScreen) return 'mobile';
  return 'balanced';
}

export function createDefaultSave(): SaveData {
  return {
    version: 1,
    gold: 0,
    upgrades: {
      vida: 0,
      dano: 0,
      velocidad: 0,
      iman: 0,
      armadura: 0,
      suerte: 0,
    },
    unlockedCharacters: ['sancho'],
    bestiary: {},
    achievements: [],
    records: [],
    bestTimeSec: 0,
    bestKills: 0,
    bestLevel: 1,
    totalRuns: 0,
    totalKills: 0,
    totalMiniBosses: 0,
    totalEvolutions: 0,
    victories: 0,
    settings: {
      quality: detectDefaultQuality(),
      rain: true,
      volume: 0.65,
      muted: false,
      showFps: false,
    },
  };
}

export class SaveSystem {
  private data: SaveData;

  constructor() {
    this.data = this.load();
  }

  public load(): SaveData {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return createDefaultSave();
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      const def = createDefaultSave();
      return {
        ...def,
        ...parsed,
        upgrades: { ...def.upgrades, ...(parsed.upgrades ?? {}) },
        unlockedCharacters: Array.from(new Set(['sancho', ...(parsed.unlockedCharacters ?? [])])),
        bestiary: { ...(parsed.bestiary ?? {}) },
        achievements: Array.from(new Set(parsed.achievements ?? [])),
        records: Array.isArray(parsed.records) ? parsed.records.slice(0, 15) : [],
        settings: { ...def.settings, ...(parsed.settings ?? {}) },
      };
    } catch {
      return createDefaultSave();
    }
  }

  public save(): void {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore quota errors on private browsing
    }
  }

  public get(): SaveData {
    return this.data;
  }

  public addGold(amount: number): void {
    this.data.gold = Math.max(0, Math.floor(this.data.gold + amount));
    this.save();
  }

  public spendGold(amount: number): boolean {
    if (this.data.gold < amount) return false;
    this.data.gold -= amount;
    this.save();
    return true;
  }

  public recordEnemyKill(enemyId: string): void {
    const entry = this.data.bestiary[enemyId] ?? { discovered: true, kills: 0 };
    entry.discovered = true;
    entry.kills += 1;
    this.data.bestiary[enemyId] = entry;
  }

  public unlockCharacter(id: string): boolean {
    if (this.data.unlockedCharacters.includes(id)) return false;
    this.data.unlockedCharacters.push(id);
    this.save();
    return true;
  }

  public unlockAchievement(id: string): boolean {
    if (this.data.achievements.includes(id)) return false;
    this.data.achievements.push(id);
    this.save();
    return true;
  }

  public addRunRecord(record: RunRecord): void {
    this.data.totalRuns += 1;
    this.data.totalKills += record.kills;
    if (record.victory) this.data.victories += 1;
    if (record.timeSec > this.data.bestTimeSec) this.data.bestTimeSec = record.timeSec;
    if (record.kills > this.data.bestKills) this.data.bestKills = record.kills;
    if (record.level > this.data.bestLevel) this.data.bestLevel = record.level;
    this.data.records.unshift(record);
    if (this.data.records.length > 15) this.data.records.length = 15;
    this.save();
  }

  public resetAll(): void {
    this.data = createDefaultSave();
    this.save();
  }
}
