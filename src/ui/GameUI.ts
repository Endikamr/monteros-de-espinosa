// Complete UI view layer for Monteros de Espinosa: TitleScreen, HUD, LevelUp, Chest, Pause, Shop, Bestiary/Achievements, Settings, and EndScreen.

import { CHARACTERS, getCharacterById } from '../data/characters';
import { getWeaponDef } from '../data/weapons';
import { getPassiveDef } from '../data/passives';
import { BESTIARY_ORDER, ENEMY_DEFS } from '../data/enemies';
import { getUpgradeCost, PERMANENT_UPGRADES } from '../data/upgrades';
import { ACHIEVEMENTS } from '../data/achievements';
import type { GameSettings, QualityPreset, SaveData } from '../engine/SaveSystem';
import type { ActiveWeapon } from '../weapons/WeaponSystem';
import { getItemIcon, PICKUP_ICONS, UI_ICONS } from './icons';
import { Minimap } from './Minimap';

export interface UpgradeChoice {
  kind: 'weapon' | 'passive' | 'heal' | 'gold';
  id: string;
  name: string;
  meta: string;
  description: string;
  synergyLabel?: string;
}

export interface ChestReward {
  evolution?: { weaponId: string; evolvedName: string; description: string };
  upgraded?: { name: string; newLevel: number; id: string };
  gold: number;
}

export interface HudSnapshot {
  level: number;
  xpPct: number;
  timeSec: number;
  kills: number;
  gold: number;
  zoneName: string;
  inAtrium: boolean;
  bossName: string;
  bossHpPct: number;
  weapons: ActiveWeapon[];
  passives: Record<string, number>;
  muted: boolean;
  showFps: boolean;
  fps: number;
}

export interface GameUICallbacks {
  onStartRun: (characterId: string) => void;
  onUnlockCharacter: (characterId: string) => void;
  onSelectUpgrade: (index: number) => void;
  onCloseChest: () => void;
  onResume: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onRestart: () => void;
  onQuitToMenu: () => void;
  onBuyUpgrade: (upgradeId: string) => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onResetProgress: () => void;
  onPlayClick: () => void;
}

