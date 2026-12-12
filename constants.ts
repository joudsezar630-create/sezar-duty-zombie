import {MusicTrack} from './utils/helper';
import type {
  ArmoryLoadout,
  CharacterBarkEvent,
  CharacterId,
  CharacterRosterState,
  CharacterSpec,
  ConcreteTier,
  ConcreteUpgradeSpec,
  DifficultyId,
  DifficultySpec,
  DoorId,
  GraphicsPresetId,
  GraphicsSettings,
  HudControlId,
  HudControlOverride,
  HudSettings,
  MagicPerkId,
  MagicPerkSpec,
  MapId,
  MysteryBoxSpotSpec,
  PhysicsPropSpec,
  Position3D,
  PowerupDropKind,
  ScopeId,
  ScopeSpec,
  StockId,
  StockSpec,
  WallWeaponSpec,
  WeaponCustomization,
  WeaponId,
  WeaponSpec,
  WindowBreachSpec,
} from './types';

export const THEME = {
  bgDeep: '#0c1016',
  panelBg: '#121822',
  panelBorder: '#2a374b',
  amber: '#f59e0b',
  cyan: '#22d3ee',
  danger: '#ef4444',
  emerald: '#10b981',
  violet: '#a855f7',
  textPrimary: '#f1f5f9',
  textMuted: '#94a3b8',
  fontFamily: "'Cairo', 'Tajawal', system-ui, sans-serif",
  borderRadius: '12px',
};

export const DEFAULT_HUD_SETTINGS: HudSettings = {
  hudScale: 1.0,
  controlsScale: 1.0,
  hudOpacity: 0.9,
  crosshairScale: 1.0,
  minimapOffsetX: 0,
  minimapOffsetY: 0,
  hudBarOffsetX: 0,
  hudBarOffsetY: 0,
  leftClawOffsetX: 0,
  leftClawOffsetY: 0,
  midRightOffsetX: 0,
  midRightOffsetY: 0,
  leftStickOffsetX: 0,
  leftStickOffsetY: 0,
  rightButtonsOffsetX: 0,
  rightButtonsOffsetY: 0,
  vitalsOffsetX: 0,
  vitalsOffsetY: 0,
  promptOffsetX: 0,
  promptOffsetY: 0,
  showRecStamp: true,
  showCrosshair: true,
  buttonOverrides: {},
};

export const DEFAULT_HUD_CONTROL_OVERRIDE: HudControlOverride = {
  x: 0,
  y: 0,
  scale: 1.0,
  opacity: 1.0,
  visible: true,
};

export const HUD_CONTROL_ITEMS: ReadonlyArray<{
  id: HudControlId;
  labelAr: string;
  labelEn: string;
  groupAr: string;
  accentColor: string;
  isTouchControl: boolean;
}> = [
  {id: 'minimap', labelAr: 'الرادار', labelEn: 'Radar', groupAr: 'أعلى', accentColor: '#facc15', isTouchControl: false},
  {id: 'weaponSlots', labelAr: 'خانات الأسلحة', labelEn: 'Weapon Slots', groupAr: 'أعلى', accentColor: '#f59e0b', isTouchControl: false},
  {id: 'ability', labelAr: 'القدرة', labelEn: 'Ability', groupAr: 'أعلى', accentColor: '#c084fc', isTouchControl: false},
  {id: 'kick', labelAr: 'ركلة', labelEn: 'Kick', groupAr: 'أعلى', accentColor: '#fb923c', isTouchControl: false},
  {id: 'fireLeft', labelAr: 'إطلاق يسار', labelEn: 'Fire Left', groupAr: 'يسار', accentColor: '#ef4444', isTouchControl: true},
  {id: 'peekLeft', labelAr: 'ميل يسار', labelEn: 'Peek Left', groupAr: 'يسار', accentColor: '#fbbf24', isTouchControl: true},
  {id: 'peekRight', labelAr: 'ميل يمين', labelEn: 'Peek Right', groupAr: 'يسار', accentColor: '#fbbf24', isTouchControl: true},
  {id: 'prone', labelAr: 'انبطاح', labelEn: 'Prone', groupAr: 'يسار', accentColor: '#34d399', isTouchControl: true},
  {id: 'joystick', labelAr: 'عصا الحركة', labelEn: 'Move Stick', groupAr: 'يسار', accentColor: '#22d3ee', isTouchControl: true},
  {id: 'aim', labelAr: 'منظار ADS', labelEn: 'Scope ADS', groupAr: 'يمين', accentColor: '#38bdf8', isTouchControl: true},
  {id: 'cycleScope', labelAr: 'تبديل السكوب', labelEn: 'Switch Scope', groupAr: 'يمين', accentColor: '#06b6d4', isTouchControl: true},
  {id: 'bipod', labelAr: 'مسند 180°', labelEn: 'Bipod 180°', groupAr: 'يمين', accentColor: '#10b981', isTouchControl: true},
  {id: 'reload', labelAr: 'تلقيم', labelEn: 'Reload', groupAr: 'يمين', accentColor: '#fde047', isTouchControl: true},
  {id: 'jump', labelAr: 'قفز ×2', labelEn: 'Jump ×2', groupAr: 'يمين', accentColor: '#f59e0b', isTouchControl: true},
  {id: 'crouchSlide', labelAr: 'تزحلق/انحناء', labelEn: 'Slide/Crouch', groupAr: 'يمين', accentColor: '#10b981', isTouchControl: true},
  {id: 'fireRight', labelAr: 'إطلاق يمين', labelEn: 'Fire Right', groupAr: 'يمين', accentColor: '#ef4444', isTouchControl: true},
  {id: 'heal', labelAr: 'إسعاف', labelEn: 'Heal/Medkit', groupAr: 'وسط', accentColor: '#10b981', isTouchControl: false},
  {id: 'healthBar', labelAr: 'الصحة والطاقة', labelEn: 'Health & Boost', groupAr: 'وسط', accentColor: '#34d399', isTouchControl: false},
  {id: 'grenade', labelAr: 'قنبلة', labelEn: 'Grenade', groupAr: 'وسط', accentColor: '#f87171', isTouchControl: false},
  {id: 'prompt', labelAr: 'مربع التفاعل', labelEn: 'Interact Prompt', groupAr: 'وسط', accentColor: '#c084fc', isTouchControl: false},
];

export interface HudItemRect {
  left: number;
  top: number;
  width: number;
  height: number;
  defaultLeft: number;
  defaultTop: number;
  scale: number;
  opacity: number;
  visible: boolean;
}

/**
 * Computes completely separated, non-overlapping default bounding rects for EVERY
 * individual HUD button/element across portrait, short landscape, and desktop!
 * Guarantees zero merging (Jump, Slide, Fire, Heal, Health Bar, Grenade, etc. are ALL standalone).
 */
export function getDefaultHudItemBase(
  id: HudControlId,
  stageW: number,
  stageH: number,
): {left: number; top: number; width: number; height: number} {
  const cw = Math.max(320, Math.round(stageW));
  const ch = Math.max(260, Math.round(stageH));
  const isPortrait = ch > cw;
  const isShort = !isPortrait && ch <= 460;

  if (isPortrait) {
    switch (id) {
      case 'minimap':
        return {left: 8, top: 8, width: 80, height: 80};
      case 'weaponSlots':
        return {left: cw - 190, top: 8, width: 182, height: 54};
      case 'ability':
        return {left: cw - 190, top: 68, width: 100, height: 28};
      case 'kick':
        return {left: cw - 84, top: 68, width: 76, height: 28};
      case 'fireLeft':
        return {left: 12, top: 248, width: 54, height: 54};
      case 'peekLeft':
        return {left: 12, top: 312, width: 42, height: 40};
      case 'peekRight':
        return {left: 60, top: 312, width: 42, height: 40};
      case 'prone':
        return {left: 108, top: 312, width: 48, height: 40};
      case 'joystick':
        return {left: 32, top: Math.max(366, ch - 192), width: 122, height: 122};
      case 'aim':
        return {left: cw - 66, top: 248, width: 56, height: 48};
      case 'cycleScope':
        return {left: cw - 128, top: 252, width: 54, height: 40};
      case 'reload':
        return {left: cw - 66, top: 306, width: 56, height: 42};
      case 'bipod':
        return {left: cw - 128, top: 306, width: 54, height: 42};
      case 'jump':
        return {left: cw - 160, top: Math.max(366, ch - 186), width: 54, height: 46};
      case 'crouchSlide':
        return {left: cw - 160, top: Math.max(420, ch - 130), width: 54, height: 46};
      case 'fireRight':
        return {left: cw - 96, top: Math.max(384, ch - 166), width: 64, height: 64};
      case 'prompt':
        return {left: Math.round((cw - 170) / 2), top: Math.max(358, ch - 242), width: 170, height: 42};
      case 'heal':
        return {left: 10, top: ch - 52, width: 62, height: 42};
      case 'healthBar':
        return {left: Math.round((cw - 140) / 2), top: ch - 52, width: 140, height: 42};
      case 'grenade':
        return {left: cw - 72, top: ch - 52, width: 62, height: 42};
    }
  }

  if (isShort) {
    switch (id) {
      case 'minimap':
        return {left: 10, top: 8, width: 70, height: 70};
      case 'fireLeft':
        return {left: 90, top: 10, width: 52, height: 52};
      case 'peekLeft':
        return {left: 150, top: 12, width: 42, height: 38};
      case 'peekRight':
        return {left: 198, top: 12, width: 42, height: 38};
      case 'prone':
        return {left: 150, top: 58, width: 52, height: 36};
      case 'joystick':
        return {left: 32, top: Math.max(114, ch - 144), width: 120, height: 120};
      case 'weaponSlots':
        return {left: cw - 214, top: 8, width: 204, height: 52};
      case 'ability':
        return {left: cw - 214, top: 66, width: 114, height: 28};
      case 'kick':
        return {left: cw - 92, top: 66, width: 82, height: 28};
      case 'aim':
        return {left: cw - 68, top: 102, width: 58, height: 44};
      case 'cycleScope':
        return {left: cw - 134, top: 104, width: 56, height: 40};
      case 'reload':
        return {left: cw - 68, top: 154, width: 58, height: 40};
      case 'bipod':
        return {left: cw - 134, top: 154, width: 56, height: 40};
      case 'jump':
        return {left: cw - 170, top: Math.max(202, ch - 132), width: 56, height: 44};
      case 'crouchSlide':
        return {left: cw - 170, top: Math.max(252, ch - 80), width: 56, height: 44};
      case 'fireRight':
        return {left: cw - 102, top: Math.max(218, ch - 110), width: 68, height: 68};
      case 'prompt':
        return {left: Math.round((cw - 184) / 2), top: ch - 104, width: 184, height: 42};
      case 'heal':
        return {left: Math.round(cw / 2) - 160, top: ch - 50, width: 68, height: 40};
      case 'healthBar':
        return {left: Math.round(cw / 2) - 80, top: ch - 50, width: 160, height: 40};
      case 'grenade':
        return {left: Math.round(cw / 2) + 92, top: ch - 50, width: 68, height: 40};
    }
  }

  // Standard Landscape / Desktop (e.g. 1280x676, 1024x600)
  const midY = Math.max(150, Math.round(ch * 0.36));
  switch (id) {
    case 'minimap':
      return {left: 12, top: 10, width: 92, height: 92};
    case 'fireLeft':
      return {left: 16, top: Math.max(176, Math.round(ch * 0.3)), width: 58, height: 58};
    case 'peekLeft':
      return {left: 16, top: Math.max(246, Math.round(ch * 0.3) + 70), width: 46, height: 42};
    case 'peekRight':
      return {left: 70, top: Math.max(246, Math.round(ch * 0.3) + 70), width: 46, height: 42};
    case 'prone':
      return {left: 124, top: Math.max(246, Math.round(ch * 0.3) + 70), width: 54, height: 42};
    case 'joystick':
      return {left: 36, top: ch - 182, width: 148, height: 148};
    case 'weaponSlots':
      return {left: cw - 246, top: 10, width: 234, height: 58};
    case 'ability':
      return {left: cw - 246, top: 78, width: 134, height: 30};
    case 'kick':
      return {left: cw - 102, top: 78, width: 90, height: 30};
    case 'aim':
      return {left: cw - 80, top: midY, width: 64, height: 52};
    case 'cycleScope':
      return {left: cw - 152, top: midY + 4, width: 62, height: 44};
    case 'reload':
      return {left: cw - 80, top: midY + 64, width: 64, height: 46};
    case 'bipod':
      return {left: cw - 152, top: midY + 64, width: 62, height: 46};
    case 'jump':
      return {left: cw - 196, top: ch - 170, width: 62, height: 52};
    case 'crouchSlide':
      return {left: cw - 196, top: ch - 106, width: 62, height: 52};
    case 'fireRight':
      return {left: cw - 116, top: ch - 144, width: 76, height: 76};
    case 'prompt':
      return {left: Math.round((cw - 220) / 2), top: ch - 118, width: 220, height: 46};
    case 'heal':
      return {left: Math.round(cw / 2) - 182, top: ch - 56, width: 76, height: 44};
    case 'healthBar':
      return {left: Math.round(cw / 2) - 94, top: ch - 56, width: 188, height: 44};
    case 'grenade':
      return {left: Math.round(cw / 2) + 106, top: ch - 56, width: 76, height: 44};
  }
}

/**
 * Resolves the exact clamped viewport rect, scale, opacity & visibility for any individual HUD item.
 * Used identically (1:1) by Live Gameplay HUD, TouchControlsOverlay, and the Interactive HUD Editor!
 */
export function getHudItemRect(
  id: HudControlId,
  settings: HudSettings,
  stageW: number,
  stageH: number,
): HudItemRect {
  const cw = Math.max(320, Math.round(stageW));
  const ch = Math.max(260, Math.round(stageH));
  const base = getDefaultHudItemBase(id, cw, ch);
  const meta = HUD_CONTROL_ITEMS.find((i) => i.id === id);
  const ov = settings.buttonOverrides?.[id] ?? DEFAULT_HUD_CONTROL_OVERRIDE;
  const globalScale = meta?.isTouchControl
    ? Math.max(0.8, Math.min(1.25, settings.controlsScale))
    : Math.max(0.75, Math.min(1.25, settings.hudScale));
  const effScale = Math.max(0.55, Math.min(1.65, ov.scale * globalScale));
  const globalOpacity = Math.max(0.45, Math.min(1.0, settings.hudOpacity));
  const effOpacity = Math.max(0.2, Math.min(1.0, globalOpacity * ov.opacity));
  const left = Math.max(
    4,
    Math.min(Math.max(4, cw - base.width - 4), Math.round(base.left + ov.x)),
  );
  const top = Math.max(
    4,
    Math.min(Math.max(4, ch - base.height - 4), Math.round(base.top + ov.y)),
  );
  return {
    left,
    top,
    width: base.width,
    height: base.height,
    defaultLeft: base.left,
    defaultTop: base.top,
    scale: effScale,
    opacity: effOpacity,
    visible: ov.visible,
  };
}

export const GRAPHICS_PRESETS: Record<GraphicsPresetId, GraphicsSettings> = {
  low: {
    preset: 'low',
    shadows: false,
    resolutionScale: 0.75,
    effectsLevel: 'low',
    viewDistance: 46,
    maxRagdolls: 3,
  },
  medium: {
    preset: 'medium',
    shadows: true,
    resolutionScale: 1.0,
    effectsLevel: 'medium',
    viewDistance: 58,
    maxRagdolls: 6,
  },
  high: {
    preset: 'high',
    shadows: true,
    resolutionScale: 1.35,
    effectsLevel: 'high',
    viewDistance: 74,
    maxRagdolls: 8,
  },
};

export const DEFAULT_GRAPHICS_SETTINGS: GraphicsSettings = {
  ...GRAPHICS_PRESETS.medium,
};

/** 4 Selectable Difficulty Levels ("سهل" • "عادي" • "صعب" • "هارد كور" حصرياً لزورو!) */
export const DIFFICULTIES: Record<DifficultyId, DifficultySpec> = {
  easy: {
    id: 'easy',
    nameAr: 'سهل • Easy',
    shortAr: 'سهل',
    nameEn: 'Easy',
    accentColor: '#10b981',
    descAr: 'زومبي أبطأ وضرر أقل لتجربة مريحة واستكشاف سهل.',
    zombieSpeedMult: 0.84,
    zombieHpMult: 0.82,
    zombieDamageMult: 0.72,
    spawnRateMult: 1.18,
    maxJumps: 2,
    maxMagicPerks: 6,
  },
  normal: {
    id: 'normal',
    nameAr: 'عادي • Normal',
    shortAr: 'عادي',
    nameEn: 'Normal',
    accentColor: '#f59e0b',
    descAr: 'التجربة المتوازنة القياسية بكل الأنظمة والقدرات.',
    zombieSpeedMult: 1.0,
    zombieHpMult: 1.0,
    zombieDamageMult: 1.0,
    spawnRateMult: 1.0,
    maxJumps: 2,
    maxMagicPerks: 6,
  },
  hard: {
    id: 'hard',
    nameAr: 'صعب • Hard',
    shortAr: 'صعب',
    nameEn: 'Hard',
    accentColor: '#f97316',
    descAr: 'زومبي أسرع وأقوى مع ضرر أعلى وموجات أشد ضغطاً.',
    zombieSpeedMult: 1.15,
    zombieHpMult: 1.22,
    zombieDamageMult: 1.32,
    spawnRateMult: 0.86,
    maxJumps: 2,
    maxMagicPerks: 6,
  },
  hardcore: {
    id: 'hardcore',
    nameAr: 'هارد كور • Hardcore',
    shortAr: 'هارد كور',
    nameEn: 'Hardcore',
    accentColor: '#dc2626',
    descAr:
      'حصري لشخصية زورو فقط: زومبي أذكى وأسرع • حياة بمعدل 3 ضربات زومبي • 3 قدرات سحرية فقط • قفزة واحدة • بدون قدرة لشلبان!',
    zombieSpeedMult: 1.34,
    zombieHpMult: 1.26,
    zombieDamageMult: 1.0,
    spawnRateMult: 0.78,
    maxJumps: 1,
    maxMagicPerks: 3,
    hitsToDie: 3,
    disableShalbanAbility: true,
    smartZombieAI: true,
    exclusiveCharacter: 'zoro',
  },
};

export const DIFFICULTY_IDS: DifficultyId[] = [
  'easy',
  'normal',
  'hard',
  'hardcore',
];

export const MAX_CHARACTER_LEVEL = 30;

/**
 * Progressive kill requirement for next character level:
 * Lv1 -> Lv2: 100 zombie kills
 * Lv2 -> Lv3: 150 zombie kills
 * Lv3 -> Lv4: 200 zombie kills ... escalating +50 kills per level up to Lv30!
 */
export function getXpForNextLevel(level: number): number {
  const lv = Math.max(1, Math.min(MAX_CHARACTER_LEVEL, Math.floor(level)));
  return 100 + (lv - 1) * 50;
}

/** Caesar: +2% at Lv1 -> +50% faster healing at Lv30! */
export function getCaesarHealBonusPct(level: number): number {
  const t = (Math.max(1, Math.min(MAX_CHARACTER_LEVEL, level)) - 1) / 29;
  return Math.round(2 + t * 48);
}

/** Sisi: 5.0m kill-and-launch slam radius at Lv1 -> 8.5m at Lv30; cooldown 36s -> 16s */
export function getSisiRadius(level: number): number {
  const t = (Math.max(1, Math.min(MAX_CHARACTER_LEVEL, level)) - 1) / 29;
  return Number((5.0 + t * 3.5).toFixed(1));
}
export function getSisiCooldown(level: number): number {
  const t = (Math.max(1, Math.min(MAX_CHARACTER_LEVEL, level)) - 1) / 29;
  return Math.round(36 - t * 20);
}

/** Kasia: M416 Ally duration 60s (1 min) at Lv1 -> 120s (2 min) at Lv30, every 180s (3 min) */
export function getKasiaDurationSec(level: number): number {
  const t = (Math.max(1, Math.min(MAX_CHARACTER_LEVEL, level)) - 1) / 29;
  return Math.round(60 + t * 60);
}
export const KASIA_COOLDOWN_SEC = 180;

/** Fares: Iron Bulwark duration 8s at Lv1 -> 18s at Lv30; dmg reduction 50% -> 80% */
export function getFaresDurationSec(level: number): number {
  const t = (Math.max(1, Math.min(MAX_CHARACTER_LEVEL, level)) - 1) / 29;
  return Math.round(8 + t * 10);
}
export function getFaresReductionPct(level: number): number {
  const t = (Math.max(1, Math.min(MAX_CHARACTER_LEVEL, level)) - 1) / 29;
  return Math.round(50 + t * 30);
}
export function getFaresCooldown(level: number): number {
  const t = (Math.max(1, Math.min(MAX_CHARACTER_LEVEL, level)) - 1) / 29;
  return Math.round(45 - t * 21);
}

/** Zoro: Mind-Control duration 10s at Lv1 -> 28s at Lv30; base cooldown 180s (3 min) */
export function getZoroDurationSec(level: number): number {
  const t = (Math.max(1, Math.min(MAX_CHARACTER_LEVEL, level)) - 1) / 29;
  return Math.round(10 + t * 18);
}
export const ZORO_COOLDOWN_SEC = 180;

