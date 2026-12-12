export const MAX_CHARACTER_LEVEL = 5;
export const MAX_WEAPON_UPGRADES = 5;

export type WeaponId = 'pistol' | 'rifle' | 'shotgun' | 'smg' | 'sniper' | 'groza' | 'ak47' | string;

export interface WeaponSpec {
  id: WeaponId;
  nameAr: string;
  nameEn: string;
  category: string;
  damage: number;
  fireRate: number;
  magSize: number;
  reloadTime: number;
  wallCost: number;
  ammoCost: number;
  accentColor: string;
}

export const AHMED_YOUSSEF_COOLDOWN_SEC = 20;
export const AHMED_YOUSSEF_DECISIVE_LINES: string[] = [
  'الحسم الآن، لا مجال للتردد.',
];
export const AHMED_YOUSSEF_JOKE_LINES: string[] = [
  'حتى الزومبي صار يضحك على تصويبك.',
];
export const AHMED_YOUSSEF_SHALBAN_SCOLD_LINES: string[] = [
  'شلبان ركّز شوي وخفف فوضى.',
];
export const AHMED_YOUSSEF_SPIN_DURATION_SEC = 4.5;

export const CAMPAIGN_ENDING_BEATS: string[] = ['نهاية المرحلة وتأمين المنطقة.'];
export const CAMPAIGN_ENDING_DURATION_SEC = 6;
export const CAMPAIGN_INTRO_BEATS: string[] = ['بداية المهمة في منطقة الانتشار.'];
export const CAMPAIGN_INTRO_DURATION_SEC = 6;
export const CAMPAIGN_LOUNGE_WAVE = 1;
export const CAMPAIGN_MAP_LOCATIONS: Array<{ id: string; nameAr: string }> = [
  { id: 'hq', nameAr: 'المقر الرئيسي' },
];
export const CAMPAIGN_STAGES: Array<{ id: number; titleAr: string }> = [
  { id: 1, titleAr: 'المرحلة الأولى' },
];
export const CAMPAIGN_ZOMBIE_WINDOWS: Array<{ startSec: number; endSec: number }> = [
  { startSec: 0, endSec: 60 },
];

export const CHARACTER_BARKS: Record<string, string[]> = {};
export const CHARACTERS: Record<string, Record<string, unknown>> = {};
export const CONCRETE_UPGRADES: Record<string, Record<string, unknown>> = {};
export const DIFFICULTIES: Record<string, Record<string, unknown>> = {};

export function getAhmedUmbrellaDamage(level = 1): number {
  return 45 + Math.max(0, level - 1) * 15;
}

export function getAhmedUmbrellaRadius(level = 1): number {
  return 4.5 + Math.max(0, level - 1) * 0.5;
}

export function getCaesarHealBonusPct(level = 1): number {
  return Math.min(50, 10 + Math.max(0, level - 1) * 8);
}

export function getConfig<T = Record<string, unknown>>(): T {
  return {} as T;
}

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

export function getFaresCooldown(level = 1): number {
  const t = (Math.max(1, Math.min(MAX_CHARACTER_LEVEL, level)) - 1) / 4;
  return Math.round(24 - t * 8);
}

export function getFaresDurationSec(level = 1): number {
  const t = (Math.max(1, Math.min(MAX_CHARACTER_LEVEL, level)) - 1) / 4;
  return Math.round(10 + t * 8);
}

export function getFaresReductionPct(level = 1): number {
  const t = (Math.max(1, Math.min(MAX_CHARACTER_LEVEL, level)) - 1) / 4;
  return Math.round(15 + t * 25);
}

export function getGrozaConcreteDamageBonus(level = 1): number {
  return 10 + Math.max(0, level - 1) * 6;
}

export function getInitialReserveAmmo(
  magSize: number,
  upgradeLevel = 0,
): number {
  const effectiveMag = getEffectiveWeaponMagSize(magSize, upgradeLevel);
  return effectiveMag * 3;
}

export function getKasiaDurationSec(level: number): number {
  const t = (Math.max(1, Math.min(MAX_CHARACTER_LEVEL, level)) - 1) / 4;
  return Math.round(12 + t * 10);
}

export function getSisiCooldown(level: number): number {
  const t = (Math.max(1, Math.min(MAX_CHARACTER_LEVEL, level)) - 1) / 4;
  return Math.round(22 - t * 9);
}

export function getSisiRadius(level = 1): number {
  return 5 + Math.max(0, level - 1) * 0.75;
}

export function getWeaponCaliber(weaponId: string): string {
  if (weaponId === 'sniper') return '7.62x54mm';
  if (weaponId === 'shotgun') return '12 Gauge';
  if (weaponId === 'smg') return '9x19mm';
  return '5.56x45mm';
}

