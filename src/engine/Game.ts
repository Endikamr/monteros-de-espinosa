// Core game orchestrator uniting Three.js renderer, Espinosa map, combat systems, audio, progression, and UI.

import { GameRenderer, type LightRequest } from './Renderer';
import { InputManager, type MoveVector } from './InputManager';
import { SaveSystem, type GameSettings } from './SaveSystem';
import { SoundEngine } from '../audio/SoundEngine';
import { EspinosaMap } from '../world/EspinosaMap';
import { WeatherSystem } from '../world/WeatherSystem';
import { Player, type PlayerStats } from '../entities/Player';
import { EnemyManager } from '../entities/EnemyManager';
import { PickupManager, type PickupKind } from '../entities/PickupManager';
import { BreakableManager } from '../entities/BreakableManager';
import { ParticleManager } from '../entities/ParticleManager';
import { WaveDirector } from '../entities/WaveDirector';
import { WeaponSystem } from '../weapons/WeaponSystem';
import { getCharacterById } from '../data/characters';
import { getWeaponDef, WEAPONS } from '../data/weapons';
import { getPassiveDef, PASSIVES } from '../data/passives';
import { ENEMY_DEFS, type EnemyArchetype } from '../data/enemies';
import { getUpgradeCost, PERMANENT_UPGRADES } from '../data/upgrades';
import { ACHIEVEMENTS } from '../data/achievements';
import { GameUI, type ChestReward, type UpgradeChoice } from '../ui/GameUI';
import { VirtualJoystick } from '../ui/VirtualJoystick';

export type GameState = 'menu' | 'playing' | 'paused' | 'levelup' | 'chest' | 'victory' | 'gameover';

export class Game {
  private readonly saveSystem = new SaveSystem();
  private readonly sound = new SoundEngine();
  private readonly renderer: GameRenderer;
  private readonly map: EspinosaMap;
  private readonly weather: WeatherSystem;
  private readonly player: Player;
  private readonly enemies: EnemyManager;
  private readonly pickups: PickupManager;
  private readonly breakables: BreakableManager;
  private readonly particles: ParticleManager;
  private readonly weapons: WeaponSystem;
  private readonly waveDirector = new WaveDirector();
  private readonly input: InputManager;
  private readonly joystick: VirtualJoystick;
  private readonly ui: GameUI;

  private readonly damageLayer: HTMLElement;
  private readonly flashEl: HTMLElement;
  private readonly playerHpBarEl: HTMLDivElement;
  private readonly playerHpFillEl: HTMLDivElement;

  private state: GameState = 'menu';
  private activeCharacterId = 'sancho';
  private elapsed = 0;
  private runTime = 0;
  private runKills = 0;
  private runGold = 0;
  private currentZoneId = '';
  private pendingChoices: UpgradeChoice[] = [];
  private pendingLevelUps = 0;
  private flashTimer = 0;
  private activeDmgCount = 0;
  private fpsSmooth = 60;
  private minimapTimer = 0;
  private lastRaf = 0;
  private rafId = 0;
  private readonly moveVec: MoveVector = { x: 0, z: 0, magnitude: 0 };
  private readonly projOut = { x: 0, y: 0, visible: false };
  private readonly lightReqs: LightRequest[] = [];
  private readonly unlockedThisRun: string[] = [];