/** Ahmed Youssef: Oversized Red Umbrella 3× 360° Spins every 60s (1 minute)! */
export const AHMED_YOUSSEF_COOLDOWN_SEC = 60;
export const AHMED_YOUSSEF_SPIN_DURATION_SEC = 1.86;
export function getAhmedUmbrellaRadius(level: number): number {
  const t = (Math.max(1, Math.min(MAX_CHARACTER_LEVEL, level)) - 1) / 29;
  return Number((5.2 + t * 2.8).toFixed(1));
}
export function getAhmedUmbrellaDamage(level: number): number {
  const t = (Math.max(1, Math.min(MAX_CHARACTER_LEVEL, level)) - 1) / 29;
  return Math.round(105 + t * 130);
}

export interface ZoroScaryFormSpec {
  id: number;
  nameAr: string;
  auraRimColor: string;
  tendrilAccent: string;
  wispAccent: string;
  vignetteAccentRgba: string;
  armTint: string;
}

/** 4 Distinct Scary Supernatural Appearances for Zoro — varies on every ability activation! */
export const ZORO_SCARY_FORMS: readonly ZoroScaryFormSpec[] = [
  {
    id: 0,
    nameAr: 'الظل المسكون • Abyssal Shadow',
    auraRimColor: '#581c87',
    tendrilAccent: '#14061f',
    wispAccent: '#6b21a8',
    vignetteAccentRgba: 'rgba(88, 28, 135, 0.54)',
    armTint: '#2b1d33',
  },
  {
    id: 1,
    nameAr: 'شبح الفراغ • Hollow Phantom',
    auraRimColor: '#cbd5e1',
    tendrilAccent: '#0f172a',
    wispAccent: '#e2e8f0',
    vignetteAccentRgba: 'rgba(148, 163, 184, 0.42)',
    armTint: '#363b47',
  },
  {
    id: 2,
    nameAr: 'كسوف الدم • Blood Eclipse',
    auraRimColor: '#991b1b',
    tendrilAccent: '#2a050b',
    wispAccent: '#dc2626',
    vignetteAccentRgba: 'rgba(153, 27, 27, 0.52)',
    armTint: '#3a1a1f',
  },
  {
    id: 3,
    nameAr: 'تصدّع الهاوية • Void Fracture',
    auraRimColor: '#a21caf',
    tendrilAccent: '#1f0629',
    wispAccent: '#d946ef',
    vignetteAccentRgba: 'rgba(162, 28, 175, 0.5)',
    armTint: '#32193d',
  },
];

/** 6 Playable Characters with upgradeable Lv.1..Lv.30 abilities! */
export const CHARACTERS: Record<CharacterId, CharacterSpec> = {
  caesar: {
    id: 'caesar',
    nameAr: 'سيزار',
    roleAr: 'القائد الأساسي • تعافٍ ذاتي',
    appearanceAr: 'قائد تكتيكي بسترة مدرّعة داكنة وتفاصيل ذهبية',
    abilityNameAr: 'نقاوة الروح',
    abilityType: 'passive',
    sleeveColor: '#1e293b',
    gloveColor: '#0f172a',
    accentColor: '#10b981',
    hairColor: '#1f2937',
    skinColor: '#e0b89c',
    outfitColor: '#1e293b',
  },
  sisi: {
    id: 'sisi',
    nameAr: 'سيسي',
    roleAr: 'مقاتلة الصدمة • هجوم دائري',
    appearanceAr: 'بطلة حيوية بسترة قرمزية وردية وملامح مشرقة وعيون لامعة',
    abilityNameAr: 'الغضب',
    abilityType: 'active',
    sleeveColor: '#9f1239',
    gloveColor: '#3f1022',
    accentColor: '#fb7185',
    hairColor: '#f59e0b',
    skinColor: '#f5d0bc',
    outfitColor: '#be123c',
  },
  kasia: {
    id: 'kasia',
    nameAr: 'كاسيا',
    roleAr: 'متمردة أنيقة • استدعاء مساند',
    appearanceAr: 'مقاتلة متمردة ذات إطلالة أنيقة بمعطف قرمزي وأسود ونظارة تكتيكية',
    abilityNameAr: 'حارس الـ M416',
    abilityType: 'active',
    sleeveColor: '#3b0764',
    gloveColor: '#18181b',
    accentColor: '#c084fc',
    hairColor: '#18181b',
    skinColor: '#edd0be',
    outfitColor: '#4c1d95',
  },
  fares: {
    id: 'fares',
    nameAr: 'فارس',
    roleAr: 'المدافع الثقيل • درع حركي',
    appearanceAr: 'مقاتل مدرّع بخوذة فولاذية ودرع كتف كهرماني',
    abilityNameAr: 'الدرع الحديدي',
    abilityType: 'active',
    sleeveColor: '#365314',
    gloveColor: '#1c1917',
    accentColor: '#f59e0b',
    hairColor: '#292524',
    skinColor: '#d4a688',
    outfitColor: '#3f6212',
  },
  zoro: {
    id: 'zoro',
    nameAr: 'زورو • Zoro',
    roleAr: 'متلاعب بالعقول • Mind Controller',
    appearanceAr:
      'شاب طويل وممشوق العضلات بزي قتالي أسود داكن وهالة شيطانية سوداء • Tall, lean, muscular build',
    abilityNameAr: 'السيطرة الذهنية • Mind Control',
    abilityType: 'active',
    sleeveColor: '#14151a',
    gloveColor: '#09090b',
    accentColor: '#a855f7',
    hairColor: '#0b0d12',
    skinColor: '#dfc0a8',
    outfitColor: '#111318',
  },
  ahmed_youssef: {
    id: 'ahmed_youssef',
    nameAr: 'أحمد يوسف • Ahmed Youssef',
    roleAr: 'المقاتل العصبي الساخر • المظلة الحمراء العملاقة',
    appearanceAr:
      'شخصية حاسمة وسريعة الغضب وكثيرة المزاح تحمل مظلة حمراء ضخمة أكبر من حجمها • Decisive jokester wielding an oversized crimson umbrella',
    abilityNameAr: 'دوران المظلة 360° ×3',
    abilityType: 'active',
    sleeveColor: '#991b1b',
    gloveColor: '#18181b',
    accentColor: '#ef4444',
    hairColor: '#171717',
    skinColor: '#dfb495',
    outfitColor: '#7f1d1d',
  },
};

export const CHARACTER_IDS: CharacterId[] = [
  'caesar',
  'sisi',
  'kasia',
  'fares',
  'zoro',
  'ahmed_youssef',
];

/** 54 Contextual Character Callout Lines (9 per character across all 6 heroes). */
export const CHARACTER_BARKS: Record<
  CharacterId,
  Record<CharacterBarkEvent, string>
> = {
  caesar: {
    out_of_ammo: 'خلصت الذخيرة بأسوأ وقت!',
    heavy_damage: 'آخ! ضربة قوية، لازم أغطي.',
    high_jump: 'قفزة مجنونة... لسا بخير!',
    wave_start: 'ركزوا، الموجة الجاية أصعب.',
    ability: 'نقاوة الروح شغالة، رجع التركيز.',
    low_hp: 'الوضع حرج، لازم أتحرك بسرعة!',
    power_on: 'رجعت الكهرباء! انفتح الطريق.',
    box_pull: 'خلينا نشوف شو حظنا اليوم.',
    horde_clear: 'تنظيف مثالي، مين التالي؟',
  },
  sisi: {
    out_of_ammo: 'خلصت الطلقات! هجوم مباشر!',
    heavy_damage: 'رح يدفعوا الثمن غالي!',
    high_jump: 'هوبااا! هبوط سريع!',
    wave_start: 'يلا نبلش الحفلة!',
    ability: 'استعدوا لموجة الغضب!',
    low_hp: 'لسا ما خلصت، رح كمل!',
    power_on: 'نورت الدنيا! يلا عالغرفة السادسة!',
    box_pull: 'يا رب يطلع شي ناري!',
    horde_clear: 'ولا واحد قدر يقرب!',
  },
  fares: {
    out_of_ammo: 'المخزن فاضي! بدي وقت!',
    heavy_damage: 'الضغط زاد بس الدرع صامد!',
    high_jump: 'هزة قوية! الدرع ثقيل.',
    wave_start: 'اثبتوا بمواقعكم، جايين.',
    ability: 'الدرع الحديدي جاهز للصدمة.',
    low_hp: 'الدرع عم يتشقق، احتاج دعم!',
    power_on: 'الطاقة رجعت، الدفاع صار أقوى.',
    box_pull: 'محتاج سلاح ثقيل يليق فيني.',
    horde_clear: 'ما حدا بيمر من هون.',
  },
  kasia: {
    out_of_ammo: 'نفذت الذخيرة... وقت الذكاء.',
    heavy_damage: 'أوتش! خدش بسيط.',
    high_jump: 'هبوط مثالي.',
    wave_start: 'نشوف شو مخبية هالموجة.',
    ability: 'حارس الـ M416 بالخدمة.',
    low_hp: 'لازم أغير مكاني فوراً.',
    power_on: 'أخيراً اشتغلت الآلة والباب انفتح.',
    box_pull: 'اختيار أنيق... رح يفي بالغرض.',
    horde_clear: 'سهل جداً، كنت متوقعة أكثر.',
  },
  zoro: {
    out_of_ammo: 'خلصت الطلقات... عقولهم تكفي!',
    heavy_damage: 'ضربة مؤلمة، بس الظلام أقوى منكم.',
    high_jump: 'هبوط متزن بلا أي تردد.',
    wave_start: 'خلّيهم يتقدموا... رح ينقلبوا على بعض.',
    ability: 'الهالة السوداء تشتعل! اقتلوا بعضكم الآن!',
    low_hp: 'الظلام عم يقوى، لازم أتنفس وأتحرك!',
    power_on: 'رجعت الكهرباء... بس الظل بعده مسيطر.',
    box_pull: 'نشوف أي سلاح رح يرافق الظلام.',
    horde_clear: 'تلاشت الحشود... الصمت عاد.',
  },
  ahmed_youssef: {
    out_of_ammo: 'خلص الرصاص! شلبان اسكت وتحرك ولا تناقشني!',
    heavy_damage: 'الجد جد، وما في مجال للمزح أو اللف والدوران.',
    high_jump: 'قفزة نظيفة! خذوا درس بالحركة قبل ما أطيركم!',
    wave_start: 'استرجل، خلصنا حكي وورجيني فعلك بالميدان.',
    ability: 'المظلة الحمراء العملاقة! 3 لفات 360° وما في مجال للنقاش!',
    low_hp: 'دمي نزل... بس الجد جد، وما حدا بيوقف أحمد يوسف!',
    power_on: 'اشتغلت الكهرباء! لا تكتر كلام، هون ما في مجال للنقاش.',
    box_pull: 'يا رب سلاح محترم مو مثل حظ شلبان الفاشل!',
    horde_clear: 'استرجل، خلصنا حكي وورجيني فعلك بالميدان... اللي بعده!',
  },
};

/** Ahmed Youssef's quick-tempered, sharp scolding lines cutting off Shalban with zero room for discussion! */
export const AHMED_YOUSSEF_SHALBAN_SCOLD_LINES: readonly string[] = [
  'لا تكتر كلام، هون ما في مجال للنقاش! اسكت يا شلبان وامشي قدّامك!',
  'يا غبي يا شلبان! إنت جاي تقاتل ولا تحكي قصص؟! ولا كلمة زيادة!',
  'تباً لغبائك يا شلبان! خوذتك الصفراء أكبر من عقلك، سدّ تمك بلا نقاش!',
  'استرجل يا شلبان، خلصنا حكي وورجيني فعلك بالميدان بدل هالهبل!',
  'يا فاشل يا شلبان، لو ما إنك محمي من طلقاتي كان فرمتك قبل الزومبي! انتهى النقاش!',
  'أفّ منك ومن تخبيصك يا شلبان! اسكت ولا تعطيني أي تبرير، قراري نهائي!',
];

/** Ahmed Youssef's sharp, decisive, no-nonsense "استرجل" lines! */
export const AHMED_YOUSSEF_DECISIVE_LINES: readonly string[] = [
  'استرجل، خلصنا حكي وورجيني فعلك بالميدان.',
  'لا تكتر كلام، هون ما في مجال للنقاش.',
  'الجد جد، وما في مجال للمزح أو اللف والدوران.',
];

/** Ahmed Youssef's frequent sarcastic jokes & playful combat banter! */
export const AHMED_YOUSSEF_JOKE_LINES: readonly string[] = [
  'ههه! المظلة الحمراء أكبر مني عشان تحميني من المطر... ومن وجوه هالزومبي المزعجين!',
  'شوفوا هالزومبي، واحدهم يمشي مثل اللي ضيّع مفاتيح سيارته بالمول! هههه!',
  'بتعرفوا شو أحلى نكتة؟ شلبان مفكر حاله قائد فرقة... وأنا شايل المظلة والفرقة كلها!',
  'اللي يقرب مني بعطيه تذكرة طيران مجانية بـ 3 لفات 360° بالمظلة الحمراء! ههه!',
  'لو فتحنا محل مظلات وسط هالزومبي كنا صرنا مليونيرات... بس شلبان بيخسرنا بأول خمس دقايق!',
  'زومبي مسوين فيها رعب؟! يا عمي مظلتي الحمراء لحالها بتعملهم شاورما طائرة! ههه!',
];

/** Sisi's one-time panicked reaction the very first time she spots a spider! */
export const SISI_FIRST_SPIDER_LINE = 'يا امييي عنكبوت';

/** Rare (10% chance) third-person dialogue lines between Caesar and Sisi during gameplay. */
export const THIRD_PERSON_BARKS: Partial<Record<CharacterId, readonly string[]>> = {
  caesar: [
    'يا ترى سيسي رح تكون بخير بعد يلي وصلنالو',
    'يا ربي اشتقتلا لسيسي',
    'اخ يا سيسي شو بتمنى ما يكون صابك مكروه',
  ],
  sisi: [
    'سيزار قلي رح يجبلي بسكوته وفجأة نقلبت الدني يا ترى سيزو منيح',
    'يا ريت سيزار معي هلق وينك يا سيزو',
  ],
};

/** Shalban approaches and transfers collected points via a glowing yellow hand aura every 3 minutes (180s). */
export const SHALBAN_DELIVERY_INTERVAL_SEC = 180;

/** Shalban's "الرشاش الأخرق" dual heavy machine guns ability: 59s active duration, 4 min (240s) cooldown. */
export const SHALBAN_ABILITY_DURATION_SEC = 59;
export const SHALBAN_ABILITY_COOLDOWN_SEC = 240;
export const SHALBAN_POINTS_PULL_COST = 500;

/** Goofy, dim-witted AI companion metadata & short random stories when talked to! */
export const GOOFY_COMPANION = {
  id: 'shalban' as const,
  nameAr: 'شلبان • Shalban',
  shortAr: 'شلبان',
  abilityNameAr: 'الرشاش الأخرق',
  accentColor: '#facc15',
  stories: [
    'مرة تسللت على مخبز مليان فوضى عشان أسرق بسكوتة... الزومبي لحقوني فوقعت بصينية طحين وطلعت أبيض مثل الشبح، ففكروني واحد منهم وعطوني بسكوتة ثانية!',
    'شفت تنين ضايع بالضباب برا... سألني وين طريق الغابة، أشّرتله يسار فطار خبط بشجرة صنوبر وزعل ومشي على رجليه!',
    'تخيّل! شفت عنكبوت ضخم قاعد على كرسي ومغمض عيونه الثمانية عم ياخد قيلولة... حاولت أغطيه ببطانية بس صحى وركض وراي!',
    'قبل ما تنقلب الدنيا، كان في زومبي هون يتدرب يحكي ثلاث لغات... اليوم شفته عم يحاول يقول "صباح الخير" بس طلع معه "غرااااه" فصفّقتله!',
    'مرة فتحت صندوق خشبي غامض عليه علامتين "??" توقعت يطلع سلاح أسطوري... طلع مليان ضجة وطقطقة وحيرة وبطة مطاطية، ولهلق ما بعرف كيف!',
    'أمس سمعت صوت خطوات وراي فصرت أركض بأقصى سرعة حول المكان... بعد عشر دقايق اكتشفت إنها خطواتي أنا! بس والله لياقتي تكتيكية!',
    'قبل شوي حاولت أصلّح لوحة الكهرباء بضربة مضرب... ما اشتغلت، بس اللمبة خافت ورمشت مرتين، وهذا يعتبر إنجاز عظيم!',
  ] as readonly string[],
  clumsyBoasts: [
    'شفت الضربة المتأخرة هي؟ حركة تكتيكية مقصودة مية بالمية!',
    'ركضت بالاتجاه الغلط عشان أشتّت انتباه الزومبي... خطة عبقرية!',
    'آخ! هي الزاوية ما كانت هون قبل ثانية... بس أنا مسيطر عالوضع!',
    'بوووم! شفتوني؟ لو ما أنا كان الزومبي أخذوا استراحة شاي!',
  ] as readonly string[],
  friendlyFireLine1: 'اخ عم تغدر فيني ؟!!',
  friendlyFireLine2: 'اا صحي انت ضايف ميزه اني ما انصاب منك يا كفوووو',
  friendlyFireSubsequentLines: [
    'هيه! ركّز عالزومبي يا بطل، أنا محمي منك أصلاً!',
    'ما بتأثّر فيّي طلقاتك يا كفو... بس خوّفتني!',
    'خوذ بالك يا زلمة، خوذتي الصفراء عم تلمع مشان تشوفني!',
  ] as readonly string[],
  deliveryExtendLine: 'خذ النقاط اللي جمعتها لك! الهالة الصفراء جاية بالطريق!',
  zoroAbilityReactionLines: [
    'انا رح بعد عنك بلشت حس بدوخه !',
    'انا رح بعد حاليا',
    'خليني بعيد احسلي',
  ] as readonly string[],
  commandLines: {
    stay_back: 'حاضر! رح أبقى بعيد وأغطيك من مسافة آمنة!',
    cover_back: 'تم يا كفو! ضهرك محمي مع شلبان، ولا زومبي يقرب من وراك!',
    draw_points: 'سحبت سحبة من نقاطك! جهّز حالك للشغل النظيف وشحن الرشاش الأخرق!',
    use_ability: 'وقت الرشاش الأخرق!! رشاشين ثقال بكل إيد — رح أرسق فيهم الزومبي!',
  },
};

/** Smooth scrolling main-menu tip ticker items (Arabic & bilingual gameplay tips). */
export const MAIN_MENU_TIPS: readonly string[] = [
  'شخصيات سيدرا وسيزار هم حقيقيين في الواقع راعي مشاعرهم وانت تلعب وحافظ عليهم لأقصى وقت ممكن !',
  'حاول تحمل سيسي اسلحه خفيفه لانها بتضل انثى راقيه بس انتبه تثير غضبا احسن ما تطلع من الشاشه',
  'زورو عادة كويس وهادي بس لا تزعجو بزيادة لأنو خطير جداً وممكن تلاعبو يورّطك ويخليك بمواجهة قاتلة وسط الزومبي',
  'كاسيا فتاة من أصول أوروبية وصلت إلى هنا بالصدفة والتقت بهؤلاء الناس، ثم انقلبت عليها الدنيا فجأة وسط هذه الفوضى',
  'إطلاق النار يقطع الركض فوراً لتبدأ الرماية دون تأخير • Firing immediately cancels sprint for instant combat response!',
  'احذر من الزومبي المنتفخ! ينفجر عند هزيمته وقد يُخرج عناكب سريعة أو تنيناً نارياً • Watch out for bloated zombies—they burst into spiders or a dragon!',
  'راقب الإسقاطات النادرة بعد القضاء على الزومبي: Max Ammo وKaboom وDouble Points ×2 وInsta-Kill • Watch for rare power-up drops!',
  'تفقّد الزوايا والممرات في الخريطتين واشترِ أسلحة الجدار المتدرجة حتى الـ AKM • Check corners across both maps and upgrade to wall weapons!',
  'تحدّث مع رفيقك شلبان بالزر [T] أو [E] ليحكي لك قصصاً عشوائية مضحكة أثناء القتال • Talk to Shalban [T] for random stories!',
  'شخصية زورو (Zoro) ترتفع سينمائياً عن الأرض طوال تفعيل قدرتها وتُطلق ضحكة خافتة شريرة مع هالة شيطانية سوداء تسيطر على عقول الزومبي! • Zoro cinematically levitates off the ground with a low evil laugh throughout Mind Control!',
  'شخصية أحمد يوسف (Ahmed Youssef): يحمل مظلة حمراء عملاقة أكبر من الشخصية تدور 3 لفات 360° كل دقيقة (60ث)، كثير المزاح وسريع الغضب وحاسم بلا نقاش! • Ahmed Youssef wields an oversized red umbrella with three 360° spins (60s CD)!',
  'سلاح لايكان مارك 2 (Lycan Mark II) سلاح طاقة عالي التأثير بدفعات ثلاثية مثالي لموجات الزومبي الكثيفة والمواقف الحرجة؛ يكافئ الدقة ويتطلب متابعة الذخيرة والحفاظ على مسافة آمنة عن الانفجارات القريبة • Lycan Mark II is a high-impact tri-burst energy blaster built for intense zombie waves and tight spots—rewarding accuracy while requiring ammo awareness and safe spacing from nearby blasts!',
  'جرّب نمط «الحملة • Campaign» بشخصية سيزار بدءاً من الغرفة ٤ في الطابق الثاني نزولاً إلى المسرح الكبير حتى المعركة النهائية الأصعب في حديقة الورود! • Try Campaign Mode as Sezar from Room 4 (2F) through the Grand Theater to the final Rose Garden showdown!',
  'أكمل «الحملة» بالكامل وهزيمة الزومبي النهائيين لفتح مكافأة 💎 بريميوم الدائمة: «مسدسين مزدوجين» كسلاح بداية في نمط البقاء بدلاً من مضرب البيسبول! • Complete the Campaign & defeat the final zombies to permanently unlock 💎 Premium Dual Pistols as your Survival starter!',
  'المرحلة ٢ في «الحملة»: سيزار يسوق المتور على الطريق السريع وأنت تتحكم بسيسي لصد سيارات الأمن التي تلاحقكما ظناً أنكما مصابان! • Campaign Stage 2: Sezar rides the motorcycle down the highway while you control Sisi to fend off pursuing security vehicles!',
  'مستويات الصعوبة (سهل • عادي • صعب • هارد كور): وضع «هارد كور» حصري لزورو فقط — حقق 500 قتلة في هارد كور لفتح Groza وإدخال رشاش MJ3 💎 «من يستحقه سيأخذه» إلى صندوق الأسلحة العشوائي! • Reach 500 kills in Hardcore (Zoro) to unlock Groza & add MJ3 💎 to the Mystery Box!',
  'رشاش MJ3 الثقيل (PKC 💎): ضعف سرعة إطلاق PKC، سبطانة تتوهج حرارة بعد أول 50 طلقة، زر مسند [B] بزاوية دوران 180° وثبات فائق، وتبديل فوري للسكوبات [N] — فقط MJ3 وGroza قابلان للتطوير من داخل الخرسانة! • MJ3 LMG: 2x PKC fire rate, barrel heat after 50 rounds, 180° bipod [B], quick scope switch [N]!',
  'آلة تطوير الأسلحة داخل «الغرفة السادسة المحصّنة»: طوّر أي سلاح حتى 6 مرات (10,000 نقطة لكل تطوير) لقوة +50% إضافية بكل مرة وطلقات ملونة وصوت إطلاق متطوّر! • Room 6 Weapon Upgrade Machine: upgrade any weapon up to 6x (10,000 pts) for +50% power each time, colored bullets & upgraded sound!',
  'صندوق الأسلحة العشوائي يضم «الكولت الأمريكي» النادر (نسبة ظهور 10% بدقة وقوة طلقة فردية خارقة) و«شوت غان اوتوماتيك» الشائع بإطلاق آلي سريع ومخزن أسطواني 12G! • Mystery Box now features the Rare American Colt (10% drop) & Common Full-Auto Shotgun!',
  'جديد بالترسانة والصندوق: بندقية «جليل • Galil» المتوازنة للمدى القريب والمتوسط، ورشاش «ASM ⚡» بسرعة تكتيكية عالية، مع تخصيص فردي لكل زر HUD من الإعدادات! • New Galil rifle, high-tactical-speed ASM SMG-rifle & per-button HUD customization in Settings!',
];

