import type {MusicTrack} from './utils/helper';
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

export type {MusicTrack};

export const MAX_WEAPON_UPGRADES = 5;
export const MAX_AMMO_DROP_PROB = 0.25;

export const MAGIC_PERKS: Partial<Record<MagicPerkId, MagicPerkSpec>> &
  Record<string, MagicPerkSpec> = {
  juggernog: {
    id: 'juggernog' as MagicPerkId,
    nameAr: 'درع الصمود • Juggernog',
    nameEn: 'Juggernog',
    cost: 2500,
    accentColor: '#ef4444',
    descAr: 'يزيد الحد الأقصى للصحة ويساعدك على تحمّل ضربات أكثر.',
  },
  speed_cola: {
    id: 'speed_cola' as MagicPerkId,
    nameAr: 'تلقيم سريع • Speed Cola',
    nameEn: 'Speed Cola',
    cost: 3000,
    accentColor: '#10b981',
    descAr: 'يسرّع تلقيم الذخيرة بشكل ملحوظ.',
  },
  double_tap: {
    id: 'double_tap' as MagicPerkId,
    nameAr: 'نار مضاعفة • Double Tap',
    nameEn: 'Double Tap',
    cost: 2000,
    accentColor: '#f59e0b',
    descAr: 'يرفع معدل إطلاق النار وقوة الضرر.',
  },
  stamin_up: {
    id: 'stamin_up' as MagicPerkId,
    nameAr: 'عدّاء الليل • Stamin-Up',
    nameEn: 'Stamin-Up',
    cost: 2000,
    accentColor: '#22d3ee',
    descAr: 'يزيد سرعة الحركة والركض وتقليل إرهاق الحركة.',
  },
  phd_flopper: {
    id: 'phd_flopper' as MagicPerkId,
    nameAr: 'حصانة الانفجار • PHD',
    nameEn: 'PHD Flopper',
    cost: 2500,
    accentColor: '#a855f7',
    descAr: 'يقلل ضرر الانفجارات ويدعم التزحلق القتالي.',
  },
};

export interface MapLocationSpec {
  id: string;
  nameAr: string;
  nameEn: string;
  x: number;
  z: number;
}

export interface MapSpec {
  id: MapId;
  nameAr: string;
  nameEn: string;
  accentColor: string;
  descAr: string;
  bounds: {minX: number; maxX: number; minZ: number; maxZ: number};
  spawnPoints: Position3D[];
  locations: MapLocationSpec[];
}

export const MAP_LOCATIONS: Record<string, MapLocationSpec[]> = {
  outbreak_town: [
    {id: 'center_square', nameAr: 'الساحة المركزية', nameEn: 'Central Square', x: 0, z: 0},
    {id: 'north_bunker', nameAr: 'المخبأ الشمالي', nameEn: 'North Bunker', x: 0, z: -28},
    {id: 'east_depot', nameAr: 'مستودع الذخيرة', nameEn: 'Ammo Depot', x: 28, z: 0},
    {id: 'west_clinic', nameAr: 'العيادة الميدانية', nameEn: 'Field Clinic', x: -28, z: 0},
  ],
  ashwood_quarry: [
    {id: 'quarry_pit', nameAr: 'حفرة المحجر', nameEn: 'Quarry Pit', x: 0, z: 0},
    {id: 'crusher_tower', nameAr: 'برج الكسارة', nameEn: 'Crusher Tower', x: 24, z: -18},
    {id: 'barracks', nameAr: 'ثكنة الحراسة', nameEn: 'Guard Barracks', x: -24, z: 18},
  ],
};

export const MAPS: Record<string, MapSpec> = {
  outbreak_town: {
    id: 'outbreak_town' as MapId,
    nameAr: 'مدينة التفشّي • Outbreak Town',
    nameEn: 'Outbreak Town',
    accentColor: '#f59e0b',
    descAr: 'ساحة قتال متكاملة بممرات مفتوحة ومواقع تحصين وموجات زومبي متصاعدة.',
    bounds: {minX: -48, maxX: 48, minZ: -48, maxZ: 48},
    spawnPoints: [
      {x: 0, y: 0, z: 0},
      {x: 10, y: 0, z: 8},
      {x: -10, y: 0, z: -8},
    ],
    locations: MAP_LOCATIONS.outbreak_town,
  },
  ashwood_quarry: {
    id: 'ashwood_quarry' as MapId,
    nameAr: 'محجر أشوود • Ashwood Quarry',
    nameEn: 'Ashwood Quarry',
    accentColor: '#22d3ee',
    descAr: 'منطقة صناعية صخرية بزوايا قنص وتغطية عالية ومواجهات مكثفة.',
    bounds: {minX: -44, maxX: 44, minZ: -44, maxZ: 44},
    spawnPoints: [
      {x: 0, y: 0, z: 0},
      {x: 8, y: 0, z: -8},
      {x: -8, y: 0, z: 8},
    ],
    locations: MAP_LOCATIONS.ashwood_quarry,
  },
};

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

