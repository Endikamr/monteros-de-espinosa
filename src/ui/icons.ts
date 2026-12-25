// Detailed dark-fantasy SVG icons for weapons, evolutions, passives, pickups, and HUD controls.

const SVG_ATTRS = 'viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"';

export const WEAPON_ICONS: Record<string, string> = {
  alabarda: `<svg ${SVG_ATTRS} stroke-width="1.8">
    <path d="M7 28L23 6" stroke="#c89d66"/>
    <path d="M23 6L26 3L21 9" fill="#d9e2ec" stroke="#e2e8f0" stroke-width="1.5"/>
    <path d="M18 10C15 7 12 8 11 12C14 14 16 14 18 13" fill="#9fb3c8" stroke="#e2e8f0" stroke-width="1.4"/>
    <path d="M20 12L25 14L22 10" fill="#cbd5e1" stroke="#e2e8f0" stroke-width="1.2"/>
  </svg>`,
  farol: `<svg ${SVG_ATTRS} stroke-width="1.7">
    <path d="M13 6H19M14 6C14 4 18 4 18 6" stroke="#cbd5e1"/>
    <path d="M10 10H22L20 24H12L10 10Z" fill="rgba(245,158,11,0.22)" stroke="#e5b869"/>
    <path d="M16 13C18.5 16 18.5 19.5 16 21C13.5 19.5 13.5 16 16 13Z" fill="#fbbf24" stroke="#fef3c7" stroke-width="1"/>
    <path d="M11 24H21M12 27H20" stroke="#94a3b8"/>
  </svg>`,
  honda: `<svg ${SVG_ATTRS} stroke-width="1.8">
    <path d="M6 19C10 11 14 9 18 10C21 11 24 14 26 20" stroke="#b08968"/>
    <path d="M12 24C16 20 20 17 26 20" stroke="#c89d66" stroke-dasharray="2 2"/>
    <ellipse cx="16" cy="14" rx="4" ry="3" fill="#94a3b8" stroke="#e2e8f0" stroke-width="1.3"/>
    <circle cx="8" cy="24" r="2.2" fill="#cbd5e1" stroke="none"/>
  </svg>`,
  campana: `<svg ${SVG_ATTRS} stroke-width="1.7">
    <path d="M16 4V7" stroke="#eab308"/>
    <path d="M10 17C10 11 12.5 8 16 8C19.5 8 22 11 22 17L25 22H7L10 17Z" fill="rgba(217,168,78,0.32)" stroke="#e5b869"/>
    <circle cx="16" cy="24" r="2.3" fill="#f59e0b" stroke="#fef3c7" stroke-width="1"/>
    <path d="M5 13C3.5 15.5 3.5 18.5 5 21M27 13C28.5 15.5 28.5 18.5 27 21" stroke="#fbbf24" stroke-width="1.4"/>
  </svg>`,
  esporas: `<svg ${SVG_ATTRS} stroke-width="1.7">
    <path d="M13 6H19V11L23 18C24.5 21 22.5 26 16 26C9.5 26 7.5 21 9 18L13 11V6Z" fill="rgba(101,163,13,0.28)" stroke="#a3e635"/>
    <path d="M12 6H20" stroke="#d9f99d"/>
    <circle cx="13.5" cy="19" r="1.6" fill="#bef264" stroke="none"/>
    <circle cx="18.5" cy="21" r="2" fill="#84cc16" stroke="none"/>
    <circle cx="17" cy="15" r="1.1" fill="#ecfccb" stroke="none"/>
  </svg>`,
  ballesta: `<svg ${SVG_ATTRS} stroke-width="1.7">
    <path d="M7 22L24 7" stroke="#c89d66" stroke-width="2.1"/>
    <path d="M10 8C16 9 21 14 23 21" stroke="#94a3b8" stroke-width="2"/>
    <path d="M10 8L23 21" stroke="#cbd5e1" stroke-width="1.1" stroke-dasharray="1.5 1.5"/>
    <path d="M24 7L27 4L22 5L24 7Z" fill="#e2e8f0" stroke="#f8fafc" stroke-width="1"/>
  </svg>`,
  escudo: `<svg ${SVG_ATTRS} stroke-width="1.7">
    <path d="M16 4L26 8V16C26 22 21.5 26 16 28C10.5 26 6 22 6 16V8L16 4Z" fill="rgba(148,163,184,0.25)" stroke="#cbd5e1"/>
    <path d="M16 8V24M10 13H22" stroke="#d9a84e" stroke-width="2"/>
    <circle cx="16" cy="13" r="2.2" fill="#f59e0b" stroke="#fef3c7" stroke-width="1"/>
  </svg>`,
  tormenta: `<svg ${SVG_ATTRS} stroke-width="1.7">
    <path d="M18 3L9 17H16L13 29L24 13H17L18 3Z" fill="rgba(186,230,253,0.45)" stroke="#e0f2fe"/>
    <path d="M6 10L8 12M25 22L27 24" stroke="#7dd3fc" stroke-width="1.3"/>
  </svg>`,
};