export function createDefaultRoster(): CharacterRosterState {
  return {
    selected: 'caesar',
    freeXp: 0,
    progress: {
      caesar: {level: 1, xp: 0},
      sisi: {level: 1, xp: 0},
      kasia: {level: 1, xp: 0},
      fares: {level: 1, xp: 0},
      zoro: {level: 1, xp: 0},
      ahmed_youssef: {level: 1, xp: 0},
    },
  };
}

export const CONFIG = {
  title: {
    value: 'Sezar Duty Zombie',
    type: 'string',
    label: 'Game Title',
    group: 'GAME',
  },
  baseCanvasWidth: {
    value: 1280,
    type: 'number',
    label: 'Base Canvas Width',
    group: 'GAME',
  },
  baseCanvasHeight: {
    value: 720,
    type: 'number',
    label: 'Base Canvas Height',
    group: 'GAME',
  },

  // --- Rules: Start from 0 points with Baseball Bat & earn first gun! ---
  maxHealth: {
    value: 100,
    type: 'number',
    label: 'Player Max Health',
    group: 'Rules',
    min: 50,
    max: 200,
    step: 10,
  },
  startingPoints: {
    value: 0,
    type: 'number',
    label: 'Starting Points',
    group: 'Rules',
    min: 0,
    max: 600,
    step: 50,
  },
  mysteryBoxCost: {
    value: 500,
    type: 'number',
    label: 'Mystery Box Cost',
    group: 'Rules',
    min: 200,
    max: 1000,
    step: 50,
  },
  magicToolCost: {
    value: 6000,
    type: 'number',
    label: 'Magic Relic Ability Cost',
    group: 'Rules',
    min: 1000,
    max: 12000,
    step: 500,
  },
  door1Cost: {
    value: 500,
    type: 'number',
    label: 'Door 1 Unlock Cost',
    group: 'Rules',
    min: 150,
    max: 800,
    step: 50,
  },
  door2Cost: {
    value: 800,
    type: 'number',
    label: 'Door 2 Unlock Cost',
    group: 'Rules',
    min: 300,
    max: 1200,
    step: 50,
  },
  door3Cost: {
    value: 650,
    type: 'number',
    label: 'Door 3 Unlock Cost',
    group: 'Rules',
    min: 200,
    max: 1200,
    step: 50,
  },
  door4Cost: {
    value: 950,
    type: 'number',
    label: 'Door 4 (Stairs) Unlock Cost',
    group: 'Rules',
    min: 400,
    max: 1800,
    step: 50,
  },
  door5Cost: {
    value: 1150,
    type: 'number',
    label: 'Door 5 (2nd Floor Gallery) Cost',
    group: 'Rules',
    min: 500,
    max: 2200,
    step: 50,
  },
  door6Cost: {
    value: 1450,
    type: 'number',
    label: 'Door 6 (2nd Floor Vault) Cost',
    group: 'Rules',
    min: 600,
    max: 2600,
    step: 50,
  },
  door7Cost: {
    value: 900,
    type: 'number',
    label: 'Door 7 (Power Station Room 5) Cost',
    group: 'Rules',
    min: 400,
    max: 2000,
    step: 50,
  },
  door8Cost: {
    value: 1100,
    type: 'number',
    label: 'Door 8 (Secured Room 6) Cost',
    group: 'Rules',
    min: 500,
    max: 2500,
    step: 50,
  },

  // --- Physics ---
  gravity: {
    value: -26,
    type: 'number',
    label: 'Gravity',
    group: 'Physics',
    min: -36,
    max: -12,
    step: 1,
  },
  playerSpeed: {
    value: 5.6,
    type: 'number',
    label: 'Player Walk Speed',
    group: 'Physics',
    min: 3.6,
    max: 9,
    step: 0.2,
  },
  ragdollForceScale: {
    value: 0.65,
    type: 'number',
    label: 'Ragdoll Impact Force',
    group: 'Physics',
    min: 0.3,
    max: 1.5,
    step: 0.05,
  },
  recoilScale: {
    value: 1.1,
    type: 'number',
    label: 'Weapon Recoil Scale',
    group: 'Physics',
    min: 0.4,
    max: 2.0,
    step: 0.1,
  },

  // --- Controls ---
  touchDeadZone: {
    value: 0.14,
    type: 'number',
    label: 'Touch Stick Dead Zone',
    group: 'CONTROLS',
    min: 0.05,
    max: 0.3,
    step: 0.01,
  },
  touchSteerExpo: {
    value: 1.5,
    type: 'number',
    label: 'Touch Stick Curve',
    group: 'CONTROLS',
    min: 1.0,
    max: 2.2,
    step: 0.1,
  },
  steerRate: {
    value: 14,
    type: 'number',
    label: 'Turn Response Rate',
    group: 'CONTROLS',
    min: 6,
    max: 24,
    step: 1,
  },
  steerReturnRate: {
    value: 18,
    type: 'number',
    label: 'Stick Return Rate',
    group: 'CONTROLS',
    min: 8,
    max: 28,
    step: 1,
  },
  stickRadiusPx: {
    value: 58,
    type: 'number',
    label: 'Virtual Stick Radius',
    group: 'CONTROLS',
    min: 44,
    max: 72,
    step: 2,
  },
  aimAssistDegrees: {
    value: 26,
    type: 'number',
    label: 'Touch Aim Assist Cone',
    group: 'CONTROLS',
    min: 10,
    max: 45,
    step: 2,
  },

  // --- Camera ---
  fov: {
    value: 105,
    type: 'number',
    label: 'Ultra-Wide BodyCam FOV',
    group: 'Camera',
    min: 75,
    max: 120,
    step: 2,
  },
  cameraX: {
    value: -0.05,
    type: 'number',
    label: 'BodyCam Chest Offset X',
    group: 'Camera',
  },
  cameraY: {
    value: 1.44,
    type: 'number',
    label: 'BodyCam Chest Height Y',
    group: 'Camera',
  },
  cameraZ: {
    value: -0.04,
    type: 'number',
    label: 'BodyCam Forward Offset Z',
    group: 'Camera',
  },

  // --- Visuals ---
  backgroundColor: {
    value: '#141a26',
    type: 'color',
    label: 'Background Color',
    group: 'THEME',
  },
  primaryColor: {
    value: '#f59e0b',
    type: 'color',
    label: 'Primary Color',
    group: 'THEME',
  },
  fontFamily: {
    value: "'Cairo', 'Tajawal', system-ui, sans-serif",
    type: 'string',
    label: 'Font Family',
    group: 'THEME',
  },
  ambientColor: {
    value: '#4e5f7c',
    type: 'color',
    label: 'Ambient Light Color',
    group: 'Visuals',
  },
  ambientIntensity: {
    value: 1.85,
    type: 'number',
    label: 'Ambient Intensity',
    group: 'Visuals',
    min: 1.5,
    max: 4,
    step: 0.1,
  },
  sunColor: {
    value: '#ffd9b0',
    type: 'color',
    label: 'Sun Color',
    group: 'Visuals',
  },
  sunIntensity: {
    value: 3.4,
    type: 'number',
    label: 'Sun Intensity',
    group: 'Visuals',
    min: 3.0,
    max: 8,
    step: 0.2,
  },
  hemiSkyColor: {
    value: '#7b9ec9',
    type: 'color',
    label: 'Hemisphere Sky Color',
    group: 'Visuals',
  },
  hemiGroundColor: {
    value: '#5c4d3e',
    type: 'color',
    label: 'Hemisphere Ground Color',
    group: 'Visuals',
  },
  hemiIntensity: {
    value: 1.25,
    type: 'number',
    label: 'Hemisphere Intensity',
    group: 'Visuals',
    min: 0.5,
    max: 2.5,
    step: 0.1,
  },

  // --- System ---
  targetFPS: {
    value: 60,
    type: 'number',
    label: 'Target FPS',
    group: 'SYSTEM',
  },
  stepMs: {
    value: 1000 / 60,
    type: 'number',
    label: 'Step MS',
    group: 'SYSTEM',
  },
  maxSubSteps: {
    value: 5,
    type: 'number',
    label: 'Max Sub Steps',
    group: 'SYSTEM',
  },

  // --- Audio ---
  defaultMusicVolume: {
    value: 0.22,
    type: 'number',
    label: 'Default Music Volume',
    group: 'AUDIO',
    min: 0,
    max: 1,
    step: 0.05,
  },
  defaultSfxVolume: {
    value: 0.65,
    type: 'number',
    label: 'Default SFX Volume',
    group: 'AUDIO',
    min: 0,
    max: 1,
    step: 0.05,
  },
  backgroundMusicUrl: {
    value:
      'https://storage.googleapis.com/assets-gen-playground/musiclibrary/haunted_hollow.mp3',
    type: 'string',
    label: 'Background Music URL',
    group: 'AUDIO',
  },
  zombieDeathAudioUrl: {
    value: '',
    type: 'string',
    label: 'Custom Zombie Death Audio URL (.mp3/.wav/.ogg)',
    group: 'AUDIO',
  },
  defaultZombieDeathVolume: {
    value: 0.85,
    type: 'number',
    label: 'Default Zombie Death Volume',
    group: 'AUDIO',
    min: 0,
    max: 1,
    step: 0.05,
  },
};

/**
 * Configurable External/Custom & Procedural Fallback Zombie Death Audio Settings:
 * - Supports external URLs/paths (.mp3/.wav/.ogg) and local file uploads in Gameplay Settings
 * - Enforces max concurrent voices (3) + global/per-zombie cooldown to avoid clipping/spam
 */
export const ZOMBIE_DEATH_AUDIO_CONFIG = {
  maxConcurrentVoices: 3,
  globalCooldownSec: 0.075,
  defaultVolume: 0.85,
  defaultExternalUrls: [] as readonly string[],
};

const {playgroundConfig} = globalThis as {
  playgroundConfig?: Record<string, unknown>;
};
if (playgroundConfig) {
  for (const [key, value] of Object.entries(playgroundConfig)) {
    if (key in CONFIG) {
      Object.assign(CONFIG[key as keyof typeof CONFIG], {value});
    }
  }
}

export type ConfigKey = keyof typeof CONFIG;

export function getConfig<K extends ConfigKey>(
  key: K,
): (typeof CONFIG)[K]['value'] {
  return CONFIG[key].value;
}

export const PRESETS = {};

export const MAGIC_PERKS: Record<MagicPerkId, MagicPerkSpec> = {
  stealth: {
    id: 'stealth',
    nameAr: 'عباءة التخفي (7ث / دقيقة)',
    shortAr: 'تخفي',
    descAr: 'يخفيك عن الزومبي لمدة 7 ثوانٍ كل 60 ثانية',
    color: '#a855f7',
  },
  blood_shield: {
    id: 'blood_shield',
    nameAr: 'درع الدماء والانتقام (4 ضربات)',
    shortAr: 'درع دم',
    descAr: 'شريط دماء إضافي متجدد + قضاء فوري على أول 4 زومبي يضربونك كل دقيقتين',
    color: '#ef4444',
  },
  fast_reload: {
    id: 'fast_reload',
    nameAr: 'إعادة التلقيم السريع',
    shortAr: 'تلقيم×2',
    descAr: 'يضاعف سرعة تبديل المخزن والتلقيم باليد',
    color: '#22d3ee',
  },
  double_shot: {
    id: 'double_shot',
    nameAr: 'الطلقة المزدوجة',
    shortAr: 'طلقتين',
    descAr: 'كل طلقة تخرج من الفوهة تنقسم إلى طلقتين بقوة مضاعفة',
    color: '#f59e0b',
  },
  self_revive: {
    id: 'self_revive',
    nameAr: 'إعادة للحياة (مرة واحدة)',
    shortAr: 'إنعاش',
    descAr: 'يعيدك للحياة بكامل صحتك مع موجة صدّ قوية عند السقوط',
    color: '#10b981',
  },
  turbo_sprint: {
    id: 'turbo_sprint',
    nameAr: 'الركض السريع',
    shortAr: 'سرعة+',
    descAr: 'يزيد سرعة الركض والتزحلق والمناورة بشكل كبير',
    color: '#38bdf8',
  },
};

export const MAGIC_PERK_IDS: MagicPerkId[] = [
  'stealth',
  'blood_shield',
  'fast_reload',
  'double_shot',
  'self_revive',
  'turbo_sprint',
];

export const STOCK_OPTIONS: Record<StockId, StockSpec> = {
  standard: {
    id: 'standard',
    nameAr: 'مقبض قياسي متوازن',
    benefitAr: 'توازن شامل • ثبات +8% • تحكم سلس',
    recoilMult: 0.92,
    spreadMult: 0.95,
    speedMult: 1.0,
    adsSpeedMult: 1.05,
    reloadSpeedMult: 1.0,
    weightDelta: 0,
  },
  tactical: {
    id: 'tactical',
    nameAr: 'مقبض تكتيكي متطور',
    benefitAr: 'ارتداد -24% • سرعة إيم +22% • دقة +12%',
    recoilMult: 0.76,
    spreadMult: 0.88,
    speedMult: 1.02,
    adsSpeedMult: 1.22,
    reloadSpeedMult: 1.08,
    weightDelta: -0.04,
  },
  heavy: {
    id: 'heavy',
    nameAr: 'مقبض ثقيل مثبّت',
    benefitAr: 'ارتداد -40% • دقة عالية +26% • ثبات قصوى',
    recoilMult: 0.6,
    spreadMult: 0.74,
    speedMult: 0.95,
    adsSpeedMult: 0.92,
    reloadSpeedMult: 0.98,
    weightDelta: 0.14,
  },
  lightweight: {
    id: 'lightweight',
    nameAr: 'مقبض خفيف رياضي',
    benefitAr: 'سرعة حركة +14% • تلقيم أسرع +20% • إيم سريع',
    recoilMult: 0.88,
    spreadMult: 0.92,
    speedMult: 1.14,
    adsSpeedMult: 1.28,
    reloadSpeedMult: 1.2,
    weightDelta: -0.16,
  },
};

export const STOCK_IDS: StockId[] = [
  'standard',
  'tactical',
  'heavy',
  'lightweight',
];

export const SCOPE_OPTIONS: Record<ScopeId, ScopeSpec> = {
  sniper_8x: {
    id: 'sniper_8x',
    nameAr: 'منظار قناص بعيد المدى (8×)',
    shortAr: 'قناص 8×',
    benefitAr: 'تكبير عالٍ 6×–8× مع عدسة قنص وشبكة Mil-Dot • دقة فائقة',
    adsFov: 18,
    adsSpreadMult: 0.22,
    adsSpeedMult: 0.8,
    reticleColor: '#38bdf8',
  },
  thermal: {
    id: 'thermal',
    nameAr: 'منظار حراري (Thermal FLIR)',
    shortAr: 'حراري',
    benefitAr: 'يكشف البصمة الحرارية للزومبي بتوهج واضح في الظلام والدخان',
    adsFov: 38,
    adsSpreadMult: 0.44,
    adsSpeedMult: 0.94,
    reticleColor: '#f97316',
  },
  night_vision: {
    id: 'night_vision',
    nameAr: 'منظار رؤية ليلية (NVG)',
    shortAr: 'ليلي NVG',
    benefitAr: 'إضاءة ليلية خضراء واضحة لكشف الممرات المظلمة والأركان',
    adsFov: 44,
    adsSpreadMult: 0.5,
    adsSpeedMult: 0.98,
    reticleColor: '#22c55e',
  },
  ww2_vintage: {
    id: 'ww2_vintage',
    nameAr: 'منظار كلاسيكي WWII (ZF-39)',
    shortAr: 'كلاسيك WWII',
    benefitAr: 'أنبوب معدني نحاسي كلاسيكي من الحرب العالمية الثانية بشبكة T-Post',
    adsFov: 30,
    adsSpreadMult: 0.34,
    adsSpeedMult: 0.88,
    reticleColor: '#d97706',
  },
  hybrid_laser: {
    id: 'hybrid_laser',
    nameAr: 'منظار هجين ليزري تكتيكي',
    shortAr: 'هجين ليزر',
    benefitAr: 'شعاع ليزر تكتيكي 3D دقيق • رماية سريعة وثبات فائق من الورك والمنظار',
    adsFov: 56,
    adsSpreadMult: 0.46,
    hipSpreadMult: 0.72,
    adsSpeedMult: 1.28,
    reticleColor: '#ef4444',
  },
};

export const SCOPE_IDS: ScopeId[] = [
  'hybrid_laser',
  'sniper_8x',
  'thermal',
  'night_vision',
  'ww2_vintage',
];

/** Hardcore 500-Kill Reward, MJ3 Heat Threshold & Room 6 Weapon Upgrade Machine Constants! */
export const HARDCORE_GROZA_KILLS_REQ = 500;
export const MJ3_HEAT_THRESHOLD_ROUNDS = 50;
export const WEAPON_UPGRADE_COST = 10000;
export const MAX_WEAPON_UPGRADES = 6;
/** Each upgrade makes the weapon 50% stronger than before (+50% per upgrade tier). */
export const WEAPON_UPGRADE_POWER_MULT = 1.5;

/** Distinct bullet / tracer / muzzle-flash colors for Upgrade Levels 0 (base) and 1..6! */
export const WEAPON_UPGRADE_COLORS: readonly string[] = [
  '#fde047', // Lv.0 Base brass/yellow
  '#22d3ee', // Lv.1 Electric Cyan
  '#34d399', // Lv.2 Toxic Emerald
  '#c084fc', // Lv.3 Arcane Violet
  '#fb7185', // Lv.4 Crimson Rose
  '#f59e0b', // Lv.5 Solar Gold
  '#ff2a85', // Lv.6 Hyper Magenta-Plasma (MAX)
];

export const WEAPON_UPGRADE_TIER_LABELS_AR: readonly string[] = [
  'قياسي • Base',
  'تطوير ١ (سماوي) • Lv.1 Cyan',
  'تطوير ٢ (زمردي) • Lv.2 Emerald',
  'تطوير ٣ (بنفسجي) • Lv.3 Violet',
  'تطوير ٤ (قرمزي) • Lv.4 Crimson',
  'تطوير ٥ (ذهبي) • Lv.5 Solar Gold',
  'تطوير ٦ (بلازما ماكس) • Lv.6 MAX',
];

/**
 * Exclusive Concrete-Interior Upgrades ("من داخل الخرسانة") — ONLY available for Groza & MJ3!
 * Each concrete-interior upgrade adds dedicated extra damage, concrete core armor & stability.
 */