  constructor() {
    const canvasWrap = document.getElementById('game-canvas-wrap')!;
    this.damageLayer = document.getElementById('damage-layer')!;
    this.flashEl = document.getElementById('screen-flash')!;
    const uiRoot = document.getElementById('ui-root')!;

    // Floating crisp HP bar above player
    this.playerHpBarEl = document.createElement('div');
    this.playerHpBarEl.className = 'player-hp-bar';
    this.playerHpBarEl.style.display = 'none';
    this.playerHpFillEl = document.createElement('div');
    this.playerHpBarEl.appendChild(this.playerHpFillEl);
    this.damageLayer.appendChild(this.playerHpBarEl);

    const settings = this.saveSystem.get().settings;
    this.sound.setVolume(settings.volume);
    this.sound.setMuted(settings.muted);
    this.sound.setRainEnabled(settings.rain);

    this.renderer = new GameRenderer(canvasWrap, settings.quality);
    this.map = new EspinosaMap(this.renderer.scene, this.renderer.getMaxAnisotropy());
    this.weather = new WeatherSystem(this.renderer.scene, settings.quality, settings.rain);
    this.player = new Player(this.renderer.scene);
    this.enemies = new EnemyManager(this.renderer.scene);
    this.pickups = new PickupManager(this.renderer.scene);
    this.breakables = new BreakableManager(this.renderer.scene);
    this.particles = new ParticleManager(this.renderer.scene);
    this.weapons = new WeaponSystem(this.renderer.scene);

    this.input = new InputManager({
      onPause: () => this.togglePause(),
      onMute: () => this.toggleMute(),
      onCardSelect: (idx) => {
        if (this.state === 'levelup') this.selectUpgrade(idx);
      },
    });

    this.joystick = new VirtualJoystick((x, z) => {
      this.sound.unlock();
      this.input.setTouchVector(x, z);
    });

    this.ui = new GameUI(uiRoot, {
      onStartRun: (charId) => this.startRun(charId),
      onUnlockCharacter: (charId) => this.unlockCharacter(charId),
      onSelectUpgrade: (idx) => this.selectUpgrade(idx),
      onCloseChest: () => this.closeChest(),
      onResume: () => this.resumeGame(),
      onTogglePause: () => this.togglePause(),
      onToggleMute: () => this.toggleMute(),
      onToggleFullscreen: () => this.toggleFullscreen(),
      onRestart: () => this.startRun(this.activeCharacterId),
      onQuitToMenu: () => this.returnToMenu(),
      onBuyUpgrade: (id) => this.buyUpgrade(id),
      onUpdateSettings: (patch) => this.updateSettings(patch),
      onResetProgress: () => this.resetProgress(),
      onPlayClick: () => {
        this.sound.unlock();
        this.sound.playButton();
      },
    });

    // Unlock Web Audio on first user interaction anywhere
    const unlockOnce = () => {
      this.sound.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });

    this.ui.renderTitle(this.saveSystem.get());
    this.exposeDebugHooks();

