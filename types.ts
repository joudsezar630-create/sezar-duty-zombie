// tslint:disable
/* eslint-disable */

/** 3D Vector. */
export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** 3D Position as a tuple. */
export type Position3D = [number, number, number];

/** Represents an object in the 3D scene. */
export interface Entity3D {
  id: string | number;
  type?: string;
  position: Vec3 | Position3D;
  rotation?: Vec3 | Position3D;
  scale?: Vec3 | Position3D;
  velocity?: Vec3;
  active?: boolean;
  [key: string]: any;
}

/** Represents a particle in a particle system. */
export interface Particle {
  id: string | number;
  position: Vec3 | Position3D;
  velocity?: Vec3 | Position3D;
  life: number;
  maxLife: number;
  color?: string;
  size?: number;
  [key: string]: any;
}

export type WeaponCategory =
  | 'pistol'
  | 'smg'
  | 'rifle'
  | 'shotgun'
  | 'marksman'
  | 'melee_support';

export type WeaponId =
  | 'baseball_bat'
  | 'dual_pistols'
  | 'groza'
  | 'american_colt'
  | 'm1911'
  | 'tactical_9mm'
  | 'polymer_compact'
  | 'magnum_revolver'
  | 'thompson'
  | 'mp5'
  | 'uzi'
  | 'asm'
  | 'galil'
  | 'akm'
  | 'm416'
  | 'battle_rifle'
  | 'pump_shotgun'
  | 'double_shotgun'
  | 'auto_shotgun'
  | 'bolt_marksman'
  | 'semi_marksman'
  | 'heavy_axe'
  | 'heavy_support_mg'
  | 'mj3'
  | 'mark2'
  | 'shock_cannon'
  | 'heavy_minigun';

export type StockId = 'standard' | 'tactical' | 'heavy' | 'lightweight';
export type ScopeId =
  | 'sniper_8x'
  | 'thermal'
  | 'night_vision'
  | 'ww2_vintage'
  | 'hybrid_laser';

export type MagicPerkId =
  | 'stealth'
  | 'blood_shield'
  | 'fast_reload'
  | 'double_shot'
  | 'self_revive'
  | 'turbo_sprint';

export type GameMode = 'survival' | 'campaign' | 'sezar_arena';

export type ArenaCommand =
  | {
      kind: 'spawn_zombie';
      archetype: ZombieArchetype;
      count: number;
    }
  | {kind: 'clear_zombies'}
  | {kind: 'toggle_ai_freeze'}
  | {kind: 'equip_weapon'; weaponId: WeaponId}
  | {kind: 'set_upgrade_level'; level: number}
  | {kind: 'refill_all'};

export type DifficultyId = 'easy' | 'normal' | 'hard' | 'hardcore';

export interface DifficultySpec {
  id: DifficultyId;
  nameAr: string;
  shortAr: string;
  nameEn: string;
  accentColor: string;
  descAr: string;
  zombieSpeedMult: number;
  zombieHpMult: number;
  zombieDamageMult: number;
  spawnRateMult: number;
  maxJumps: 1 | 2;
  maxMagicPerks: number;
  hitsToDie?: number;
  disableShalbanAbility?: boolean;
  smartZombieAI?: boolean;
  exclusiveCharacter?: CharacterId;
}

export type CampaignChapter = 1 | 2;

export type MapId =
  | 'warehouse'
  | 'forest_manor'
  | 'campaign_theater'
  | 'campaign_highway'
  | 'sezar_arena';

export type DoorId =
  | 'door1'
  | 'door2'
  | 'door3'
  | 'door4'
  | 'door5'
  | 'door6'
  | 'door7'
  | 'door8';

export interface MysteryBoxSpotSpec {
  id: string;
  roomNameAr: string;
  position: Position3D;
  rotationY: number;
}

export interface WallWeaponSpec {
  id: string;
  weaponId: WeaponId;
  position: Position3D;
  rotationY: number;
  cost: number;
  ammoCost: number;
  tier: 'light' | 'mid' | 'heavy' | 'elite';
}

export type PowerupDropKind =
  | 'max_ammo'
  | 'kaboom'
  | 'double_points'
  | 'insta_kill';

export interface PowerupDropEntity {
  id: number;
  kind: PowerupDropKind;
  position: Position3D;
  spawnedAt: number;
  durationSec: number;
}

export type CharacterId =
  | 'caesar'
  | 'sisi'
  | 'kasia'
  | 'fares'
  | 'zoro'
  | 'ahmed_youssef';

export type SpeakerId = CharacterId | 'shalban' | 'security';

export type ShalbanStance = 'follow' | 'stay_back' | 'cover_back';

export type ShalbanCommand =
  | 'stay_back'
  | 'cover_back'
  | 'draw_points'
  | 'use_ability';