export function isConcreteUpgradeableWeapon(id: WeaponId): boolean {
  return id === 'groza' || id === 'mj3';
}

export const CONCRETE_UPGRADES: Record<ConcreteTier, ConcreteUpgradeSpec> = {
  0: {
    level: 0,
    nameAr: 'فولاذ قياسي • Standard Steel Chassis',
    shortAr: 'أساسي',
    benefitAr: 'هيكل فولاذي بدون تطوير خرساني داخلي • +0 ضرر إضافي',
    damageBonus: 0,
    recoilMult: 1.0,
    impulseBonus: 0,
    magBonus: 0,
  },
  1: {
    level: 1,
    nameAr: 'قلب خرساني ١ (من داخل الخرسانة) • Concrete Core I',
    shortAr: 'خرسانة ١',
    benefitAr: 'ضرر إضافي +12 من داخل الخرسانة • ارتداد -12% • مخزن +4',
    damageBonus: 12,
    recoilMult: 0.88,
    impulseBonus: 1.8,
    magBonus: 4,
  },
  2: {
    level: 2,
    nameAr: 'تسليح خرساني داخلي ٢ • Reinforced Concrete Core II',
    shortAr: 'خرسانة ٢',
    benefitAr: 'ضرر إضافي +26 من داخل الخرسانة • ارتداد -22% • مخزن +8',
    damageBonus: 26,
    recoilMult: 0.78,
    impulseBonus: 3.4,
    magBonus: 8,
  },
  3: {
    level: 3,
    nameAr: 'حصن الخرسانة الداخلي ٣ 💀 • Concrete Fortress Core III',
    shortAr: 'خرسانة ٣ 💀',
    benefitAr: 'ضرر إضافي +44 من داخل الخرسانة • ارتداد -32% • مخزن +12 • درع خرساني كامل',
    damageBonus: 44,
    recoilMult: 0.68,
    impulseBonus: 5.2,
    magBonus: 12,
  },
};

export const CONCRETE_TIERS: ConcreteTier[] = [0, 1, 2, 3];

export function getEffectiveWeaponMagSize(
  id: WeaponId,
  concreteLevel: ConcreteTier = 0,
): number {
  const base = WEAPONS[id].magSize;
  if (!isConcreteUpgradeableWeapon(id) || base <= 0) return base;
  return base + CONCRETE_UPGRADES[concreteLevel].magBonus;
}

export function getGrozaConcreteDamageBonus(
  id: WeaponId,
  concreteLevel: ConcreteTier = 0,
): number {
  if (!isConcreteUpgradeableWeapon(id)) return 0;
  return CONCRETE_UPGRADES[concreteLevel].damageBonus;
}