export function getXpForNextLevel(level: number): number {
  const lv = Math.max(1, Math.min(MAX_CHARACTER_LEVEL, Math.floor(level)));
  return 100 + (lv - 1) * 50;
}

export function getCaesarHealBonusPct(level: number): number {
  const t = (Math.max(1, Math.min(MAX_CHARACTER_LEVEL, level)) - 1) / 29;
  return Math.round(2 + t * 48);
}

export function getSisiRadius(level: number): number {
  const t = (Math.max(1, Math.min(MAX_CHARACTER_LEVEL, level)) - 1) / 29;
  return Number((5.0 + t * 3.5).toFixed(1));
}
export function getSisiCooldown(level: number): number {
  const t = (Math.max(1, Math.min(MAX_CHARACTER_LEVEL, level)) - 1) / 29;
  return Math.round(36 - t * 20);
}

export function getKasiaDurationSec(level: number): number {
  const t = (Math.max(1, Math.min(MAX_CHARACTER_LEVEL, level)) - 1) / 29;
  return Math.round(60 + t * 60);
}
export const KASIA_COOLDOWN_SEC = 180;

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

export function getZoroDurationSec(level: number): number {
  const t = (Math.max(1, Math.min(MAX_CHARACTER_LEVEL, level)) - 1) / 29;
  return Math.round(10 + t * 18);
}
export const ZORO_COOLDOWN_SEC = 180;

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
    appearanceAr: 'مقاتلة متمرسة بإطلالة عصرية وجرأة في المواجهة',
    abilityNameAr: 'دعم كاسيا',
    abilityType: 'active',
    sleeveColor: '#312e81',
    gloveColor: '#1e1b4b',
    accentColor: '#818cf8',
    hairColor: '#451a03',
    skinColor: '#f0cbb4',
    outfitColor: '#3730a3',
  },
  fares: {
    id: 'fares',
    nameAr: 'فارس',
    roleAr: 'درع حديدي • تقليل الضرر',
    appearanceAr: 'مقاتل ثقيل بتجهيزات دفاعية متينة',
    abilityNameAr: 'الحصن الحديدي',
    abilityType: 'active',
    sleeveColor: '#14532d',
    gloveColor: '#052e16',
    accentColor: '#4ade80',
    hairColor: '#292524',
    skinColor: '#d8ad8e',
    outfitColor: '#166534',
  },
  zoro: {
    id: 'zoro',
    nameAr: 'زورو',
    roleAr: 'تحكم عقلي • تحدّي هارد كور',
    appearanceAr: 'شخصية غامضة بقدرات تحكم خارقة وهالة مظلمة',
    abilityNameAr: 'السيطرة الذهنية',
    abilityType: 'active',
    sleeveColor: '#3b0764',
    gloveColor: '#19032b',
    accentColor: '#c084fc',
    hairColor: '#111827',
    skinColor: '#d4ab90',
    outfitColor: '#4c1d95',
  },
  ahmed_youssef: {
    id: 'ahmed_youssef',
    nameAr: 'أحمد يوسف',
    roleAr: 'إعصار المظلة • دوران 360°',
    appearanceAr: 'مقاتل بمظلة حمراء ضخمة وعاصفة دورانية',
    abilityNameAr: 'عاصفة المظلة',
    abilityType: 'active',
    sleeveColor: '#7f1d1d',
    gloveColor: '#450a0a',
    accentColor: '#f87171',
    hairColor: '#18181b',
    skinColor: '#e2b99b',
    outfitColor: '#991b1b',
  },
};

export const GAME_CONFIG: Record<string, number> = {
  stickRadiusPx: 58,
};

export function getConfig(key: string): number {
  return GAME_CONFIG[key] ?? 58;
}
export const CAMPAIGN_MAP_LOCATIONS: Record<string, MapLocationSpec[]> = {
  ...MAP_LOCATIONS,
};

export const CAMPAIGN_STAGES: Array<{
  id: string;
  mapId: MapId;
  titleAr: string;
  titleEn: string;
  targetWave: number;
  descAr: string;
}> = [
  {
    id: 'stage_1_outbreak',
    mapId: 'outbreak_town' as MapId,
    titleAr: 'المرحلة 1 • شرارة التفشّي',
    titleEn: 'Stage 1 • Outbreak Spark',
    targetWave: 5,
    descAr: 'تأمين الساحة المركزية وصد الموجات الأولى من الزومبي.',
  },
  {
    id: 'stage_2_quarry',
    mapId: 'ashwood_quarry' as MapId,
    titleAr: 'المرحلة 2 • صدى المحجر',
    titleEn: 'Stage 2 • Quarry Echo',
    targetWave: 10,
    descAr: 'القتال في تضاريس المحجر المفتوحة مع ضغط أعلى.',
  },
];