export type CharacterExpression =
  | 'normal'
  | 'panicked'
  | 'emotional'
  | 'goofy'
  | 'serious';

export type CharacterBarkEvent =
  | 'out_of_ammo'
  | 'heavy_damage'
  | 'high_jump'
  | 'wave_start'
  | 'ability'
  | 'low_hp'
  | 'power_on'
  | 'box_pull'
  | 'horde_clear';

export interface CharacterSpec {
  id: CharacterId;
  nameAr: string;
  roleAr: string;
  appearanceAr: string;
  abilityNameAr: string;
  abilityType: 'passive' | 'active';
  sleeveColor: string;
  gloveColor: string;
  accentColor: string;
  hairColor: string;
  skinColor: string;
  outfitColor: string;
}

export interface CharacterProgress {
  level: number; // 1..30
  xp: number;
}

export interface CharacterRosterState {
  selected: CharacterId;
  freeXp: number;
  progress: Record<CharacterId, CharacterProgress>;
}

export type GraphicsPresetId = 'low' | 'medium' | 'high';

export interface GraphicsSettings {
  preset: GraphicsPresetId;
  shadows: boolean;
  resolutionScale: number; // 0.75 (Performance), 1.0 (Balanced), 1.35 (High)
  effectsLevel: GraphicsPresetId; // Controls particle/smoke/decal density
  viewDistance: number; // Fog far distance (46 / 58 / 74)
  maxRagdolls: number; // 3 / 6 / 8
}

export type HudControlId =
  | 'fireLeft'
  | 'fireRight'
  | 'joystick'
  | 'jump'
  | 'crouchSlide'
  | 'aim'
  | 'cycleScope'
  | 'bipod'
  | 'reload'
  | 'peekLeft'
  | 'peekRight'
  | 'prone'
  | 'heal'
  | 'healthBar'
  | 'grenade'
  | 'ability'
  | 'kick'
  | 'weaponSlots'
  | 'minimap'
  | 'prompt';

export interface HudControlOverride {
  x: number; // px offset from default left
  y: number; // px offset from default top
  scale: number; // 0.6..1.5
  opacity: number; // 0.25..1.0
  visible: boolean;
}

export interface HudSettings {
  hudScale: number; // 0.75..1.25
  controlsScale: number; // 0.8..1.25
  hudOpacity: number; // 0.45..1.0
  crosshairScale: number; // 0.7..1.4
  minimapOffsetX: number; // px offset from top-left
  minimapOffsetY: number; // px offset from top
  hudBarOffsetX: number; // px offset from top-right (negative moves left)
  hudBarOffsetY: number; // px offset from top
  leftClawOffsetX: number; // px offset for left-claw fire/peek/prone cluster
  leftClawOffsetY: number; // px offset for left-claw fire/peek/prone cluster
  midRightOffsetX: number; // px offset for mid-right ADS/reload cluster
  midRightOffsetY: number; // px offset for mid-right ADS/reload cluster
  leftStickOffsetX: number; // px offset from left-8 (32px)
  leftStickOffsetY: number; // px offset from bottom (24px)
  rightButtonsOffsetX: number; // px offset from right-8 (32px)
  rightButtonsOffsetY: number; // px offset from bottom (24px)
  vitalsOffsetX: number; // px offset from bottom-center health/medkit/frag dock
  vitalsOffsetY: number; // px offset upward from bottom
  promptOffsetX: number; // px offset from bottom-center
  promptOffsetY: number; // px offset upward from bottom
  showRecStamp: boolean;
  showCrosshair: boolean;
  buttonOverrides: Partial<Record<HudControlId, HudControlOverride>>;
}

export interface MagicPerkSpec {
  id: MagicPerkId;
  nameAr: string;
  shortAr: string;
  descAr: string;
  color: string;
}

export interface StockSpec {
  id: StockId;
  nameAr: string;
  benefitAr: string;
  recoilMult: number;
  spreadMult: number;
  speedMult: number;
  adsSpeedMult: number;
  reloadSpeedMult: number;
  weightDelta: number;
}

export interface ScopeSpec {
  id: ScopeId;
  nameAr: string;
  shortAr: string;
  benefitAr: string;
  adsFov: number;
  adsSpreadMult: number;
  hipSpreadMult?: number;
  adsSpeedMult: number;
  reticleColor: string;
}

export type ConcreteTier = 0 | 1 | 2 | 3;

export interface ConcreteUpgradeSpec {
  level: ConcreteTier;
  nameAr: string;
  shortAr: string;
  benefitAr: string;
  damageBonus: number;
  recoilMult: number;
  impulseBonus: number;
  magBonus: number;
}

export interface WeaponCustomization {
  stock: StockId;
  scope: ScopeId;
  concreteLevel?: ConcreteTier;
}