export const WEAPON_CATEGORIES: ReadonlyArray<{
  id: 'all' | 'pistol' | 'smg' | 'rifle' | 'shotgun' | 'marksman' | 'melee_support';
  labelAr: string;
}> = [
  {id: 'all', labelAr: 'الكل • All'},
  {id: 'pistol', labelAr: 'مسدسات • Pistols'},
  {id: 'smg', labelAr: 'رشاشات • SMGs'},
  {id: 'rifle', labelAr: 'بنادق • Rifles'},
  {id: 'shotgun', labelAr: 'شوزن • Shotguns'},
  {id: 'marksman', labelAr: 'قنص • Marksman'},
  {id: 'melee_support', labelAr: 'دعم ويدوي • Support'},
];

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  baseball_bat: {
    id: 'baseball_bat',
    nameAr: 'مضرب بيسبول خشبي',
    shortAr: 'مضرب بيسبول',
    category: 'melee_support',
    descAr: 'سلاح البداية اليدوي لجمع نقاط أول سلاح ناري.',
    isMelee: true,
    damage: 58,
    fireRate: 1.65,
    pellets: 1,
    spread: 0,
    adsSpreadMult: 1,
    adsFov: 88,
    opticMountY: 0.1,
    recoilKick: 0.45,
    playerPushback: 0,
    impulse: 12.5,
    weight: 0.85,
    speedMult: 1.12,
    turnMult: 1.15,
    magSize: 0,
    reloadTime: 0,
    range: 2.9,
    color: '#92400e',
    accentColor: '#f59e0b',
    sfx: 'melee',
  },
  // Campaign Final Completion Permanent Reward: Premium Dual Pistols ("مسدسين مزدوجين")!
  dual_pistols: {
    id: 'dual_pistols',
    nameAr: 'مسدسين مزدوجين • Dual Pistols',
    shortAr: 'مسدسين مزدوجين',
    category: 'pistol',
    isDualWield: true,
    isPremiumReward: true,
    descAr:
      'مكافأة إتمام الحملة بالكامل 💎 بريميوم: يُفتحان بعد هزيمة الزومبي النهائيين ليحلّا محل مضرب البيسبول كسلاح بداية دائم في نمط البقاء • Campaign final completion Premium reward replacing the bat as your Survival starter!',
    damage: 34,
    fireRate: 7.6,
    pellets: 1,
    spread: 0.026,
    adsSpreadMult: 0.34,
    adsFov: 74,
    opticMountY: 0.104,
    recoilKick: 0.27,
    playerPushback: 0.45,
    impulse: 6.4,
    weight: 0.94,
    speedMult: 1.08,
    turnMult: 1.12,
    magSize: 30,
    reloadTime: 1.45,
    range: 35,
    color: '#334155',
    accentColor: '#38bdf8',
    sfx: 'gun',
  },
  // Hardcore (Zoro) 500-Kill Permanent Reward: OTs-14 Groza Bullpup Rifle!
  groza: {
    id: 'groza',
    nameAr: 'غروزا (Groza OTs-14) 💀',
    shortAr: 'Groza 💀',
    category: 'rifle',
    isHardcoreReward: true,
    descAr:
      'مكافأة هارد كور الحصرية لزورو (500 قتلة): بندقية بولباب مدمجة فائقة القوة عيار 9×39 — قابل للتطوير من داخل الخرسانة (حصرياً مع MJ3) لضرر إضافي! • Zoro Hardcore 500-kill exclusive compact bullpup rifle — upgradable from inside concrete (exclusively with MJ3)!',
    partsAr: [
      {
        partAr: 'جسم البولباب المدمج • Compact Bullpup Receiver',
        detailAr:
          'هيكل فولاذي مضغوط ينقل مجموعة الترباس للخلف ليمنح توازناً مدمجاً وسرعة مناورة عالية مع حاضنة التطوير من داخل الخرسانة.',
      },
      {
        partAr: 'السبطانة وفوهة الإطلاق • Short Barrel & Muzzle Brake',
        detailAr:
          'سبطانة سميكة مدمجة تنتهي بكابح فوهة/كاتم محزّز يثبّت المسار ويقلّل الوميض والارتداد عند الرماية المتتالية.',
      },
      {
        partAr: 'المخزن الخلفي المنحني • Rear Bullpup Magazine',
        detailAr:
          'مخزن فولاذي منحنٍ مثبّت خلف المقبض بسعة 36 طلقة عيار 9×39 (تزداد بالتطوير الخرساني الداخلي حتى 48 طلقة).',
      },
      {
        partAr: 'المقبض الأمامي وزناد الإطلاق • Forward Grip & Trigger Guard',
        detailAr:
          'مقبض مسدسي أمامي مائل مع قوس زناد واسع للتحكم السريع والإطلاق الفوري في المساحات الضيقة.',
      },
      {
        partAr: 'المقبض العلوي وسكة التصويب • Carrying Handle & Optic Rail',
        detailAr:
          'قنطرة حمل مرتفعة مدمجة بأعلاها سكة تكتيكية وشعيرة خلفية وأمامية لحمل السكوبات الخمسة بدقة فائقة.',
      },
      {
        partAr: 'الواقي الأمامي والأخمص المدمج • Handguard & Rear Buttpad Stock',
        detailAr:
          'واقي أمامي محزز بفتحات تهوية وأخمص خلفي مطاطي مدمج مباشرة بالهيكل لامتصاص الارتداد القوي.',
      },
    ],
    damage: 56,
    fireRate: 12.2,
    pellets: 1,
    spread: 0.026,
    adsSpreadMult: 0.21,
    adsFov: 62,
    opticMountY: 0.162,
    recoilKick: 0.38,
    playerPushback: 0.88,
    impulse: 11.4,
    weight: 1.18,
    speedMult: 0.99,
    turnMult: 1.03,
    magSize: 36,
    reloadTime: 1.5,
    range: 48,
    piercing: true,
    color: '#1f242c',
    accentColor: '#ef4444',
    sfx: 'gun',
  },
  // Rare Mystery Box Drop (10% chance): American Colt ("الكولت الأمريكي")!
  american_colt: {
    id: 'american_colt',
    nameAr: 'الكولت الأمريكي • American Colt ★',
    shortAr: 'الكولت الأمريكي',
    category: 'pistol',
    isRareBoxDrop: true,
    boxRarityLabelAr: '★ سلاح نادر (10%) • Rare 10%',
    descAr:
      'مسدس «الكولت الأمريكي» النادر في صندوق الأسلحة (نسبة ظهور 10%): هيكل فولاذي كلاسيكي، سبطانة مصقولة بشعيرة أمامية وخلفية، قبضة خشبية محزّزة، دقة فردية خارقة وقوة صدمة عالية مع تلقيم واقعي بإخراج المخزن من المقبض وسحب السلايد! • Rare (10%) Mystery Box classic American Colt sidearm with crisp single-shot accuracy, heavy punch & full mag-eject/slide-rack reload!',
    partsAr: [
      {
        partAr: 'هيكل وإطار الكولت الفولاذي • Classic Colt Frame & Receiver',
        detailAr:
          'إطار فولاذي كلاسيكي مصقول مع واقي غبار سفلي وأمان خلفي للقبضة (Beavertail) يمنح ثباتاً عالياً.',
      },
      {
        partAr: 'السبطانة والسلايد والشعيرة • Barrel, Slide & Front/Rear Sights',
        detailAr:
          'سبطانة مصقولة مع سلايد متحرك محزّز وشعيرة خلفية محفورة وشعيرة أمامية ذهبية لدقة تصويب فائقة.',
      },
      {
        partAr: 'القبضة الخشبية المحزّزة • Textured Walnut Grip & Hammer',
        detailAr:
          'ألواح قبضة من خشب الجوز المحزّز بمسامير نحاسية ومطرقة خلفية مكشوفة.',
      },
      {
        partAr: 'مجموعة الزناد وقوس الحماية • Trigger Assembly & Guard',
        detailAr:
          'زناد خفيف الاستجابة داخل قوس حماية فولاذي مع ذراع أمان جانبي دقيق.',
      },
      {
        partAr: 'مخزن المقبض القابل للإخراج • Detachable Grip Magazine',
        detailAr:
          'مخزن فولاذي 12 طلقة يُسحب من أسفل المقبض ويُستبدل بآخر ممتلئ ثم يُسحب السلايد لتلقيم الطلقة.',
      },
    ],
    damage: 78,
    fireRate: 3.6,
    pellets: 1,
    spread: 0.011,
    adsSpreadMult: 0.16,
    adsFov: 64,
    opticMountY: 0.106,
    recoilKick: 0.54,
    playerPushback: 0.92,
    impulse: 12.6,
    weight: 0.98,
    speedMult: 1.04,
    turnMult: 1.1,
    magSize: 12,
    reloadTime: 1.35,
    range: 46,
    piercing: true,
    color: '#94a3b8',
    accentColor: '#f59e0b',
    sfx: 'gun',
  },
  // 1. M1911 Classic Pistol
  m1911: {
    id: 'm1911',
    nameAr: 'مسدس M1911 الكلاسيكي',
    shortAr: 'M1911',
    category: 'pistol',
    descAr: 'فولاذ مصقول وقبضة خشبية محببة مع سلايد واضح وارتداد حاد وسريع.',
    damage: 42,
    fireRate: 4.0,
    pellets: 1,
    spread: 0.024,
    adsSpreadMult: 0.26,
    adsFov: 70,
    opticMountY: 0.102,
    recoilKick: 0.46,
    playerPushback: 0.75,
    impulse: 7.4,
    weight: 0.96,
    speedMult: 1.03,
    turnMult: 1.08,
    magSize: 14,
    reloadTime: 1.2,
    range: 34,
    color: '#94a3b8',
    accentColor: '#f59e0b',
    sfx: 'gun',
  },
  // 2. 9mm Tactical Pistol
  tactical_9mm: {
    id: 'tactical_9mm',
    nameAr: 'مسدس 9mm التكتيكي',
    shortAr: '9mm تكتيكي',
    category: 'pistol',
    descAr: 'سبطانة مكشوفة وسلايد انسيابي بتوازن عالٍ بين الثبات والتلقيم السريع.',
    damage: 33,
    fireRate: 5.4,
    pellets: 1,
    spread: 0.02,
    adsSpreadMult: 0.24,
    adsFov: 70,
    opticMountY: 0.102,
    recoilKick: 0.3,
    playerPushback: 0.55,
    impulse: 5.8,
    weight: 0.92,
    speedMult: 1.05,
    turnMult: 1.1,
    magSize: 22,
    reloadTime: 1.05,
    range: 34,
    color: '#475569',
    accentColor: '#38bdf8',
    sfx: 'gun',
  },
  // 3. Polymer Compact Pistol
  polymer_compact: {
    id: 'polymer_compact',
    nameAr: 'مسدس بوليمر مدمج',
    shortAr: 'بوليمر مدمج',
    category: 'pistol',
    descAr: 'هيكل بوليمر أسود مطفأ خفيف الوزن يمنح سرعة حركة وتصويب فائقة.',
    damage: 30,
    fireRate: 6.2,
    pellets: 1,
    spread: 0.022,
    adsSpreadMult: 0.25,
    adsFov: 72,
    opticMountY: 0.1,
    recoilKick: 0.22,
    playerPushback: 0.42,
    impulse: 5.0,
    weight: 0.82,
    speedMult: 1.11,
    turnMult: 1.18,
    magSize: 24,
    reloadTime: 1.0,
    range: 32,
    color: '#18181b',
    accentColor: '#10b981',
    sfx: 'gun',
  },
  // 4. Heavy Magnum Revolver
  magnum_revolver: {
    id: 'magnum_revolver',
    nameAr: 'ريفولفر ماغنوم ثقيل',
    shortAr: 'ريفولفر .44',
    category: 'pistol',
    descAr: 'أسطوانة دوارة كلاسيكية وقوة إصابة هائلة مع ارتداد ثقيل وتلقيم متأنٍ.',
    damage: 94,
    fireRate: 1.9,
    pellets: 1,
    spread: 0.016,
    adsSpreadMult: 0.2,
    adsFov: 66,
    opticMountY: 0.115,
    recoilKick: 0.92,
    playerPushback: 1.9,
    impulse: 14.2,
    weight: 1.18,
    speedMult: 0.97,
    turnMult: 0.96,
    magSize: 6,
    reloadTime: 2.05,
    range: 40,
    color: '#cbd5e1',
    accentColor: '#f59e0b',
    sfx: 'gun',
  },
  // 5. Thompson SMG
  thompson: {
    id: 'thompson',
    nameAr: 'رشاش تومبسون الكلاسيكي',
    shortAr: 'تومبسون',
    category: 'smg',
    descAr: 'لمسات خشبية وواقي سبطانة مضلّع، معدل إطلاق سريع وارتداد يتصاعد تدريجياً.',
    progressiveRecoil: true,
    damage: 29,
    fireRate: 13.8,
    pellets: 1,
    spread: 0.042,
    adsSpreadMult: 0.34,
    adsFov: 68,
    opticMountY: 0.112,
    recoilKick: 0.31,
    playerPushback: 0.72,
    impulse: 6.4,
    weight: 1.38,
    speedMult: 0.91,
    turnMult: 0.93,
    magSize: 60,
    reloadTime: 1.85,
    range: 34,
    color: '#27272a',
    accentColor: '#d97706',
    sfx: 'gun',
  },
  // 6. Compact Submachine Gun (MP5)
  mp5: {
    id: 'mp5',
    nameAr: 'رشاش مدمج تكتيكي (MP5)',
    shortAr: 'MP5 مدمج',
    category: 'smg',
    descAr: 'سبطانة قصيرة وأخمص قابل للطي بثبات ممتاز وسلاسة حركة في القريب والمتوسط.',
    damage: 28,
    fireRate: 13.6,
    pellets: 1,
    spread: 0.032,
    adsSpreadMult: 0.27,
    adsFov: 68,
    opticMountY: 0.11,
    recoilKick: 0.25,
    playerPushback: 0.58,
    impulse: 5.8,
    weight: 1.04,
    speedMult: 1.0,
    turnMult: 1.05,
    magSize: 42,
    reloadTime: 1.4,
    range: 36,
    color: '#1f2937',
    accentColor: '#22d3ee',
    sfx: 'gun',
  },
  // 7. Classic Square SMG (UZI)
  uzi: {
    id: 'uzi',
    nameAr: 'رشاش معدني مربع (UZI)',
    shortAr: 'UZI مربع',
    category: 'smg',
    descAr: 'مخزن داخل المقبض وخفة وزن وسرعة إطلاق فائقة مع اهتزاز واضح.',
    damage: 22,
    fireRate: 18.5,
    pellets: 1,
    spread: 0.056,
    adsSpreadMult: 0.36,
    adsFov: 72,
    opticMountY: 0.11,
    recoilKick: 0.26,
    playerPushback: 0.45,
    impulse: 4.5,
    weight: 0.86,
    speedMult: 1.08,
    turnMult: 1.14,
    magSize: 48,
    reloadTime: 1.28,
    range: 30,
    color: '#334155',
    accentColor: '#fb923c',
    sfx: 'gun',
  },
  // 7B. High Tactical Speed Combat Machine Gun / SMG-Style Rifle ("ASM")!
  asm: {
    id: 'asm',
    nameAr: 'رشاش ASM التكتيكي • ASM ⚡',
    shortAr: 'ASM ⚡',
    category: 'smg',
    descAr:
      'رشاش قتالي «ASM» مصمم بسرعة تكتيكية عالية: حركة رشيقة، تصويب فائق الاستجابة، تلقيم سريع ومعدل إطلاق ناري متواصل بمجسم تكتيكي مفصّل! • High tactical speed combat SMG-rifle with ultra-agile handling, rapid ADS, crisp mobility & snappy full-auto flow!',
    partsAr: [
      {
        partAr: 'الهيكل التكتيكي المدمج • Compact Tactical Receiver',
        detailAr:
          'جسم ألمنيوم تكتيكي خفيف الوزن بفتحات تخفيف وزن وقبضة توازن سريعة للحركة القتالية الخاطفة.',
      },
      {
        partAr: 'السبطانة وكابح الفوهة • Fluted Barrel & Compensator Muzzle',
        detailAr:
          'سبطانة محزّزة قصيرة تنتهي بكابح فوهة مزدوج يقلّل الارتداد الجانبي أثناء الرماية السريعة.',
      },
      {
        partAr: 'المقبض الأمامي والمسدسي المريح • Ergonomic Foregrip & Pistol Grip',
        detailAr:
          'مقبض أمامي مائل وقبضة مسدسية محزّزة لتوجيه خاطف وتحكم عالٍ أثناء المناورة والركض.',
      },
      {
        partAr: 'المخزن الانسيابي المدمج • Streamlined 44-Round Magazine',
        detailAr:
          'مخزن بوليمر انسيابي مائل للأمام بسعة 44 طلقة وتبديل خاطف يبقيك في قلب الاشتباك.',
      },
      {
        partAr: 'سكة التصويب العلوية • Full-Length Top Sight Rail',
        detailAr:
          'سكة تكتيكية ممتدة على طول الهيكل لتركيب السكوبات الخمسة وتبديلها فوراً أثناء اللعب.',
      },
      {
        partAr: 'الأخمص التكتيكي السريع • Lightweight Tactical Stock',
        detailAr:
          'أخمص مدمج قابل للسحب يجمع بين الخفة والثبات وسرعة الدخول للمنظار.',
      },
    ],
    damage: 33,
    fireRate: 15.6,
    pellets: 1,
    spread: 0.025,
    adsSpreadMult: 0.22,
    adsFov: 66,
    opticMountY: 0.114,
    recoilKick: 0.23,
    playerPushback: 0.44,
    impulse: 6.8,
    weight: 0.88,
    speedMult: 1.15, // High tactical speed!
    turnMult: 1.22,
    magSize: 44,
    reloadTime: 1.12,
    range: 39,
    color: '#1e2634',
    accentColor: '#22d3ee',
    sfx: 'gun',
  },
  // 8A. Galil Assault Rifle ("جليل • Galil")!
  galil: {
    id: 'galil',
    nameAr: 'بندقية جليل • Galil',
    shortAr: 'جليل • Galil',
    category: 'rifle',
    descAr:
      'بندقية «جليل» القتالية الشهيرة: هيكل فولاذي متين، سبطانة بغطاء فوهة مشقوق، واقٍ أمامي متين، مخزن منحنٍ 35 طلقة، أخمص معدني وأداء موثوق وثابت في المدى القريب والمتوسط! • Durable Galil combat rifle with reliable close-to-mid range firepower, curved 35-round magazine & rugged stability!',
    partsAr: [
      {
        partAr: 'الهيكل الفولاذي المتين • Durable Milled Receiver',
        detailAr:
          'جسم فولاذي صلب بتصميم كلاسيكي موثوق مع مقبض تعشيق مقلوب للأعلى لسهولة التلقيم باليدين.',
      },
      {
        partAr: 'السبطانة وفوهة الإطلاق • Heavy Barrel & Slotted Flash Hider',
        detailAr:
          'سبطانة عيار 5.56 قوية مع أنبوب غاز علوي وكابح لهب مشقوق وشعيرة أمامية محمية.',
      },
      {
        partAr: 'الواقي الأمامي المحزّز • Rugged Vented Handguard',
        detailAr:
          'واقي أمامي مضلّع بفتحات تهوية يقاوم الحرارة ويوفر قبضة ثابتة للرمي المتتابع.',
      },
      {
        partAr: 'المقبض المسدسي المائل • Contoured Pistol Grip',
        detailAr:
          'قبضة بوليمر متينة بزاوية مريحة وقوس زناد واسع للاستجابة السريعة في القتال.',
      },
      {
        partAr: 'المخزن الفولاذي المنحني • Curved 35-Round Magazine',
        detailAr:
          'مخزن فولاذي منحنٍ يتسع لـ 35 طلقة يمنح استمرارية نيران عالية في المدى القريب والمتوسط.',
      },
      {
        partAr: 'الشعيرة وسكة التصويب • Flip Sights & Top Optic Rail',
        detailAr:
          'شعيرة خلفية محمية وسكة علوية متوافقة مع جميع السكوبات الخمسة.',
      },
      {
        partAr: 'الأخمص المعدني الجانبي • Signature Tubular Folding Stock',
        detailAr:
          'أخمص أنبوبي فولاذي مزدوج القضبان يمنح توازناً ممتازاً وثباتاً عالياً مع كل رشقة.',
      },
    ],
    damage: 44,
    fireRate: 11.4,
    pellets: 1,
    spread: 0.031,
    adsSpreadMult: 0.23,
    adsFov: 64,
    opticMountY: 0.114,
    recoilKick: 0.39,
    playerPushback: 0.96,
    impulse: 9.8,
    weight: 1.38,
    speedMult: 0.93,
    turnMult: 0.95,
    magSize: 35,
    reloadTime: 1.6,
    range: 46,
    color: '#2b313b',
    accentColor: '#10b981',
    sfx: 'gun',
  },
  // 8. Classic Assault Rifle (AKM)
  akm: {
    id: 'akm',
    nameAr: 'بندقية كلاسيكية داكنة (AKM)',
    shortAr: 'AKM كلاسيك',
    category: 'rifle',
    descAr: 'خشب داكن وهيكل معدني متين بقوة إصابة مرتفعة وارتداد واضح يتطلب تحكماً.',
    damage: 47,
    fireRate: 9.8,
    pellets: 1,
    spread: 0.046,
    adsSpreadMult: 0.29,
    adsFov: 65,
    opticMountY: 0.105,
    recoilKick: 0.56,
    playerPushback: 1.35,
    impulse: 10.6,
    weight: 1.5,
    speedMult: 0.87,
    turnMult: 0.87,
    magSize: 42,
    reloadTime: 1.75,
    range: 44,
    color: '#3f3f46',
    accentColor: '#f59e0b',
    sfx: 'gun',
  },
  // 9. Modular Carbine Rifle (M416)
  m416: {
    id: 'm416',
    nameAr: 'كاربين معياري (M416)',
    shortAr: 'M416 معياري',
    category: 'rifle',
    descAr: 'مقبض أمامي وسكة تصويب بدقة عالية وارتداد أهدأ وسرعة تبديل ممتازة.',
    damage: 35,
    fireRate: 12.6,
    pellets: 1,
    spread: 0.032,
    adsSpreadMult: 0.24,
    adsFov: 64,
    opticMountY: 0.11,
    recoilKick: 0.34,
    playerPushback: 0.82,
    impulse: 7.4,
    weight: 1.28,
    speedMult: 0.94,
    turnMult: 0.96,
    magSize: 45,
    reloadTime: 1.55,
    range: 44,
    color: '#272f3a',
    accentColor: '#38bdf8',
    sfx: 'gun',
  },
  // 10. Battle Rifle
  battle_rifle: {
    id: 'battle_rifle',
    nameAr: 'بندقية قتالية ثقيلة (Battle Rifle)',
    shortAr: 'بندقية قتالية',
    category: 'rifle',
    descAr: 'سبطانة طويلة وثقيلة بقوة اختراق عالية وارتداد قوي مع كل طلقة.',
    damage: 66,
    fireRate: 7.0,
    pellets: 1,
    spread: 0.028,
    adsSpreadMult: 0.22,
    adsFov: 60,
    opticMountY: 0.112,
    recoilKick: 0.76,
    playerPushback: 1.9,
    impulse: 13.8,
    weight: 1.68,
    speedMult: 0.82,
    turnMult: 0.8,
    magSize: 30,
    reloadTime: 1.95,
    range: 52,
    piercing: true,
    color: '#292524',
    accentColor: '#eab308',
    sfx: 'gun',
  },
  // 11. Pump-Action Shotgun
  pump_shotgun: {
    id: 'pump_shotgun',
    nameAr: 'شوزن بومب يدوي (Pump-Action)',
    shortAr: 'شوزن بومب',
    category: 'shotgun',
    descAr: 'تعشيق ضخ يدوي ميكانيكي واضح مع انتشار واسع وقوة ساحقة في القريب.',
    damage: 24,
    fireRate: 1.15,
    pellets: 7,
    spread: 0.145,
    adsSpreadMult: 0.65,
    adsFov: 74,
    opticMountY: 0.105,
    recoilKick: 1.18,
    playerPushback: 3.4,
    impulse: 15.0,
    weight: 1.48,
    speedMult: 0.87,
    turnMult: 0.87,
    magSize: 10,
    reloadTime: 2.0,
    range: 24,
    color: '#334155',
    accentColor: '#f97316',
    sfx: 'gun',
  },
  // 12. Double-Barrel Shotgun
  double_shotgun: {
    id: 'double_shotgun',
    nameAr: 'شوزن مزدوج السبطانة (Break-Action)',
    shortAr: 'شوزن مزدوج',
    category: 'shotgun',
    descAr: 'إطلاق طلقة أو طلقتين متتاليتين بقوة هائلة وكسر السبطانة للتلقيم.',
    damage: 32,
    fireRate: 3.4,
    pellets: 8,
    spread: 0.155,
    adsSpreadMult: 0.68,
    adsFov: 74,
    opticMountY: 0.105,
    recoilKick: 1.4,
    playerPushback: 4.4,
    impulse: 17.5,
    weight: 1.42,
    speedMult: 0.89,
    turnMult: 0.88,
    magSize: 2,
    reloadTime: 1.55,
    range: 22,
    color: '#475569',
    accentColor: '#ea580c',
    sfx: 'gun',
  },
  // 12B. Common Mystery Box Drop: Automatic Shotgun ("شوت غان اوتوماتيك")!
  auto_shotgun: {
    id: 'auto_shotgun',
    nameAr: 'شوت غان اوتوماتيك • Automatic Shotgun',
    shortAr: 'شوت غان اوتيك',
    category: 'shotgun',
    boxRarityLabelAr: 'شائع بالصندوق • Common Drop',
    descAr:
      '«شوت غان اوتيك» أوتوماتيكي بالكامل (سلاح شائع في صندوق الأسلحة): إطلاق آلي سريع ومتواصل بانتشار قوي للمدى القريب والمتوسط، هيكل أوتوماتيكي ثقيل وسبطانة عريضة ومقبض أمامي ومخزن أسطواني 12G مع تبديل سريع للخزان وسحب الترباس! • Common Mystery Box full-auto shotgun with rapid automatic fire, heavy close-to-mid spread & fast drum-swap + bolt-release reload!',
    partsAr: [
      {
        partAr: 'الهيكل الأوتوماتيكي الثقيل • Heavy Automatic Receiver',
        detailAr:
          'جسم فولاذي معزّز بفتحة طرد جانبية واسعة وترباس أوتوماتيكي سريع وسكة علوية للسكوبات.',
      },
      {
        partAr: 'السبطانة العريضة والفوهة • Wide Barrel & Ported Muzzle',
        detailAr:
          'سبطانة عيار 12G عريضة محاطة بدرع تبريد محزّز وكابح فوهة مفرّغ للتحكم بالإطلاق الآلي.',
      },
      {
        partAr: 'المقبض الأمامي التكتيكي • Tactical Foregrip & Handguard',
        detailAr:
          'واقي أمامي مضلّع ومقبض عمودي ثابت لتوجيه الرش المتواصل في الممرات الضيقة.',
      },
      {
        partAr: 'الأخمص الخلفي المدمج • Reinforced Combat Stock',
        detailAr:
          'أخمص خلفي متين يمتص صدمة الطلقات الأوتوماتيكية المتتالية مع قابلية تبديل المقابض بالترسانة.',
      },
      {
        partAr: 'خزان الأسطوانة السريع 12G • 20-Round Drum Magazine Feed',
        detailAr:
          'خزان أسطواني يتسع لـ 20 طلقة 12G يُبدّل بسرعة ثم يُسحب ويُطلق مقبض الترباس لاستئناف الإطلاق الآلي.',
      },
    ],
    damage: 21,
    fireRate: 5.2,
    pellets: 6,
    spread: 0.118,
    adsSpreadMult: 0.58,
    adsFov: 70,
    opticMountY: 0.128,
    recoilKick: 0.68,
    playerPushback: 1.65,
    impulse: 12.2,
    weight: 1.62,
    speedMult: 0.85,
    turnMult: 0.86,
    magSize: 20,
    reloadTime: 1.95,
    range: 29,
    color: '#1f2937',
    accentColor: '#f97316',
    sfx: 'gun',
  },
  // 13. Bolt-Action Marksman Rifle
  bolt_marksman: {
    id: 'bolt_marksman',
    nameAr: 'قناص ترباس يدوي (Bolt-Action)',
    shortAr: 'قناص ترباس',
    category: 'marksman',
    descAr: 'هيكل خشبي ومعدني بدقة فائقة وحركة ترباس يدوي واضحة بعد كل طلقة.',
    damage: 165,
    fireRate: 0.92,
    pellets: 1,
    spread: 0.008,
    adsSpreadMult: 0.1,
    adsFov: 44,
    opticMountY: 0.115,
    recoilKick: 1.38,
    playerPushback: 3.9,
    impulse: 18.5,
    weight: 1.72,
    speedMult: 0.8,
    turnMult: 0.76,
    magSize: 8,
    reloadTime: 2.1,
    range: 58,
    piercing: true,
    color: '#44403c',
    accentColor: '#a855f7',
    sfx: 'gun',
  },
  // 14. Semi-Auto Marksman Rifle
  semi_marksman: {
    id: 'semi_marksman',
    nameAr: 'بندقية دقة شبه آلية (DMR)',
    shortAr: 'قناص DMR',
    category: 'marksman',
    descAr: 'سبطانة طويلة توازن بين المدى البعيد وسرعة الإطلاق المتتابع.',
    damage: 86,
    fireRate: 3.2,
    pellets: 1,
    spread: 0.014,
    adsSpreadMult: 0.16,
    adsFov: 48,
    opticMountY: 0.112,
    recoilKick: 0.82,
    playerPushback: 2.1,
    impulse: 13.2,
    weight: 1.58,
    speedMult: 0.84,
    turnMult: 0.82,
    magSize: 16,
    reloadTime: 1.75,
    range: 55,
    piercing: true,
    color: '#1e293b',
    accentColor: '#22d3ee',
    sfx: 'gun',
  },
  // 15A. Heavy Utility Melee (Heavy Tactical Axe / Prybar)
  heavy_axe: {
    id: 'heavy_axe',
    nameAr: 'فأس فولاذي ثقيل (Utility Melee)',
    shortAr: 'فأس فولاذي',
    category: 'melee_support',
    descAr: 'أداة معدنية ثقيلة بحواف فولاذية واضحة لضربات قريبة قاضية.',
    isMelee: true,
    damage: 118,
    fireRate: 1.25,
    pellets: 1,
    spread: 0,
    adsSpreadMult: 1,
    adsFov: 88,
    opticMountY: 0.1,
    recoilKick: 0.65,
    playerPushback: 0,
    impulse: 17.0,
    weight: 1.25,
    speedMult: 1.0,
    turnMult: 1.02,
    magSize: 0,
    reloadTime: 0,
    range: 3.25,
    color: '#7f1d1d',
    accentColor: '#cbd5e1',
    sfx: 'melee',
  },
  // 15B. Heavy Support LMG (PKC Baseline)
  heavy_support_mg: {
    id: 'heavy_support_mg',
    nameAr: 'رشاش دعم ثقيل (PKC Support LMG)',
    shortAr: 'رشاش PKC',
    category: 'melee_support',
    descAr: 'هيكل معدني ثقيل بفتحات تبريد وحامل ثنائي ومخزن شريطي ضخم.',
    damage: 36,
    fireRate: 13.4,
    pellets: 1,
    spread: 0.052,
    adsSpreadMult: 0.36,
    adsFov: 68,
    opticMountY: 0.132,
    recoilKick: 0.44,
    playerPushback: 1.45,
    impulse: 9.2,
    weight: 2.05,
    speedMult: 0.72,
    turnMult: 0.7,
    magSize: 110,
    reloadTime: 2.45,
    range: 46,
    color: '#27272a',
    accentColor: '#f59e0b',
    sfx: 'gun',
  },
  // Hardcore (Zoro) 500-Kill Premium Mystery Box Reward: MJ3 Heavy Machine Gun (PKC-Style, 2x PKC Fire Rate!)
  mj3: {
    id: 'mj3',
    nameAr: 'رشاش MJ3 الثقيل (PKC) 💎',
    shortAr: 'MJ3 💎',
    category: 'melee_support',
    isPremiumReward: true,
    isHardcoreReward: true,
    inscriptionAr: 'من يستحقه سيأخذه',
    descAr:
      '«من يستحقه سيأخذه» 💎 بريميوم — يدخل صندوق الأسلحة العشوائي بعد 500 قتلة في هارد كور (زورو). ضعف سرعة إطلاق PKC (26.8 طلقة/ث)، سبطانة تتوهج حرارة بعد أول 50 طلقة، مسند [B] بزاوية دوران 180° وثبات فائق، وقابل للتطوير من داخل الخرسانة حصرياً مع Groza! • Hardcore 500-kill Premium PKC-style LMG with 2x fire rate, barrel heat after 50 rounds, 180° deployable bipod & exclusive concrete-interior upgrades!',
    partsAr: [
      {
        partAr: 'هيكل PKC المنقوش • Engraved PKC Receiver («من يستحقه سيأخذه»)',
        detailAr:
          'جسم فولاذي ثقيل يحمل نقش «من يستحقه سيأخذه» وشارة 💎 بريميوم مع غطاء تلقيم شريطي علوي.',
      },
      {
        partAr: 'سبطانة حرارية سريعة • Thermal Heavy Barrel (50+ طلقة)',
        detailAr:
          'سبطانة محزّزة سريعة الإطلاق بضعف سرعة PKC (26.8/ث) تتوهج حرارة بوضوح بعد أول 50 طلقة.',
      },
      {
        partAr: 'مسند ثنائي بزاوية 180° • Deployable 180° Bipod [B]',
        detailAr:
          'مسند فولاذي قابل للتفعيل بزر مستقل يمنح زاوية دوران 180 درجة وتحكماً وثباتاً فائقاً بالارتداد.',
      },
      {
        partAr: 'صندوق الشريط الذهبي • 150-Round Belt Box & Concrete Core',
        detailAr:
          'مخزن شريطي 150 طلقة (حتى 162 بالتطوير من داخل الخرسانة) مع دعم تبديل جميع السكوبات الخمسة فوراً [N].',
      },
    ],
    damage: 42,
    fireRate: 26.8, // Exact 2x (double) the PKC (13.4) fire rate!
    pellets: 1,
    spread: 0.056,
    adsSpreadMult: 0.32,
    adsFov: 66,
    opticMountY: 0.14,
    recoilKick: 0.36,
    playerPushback: 1.25,
    impulse: 10.2,
    weight: 2.0,
    speedMult: 0.76,
    turnMult: 0.75,
    magSize: 150,
    reloadTime: 2.3,
    range: 50,
    piercing: true,
    color: '#1b2029',
    accentColor: '#38bdf8',
    sfx: 'gun',
  },
  // Special High-Impact Tri-Burst Kinetic Energy Sidearm (Lycan Mark II)
  mark2: {
    id: 'mark2',
    nameAr: 'لايكان مارك 2 • Lycan Mark II',
    shortAr: 'Lycan MK2',
    category: 'pistol',
    descAr:
      'سلاح طاقة عالي التأثير بدفعات ثلاثية مثالي لموجات الزومبي الكثيفة والمواقف الحرجة؛ يكافئ التصويب الدقيق ويتطلب إدارة ذكية للذخيرة ومسافة آمنة عن الانفجارات القريبة • High-impact tri-burst energy blaster for intense zombie waves and tight spots—rewards accurate shots while requiring ammo awareness and safe blast spacing.',
    damage: 74,
    fireRate: 2.7,
    pellets: 1,
    burstCount: 3,
    piercing: true,
    spread: 0.012,
    adsSpreadMult: 0.18,
    adsFov: 58,
    opticMountY: 0.11,
    recoilKick: 0.36,
    playerPushback: 0.95,
    impulse: 13.0,
    weight: 1.1,
    speedMult: 0.98,
    turnMult: 1.04,
    magSize: 21,
    reloadTime: 1.4,
    range: 52,
    color: '#1e293b',
    accentColor: '#10b981',
    sfx: 'laser',
  },
  shock_cannon: {
    id: 'shock_cannon',
    nameAr: 'قاذف الصدمات الحركي',
    shortAr: 'صدمات',
    category: 'melee_support',
    descAr: 'قاذف موجات صدمة متفجرة يُطير مجموعات الزومبي.',
    damage: 98,
    fireRate: 1.15,
    pellets: 1,
    spread: 0.025,
    adsSpreadMult: 0.4,
    adsFov: 70,
    opticMountY: 0.165,
    recoilKick: 1.35,
    playerPushback: 4.8,
    impulse: 20.0,
    weight: 1.9,
    speedMult: 0.74,
    turnMult: 0.72,
    magSize: 6,
    reloadTime: 2.0,
    range: 34,
    explosiveRadius: 4.6,
    color: '#0f172a',
    accentColor: '#22d3ee',
    sfx: 'laser',
  },
  heavy_minigun: {
    id: 'heavy_minigun',
    nameAr: 'مدفع رشاش دوار (Minigun)',
    shortAr: 'مدفع دوار',
    category: 'melee_support',
    noAds: true,
    descAr:
      'ست سبطانات دوارة بقبضة مزدوجة باليدين بدون منظار (Hip-Fire) ووزن ثقيل جداً يبطّئ الحركة مع كثافة نيران ساحقة.',
    damage: 27,
    fireRate: 17.8,
    pellets: 1,
    spread: 0.072,
    adsSpreadMult: 1.0,
    adsFov: 96,
    opticMountY: 0.155,
    recoilKick: 0.36,
    playerPushback: 1.25,
    impulse: 7.2,
    weight: 2.55,
    speedMult: 0.54, // Heavy movement slowdown!
    turnMult: 0.58,
    magSize: 95,
    reloadTime: 2.35,
    range: 38,
    color: '#27272a',
    accentColor: '#facc15',
    sfx: 'gun',
  },
};

/** All 26 Armory weapons (includes Hardcore MJ3 & Groza, Premium Dual Pistols, Rare American Colt, Auto Shotgun, Galil, ASM + 19 classic & special weapons). */
export const WEAPON_IDS: WeaponId[] = [
  'mj3',
  'groza',
  'galil',
  'asm',
  'dual_pistols',
  'american_colt',
  'm1911',
  'tactical_9mm',
  'polymer_compact',
  'magnum_revolver',
  'thompson',
  'mp5',
  'uzi',
  'akm',
  'm416',
  'battle_rifle',
  'auto_shotgun',
  'pump_shotgun',
  'double_shotgun',
  'bolt_marksman',
  'semi_marksman',
  'heavy_axe',
  'heavy_support_mg',
  'mark2',
  'shock_cannon',
  'heavy_minigun',
];

/** Generous reserve ammo for dense sustained firefights while keeping reloads essential! */
export function getInitialReserveAmmo(id: WeaponId): number {
  const spec = WEAPONS[id];
  if (spec.isMelee) return 0;
  if (id === 'double_shotgun') return 64;
  if (id === 'pump_shotgun' || id === 'auto_shotgun') return spec.magSize * 7;
  if (id === 'bolt_marksman' || id === 'magnum_revolver' || id === 'shock_cannon') {
    return spec.magSize * 11;
  }
  if (id === 'heavy_minigun' || id === 'heavy_support_mg' || id === 'mj3') {
    return spec.magSize * 5;
  }
  return spec.magSize * 8;
}

export type WeaponCarryZone = 'waist' | 'back' | 'sling';

/**
 * Classifies where every weapon is holstered/stowed and drawn from:
 * - `'waist'`: All pistols ("المسدسات توضع بالخصر") — including American Colt ("الكولت الأمريكي")
 * - `'back'`: All heavy weapons ("الاسلحه الثقيله بالخلف") — including Minigun ("مدفع دوار"), MJ3, PKC LMG, Shock Cannon, heavy shotguns, marksman rifles & heavy axe
 * - `'sling'`: Compact rifles, SMGs & light melee drawn cleanly across the tactical chest/side sling
 */