    this.lastRaf = performance.now();
    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  private exposeDebugHooks(): void {
    (window as unknown as Record<string, unknown>).__GAME_DEBUG__ = {
      getState: () => ({
        state: this.state,
        time: this.runTime,
        kills: this.runKills,
        gold: this.runGold,
        level: this.player.level,
        hp: this.player.hp,
        maxHp: this.player.stats.maxHp,
        x: this.player.x,
        z: this.player.z,
        zone: this.currentZoneId,
        inAtrium: this.player.inAtrium,
        enemies: this.enemies.activeCount,
        fps: Math.round(this.fpsSmooth),
        weapons: this.weapons.weapons.map((w) => ({ id: w.id, level: w.level, evolved: w.evolved })),
      }),
      teleport: (x: number, z: number) => {
        const p = this.map.resolveCollisions(x, z, this.player.radius, false);
        this.player.x = p.x;
        this.player.z = p.z;
      },
      triggerLevelUp: () => {
        if (this.state === 'playing') {
          this.player.addXp(this.player.xpToNext);
          this.openLevelUp();
        }
      },
      spawnTestWave: () => {
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          this.enemies.spawn('lobo', this.player.x + Math.cos(a) * 9, this.player.z + Math.sin(a) * 9, 1, false);
        }
      },
      spawnTestChest: () => {
        this.pickups.spawn('chest', this.player.x + 2, this.player.z, 1);
      },
    };
  }

  private computeStats(charId: string): PlayerStats {
    const ch = getCharacterById(charId);
    const up = this.saveSystem.get().upgrades;
    const base: PlayerStats = {
      maxHp: ch.bonuses.maxHp + (up.vida ?? 0) * 15,
      armor: ch.bonuses.armor + (up.armadura ?? 0),
      moveSpeed: 6.5 * ch.bonuses.moveSpeedMult * (1 + (up.velocidad ?? 0) * 0.05),
      damageMult: ch.bonuses.damageMult * (1 + (up.dano ?? 0) * 0.06),
      areaMult: ch.bonuses.areaMult,
      cooldownMult: ch.bonuses.cooldownMult,
      magnetRadius: 4.5 * ch.bonuses.magnetMult * (1 + (up.iman ?? 0) * 0.18),
      knockbackMult: ch.bonuses.knockbackMult,
      lightRadiusMult: ch.bonuses.lightRadiusMult,
      regenPerSec: 0,
      durationMult: 1,
      luck: (up.suerte ?? 0) * 0.08,
      critChance: 0.08 + (up.suerte ?? 0) * 0.03,
    };

    // Apply active passive bonuses
    const p = this.weapons.passives;
    base.damageMult *= 1 + (p.piedra_afilar ?? 0) * 0.12;
    base.lightRadiusMult *= 1 + (p.aceite_santo ?? 0) * 0.15;
    base.magnetRadius *= 1 + (p.aceite_santo ?? 0) * 0.18;
    base.moveSpeed *= 1 + (p.botas_montanesas ?? 0) * 0.09;
    base.areaMult *= 1 + (p.bronce_consagrado ?? 0) * 0.12;
    base.knockbackMult *= 1 + (p.bronce_consagrado ?? 0) * 0.15;
    base.durationMult *= 1 + (p.herbario ?? 0) * 0.18;
    base.regenPerSec += (p.herbario ?? 0) * 0.6;
    base.cooldownMult *= Math.pow(0.92, p.cuerda_tensa ?? 0);
    base.armor += p.cota_velasco ?? 0;
    base.maxHp += (p.cota_velasco ?? 0) * 16;
    base.luck += (p.amuleto_lunada ?? 0) * 0.12;
    base.critChance += (p.amuleto_lunada ?? 0) * 0.05;
    return base;
  }

  private refreshPlayerStats(): void {
    const prevMax = this.player.stats.maxHp;
    const next = this.computeStats(this.activeCharacterId);
    this.player.stats = next;
    if (next.maxHp > prevMax) {
      this.player.hp += next.maxHp - prevMax;
    }
    this.player.hp = Math.min(this.player.hp, next.maxHp);
    this.renderer.playerLantern.distance = 22 * next.lightRadiusMult;
    this.renderer.playerLantern.intensity = 11.5 * Math.min(1.6, next.lightRadiusMult);
  }

  public startRun(characterId: string): void {
    this.sound.unlock();
    this.activeCharacterId = characterId;
    const ch = getCharacterById(characterId);

    this.enemies.clear();
    this.pickups.clear();
    this.particles.clear();
    this.weapons.clear();
    this.waveDirector.reset();
    this.breakables.reset((x, z, r) => this.map.resolveCollisions(x, z, r, false));
    for (const a of this.map.altars) {
      a.used = false;
      a.mesh.visible = true;
    }

    this.runTime = 0;
    this.runKills = 0;
    this.runGold = 0;
    this.pendingLevelUps = 0;
    this.pendingChoices = [];
    this.unlockedThisRun.length = 0;
    this.currentZoneId = 'plaza';

    this.player.applyCharacterAppearance(ch);
    this.player.reset(0, 0, this.computeStats(characterId));
    this.weapons.addOrUpgradeWeapon(ch.startingWeapon);
    this.refreshPlayerStats();

    this.state = 'playing';
    this.input.clearKeys();
    this.joystick.setEnabled(true);
    this.playerHpBarEl.style.display = 'block';
    this.ui.mountHud();
    this.ui.showZoneBanner('Plaza de Sancho García', 'Defiende Espinosa hasta el amanecer');

    // Initial skirmish wolves approaching from fog so combat starts immediately and feels alive
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      this.enemies.spawn('lobo', Math.cos(a) * 16, Math.sin(a) * 14, 1, false);
    }
  }

  private unlockCharacter(id: string): void {
    const ch = getCharacterById(id);
    if (this.saveSystem.spendGold(ch.unlockCost)) {
      this.saveSystem.unlockCharacter(id);
      this.sound.playChest(false);
      this.ui.showToast(`¡${ch.name} se une a la guardia!`);
      if (id === 'ines') this.tryUnlockAchievement('herbolaria_libre');
      if (id === 'martin') this.tryUnlockAchievement('campanero_libre');
      this.ui.renderTitle(this.saveSystem.get());
    }
  }

  private buyUpgrade(id: string): void {
    const def = PERMANENT_UPGRADES.find((u) => u.id === id);
    if (!def) return;
    const save = this.saveSystem.get();
    const rank = save.upgrades[id] ?? 0;
    if (rank >= def.maxRank) return;
    const cost = getUpgradeCost(def, rank);
    if (this.saveSystem.spendGold(cost)) {
      save.upgrades[id] = rank + 1;
      this.saveSystem.save();
      this.sound.playPickup();
      this.ui.renderTitle(save);
    }
  }

  private updateSettings(patch: Partial<GameSettings>): void {
    const s = this.saveSystem.get().settings;
    Object.assign(s, patch);
    this.saveSystem.save();
    if (patch.quality) this.renderer.applyQuality(patch.quality);
    if (patch.rain !== undefined) {
      this.weather.setRainEnabled(patch.rain);
      this.sound.setRainEnabled(patch.rain);
    }
    if (patch.volume !== undefined) this.sound.setVolume(patch.volume);
    if (patch.muted !== undefined) this.sound.setMuted(patch.muted);
    this.ui.refreshSubModal(this.saveSystem.get());
  }

  private resetProgress(): void {
    this.saveSystem.resetAll();
    this.ui.showToast('Progreso reiniciado');
    this.ui.renderTitle(this.saveSystem.get());
  }

  private togglePause(): void {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.joystick.setEnabled(false);
      this.ui.showPause(this.saveSystem.get());
    } else if (this.state === 'paused') {
      this.resumeGame();
    }
  }

  private resumeGame(): void {
    this.state = 'playing';
    this.joystick.setEnabled(true);
    this.ui.clearModal();
    this.input.clearKeys();
  }

  private toggleMute(): void {
    const next = !this.saveSystem.get().settings.muted;
    this.updateSettings({ muted: next });
  }

  private toggleFullscreen(): void {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  }

  private returnToMenu(): void {
    this.state = 'menu';
    this.joystick.setEnabled(false);
    this.playerHpBarEl.style.display = 'none';
    this.enemies.clear();
    this.pickups.clear();
    this.weapons.clear();
    this.particles.clear();
    this.ui.renderTitle(this.saveSystem.get());
  }

  private tryUnlockAchievement(id: string): void {
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return;
    if (this.saveSystem.unlockAchievement(id)) {
      this.saveSystem.addGold(def.rewardGold);
      this.unlockedThisRun.push(`Logro: ${def.name} (+${def.rewardGold} oro)`);
      this.ui.showToast(`★ ${def.name}`);
    }
  }

  private buildUpgradeChoices(): UpgradeChoice[] {
    const pool: UpgradeChoice[] = [];

    for (const w of WEAPONS) {
      const owned = this.weapons.weapons.find((a) => a.id === w.id);
      if (owned) {
        if (owned.level < w.maxLevel && !owned.evolved) {
          const hasPassive = (this.weapons.passives[w.passiveId] ?? 0) > 0;
          pool.push({
            kind: 'weapon',
            id: w.id,
            name: w.name,
            meta: `Arma · Nivel ${owned.level + 1}`,
            description: `Aumenta daño, cadencia y alcance. ${w.description}`,
            synergyLabel: hasPassive ? `Sinergia lista → ${w.evolvedName}` : undefined,
          });
        }
      } else if (this.weapons.weapons.length < 6) {
        const hasPassive = (this.weapons.passives[w.passiveId] ?? 0) > 0;
        pool.push({
          kind: 'weapon',
          id: w.id,
          name: w.name,
          meta: 'Nueva Arma',
          description: w.description,
          synergyLabel: hasPassive ? `Evoluciona con ${getPassiveDef(w.passiveId).name}` : undefined,
        });
      }
    }

    for (const p of PASSIVES) {
      const rank = this.weapons.passives[p.id] ?? 0;
      const ownedCount = Object.keys(this.weapons.passives).length;
      if ((rank > 0 && rank < p.maxLevel) || (rank === 0 && ownedCount < 6)) {
        const hasWeapon = this.weapons.weapons.some((w) => w.id === p.weaponId);
        pool.push({
          kind: 'passive',
          id: p.id,
          name: p.name,
          meta: rank === 0 ? 'Nueva Reliquia' : `Reliquia · Nivel ${rank + 1}`,
          description: `${p.description} (${p.perLevelLabel})`,
          synergyLabel: hasWeapon ? `Evoluciona ${getWeaponDef(p.weaponId).name}` : undefined,
        });
      }
    }

    // Shuffle and pick 3
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const picked = pool.slice(0, 3);

    if (picked.length < 3) {
      picked.push({
        kind: 'heal',
        id: 'sobao',
        name: 'Sobao Pasiego',
        meta: 'Curación',
        description: 'Recupera inmediatamente 45 puntos de vida.',
      });
    }
    while (picked.length < 3) {
      picked.push({
        kind: 'gold',
        id: 'gold',
        name: 'Bolsa de Maravedíes',
        meta: 'Tesoro',
        description: 'Obtienes +40 monedas de oro para mejoras permanentes.',
      });
    }
    return picked;
  }

  private openLevelUp(): void {
    this.state = 'levelup';
    this.joystick.setEnabled(false);
    this.sound.playLevelUp();
    this.pendingChoices = this.buildUpgradeChoices();
    this.ui.showLevelUp(this.player.level, this.pendingChoices);

    if (this.player.level >= 10 && this.saveSystem.unlockCharacter('ines')) {
      this.unlockedThisRun.push('Inés la Herbolaria desbloqueada');
      this.tryUnlockAchievement('herbolaria_libre');
    }
    if (this.player.level >= 15) this.tryUnlockAchievement('nivel_15');
  }

  private selectUpgrade(index: number): void {
    if (this.state !== 'levelup') return;
    const choice = this.pendingChoices[index];
    if (!choice) return;
    this.sound.playButton();

    if (choice.kind === 'weapon') {
      this.weapons.addOrUpgradeWeapon(choice.id);
    } else if (choice.kind === 'passive') {
      this.weapons.addOrUpgradePassive(choice.id);
      this.refreshPlayerStats();
    } else if (choice.kind === 'heal') {
      const healed = this.player.heal(45);
      this.spawnFloatingText(this.player.x, 2.2, this.player.z, `+${healed}`, 'heal');
    } else {
      this.runGold += 40;
    }

    if (this.pendingLevelUps > 0) {
      this.pendingLevelUps -= 1;
      this.openLevelUp();
    } else {
      this.resumeGame();
    }
  }

  private openChest(): void {
    this.state = 'chest';
    this.joystick.setEnabled(false);
    const goldBonus = 45 + Math.floor(Math.random() * 45);
    this.runGold += goldBonus;

    const reward: ChestReward = { gold: goldBonus };
    const evolvable = this.weapons.getEvolvableWeapon();
    if (evolvable) {
      const def = getWeaponDef(evolvable.id);
      this.weapons.evolveWeapon(evolvable.id);
      this.saveSystem.get().totalEvolutions += 1;
      this.saveSystem.save();
      this.tryUnlockAchievement('evolucion_legendaria');
      this.sound.playChest(true);
      this.triggerScreenFlash('rgba(255,214,102,0.85)', 0.4);
      reward.evolution = {
        weaponId: def.id,
        evolvedName: def.evolvedName,
        description: def.evolvedDescription,
      };
    } else {
      const upgradeable = this.weapons.weapons.find((w) => !w.evolved && w.level < getWeaponDef(w.id).maxLevel);
      if (upgradeable) {
        const def = getWeaponDef(upgradeable.id);
        upgradeable.level += 1;
        reward.upgraded = { id: def.id, name: def.name, newLevel: upgradeable.level };
      }
      this.sound.playChest(false);
    }

    this.ui.showChest(reward);
  }

  private closeChest(): void {
    this.sound.playButton();
    if (this.pendingLevelUps > 0) {
      this.pendingLevelUps -= 1;
      this.openLevelUp();
    } else {
      this.resumeGame();
    }
  }

  private finishRun(victory: boolean): void {
    this.state = victory ? 'victory' : 'gameover';
    this.joystick.setEnabled(false);
    this.playerHpBarEl.style.display = 'none';

    if (victory) {
      this.runGold += 150;
      this.tryUnlockAchievement('alba_espinosa');
      this.sound.playChest(true);
    } else {
      this.sound.playChurchBell(true);
    }

    this.saveSystem.addGold(this.runGold);
    this.saveSystem.addRunRecord({
      date: new Date().toISOString().slice(0, 10),
      characterId: this.activeCharacterId,
      timeSec: this.runTime,
      kills: this.runKills,
      level: this.player.level,
      gold: this.runGold,
      victory,
    });

    this.ui.showEndScreen({
      victory,
      timeSec: this.runTime,
      kills: this.runKills,
      level: this.player.level,
      gold: this.runGold,
      unlockedNotes: this.unlockedThisRun,
    });
  }

  private triggerScreenFlash(color: string, opacity: number): void {
    this.flashEl.style.background = color;
    this.flashEl.style.opacity = String(opacity);
    this.flashTimer = 0.16;
  }

  private spawnFloatingText(x: number, y: number, z: number, text: string, kind: 'normal' | 'crit' | 'heal' = 'normal'): void {
    if (this.activeDmgCount > 28) return;
    this.renderer.projectToScreen(x, y, z, this.projOut);
    if (!this.projOut.visible) return;
    const el = document.createElement('div');
    el.className = `dmg-num${kind === 'crit' ? ' crit' : kind === 'heal' ? ' heal' : ''}`;
    el.style.left = `${this.projOut.x + (Math.random() - 0.5) * 18}px`;
    el.style.top = `${this.projOut.y}px`;
    el.textContent = text;
    this.damageLayer.appendChild(el);
    this.activeDmgCount += 1;
    window.setTimeout(() => {
      el.remove();
      this.activeDmgCount = Math.max(0, this.activeDmgCount - 1);
    }, 680);
  }

  private handleEnemyHit = (
    x: number,
    z: number,
    amount: number,
    isCrit: boolean,
    killed: boolean,
    archetype: EnemyArchetype,
    isElite: boolean
  ): void => {
    this.spawnFloatingText(x, 1.5, z, String(amount), isCrit ? 'crit' : 'normal');
    if (killed) {
      this.sound.playHit(isElite || archetype === 'miniboss' || archetype === 'boss_lunada');
      this.runKills += 1;
      this.saveSystem.recordEnemyKill(archetype);
      const def = ENEMY_DEFS[archetype];
      this.particles.burst(x, 0.85, z, archetype === 'espectro' ? 0x7dd3fc : 0x7f1d1d, isElite ? 12 : 6, 4.5, 0.9);

      if (archetype === 'boss_lunada') {
        this.finishRun(true);
        return;
      }

      if (archetype === 'miniboss') {
        this.pickups.spawn('chest', x, z, 1);
        this.saveSystem.get().totalMiniBosses += 1;
        this.saveSystem.save();
        this.tryUnlockAchievement('eco_campana');
        if (this.saveSystem.unlockCharacter('ines')) {
          this.unlockedThisRun.push('Inés la Herbolaria desbloqueada');
          this.tryUnlockAchievement('herbolaria_libre');
        }
        if (this.saveSystem.get().totalMiniBosses >= 2 && this.saveSystem.unlockCharacter('martin')) {
          this.unlockedThisRun.push('Martín el Campanero desbloqueado');
          this.tryUnlockAchievement('campanero_libre');
        }
        this.ui.showToast('¡El Comendador dejó un Cofre!');
      } else {
        const gemKind: PickupKind = isElite || def.xp >= 5 ? 'xp_red' : def.xp >= 3 ? 'xp_green' : 'xp_blue';
        this.pickups.spawn(gemKind, x, z, isElite ? def.xp * 3 : def.xp);
        if (Math.random() < def.goldChance + this.player.stats.luck * 0.15) {
          this.pickups.spawn('gold', x + 0.4, z - 0.3, isElite ? 15 : 5);
        }
      }

      if (this.runKills === 50) this.tryUnlockAchievement('primera_guardia');
      if (this.runKills === 250) this.tryUnlockAchievement('cazador_nocturno');
    } else {
      this.sound.playHit(false);
    }
  };

  private handleBreakDrop = (x: number, z: number, drop: PickupKind, value: number): void => {
    this.sound.playBreak();
    this.particles.burst(x, 0.6, z, 0x8d633d, 9, 4.2, 0.9);
    this.pickups.spawn(drop, x, z, value);
  };

  private loop(now: number): void {
    const rawDt = (now - this.lastRaf) / 1000;
    this.lastRaf = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    this.fpsSmooth = this.fpsSmooth * 0.92 + (1 / dt) * 0.08;
    this.elapsed += dt;

    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      if (this.flashTimer <= 0) this.flashEl.style.opacity = '0';
    }

    this.map.update(this.elapsed);

    if (this.state === 'menu') {
      this.renderer.updateCamera(0, 0, dt, true, this.elapsed);
      this.weather.update(dt, this.elapsed, 0, 0);
      this.updateLanternPool(0, 0);
      this.renderer.render();
      this.rafId = requestAnimationFrame((t) => this.loop(t));
      return;
    }

    if (this.state === 'playing') {
      this.stepSimulation(dt);
    } else {
      // Keep ambient weather alive on paused/levelup modals
      this.weather.update(dt * 0.2, this.elapsed, this.player.x, this.player.z);
    }

    this.renderer.render();
    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  private stepSimulation(dt: number): void {
    this.runTime += dt;
    if (this.runTime >= 300) this.tryUnlockAchievement('vigilia_5');
    if (this.runTime >= 480 && this.saveSystem.unlockCharacter('martin')) {
      this.unlockedThisRun.push('Martín el Campanero desbloqueado');
      this.tryUnlockAchievement('campanero_libre');
    }
    if (this.runTime >= 600) this.tryUnlockAchievement('vigilia_10');

    // Movement
    this.input.getMoveVector(this.moveVec);
    const hasteMult = this.player.hasteTimer > 0 ? 1.25 : 1.0;
    const spd = this.player.stats.moveSpeed * hasteMult;
    const resolved = this.map.resolveCollisions(
      this.player.x + this.moveVec.x * spd * dt,
      this.player.z + this.moveVec.z * spd * dt,
      this.player.radius,
      false
    );
    this.player.x = resolved.x;
    this.player.z = resolved.z;

    // Santa Cecilia atrium aura & zone banner
    this.player.inAtrium = this.map.isInSantaCeciliaAtrium(this.player.x, this.player.z);
    const zone = this.map.getCurrentZone(this.player.x, this.player.z);
    if (zone.id !== this.currentZoneId) {
      this.currentZoneId = zone.id;
      this.ui.showZoneBanner(zone.name, zone.subtitle);
    }

    // Relic altars interaction (free XP burst + Sobao + gold)
    for (const a of this.map.altars) {
      if (a.used) continue;
      if (Math.hypot(this.player.x - a.x, this.player.z - a.z) < 2.2) {
        a.used = true;
        a.mesh.visible = false;
        this.sound.playChest(false);
        this.particles.burst(a.x, 1.5, a.z, 0xffd166, 16, 5.5, 1.1);
        this.runGold += 35;
        this.pickups.spawn('quesada', a.x + 1.2, a.z, 55);
        this.pickups.spawn('magnet', a.x - 1.2, a.z, 1);
        this.ui.showToast('Reliquia recogida · +35 Oro');
      }
    }

    this.player.updateVisuals(dt, this.elapsed, this.moveVec.magnitude, this.moveVec.x, this.moveVec.z);

    // Move lantern light with player
    this.renderer.playerLantern.position.set(this.player.x - 0.35, 2.75, this.player.z + 0.35);

    // Spawning waves & bosses
    this.waveDirector.update(dt, this.runTime, this.player.x, this.player.z, this.map, this.enemies, (name, isFinal) => {
      this.sound.playChurchBell(true);
      this.renderer.addShake(isFinal ? 0.55 : 0.35, 0.45);
      this.ui.showZoneBanner(name, isFinal ? 'La batalla final ha comenzado' : 'Las campanas de Santa Cecilia tañen');
    });

    // Combat weapons
    this.weapons.update(
      dt,
      this.player,
      this.enemies,
      this.particles,
      this.breakables,
      this.sound,
      this.handleEnemyHit,
      this.handleBreakDrop,
      (color, op) => this.triggerScreenFlash(color, op)
    );

    // Enemies update
    this.enemies.update(
      dt,
      this.elapsed,
      this.player.x,
      this.player.z,
      this.player.radius,
      this.map,
      (dmg) => {
        const res = this.player.takeDamage(dmg);
        if (res.took) {
          this.sound.playPlayerHurt();
          this.renderer.addShake(0.28, 0.16);
          this.triggerScreenFlash('rgba(165, 28, 24, 0.85)', 0.24);
          this.spawnFloatingText(this.player.x, 2.4, this.player.z, `-${res.actual}`, 'crit');
          if (res.dead) this.finishRun(false);
        }
      },
      (bx, bz) => {
        for (let i = 0; i < 4; i++) {
          const a = Math.random() * Math.PI * 2;
          this.enemies.spawn('lobo', bx + Math.cos(a) * 3.5, bz + Math.sin(a) * 3.5, 1.8, false);
        }
      }
    );

    // Pickups update
    this.pickups.update(dt, this.elapsed, this.player.x, this.player.z, this.player.stats.magnetRadius, (ev) => {
      if (ev.kind.startsWith('xp_')) {
        this.sound.playGem();
        if (this.player.addXp(ev.value)) {
          if (this.state === 'playing') this.openLevelUp();
          else this.pendingLevelUps += 1;
        }
      } else if (ev.kind === 'gold') {
        this.sound.playPickup();
        this.runGold += Math.round(ev.value);
      } else if (ev.kind === 'sobao') {
        this.sound.playPickup();
        const h = this.player.heal(ev.value);
        this.spawnFloatingText(this.player.x, 2.3, this.player.z, `+${h}`, 'heal');
        this.ui.showToast('Sobao Pasiego · Vida restaurada');
      } else if (ev.kind === 'quesada') {
        this.sound.playPickup();
        const h = this.player.heal(ev.value);
        this.player.hasteTimer = 6;
        this.spawnFloatingText(this.player.x, 2.3, this.player.z, `+${h}`, 'heal');
        this.ui.showToast('Quesada Pasiega · Vida y Prisa');
      } else if (ev.kind === 'magnet') {
        this.sound.playLevelUp();
        this.pickups.triggerGlobalMagnet();
        this.ui.showToast('Imán de las Merindades');
      } else if (ev.kind === 'flash') {
        this.sound.playThunder();
        this.triggerScreenFlash('rgba(254, 240, 138, 0.92)', 0.55);
        this.renderer.addShake(0.4, 0.25);
        this.enemies.killAllNonBoss(this.handleEnemyHit);
      } else if (ev.kind === 'chest') {
        this.openChest();
      }
    });

    this.particles.update(dt);
    this.weather.update(dt, this.elapsed, this.player.x, this.player.z);
    this.renderer.updateCamera(this.player.x, this.player.z, dt, false, this.elapsed);
    this.updateLanternPool(this.player.x, this.player.z);

    // Update floating player HP bar above Montero
    this.renderer.projectToScreen(this.player.x, 2.85, this.player.z, this.projOut);
    if (this.projOut.visible) {
      this.playerHpBarEl.style.left = `${this.projOut.x}px`;
      this.playerHpBarEl.style.top = `${this.projOut.y}px`;
      this.playerHpFillEl.style.width = `${Math.max(0, (this.player.hp / this.player.stats.maxHp) * 100).toFixed(1)}%`;
    }

    // Update HUD & throttled minimap
    this.ui.updateHud(
      {
        level: this.player.level,
        xpPct: this.player.xp / Math.max(1, this.player.xpToNext),
        timeSec: this.runTime,
        kills: this.runKills,
        gold: this.runGold,
        zoneName: zone.name,
        inAtrium: this.player.inAtrium,
        bossName: this.enemies.bossName,
        bossHpPct: this.enemies.bossHp / Math.max(1, this.enemies.bossMaxHp),
        weapons: this.weapons.weapons,
        passives: this.weapons.passives,
        muted: this.saveSystem.get().settings.muted,
        showFps: this.saveSystem.get().settings.showFps,
        fps: this.fpsSmooth,
      },
      dt
    );

    this.minimapTimer -= dt;
    if (this.minimapTimer <= 0) {
      this.minimapTimer = 0.14;
      const bossPos =
        this.enemies.bossIndex !== -1
          ? { x: this.enemies.px[this.enemies.bossIndex], z: this.enemies.pz[this.enemies.bossIndex] }
          : null;
      this.ui.minimap.render(this.map, this.player.x, this.player.z, this.pickups.chestMarkers, bossPos);
    }
  }

  private updateLanternPool(px: number, pz: number): void {
    this.lightReqs.length = 0;

    if (this.weapons.lightningFlashIntensity > 1) {
      this.lightReqs.push({
        x: this.weapons.lightningFlashX,
        y: 8,
        z: this.weapons.lightningFlashZ,
        color: 0xbbe8ff,
        intensity: this.weapons.lightningFlashIntensity,
        distance: 32,
      });
    }

    // Sort nearest 4 lanterns without allocating a new array per lantern
    const lanterns = this.map.lanterns;
    const candidates: { idx: number; dSq: number }[] = [];
    for (let i = 0; i < lanterns.length; i++) {
      const l = lanterns[i];
      const dx = l.x - px;
      const dz = l.z - pz;
      candidates.push({ idx: i, dSq: dx * dx + dz * dz });
    }
    candidates.sort((a, b) => a.dSq - b.dSq);
    const maxSlots = Math.min(4 - this.lightReqs.length, candidates.length);
    for (let i = 0; i < maxSlots; i++) {
      const l = lanterns[candidates[i].idx];
      const flick = 0.94 + Math.sin(this.elapsed * 9.5 + i * 2.1) * 0.06;
      this.lightReqs.push({
        x: l.x,
        y: l.y,
        z: l.z,
        color: l.color,
        intensity: l.intensity * flick,
        distance: l.distance,
      });
    }
    this.renderer.updateLanternPool(this.lightReqs);
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.input.dispose();
    this.joystick.dispose();
    this.renderer.dispose();
  }
}