export interface ArmoryLoadout {
  customizations: Record<WeaponId, WeaponCustomization>;
}

export interface WeaponSpec {
  id: WeaponId;
  nameAr: string;
  shortAr: string;
  category: WeaponCategory;
  descAr: string;
  inscriptionAr?: string;
  partsAr?: ReadonlyArray<{partAr: string; detailAr: string}>;
  isMelee?: boolean;
  isDualWield?: boolean;
  isPremiumReward?: boolean;
  isHardcoreReward?: boolean;
  isRareBoxDrop?: boolean;
  boxRarityLabelAr?: string;
  noAds?: boolean;
  progressiveRecoil?: boolean;
  damage: number;
  fireRate: number;
  pellets: number;
  spread: number;
  adsSpreadMult: number;
  adsFov: number;
  opticMountY: number; // exact local Y of optic rail for realistic look-through ADS alignment
  recoilKick: number;
  playerPushback: number;
  impulse: number;
  weight: number;
  speedMult: number;
  turnMult: number;
  magSize: number;
  reloadTime: number;
  range: number;
  explosiveRadius?: number;
  piercing?: boolean;
  burstCount?: number;
  color: string;
  accentColor: string;
  sfx: 'gun' | 'laser' | 'explosion' | 'melee';
}

export type ZombieArchetype =
  | 'walker'
  | 'runner'
  | 'brute'
  | 'bloater'
  | 'spider'
  | 'dragon';

export type HitZone =
  | 'head'
  | 'torso'
  | 'leftArm'
  | 'rightArm'
  | 'leftLeg'
  | 'rightLeg';

export interface DetachedPartsState {
  headGear: boolean;
  leftArm: boolean;
  rightArm: boolean;
  leftLeg: boolean;
  rightLeg: boolean;
}

export interface WindowBreachSpec {
  id: string;
  zone: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  floor: 1 | 2 | 3;
  wallPos: Position3D;
  rotationY: number;
  /** Farther exterior yard spawn so player sees zombies approaching through the open window! */
  yardPos: Position3D;
  /** Position directly outside the window sill where zombies tear planks. */
  outerPos: Position3D;
  /** Landing position inside the room right after climbing in. */
  innerPos: Position3D;
}

export interface ZombieEntity {
  id: number;
  archetype: ZombieArchetype;
  windowId: string;
  floor: 1 | 2 | 3;
  spawnPos: Position3D;
  yardPos: Position3D;
  windowOuterPos: Position3D;
  windowInnerPos: Position3D;
  windowRotY: number;
  /** True when spawned directly inside the building (e.g. spiders/dragon bursting from a defeated bloater). */
  spawnDirectlyInside?: boolean;
  maxHp: number;
  speed: number;
  damage: number;
  mass: number;
  scale: number;
  skinColor: string;
  clothesColor: string;
  pantsColor: string;
  eyeColor: string;
  points: number;
}

export interface RagdollEntity {
  id: number;
  position: Position3D;
  rotY: number;
  scale: number;
  skinColor: string;
  clothesColor: string;
  pantsColor: string;
  impulse: Vec3;
  hitZone: HitZone;
  detached: DetachedPartsState;
  spin: Vec3;
  createdAt: number;
  isPlayer?: boolean;
  backWeaponId?: WeaponId | null;
  /** True only for explosive shockwaves like Sisi's Wrath slam so bodies launch airborne! */
  allowAirborneLaunch?: boolean;
}