export function getWeaponCarryZone(id: WeaponId): WeaponCarryZone {
  const spec = WEAPONS[id];
  if (spec.category === 'pistol') {
    return 'waist';
  }
  if (
    id === 'heavy_minigun' ||
    id === 'mj3' ||
    id === 'heavy_support_mg' ||
    id === 'shock_cannon' ||
    id === 'battle_rifle' ||
    id === 'bolt_marksman' ||
    id === 'semi_marksman' ||
    id === 'auto_shotgun' ||
    id === 'pump_shotgun' ||
    id === 'double_shotgun' ||
    id === 'heavy_axe'
  ) {
    return 'back';
  }
  return 'sling';
}

/** Weight-grounded duration (seconds) for one phase (holster OR draw) of a weapon transition. */
export function getWeaponSwapPhaseDuration(id: WeaponId): number {
  const zone = getWeaponCarryZone(id);
  const w = WEAPONS[id].weight;
  if (zone === 'waist') {
    return Math.min(0.26, Math.max(0.18, 0.14 + w * 0.08));
  }
  if (zone === 'back') {
    return Math.min(0.46, Math.max(0.3, 0.2 + w * 0.11));
  }
  return Math.min(0.33, Math.max(0.23, 0.16 + w * 0.095));
}

/** Maps each firearm to its realistic ballistic gunshot caliber profile. */
export function getWeaponCaliber(
  id: WeaponId,
): 'pistol' | 'smg' | 'rifle' | 'shotgun' | 'sniper' | 'minigun' {
  switch (id) {
    case 'pump_shotgun':
    case 'double_shotgun':
    case 'auto_shotgun':
      return 'shotgun';
    case 'bolt_marksman':
    case 'semi_marksman':
    case 'magnum_revolver':
      return 'sniper';
    case 'groza':
    case 'galil':
    case 'm416':
    case 'akm':
    case 'battle_rifle':
      return 'rifle';
    case 'thompson':
    case 'mp5':
    case 'uzi':
    case 'asm':
      return 'smg';
    case 'heavy_minigun':
    case 'heavy_support_mg':
    case 'mj3':
      return 'minigun';
    default:
      return 'pistol';
  }
}

/** Human-readable ammo caliber label displayed next to the ammo counter. */
export function getWeaponAmmoTypeLabel(id: WeaponId): string {
  switch (id) {
    case 'baseball_bat':
    case 'heavy_axe':
      return 'يدوي';
    case 'dual_pistols':
      return '9mm×2 💎';
    case 'groza':
      return '9×39 💀';
    case 'mj3':
      return '7.62×54 💎';
    case 'american_colt':
      return '.45 COLT ★';
    case 'm1911':
    case 'thompson':
      return '.45 ACP';
    case 'tactical_9mm':
    case 'polymer_compact':
    case 'mp5':
    case 'uzi':
      return '9mm';
    case 'magnum_revolver':
      return '.44 MAG';
    case 'galil':
      return '5.56 Galil';
    case 'asm':
      return '5.45 ASM ⚡';
    case 'm416':
      return '5.56mm';
    case 'akm':
      return '7.62×39';
    case 'battle_rifle':
    case 'semi_marksman':
    case 'heavy_support_mg':
    case 'heavy_minigun':
      return '7.62 NATO';
    case 'auto_shotgun':
      return '12G AUTO';
    case 'pump_shotgun':
    case 'double_shotgun':
      return '12G';
    case 'bolt_marksman':
      return '.308 WIN';
    case 'mark2':
      return 'طاقة';
    case 'shock_cannon':
      return 'صدمة';
    default:
      return 'ذخيرة';
  }
}

export function createDefaultLoadout(): ArmoryLoadout {
  const customizations = {} as Record<WeaponId, WeaponCustomization>;
  customizations.baseball_bat = {stock: 'standard', scope: 'hybrid_laser'};
  for (const id of WEAPON_IDS) {
    customizations[id] = {
      stock:
        id === 'm416' ||
        id === 'dual_pistols' ||
        id === 'groza' ||
        id === 'galil' ||
        id === 'auto_shotgun'
          ? 'tactical'
          : id === 'akm' ||
              id === 'battle_rifle' ||
              id === 'heavy_support_mg' ||
              id === 'mj3'
            ? 'heavy'
            : id === 'polymer_compact' || id === 'uzi' || id === 'asm'
              ? 'lightweight'
              : 'standard',
      scope:
        id === 'bolt_marksman'
          ? 'sniper_8x'
          : id === 'semi_marksman' ||
              id === 'heavy_support_mg' ||
              id === 'mj3' ||
              id === 'shock_cannon'
            ? 'thermal'
            : id === 'battle_rifle' || id === 'akm'
              ? 'night_vision'
              : id === 'thompson' ||
                  id === 'double_shotgun' ||
                  id === 'm1911' ||
                  id === 'american_colt'
                ? 'ww2_vintage'
                : 'hybrid_laser',
      ...(isConcreteUpgradeableWeapon(id)
        ? {concreteLevel: 0 as ConcreteTier}
        : {}),
    };
  }
  return {customizations};
}

/**
 * EXPANDED 2-FLOOR FACILITY COORDINATES:
 * Outer Footprint: X [-20, 26] (46m wide!), Z [-22, 22] (44m deep!)
 * - Room 1 (غرفة التحكم): X [-20, -4] (16m), Z [6, 22] (16m)
 * - Room 2 (المختبر الطبي): X [-4, 12] (16m), Z [6, 22] (16m)
 * - Room 3 (غرفة المولدات): X [12, 26] (14m), Z [6, 22] (16m)
 * - Main Warehouse (المستودع الرئيسي): X [-20, 26] (46m), Z [-22, 6] (28m)
 * - Second Floor Mezzanine (Y=4.0): X [-20, 26], Z [-22, -10]
 */
export interface DoorSpec {
  id: DoorId;
  position: [number, number, number];
  rotationY: number;
  width: number;
  labelAr: string;
  requiresPower?: boolean;
  costKey:
    | 'door1Cost'
    | 'door2Cost'
    | 'door3Cost'
    | 'door4Cost'
    | 'door5Cost'
    | 'door6Cost'
    | 'door7Cost'
    | 'door8Cost';
}

export const DOORS: DoorSpec[] = [
  {
    id: 'door1',
    position: [-4, 0, 14],
    rotationY: Math.PI / 2,
    width: 4.2,
    labelAr: 'باب المختبر',
    costKey: 'door1Cost',
  },
  {
    id: 'door2',
    position: [4, 0, 6],
    rotationY: 0,
    width: 4.6,
    labelAr: 'بوابة المستودع',
    costKey: 'door2Cost',
  },
  {
    id: 'door3',
    position: [12, 0, 14],
    rotationY: Math.PI / 2,
    width: 4.2,
    labelAr: 'باب المولدات',
    costKey: 'door3Cost',
  },
  {
    id: 'door4',
    position: [23.0, 0, 2.5],
    rotationY: 0,
    width: 4.2,
    labelAr: 'درج الطابق ٢',
    costKey: 'door4Cost',
  },
  {
    id: 'door5',
    position: [12, 4.0, -16.0],
    rotationY: Math.PI / 2,
    width: 4.2,
    labelAr: 'شرفة الطابق ٢',
    costKey: 'door5Cost',
  },
  {
    id: 'door6',
    position: [-5, 4.0, -16.0],
    rotationY: Math.PI / 2,
    width: 4.2,
    labelAr: 'خزنة الطابق ٢',
    costKey: 'door6Cost',
  },
  {
    id: 'door7',
    position: [-20, 0, -2.0],
    rotationY: Math.PI / 2,
    width: 4.4,
    labelAr: 'محطة الطاقة (غرفة ٥)',
    costKey: 'door7Cost',
  },
  {
    id: 'door8',
    position: [2.0, 0, -22.0],
    rotationY: 0,
    width: 4.6,
    labelAr: 'الغرفة السادسة المحصّنة',
    requiresPower: true,
    costKey: 'door8Cost',
  },
];

/** 6 Dynamic Mystery Box Locations across all 6 Interconnected Rooms (ONLY 1 active at any time!). */
export const MYSTERY_BOX_SPOTS: MysteryBoxSpotSpec[] = [
  {
    id: 'box_room1',
    roomNameAr: 'غرفة التحكم (غرفة ١)',
    position: [-17.4, 0, 19.2],
    rotationY: Math.PI / 4,
  },
  {
    id: 'box_room2',
    roomNameAr: 'المختبر الطبي (غرفة ٢)',
    position: [4.0, 0, 18.0],
    rotationY: Math.PI,
  },
  {
    id: 'box_room3',
    roomNameAr: 'غرفة المولدات (غرفة ٣)',
    position: [22.2, 0, 9.6],
    rotationY: -Math.PI / 2,
  },
  {
    id: 'box_warehouse',
    roomNameAr: 'المستودع الرئيسي (غرفة ٤)',
    position: [-15.0, 0, -17.5],
    rotationY: Math.PI / 6,
  },
  {
    id: 'box_room5',
    roomNameAr: 'محطة الطاقة (غرفة ٥)',
    position: [-30.6, 0, 0.8],
    rotationY: Math.PI / 2,
  },
  {
    id: 'box_room6',
    roomNameAr: 'الغرفة السادسة المحصّنة',
    position: [6.8, 0, -33.0],
    rotationY: -Math.PI / 4,
  },
];

export const MAP_LOCATIONS = {
  playerSpawn: [-12, 0, 14] as [number, number, number],
  powerSwitch: [-33.35, 0, -14.2] as [number, number, number],
  magicAltar1: [2.0, 0, -13.0] as [number, number, number],
  magicAltar2: [-2.8, 0, -32.8] as [number, number, number],
  /** Weapon Upgrade Machine inside Secured Room 6 (الغرفة السادسة المحصّنة)! */
  upgradeMachine: [8.3, 0, -30.0] as [number, number, number],
  stairBottom: [23.0, 0, 3.2] as [number, number, number],
  stairTop: [23.0, 4.0, -11.0] as [number, number, number],
};

/**
 * Open 3D Breach Windows across all 6 Rooms + 2nd Floor!
 */
export const ZOMBIE_WINDOWS: WindowBreachSpec[] = [
  // Zone 0: Room 1 (Control Room — 2 open windows)
  {
    id: 'win_r1_west1',
    zone: 0,
    floor: 1,
    wallPos: [-20.0, 0, 11.0],
    rotationY: -Math.PI / 2,
    yardPos: [-28.5, 0.05, 11.0],
    outerPos: [-21.1, 0.05, 11.0],
    innerPos: [-18.2, 0.05, 11.0],
  },
  {
    id: 'win_r1_south',
    zone: 0,
    floor: 1,
    wallPos: [-11.5, 0, 22.0],
    rotationY: 0,
    yardPos: [-11.5, 0.05, 30.5],
    outerPos: [-11.5, 0.05, 23.1],
    innerPos: [-11.5, 0.05, 20.2],
  },

  // Zone 1: Room 3 (Generator Room — 1 open window)
  {
    id: 'win_r3_east1',
    zone: 1,
    floor: 1,
    wallPos: [26.0, 0, 13.5],
    rotationY: Math.PI / 2,
    yardPos: [34.5, 0.05, 13.5],
    outerPos: [27.1, 0.05, 13.5],
    innerPos: [24.2, 0.05, 13.5],
  },

  // Zone 2: Main Warehouse (2 open north windows cleanly flanking Room 6!)
  {
    id: 'win_wh_north1',
    zone: 2,
    floor: 1,
    wallPos: [-13.0, 0, -22.0],
    rotationY: Math.PI,
    yardPos: [-13.0, 0.05, -30.5],
    outerPos: [-13.0, 0.05, -23.1],
    innerPos: [-13.0, 0.05, -20.2],
  },
  {
    id: 'win_wh_north2',
    zone: 2,
    floor: 1,
    wallPos: [18.0, 0, -22.0],
    rotationY: Math.PI,
    yardPos: [18.0, 0.05, -30.5],
    outerPos: [18.0, 0.05, -23.1],
    innerPos: [18.0, 0.05, -20.2],
  },

  // Zone 5: NEW Room 5 (Power Station & Workshop — West outer wall X = -34)
  {
    id: 'win_r5_west',
    zone: 5,
    floor: 1,
    wallPos: [-34.0, 0, -7.0],
    rotationY: -Math.PI / 2,
    yardPos: [-42.0, 0.05, -7.0],
    outerPos: [-35.1, 0.05, -7.0],
    innerPos: [-32.2, 0.05, -7.0],
  },

  // Zone 6: NEW Room 6 (Secured Vault Room 6 — North outer wall Z = -36)
  {
    id: 'win_r6_north',
    zone: 6,
    floor: 1,
    wallPos: [2.0, 0, -36.0],
    rotationY: Math.PI,
    yardPos: [2.0, 0.05, -43.5],
    outerPos: [2.0, 0.05, -37.1],
    innerPos: [2.0, 0.05, -34.2],
  },

  // Zone 3: 2nd Floor East Wing
  {
    id: 'win_f2_east',
    zone: 3,
    floor: 2,
    wallPos: [26.0, 4.0, -16.0],
    rotationY: Math.PI / 2,
    yardPos: [31.5, 4.05, -16.0],
    outerPos: [27.1, 4.05, -16.0],
    innerPos: [24.2, 4.05, -16.0],
  },

  // Zone 4: 2nd Floor West Vault
  {
    id: 'win_f2_west',
    zone: 4,
    floor: 2,
    wallPos: [-20.0, 4.0, -16.0],
    rotationY: -Math.PI / 2,
    yardPos: [-25.5, 4.05, -16.0],
    outerPos: [-21.1, 4.05, -16.0],
    innerPos: [-18.2, 4.05, -16.0],
  },
];

export const INITIAL_PHYSICS_PROPS: PhysicsPropSpec[] = [
  // Room 1
  {id: 'p_r1_c1', kind: 'crate', position: [-15.5, 0.55, 10.2], zone: 0},
  {id: 'p_r1_c2', kind: 'crate', position: [-14.4, 0.55, 10.0], zone: 0},
  {id: 'p_r1_c3', kind: 'crate', position: [-15.0, 1.55, 10.1], zone: 0},
  {id: 'p_r1_b1', kind: 'barrel', position: [-6.5, 0.65, 9.5], zone: 0},
  {id: 'p_r1_e1', kind: 'explosive', position: [-8.5, 0.65, 18.2], zone: 0},

  // Room 2
  {id: 'p_r2_c1', kind: 'crate', position: [0.5, 0.55, 18.5], zone: 1},
  {id: 'p_r2_c2', kind: 'crate', position: [8.5, 0.55, 18.2], zone: 1},
  {id: 'p_r2_b1', kind: 'barrel', position: [0.2, 0.65, 9.8], zone: 1},
  {id: 'p_r2_e1', kind: 'explosive', position: [7.5, 0.65, 13.5], zone: 1},

  // Room 3
  {id: 'p_r3_c1', kind: 'crate', position: [16.5, 0.55, 18.0], zone: 1},
  {id: 'p_r3_b1', kind: 'barrel', position: [21.5, 0.65, 13.8], zone: 1},
  {id: 'p_r3_e1', kind: 'explosive', position: [18.5, 0.65, 9.5], zone: 1},

  // Main Warehouse
  {id: 'p_wh_c1', kind: 'crate', position: [-6.5, 0.55, -2.0], zone: 2},
  {id: 'p_wh_c2', kind: 'crate', position: [-5.4, 0.55, -2.0], zone: 2},
  {id: 'p_wh_c3', kind: 'crate', position: [-5.95, 1.55, -2.0], zone: 2},
  {id: 'p_wh_c4', kind: 'crate', position: [12.5, 0.55, -4.5], zone: 2},
  {id: 'p_wh_c5', kind: 'crate', position: [13.6, 0.55, -4.5], zone: 2},
  {id: 'p_wh_b1', kind: 'barrel', position: [3.0, 0.65, -8.5], zone: 2},
  {id: 'p_wh_b2', kind: 'barrel', position: [-11.5, 0.65, -9.0], zone: 2},
  {id: 'p_wh_e1', kind: 'explosive', position: [5.5, 0.65, -5.2], zone: 2},
  {id: 'p_wh_e2', kind: 'explosive', position: [-7.5, 0.65, -14.5], zone: 2},
  {id: 'p_wh_e3', kind: 'explosive', position: [15.5, 0.65, -14.5], zone: 2},

  // NEW Room 5 (Power Station & Workshop)
  {id: 'p_r5_c1', kind: 'crate', position: [-25.0, 0.55, -13.0], zone: 5},
  {id: 'p_r5_c2', kind: 'crate', position: [-23.9, 0.55, -13.0], zone: 5},
  {id: 'p_r5_b1', kind: 'barrel', position: [-27.5, 0.65, -4.5], zone: 5},
  {id: 'p_r5_e1', kind: 'explosive', position: [-24.5, 0.65, -7.5], zone: 5},

  // NEW Room 6 (Secured Vault Room 6)
  {id: 'p_r6_c1', kind: 'crate', position: [-3.2, 0.55, -26.5], zone: 6},
  {id: 'p_r6_c2', kind: 'crate', position: [6.8, 0.55, -27.0], zone: 6},
  {id: 'p_r6_b1', kind: 'barrel', position: [1.5, 0.65, -29.0], zone: 6},
  {id: 'p_r6_e1', kind: 'explosive', position: [5.0, 0.65, -29.5], zone: 6},

  // Second Floor Props
  {id: 'p_f2_c1', kind: 'crate', position: [16.5, 4.55, -18.5], zone: 3},
  {id: 'p_f2_e1', kind: 'explosive', position: [4.5, 4.65, -15.5], zone: 3},
  {id: 'p_f2_b1', kind: 'barrel', position: [-10.5, 4.65, -11.5], zone: 3},
];

// =========================================================================
// MAP 2: 3-STORY FOREST BUILDING (Ground, 2nd & 3rd Floors + Surrounding Woods)
// Footprint: X [-14, 14] (28m), Z [-12, 12] (24m), 3 Floors (Y = 0, 4.0, 8.0)
// =========================================================================
export const FOREST_DOORS: DoorSpec[] = [
  {
    id: 'door1',
    position: [0, 0, 0],
    rotationY: 0,
    width: 4.6,
    labelAr: 'باب القاعة الشمالية',
    costKey: 'door1Cost',
  },
  {
    id: 'door4',
    position: [11.75, 0, 2.8],
    rotationY: 0,
    width: 4.0,
    labelAr: 'درج الطابق ٢',
    costKey: 'door3Cost',
  },
  {
    id: 'door5',
    position: [2.0, 4.0, 0],
    rotationY: Math.PI / 2,
    width: 4.4,
    labelAr: 'جناح الطابق ٢ الغربي',
    costKey: 'door5Cost',
  },
  {
    id: 'door6',
    position: [-11.75, 4.0, -7.8],
    rotationY: 0,
    width: 4.0,
    labelAr: 'درج الطابق ٣',
    costKey: 'door6Cost',
  },
  {
    id: 'door8',
    position: [2.0, 8.0, 0],
    rotationY: Math.PI / 2,
    width: 4.4,
    labelAr: 'خزنة الطابق ٣ المحصّنة',
    requiresPower: true,
    costKey: 'door8Cost',
  },
];

/** All 6 wooden "??" Mystery Box relocation pads in the 3-story forest building — strictly away from Floor 1 South Lobby spawn! */
export const FOREST_MYSTERY_BOX_SPOTS: MysteryBoxSpotSpec[] = [
  {
    id: 'f_box_f1_ne',
    roomNameAr: 'القاعة الشمالية الشرقية (الطابق ١)',
    position: [6.8, 0, -9.8],
    rotationY: 0,
  },
  {
    id: 'f_box_f1_nw',
    roomNameAr: 'القاعة الشمالية الغربية (الطابق ١)',
    position: [-9.2, 0, -9.5],
    rotationY: Math.PI / 4,
  },
  {
    id: 'f_box_f2_east',
    roomNameAr: 'الرواق الشرقي (الطابق ٢)',
    position: [6.2, 4.0, 9.4],
    rotationY: Math.PI,
  },
  {
    id: 'f_box_f2_west',
    roomNameAr: 'المكتب الغربي (الطابق ٢)',
    position: [-5.4, 4.0, -9.8],
    rotationY: 0,
  },
  {
    id: 'f_box_f3_west',
    roomNameAr: 'المرصد الغربي (الطابق ٣)',
    position: [-4.2, 8.0, 9.4],
    rotationY: Math.PI,
  },
  {
    id: 'f_box_f3_east',
    roomNameAr: 'خزنة الطابق ٣ المحصّنة',
    position: [10.4, 8.0, -8.8],
    rotationY: -Math.PI / 4,
  },
];

export const FOREST_MAP_LOCATIONS = {
  playerSpawn: [0, 0, 6.8] as Position3D,
  powerSwitch: [-9.25, 4.0, -2.0] as Position3D,
  magicAltar1: [5.5, 4.0, -8.5] as Position3D,
  magicAltar2: [9.5, 8.0, 0.0] as Position3D,
};