export function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export class GameUI {
  private readonly root: HTMLElement;
  private readonly cb: GameUICallbacks;
  public readonly minimap = new Minimap();

  private selectedCharId = 'sancho';
  private activeModal: 'none' | 'shop' | 'bestiary' | 'settings' = 'none';
  private bestiaryTab: 'enemies' | 'achievements' | 'records' = 'enemies';
  private zoneBannerTimer = 0;

  // Cached HUD DOM refs for fast 0-layout-thrash updates
  private hudXpFill: HTMLElement | null = null;
  private hudLvl: HTMLElement | null = null;
  private hudTimer: HTMLElement | null = null;
  private hudZone: HTMLElement | null = null;
  private hudAtrium: HTMLElement | null = null;
  private hudKills: HTMLElement | null = null;
  private hudGold: HTMLElement | null = null;
  private hudWeapons: HTMLElement | null = null;
  private hudPassives: HTMLElement | null = null;
  private hudBossWrap: HTMLElement | null = null;
  private hudBossName: HTMLElement | null = null;
  private hudBossFill: HTMLElement | null = null;
  private hudFps: HTMLElement | null = null;
  private hudZoneBanner: HTMLElement | null = null;
  private hudMuteBtn: HTMLButtonElement | null = null;
  private lastLoadoutKey = '';

  constructor(root: HTMLElement, callbacks: GameUICallbacks) {
    this.root = root;
    this.cb = callbacks;
  }

  public showToast(text: string): void {
    const old = document.querySelector('.toast');
    old?.remove();
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    document.body.appendChild(el);
    window.setTimeout(() => el.remove(), 2900);
  }

  public renderTitle(save: SaveData): void {
    this.clearHudRefs();
    if (!save.unlockedCharacters.includes(this.selectedCharId)) {
      this.selectedCharId = 'sancho';
    }
    const cardsHtml = CHARACTERS.map((ch) => {
      const unlocked = save.unlockedCharacters.includes(ch.id);
      const selected = ch.id === this.selectedCharId;
      return `
        <div class="char-card ${selected ? 'selected' : ''} ${unlocked ? '' : 'locked'}" data-char="${ch.id}" id="char-${ch.id}">
          <img class="char-portrait" src="${ch.portrait}" alt="${ch.name}" />
          <div class="char-info">
            <div class="char-name">${unlocked ? '' : UI_ICONS.lock.replace('<svg ', '<svg style="width:13px;height:13px;vertical-align:-2px;margin-right:4px" ')}${ch.name}</div>
            <div class="char-title">${ch.title}</div>
            <ul class="char-perks">
              ${unlocked ? ch.perkLabels.map((p) => `<li>• ${p}</li>`).join('') : `<li>${ch.unlockHint}</li>`}
            </ul>
            ${
              unlocked
                ? ''
                : `<button class="btn char-unlock-btn" data-unlock="${ch.id}" ${save.gold < ch.unlockCost ? 'disabled' : ''}>Desbloquear · ${ch.unlockCost} Oro</button>`
            }
          </div>
        </div>
      `;
    }).join('');

    this.root.innerHTML = `
      <div class="title-screen" style="background-image: linear-gradient(180deg, rgba(6, 10, 15, 0.72) 0%, rgba(6, 10, 15, 0.22) 42%, rgba(6, 10, 15, 0.88) 100%), url('./assets/art/cover.jpg')">
        <div class="title-header">
          <div class="brand-block">
            <h1>MONTEROS DE ESPINOSA</h1>
            <p class="brand-sub">La Guardia de la Noche · Año 1006</p>
          </div>
          <div class="gold-pill">${UI_ICONS.coin}<span>${save.gold}</span></div>
        </div>

        <div class="title-body">
          <div class="char-grid">${cardsHtml}</div>
          <div class="title-actions">
            <div class="nav-buttons">
              <button class="btn" id="btn-shop">Tienda</button>
              <button class="btn" id="btn-bestiary">Bestiario y Logros</button>
              <button class="btn" id="btn-settings">Ajustes</button>
            </div>
            <button class="btn btn-primary" id="btn-play">Comenzar Vigilia</button>
          </div>
        </div>
      </div>
      <div id="modal-slot"></div>
    `;

    this.root.querySelectorAll<HTMLElement>('[data-char]').forEach((card) => {
      card.addEventListener('click', (e) => {
        const target = e.target as HTMLElement;
        if (target.closest('[data-unlock]')) return;
        const id = card.dataset.char!;
        if (!save.unlockedCharacters.includes(id)) return;
        this.cb.onPlayClick();
        this.selectedCharId = id;
        this.renderTitle(save);
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-unlock]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.unlock!;
        this.cb.onUnlockCharacter(id);
      });
    });

    this.root.querySelector('#btn-play')?.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.cb.onStartRun(this.selectedCharId);
    });
    this.root.querySelector('#btn-shop')?.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.activeModal = 'shop';
      this.renderSubModal(save);
    });
    this.root.querySelector('#btn-bestiary')?.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.activeModal = 'bestiary';
      this.renderSubModal(save);
    });
    this.root.querySelector('#btn-settings')?.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.activeModal = 'settings';
      this.renderSubModal(save);
    });

    this.renderSubModal(save);
  }

  public refreshSubModal(save: SaveData): void {
    if (this.activeModal !== 'none') {
      this.renderSubModal(save);
    }
  }

  private renderSubModal(save: SaveData): void {
    const slot = this.root.querySelector('#modal-slot');
    if (!slot) return;
    if (this.activeModal === 'none') {
      slot.innerHTML = '';
      return;
    }

    if (this.activeModal === 'shop') {
      const items = PERMANENT_UPGRADES.map((u) => {
        const rank = save.upgrades[u.id] ?? 0;
        const maxed = rank >= u.maxRank;
        const cost = getUpgradeCost(u, rank);
        const dots = Array.from({ length: u.maxRank }, (_, i) => `<span class="rank-dot ${i < rank ? 'filled' : ''}"></span>`).join('');
        return `
          <div class="list-item">
            <div class="list-item-head">
              <strong style="font-family:var(--font-display);font-size:14px">${u.name}</strong>
              <div class="rank-dots">${dots}</div>
            </div>
            <div style="font-size:12px;color:#c2cbd6">${u.description}</div>
            <div style="font-size:11px;color:var(--brass)">${u.perRankLabel}</div>
            <button class="btn" data-buy="${u.id}" ${maxed || save.gold < cost ? 'disabled' : ''} style="margin-top:4px;padding:7px 12px;font-size:12px">
              ${maxed ? 'Nivel Máximo' : `Mejorar · ${cost} Oro`}
            </button>
          </div>
        `;
      }).join('');

      slot.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-panel">
            <div class="modal-header">
              <h2>Mejoras Permanentes</h2>
              <div style="display:flex;align-items:center;gap:10px">
                <span class="gold-pill">${UI_ICONS.coin}<span>${save.gold}</span></span>
                <button class="btn" id="close-modal">Cerrar</button>
              </div>
            </div>
            <div class="list-grid">${items}</div>
          </div>
        </div>
      `;
      slot.querySelectorAll<HTMLButtonElement>('[data-buy]').forEach((b) => {
        b.addEventListener('click', () => this.cb.onBuyUpgrade(b.dataset.buy!));
      });
    } else if (this.activeModal === 'bestiary') {
      let content = '';
      if (this.bestiaryTab === 'enemies') {
        content = `<div class="list-grid">` + BESTIARY_ORDER.map((id) => {
          const def = ENEMY_DEFS[id];
          const entry = save.bestiary[id];
          const seen = Boolean(entry?.discovered);
          return `
            <div class="list-item">
              <div class="list-item-head">
                <strong style="font-family:var(--font-display);font-size:14px;color:${seen ? 'var(--parchment)' : 'var(--muted)'}">${seen ? def.name : 'Criatura Desconocida'}</strong>
                <span style="font-size:11px;color:var(--brass)">${seen ? `${entry.kills} bajas` : 'No hallada'}</span>
              </div>
              <div style="font-size:11px;color:var(--muted)">Zona: ${def.zone}</div>
              <div style="font-size:12px;color:#c2cbd6">${seen ? def.lore : 'Sobrevive en la noche de Espinosa para descubrir esta amenaza.'}</div>
            </div>
          `;
        }).join('') + `</div>`;
      } else if (this.bestiaryTab === 'achievements') {
        content = `<div class="list-grid">` + ACHIEVEMENTS.map((a) => {
          const done = save.achievements.includes(a.id);
          return `
            <div class="list-item" style="border-color:${done ? 'var(--brass)' : 'var(--border-iron)'}">
              <div class="list-item-head">
                <strong style="font-family:var(--font-display);font-size:13px;color:${done ? 'var(--brass-bright)' : 'var(--parchment)'}">${done ? '★ ' : ''}${a.name}</strong>
                <span style="font-size:11px;color:${done ? 'var(--moss)' : 'var(--muted)'}">${done ? 'Completado' : `+${a.rewardGold} oro`}</span>
              </div>
              <div style="font-size:12px;color:#c2cbd6">${a.description}</div>
            </div>
          `;
        }).join('') + `</div>`;
      } else {
        const rows = save.records.length
          ? save.records.map((r) => {
              const ch = getCharacterById(r.characterId);
              return `
                <div class="setting-row" style="font-size:12.5px">
                  <div><strong>${ch.name}</strong> · <span style="color:${r.victory ? 'var(--brass-bright)' : 'var(--muted)'}">${r.victory ? 'Victoria' : 'Vigilia'}</span></div>
                  <div>${formatTime(r.timeSec)} · ${r.kills} bajas · Nv ${r.level} · ${r.gold} oro</div>
                </div>
              `;
            }).join('')
          : `<p style="color:var(--muted);font-size:13px">Aún no hay partidas registradas.</p>`;
        content = `
          <div class="stats-grid">
            <div class="stat-box"><div class="val">${formatTime(save.bestTimeSec)}</div><div class="lbl">Mejor Tiempo</div></div>
            <div class="stat-box"><div class="val">${save.bestKills}</div><div class="lbl">Más Bajas</div></div>
            <div class="stat-box"><div class="val">${save.bestLevel}</div><div class="lbl">Nivel Máx</div></div>
            <div class="stat-box"><div class="val">${save.victories}</div><div class="lbl">Victorias</div></div>
          </div>
          ${rows}
        `;
      }

      slot.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-panel">
            <div class="modal-header">
              <h2>Crónicas de la Villa</h2>
              <button class="btn" id="close-modal">Cerrar</button>
            </div>
            <div class="tabs">
              <button class="tab-btn ${this.bestiaryTab === 'enemies' ? 'active' : ''}" data-tab="enemies">Bestiario</button>
              <button class="tab-btn ${this.bestiaryTab === 'achievements' ? 'active' : ''}" data-tab="achievements">Logros (${save.achievements.length}/${ACHIEVEMENTS.length})</button>
              <button class="tab-btn ${this.bestiaryTab === 'records' ? 'active' : ''}" data-tab="records">Récords</button>
            </div>
            ${content}
          </div>
        </div>
      `;
      slot.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((t) => {
        t.addEventListener('click', () => {
          this.cb.onPlayClick();
          this.bestiaryTab = t.dataset.tab as 'enemies' | 'achievements' | 'records';
          this.renderSubModal(save);
        });
      });
    } else if (this.activeModal === 'settings') {
      const s = save.settings;
      slot.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal-panel" style="width:min(520px,100%)">
            <div class="modal-header">
              <h2>Ajustes</h2>
              <button class="btn" id="close-modal">Cerrar</button>
            </div>
            <div class="setting-row">
              <span>Calidad gráfica</span>
              <select id="opt-quality" class="btn" style="padding:6px 10px;font-family:var(--font-body)">
                <option value="high" ${s.quality === 'high' ? 'selected' : ''}>Alta (Sombras 2K)</option>
                <option value="balanced" ${s.quality === 'balanced' ? 'selected' : ''}>Equilibrada</option>
                <option value="mobile" ${s.quality === 'mobile' ? 'selected' : ''}>Móvil (Máximo FPS)</option>
              </select>
            </div>
            <div class="setting-row">
              <span>Lluvia nocturna</span>
              <input id="opt-rain" type="checkbox" ${s.rain ? 'checked' : ''} style="width:20px;height:20px" />
            </div>
            <div class="setting-row">
              <span>Volumen (${Math.round(s.volume * 100)}%)</span>
              <input id="opt-vol" type="range" min="0" max="1" step="0.05" value="${s.volume}" style="width:150px" />
            </div>
            <div class="setting-row">
              <span>Silenciar audio</span>
              <input id="opt-mute" type="checkbox" ${s.muted ? 'checked' : ''} style="width:20px;height:20px" />
            </div>
            <div class="setting-row">
              <span>Mostrar contador FPS</span>
              <input id="opt-fps" type="checkbox" ${s.showFps ? 'checked' : ''} style="width:20px;height:20px" />
            </div>
            <div class="setting-row" style="border-bottom:none">
              <span style="color:#f87171;font-size:13px">Reiniciar progreso local</span>
              <button class="btn" id="opt-reset" style="padding:6px 12px;font-size:12px;border-color:#9f2d24;color:#fca5a5">Borrar datos</button>
            </div>
          </div>
        </div>
      `;
      slot.querySelector<HTMLSelectElement>('#opt-quality')?.addEventListener('change', (e) => {
        this.cb.onUpdateSettings({ quality: (e.target as HTMLSelectElement).value as QualityPreset });
      });
      slot.querySelector<HTMLInputElement>('#opt-rain')?.addEventListener('change', (e) => {
        this.cb.onUpdateSettings({ rain: (e.target as HTMLInputElement).checked });
      });
      slot.querySelector<HTMLInputElement>('#opt-vol')?.addEventListener('input', (e) => {
        this.cb.onUpdateSettings({ volume: Number((e.target as HTMLInputElement).value) });
      });
      slot.querySelector<HTMLInputElement>('#opt-mute')?.addEventListener('change', (e) => {
        this.cb.onUpdateSettings({ muted: (e.target as HTMLInputElement).checked });
      });
      slot.querySelector<HTMLInputElement>('#opt-fps')?.addEventListener('change', (e) => {
        this.cb.onUpdateSettings({ showFps: (e.target as HTMLInputElement).checked });
      });
      slot.querySelector('#opt-reset')?.addEventListener('click', () => {
        if (window.confirm('¿Seguro que deseas borrar todo el oro, mejoras y récords?')) {
          this.cb.onResetProgress();
          this.activeModal = 'none';
        }
      });
    }

    slot.querySelector('#close-modal')?.addEventListener('click', () => {
      this.cb.onPlayClick();
      this.activeModal = 'none';
      slot.innerHTML = '';
    });
  }

  public mountHud(): void {
    this.activeModal = 'none';
    this.lastLoadoutKey = '';
    this.root.innerHTML = `
      <div class="hud">
        <div class="xp-bar-track"><div class="xp-bar-fill" id="hud-xp-fill"></div></div>
        <div class="hud-top">
          <div class="hud-left-stack">
            <div class="hud-lvl-badge"><span class="lvl" id="hud-lvl">NV 1</span></div>
            <div class="loadout-row" id="hud-weapons"></div>
            <div class="loadout-row" id="hud-passives"></div>
          </div>

          <div class="hud-center">
            <div class="hud-timer" id="hud-timer">00:00</div>
            <div class="hud-zone" id="hud-zone">Plaza de Sancho García</div>
            <div class="atrium-badge" id="hud-atrium" style="display:none">Atrio Sagrado · +Defensa</div>
          </div>

          <div class="hud-right">
            <div class="hud-stats-row">
              <div class="stat-chip">${UI_ICONS.skull}<span id="hud-kills">0</span></div>
              <div class="stat-chip">${UI_ICONS.coin}<span id="hud-gold">0</span></div>
            </div>
            <div class="hud-controls">
              <button class="btn-icon" id="hud-mute" title="Silenciar (M)">${UI_ICONS.soundOn}</button>
              <button class="btn-icon" id="hud-fs" title="Pantalla completa">${UI_ICONS.fullscreen}</button>
              <button class="btn-icon" id="hud-pause" title="Pausa (Esc)">${UI_ICONS.pause}</button>
            </div>
          </div>
        </div>

        <div class="boss-bar-wrap" id="hud-boss-wrap" style="display:none">
          <div class="boss-name" id="hud-boss-name"></div>
          <div class="boss-bar-track"><div class="boss-bar-fill" id="hud-boss-fill"></div></div>
        </div>

        <div class="zone-banner" id="hud-zone-banner"><h2></h2><p></p></div>
        <div class="minimap-wrap" id="hud-minimap"></div>
        <div class="fps-chip" id="hud-fps" style="display:none">60 FPS</div>
        <div id="hud-modal-slot"></div>
      </div>
    `;

    this.hudXpFill = this.root.querySelector('#hud-xp-fill');
    this.hudLvl = this.root.querySelector('#hud-lvl');
    this.hudTimer = this.root.querySelector('#hud-timer');
    this.hudZone = this.root.querySelector('#hud-zone');
    this.hudAtrium = this.root.querySelector('#hud-atrium');
    this.hudKills = this.root.querySelector('#hud-kills');
    this.hudGold = this.root.querySelector('#hud-gold');
    this.hudWeapons = this.root.querySelector('#hud-weapons');
    this.hudPassives = this.root.querySelector('#hud-passives');
    this.hudBossWrap = this.root.querySelector('#hud-boss-wrap');
    this.hudBossName = this.root.querySelector('#hud-boss-name');
    this.hudBossFill = this.root.querySelector('#hud-boss-fill');
    this.hudFps = this.root.querySelector('#hud-fps');
    this.hudZoneBanner = this.root.querySelector('#hud-zone-banner');
    this.hudMuteBtn = this.root.querySelector('#hud-mute');

    this.root.querySelector('#hud-minimap')?.appendChild(this.minimap.canvas);
    this.hudMuteBtn?.addEventListener('click', () => this.cb.onToggleMute());
    this.root.querySelector('#hud-fs')?.addEventListener('click', () => this.cb.onToggleFullscreen());
    this.root.querySelector('#hud-pause')?.addEventListener('click', () => this.cb.onTogglePause());
  }

  private clearHudRefs(): void {
    this.hudXpFill = null;
    this.hudLvl = null;
    this.hudTimer = null;
    this.hudZone = null;
    this.hudAtrium = null;
    this.hudKills = null;
    this.hudGold = null;
    this.hudWeapons = null;
    this.hudPassives = null;
    this.hudBossWrap = null;
    this.hudBossName = null;
    this.hudBossFill = null;
    this.hudFps = null;
    this.hudZoneBanner = null;
    this.hudMuteBtn = null;
  }

  public showZoneBanner(name: string, subtitle: string): void {
    if (!this.hudZoneBanner) return;
    const h2 = this.hudZoneBanner.querySelector('h2');
    const p = this.hudZoneBanner.querySelector('p');
    if (h2) h2.textContent = name;
    if (p) p.textContent = subtitle;
    this.hudZoneBanner.classList.add('show');
    this.zoneBannerTimer = 2.8;
  }

  public updateHud(snap: HudSnapshot, dt: number): void {
    if (!this.hudXpFill) return;
    this.hudXpFill.style.width = `${Math.min(100, Math.max(0, snap.xpPct * 100)).toFixed(1)}%`;
    if (this.hudLvl) this.hudLvl.textContent = `NV ${snap.level}`;
    if (this.hudTimer) this.hudTimer.textContent = formatTime(snap.timeSec);
    if (this.hudZone) this.hudZone.textContent = snap.zoneName;
    if (this.hudAtrium) this.hudAtrium.style.display = snap.inAtrium ? 'inline-flex' : 'none';
    if (this.hudKills) this.hudKills.textContent = String(snap.kills);
    if (this.hudGold) this.hudGold.textContent = String(snap.gold);
    if (this.hudMuteBtn) this.hudMuteBtn.innerHTML = snap.muted ? UI_ICONS.soundOff : UI_ICONS.soundOn;

    if (this.hudBossWrap && this.hudBossName && this.hudBossFill) {
      if (snap.bossName) {
        this.hudBossWrap.style.display = 'block';
        this.hudBossName.textContent = snap.bossName;
        this.hudBossFill.style.width = `${Math.max(0, Math.min(100, snap.bossHpPct * 100)).toFixed(1)}%`;
      } else {
        this.hudBossWrap.style.display = 'none';
      }
    }

    if (this.hudFps) {
      this.hudFps.style.display = snap.showFps ? 'block' : 'none';
      if (snap.showFps) this.hudFps.textContent = `${Math.round(snap.fps)} FPS`;
    }

    if (this.zoneBannerTimer > 0 && this.hudZoneBanner) {
      this.zoneBannerTimer -= dt;
      if (this.zoneBannerTimer <= 0) this.hudZoneBanner.classList.remove('show');
    }

    const loadoutKey =
      snap.weapons.map((w) => `${w.id}:${w.level}:${w.evolved ? 1 : 0}`).join(',') +
      '|' +
      Object.entries(snap.passives).map(([k, v]) => `${k}:${v}`).join(',');
    if (loadoutKey !== this.lastLoadoutKey) {
      this.lastLoadoutKey = loadoutKey;
      if (this.hudWeapons) {
        this.hudWeapons.innerHTML = snap.weapons
          .map((w) => {
            const def = getWeaponDef(w.id);
            return `<div class="slot-icon ${w.evolved ? 'evolved' : ''}" title="${w.evolved ? def.evolvedName : def.name}">${getItemIcon(w.id)}<span class="slot-lvl">${w.evolved ? '★' : w.level}</span></div>`;
          })
          .join('');
      }
      if (this.hudPassives) {
        this.hudPassives.innerHTML = Object.entries(snap.passives)
          .map(([id, lvl]) => {
            const def = getPassiveDef(id);
            return `<div class="slot-icon passive" title="${def.name}">${getItemIcon(id)}<span class="slot-lvl">${lvl}</span></div>`;
          })
          .join('');
      }
    }
  }

  public showLevelUp(level: number, choices: UpgradeChoice[]): void {
    const slot = this.root.querySelector('#hud-modal-slot');
    if (!slot) return;
    const cards = choices
      .map((c, idx) => {
        const icon = c.kind === 'heal' ? PICKUP_ICONS.sobao : c.kind === 'gold' ? PICKUP_ICONS.gold : getItemIcon(c.id);
        return `
          <button class="upgrade-card ${c.synergyLabel ? 'synergy' : ''}" data-pick="${idx}" id="upgrade-card-${idx}">
            <div class="card-icon">${icon}</div>
            <div class="card-meta">${c.meta}</div>
            <div class="card-title">${c.name}</div>
            <div class="card-desc">${c.description}</div>
            ${c.synergyLabel ? `<div class="synergy-tag">${c.synergyLabel}</div>` : ''}
          </button>
        `;
      })
      .join('');

    slot.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-panel">
          <div class="modal-header">
            <h2>Nivel ${level} · Elige una Mejora</h2>
            <span style="font-size:12px;color:var(--muted)">Teclas 1 / 2 / 3</span>
          </div>
          <div class="cards-grid">${cards}</div>
        </div>
      </div>
    `;
    slot.querySelectorAll<HTMLButtonElement>('[data-pick]').forEach((btn) => {
      btn.addEventListener('click', () => this.cb.onSelectUpgrade(Number(btn.dataset.pick)));
    });
  }

  public showChest(reward: ChestReward): void {
    const slot = this.root.querySelector('#hud-modal-slot');
    if (!slot) return;
    const isEvo = Boolean(reward.evolution);
    const body = reward.evolution
      ? `
        <div class="chest-emblem">${getItemIcon(reward.evolution.weaponId)}</div>
        <h3 style="font-family:var(--font-display);font-size:22px;color:var(--brass-bright);margin:6px 0">${reward.evolution.evolvedName}</h3>
        <p style="color:#d6dde6;font-size:14px;max-width:460px;margin:0 auto 12px">${reward.evolution.description}</p>
      `
      : reward.upgraded
      ? `
        <div class="chest-emblem">${getItemIcon(reward.upgraded.id)}</div>
        <h3 style="font-family:var(--font-display);font-size:20px;color:var(--brass-bright);margin:6px 0">${reward.upgraded.name} · Nivel ${reward.upgraded.newLevel}</h3>
      `
      : `<div class="chest-emblem">${PICKUP_ICONS.chest}</div>`;

    slot.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-panel" style="width:min(520px,100%)">
          <div class="modal-header">
            <h2>${isEvo ? 'Evolución Legendaria' : 'Cofre del Comendador'}</h2>
          </div>
          <div class="chest-box">
            ${body}
            <div class="gold-pill" style="margin-bottom:18px">${UI_ICONS.coin}<span>+${reward.gold} Oro</span></div>
            <div><button class="btn btn-primary" id="btn-chest-ok">Reclamar</button></div>
          </div>
        </div>
      </div>
    `;
    slot.querySelector('#btn-chest-ok')?.addEventListener('click', () => this.cb.onCloseChest());
  }

  public showPause(save: SaveData): void {
    const slot = this.root.querySelector('#hud-modal-slot');
    if (!slot) return;
    const s = save.settings;
    slot.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-panel" style="width:min(460px,100%)">
          <div class="modal-header">
            <h2>Vigilia en Pausa</h2>
          </div>
          <div class="setting-row">
            <span>Calidad gráfica</span>
            <select id="p-quality" class="btn" style="padding:5px 9px;font-family:var(--font-body)">
              <option value="high" ${s.quality === 'high' ? 'selected' : ''}>Alta</option>
              <option value="balanced" ${s.quality === 'balanced' ? 'selected' : ''}>Equilibrada</option>
              <option value="mobile" ${s.quality === 'mobile' ? 'selected' : ''}>Móvil</option>
            </select>
          </div>
          <div class="setting-row">
            <span>Lluvia nocturna</span>
            <input id="p-rain" type="checkbox" ${s.rain ? 'checked' : ''} style="width:19px;height:19px" />
          </div>
          <div class="setting-row">
            <span>Silenciar audio</span>
            <input id="p-mute" type="checkbox" ${s.muted ? 'checked' : ''} style="width:19px;height:19px" />
          </div>
          <div class="setting-row">
            <span>Mostrar FPS</span>
            <input id="p-fps" type="checkbox" ${s.showFps ? 'checked' : ''} style="width:19px;height:19px" />
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;margin-top:18px">
            <button class="btn btn-primary" id="p-resume">Continuar</button>
            <button class="btn" id="p-restart">Reiniciar partida</button>
            <button class="btn" id="p-menu">Volver al menú</button>
          </div>
        </div>
      </div>
    `;
    slot.querySelector<HTMLSelectElement>('#p-quality')?.addEventListener('change', (e) => {
      this.cb.onUpdateSettings({ quality: (e.target as HTMLSelectElement).value as QualityPreset });
    });
    slot.querySelector<HTMLInputElement>('#p-rain')?.addEventListener('change', (e) => {
      this.cb.onUpdateSettings({ rain: (e.target as HTMLInputElement).checked });
    });
    slot.querySelector<HTMLInputElement>('#p-mute')?.addEventListener('change', (e) => {
      this.cb.onUpdateSettings({ muted: (e.target as HTMLInputElement).checked });
    });
    slot.querySelector<HTMLInputElement>('#p-fps')?.addEventListener('change', (e) => {
      this.cb.onUpdateSettings({ showFps: (e.target as HTMLInputElement).checked });
    });
    slot.querySelector('#p-resume')?.addEventListener('click', () => this.cb.onResume());
    slot.querySelector('#p-restart')?.addEventListener('click', () => this.cb.onRestart());
    slot.querySelector('#p-menu')?.addEventListener('click', () => this.cb.onQuitToMenu());
  }

  public clearModal(): void {
    const slot = this.root.querySelector('#hud-modal-slot');
    if (slot) slot.innerHTML = '';
  }

  public showEndScreen(summary: {
    victory: boolean;
    timeSec: number;
    kills: number;
    level: number;
    gold: number;
    unlockedNotes: string[];
  }): void {
    const slot = this.root.querySelector('#hud-modal-slot');
    if (!slot) return;
    const notesHtml = summary.unlockedNotes.length
      ? `<div style="margin:10px 0;padding:10px;border:1px solid var(--border-brass);border-radius:4px;background:rgba(46,36,20,0.45);font-size:12.5px;color:var(--brass-bright)">${summary.unlockedNotes.map((n) => `<div>★ ${n}</div>`).join('')}</div>`
      : '';
    slot.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-panel" style="width:min(540px,100%);text-align:center">
          <h2 style="font-family:var(--font-display);font-size:clamp(22px,4vw,32px);color:${summary.victory ? 'var(--brass-bright)' : '#e06c65'};margin:4px 0 6px">
            ${summary.victory ? '¡Alba sobre Espinosa!' : 'La Noche ha Caído'}
          </h2>
          <p style="color:var(--muted);font-size:13px;margin:0 0 14px">
            ${summary.victory ? 'Has derrotado al Señor de la Niebla de Lunada y salvado la villa.' : 'Tu farol se apagó en las calles de Espinosa de los Monteros.'}
          </p>
          <div class="stats-grid">
            <div class="stat-box"><div class="val">${formatTime(summary.timeSec)}</div><div class="lbl">Tiempo</div></div>
            <div class="stat-box"><div class="val">${summary.kills}</div><div class="lbl">Bajas</div></div>
            <div class="stat-box"><div class="val">${summary.level}</div><div class="lbl">Nivel</div></div>
            <div class="stat-box"><div class="val">+${summary.gold}</div><div class="lbl">Oro</div></div>
          </div>
          ${notesHtml}
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:16px">
            <button class="btn btn-primary" id="end-restart">Nueva Vigilia</button>
            <button class="btn" id="end-menu">Menú Principal</button>
          </div>
        </div>
      </div>
    `;
    slot.querySelector('#end-restart')?.addEventListener('click', () => this.cb.onRestart());
    slot.querySelector('#end-menu')?.addEventListener('click', () => this.cb.onQuitToMenu());
  }
}