export interface PhysicsPropSpec {
  id: string;
  kind: 'crate' | 'barrel' | 'explosive';
  position: Position3D;
  zone: 0 | 1 | 2 | 3 | 5 | 6;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  shieldHp: number;
  maxShieldHp: number;
  boostEnergy: number; // 0..100 tactical boost/energy bar
  medkits: number;
  maxMedkits: number;
  isRegenerating: boolean;
  points: number;
  wave: number;
  zombiesRemaining: number;
  activeSlot: 0 | 1;
  slot1Id: WeaponId;
  slot1Ammo: number;
  slot1Reserve: number;
  slot1MaxAmmo: number;
  slot1UpgradeLevel: number;
  slot2Id: WeaponId | null;
  slot2Ammo: number;
  slot2Reserve: number;
  slot2MaxAmmo: number;
  slot2UpgradeLevel: number;
  weaponId: WeaponId;
  weaponUpgradeLevel: number;
  hardcoreKills: number;
  grozaUnlocked: boolean;
  isMelee: boolean;
  activeScope: ScopeId;
  ammo: number;
  reserveAmmo: number;
  maxAmmo: number;
  grenades: number;
  maxGrenades: number;
  reloading: boolean;
  reloadStageAr: string | null;
  swapping: boolean;
  isAiming: boolean;
  adsAlpha: number;
  isSprinting: boolean;
  isCrouching: boolean;
  isProne: boolean;
  isSliding: boolean;
  bipodDeployed: boolean;
  canDeployBipod: boolean;
  bipodArcRatio: number; // -1..1 position within the 180-degree deployed bipod arc
  barrelHeat: number; // 0..1 visible barrel glow heat after 50 rounds on MJ3
  mj3RoundsFired: number; // sustained rounds counter toward 50-round barrel heat threshold
  mj3OverheatLockSec: number; // >0 while MJ3 firing is paused (random 2.0–3.0s) after overheating at 50 rounds
  peekState: -1 | 0 | 1; // -1 = peek left, 0 = center, 1 = peek right
  canDoubleJump: boolean;
  kickCooldownRatio: number;
  ownedPerks: MagicPerkId[];
  stealthActiveSec: number;
  stealthCooldownSec: number;
  thornCharges: number;
  thornCooldownSec: number;
  reviveReady: boolean;
  mysteryRolling: boolean;
  mysteryOffer: {
    weaponId: WeaponId;
    timeLeft: number;
  } | null;
  voiceLine: {
    characterId: SpeakerId;
    speakerAr: string;
    textAr: string;
    accentColor: string;
    expression?: CharacterExpression;
    timeLeft?: number;
    duration?: number;
  } | null;
  powerOn: boolean;
  activeBoxRoomAr: string;
  boxRadarPos: {rx: number; rz: number} | null;
  powerRadarPos: {rx: number; rz: number} | null;
  companionRadarPos: {rx: number; rz: number} | null;
  upgradeMachineRadarPos: {rx: number; rz: number} | null;
  nearbyPrompt: {
    type:
      | 'box'
      | 'magic'
      | 'power'
      | 'upgrade_machine'
      | 'window'
      | 'wall_weapon'
      | 'companion_talk'
      | 'solar_piece'
      | 'solar_mechanism'
      | DoorId;
    labelAr: string;
    cost: number;
    canAfford: boolean;
    requiresPower?: boolean;
    windowId?: string;
    boards?: number;
    wallWeaponId?: string;
    wallAmmoOnly?: boolean;
    upgradeLevel?: number;
    maxUpgradeLevel?: number;
  } | null;
  doublePointsSec: number;
  instaKillSec: number;
  kaboomFlash: number;
  toastAr: string | null;
  damageFlash: number;
  damageDirAngleDeg: number;
  damageDirAlpha: number;
  radarBlips: Array<{rx: number; rz: number; isBrute: boolean}>;
  playerFloor: 1 | 2 | 3;
  roomNameAr: string;
  crosshairSpread: number;
  hitMarker: number;
  hitMarkerHead: boolean;
  pointerLocked: boolean;
  elapsedSec: number;
  characterId: CharacterId;
  characterLevel: number;
  characterXp: number;
  characterXpNeeded: number;
  abilityActiveSec: number;
  abilityCooldownSec: number;
  allyActiveSec: number;
  mindControlAlpha: number;
  zoroHoverAlpha: number;
  zoroScaryVariant: number | null;
  ahmedSpinStep: 0 | 1 | 2 | 3;
  shalbanTransferFlash: number;
  shalbanStance: ShalbanStance;
  shalbanAbilityActiveSec: number;
  shalbanAbilityCooldownSec: number;
  shalbanBoostSec: number;
  shalbanAbilityDisabled: boolean;
  difficulty: DifficultyId;
  maxMagicPerks: number;
  maxJumps: 1 | 2;
  arenaAiFrozen: boolean;
  arenaFps: number;
  gameMode: GameMode;
  campaignChapter: CampaignChapter;
  campaignStage: 1 | 2 | 3;
  campaignSubStage: 'corridor' | 'lounge' | 'theater' | 'garden' | 'highway';
  campaignObjectiveAr: string | null;
  campaignDifficultyAr: string | null;
  campaignRadarTarget: {rx: number; rz: number} | null;
  solarPieceCollected: boolean;
  solarDoorUnlocked: boolean;
  solarRadarPos: {rx: number; rz: number} | null;
  sisiRadarPos: {rx: number; rz: number} | null;
  sisiDistanceM: number | null;
  highwaySpeedKmh: number;
  highwayProgressPct: number;
  highwayCarsRemaining: number;
  campaignCutsceneActive: boolean;
  campaignCutsceneKind: 'intro' | 'ending' | 'stage2_intro' | null;
  campaignCutsceneStep: number;
  campaignCutsceneSpeakerId: SpeakerId | null;
  campaignCutsceneSpeakerAr: string | null;
  campaignCutsceneTextAr: string | null;
  campaignCutsceneTextEn: string | null;
  campaignShowToBeContinued: boolean;
}