export const FOREST_ZOMBIE_WINDOWS: WindowBreachSpec[] = [
  // Zone 0: Floor 1 South Lobby (2 windows looking out to the forest path & pine trees)
  {
    id: 'f_win_1_sw',
    zone: 0,
    floor: 1,
    wallPos: [-6.5, 0, 12.0],
    rotationY: 0,
    yardPos: [-6.5, 0.05, 22.0],
    outerPos: [-6.5, 0.05, 13.1],
    innerPos: [-6.5, 0.05, 10.2],
  },
  {
    id: 'f_win_1_w',
    zone: 0,
    floor: 1,
    wallPos: [-14.0, 0, 6.0],
    rotationY: -Math.PI / 2,
    yardPos: [-24.0, 0.05, 6.0],
    outerPos: [-15.1, 0.05, 6.0],
    innerPos: [-12.2, 0.05, 6.0],
  },
  {
    id: 'f_win_1_se',
    zone: 0,
    floor: 1,
    wallPos: [6.5, 0, 12.0],
    rotationY: 0,
    yardPos: [6.5, 0.05, 22.0],
    outerPos: [6.5, 0.05, 13.1],
    innerPos: [6.5, 0.05, 10.2],
  },
  // Zone 2: Floor 1 North Hall (unlocked via Door 1)
  {
    id: 'f_win_1_nw',
    zone: 2,
    floor: 1,
    wallPos: [-6.5, 0, -12.0],
    rotationY: Math.PI,
    yardPos: [-6.5, 0.05, -22.0],
    outerPos: [-6.5, 0.05, -13.1],
    innerPos: [-6.5, 0.05, -10.2],
  },
  {
    id: 'f_win_1_ne',
    zone: 2,
    floor: 1,
    wallPos: [4.5, 0, -12.0],
    rotationY: Math.PI,
    yardPos: [4.5, 0.05, -22.0],
    outerPos: [4.5, 0.05, -13.1],
    innerPos: [4.5, 0.05, -10.2],
  },
  {
    id: 'f_win_1_wn',
    zone: 2,
    floor: 1,
    wallPos: [-14.0, 0, -6.0],
    rotationY: -Math.PI / 2,
    yardPos: [-24.0, 0.05, -6.0],
    outerPos: [-15.1, 0.05, -6.0],
    innerPos: [-12.2, 0.05, -6.0],
  },
  // Zone 3: Floor 2 East Gallery (unlocked via Door 4)
  {
    id: 'f_win_2_n',
    zone: 3,
    floor: 2,
    wallPos: [6.5, 4.0, -12.0],
    rotationY: Math.PI,
    yardPos: [6.5, 4.05, -17.5],
    outerPos: [6.5, 4.05, -13.1],
    innerPos: [6.5, 4.05, -10.2],
  },
  // Zone 4: Floor 2 West Study (unlocked via Door 5)
  {
    id: 'f_win_2_w',
    zone: 4,
    floor: 2,
    wallPos: [-14.0, 4.0, 5.5],
    rotationY: -Math.PI / 2,
    yardPos: [-19.5, 4.05, 5.5],
    outerPos: [-15.1, 4.05, 5.5],
    innerPos: [-12.2, 4.05, 5.5],
  },
  {
    id: 'f_win_2_s',
    zone: 4,
    floor: 2,
    wallPos: [-4.5, 4.0, 12.0],
    rotationY: 0,
    yardPos: [-4.5, 4.05, 17.5],
    outerPos: [-4.5, 4.05, 13.1],
    innerPos: [-4.5, 4.05, 10.2],
  },
  // Zone 5: Floor 3 West Observatory (unlocked via Door 6)
  {
    id: 'f_win_3_nw',
    zone: 5,
    floor: 3,
    wallPos: [-4.5, 8.0, -12.0],
    rotationY: Math.PI,
    yardPos: [-4.5, 8.05, -17.5],
    outerPos: [-4.5, 8.05, -13.1],
    innerPos: [-4.5, 8.05, -10.2],
  },
  // Zone 6: Floor 3 East Secured Vault (unlocked via Door 8 + Power)
  {
    id: 'f_win_3_se',
    zone: 6,
    floor: 3,
    wallPos: [7.5, 8.0, 12.0],
    rotationY: 0,
    yardPos: [7.5, 8.05, 17.5],
    outerPos: [7.5, 8.05, 13.1],
    innerPos: [7.5, 8.05, 10.2],
  },
];

export const FOREST_PHYSICS_PROPS: PhysicsPropSpec[] = [
  // Floor 1 South Lobby
  {id: 'fp_1_c1', kind: 'crate', position: [-9.8, 0.55, 2.2], zone: 0},
  {id: 'fp_1_c2', kind: 'crate', position: [-8.7, 0.55, 2.2], zone: 0},
  {id: 'fp_1_b1', kind: 'barrel', position: [5.5, 0.65, 3.2], zone: 0},
  {id: 'fp_1_e1', kind: 'explosive', position: [-3.8, 0.65, 8.6], zone: 0},
  // Floor 1 North Hall
  {id: 'fp_2_c1', kind: 'crate', position: [-3.5, 0.55, -6.5], zone: 2},
  {id: 'fp_2_c2', kind: 'crate', position: [-2.4, 0.55, -6.5], zone: 2},
  {id: 'fp_2_b1', kind: 'barrel', position: [4.2, 0.65, -4.5], zone: 2},
  {id: 'fp_2_e1', kind: 'explosive', position: [-8.2, 0.65, -4.2], zone: 2},
  // Floor 2
  {id: 'fp_3_c1', kind: 'crate', position: [6.2, 4.55, -2.5], zone: 3},
  {id: 'fp_3_b1', kind: 'barrel', position: [-4.5, 4.65, -4.0], zone: 3},
  {id: 'fp_3_e1', kind: 'explosive', position: [-6.5, 4.65, 4.2], zone: 3},
  // Floor 3
  {id: 'fp_4_c1', kind: 'crate', position: [-3.5, 8.55, 1.5], zone: 5},
  {id: 'fp_4_b1', kind: 'barrel', position: [6.5, 8.65, -4.5], zone: 6},
  {id: 'fp_4_e1', kind: 'explosive', position: [6.5, 8.65, 5.2], zone: 6},
];

// =========================================================================
// WALL-MOUNTED WEAPONS (Scaling from Light Early Pistol -> High-Power AKM near Final Door!)
// =========================================================================
export const WAREHOUSE_WALL_WEAPONS: WallWeaponSpec[] = [
  // Room 1 (Starter Room): Light low-damage polymer compact pistol
  {
    id: 'wh_wall_pistol',
    weaponId: 'polymer_compact',
    position: [-10.0, 1.55, 6.34],
    rotationY: 0,
    cost: 350,
    ammoCost: 175,
    tier: 'light',
  },
  // Room 2 (Medical Lab): Light fast UZI SMG
  {
    id: 'wh_wall_uzi',
    weaponId: 'uzi',
    position: [-3.66, 1.55, 9.2],
    rotationY: Math.PI / 2,
    cost: 650,
    ammoCost: 325,
    tier: 'light',
  },
  // Room 3 (Generator Room): Balanced Tactical MP5 SMG
  {
    id: 'wh_wall_mp5',
    weaponId: 'mp5',
    position: [18.5, 1.55, 6.34],
    rotationY: 0,
    cost: 950,
    ammoCost: 475,
    tier: 'mid',
  },
  // Room 4 (Main Warehouse): Heavy Pump-Action Shotgun
  {
    id: 'wh_wall_shotgun',
    weaponId: 'pump_shotgun',
    position: [-9.5, 1.55, 5.66],
    rotationY: Math.PI,
    cost: 1250,
    ammoCost: 600,
    tier: 'heavy',
  },
  // Room 5 (Power Station): Modular M416 Carbine
  {
    id: 'wh_wall_m416',
    weaponId: 'm416',
    position: [-27.0, 1.55, 3.66],
    rotationY: Math.PI,
    cost: 1550,
    ammoCost: 750,
    tier: 'heavy',
  },
  // Right beside Final Locked Door 8 (Secured Room 6): High-Power AKM!
  {
    id: 'wh_wall_akm',
    weaponId: 'akm',
    position: [6.8, 1.55, -21.66],
    rotationY: 0,
    cost: 1850,
    ammoCost: 900,
    tier: 'elite',
  },
];

// =========================================================================
// CAMPAIGN MODE ("الحملة"): GRAND THEATER + 4 HOTEL ROOMS (2F) + ROSE GARDEN
// Building Interior: X [-22, 22] (44m wide), Z [-18, 20] (38m deep)
//  - 2nd Floor Hotel Wing (Y=4.0): Z [6, 20], 4 Hotel Rooms at Z [12.5, 20]
//    Room 1 [-22,-11], Room 2 [-11,0], Room 3 [0,11], Room 4 [11,22] (START!)
//  - Massive Main Theater Auditorium (Y=0.0): X [-22, 22], Z [-18, 6]
//  - Outdoor Rose Garden (Y=0.0): X [-24, 24], Z [-46, -18] (FINAL STAGE!)
// =========================================================================
export interface CampaignStageSpec {
  stage: 1 | 2 | 3;
  nameAr: string;
  difficultyAr: string;
  objectiveAr: string;
  transitionObjectiveAr: string;
  totalZombies: number;
  maxConcurrent: number;
  spawnIntervalSec: number;
  hpMult: number;
  speedMult: number;
  damageMult: number;
  runnerChance: number;
  bruteChance: number;
  bloaterChance: number;
  spawnZones: Array<0 | 1 | 2 | 3 | 4 | 5 | 6>;
}

export interface CampaignCutsceneBeat {
  startSec: number;
  endSec: number;
  speakerId: 'caesar' | 'shalban' | 'sisi' | 'security';
  speakerAr: string;
  textAr: string;
  textEn: string;
}

export const CAMPAIGN_STAGE2_INTRO_DURATION_SEC = 17.4;

export const CAMPAIGN_STAGE2_INTRO_BEATS: readonly CampaignCutsceneBeat[] = [
  {
    startSec: 0.0,
    endSec: 4.5,
    speakerId: 'caesar',
    speakerAr: 'سيزار • Sezar',
    textAr:
      'طمنيني عنك يا سيسي... كيفك هلق؟ صارلك شي وأنتِ لحالك هناك؟ ولا بدك شي؟',
    textEn:
      "Tell me how you're doing, Sisi... did anything happen to you out there, or do you need anything?",
  },
  {
    startSec: 4.5,
    endSec: 8.4,
    speakerId: 'sisi',
    speakerAr: 'سيسي • Sisi',
    textAr:
      'الحمد لله أنا منيحة يا سيزار، بس كنت خايفة عليك كثير... أنت طمني، كيفك وما صرلك شي؟',
    textEn:
      "I'm okay, Sezar, I was just so worried about you... what about you, are you alright?",
  },
  {
    startSec: 8.4,
    endSec: 11.2,
    speakerId: 'caesar',
    speakerAr: 'سيزار • Sezar',
    textAr:
      'أنا بخير ما تخافي، المهم صرنا سوا... لحظة! شو هالسيارات وصفارات الأمن اللي جايين علينا؟!',
    textEn:
      "I'm fine, don't worry—what matters is we're together... wait! What are those security vehicles and sirens coming right at us?!",
  },
  {
    startSec: 11.2,
    endSec: 14.8,
    speakerId: 'security',
    speakerAr: 'الأمن • Security',
    textAr:
      'وقفو عندكن!! لا تتحركو! انتو مصابين ولا تتعالجو — لازم تتحولو للحجر الصحي فوراً!',
    textEn:
      "Freeze right there!! Don't move! You're infected and untreated—surrender for quarantine immediately!",
  },
  {
    startSec: 14.8,
    endSec: 17.4,
    speakerId: 'caesar',
    speakerAr: 'سيزار • Sezar',
    textAr: 'مفكرينا مصابين!! سيسي... طلعي عالمتور بسرعة!!',
    textEn: "They think we're infected!! Sisi... get on the motorcycle, NOW!!",
  },
];

export const CAMPAIGN_ENDING_DURATION_SEC = 15.8;

export const CAMPAIGN_ENDING_BEATS: readonly CampaignCutsceneBeat[] = [
  {
    startSec: 0.0,
    endSec: 3.4,
    speakerId: 'sisi',
    speakerAr: 'سيسي • Sisi',
    textAr: 'تأخرت شوي يا سيزار... بس وصلت بالوقت المناسب.',
    textEn: "You're a little late, Sezar... but you made it right on time.",
  },
  {
    startSec: 3.4,
    endSec: 7.4,
    speakerId: 'caesar',
    speakerAr: 'سيزار • Sezar',
    textAr: 'الحمدلله عسلامتك يا سيسي! والله خفت عليكِ... المهم إنك بخير.',
    textEn: "Thank goodness you're safe, Sisi! I was so worried... I'm glad you're okay.",
  },
  {
    startSec: 7.4,
    endSec: 11.4,
    speakerId: 'caesar',
    speakerAr: 'سيزار • Sezar',
    textAr: 'خدي هالمسدس معكِ... الطريق لسا طويل واللي جاي أصعب.',
    textEn: 'Take this pistol with you... the road ahead is still long and tougher.',
  },
  {
    startSec: 11.4,
    endSec: 15.8,
    speakerId: 'sisi',
    speakerAr: 'سيسي • Sisi',
    textAr: 'جاهزة... يلا نكمل، القصة لسا ما خلصت.',
    textEn: "I'm ready... let's keep going, this story isn't over yet.",
  },
];

export const CAMPAIGN_INTRO_DURATION_SEC = 15.6;

export const CAMPAIGN_INTRO_BEATS: readonly CampaignCutsceneBeat[] = [
  {
    startSec: 0.0,
    endSec: 4.6,
    speakerId: 'caesar',
    speakerAr: 'سيزار • Sezar',
    textAr:
      'نحنا جينا لهون بس عشان ننبسط ونغيّر جو... كيف فجأة انقلبت الدنيا وصار الكل ياكل بعضو؟!',
    textEn:
      'We only came here to have a good time... how did everything suddenly turn upside down and everyone started eating each other?!',
  },
  {
    startSec: 4.6,
    endSec: 8.2,
    speakerId: 'shalban',
    speakerAr: 'شلبان • Shalban',
    textAr: 'سيزار!! أنا هون وراك يا كفو... الحمد لله لقيتك، ما تركتك لحالك!',
    textEn:
      "Sezar!! I'm right behind you buddy... thank goodness I found you, I didn't leave you alone!",
  },
  {
    startSec: 8.2,
    endSec: 11.8,
    speakerId: 'caesar',
    speakerAr: 'سيزار • Sezar',
    textAr: 'شلبان! يا صاحبي والله فرحت بس شفتك بخير... تعال لهون!',
    textEn:
      "Shalban! My friend, I'm so happy to see you safe... come here!",
  },
  {
    startSec: 11.8,
    endSec: 15.6,
    speakerId: 'caesar',
    speakerAr: 'سيزار • Sezar',
    textAr:
      'يلا نتحرك سوا ونشوف كيف بدنا نلاقي سيسي... إشارتها جاية من حديقة الورود!',
    textEn:
      "Let's go see how we're going to find Sisi... her signal is coming from the Rose Garden!",
  },
];

/** Connected 2nd-floor Upper Lounge wave right after unlocking the Solar Mechanism Door! */
export const CAMPAIGN_LOUNGE_WAVE: CampaignStageSpec = {
  stage: 1,
  nameAr: 'المرحلة ١ب: صالة المسرح العلوية (ط٢) • Upper 2F Lounge',
  difficultyAr: 'متوازنة (نص نص عالخفيف) • Light-Moderate',
  objectiveAr:
    'طهّر صالة الطابق ٢ المتصلة لفتح درج المسرح الكبير نحو سيسي • Clear 2F Lounge toward Theater',
  transitionObjectiveAr:
    'انزل الدرج الكبير إلى قاعة المسرح في الطريق إلى سيسي • Descend Grand Stairs to Theater',
  totalZombies: 14,
  maxConcurrent: 5,
  spawnIntervalSec: 2.05,
  hpMult: 0.86,
  speedMult: 0.9,
  damageMult: 0.84,
  runnerChance: 0.2,
  bruteChance: 0.0,
  bloaterChance: 0.0,
  spawnZones: [1],
};

export const CAMPAIGN_STAGES: Record<1 | 2 | 3, CampaignStageSpec> = {
  1: {
    stage: 1,
    nameAr: 'المرحلة ١/٣: الممر الطويل والغرف (40 زومبي) • 2F Corridor',
    difficultyAr: 'متوازنة (نص نص عالخفيف) • Light-Moderate',
    objectiveAr:
      'طهّر 40 زومبي في الممر الطويل واحصل على قطعة الطاقة الشمسية (غرفة ٣) • Clear 40 Zombies & Grab Solar Piece',
    transitionObjectiveAr:
      'ضع قطعة الطاقة الشمسية في آلية الباب لفتح صالة الطابق ٢! • Place Solar Piece in Door Mechanism!',
    totalZombies: 40,
    maxConcurrent: 6,
    spawnIntervalSec: 1.65,
    hpMult: 0.78,
    speedMult: 0.88,
    damageMult: 0.78,
    runnerChance: 0.16,
    bruteChance: 0.0,
    bloaterChance: 0.0,
    spawnZones: [0],
  },
  2: {
    stage: 2,
    nameAr: 'المرحلة ٢/٣: قاعة المسرح الكبير • Massive Theater',
    difficultyAr: 'متوسطة • Medium',
    objectiveAr:
      'في الطريق إلى سيسي — طهّر قاعة المسرح الكبير • Clear Massive Theater toward Sisi',
    transitionObjectiveAr:
      'اخرج عبر بوابة المسرح إلى حديقة الورود لإنقاذ سيسي (المرحلة الأخيرة!) • Enter Rose Garden!',
    totalZombies: 26,
    maxConcurrent: 7,
    spawnIntervalSec: 1.9,
    hpMult: 1.0,
    speedMult: 0.96,
    damageMult: 0.95,
    runnerChance: 0.26,
    bruteChance: 0.14,
    bloaterChance: 0.1,
    spawnZones: [2],
  },
  3: {
    stage: 3,
    nameAr: 'المرحلة ٣/٣ (الأخيرة): حديقة الورود • Rose Garden',
    difficultyAr: 'صعبة (الأخيرة) • Hard — Final Stage',
    objectiveAr:
      'أنقذ سيسي وطهّر حديقة الورود بالكامل! • Rescue Sisi & Clear the Rose Garden!',
    transitionObjectiveAr: 'تم إنقاذ سيسي وانتصار الحملة! • Sisi Found — Campaign Complete!',
    totalZombies: 36,
    maxConcurrent: 10,
    spawnIntervalSec: 1.25,
    hpMult: 1.28,
    speedMult: 1.06,
    damageMult: 1.15,
    runnerChance: 0.36,
    bruteChance: 0.24,
    bloaterChance: 0.18,
    spawnZones: [5],
  },
};

export const CAMPAIGN_DOORS: DoorSpec[] = [
  {
    id: 'door3',
    position: [-11.0, 4.0, 9.25],
    rotationY: Math.PI / 2,
    width: 4.6,
    labelAr: 'بوابة الطاقة الشمسية (صالة الطابق ٢) • Solar Door',
    costKey: 'door3Cost',
  },
  {
    id: 'door1',
    position: [-17.5, 4.0, 6.2],
    rotationY: 0,
    width: 5.2,
    labelAr: 'بوابة درج المسرح الكبير • Theater Stairs',
    costKey: 'door1Cost',
  },
  {
    id: 'door2',
    position: [0.0, 0.0, -18.0],
    rotationY: 0,
    width: 5.6,
    labelAr: 'بوابة حديقة الورود الخارجية • Rose Garden Gate',
    costKey: 'door2Cost',
  },
];

export const CAMPAIGN_MYSTERY_BOX_SPOTS: MysteryBoxSpotSpec[] = [
  {
    id: 'c_box_corridor',
    roomNameAr: 'ممر الغرف الفندقية (ط٢)',
    position: [-5.5, 4.0, 9.6],
    rotationY: 0,
  },
  {
    id: 'c_box_theater_west',
    roomNameAr: 'قاعة المسرح — الجناح الغربي',
    position: [-18.5, 0.0, -11.5],
    rotationY: Math.PI / 2,
  },
  {
    id: 'c_box_theater_east',
    roomNameAr: 'قاعة المسرح — الجناح الشرقي',
    position: [18.5, 0.0, -4.0],
    rotationY: -Math.PI / 2,
  },
  {
    id: 'c_box_stage',
    roomNameAr: 'خشبة المسرح الكبير',
    position: [10.5, 0.0, -15.5],
    rotationY: 0,
  },
  {
    id: 'c_box_garden_west',
    roomNameAr: 'حديقة الورود — الممشى الغربي',
    position: [-15.5, 0.0, -28.0],
    rotationY: Math.PI / 2,
  },
  {
    id: 'c_box_garden_east',
    roomNameAr: 'حديقة الورود — الممشى الشرقي',
    position: [15.5, 0.0, -36.0],
    rotationY: -Math.PI / 2,
  },
];

export const CAMPAIGN_MAP_LOCATIONS = {
  /** Sezar starts inside Hotel Room 4 on the 2nd Floor! */
  playerSpawn: [16.5, 4.0, 16.2] as Position3D,
  /** Solar Power Piece pickup inside Hotel Room 3 (2F)! */
  solarPiecePos: [5.5, 4.0, 16.2] as Position3D,
  /** Solar Door Mechanism beside Solar Security Door (door3) at West end of Long Corridor! */
  solarMechanismPos: [-10.45, 4.0, 6.75] as Position3D,
  /** Sisi perched sitting on the edge of the high North stone wall of the Rose Garden! */
  sisiLocation: [0.0, 4.4, -45.55] as Position3D,
  powerSwitch: [21.35, 0.0, -9.5] as Position3D,
  magicAltar1: [16.5, 0.0, 2.2] as Position3D,
  magicAltar2: [-15.5, 0.0, -39.5] as Position3D,
};