export const CAMPAIGN_ZOMBIE_WINDOWS: Array<{
  stageId: string;
  startWave: number;
  endWave: number;
  maxActiveZombies: number;
  spawnIntervalSec: number;
}> = [
  {
    stageId: 'stage_1_outbreak',
    startWave: 1,
    endWave: 5,
    maxActiveZombies: 18,
    spawnIntervalSec: 1.6,
  },
  {
    stageId: 'stage_2_quarry',
    startWave: 6,
    endWave: 12,
    maxActiveZombies: 26,
    spawnIntervalSec: 1.25,
  },
];

export const CHARACTER_BARKS: Partial<Record<CharacterId, CharacterBarkEvent[]>> &
  Record<string, CharacterBarkEvent[]> = {
  caesar: [],
  sisi: [],
  kasia: [],
  fares: [],
  zoro: [],
  ahmed_youssef: [],
};
export const MJ3_HEAT_THRESHOLD_ROUNDS = 24;
export const RARE_POWERUP_DROP_PROB = 0.08;

export interface PowerupDropSpec {
  id: PowerupDropKind;
  nameAr: string;
  nameEn: string;
  accentColor: string;
  durationSec: number;
}

export const POWERUP_DROP_META: Partial<Record<PowerupDropKind, PowerupDropSpec>> &
  Record<string, PowerupDropSpec> = {
  max_ammo: {
    id: 'max_ammo' as PowerupDropKind,
    nameAr: 'ذخيرة كاملة • Max Ammo',
    nameEn: 'Max Ammo',
    accentColor: '#22d3ee',
    durationSec: 0,
  },
  double_points: {
    id: 'double_points' as PowerupDropKind,
    nameAr: 'نقاط مضاعفة • 2x Points',
    nameEn: 'Double Points',
    accentColor: '#f59e0b',
    durationSec: 30,
  },
  insta_kill: {
    id: 'insta_kill' as PowerupDropKind,
    nameAr: 'قتل فوري • Insta-Kill',
    nameEn: 'Insta-Kill',
    accentColor: '#ef4444',
    durationSec: 25,
  },
  nuke: {
    id: 'nuke' as PowerupDropKind,
    nameAr: 'صاعقة تطهير • Nuke',
    nameEn: 'Nuke',
    accentColor: '#a855f7',
    durationSec: 0,
  },
  carpenter: {
    id: 'carpenter' as PowerupDropKind,
    nameAr: 'ترميم التحصينات • Carpenter',
    nameEn: 'Carpenter',
    accentColor: '#10b981',
    durationSec: 0,
  },
};

export const SCOPE_IDS: ScopeId[] = [
  'iron' as ScopeId,
  'reflex' as ScopeId,
  'holo' as ScopeId,
  'acog' as ScopeId,
  'sniper' as ScopeId,
];
export function getEffectiveWeaponMagSize(
  baseMagSize: number,
  upgradeLevel = 0,
): number {
  const safeBase = Math.max(1, Math.floor(baseMagSize || 30));
  const safeUpgrade = Math.max(
    0,
    Math.min(MAX_WEAPON_UPGRADES, Math.floor(upgradeLevel || 0)),
  );
  return Math.max(1, Math.round(safeBase * (1 + safeUpgrade * 0.25)));
}
export const WEAPON_UPGRADE_POWER_MULT: number[] = [
  1.0,
  1.2,
  1.45,
  1.75,
  2.1,
  2.5,
];

export const WEAPON_UPGRADE_TIER_LABELS_AR: string[] = [
  'أساسي',
  'مطور I',
  'مطور II',
  'مطور III',
  'نخبوي IV',
  'أسطوري V',
];