export const PASSIVE_ICONS: Record<string, string> = {
  piedra_afilar: `<svg ${SVG_ATTRS} stroke-width="1.7">
    <path d="M6 21L18 7L26 12L14 26L6 21Z" fill="rgba(148,163,184,0.3)" stroke="#cbd5e1"/>
    <path d="M10 19L19 11" stroke="#fbbf24" stroke-width="1.5"/>
  </svg>`,
  aceite_santo: `<svg ${SVG_ATTRS} stroke-width="1.7">
    <path d="M16 4C16 4 9 13 9 19C9 23.2 12.1 26.5 16 26.5C19.9 26.5 23 23.2 23 19C23 13 16 4 16 4Z" fill="rgba(245,158,11,0.3)" stroke="#fbbf24"/>
    <path d="M13.5 19C13.5 21 14.5 22.5 16 23" stroke="#fef3c7" stroke-width="1.4"/>
  </svg>`,
  botas_montanesas: `<svg ${SVG_ATTRS} stroke-width="1.7">
    <path d="M11 6H18V17L25 21V25H8V18L11 16V6Z" fill="rgba(180,126,76,0.3)" stroke="#d4a373"/>
    <path d="M11 11H18M8 22H25" stroke="#fde68a" stroke-width="1.2"/>
  </svg>`,
  bronce_consagrado: `<svg ${SVG_ATTRS} stroke-width="1.7">
    <circle cx="16" cy="16" r="10" fill="rgba(217,119,6,0.22)" stroke="#e5b869"/>
    <path d="M16 9V23M11 14H21" stroke="#fbbf24" stroke-width="2"/>
  </svg>`,
  herbario: `<svg ${SVG_ATTRS} stroke-width="1.7">
    <path d="M7 25C7 14 14 7 25 7C25 18 18 25 7 25Z" fill="rgba(101,163,13,0.28)" stroke="#a3e635"/>
    <path d="M7 25L20 12" stroke="#d9f99d" stroke-width="1.5"/>
  </svg>`,
  cuerda_tensa: `<svg ${SVG_ATTRS} stroke-width="1.7">
    <circle cx="16" cy="16" r="9" stroke="#d4a373" stroke-width="2.4" stroke-dasharray="4 2"/>
    <circle cx="16" cy="16" r="4" stroke="#a88055" stroke-width="2"/>
  </svg>`,
  cota_velasco: `<svg ${SVG_ATTRS} stroke-width="1.7">
    <path d="M9 7L16 4L23 7L25 15L21 17V26H11V17L7 15L9 7Z" fill="rgba(148,163,184,0.28)" stroke="#cbd5e1"/>
    <path d="M12 12H20M12 16H20M12 20H20" stroke="#94a3b8" stroke-width="1.2"/>
  </svg>`,
  amuleto_lunada: `<svg ${SVG_ATTRS} stroke-width="1.7">
    <circle cx="16" cy="17" r="8" stroke="#e5b869"/>
    <path d="M16 5L18.5 9.5H13.5L16 5Z" fill="#7dd3fc" stroke="#e0f2fe" stroke-width="1"/>
    <path d="M16 12L19 17L16 22L13 17L16 12Z" fill="#38bdf8" stroke="#bae6fd" stroke-width="1"/>
  </svg>`,
};

export const PICKUP_ICONS = {
  sobao: `<svg ${SVG_ATTRS} stroke-width="1.6"><rect x="6" y="10" width="20" height="12" rx="3" fill="#d99b38" stroke="#fde68a"/><path d="M9 14H23" stroke="#92400e" stroke-width="1.2"/></svg>`,
  quesada: `<svg ${SVG_ATTRS} stroke-width="1.6"><circle cx="16" cy="17" r="9" fill="#fef3c7" stroke="#d97706"/><path d="M10 15C13 12 19 12 22 15" stroke="#b45309"/></svg>`,
  gold: `<svg ${SVG_ATTRS} stroke-width="1.6"><circle cx="16" cy="16" r="9" fill="#d97706" stroke="#fde68a"/><circle cx="16" cy="16" r="5" stroke="#fef3c7" stroke-width="1.2"/></svg>`,
  magnet: `<svg ${SVG_ATTRS} stroke-width="2"><path d="M9 8V18C9 21.9 12.1 25 16 25C19.9 25 23 21.9 23 18V8" stroke="#60a5fa"/><path d="M7 8H11M21 8H25" stroke="#e0f2fe"/></svg>`,
  flash: `<svg ${SVG_ATTRS} stroke-width="1.8"><path d="M16 3L19 12L28 15L19 18L16 27L13 18L4 15L13 12L16 3Z" fill="#fef08a" stroke="#f59e0b"/></svg>`,
  chest: `<svg ${SVG_ATTRS} stroke-width="1.7"><rect x="5" y="11" width="22" height="14" rx="2" fill="#78350f" stroke="#e5b869"/><path d="M5 15H27" stroke="#fbbf24"/><rect x="14" y="13" width="4" height="5" fill="#fbbf24" stroke="#fef3c7" stroke-width="1"/></svg>`,
};

export const UI_ICONS = {
  skull: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3C7.6 3 4 6.4 4 10.6c0 2.5 1.3 4.8 3.3 6.1V20h9.4v-3.3c2-1.3 3.3-3.6 3.3-6.1C20 6.4 16.4 3 12 3Z"/><circle cx="9" cy="11" r="1.4" fill="currentColor"/><circle cx="15" cy="11" r="1.4" fill="currentColor"/><path d="M10 17v3M14 17v3"/></svg>`,
  coin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8.5" fill="rgba(217,168,78,0.22)"/><circle cx="12" cy="12" r="4.8"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4.5" height="14" rx="1"/><rect x="13.5" y="5" width="4.5" height="14" rx="1"/></svg>`,
  soundOn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M11 5L6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.8 5.5a9 9 0 0 1 0 13"/></svg>`,
  soundOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M11 5L6 9H3v6h3l5 4V5Z"/><path d="M16 9l5 6M21 9l-5 6"/></svg>`,
  fullscreen: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>`,
  shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6l7-3Z"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`,
  crown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 18L5 7l4.5 4L12 5l2.5 6L19 7l2 11H3Z"/></svg>`,
};

export function getItemIcon(id: string): string {
  return WEAPON_ICONS[id] ?? PASSIVE_ICONS[id] ?? PICKUP_ICONS.gold;
}