export const CAMPAIGN_ZOMBIE_WINDOWS: WindowBreachSpec[] = [
  // Zone 0: 2nd Floor Long Corridor & Hotel Rooms 2, 3 (40-Zombie Corridor Fight — Light-Moderate)
  {
    id: 'c_win_r2_south',
    zone: 0,
    floor: 2,
    wallPos: [-5.5, 4.0, 20.0],
    rotationY: 0,
    yardPos: [-5.5, 4.05, 25.5],
    outerPos: [-5.5, 4.05, 21.1],
    innerPos: [-5.5, 4.05, 18.2],
  },
  {
    id: 'c_win_r3_south',
    zone: 0,
    floor: 2,
    wallPos: [5.5, 4.0, 20.0],
    rotationY: 0,
    yardPos: [5.5, 4.05, 25.5],
    outerPos: [5.5, 4.05, 21.1],
    innerPos: [5.5, 4.05, 18.2],
  },
  {
    id: 'c_win_corridor_east',
    zone: 0,
    floor: 2,
    wallPos: [22.0, 4.0, 9.2],
    rotationY: Math.PI / 2,
    yardPos: [27.5, 4.05, 9.2],
    outerPos: [23.1, 4.05, 9.2],
    innerPos: [20.2, 4.05, 9.2],
  },

  // Zone 1: Connected 2nd-Floor Upper Theater Lounge & Room 1 (Beyond Solar Door — Gradual "شوي شوي")
  {
    id: 'c_win_r1_south',
    zone: 1,
    floor: 2,
    wallPos: [-16.5, 4.0, 20.0],
    rotationY: 0,
    yardPos: [-16.5, 4.05, 25.5],
    outerPos: [-16.5, 4.05, 21.1],
    innerPos: [-16.5, 4.05, 18.2],
  },
  {
    id: 'c_win_lounge_west',
    zone: 1,
    floor: 2,
    wallPos: [-22.0, 4.0, 9.2],
    rotationY: -Math.PI / 2,
    yardPos: [-27.5, 4.05, 9.2],
    outerPos: [-23.1, 4.05, 9.2],
    innerPos: [-20.2, 4.05, 9.2],
  },

  // Zone 2: Massive Theater Auditorium Ground Floor (Stage 2 — Medium)
  {
    id: 'c_win_th_west1',
    zone: 2,
    floor: 1,
    wallPos: [-22.0, 0.0, -7.5],
    rotationY: -Math.PI / 2,
    yardPos: [-29.5, 0.05, -7.5],
    outerPos: [-23.1, 0.05, -7.5],
    innerPos: [-20.2, 0.05, -7.5],
  },
  {
    id: 'c_win_th_east1',
    zone: 2,
    floor: 1,
    wallPos: [22.0, 0.0, -3.5],
    rotationY: Math.PI / 2,
    yardPos: [29.5, 0.05, -3.5],
    outerPos: [23.1, 0.05, -3.5],
    innerPos: [20.2, 0.05, -3.5],
  },
  {
    id: 'c_win_th_east2',
    zone: 2,
    floor: 1,
    wallPos: [22.0, 0.0, -13.5],
    rotationY: Math.PI / 2,
    yardPos: [29.5, 0.05, -13.5],
    outerPos: [23.1, 0.05, -13.5],
    innerPos: [20.2, 0.05, -13.5],
  },
  {
    id: 'c_win_th_north_w',
    zone: 2,
    floor: 1,
    wallPos: [-13.5, 0.0, -18.0],
    rotationY: Math.PI,
    yardPos: [-13.5, 0.05, -24.5],
    outerPos: [-13.5, 0.05, -19.1],
    innerPos: [-13.5, 0.05, -16.2],
  },

  // Zone 5: Outdoor Rose Garden Perimeter Gates (Stage 3 — Final & Hardest!)
  {
    id: 'c_win_rg_north1',
    zone: 5,
    floor: 1,
    wallPos: [-9.0, 0.0, -46.0],
    rotationY: Math.PI,
    yardPos: [-9.0, 0.05, -53.5],
    outerPos: [-9.0, 0.05, -47.1],
    innerPos: [-9.0, 0.05, -44.2],
  },
  {
    id: 'c_win_rg_north2',
    zone: 5,
    floor: 1,
    wallPos: [9.0, 0.0, -46.0],
    rotationY: Math.PI,
    yardPos: [9.0, 0.05, -53.5],
    outerPos: [9.0, 0.05, -47.1],
    innerPos: [9.0, 0.05, -44.2],
  },
  {
    id: 'c_win_rg_west',
    zone: 5,
    floor: 1,
    wallPos: [-24.0, 0.0, -32.0],
    rotationY: -Math.PI / 2,
    yardPos: [-31.5, 0.05, -32.0],
    outerPos: [-25.1, 0.05, -32.0],
    innerPos: [-22.2, 0.05, -32.0],
  },
  {
    id: 'c_win_rg_east',
    zone: 5,
    floor: 1,
    wallPos: [24.0, 0.0, -32.0],
    rotationY: Math.PI / 2,
    yardPos: [31.5, 0.05, -32.0],
    outerPos: [25.1, 0.05, -32.0],
    innerPos: [22.2, 0.05, -32.0],
  },
];

export const CAMPAIGN_PHYSICS_PROPS: PhysicsPropSpec[] = [
  // 2nd Floor Long Hotel Corridor (Clear tactical cover without blocking center path!)
  {id: 'cp_h_c1', kind: 'crate', position: [9.5, 4.55, 7.6], zone: 0},
  {id: 'cp_h_e1', kind: 'explosive', position: [1.5, 4.65, 8.4], zone: 0},
  {id: 'cp_h_e2', kind: 'explosive', position: [-7.0, 4.65, 8.0], zone: 0},
  // Connected 2nd-Floor Upper Theater Lounge (Beyond Solar Door!)
  {id: 'cp_l_c1', kind: 'crate', position: [-13.4, 4.55, 7.5], zone: 1},
  {id: 'cp_l_e1', kind: 'explosive', position: [-19.4, 4.65, 11.1], zone: 1},
  // Massive Theater Ground Floor
  {id: 'cp_t_c1', kind: 'crate', position: [-8.5, 0.55, -13.5], zone: 2},
  {id: 'cp_t_c2', kind: 'crate', position: [8.5, 0.55, -13.5], zone: 2},
  {id: 'cp_t_e1', kind: 'explosive', position: [0.0, 0.65, -7.5], zone: 2},
  {id: 'cp_t_e2', kind: 'explosive', position: [-14.0, 0.65, -2.5], zone: 2},
  {id: 'cp_t_e3', kind: 'explosive', position: [14.5, 0.65, -9.0], zone: 2},
  {id: 'cp_t_b1', kind: 'barrel', position: [6.0, 0.65, 1.5], zone: 2},
  // Outdoor Rose Garden
  {id: 'cp_g_e1', kind: 'explosive', position: [-8.5, 0.65, -25.5], zone: 5},
  {id: 'cp_g_e2', kind: 'explosive', position: [8.5, 0.65, -25.5], zone: 5},
  {id: 'cp_g_e3', kind: 'explosive', position: [0.0, 0.65, -40.5], zone: 5},
  {id: 'cp_g_c1', kind: 'crate', position: [-13.5, 0.55, -36.5], zone: 5},
  {id: 'cp_g_b1', kind: 'barrel', position: [13.5, 0.65, -28.0], zone: 5},
];

export const CAMPAIGN_WALL_WEAPONS: WallWeaponSpec[] = [
  // Hotel Corridor right outside Room 4: Light fast UZI
  {
    id: 'cp_wall_uzi',
    weaponId: 'uzi',
    position: [10.0, 5.55, 12.16],
    rotationY: Math.PI,
    cost: 450,
    ammoCost: 225,
    tier: 'light',
  },
  // Connected 2F Upper Theater Lounge (beyond Solar Door): Tactical MP5
  {
    id: 'cp_wall_mp5',
    weaponId: 'mp5',
    position: [-13.2, 5.55, 12.16],
    rotationY: Math.PI,
    cost: 750,
    ammoCost: 375,
    tier: 'mid',
  },
  // Main Theater Floor South Wall: Heavy Pump Shotgun
  {
    id: 'cp_wall_shotgun',
    weaponId: 'pump_shotgun',
    position: [-8.5, 1.55, 5.66],
    rotationY: Math.PI,
    cost: 1050,
    ammoCost: 500,
    tier: 'heavy',
  },
  // Main Theater East Wall: Modular M416 Carbine
  {
    id: 'cp_wall_m416',
    weaponId: 'm416',
    position: [21.66, 1.55, 1.0],
    rotationY: -Math.PI / 2,
    cost: 1350,
    ammoCost: 650,
    tier: 'heavy',
  },
  // Beside Rose Garden Grand Archway: High-Power AKM for the Final Stage!
  {
    id: 'cp_wall_akm',
    weaponId: 'akm',
    position: [5.6, 1.55, -17.66],
    rotationY: 0,
    cost: 1650,
    ammoCost: 800,
    tier: 'elite',
  },
];

export const FOREST_WALL_WEAPONS: WallWeaponSpec[] = [
  // Floor 1 South Lobby (Spawn Area): Light low-damage polymer compact pistol
  {
    id: 'fm_wall_pistol',
    weaponId: 'polymer_compact',
    position: [-5.5, 1.55, 0.34],
    rotationY: 0,
    cost: 350,
    ammoCost: 175,
    tier: 'light',
  },
  // Floor 1 North Hall (behind Door 1): Fast light UZI SMG
  {
    id: 'fm_wall_uzi',
    weaponId: 'uzi',
    position: [5.8, 1.55, -0.34],
    rotationY: Math.PI,
    cost: 650,
    ammoCost: 325,
    tier: 'light',
  },
  // Floor 2 East Gallery (behind Door 4): Tactical MP5 SMG
  {
    id: 'fm_wall_mp5',
    weaponId: 'mp5',
    position: [2.34, 5.55, -5.8],
    rotationY: Math.PI / 2,
    cost: 950,
    ammoCost: 475,
    tier: 'mid',
  },
  // Floor 2 West Study (behind Door 5, near Power Switch): Heavy Pump-Action Shotgun
  {
    id: 'fm_wall_shotgun',
    weaponId: 'pump_shotgun',
    position: [1.66, 5.55, 5.8],
    rotationY: -Math.PI / 2,
    cost: 1250,
    ammoCost: 600,
    tier: 'heavy',
  },
  // Floor 3 West Observatory (behind Door 6): Modular M416 Carbine
  {
    id: 'fm_wall_m416',
    weaponId: 'm416',
    position: [1.66, 9.55, -6.5],
    rotationY: -Math.PI / 2,
    cost: 1550,
    ammoCost: 750,
    tier: 'heavy',
  },
  // Right beside Final Locked Door 8 (Floor 3 Vault): High-Power AKM!
  {
    id: 'fm_wall_akm',
    weaponId: 'akm',
    position: [1.66, 9.55, 4.2],
    rotationY: -Math.PI / 2,
    cost: 1850,
    ammoCost: 900,
    tier: 'elite',
  },
];

// =========================================================================
// ZOMBIE DEFEAT POWER-UP DROPS (Rare ~1/234 each for Kaboom / 2x / Insta-Kill; Common Max Ammo)
// =========================================================================
export const RARE_POWERUP_DROP_PROB = 1 / 234; // ~0.427% per kill for each rare pickup
export const MAX_AMMO_DROP_PROB = 1 / 24; // ~4.17% per kill — clearly the common/average drop

export const POWERUP_DROP_META: Record<
  PowerupDropKind,
  {nameAr: string; shortAr: string; color: string; glow: string}
> = {
  max_ammo: {
    nameAr: 'ذخيرة كاملة (Max Ammo)',
    shortAr: 'ذخيرة كاملة',
    color: '#10b981',
    glow: '#34d399',
  },
  kaboom: {
    nameAr: 'انفجار شامل (Kaboom!)',
    shortAr: 'انفجار شامل',
    color: '#f59e0b',
    glow: '#fde047',
  },
  double_points: {
    nameAr: 'مضاعفة النقاط ×2 (30ث)',
    shortAr: 'نقاط ×2',
    color: '#eab308',
    glow: '#fef08a',
  },
  insta_kill: {
    nameAr: 'ضربة قاضية (Insta-Kill • 30ث)',
    shortAr: 'ضربة قاضية',
    color: '#ef4444',
    glow: '#fca5a5',
  },
};

export interface MapRuntimeConfig {
  id: MapId;
  nameAr: string;
  shortAr: string;
  badgeAr: string;
  descAr: string;
  floorsCount: 2 | 3;
  playerSpawn: Position3D;
  initialYaw: number;
  powerSwitch: Position3D;
  magicAltars: [Position3D, Position3D];
  upgradeMachine?: Position3D;
  doors: DoorSpec[];
  mysteryBoxSpots: MysteryBoxSpotSpec[];
  wallWeapons: WallWeaponSpec[];
  windows: WindowBreachSpec[];
  props: PhysicsPropSpec[];
  ceilingY: number;
  grenadeBounds: {minX: number; maxX: number; minZ: number; maxZ: number};
}

export const MAPS: Record<MapId, MapRuntimeConfig> = {
  warehouse: {
    id: 'warehouse',
    nameAr: 'المجمع الصناعي • Industrial Warehouse',
    shortAr: 'المجمع الصناعي • Warehouse',
    badgeAr: 'مجمع 6 غرف • 6-Room Facility • BodyCam',
    descAr:
      'مجمع صناعي من 6 غرف وطابقين مع أسلحة جدارية وصندوق أسلحة ديناميكي • 6-room 2-floor industrial survival.',
    floorsCount: 2,
    playerSpawn: MAP_LOCATIONS.playerSpawn,
    initialYaw: 1.48,
    powerSwitch: MAP_LOCATIONS.powerSwitch,
    magicAltars: [MAP_LOCATIONS.magicAltar1, MAP_LOCATIONS.magicAltar2],
    upgradeMachine: MAP_LOCATIONS.upgradeMachine,
    doors: DOORS,
    mysteryBoxSpots: MYSTERY_BOX_SPOTS,
    wallWeapons: WAREHOUSE_WALL_WEAPONS,
    windows: ZOMBIE_WINDOWS,
    props: INITIAL_PHYSICS_PROPS,
    ceilingY: 8.55,
    grenadeBounds: {minX: -19.4, maxX: 25.4, minZ: -21.4, maxZ: 21.4},
  },
  forest_manor: {
    id: 'forest_manor',
    nameAr: 'مبنى الغابة (3 طوابق) • Forest Building',
    shortAr: 'مبنى الغابة • 3-Story Forest',
    badgeAr: 'مبنى 3 طوابق • 3-Story Forest • BodyCam',
    descAr:
      'مبنى من 3 طوابق متصلة بأدراج وسط غابة كثيفة بأشجار ومسارات ونوافذ • 3-story forest manor survival.',
    floorsCount: 3,
    playerSpawn: FOREST_MAP_LOCATIONS.playerSpawn,
    initialYaw: 0.0,
    powerSwitch: FOREST_MAP_LOCATIONS.powerSwitch,
    magicAltars: [
      FOREST_MAP_LOCATIONS.magicAltar1,
      FOREST_MAP_LOCATIONS.magicAltar2,
    ],
    doors: FOREST_DOORS,
    mysteryBoxSpots: FOREST_MYSTERY_BOX_SPOTS,
    wallWeapons: FOREST_WALL_WEAPONS,
    windows: FOREST_ZOMBIE_WINDOWS,
    props: FOREST_PHYSICS_PROPS,
    ceilingY: 12.1,
    grenadeBounds: {minX: -13.4, maxX: 13.4, minZ: -11.4, maxZ: 11.4},
  },
  campaign_theater: {
    id: 'campaign_theater',
    nameAr: 'الحملة (المرحلة ١): المسرح وحديقة الورود • Stage 1 Campaign',
    shortAr: 'المرحلة ١: المسرح والورود',
    badgeAr: 'الحملة • المرحلة ١ • سيزار (الغرفة ٤ ← المسرح ← حديقة الورود)',
    descAr:
      'ابدأ بشخصية سيزار في الغرفة الفندقية ٤ بالطابق الثاني، ثم اقتحم قاعة المسرح الكبير (متوسطة) حتى المعركة النهائية الأصعب في حديقة الورود للعثور على سيسي!',
    floorsCount: 2,
    playerSpawn: CAMPAIGN_MAP_LOCATIONS.playerSpawn,
    initialYaw: 0.0,
    powerSwitch: CAMPAIGN_MAP_LOCATIONS.powerSwitch,
    magicAltars: [
      CAMPAIGN_MAP_LOCATIONS.magicAltar1,
      CAMPAIGN_MAP_LOCATIONS.magicAltar2,
    ],
    doors: CAMPAIGN_DOORS,
    mysteryBoxSpots: CAMPAIGN_MYSTERY_BOX_SPOTS,
    wallWeapons: CAMPAIGN_WALL_WEAPONS,
    windows: CAMPAIGN_ZOMBIE_WINDOWS,
    props: CAMPAIGN_PHYSICS_PROPS,
    ceilingY: 11.6,
    grenadeBounds: {minX: -23.2, maxX: 23.2, minZ: -45.2, maxZ: 19.4},
  },
  campaign_highway: {
    id: 'campaign_highway',
    nameAr: 'الحملة (المرحلة ٢): مطاردة الطريق السريع • Stage 2 Highway Chase',
    shortAr: 'المرحلة ٢: الطريق السريع',
    badgeAr: 'الحملة • المرحلة ٢ • سيزار يسوق المتور والتحكم بسيسي',
    descAr:
      'بعد الاطمئنان على بعضهما ووصول الأمن («وقفو عندكن!»)، اهرب على الطريق السريع: سيزار يسوق المتور وأنت تتحكم بسيسي لصد سيارات الأمن التي تلاحقكما!',
    floorsCount: 2,
    playerSpawn: [0, 0, 0],
    initialYaw: Math.PI,
    powerSwitch: [0, 0, -50],
    magicAltars: [
      [0, 0, -50],
      [0, 0, -50],
    ],
    doors: [],
    mysteryBoxSpots: [
      {
        id: 'hw_box',
        roomNameAr: 'الطريق السريع • Highway',
        position: [0, 0, -50],
        rotationY: 0,
      },
    ],
    wallWeapons: [],
    windows: [],
    props: [],
    ceilingY: 20,
    grenadeBounds: {minX: -12, maxX: 12, minZ: -60, maxZ: 60},
  },
  sezar_arena: {
    id: 'sezar_arena',
    nameAr: 'ساحة سيزار • Sezar Arena',
    shortAr: 'ساحة سيزار • Arena',
    badgeAr: 'ساحة سيزار المفتوحة • Sandbox Test & Benchmark',
    descAr:
      'ساحة مفتوحة ومستقرة الأداء لتجربة جميع الأسلحة (بما فيها Groza وMJ3 بمسند 180° وحرارة السبطانة وتبديل السكوبات) وتوليد الزومبي واختبار القتال والفيزياء والذكاء الاصطناعي!',
    floorsCount: 2,
    playerSpawn: [0, 0, 16],
    initialYaw: 0.0,
    powerSwitch: [-24, 0, 16],
    magicAltars: [
      [-14, 0, 14],
      [-14, 0, -14],
    ],
    upgradeMachine: [14, 0, 14],
    doors: [],
    mysteryBoxSpots: [
      {
        id: 'arena_box',
        roomNameAr: 'ساحة سيزار • Sezar Arena',
        position: [0, 0, 22.5],
        rotationY: Math.PI,
      },
    ],
    wallWeapons: [],
    windows: [],
    props: [
      {id: 'ar_c1', kind: 'crate', position: [-14.5, 0.55, -2.0], zone: 0},
      {id: 'ar_c2', kind: 'crate', position: [-13.4, 0.55, -2.0], zone: 0},
      {id: 'ar_b1', kind: 'barrel', position: [-11.5, 0.65, -8.0], zone: 0},
      {id: 'ar_e1', kind: 'explosive', position: [12.5, 0.65, -6.0], zone: 0},
      {id: 'ar_e2', kind: 'explosive', position: [-12.5, 0.65, -14.0], zone: 0},
    ],
    ceilingY: 16,
    grenadeBounds: {minX: -27.2, maxX: 27.2, minZ: -27.2, maxZ: 27.2},
  },
};

export const MAP_IDS: MapId[] = ['warehouse', 'forest_manor'];

export const AVAILABLE_MUSIC_TRACKS: readonly MusicTrack[] = [
  {
    name: 'haunted_hollow',
    url: 'https://storage.googleapis.com/assets-gen-playground/musiclibrary/haunted_hollow.mp3',
    description:
      'Dark, creeping horror drones with dissonant strings and a slow pulse.',
  },
  {
    name: 'titan_clash',
    url: 'https://storage.googleapis.com/assets-gen-playground/musiclibrary/titan_clash.mp3',
    description:
      'Epic, relentless orchestral battle music with war drums and brass.',
  },
];