export const WEAPONS: Partial<Record<WeaponId, WeaponSpec>> &
  Record<string, WeaponSpec> = {
  pistol: {
    id: 'pistol' as WeaponId,
    nameAr: 'مسدس ميداني • Pistol',
    nameEn: 'Pistol',
    category: 'sidearm',
    damage: 28,
    fireRate: 6.5,
    magSize: 15,
    reloadTime: 1.25,
    wallCost: 0,
    ammoCost: 250,
    accentColor: '#94a3b8',
  },
  rifle: {
    id: 'rifle' as WeaponId,
    nameAr: 'بندقية هجومية • Assault Rifle',
    nameEn: 'Assault Rifle',
    category: 'rifle',
    damage: 38,
    fireRate: 9.2,
    magSize: 30,
    reloadTime: 1.65,
    wallCost: 1200,
    ammoCost: 600,
    accentColor: '#f59e0b',
  },
  shotgun: {
    id: 'shotgun' as WeaponId,
    nameAr: 'شوتغان قتالي • Combat Shotgun',
    nameEn: 'Combat Shotgun',
    category: 'shotgun',
    damage: 85,
    fireRate: 2.1,
    magSize: 8,
    reloadTime: 1.9,
    wallCost: 1400,
    ammoCost: 700,
    accentColor: '#ef4444',
  },
  smg: {
    id: 'smg' as WeaponId,
    nameAr: 'رشاش خفيف • SMG',
    nameEn: 'SMG',
    category: 'smg',
    damage: 26,
    fireRate: 12.0,
    magSize: 36,
    reloadTime: 1.45,
    wallCost: 1100,
    ammoCost: 550,
    accentColor: '#22d3ee',
  },
  sniper: {
    id: 'sniper' as WeaponId,
    nameAr: 'قناص بعيد المدى • Sniper',
    nameEn: 'Sniper Rifle',
    category: 'sniper',
    damage: 145,
    fireRate: 1.5,
    magSize: 6,
    reloadTime: 2.2,
    wallCost: 1800,
    ammoCost: 900,
    accentColor: '#a855f7',
  },
};
export function getInitialReserveAmmo(
  magSize: number,
  upgradeLevel = 0,
): number {
  const effectiveMag = getEffectiveWeaponMagSize(magSize, upgradeLevel);
  return effectiveMag * 3;
}
export function getWeaponSwapPhaseDuration(
  phase: 'holster' | 'draw' | string = 'draw',
): number {
  if (phase === 'holster') return 0.22;
  return 0.28;
}

export function getXpForNextLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level || 1));
  return Math.round(100 + (safeLevel - 1) * 75);
}

export function getZoroDurationSec(level = 1): number {
  const safeLevel = Math.max(1, Math.min(MAX_CHARACTER_LEVEL, Math.floor(level || 1)));
  return Math.round(12 + ((safeLevel - 1) / 4) * 8);
}

export const GOOFY_COMPANION = {
  id: 'goofy',
  nameAr: 'غوفي',
  nameEn: 'Goofy',
  cooldownSec: 25,
  durationSec: 14,
};

export const HARDCORE_GROZA_KILLS_REQ = 75;

export function isConcreteUpgradeableWeapon(weaponId: string): boolean {
  return weaponId === 'groza' || weaponId === 'rifle' || weaponId === 'ak47';
}

export const KASIA_COOLDOWN_SEC = 24;
export const MAGIC_PERK_IDS: string[] = ['juggernog', 'speed_cola', 'stamin_up', 'double_tap'];
export const MAGIC_PERKS: Record<string, Record<string, unknown>> = {};
export const MAX_AMMO_DROP_PROB = 0.12;
export const SCOPE_OPTIONS: Array<{ id: string; labelAr: string; labelEn: string }> = [
  { id: 'iron', labelAr: 'حديدية', labelEn: 'Iron' },
  { id: 'reflex', labelAr: 'ريفلكس', labelEn: 'Reflex' },
  { id: 'holo', labelAr: 'هولو', labelEn: 'Holo' },
  { id: 'acog', labelAr: 'أكوج', labelEn: 'ACOG' },
  { id: 'sniper', labelAr: 'قناص', labelEn: 'Sniper' },
];
export const SHALBAN_ABILITY_COOLDOWN_SEC = 22;
export const SHALBAN_ABILITY_DURATION_SEC = 12;
export const SHALBAN_DELIVERY_INTERVAL_SEC = 18;
export const SHALBAN_POINTS_PULL_COST = 500;
export const SISI_FIRST_SPIDER_LINE = 'الخيوط جاهزة، لا تتركوا أي أثر.';
export const STOCK_OPTIONS: Array<{ id: string; labelAr: string; labelEn: string }> = [
  { id: 'light', labelAr: 'خفيف', labelEn: 'Light' },
  { id: 'heavy', labelAr: 'ثقيل', labelEn: 'Heavy' },
  { id: 'tactical', labelAr: 'تكتيكي', labelEn: 'Tactical' },
];
export const THIRD_PERSON_BARKS: Record<string, string[]> = {};
export const WEAPON_IDS: string[] = ['pistol', 'rifle', 'shotgun', 'smg', 'sniper'];
export const WEAPON_UPGRADE_COLORS: string[] = ['#94a3b8', '#22c55e', '#3b82f6', '#a855f7', '#f59e0b', '#ef4444'];
export const WEAPON_UPGRADE_COST: number[] = [0, 750, 1500, 2500, 4000, 6000];
export const ZORO_COOLDOWN_SEC = 22;
export const ZORO_SCARY_FORMS: string[] = ['shadow_beast', 'crimson_fang'];