export function getWeaponCarryZone(category?: string): string {
  return category === 'sidearm' ? 'holster' : 'sling';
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
export const MAP_LOCATIONS: Array<{ id: string; nameAr: string }> = [
  { id: 'arena', nameAr: 'ساحة المواجهة' },
];
export const MAPS: Record<string, Record<string, unknown>> = {};
export const MAX_AMMO_DROP_PROB = 0.12;
export const MJ3_HEAT_THRESHOLD_ROUNDS = 25;
export const POWERUP_DROP_META: Record<string, Record<string, unknown>> = {};
export const RARE_POWERUP_DROP_PROB = 0.04;
export const SCOPE_IDS: string[] = ['iron', 'reflex', 'holo', 'acog', 'sniper'];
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
export const WEAPON_UPGRADE_POWER_MULT: number[] = [1.0, 1.2, 1.45, 1.75, 2.1, 2.5];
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
export const ZORO_COOLDOWN_SEC = 22;
export const ZORO_SCARY_FORMS: string[] = ['shadow_beast', 'crimson_fang'];
export function getHudItemRect(
  id: string,
  settings?: Record<string, unknown>,
  viewportWidth = 1280,
  viewportHeight = 720,
) {
  const custom = settings && typeof settings === 'object' ? (settings as Record<string, any>)[id] : null;
  const width = typeof custom?.width === 'number' ? custom.width : 84;
  const height = typeof custom?.height === 'number' ? custom.height : 84;
  const x = typeof custom?.x === 'number' ? custom.x : Math.max(16, viewportWidth - width - 24);
  const y = typeof custom?.y === 'number' ? custom.y : Math.max(16, viewportHeight - height - 24);
  return { x, y, width, height };
}
export const CAMPAIGN_STAGE2_INTRO_BEATS: string[] = [
  'بداية المرحلة الثانية وتصاعد التهديد.',
];

export const CHARACTER_IDS: string[] = [
  'caesar',
  'ahmed_youssef',
  'fares',
  'kasia',
  'sisi',
  'zoro',
];

export const CONCRETE_TIERS: Array<{ tier: number; labelAr: string; mult: number }> = [
  { tier: 1, labelAr: 'طبقة I', mult: 1.15 },
  { tier: 2, labelAr: 'طبقة II', mult: 1.3 },
  { tier: 3, labelAr: 'طبقة III', mult: 1.5 },
];

export function createDefaultLoadout(): Record<string, unknown> {
  return {
    primaryWeapon: 'rifle',
    secondaryWeapon: 'pistol',
    scope: 'iron',
    stock: 'light',
  };
}

export function createDefaultRoster(): string[] {
  return [...CHARACTER_IDS];
}

export const DEFAULT_GRAPHICS_SETTINGS: Record<string, unknown> = {
  preset: 'medium',
  shadows: true,
  postProcessing: true,
  resolutionScale: 1,
};

export const DEFAULT_HUD_CONTROL_OVERRIDE: Record<string, unknown> = {};

export const DEFAULT_HUD_SETTINGS: Record<string, unknown> = {
  opacity: 0.9,
  scale: 1,
  showHints: true,
};

export const DIFFICULTY_IDS: string[] = [
  'easy',
  'normal',
  'hard',
  'hardcore',
];

export const GRAPHICS_PRESETS: Record<string, Record<string, unknown>> = {
  low: { shadows: false, postProcessing: false, resolutionScale: 0.75 },
  medium: { shadows: true, postProcessing: false, resolutionScale: 1 },
  high: { shadows: true, postProcessing: true, resolutionScale: 1 },
};
export function getWeaponAmmoTypeLabel(weaponId: string): string {
  if (weaponId === 'sniper') return '7.62mm';
  if (weaponId === 'shotgun') return '12G';
  if (weaponId === 'smg') return '9mm';
  return '5.56mm';
}

export const HUD_CONTROL_ITEMS: Array<{ id: string; labelAr: string }> = [
  { id: 'fire', labelAr: 'إطلاق النار' },
  { id: 'aim', labelAr: 'تصويب' },
  { id: 'reload', labelAr: 'إعادة تعبئة' },
  { id: 'jump', labelAr: 'قفز' },
  { id: 'sprint', labelAr: 'ركض سريع' },
];

export const MAIN_MENU_TIPS: string[] = [
  'طوّر سلاحك باستمرار لمواجهة موجات الزومبي المتقدمة.',
  'استخدم قدرات الشخصيات في اللحظات الحرجة لقلب المعركة.',
];

export const MAP_IDS: string[] = ['arena', 'hq'];

export const STOCK_IDS: string[] = ['light', 'heavy', 'tactical'];

export const THEME: Record<string, string> = {
  primary: '#a855f7',
  secondary: '#22d3ee',
  accent: '#f59e0b',
  danger: '#ef4444',
};

export const WEAPON_CATEGORIES: string[] = [
  'sidearm',
  'rifle',
  'shotgun',
  'smg',
  'sniper',
];

export const ZOMBIE_DEATH_AUDIO_CONFIG: Record<string, unknown> = {
  enabled: true,
  volume: 0.75,
  pitchVariance: 0.15,
};
