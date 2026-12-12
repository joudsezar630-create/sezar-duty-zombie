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
  {id: 'bipod', labelAr: 'مسند 180°', labelEn: 'Bipod 180
