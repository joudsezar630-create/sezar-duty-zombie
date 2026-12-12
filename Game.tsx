import {Canvas, useFrame, useThree} from '@react-three/fiber';
import {
  CapsuleCollider,
  Physics,
  type RapierRigidBody,
  RigidBody,
} from '@react-three/rapier';
import type {MutableRefObject} from 'react';
import React, {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import {CampaignTheaterEnvironment} from './components/CampaignTheaterMap';
import {FacilityEnvironment} from './components/EnvironmentMap';
import {ForestManorEnvironment} from './components/ForestManorMap';
import {HighwayChaseScene} from './components/HighwayChaseScene';
import {SezarArenaEnvironment} from './components/SezarArenaMap';
import {
  ActiveGrenade3D,
  AhmedRedUmbrella3D,
  AllyCompanion3D,
  type ArmoryOrbitState,
  ArmoryShowcase3D,
  ArticulatedRagdoll,
  type BodyCamWeaponAnimState,
  BodyCamWeaponRig,
  CampaignSezarCutscene3D,
  type CampaignSezarCutsceneAnimState,
  DemonicBlackAura3D,
  DragonVisual,
  GoofyCompanion3D,
  type GoofyCompanionAnimState,
  MechanicalExplosion3D,
  ShalbanYellowAuraFlight3D,
  type SisiCampaignCutsceneState,
  SpiderVisual,
  WrathShockwave3D,
  type ZombieAnimState,
  ZombieVisual,
} from './components/RagdollAndWeapons';
import {
  AHMED_YOUSSEF_COOLDOWN_SEC,
  AHMED_YOUSSEF_DECISIVE_LINES,
  AHMED_YOUSSEF_JOKE_LINES,
  AHMED_YOUSSEF_SHALBAN_SCOLD_LINES,
  AHMED_YOUSSEF_SPIN_DURATION_SEC,
  CAMPAIGN_ENDING_BEATS,
  CAMPAIGN_ENDING_DURATION_SEC,
  CAMPAIGN_INTRO_BEATS,
  CAMPAIGN_INTRO_DURATION_SEC,
  CAMPAIGN_LOUNGE_WAVE,
  CAMPAIGN_MAP_LOCATIONS,
  CAMPAIGN_STAGES,
  CAMPAIGN_ZOMBIE_WINDOWS,
  CHARACTER_BARKS,
  CHARACTERS,
  CONCRETE_UPGRADES,
  DIFFICULTIES,
  getAhmedUmbrellaDamage,
  getAhmedUmbrellaRadius,
  getCaesarHealBonusPct,
  getConfig,
  getEffectiveWeaponMagSize,
  getFaresCooldown,
  getFaresDurationSec,
  getFaresReductionPct,
  getGrozaConcreteDamageBonus,
  getInitialReserveAmmo,
  getKasiaDurationSec,
  getSisiCooldown,
  getSisiRadius,
  getWeaponCaliber,
  getWeaponCarryZone,
  getWeaponSwapPhaseDuration,
  getXpForNextLevel,
  getZoroDurationSec,
  GOOFY_COMPANION,
  HARDCORE_GROZA_KILLS_REQ,
  isConcreteUpgradeableWeapon,
  KASIA_COOLDOWN_SEC,
  MAGIC_PERK_IDS,
  MAGIC_PERKS,
  MAP_LOCATIONS,
  MAPS,
  MAX_AMMO_DROP_PROB,
  MAX_WEAPON_UPGRADES,
  MJ3_HEAT_THRESHOLD_ROUNDS,
  POWERUP_DROP_META,
  RARE_POWERUP_DROP_PROB,
  SCOPE_IDS,
  SCOPE_OPTIONS,
  SHALBAN_ABILITY_COOLDOWN_SEC,
  SHALBAN_ABILITY_DURATION_SEC,
  SHALBAN_DELIVERY_INTERVAL_SEC,
  SHALBAN_POINTS_PULL_COST,
  SISI_FIRST_SPIDER_LINE,
  STOCK_OPTIONS,
  THIRD_PERSON_BARKS,
  WEAPON_IDS,
  WEAPON_UPGRADE_COLORS,
  WEAPON_UPGRADE_COST,
  WEAPON_UPGRADE_POWER_MULT,
  WEAPON_UPGRADE_TIER_LABELS_AR,
  WEAPONS,
  ZORO_COOLDOWN_SEC,
  ZORO_SCARY_FORMS,
} from './constants';
import {InputSnapshot, useInput} from './input';
import {approach, shapeStick, type TouchState} from './TouchControls';
import type {
  ArenaCommand,
  ArmoryLoadout,
  CharacterBarkEvent,
  CharacterExpression,
  CharacterId,
  ConcreteTier,
  DifficultyId,
  DoorId,
  GameMode,
  GraphicsSettings,
  HitZone,
  HudSnapshot,
  MagicPerkId,
  MapId,
  PhysicsPropSpec,
  PowerupDropEntity,
  PowerupDropKind,
  RagdollEntity,
  ScopeId,
  ShalbanCommand,
  ShalbanStance,
  SpeakerId,
  StockId,
  WeaponId,
  ZombieArchetype,
  ZombieEntity,
} from './types';
import {isBodyAlive, toVec3} from './utils';
import {gameAudio, GameState, usePageVisibility} from './utils/helper';

declare interface PlaygroundWindow extends Window {
  __PLAYGROUND_RENDER_ON_CAPTURE__?: boolean;
  __PLAYGROUND_WRAP_WEBGL_RENDERER__?: unknown;
}

const _sunFocus = new THREE.Vector3();
const _sunForward = new THREE.Vector3();
const _muzzleLocal = new THREE.Vector3();
const _muzzleWorld = new THREE.Vector3();
const _ejectLocal = new THREE.Vector3();
const _ejectWorld = new THREE.Vector3();
const _ejectVel = new THREE.Vector3();
const _deathCamPos = new THREE.Vector3();
const _deathLookAt = new THREE.Vector3();
const _dummyObj = new THREE.Object3D();
const _tmpColor = new THREE.Color();
const _spiderUp = new THREE.Vector3();
const _spiderBack = new THREE.Vector3();
const _spiderRight = new THREE.Vector3();
const _spiderBasis = new THREE.Matrix4();
const _spiderQuat = new THREE.Quaternion();
// Pre-allocated zero-GC scratch pools for 60Hz Zombie AI (zero per-frame heap churn!)
const _windowSillOwner: Record<string, number> = {};
const _windowQueueCounts: Record<string, number> = {};
const _indoorPosPool: Array<{id: number; x: number; y: number; z: number}> = [];
const _thornKillPool: Array<{id: number; ix: number; iz: number}> = [];
const _mcKillPool: Array<{id: number; ix: number; iz: number}> = [];
const _mcKilledSet = new Set<number>();

interface SpiderEnclosure {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  floorY: number;
  ceilY: number | null;
  wallTopY: number;
}

/**
 * Returns the exact climbable wall planes & ceiling height for a spider's current room,
 * corridor, theater hall, or outdoor rose garden enclosure across all 3 maps!
 */
function getSpiderEnclosure(
  x: number,
  y: number,
  z: number,
  mapId: MapId,
): SpiderEnclosure {
  if (mapId === 'sezar_arena') {
    return {
      minX: -27.4,
      maxX: 27.4,
      minZ: -27.4,
      maxZ: 27.4,
      floorY: 0.0,
      ceilY: null,
      wallTopY: 4.5,
    };
  }
  if (mapId === 'campaign_theater') {
    if (y >= 2.6) {
      if (z >= 12.6) {
        if (x < -11) {
          return {minX: -21.65, maxX: -11.25, minZ: 12.75, maxZ: 19.65, floorY: 4.0, ceilY: 7.92, wallTopY: 7.92};
        }
        if (x < 0) {
          return {minX: -10.75, maxX: -0.25, minZ: 12.75, maxZ: 19.65, floorY: 4.0, ceilY: 7.92, wallTopY: 7.92};
        }
        if (x < 11) {
          return {minX: 0.25, maxX: 10.75, minZ: 12.75, maxZ: 19.65, floorY: 4.0, ceilY: 7.92, wallTopY: 7.92};
        }
        return {minX: 11.25, maxX: 21.65, minZ: 12.75, maxZ: 19.65, floorY: 4.0, ceilY: 7.92, wallTopY: 7.92};
      }
      if (x < -11) {
        return {minX: -21.65, maxX: -11.25, minZ: 6.35, maxZ: 12.25, floorY: 4.0, ceilY: 7.92, wallTopY: 7.92};
      }
      return {minX: -10.75, maxX: 21.65, minZ: 6.35, maxZ: 12.25, floorY: 4.0, ceilY: 7.92, wallTopY: 7.92};
    }
    if (z < -18.0) {
      // Outdoor Rose Garden: climbable perimeter stone walls (up to 3.35m) with open sky (ceilY = null)
      return {minX: -23.6, maxX: 23.6, minZ: -45.45, maxZ: -18.35, floorY: 0.0, ceilY: null, wallTopY: 3.35};
    }
    // Massive Main Theater Hall (44m wide, 11.45m high ceiling!)
    return {minX: -21.6, maxX: 21.6, minZ: -17.6, maxZ: 5.6, floorY: 0.0, ceilY: 11.42, wallTopY: 11.42};
  }

  if (mapId === 'forest_manor') {
    if (y >= 6.8) {
      return x >= 2.0
        ? {minX: 2.35, maxX: 13.6, minZ: -11.6, maxZ: 11.6, floorY: 8.0, ceilY: 11.82, wallTopY: 11.82}
        : {minX: -13.6, maxX: 1.65, minZ: -11.6, maxZ: 11.6, floorY: 8.0, ceilY: 11.82, wallTopY: 11.82};
    }
    if (y >= 2.8) {
      return x >= 2.0
        ? {minX: 2.35, maxX: 13.6, minZ: -11.6, maxZ: 11.6, floorY: 4.0, ceilY: 7.82, wallTopY: 7.82}
        : {minX: -13.6, maxX: 1.65, minZ: -11.6, maxZ: 11.6, floorY: 4.0, ceilY: 7.82, wallTopY: 7.82};
    }
    return z >= 0
      ? {minX: -13.6, maxX: 13.6, minZ: 0.35, maxZ: 11.6, floorY: 0.0, ceilY: 3.82, wallTopY: 3.82}
      : {minX: -13.6, maxX: 9.25, minZ: -11.6, maxZ: -0.35, floorY: 0.0, ceilY: 3.82, wallTopY: 3.82};
  }

  // Industrial Warehouse (6 Rooms + 2nd Floor)
  if (y >= 2.8) {
    return {minX: -19.5, maxX: 25.5, minZ: -21.5, maxZ: -8.5, floorY: 4.0, ceilY: 8.1, wallTopY: 8.1};
  }
  if (x < -20.0) {
    return {minX: -33.6, maxX: -20.35, minZ: -17.6, maxZ: 3.6, floorY: 0.0, ceilY: 3.85, wallTopY: 3.85};
  }
  if (z < -22.0) {
    return {minX: -5.6, maxX: 9.6, minZ: -35.6, maxZ: -22.35, floorY: 0.0, ceilY: 3.85, wallTopY: 3.85};
  }
  if (z < 6.0) {
    return {minX: -19.6, maxX: 25.6, minZ: -21.6, maxZ: 5.6, floorY: 0.0, ceilY: 8.35, wallTopY: 8.35};
  }
  if (x < -4.0) {
    return {minX: -19.6, maxX: -4.35, minZ: 6.35, maxZ: 21.6, floorY: 0.0, ceilY: 3.85, wallTopY: 3.85};
  }
  if (x < 12.0) {
    return {minX: -3.65, maxX: 11.65, minZ: 6.35, maxZ: 21.6, floorY: 0.0, ceilY: 3.85, wallTopY: 3.85};
  }
  return {minX: 12.35, maxX: 25.6, minZ: 6.35, maxZ: 21.6, floorY: 0.0, ceilY: 3.85, wallTopY: 3.85};
}

// Structural columns & shelf centers used for #11 (low crouch) and #12 (wall/pillar bracing)
const STRUCTURAL_COLUMNS: ReadonlyArray<readonly [number, number]> = [
  [-19.4, 6.4],
  [-4.0, 6.4],
  [12.0, 6.4],
  [25.4, 6.4],
  [-5.0, -10.2],
  [12.0, -10.2],
];

const WAREHOUSE_SHELVES: ReadonlyArray<readonly [number, number]> = [
  [-12.5, -4.5],
  [16.5, -2.0],
  [7.0, -16.5],
];

const FOREST_COLUMNS: ReadonlyArray<readonly [number, number]> = [
  [-6.5, 0],
  [6.5, 0],
  [-6.5, -6.5],
  [6.5, 6.5],
];

/** Detects if a leg-injured zombie is within bracing distance of a wall or structural pillar (#12). */
function detectWallOrPillarSide(
  x: number,
  z: number,
  rotY: number,
  mapId: MapId,
): -1 | 0 | 1 {
  const cosR = Math.cos(rotY);
  const sinR = Math.sin(rotY);
  let bestDist = 1.48;
  let bestSide: -1 | 0 | 1 = 0;

  const testSurface = (sx: number, sz: number) => {
    const dx = sx - x;
    const dz = sz - z;
    const d = Math.hypot(dx, dz);
    if (d < bestDist && d > 0.05) {
      // Zombie right vector (+X local) in world space is (cosR, -sinR)
      const localRight = dx * cosR - dz * sinR;
      if (Math.abs(localRight) > 0.15) {
        bestDist = d;
        bestSide = localRight > 0 ? 1 : -1;
      }
    }
  };

  if (mapId === 'sezar_arena') {
    testSurface(-28, z);
    testSurface(28, z);
    testSurface(x, -28);
    testSurface(x, 28);
    return bestSide;
  }

  if (mapId === 'campaign_theater') {
    testSurface(-22, z);
    testSurface(22, z);
    testSurface(-24, z);
    testSurface(24, z);
    testSurface(-11, z);
    testSurface(0, z);
    testSurface(11, z);
    testSurface(x, 20);
    testSurface(x, 12.5);
    testSurface(x, 6);
    testSurface(x, -18);
    testSurface(x, -46);
    return bestSide;
  }

  if (mapId === 'forest_manor') {
    for (let i = 0; i < FOREST_COLUMNS.length; i++) {
      testSurface(FOREST_COLUMNS[i][0], FOREST_COLUMNS[i][1]);
    }
    testSurface(-14, z);
    testSurface(14, z);
    testSurface(2, z);
    testSurface(9.6, z);
    testSurface(-9.6, z);
    testSurface(x, 0);
    testSurface(x, 12);
    testSurface(x, -12);
    return bestSide;
  }

  for (let i = 0; i < STRUCTURAL_COLUMNS.length; i++) {
    testSurface(STRUCTURAL_COLUMNS[i][0], STRUCTURAL_COLUMNS[i][1]);
  }
  testSurface(-20, z);
  testSurface(26, z);
  testSurface(-4, z);
  testSurface(12, z);
  testSurface(x, 6);
  testSurface(x, 22);
  testSurface(x, -22);

  return bestSide;
}

/** Detects low-clearance openings, doorways, under-stair overhangs, or shelf edges (#11). */
function isUnderLowObstacle(
  x: number,
  y: number,
  z: number,
  mapId: MapId,
): boolean {
  const mapDoors = MAPS[mapId].doors;
  for (let i = 0; i < mapDoors.length; i++) {
    const d = mapDoors[i];
    if (
      Math.abs(y - d.position[1]) < 1.5 &&
      Math.hypot(x - d.position[0], z - d.position[2]) < 1.75
    ) {
      return true;
    }
  }
  if (mapId === 'warehouse') {
    if (y < 2.2 && x > 20.2 && z < 2.2 && z > -9.6) return true;
    for (let i = 0; i < WAREHOUSE_SHELVES.length; i++) {
      const sh = WAREHOUSE_SHELVES[i];
      if (y < 2.0 && Math.hypot(x - sh[0], z - sh[1]) < 2.35) {
        return true;
      }
    }
  }
  return false;
}

function getFloorForY(y: number, mapId: MapId): 1 | 2 | 3 {
  if (mapId === 'forest_manor' && y >= 6.6) return 3;
  if (y >= 2.6) return 2;
  return 1;
}

const SUN_FOCUS_DISTANCE = 10;
const SUN_OFFSET: readonly [number, number, number] = [10, 26, 14];
const SUN_SHADOW_EXTENT = 24;
const MAX_RAGDOLLS = 6;
const MAX_PARTICLES = 135;
const MAX_TRACERS = 24;
const MAX_CASINGS = 36;
const MAX_SMOKE = 56;
const MAX_IMPACTS = 28;
const MAX_DECALS = 36;
const MAX_GRENADES = 4;
const MAX_WINDOW_BOARDS = 5;

interface PoolImpact {
  active: boolean;
  x: number;
  y: number;
  z: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface PoolSplatterDecal {
  active: boolean;
  x: number;
  y: number;
  z: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  sizeX: number;
  sizeZ: number;
  life: number;
  maxLife: number;
}

interface PoolSmoke {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  startSize: number;
  endSize: number;
  rot: number;
}

interface PoolParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface PoolTracer {
  active: boolean;
  x1: number;
  y1: number;
  z1: number;
  x2: number;
  y2: number;
  z2: number;
  life: number;
  maxLife: number;
  color: string;
}

interface PoolCasing {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  life: number;
  color: string;
  kind: 'brass' | 'shell' | 'mag' | 'armor';
}

interface ZombieRuntime {
  spec: ZombieEntity;
  body: RapierRigidBody | null;
  group: THREE.Group | null;
  hp: number;
  rotY: number;
  approachProgress: number; // 0..1 walking across the exterior yard toward the window!
  attackCooldown: number;
  attackHitApplied: boolean;
  tearTimer: number;
  groanTimer: number;
  curVx: number;
  curVz: number;
  steerX: number;
  steerZ: number;
  smoothSepX: number;
  smoothSepZ: number;
  smoothMoveRatio: number;
  cachedUnderLow: boolean;
  cachedWallLean: -1 | 0 | 1;
  knockVx: number;
  knockVz: number;
  hitSlowTimer: number;
  hitSlowFactor: number;
  wasAirborne: boolean;
  airFallSpeed: number;
  splinterEmitted: boolean;
  // Rich 20-interaction AI & window choreography timers
  windowTimer: number;
  windowFallCount: number;
  windowDuckCd: number;
  windowLateralOffset: number;
  roarCooldown: number;
  noiseReactedAt: number;
  shoveCooldown: number;
  legInjuredTimer: number;
  fallThudPlayed: boolean;
  // Spider 3D Wall & Ceiling Climbing Runtime State (zero-GC pre-allocated vectors!)
  spiderSurface: 'floor' | 'wall' | 'ceiling' | 'drop';
  spiderWallAxis: 'minX' | 'maxX' | 'minZ' | 'maxZ' | null;
  spiderTargetWallAxis: 'minX' | 'maxX' | 'minZ' | 'maxZ' | null;
  spiderSeekWall: boolean;
  spiderClimbTimer: number;
  spiderDropVy: number;
  spiderPos: THREE.Vector3;
  spiderNormal: THREE.Vector3;
  spiderCurNormal: THREE.Vector3;
  spiderForward: THREE.Vector3;
  anim: ZombieAnimState;
}

interface PropRuntime {
  id: string;
  kind: PhysicsPropSpec['kind'];
  body: RapierRigidBody | null;
  hp: number;
  exploded: boolean;
}

export interface SlotRequest {
  seq: number;
  target: 'toggle' | 0 | 1;
}

export interface HudActionQueue {
  aimToggle: number;
  reload: number;
  interact: number;
  kick: number;
  crouchSlide: number;
  jump: number;
  ability: number;
  grenade: number;
  heal: number;
  prone: number;
  peekLeft: number;
  peekRight: number;
  bipodToggle: number;
  cycleScope: number;
  talkCompanion: number;
  skipCutscene: number;
  shalbanCommand: ShalbanCommand | null;
  arenaCommand: ArenaCommand | null;
  mysteryDecision: 'none' | 'accept' | 'decline';
}

function createInitialWindowBoards(mapId: MapId): Record<string, number> {
  const map: Record<string, number> = {};
  for (const w of MAPS[mapId].windows) {
    map[w.id] = 2;
  }
  return map;
}

function createInitialDoors(): Record<DoorId, boolean> {
  return {
    door1: false,
    door2: false,
    door3: false,
    door4: false,
    door5: false,
    door6: false,
    door7: false,
    door8: false,
  };
}

function getRoomNameAr(
  x: number,
  y: number,
  z: number,
  mapId: MapId,
): string {
  if (mapId === 'sezar_arena') {
    return 'ساحة سيزار • Sezar Arena';
  }
  if (mapId === 'campaign_theater') {
    if (y >= 2.6) {
      if (z >= 12.2) {
        if (x < -11) return 'الطابق ٢ — الغرفة الفندقية ١ • Room 1';
        if (x < 0) return 'الطابق ٢ — الغرفة الفندقية ٢ • Room 2';
        if (x < 11) return 'الطابق ٢ — الغرفة الفندقية ٣ • Room 3';
        return 'الطابق ٢ — الغرفة الفندقية ٤ • Room 4';
      }
      if (x < -11) return 'الطابق ٢ — صالة المسرح العلوية • Upper 2F Lounge';
      return 'الطابق ٢ — الممر الطويل • Long Corridor';
    }
    if (z < -18) return 'حديقة الورود الخارجية • Rose Garden';
    if (z < -11) return 'خشبة المسرح الكبير • Grand Stage';
    return 'قاعة المسرح الكبير • Massive Theater';
  }
  if (mapId === 'forest_manor') {
    if (y >= 6.8) {
      return x >= 2.0 ? 'الطابق ٣ — الخزنة المحصّنة' : 'الطابق ٣ — المرصد الغربي';
    }
    if (y >= 2.8) {
      return x >= 2.0 ? 'الطابق ٢ — الرواق الشرقي' : 'الطابق ٢ — المكتب الغربي';
    }
    return z >= 0 ? 'الطابق ١ — البهو الأرضي' : 'الطابق ١ — القاعة الشمالية';
  }
  if (y >= 2.8) {
    if (x >= 12) return 'الطابق ٢ — الممر الشرقي';
    if (x >= -5) return 'الطابق ٢ — شرفة المراقبة';
    return 'الطابق ٢ — الخزنة العلوية';
  }
  if (x < -20 && z < 4.5) return 'محطة الطاقة (غرفة ٥)';
  if (z < -22) return 'الغرفة السادسة المحصّنة';
  if (z < 6) return 'المستودع الرئيسي (غرفة ٤)';
  if (x < -4) return 'غرفة التحكم (غرفة ١)';
  if (x < 12) return 'المختبر الطبي (غرفة ٢)';
  return 'غرفة المولدات (غرفة ٣)';
}

function getZoneForPoint(
  x: number,
  y: number,
  z: number,
  mapId: MapId,
): 0 | 1 | 2 | 3 | 4 | 5 | 6 {
  if (mapId === 'sezar_arena') {
    return 0;
  }
  if (mapId === 'campaign_theater') {
    if (y >= 2.6) return x < -11 ? 1 : 0; // Zone 0 = Long Corridor + Rooms 2-4, Zone 1 = Connected Upper Lounge + Room 1
    if (z < -18) return 5; // Outdoor Rose Garden (Final Stage)
    return 2; // Massive Main Theater Auditorium
  }
  if (mapId === 'forest_manor') {
    if (y >= 6.8) {
      return x >= 2.0 ? 6 : 5;
    }
    if (y >= 2.8) {
      return x >= 2.0 ? 3 : 4;
    }
    return z >= 0 ? 0 : 2;
  }
  if (y >= 2.8) {
    if (x < -5) return 4;
    return 3;
  }
  if (x < -20 && z < 4.5) return 5;
  if (z < -22) return 6;
  if (z < 6) return 2;
  if (x < -4) return 0;
  return 1;
}

function raycastFacility3D(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  maxDist: number,
  doorsOpen: Record<DoorId, boolean>,
  mapId: MapId,
  windowsBlockBullets = false,
): number {
  let best = maxDist;
  const ceilingY = MAPS[mapId].ceilingY;

  if (dy < -1e-4) {
    const tFloor = (0.02 - oy) / dy;
    if (tFloor > 0.05 && tFloor < best) best = tFloor;
  } else if (dy > 1e-4) {
    const tCeil = (ceilingY - oy) / dy;
    if (tCeil > 0.05 && tCeil < best) best = tCeil;
  }

  const isInCampaignWindowAperture = (
    hx: number,
    hy: number,
    hz: number,
  ): boolean => {
    for (let i = 0; i < CAMPAIGN_ZOMBIE_WINDOWS.length; i++) {
      const w = CAMPAIGN_ZOMBIE_WINDOWS[i];
      const baseY = w.wallPos[1];
      if (hy < baseY + 0.85 || hy > baseY + 2.85) continue;
      if (
        Math.abs(hx - w.wallPos[0]) <= 1.45 &&
        Math.abs(hz - w.wallPos[2]) <= 1.45
      ) {
        return true;
      }
    }
    return false;
  };

  const testWallAABB = (
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    minY = 0,
    maxY = 4.0,
    allowWindowPass = false,
  ) => {
    let tmin = 0;
    let tmax = best;
    if (Math.abs(dx) < 1e-6) {
      if (ox < minX || ox > maxX) return;
    } else {
      const inv = 1 / dx;
      let t1 = (minX - ox) * inv;
      let t2 = (maxX - ox) * inv;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return;
    }
    if (Math.abs(dz) < 1e-6) {
      if (oz < minZ || oz > maxZ) return;
    } else {
      const inv = 1 / dz;
      let t1 = (minZ - oz) * inv;
      let t2 = (maxZ - oz) * inv;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return;
    }
    if (tmin > 0.05 && tmin < best) {
      const hitY = oy + dy * tmin;
      if (hitY >= minY && hitY <= maxY) {
        if (allowWindowPass) {
          const hitX = ox + dx * tmin;
          const hitZ = oz + dz * tmin;
          if (isInCampaignWindowAperture(hitX, hitY, hitZ)) {
            return;
          }
        }
        best = tmin;
      }
    }
  };

  if (mapId === 'sezar_arena') {
    testWallAABB(-29, 29, -29, -28, 0, 4.8);
    testWallAABB(-29, 29, 28, 29, 0, 4.8);
    testWallAABB(-29, -28, -29, 29, 0, 4.8);
    testWallAABB(28, 29, -29, 29, 0, 4.8);
    testWallAABB(6.3, 10.7, 9.05, 9.95, 0, 0.95);
    return best;
  }

  if (mapId === 'campaign_theater') {
    // 2nd Floor Hotel Wing Slab (Y = 3.85, X ∈ [-22, 22], Z ∈ [6, 20])
    if (Math.abs(dy) > 1e-4) {
      const ts = (3.85 - oy) / dy;
      if (ts > 0.05 && ts < best) {
        const hx = ox + dx * ts;
        const hz = oz + dz * ts;
        if (hx >= -22 && hx <= 22 && hz >= 6 && hz <= 20) {
          best = ts;
        }
      }
    }
    // Under-hotel Ground Floor South Back Wall Z = 6.0 (leaves staircase X ∈ [-20.5, -14.5] open!)
    testWallAABB(-14.5, 22, 5.65, 6.35, 0, 4.0);
    testWallAABB(-22, -20.5, 5.65, 6.35, 0, 4.0);

    // 2nd Floor Hotel Room Partitions (X = -11, 0, 11 for Z ∈ [12.5, 20])
    testWallAABB(-11.25, -10.75, 12.5, 20, 4.0, 8.0);
    testWallAABB(-0.25, 0.25, 12.5, 20, 4.0, 8.0);
    testWallAABB(10.75, 11.25, 12.5, 20, 4.0, 8.0);

    // Hotel Front Wall Z = 12.5 with wide 3.6m doorways at X = -16.5, -5.5, 5.5, 16.5
    testWallAABB(-22, -18.3, 12.25, 12.75, 4.0, 8.0);
    testWallAABB(-14.7, -7.3, 12.25, 12.75, 4.0, 8.0);
    testWallAABB(-3.7, 3.7, 12.25, 12.75, 4.0, 8.0);
    testWallAABB(7.3, 14.7, 12.25, 12.75, 4.0, 8.0);
    testWallAABB(18.3, 22, 12.25, 12.75, 4.0, 8.0);

    // Solar Security Partition X = -11.0 (Z ∈ [6, 12.5]) with wide 4.6m opening at Z ∈ [6.95, 11.55]
    testWallAABB(-11.25, -10.75, 6.0, 6.95, 4.0, 8.0);
    testWallAABB(-11.25, -10.75, 11.55, 12.5, 4.0, 8.0);
    if (!doorsOpen.door3) {
      testWallAABB(-11.25, -10.75, 6.95, 11.55, 4.0, 7.9);
    }

    // Stage 1 Staircase Gate Door 1 at [-17.5, 4.0, 6.2]
    if (!doorsOpen.door1) {
      testWallAABB(-20.2, -14.8, 5.85, 6.55, 4.0, 7.9);
    }

    const passWindows = !windowsBlockBullets;

    // 2nd Floor Hotel South Outer Wall Z = 20 (windows penetrable on upper floor; bulletproof after descending!)
    testWallAABB(-22, 22, 19.65, 20.35, 4.0, 8.0, passWindows);

    // Theater North Wall Z = -18 (Grand Rose Garden Archway at X ∈ [-2.8, 2.8])
    testWallAABB(-22, -2.8, -18.35, -17.65, 0, 11.6, passWindows);
    testWallAABB(2.8, 22, -18.35, -17.65, 0, 11.6);
    if (!doorsOpen.door2) {
      testWallAABB(-2.8, 2.8, -18.35, -17.65, 0, 4.0);
    }

    // Outer Theater Side Walls & Rose Garden Perimeter Walls (+ High North Ledge Wall!)
    testWallAABB(-22.35, -21.65, -18, 20, 0, 11.6, passWindows);
    testWallAABB(21.65, 22.35, -18, 20, 0, 11.6, passWindows);
    testWallAABB(-24.35, -23.65, -46, -18, 0, 3.6, passWindows);
    testWallAABB(23.65, 24.35, -46, -18, 0, 3.6, passWindows);
    testWallAABB(-24, 24, -46.35, -45.65, 0, 3.6, passWindows);
    testWallAABB(-5.5, 5.5, -46.35, -45.15, 0, 4.45);

    // Explicit Solid Bulletproof Window Panes once player has descended from the starting floor!
    if (windowsBlockBullets) {
      for (let i = 0; i < CAMPAIGN_ZOMBIE_WINDOWS.length; i++) {
        const w = CAMPAIGN_ZOMBIE_WINDOWS[i];
        const wx = w.wallPos[0];
        const wy = w.wallPos[1];
        const wz = w.wallPos[2];
        const alongX =
          Math.abs(Math.cos(w.rotationY)) > Math.abs(Math.sin(w.rotationY));
        if (alongX) {
          testWallAABB(wx - 1.5, wx + 1.5, wz - 0.35, wz + 0.35, wy, wy + 3.4);
        } else {
          testWallAABB(wx - 0.35, wx + 0.35, wz - 1.5, wz + 1.5, wy, wy + 3.4);
        }
      }
    }

    return best;
  }

  if (mapId === 'forest_manor') {
    // Inter-floor solid slabs (Floor 2 at Y=3.8 & Floor 3 at Y=7.8, respecting stairwell cutouts)
    if (Math.abs(dy) > 1e-4) {
      const testSlab = (
        slabY: number,
        inCutout: (hx: number, hz: number) => boolean,
      ) => {
        const ts = (slabY - oy) / dy;
        if (ts > 0.05 && ts < best) {
          const hx = ox + dx * ts;
          const hz = oz + dz * ts;
          if (
            hx >= -14 &&
            hx <= 14 &&
            hz >= -12 &&
            hz <= 12 &&
            !inCutout(hx, hz)
          ) {
            best = ts;
          }
        }
      };
      testSlab(3.85, (hx, hz) => hx >= 9.6 && hz >= -8.0 && hz <= 4.0);
      testSlab(7.85, (hx, hz) => hx <= -9.6 && hz >= -9.0 && hz <= 3.0);
    }

    // Floor 1 Central Divider Z = 0 (Door 1 at X = -2.3..2.3)
    testWallAABB(-14, -2.3, -0.35, 0.35, 0, 4.0);
    testWallAABB(2.3, 9.6, -0.35, 0.35, 0, 4.0);
    if (!doorsOpen.door1) {
      testWallAABB(-2.3, 2.3, -0.35, 0.35, 0, 4.0);
    }
    // Floor 1 East Stairwell Enclosure X = 9.6 (Z: -12..2.8) + Door 4 (Z = 2.8)
    testWallAABB(9.25, 9.95, -12, 2.8, 0, 4.0);
    if (!doorsOpen.door4) {
      testWallAABB(9.6, 14, 2.45, 3.15, 0, 3.9);
    }

    // Floor 2 Center Divider X = 2.0 (Door 5 at Z = -2.2..2.2)
    testWallAABB(1.65, 2.35, -12, -2.2, 4.0, 8.0);
    testWallAABB(1.65, 2.35, 2.2, 12, 4.0, 8.0);
    if (!doorsOpen.door5) {
      testWallAABB(1.65, 2.35, -2.2, 2.2, 4.0, 8.0);
    }
    // Floor 2 West Stairwell Enclosure X = -9.6 (Z: -7.8..3.6) + Door 6 (Z = -7.8)
    testWallAABB(-9.95, -9.25, -7.8, 3.6, 4.0, 8.0);
    if (!doorsOpen.door6) {
      testWallAABB(-14, -9.6, -8.15, -7.45, 4.0, 7.9);
    }

    // Floor 3 Center Divider X = 2.0 (Door 8 at Z = -2.2..2.2)
    testWallAABB(1.65, 2.35, -12, -2.2, 8.0, 12.0);
    testWallAABB(1.65, 2.35, 2.2, 12, 8.0, 12.0);
    if (!doorsOpen.door8) {
      testWallAABB(1.65, 2.35, -2.2, 2.2, 8.0, 12.0);
    }

    return best;
  }

  // Ground floor warehouse divider Z = 6 (Door 2 at X = 1.7..6.3)
  testWallAABB(-20, 1.7, 5.65, 6.35, 0, 4.0);
  testWallAABB(6.3, 26, 5.65, 6.35, 0, 4.0);
  if (!doorsOpen.door2) {
    testWallAABB(1.7, 6.3, 5.65, 6.35, 0, 4.0);
  }

  // Room 1 / Room 2 divider X = -4 (Door 1 at Z = 11.9..16.1)
  testWallAABB(-4.35, -3.65, 6, 11.9, 0, 4.0);
  testWallAABB(-4.35, -3.65, 16.1, 22, 0, 4.0);
  if (!doorsOpen.door1) {
    testWallAABB(-4.35, -3.65, 11.9, 16.1, 0, 4.0);
  }

  // Room 2 / Room 3 divider X = 12 (Door 3 at Z = 11.9..16.1)
  testWallAABB(11.65, 12.35, 6, 11.9, 0, 4.0);
  testWallAABB(11.65, 12.35, 16.1, 22, 0, 4.0);
  if (!doorsOpen.door3) {
    testWallAABB(11.65, 12.35, 11.9, 16.1, 0, 4.0);
  }

  // Door 4 at stair entrance (X = 20.9..25.1, Z = 2.5)
  if (!doorsOpen.door4) {
    testWallAABB(20.9, 25.1, 2.15, 2.85, 0, 3.9);
  }

  // Warehouse / Room 5 divider X = -20 (Door 7 at Z = -4.2..0.2)
  testWallAABB(-20.35, -19.65, -22, -4.2, 0, 4.0);
  testWallAABB(-20.35, -19.65, 0.2, 6, 0, 4.0);
  if (!doorsOpen.door7) {
    testWallAABB(-20.35, -19.65, -4.2, 0.2, 0, 4.0);
  }
  // Room 5 solid North & South walls
  testWallAABB(-34.3, -19.7, -18.35, -17.65, 0, 4.0);
  testWallAABB(-34.3, -19.7, 3.65, 4.35, 0, 4.0);

  // Warehouse / Room 6 divider Z = -22 (Door 8 at X = -0.3..4.3)
  testWallAABB(-6, -0.3, -22.35, -21.65, 0, 4.0);
  testWallAABB(4.3, 10, -22.35, -21.65, 0, 4.0);
  if (!doorsOpen.door8) {
    testWallAABB(-0.3, 4.3, -22.35, -21.65, 0, 4.0);
  }
  // Room 6 solid West & East walls
  testWallAABB(-6.35, -5.65, -36.3, -21.7, 0, 4.0);
  testWallAABB(9.65, 10.35, -36.3, -21.7, 0, 4.0);

  // 2nd Floor Partitions (Y = 4..8.2) for Door 5 & Door 6
  testWallAABB(11.65, 12.35, -22, -18.1, 4.0, 8.2);
  testWallAABB(11.65, 12.35, -13.9, -10, 4.0, 8.2);
  if (!doorsOpen.door5) {
    testWallAABB(11.65, 12.35, -18.1, -13.9, 4.0, 8.2);
  }

  testWallAABB(-5.35, -4.65, -22, -18.1, 4.0, 8.2);
  testWallAABB(-5.35, -4.65, -13.9, -8, 4.0, 8.2);
  if (!doorsOpen.door6) {
    testWallAABB(-5.35, -4.65, -18.1, -13.9, 4.0, 8.2);
  }

  return best;
}

/**
 * Glowing 3D Rotating Power-Up Drop (Max Ammo / Kaboom / Double Points / Insta-Kill).
 * Smoothly bobs, spins, shines a beacon beam, and blinks in its final 5 seconds!
 */
const PowerupDrop3D = React.memo(function PowerupDrop3D({
  drop,
  elapsedSecRef,
}: {
  drop: PowerupDropEntity;
  elapsedSecRef: MutableRefObject<number>;
  key?: React.Key;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const meta = POWERUP_DROP_META[drop.kind];

  useFrame(({clock}) => {
    const t = clock.getElapsedTime();
    const rem = drop.durationSec - (elapsedSecRef.current - drop.spawnedAt);
    const blinkVisible = rem > 5.0 || Math.floor(t * 9) % 2 === 0;
    if (groupRef.current) {
      groupRef.current.visible = blinkVisible;
      groupRef.current.position.y = drop.position[1] + Math.sin(t * 3.4) * 0.14;
      groupRef.current.rotation.y = t * 2.2;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = t * 3.2;
      ringRef.current.rotation.x = Math.PI / 2 + Math.sin(t * 2.1) * 0.25;
    }
  });

  return (
    <group position={[drop.position[0], 0, drop.position[2]]}>
      {/* Soft Vertical Locator Light Column */}
      <mesh position={[0, drop.position[1] + 1.0, 0]}>
        <cylinderGeometry args={[0.07, 0.24, 2.8, 8, 1, true]} />
        <meshBasicMaterial
          color={meta.glow}
          transparent
          opacity={0.22}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <group ref={groupRef} position={[0, drop.position[1], 0]}>
        {/* Spinning Halo Aura Ring */}
        <mesh ref={ringRef}>
          <torusGeometry args={[0.48, 0.03, 6, 20]} />
          <meshBasicMaterial color={meta.glow} toneMapped={false} />
        </mesh>

        {/* Distinct Procedural 3D Emblem per Powerup Kind */}
        {drop.kind === 'max_ammo' && (
          <group>
            <mesh castShadow>
              <boxGeometry args={[0.48, 0.3, 0.28]} />
              <meshStandardMaterial
                color="#065f46"
                emissive="#10b981"
                emissiveIntensity={1.6}
                roughness={0.35}
                metalness={0.5}
              />
            </mesh>
            <mesh position={[0, 0.17, 0]}>
              <boxGeometry args={[0.26, 0.06, 0.08]} />
              <meshBasicMaterial color="#fde047" />
            </mesh>
            <mesh position={[-0.1, 0, 0.15]}>
              <cylinderGeometry args={[0.032, 0.032, 0.18, 6]} />
              <meshBasicMaterial color="#fef08a" />
            </mesh>
            <mesh position={[0, 0, 0.15]}>
              <cylinderGeometry args={[0.032, 0.032, 0.18, 6]} />
              <meshBasicMaterial color="#fef08a" />
            </mesh>
            <mesh position={[0.1, 0, 0.15]}>
              <cylinderGeometry args={[0.032, 0.032, 0.18, 6]} />
              <meshBasicMaterial color="#fef08a" />
            </mesh>
          </group>
        )}

        {drop.kind === 'kaboom' && (
          <group>
            {/* Glowing Golden Ordnance Bomb Sphere + Tail Fins */}
            <mesh castShadow>
              <sphereGeometry args={[0.26, 12, 10]} />
              <meshStandardMaterial
                color="#b45309"
                emissive="#f59e0b"
                emissiveIntensity={2.0}
                roughness={0.28}
                metalness={0.65}
              />
            </mesh>
            <mesh position={[0, 0.27, 0]}>
              <cylinderGeometry args={[0.1, 0.16, 0.16, 8]} />
              <meshBasicMaterial color="#fef08a" />
            </mesh>
            <mesh position={[0, 0.37, 0]}>
              <sphereGeometry args={[0.08, 8, 8]} />
              <meshBasicMaterial color="#ffffff" toneMapped={false} />
            </mesh>
          </group>
        )}

        {drop.kind === 'double_points' && (
          <group>
            {/* Twin Interlocking Golden Octahedron Crystals representing x2 Multiplier */}
            <mesh position={[-0.14, 0, 0]} castShadow>
              <octahedronGeometry args={[0.22, 0]} />
              <meshStandardMaterial
                color="#ca8a04"
                emissive="#facc15"
                emissiveIntensity={2.0}
                metalness={0.75}
                roughness={0.22}
              />
            </mesh>
            <mesh position={[0.14, 0, 0]} castShadow>
              <octahedronGeometry args={[0.22, 0]} />
              <meshStandardMaterial
                color="#ca8a04"
                emissive="#fde047"
                emissiveIntensity={2.0}
                metalness={0.75}
                roughness={0.22}
              />
            </mesh>
          </group>
        )}

        {drop.kind === 'insta_kill' && (
          <group>
            {/* Crimson Lethal Crest Diamond + Crossed Energy Blades */}
            <mesh castShadow>
              <icosahedronGeometry args={[0.24, 0]} />
              <meshStandardMaterial
                color="#7f1d1d"
                emissive="#ef4444"
                emissiveIntensity={2.2}
                roughness={0.3}
                metalness={0.5}
              />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 4]}>
              <boxGeometry args={[0.56, 0.07, 0.07]} />
              <meshBasicMaterial color="#fca5a5" toneMapped={false} />
            </mesh>
            <mesh rotation={[0, 0, -Math.PI / 4]}>
              <boxGeometry args={[0.56, 0.07, 0.07]} />
              <meshBasicMaterial color="#fca5a5" toneMapped={false} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
});

const ZombieActor = React.memo(function ZombieActor({
  spec,
  registerZombie,
  visionModeRef,
}: {
  spec: ZombieEntity;
  registerZombie: (
    id: number,
    spec: ZombieEntity,
    body: RapierRigidBody | null,
    group: THREE.Group | null,
    anim: ZombieAnimState,
  ) => void;
  visionModeRef: MutableRefObject<'normal' | 'thermal' | 'nvg'>;
  key?: React.Key;
}) {
  const bodyRef = useRef<RapierRigidBody>(null);
  const groupRef = useRef<THREE.Group>(null);
  const animRef = useRef<ZombieAnimState>({
    phase: Math.random() * Math.PI * 2,
    stagger: 0,
    staggerBack: 0,
    staggerSide: 0,
    hitFlash: 0,
    knockdown: 0,
    getUpProgress: 0,
    knockDirX: 0,
    knockDirZ: 0,
    climbProgress: spec.spawnDirectlyInside ? 1 : 0,
    tearingBoard: false,
    windowPhase: 'none',
    windowActionTimer: 0,
    windowHandSide: Math.random() < 0.5 ? -1 : 1,
    duckFactor: 0,
    lowCrouch: 0,
    grabReach: 0,
    isRushing: false,
    roarTimer: 0,
    investigateTimer: 0,
    lookYawOffset: 0,
    wallLeanSide: 0,
    blastRecoilTimer: 0,
    shoveTimer: 0,
    crowdJostle: 0,
    upperHitReact: 0,
    lowerHitReact: 0,
    moveSpeedRatio: 1.0,
    turnLean: 0,
    attackPhase: 0,
    attackArm: 'right',
    headKick: 0,
    lArmKick: 0,
    rArmKick: 0,
    lLegKick: 0,
    rLegKick: 0,
    torsoKick: 0,
    impactMarks: Array.from({length: 6}, () => ({
      active: false,
      x: 0,
      y: 0,
      z: 0,
      size: 1,
    })),
    impactMarkCursor: 0,
    detached: {
      headGear: false,
      leftArm: false,
      rightArm: false,
      leftLeg: false,
      rightLeg: false,
    },
    mindControlled: false,
  });

  useEffect(() => {
    registerZombie(
      spec.id,
      spec,
      bodyRef.current,
      groupRef.current,
      animRef.current,
    );
    return () => {
      registerZombie(spec.id, spec, null, null, animRef.current);
    };
  }, [spec, registerZombie]);

  const s = spec.scale;
  const isSpider = spec.archetype === 'spider';
  const isDragon = spec.archetype === 'dragon';
  const isBloater = spec.archetype === 'bloater';
  const colHalfH = isSpider ? 0.16 * s : isDragon ? 0.44 * s : 0.48 * s;
  const colRad = isSpider
    ? 0.28 * s
    : isDragon || isBloater
      ? 0.36 * s
      : 0.28 * s;
  const colPosY = isSpider ? 0.44 * s : isDragon ? 0.82 * s : 0.76 * s;

  return (
    <RigidBody
      ref={bodyRef}
      type="dynamic"
      position={spec.spawnPos}
      mass={spec.mass}
      gravityScale={isDragon ? 1.25 : 1.75}
      restitution={0.0}
      lockRotations
      linearDamping={isSpider ? 0.42 : 0.68}
      colliders={false}
      name={`zombie_${spec.id}`}>
      <CapsuleCollider
        args={[colHalfH, colRad]}
        position={[0, colPosY, 0]}
        friction={isSpider ? 0.5 : 0.85}
      />
      <group ref={groupRef}>
        {isSpider ? (
          <SpiderVisual
            scale={s}
            animRef={animRef}
            visionModeRef={visionModeRef}
          />
        ) : isDragon ? (
          <DragonVisual
            scale={s}
            animRef={animRef}
            visionModeRef={visionModeRef}
          />
        ) : (
          <ZombieVisual
            archetype={spec.archetype}
            skinColor={spec.skinColor}
            clothesColor={spec.clothesColor}
            pantsColor={spec.pantsColor}
            eyeColor={spec.eyeColor}
            scale={s}
            animRef={animRef}
            visionModeRef={visionModeRef}
          />
        )}
      </group>
    </RigidBody>
  );
});

interface SceneProps {
  gameMode: GameMode;
  difficulty: DifficultyId;
  mapId: MapId;
  graphicsSettings: GraphicsSettings;
  gameState: GameState;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
  inputRef: MutableRefObject<InputSnapshot>;
  touchRef: MutableRefObject<TouchState>;
  lookDeltaRef: MutableRefObject<{
    dx: number;
    dy: number;
    locked: boolean;
    wheelSwap: number;
  }>;
  slotRequestRef: MutableRefObject<SlotRequest>;
  hudActionRef: MutableRefObject<HudActionQueue>;
  loadout: ArmoryLoadout;
  dualPistolsUnlocked: boolean;
  grozaUnlocked: boolean;
  hardcoreKills: number;
  onHardcoreKill: () => void;
  onCycleActiveScope: (weaponId: WeaponId) => void;
  onCampaignFinalComplete: () => void;
  characterId: CharacterId;
  characterLevel: number;
  characterXp: number;
  onEarnXp: (amount: number) => void;
  armoryOpen: boolean;
  armoryPreviewWeapon: WeaponId;
  armoryOrbitRef: MutableRefObject<ArmoryOrbitState>;
  assistOnRef: MutableRefObject<boolean>;
  isPaused: boolean;
  showWorldLabels: boolean;
  launchCountdown: number;
  onEarlyLaunchRelease: () => void;
  onHudSync: (hud: HudSnapshot) => void;
  gameStateRef: MutableRefObject<GameState>;
}

function Scene({
  gameMode,
  difficulty,
  mapId,
  graphicsSettings,
  gameState,
  setGameState,
  inputRef,
  touchRef,
  lookDeltaRef,
  slotRequestRef,
  hudActionRef,
  loadout,
  dualPistolsUnlocked,
  grozaUnlocked,
  hardcoreKills,
  onHardcoreKill,
  onCycleActiveScope,
  onCampaignFinalComplete,
  characterId,
  characterLevel,
  characterXp,
  onEarnXp,
  armoryOpen,
  armoryPreviewWeapon,
  armoryOrbitRef,
  assistOnRef,
  isPaused,
  showWorldLabels,
  launchCountdown,
  onEarlyLaunchRelease,
  onHudSync,
  gameStateRef,
}: SceneProps) {
  const {camera, size} = useThree();
  const mapCfg = MAPS[mapId];
  const maxHealth = getConfig('maxHealth');
  const diffSpec = DIFFICULTIES[difficulty];
  const diffSpecRef = useRef(diffSpec);
  diffSpecRef.current = diffSpec;
  const initialStartWaveRef = useRef(Math.max(1, gameState.level || 1));
  const sceneInitializedRef = useRef(false);
  const loadoutRef = useRef(loadout);
  loadoutRef.current = loadout;
  const dualPistolsUnlockedRef = useRef(dualPistolsUnlocked);
  dualPistolsUnlockedRef.current = dualPistolsUnlocked;
  const grozaUnlockedRef = useRef(grozaUnlocked);
  grozaUnlockedRef.current = grozaUnlocked;
  const hardcoreKillsRef = useRef(hardcoreKills);
  hardcoreKillsRef.current = hardcoreKills;
  const graphicsRef = useRef(graphicsSettings);
  graphicsRef.current = graphicsSettings;
  // Never spawn Mystery Box in starter room at game start (for forest_manor all 6 spots are away from spawn; campaign starts in hotel corridor!)
  const initialBoxIdx = useMemo(
    () =>
      mapId === 'campaign_theater' || mapId === 'sezar_arena'
        ? 0
        : mapId === 'forest_manor'
          ? Math.floor(Math.random() * mapCfg.mysteryBoxSpots.length)
          : 1 + Math.floor(Math.random() * (mapCfg.mysteryBoxSpots.length - 1)),
    [mapId, mapCfg.mysteryBoxSpots.length],
  );
  const menuSweepLightRef = useRef<THREE.PointLight>(null);
  const charStateRef = useRef({
    id: characterId,
    level: characterLevel,
    xp: characterXp,
  });
  charStateRef.current = {
    id: characterId,
    level: characterLevel,
    xp: characterXp,
  };

  const [zombies, setZombies] = useState<ZombieEntity[]>([]);
  const [ragdolls, setRagdolls] = useState<RagdollEntity[]>([]);
  const [powerupDrops, setPowerupDrops] = useState<PowerupDropEntity[]>([]);
  const powerupDropsRef = useRef<PowerupDropEntity[]>([]);
  const elapsedSecRef = useRef(0);
  const [propsList, setPropsList] = useState<PhysicsPropSpec[]>(() => [
    ...mapCfg.props,
  ]);
  const [windowBoards, setWindowBoards] = useState<Record<string, number>>(() =>
    createInitialWindowBoards(mapId),
  );
  const [doorsOpen, setDoorsOpen] = useState<Record<DoorId, boolean>>(() =>
    createInitialDoors(),
  );
  const isArenaMode = gameMode === 'sezar_arena';
  const [powerOn, setPowerOn] = useState(isArenaMode);
  const [activeBoxIdx, setActiveBoxIdx] = useState(initialBoxIdx);
  const [boxRelocating, setBoxRelocating] = useState(false);
  const survivalStarterId: WeaponId = dualPistolsUnlocked
    ? 'dual_pistols'
    : 'baseball_bat';
  const startWithHardcoreGroza =
    gameMode === 'survival' && difficulty === 'hardcore' && grozaUnlocked;
  const grozaConcreteTier: ConcreteTier =
    loadout.customizations.groza?.concreteLevel ?? 0;
  const mj3ConcreteTier: ConcreteTier =
    loadout.customizations.mj3?.concreteLevel ?? 0;
  const starterGrozaMag = getEffectiveWeaponMagSize('groza', grozaConcreteTier);
  const starterMj3Mag = getEffectiveWeaponMagSize('mj3', mj3ConcreteTier);
  const starterDualMag = WEAPONS.dual_pistols.magSize;

  // Sezar Arena equips MJ3 + Groza right away for instant testing; Survival uses Dual Pistols/Bat (+Groza in Hardcore); Campaign uses M416 + Bat!
  const [weaponId, setWeaponId] = useState<WeaponId>(
    isArenaMode
      ? 'mj3'
      : gameMode === 'campaign'
        ? 'm416'
        : startWithHardcoreGroza
          ? 'groza'
          : survivalStarterId,
  );
  const [backWeaponId, setBackWeaponId] = useState<WeaponId | null>(
    isArenaMode
      ? 'groza'
      : gameMode === 'campaign'
        ? 'baseball_bat'
        : startWithHardcoreGroza
          ? survivalStarterId
          : null,
  );
  const [activeUpgradeLevel, setActiveUpgradeLevel] = useState(0);
  const [inCutscene, setInCutscene] = useState(gameMode === 'campaign');
  const [zoroScaryVariant, setZoroScaryVariant] = useState<number | null>(null);
  const [windowsNonPenetrable, setWindowsNonPenetrable] = useState(false);
  const [solarPieceCollected, setSolarPieceCollected] = useState(false);
  const [routeGuideStep, setRouteGuideStep] = useState<
    'solar_piece' | 'solar_door' | 'stairs' | 'garden' | 'none'
  >('none');
  const routeGuideStepRef = useRef(routeGuideStep);
  const [hideMag, setHideMag] = useState(false);
  const [mysteryRolling, setMysteryRolling] = useState(false);
  const [previewWeapon, setPreviewWeapon] = useState<WeaponId>('m1911');
  const [playerAlive, setPlayerAlive] = useState(true);

  const playerBodyRef = useRef<RapierRigidBody>(null);
  const fpsRigRef = useRef<THREE.Group>(null);
  const nvgLightRef = useRef<THREE.PointLight>(null);
  const visionModeRef = useRef<'normal' | 'thermal' | 'nvg'>('normal');
  const zombiesMapRef = useRef<Map<number, ZombieRuntime>>(new Map());
  const propsMapRef = useRef<Map<string, PropRuntime>>(new Map());
  const windowBoardsRef = useRef<Record<string, number>>(
    createInitialWindowBoards(mapId),
  );
  const particlesMeshRef = useRef<THREE.InstancedMesh>(null);
  const tracersMeshRef = useRef<THREE.InstancedMesh>(null);
  const casingsMeshRef = useRef<THREE.InstancedMesh>(null);
  const smokeMeshRef = useRef<THREE.InstancedMesh>(null);
  const impactsMeshRef = useRef<THREE.InstancedMesh>(null);
  const decalsMeshRef = useRef<THREE.InstancedMesh>(null);
  const allyGroupRef = useRef<THREE.Group>(null);
  const allyAnimRef = useRef({
    active: false,
    walkPhase: 0,
    moving: false,
    muzzleFlash: 0,
  });
  const goofyGroupRef = useRef<THREE.Group>(null);
  const goofyAnimRef = useRef<GoofyCompanionAnimState>({
    walkPhase: 0,
    speedRatio: 0,
    mood: 'follow',
    muzzleFlash: 0,
    leftMuzzleFlash: 0,
    rightMuzzleFlash: 0,
    dualMgActive: false,
    swingPhase: 0,
    stumbleTimer: 0,
    duckAlpha: 0,
    handAuraAlpha: 0,
  });
  const sezarCutsceneAnimRef = useRef<CampaignSezarCutsceneAnimState>({
    active: gameMode === 'campaign',
    phase: 'clean',
    x: CAMPAIGN_MAP_LOCATIONS.playerSpawn[0],
    y: CAMPAIGN_MAP_LOCATIONS.playerSpawn[1],
    z: CAMPAIGN_MAP_LOCATIONS.playerSpawn[2],
    rotY: 0.25,
    phaseTime: 0,
    showGiftPistol: false,
  });
  const sisiCutsceneAnimRef = useRef<SisiCampaignCutsceneState>({
    override: false,
    pose: 'sit_ledge',
    x: CAMPAIGN_MAP_LOCATIONS.sisiLocation[0],
    y: CAMPAIGN_MAP_LOCATIONS.sisiLocation[1],
    z: CAMPAIGN_MAP_LOCATIONS.sisiLocation[2],
    rotY: Math.PI,
    holdingPistol: false,
  });
  const shalbanAuraFlightRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    startZ: 0,
    endX: 0,
    endY: 0,
    endZ: 0,
    progress: 0,
    amount: 0,
  });
  const wrathWaveRef = useRef({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    radius: 5.0,
    progress: 0,
  });
  const demonicAuraRef = useRef({
    x: 0,
    y: 0,
    z: 0,
    hoverHeight: 0,
    alpha: 0,
    variant: 0,
  });
  const ahmedUmbrellaRef = useRef({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    baseYaw: 0,
    progress: 0,
    radius: 5.0,
  });
  const blastRef = useRef({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    radius: 6.0,
    progress: 0,
  });
  const grenadeVisRef = useRef({
    active: false,
    x: 0,
    y: -100,
    z: 0,
    rx: 0,
    ry: 0,
    fuseLeft: 0,
  });

  const playerAnimRef = useRef<BodyCamWeaponAnimState>({
    walkPhase: 0,
    speedRatio: 0,
    isSprinting: false,
    isSliding: false,
    bipodDeployAlpha: 0,
    barrelHeat: 0,
    hideMag: false,
    recoil: 0,
    batSwing: 0,
    slideKick: 0,
    dualPistolSide: 0,
    dualLeftKick: 0,
    dualLeftFlash: 0,
    cylinderAngle: 0,
    muzzleFlash: 0,
    reloading: false,
    reloadProgress: 0,
    reloadJolt: 0,
    spinAngle: 0,
    kickAnim: 0,
    turnVelX: 0,
    turnVelY: 0,
    strafeVel: 0,
    swapAnim: 0,
    swapPhase: 'draw',
    swapProgress: 0,
    adsAlpha: 0,
  });

  const simRef = useRef({
    playerPos: new THREE.Vector3(...mapCfg.playerSpawn),
    rotY: mapCfg.initialYaw,
    pitch: -0.02,
    recoilPitch: 0,
    recoilYaw: 0,
    strafeRoll: 0,
    turnRoll: 0,
    hitRoll: 0,
    headBobPhase: 0,
    elapsedSec: 0,
    velX: 0,
    velZ: 0,
    recoilPushX: 0,
    recoilPushZ: 0,
    // Movement stance: Sprint, Crouch, Prone, Peek L/R, Slide, Jump & Double Jump!
    isSprinting: false,
    isCrouching: false,
    isProne: false,
    bipodDeployed: false,
    mj3BipodManual: false,
    bipodAnchorYaw: mapCfg.initialYaw,
    bipodArcRatio: 0,
    mj3RoundsSinceCool: 0,
    mj3BarrelHeat: 0,
    mj3CoolDelayTimer: 0,
    mj3OverheatLockTimer: 0,
    mj3OverheatWarnCd: 0,
    mj3HeatSmokeCd: 0,
    peekState: 0 as -1 | 0 | 1,
    peekOffset: 0,
    peekRoll: 0,
    slideTimer: 0,
    slideDirX: 0,
    slideDirZ: 0,
    jumpsUsed: 0,
    isGrounded: true,
    jumpLockTimer: 0,
    lastJumpHeld: false,
    barrelSmokeTimer: 0,
    barrelSmokeEmitCd: 0,
    currentEyeHeight: getConfig('cameraY'),
    // Health + Boost Energy + Medkits + Arcane Shield + 6 Magic Perks
    hp: maxHealth,
    shieldHp: 0,
    maxShieldHp: 0,
    boostEnergy: 30,
    medkits: 3,
    healCooldown: 0,
    doublePointsTimer: 0,
    instaKillTimer: 0,
    kaboomFlash: 0,
    timeSinceDamage: 99,
    isRegenerating: false,
    ownedPerks: [] as MagicPerkId[],
    stealthActiveTimer: 0,
    stealthCooldownTimer: 0,
    thornCharges: 0,
    thornRechargeTimer: 0,
    reviveReady: false,
    points: isArenaMode
      ? 999999
      : gameMode === 'campaign'
        ? 250
        : getConfig('startingPoints'),
    wave: gameMode === 'campaign' || isArenaMode ? 1 : initialStartWaveRef.current,
    arenaAiFrozen: false,
    arenaFps: 60,
    campaignStage: 1 as 1 | 2 | 3,
    campaignSubStage: 'corridor' as 'corridor' | 'lounge' | 'theater' | 'garden',
    campaignPhase: 'combat' as 'combat' | 'transition' | 'complete',
    campaignTransitionTimer: 0,
    solarPieceCollected: false,
    solarDoorUnlocked: false,
    corridorCleared: false,
    hasDescendedFromUpperFloor: false,
    introCutscenePlayed: gameMode !== 'campaign',
    campaignCutsceneActive: gameMode === 'campaign',
    campaignCutsceneElapsed: 0,
    campaignCutsceneStep: -1,
    campaignCutsceneHugFxDone: false,
    endingCutsceneActive: false,
    endingCutsceneStarted: false,
    endingCutsceneElapsed: 0,
    endingCutsceneStep: -1,
    endingCutsceneGiveFxDone: false,
    campaignWindowCursor: 0,
    zombiesToSpawn: 0,
    spawnTimer: 1.0,
    waveBreakTimer: 0,
    nextEntityId: 1,
    // Per-weapon upgrade tiers (0..6) from the Room 6 Weapon Upgrade Machine (10,000 pts each, +50% power per upgrade!)
    weaponUpgrades: {} as Partial<Record<WeaponId, number>>,
    // Sezar Arena starts with MJ3 + Groza ready to benchmark; Survival uses Dual Pistols/Bat (+Groza in Hardcore); Campaign uses Bat + M416!
    slots: (isArenaMode
      ? [
          {
            id: 'mj3' as WeaponId,
            ammo: starterMj3Mag,
            reserve: starterMj3Mag * 5,
          },
          {
            id: 'groza' as WeaponId,
            ammo: starterGrozaMag,
            reserve: starterGrozaMag * 8,
          },
        ]
      : gameMode === 'campaign'
        ? [
            {id: 'baseball_bat' as WeaponId, ammo: 0, reserve: 0},
            {
              id: 'm416' as WeaponId,
              ammo: WEAPONS.m416.magSize,
              reserve: getInitialReserveAmmo('m416'),
            },
          ]
        : [
            survivalStarterId === 'dual_pistols'
              ? {
                  id: 'dual_pistols' as WeaponId,
                  ammo: starterDualMag,
                  reserve: starterDualMag * 8,
                }
              : {id: 'baseball_bat' as WeaponId, ammo: 0, reserve: 0},
            startWithHardcoreGroza
              ? {
                  id: 'groza' as WeaponId,
                  ammo: starterGrozaMag,
                  reserve: starterGrozaMag * 8,
                }
              : null,
          ]) as [
      {id: WeaponId; ammo: number; reserve: number},
      {id: WeaponId; ammo: number; reserve: number} | null,
    ],
    activeSlot: (gameMode === 'campaign' || startWithHardcoreGroza ? 1 : 0) as 0 | 1,
    pendingTargetSlot: 1 as 0 | 1,
    lastSlotReqSeq: 0,
    adsAlpha: 0,
    touchAdsOn: false,
    currentFov: getConfig('fov'),
    swapPhase: 'draw' as 'none' | 'holster' | 'draw',
    swapTimer: getWeaponSwapPhaseDuration(
      isArenaMode
        ? 'mj3'
        : gameMode === 'campaign'
          ? 'm416'
          : startWithHardcoreGroza
            ? 'groza'
            : survivalStarterId,
    ),
    swapDuration: getWeaponSwapPhaseDuration(
      isArenaMode
        ? 'mj3'
        : gameMode === 'campaign'
          ? 'm416'
          : startWithHardcoreGroza
            ? 'groza'
            : survivalStarterId,
    ),
    swapSwitchedMid: false,
    reloadTimer: 0,
    reloadDuration: 1.5,
    reloadStage: 0,
    fireCooldown: 0,
    burstRemaining: 0,
    burstDelay: 0,
    burstHeat: 0, // Progressive recoil escalation for sustained fire (Thompson, etc.)
    kickCooldown: 0,
    repairCooldown: 0,
    globalZombieVoiceCooldown: 0,
    camShake: 0,
    hitStop: 0,
    damageFlash: 0,
    damageDirAngleDeg: 0,
    damageDirAlpha: 0,
    hitMarker: 0,
    hitMarkerHead: false,
    invulnTimer: 0,
    doorsOpen: createInitialDoors(),
    powerOn: isArenaMode,
    activeBoxIdx: initialBoxIdx,
    boxPullsLeft: 4 + Math.floor(Math.random() * 5), // 4 to 8 pulls before teleporting!
    boxRelocating: false,
    boxRelocateTimer: 0,
    mysteryRolling: false,
    mysteryRollTimer: 0,
    mysteryCycleTimer: 0,
    mysteryOffer: null as {weaponId: WeaponId; timeLeft: number} | null,
    // Grenades (4 start, mechanical fuse & bounce physics!)
    grenades: MAX_GRENADES,
    grenadeCooldown: 0,
    activeGrenade: {
      active: false,
      x: 0,
      y: -100,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      fuse: 0,
      bounces: 0,
    },
    // Wave 1 sinister intro + 36 Reactive Character Barks (35s global cooldown + 25% chance!)
    wave1LaughPlayed: false,
    voiceLine: null as {
      characterId: SpeakerId;
      speakerAr: string;
      textAr: string;
      accentColor: string;
      expression?: CharacterExpression;
    } | null,
    voiceLineTimer: 0,
    voiceLineDuration: 2.5,
    globalBarkCooldownUntil: 0,
    barkAttemptCooldowns: {} as Partial<Record<CharacterBarkEvent, number>>,
    recentKillTimes: [] as number[],
    // Sisi first-spider panic reaction + Rare 10% third-person Caesar<->Sisi lines
    sisiSawSpider: false,
    thirdPersonCheckTimer: 18.0,
    lastThirdPersonIdx: -1,
    // Last loud noise event in facility so zombies pause & look toward sudden sounds (#8)!
    lastNoise: {x: 0, y: 0, z: 0, time: -10, radius: 0},
    airTime: 0,
    peakFallSpeed: 0,
    stepCycleAccum: 0,
    wasCaesarRegen: false,
    toastAr: null as string | null,
    toastTimer: 0,
    lastInteractHeld: false,
    lastReloadHeld: false,
    lastKickHeld: false,
    lastCrouchSlideHeld: false,
    lastSwapHeld: false,
    lastSlot1Held: false,
    lastSlot2Held: false,
    lastPointerDown: false,
    lastAbilityHeld: false,
    lastGrenadeHeld: false,
    lastHealHeld: false,
    lastProneHeld: false,
    lastPeekLeftHeld: false,
    lastPeekRightHeld: false,
    lastBipodHeld: false,
    lastCycleScopeHeld: false,
    lastTalkHeld: false,
    // Permanent Goofy Dim-Witted Companion ("شلبان • Shalban") Runtime State (Active for ALL characters!)
    goofyPos: new THREE.Vector3(
      mapCfg.playerSpawn[0] +
        (mapId === 'campaign_theater'
          ? 2.0
          : mapId === 'forest_manor'
            ? 2.4
            : 2.1),
      mapCfg.playerSpawn[1],
      mapCfg.playerSpawn[2] +
        (mapId === 'campaign_theater'
          ? -1.2
          : mapId === 'forest_manor'
            ? -1.4
            : 1.6),
    ),
    goofyVelX: 0,
    goofyVelZ: 0,
    goofyRotY: mapCfg.initialYaw,
    goofyFireCd: 0.9,
    goofyWindupTimer: 0,
    goofyTargetZId: null as number | null,
    goofyStateTimer: 0,
    goofyWrongWayCd: 15.0,
    goofyWrongDirX: 0,
    goofyWrongDirZ: 1,
    goofyConfusedCd: 9.0,
    goofyProudTimer: 0,
    goofyTalkTimer: 0,
    goofyBoastCd: 12.0,
    goofyFriendlyFireCd: 0,
    goofyFirstHitDone: false,
    goofySubsequentHitIdx: 0,
    goofyFollowupTimer: 0,
    goofyFollowupText: null as string | null,
    goofyLastNoiseTime: -10,
    goofyStoryIdx: -1,
    // Shalban 3-Minute (180s) Banked Points Delivery via Glowing Yellow Hand Aura!
    goofyDeliveryTimer: SHALBAN_DELIVERY_INTERVAL_SEC,
    goofyBankedPoints: 0,
    goofyDeliveryPhase: 'idle' as 'idle' | 'approach' | 'extend' | 'hold',
    goofyDeliveryPhaseTimer: 0,
    goofyAuraTrailEmitCd: 0,
    shalbanTransferFlash: 0,
    // Shalban Command Stance & "الرشاش الأخرق" Dual Heavy Machine Guns (59s active / 240s cooldown)
    goofyStance: 'follow' as ShalbanStance,
    goofyAbilityActiveTimer: 0,
    goofyAbilityCooldown: 0,
    goofyAutoAbilityTimer: SHALBAN_ABILITY_COOLDOWN_SEC,
    goofyDualMgSide: 0 as 0 | 1,
    goofyBoostTimer: 0,
    goofyZoroRetreatTimer: 0,
    goofyZoroReactIdx: Math.floor(
      Math.random() * GOOFY_COMPANION.zoroAbilityReactionLines.length,
    ),
    // Character Active Abilities Runtime
    abilityActiveTimer: 0,
    abilityCooldownTimer: 0,
    mindControlTimer: 0,
    mindControlAlpha: 0,
    mindControlAuraEmitCd: 0,
    wasMindControlActive: false,
    zoroHoverBaseY: mapCfg.playerSpawn[1],
    zoroHoverAlpha: 0,
    zoroLaughCd: 0,
    zoroDescending: false,
    zoroCineLiftTimer: 0,
    zoroScaryVariant: null as number | null,
    zoroLastScaryIdx: -1,
    ahmedSpinTimer: 0,
    ahmedSpinDuration: AHMED_YOUSSEF_SPIN_DURATION_SEC,
    ahmedSpinSweepCount: 0,
    ahmedSpinCamAlpha: 0,
    ahmedSpinStep: 0 as 0 | 1 | 2 | 3,
    ahmedSpinBaseYaw: mapCfg.initialYaw,
    ahmedBanterCd: 8.5,
    ahmedScoldIdx: 0,
    ahmedJokeIdx: 0,
    ahmedDecisiveIdx: 0,
    ahmedCutOffShalbanTimer: 0,
    sisiPhase: 'idle' as 'idle' | 'rising' | 'diving',
    sisiTimer: 0,
    sisiStartY: 0,
    sisiRiseSparkCd: 0,
    // Kasia's Summoned M416 Tactical Companion AI
    allyActiveTimer: 0,
    allyPos: new THREE.Vector3(...mapCfg.playerSpawn),
    allyRotY: 0,
    allyFireCd: 0,
    frameTick: 0,
    hudTimer: 0,
    ended: false,
    launchElapsed: 0,
    deathElapsed: 0,
  });

  const particlePoolRef = useRef<PoolParticle[]>(
    Array.from({length: MAX_PARTICLES}, () => ({
      active: false,
      x: 0,
      y: -100,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 0.4,
      size: 0.1,
      color: '#fde047',
    })),
  );
  const tracerPoolRef = useRef<PoolTracer[]>(
    Array.from({length: MAX_TRACERS}, () => ({
      active: false,
      x1: 0,
      y1: -100,
      z1: 0,
      x2: 0,
      y2: -100,
      z2: 0,
      life: 0,
      maxLife: 0.08,
      color: '#fde047',
    })),
  );
  const casingPoolRef = useRef<PoolCasing[]>(
    Array.from({length: MAX_CASINGS}, () => ({
      active: false,
      x: 0,
      y: -100,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      vrx: 0,
      vry: 0,
      life: 0,
      color: '#eab308',
      kind: 'brass',
    })),
  );
  const smokePoolRef = useRef<PoolSmoke[]>(
    Array.from({length: MAX_SMOKE}, () => ({
      active: false,
      x: 0,
      y: -100,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 0.7,
      startSize: 0.08,
      endSize: 0.36,
      rot: 0,
    })),
  );
  const impactPoolRef = useRef<PoolImpact[]>(
    Array.from({length: MAX_IMPACTS}, () => ({
      active: false,
      x: 0,
      y: -100,
      z: 0,
      life: 0,
      maxLife: 0.25,
      size: 0.16,
      color: '#fde047',
    })),
  );
  const decalPoolRef = useRef<PoolSplatterDecal[]>(
    Array.from({length: MAX_DECALS}, () => ({
      active: false,
      x: 0,
      y: -100,
      z: 0,
      rotX: -Math.PI / 2,
      rotY: 0,
      rotZ: 0,
      sizeX: 0.35,
      sizeZ: 0.35,
      life: 0,
      maxLife: 9.0,
    })),
  );
  const decalCursorRef = useRef(0);

  // Run strictly ONCE when a fresh Scene mounts so stage/level/door updates NEVER reset or replay the intro cutscene!
  useEffect(() => {
    camera.rotation.order = 'YXZ';
    if (sceneInitializedRef.current) return;
    sceneInitializedRef.current = true;

    if (gameMode === 'campaign') {
      const s1 = CAMPAIGN_STAGES[1];
      simRef.current.campaignStage = 1;
      simRef.current.campaignSubStage = 'corridor';
      simRef.current.campaignPhase = 'combat';
      simRef.current.solarPieceCollected = false;
      simRef.current.solarDoorUnlocked = false;
      simRef.current.corridorCleared = false;
      simRef.current.zombiesToSpawn = s1.totalZombies;
      simRef.current.spawnTimer = 2.0;
      simRef.current.toastAr = null;
      simRef.current.toastTimer = 0;
      if (!simRef.current.introCutscenePlayed) {
        simRef.current.campaignCutsceneActive = true;
        simRef.current.campaignCutsceneElapsed = 0;
        simRef.current.campaignCutsceneStep = -1;
        simRef.current.campaignCutsceneHugFxDone = false;
      }
    } else if (gameMode === 'sezar_arena') {
      simRef.current.zombiesToSpawn = 0;
      simRef.current.spawnTimer = 9999;
      simRef.current.powerOn = true;
      simRef.current.toastAr =
        '🧪 مرحباً بك في «ساحة سيزار»! افتح «لوحة الساحة» لتوليد الزومبي وتجربة جميع الأسلحة (MJ3 وGroza)!';
      simRef.current.toastTimer = 5.4;
    } else {
      const initWave = initialStartWaveRef.current;
      simRef.current.zombiesToSpawn = 6 + initWave * 3;
      simRef.current.spawnTimer = 0.7;
      const boxRoom = mapCfg.mysteryBoxSpots[initialBoxIdx].roomNameAr;
      simRef.current.toastAr =
        diffSpecRef.current.id === 'hardcore'
          ? `💀 هارد كور (زورو) • 3 ضربات فقط • قفزة واحدة • 3 قدرات سحرية • الصندوق في: ${boxRoom}`
          : `الموجة ${initWave} (${diffSpecRef.current.shortAr}) — ${mapCfg.shortAr}! الصندوق في: ${boxRoom}`;
      simRef.current.toastTimer = 4.8;
    }
  }, [camera, initialBoxIdx, mapCfg, gameMode]);

  const spawnParticleBurst = useCallback(
    (
      x: number,
      y: number,
      z: number,
      count: number,
      color: string,
      speed = 5,
      size = 0.12,
    ) => {
      const fxScale =
        graphicsRef.current.effectsLevel === 'low'
          ? 0.45
          : graphicsRef.current.effectsLevel === 'high'
            ? 1.25
            : 1.0;
      const effCount = Math.max(1, Math.round(count * fxScale));
      const pool = particlePoolRef.current;
      let spawned = 0;
      for (let i = 0; i < pool.length && spawned < effCount; i++) {
        if (!pool[i].active) {
          const p = pool[i];
          p.active = true;
          p.x = x;
          p.y = y;
          p.z = z;
          const ang = Math.random() * Math.PI * 2;
          const spd = speed * (0.4 + Math.random() * 0.75);
          p.vx = Math.cos(ang) * spd;
          p.vy = 1.6 + Math.random() * speed * 0.55;
          p.vz = Math.sin(ang) * spd;
          p.maxLife = 0.28 + Math.random() * 0.38;
          p.life = p.maxLife;
          p.size = size * (0.7 + Math.random() * 0.65);
          p.color = color;
          spawned++;
        }
      }
    },
    [],
  );

  const spawnTracer = useCallback(
    (
      x1: number,
      y1: number,
      z1: number,
      x2: number,
      y2: number,
      z2: number,
      color: string,
    ) => {
      const pool = tracerPoolRef.current;
      for (let i = 0; i < pool.length; i++) {
        if (!pool[i].active) {
          const tr = pool[i];
          tr.active = true;
          tr.x1 = x1;
          tr.y1 = y1;
          tr.z1 = z1;
          tr.x2 = x2;
          tr.y2 = y2;
          tr.z2 = z2;
          tr.maxLife = 0.065;
          tr.life = tr.maxLife;
          tr.color = color;
          return;
        }
      }
    },
    [],
  );

  const spawnCasingOrMag = useCallback(
    (
      ox: number,
      oy: number,
      oz: number,
      vx: number,
      vy: number,
      vz: number,
      kind: PoolCasing['kind'],
      colorOverride?: string,
    ) => {
      const pool = casingPoolRef.current;
      for (let i = 0; i < pool.length; i++) {
        if (!pool[i].active) {
          const c = pool[i];
          c.active = true;
          c.x = ox;
          c.y = oy;
          c.z = oz;
          c.vx = vx;
          c.vy = vy;
          c.vz = vz;
          c.rx = Math.random() * Math.PI;
          c.ry = Math.random() * Math.PI;
          c.rz = Math.random() * Math.PI;
          c.vrx =
            (Math.random() - 0.5) * (kind === 'mag' || kind === 'armor' ? 14 : 28);
          c.vry =
            (Math.random() - 0.5) * (kind === 'mag' || kind === 'armor' ? 12 : 26);
          c.life = kind === 'mag' || kind === 'armor' ? 4.2 : 2.6;
          c.kind = kind;
          c.color =
            colorOverride ??
            (kind === 'shell'
              ? '#dc2626'
              : kind === 'mag'
                ? '#1e293b'
                : kind === 'armor'
                  ? '#475569'
                  : '#f59e0b');
          return;
        }
      }
    },
    [],
  );

  const spawnMuzzleSmoke = useCallback(
    (
      ox: number,
      oy: number,
      oz: number,
      fwdX: number,
      fwdY: number,
      fwdZ: number,
      count = 3,
      scale = 1.0,
    ) => {
      const fxLvl = graphicsRef.current.effectsLevel;
      const effCount =
        fxLvl === 'low'
          ? Math.min(1, count)
          : fxLvl === 'high'
            ? Math.ceil(count * 1.25)
            : count;
      const pool = smokePoolRef.current;
      let spawned = 0;
      for (let i = 0; i < pool.length && spawned < effCount; i++) {
        if (!pool[i].active) {
          const sm = pool[i];
          sm.active = true;
          sm.x = ox + (Math.random() - 0.5) * 0.06;
          sm.y = oy + (Math.random() - 0.5) * 0.05;
          sm.z = oz + (Math.random() - 0.5) * 0.06;
          const push = (0.55 + Math.random() * 0.95) * scale;
          sm.vx = fwdX * push + (Math.random() - 0.5) * 0.45;
          sm.vy = fwdY * push * 0.5 + 0.55 + Math.random() * 0.55;
          sm.vz = fwdZ * push + (Math.random() - 0.5) * 0.45;
          sm.maxLife = 0.5 + Math.random() * 0.45;
          sm.life = sm.maxLife;
          sm.startSize = (0.07 + Math.random() * 0.04) * scale;
          sm.endSize = (0.28 + Math.random() * 0.16) * scale;
          sm.rot = Math.random() * Math.PI * 2;
          spawned++;
        }
      }
    },
    [],
  );

  const spawnBulletImpactFX = useCallback(
    (
      hx: number,
      hy: number,
      hz: number,
      surface: 'wall' | 'metal' | 'flesh',
    ) => {
      const pool = impactPoolRef.current;
      for (let i = 0; i < pool.length; i++) {
        if (!pool[i].active) {
          const im = pool[i];
          im.active = true;
          im.x = hx;
          im.y = hy;
          im.z = hz;
          im.maxLife = surface === 'flesh' ? 0.14 : 0.22;
          im.life = im.maxLife;
          im.size = surface === 'metal' ? 0.24 : 0.18;
          im.color =
            surface === 'metal'
              ? '#fde047'
              : surface === 'flesh'
                ? '#ef4444'
                : '#fbbf24';
          break;
        }
      }
      if (surface === 'wall') {
        spawnParticleBurst(hx, hy, hz, 7, '#facc15', 5.2, 0.085);
        spawnMuzzleSmoke(hx, hy, hz, 0, 0.4, 0, 1, 0.85);
        gameAudio.playBulletImpact('wall');
      } else if (surface === 'metal') {
        spawnParticleBurst(hx, hy, hz, 10, '#fef08a', 7.2, 0.095);
        spawnMuzzleSmoke(hx, hy, hz, 0, 0.45, 0, 1, 0.75);
        gameAudio.playBulletImpact('metal');
      }
    },
    [spawnParticleBurst, spawnMuzzleSmoke],
  );

  /** Directional stylized crimson spray traveling along the exact bullet/strike exit vector! */
  const spawnDirectionalCrimsonSpray = useCallback(
    (
      hx: number,
      hy: number,
      hz: number,
      dirX: number,
      dirY: number,
      dirZ: number,
      count = 7,
    ) => {
      const pool = particlePoolRef.current;
      let spawned = 0;
      for (let i = 0; i < pool.length && spawned < count; i++) {
        if (!pool[i].active) {
          const p = pool[i];
          p.active = true;
          p.x = hx;
          p.y = hy;
          p.z = hz;
          const spd = 3.2 + Math.random() * 4.4;
          p.vx = dirX * spd + (Math.random() - 0.5) * 1.9;
          p.vy = dirY * spd * 0.65 + 0.8 + Math.random() * 2.1;
          p.vz = dirZ * spd + (Math.random() - 0.5) * 1.9;
          p.maxLife = 0.24 + Math.random() * 0.28;
          p.life = p.maxLife;
          p.size = 0.055 + Math.random() * 0.055;
          p.color = spawned % 2 === 0 ? '#991b1b' : '#dc2626';
          spawned++;
        }
      }
    },
    [],
  );

  /** Places a small temporary crimson splatter decal on floor or nearby wall (ring-buffered). */
  const spawnTemporarySplatterDecal = useCallback(
    (
      x: number,
      y: number,
      z: number,
      isWall: boolean,
      wallFaceYaw = 0,
      scale = 1.0,
    ) => {
      const pool = decalPoolRef.current;
      const idx = decalCursorRef.current % pool.length;
      decalCursorRef.current = (idx + 1) % pool.length;
      const d = pool[idx];
      d.active = true;
      d.x = x;
      d.y = y;
      d.z = z;
      if (isWall) {
        d.rotX = 0;
        d.rotY = wallFaceYaw;
        d.rotZ = Math.random() * Math.PI * 2;
      } else {
        d.rotX = -Math.PI / 2;
        d.rotY = 0;
        d.rotZ = Math.random() * Math.PI * 2;
      }
      d.sizeX = (0.24 + Math.random() * 0.24) * scale;
      d.sizeZ = (0.22 + Math.random() * 0.22) * scale;
      d.maxLife = 8.5 + Math.random() * 2.5;
      d.life = d.maxLife;
    },
    [],
  );

  /**
   * Stamps an exact-location crimson hit mark onto the zombie's body at the exact point
   * of bullet/melee contact, emits directional spray, and leaves temporary floor/wall splatters!
   */
  const applyLocalizedZombieHitVisuals = useCallback(
    (
      zt: ZombieRuntime,
      hx: number,
      hy: number,
      hz: number,
      dirX: number,
      dirY: number,
      dirZ: number,
      hitZone: HitZone,
      shotDist: number,
    ) => {
      if (!zt.body || !isBodyAlive(zt.body)) return;
      const zp = zt.body.translation();
      const s = Math.max(0.5, zt.spec.scale);

      // Transform world hit coordinates into Zombie's exact local body space (facing -Z)
      const relX = (hx - zp.x) / s;
      const relY = THREE.MathUtils.clamp((hy - zp.y) / s, 0.22, 1.82);
      const relZ = (hz - zp.z) / s;
      const cosR = Math.cos(zt.rotY);
      const sinR = Math.sin(zt.rotY);
      let locX = relX * cosR - relZ * sinR;
      let locZ = relX * sinR + relZ * cosR;

      // Project cleanly onto the struck anatomical surface so the mark hugs the zombie mesh!
      if (hitZone === 'head') {
        locX = THREE.MathUtils.clamp(locX, -0.17, 0.17);
        locZ = THREE.MathUtils.clamp(locZ, -0.19, 0.17);
      } else if (hitZone === 'leftArm') {
        locX = THREE.MathUtils.clamp(locX, -0.44, -0.22);
        locZ = THREE.MathUtils.clamp(locZ, -0.18, 0.14);
      } else if (hitZone === 'rightArm') {
        locX = THREE.MathUtils.clamp(locX, 0.22, 0.44);
        locZ = THREE.MathUtils.clamp(locZ, -0.18, 0.14);
      } else if (hitZone === 'leftLeg' || hitZone === 'rightLeg') {
        locX = THREE.MathUtils.clamp(locX, -0.24, 0.24);
        locZ = THREE.MathUtils.clamp(locZ, -0.14, 0.14);
      } else {
        locX = THREE.MathUtils.clamp(locX, -0.25, 0.25);
        locZ = THREE.MathUtils.clamp(locZ, -0.18, 0.18);
      }

      // Stamp into the zombie's 6-slot localized impact ring buffer
      const mIdx = zt.anim.impactMarkCursor % 6;
      zt.anim.impactMarkCursor = (mIdx + 1) % 6;
      const mark = zt.anim.impactMarks[mIdx];
      if (mark) {
        mark.active = true;
        mark.x = locX;
        mark.y = relY;
        mark.z = locZ;
        mark.size = hitZone === 'head' ? 0.92 : 1.1;
      }

      // Emit light directional crimson spray along the strike/bullet direction
      spawnDirectionalCrimsonSpray(hx, hy, hz, dirX, dirY, dirZ, 7);

      // Leave a small temporary crimson splatter on the floor along the strike direction
      const floorBase =
        mapId === 'forest_manor' && zp.y > 7.2
          ? 8.0
          : zp.y > 3.2
            ? 4.0
            : 0.0;
      const dropDist = 0.45 + Math.random() * 0.95;
      spawnTemporarySplatterDecal(
        hx + dirX * dropDist,
        floorBase + 0.02,
        hz + dirZ * dropDist,
        false,
        0,
        shotDist < 6.5 ? 1.15 : 0.85,
      );

      // During close-range combat (< 7m), check for a nearby wall behind target & stamp a wall splatter!
      if (shotDist < 7.0) {
        const horizLen = Math.hypot(dirX, dirZ) || 1;
        const hdx = dirX / horizLen;
        const hdz = dirZ / horizLen;
        const wallD = raycastFacility3D(
          hx,
          hy,
          hz,
          hdx,
          0,
          hdz,
          2.9,
          simRef.current.doorsOpen,
          mapId,
        );
        if (wallD > 0.2 && wallD < 2.85) {
          const wx = hx + hdx * (wallD - 0.04);
          const wz = hz + hdz * (wallD - 0.04);
          const wy = THREE.MathUtils.clamp(hy, floorBase + 0.35, floorBase + 2.4);
          const faceYaw =
            Math.abs(hdx) > Math.abs(hdz)
              ? hdx > 0
                ? -Math.PI / 2
                : Math.PI / 2
              : hdz > 0
                ? Math.PI
                : 0;
          spawnTemporarySplatterDecal(wx, wy, wz, true, faceYaw, 1.05);
        }
      }
    },
    [spawnDirectionalCrimsonSpray, spawnTemporarySplatterDecal, mapId],
  );

  const repairWindowById = useCallback(
    (windowId: string): boolean => {
      const sim = simRef.current;
      if (isPaused || gameStateRef.current.status !== 'PLAYING' || sim.ended) {
        return false;
      }
      if (sim.repairCooldown > 0) return false;
      const winSpec = mapCfg.windows.find((w) => w.id === windowId);
      if (!winSpec) return false;
      const dist = Math.hypot(
        sim.playerPos.x - winSpec.wallPos[0],
        sim.playerPos.y - winSpec.wallPos[1],
        sim.playerPos.z - winSpec.wallPos[2],
      );
      if (dist > 4.6) {
        sim.toastAr = 'اقترب من الشباك لإصلاحه!';
        sim.toastTimer = 1.4;
        return false;
      }
      const cur = windowBoardsRef.current[windowId] ?? 0;
      if (cur >= MAX_WINDOW_BOARDS) return false;
      const next = cur + 1;
      windowBoardsRef.current = {...windowBoardsRef.current, [windowId]: next};
      setWindowBoards({...windowBoardsRef.current});
      sim.repairCooldown = 0.2;
      const repPts = sim.doublePointsTimer > 0 ? 50 : 25;
      sim.points += repPts;
      setGameState((prev) => ({...prev, score: prev.score + repPts}));
      gameAudio.playFootstepWood();
      if (next >= MAX_WINDOW_BOARDS) {
        gameAudio.playConfirmSelect();
        sim.toastAr = `تم تحصين الشباك بالكامل (5/5)! (+${repPts})`;
      } else {
        sim.toastAr = `إصلاح الشباك (${next}/${MAX_WINDOW_BOARDS}) (+${repPts} نقطة)`;
      }
      sim.toastTimer = 1.5;
      // Hammering a plank knocks any zombie currently grabbing/clinging to this window backward (#4)!
      zombiesMapRef.current.forEach((zt) => {
        if (
          zt.spec.windowId === windowId &&
          zt.anim.climbProgress < 1 &&
          (zt.anim.windowPhase === 'one_hand_grab' ||
            zt.anim.windowPhase === 'two_hand_cling' ||
            zt.anim.windowPhase === 'reclimb_jump')
        ) {
          zt.anim.windowPhase = 'window_fall';
          zt.anim.windowActionTimer = 0;
          zt.windowTimer = 1.05;
          zt.windowFallCount += 1;
          zt.fallThudPlayed = false;
          gameAudio.playZombieGripSlip();
        }
      });
      spawnParticleBurst(
        winSpec.wallPos[0],
        winSpec.wallPos[1] + 1.7,
        winSpec.wallPos[2],
        6,
        '#d97706',
        3.5,
        0.09,
      );
      return true;
    },
    [isPaused, gameStateRef, setGameState, onEarnXp, spawnParticleBurst, mapCfg],
  );

  const tearWindowBoard = useCallback((windowId: string) => {
    const cur = windowBoardsRef.current[windowId] ?? 0;
    if (cur <= 0) return;
    const nextB = Math.max(0, cur - 1);
    windowBoardsRef.current = {
      ...windowBoardsRef.current,
      [windowId]: nextB,
    };
    setWindowBoards({...windowBoardsRef.current});
  }, []);

  const unlockDoorById = useCallback((doorId: DoorId) => {
    simRef.current.doorsOpen[doorId] = true;
    setDoorsOpen((prev) => ({...prev, [doorId]: true}));
  }, []);

  const syncEquippedWeaponVisuals = useCallback(
    (activeId: WeaponId, slungId: WeaponId | null) => {
      setWeaponId(activeId);
      setBackWeaponId(slungId);
      setActiveUpgradeLevel(simRef.current.weaponUpgrades[activeId] ?? 0);
    },
    [],
  );

  /** Triggers a smooth, weight-grounded draw animation from waist/back/sling whenever acquiring or equipping a weapon! */
  const triggerWeaponDraw = useCallback((incomingId: WeaponId) => {
    const sim = simRef.current;
    const dur = getWeaponSwapPhaseDuration(incomingId);
    sim.swapPhase = 'draw';
    sim.swapDuration = dur;
    sim.swapTimer = dur;
    sim.swapSwitchedMid = true;
    playerAnimRef.current.swapPhase = 'draw';
    playerAnimRef.current.swapProgress = 0;
    playerAnimRef.current.swapAnim = 0.5;
    gameAudio.playWeaponSwitch(getWeaponCarryZone(incomingId), 'draw');
  }, []);

  const syncMagHidden = useCallback((hidden: boolean) => {
    playerAnimRef.current.hideMag = hidden;
    setHideMag(hidden);
  }, []);

  const registerZombie = useCallback(
    (
      id: number,
      spec: ZombieEntity,
      body: RapierRigidBody | null,
      group: THREE.Group | null,
      anim: ZombieAnimState,
    ) => {
      if (!body || !group) {
        zombiesMapRef.current.delete(id);
        return;
      }
      const existing = zombiesMapRef.current.get(id);
      if (existing) {
        existing.body = body;
        existing.group = group;
        existing.anim = anim;
      } else {
        const burstInside = Boolean(spec.spawnDirectlyInside);
        if (burstInside) {
          anim.climbProgress = 1;
        }
        zombiesMapRef.current.set(id, {
          spec,
          body,
          group,
          hp: spec.maxHp,
          rotY: spec.windowRotY,
          approachProgress: burstInside ? 1 : 0,
          attackCooldown: burstInside ? 0.55 : 0.3,
          attackHitApplied: false,
          tearTimer: 1.5, // Initial suspense pause before pulling the first plank!
          groanTimer: 2.0 + Math.random() * 4.0,
          curVx: 0,
          curVz: 0,
          steerX: -Math.sin(spec.windowRotY),
          steerZ: -Math.cos(spec.windowRotY),
          smoothSepX: 0,
          smoothSepZ: 0,
          smoothMoveRatio: 0,
          cachedUnderLow: false,
          cachedWallLean: 0,
          knockVx: 0,
          knockVz: 0,
          hitSlowTimer: 0,
          hitSlowFactor: 1.0,
          wasAirborne: false,
          airFallSpeed: 0,
          splinterEmitted: false,
          windowTimer: 0,
          windowFallCount: 0,
          windowDuckCd: 0,
          windowLateralOffset: (Math.random() - 0.5) * 1.15,
          roarCooldown: 2.0 + Math.random() * 5.0,
          noiseReactedAt: -10,
          shoveCooldown: 0,
          legInjuredTimer: 0,
          fallThudPlayed: false,
          spiderSurface: 'floor',
          spiderWallAxis: null,
          spiderTargetWallAxis: null,
          spiderSeekWall: spec.archetype === 'spider' && Math.random() < 0.55,
          spiderClimbTimer: spec.archetype === 'spider' ? 0.6 + Math.random() * 1.4 : 0,
          spiderDropVy: 0,
          spiderPos: new THREE.Vector3(...spec.spawnPos),
          spiderNormal: new THREE.Vector3(0, 1, 0),
          spiderCurNormal: new THREE.Vector3(0, 1, 0),
          spiderForward: new THREE.Vector3(
            -Math.sin(spec.windowRotY),
            0,
            -Math.cos(spec.windowRotY),
          ),
          anim,
        });
      }
    },
    [],
  );

  const registerPropBody = useCallback(
    (
      id: string,
      body: RapierRigidBody | null,
      kind: PhysicsPropSpec['kind'],
    ) => {
      if (!body) {
        propsMapRef.current.delete(id);
        return;
      }
      propsMapRef.current.set(id, {
        id,
        kind,
        body,
        hp: kind === 'explosive' ? 48 : 9999,
        exploded: false,
      });
    },
    [],
  );

  const pushRagdoll = useCallback((ragdoll: RagdollEntity) => {
    setRagdolls((prev) => {
      const cap = Math.max(2, graphicsRef.current.maxRagdolls || MAX_RAGDOLLS);
      const next = [...prev, ragdoll];
      if (next.length > cap) {
        return next.slice(next.length - cap);
      }
      return next;
    });
  }, []);

  const removePropById = useCallback((propId: string) => {
    setPropsList((prev) => prev.filter((item) => item.id !== propId));
  }, []);

  const replenishExplosives = useCallback(() => {
    setPropsList((prev) => {
      const existingIds = new Set(prev.map((p) => p.id));
      const missingExplosives = mapCfg.props.filter(
        (p) => p.kind === 'explosive' && !existingIds.has(p.id),
      );
      if (missingExplosives.length === 0) return prev;
      return [...prev, ...missingExplosives];
    });
  }, [mapCfg]);

  const handlePlayerDefeat = useCallback(
    (
      px: number,
      py: number,
      pz: number,
      rotY: number,
      pushX: number,
      pushZ: number,
      slungWeapon: WeaponId | null,
    ) => {
      setPlayerAlive(false);
      const cId = charStateRef.current.id;
      const cSpec = CHARACTERS[cId];
      pushRagdoll({
        id: simRef.current.nextEntityId++,
        position: [px, Math.max(0.08, py + 0.08), pz],
        rotY,
        scale: cId === 'zoro' ? 1.08 : 1.0,
        skinColor: cSpec.skinColor,
        clothesColor: cSpec.outfitColor,
        pantsColor: cSpec.gloveColor,
        impulse: {x: pushX * 8, y: 0.4, z: pushZ * 8},
        hitZone: 'torso',
        detached: {
          headGear: false,
          leftArm: false,
          rightArm: false,
          leftLeg: false,
          rightLeg: false,
        },
        spin: {x: 2.5, y: 2, z: -2.5},
        createdAt: performance.now(),
        isPlayer: true,
        backWeaponId: slungWeapon,
      });
      window.setTimeout(() => {
        setGameState((prev) => ({...prev, status: 'GAME_OVER'}));
      }, 950);
    },
    [pushRagdoll, setGameState],
  );

  const tryTriggerCharacterBark = useCallback((event: CharacterBarkEvent) => {
    const sim = simRef.current;
    const now = sim.elapsedSec;
    if (sim.voiceLineTimer > 0) return;
    if (now < sim.globalBarkCooldownUntil) return;
    const attemptUntil = sim.barkAttemptCooldowns[event] ?? 0;
    if (now < attemptUntil) return;
    sim.barkAttemptCooldowns[event] = now + 4.5;
    // Probabilistic 25% chance when eligible condition is met
    if (Math.random() >= 0.25) return;

    const cid = charStateRef.current.id;
    const cSpec = CHARACTERS[cid];
    sim.globalBarkCooldownUntil = now + 35.0;
    sim.voiceLine = {
      characterId: cid,
      speakerAr: cSpec.nameAr,
      textAr: CHARACTER_BARKS[cid][event],
      accentColor: cSpec.accentColor,
      expression: 'normal',
    };
    sim.voiceLineTimer = 2.5;
    sim.voiceLineDuration = 2.5;
  }, []);

  /**
   * Rare (10% probability) third-person reflective lines from Caesar about Sisi
   * or from Sisi about Caesar during gameplay. Respects the 35s global bark cooldown.
   */
  const tryTriggerThirdPersonBark = useCallback(() => {
    const sim = simRef.current;
    const now = sim.elapsedSec;
    if (sim.voiceLineTimer > 0) return;
    if (now < sim.globalBarkCooldownUntil) return;
    const cid = charStateRef.current.id;
    const lines = THIRD_PERSON_BARKS[cid];
    if (!lines || lines.length === 0) return;
    // Strict low 10% chance so these moments feel rare & meaningful
    if (Math.random() >= 0.1) return;

    let idx = Math.floor(Math.random() * lines.length);
    if (lines.length > 1 && idx === sim.lastThirdPersonIdx) {
      idx = (idx + 1) % lines.length;
    }
    sim.lastThirdPersonIdx = idx;
    const cSpec = CHARACTERS[cid];
    sim.globalBarkCooldownUntil = now + 35.0;
    sim.voiceLine = {
      characterId: cid,
      speakerAr: cSpec.nameAr,
      textAr: lines[idx],
      accentColor: cSpec.accentColor,
      expression: 'emotional',
    };
    sim.voiceLineTimer = 3.8;
    sim.voiceLineDuration = 3.8;
  }, []);

  /** Triggers Shalban's random goofy story when the player talks to him ([T] / [E] / Talk button). */
  const triggerGoofyStory = useCallback(() => {
    const sim = simRef.current;
    const stories = GOOFY_COMPANION.stories;
    if (stories.length === 0) return;
    let idx = Math.floor(Math.random() * stories.length);
    if (stories.length > 1 && idx === sim.goofyStoryIdx) {
      idx = (idx + 1) % stories.length;
    }
    sim.goofyStoryIdx = idx;
    sim.goofyFollowupTimer = 0;
    sim.goofyFollowupText = null;
    sim.voiceLine = {
      characterId: GOOFY_COMPANION.id,
      speakerAr: GOOFY_COMPANION.nameAr,
      textAr: stories[idx],
      accentColor: GOOFY_COMPANION.accentColor,
      expression: 'goofy',
    };
    sim.voiceLineTimer = 6.2;
    sim.voiceLineDuration = 6.2;
    sim.goofyTalkTimer = 3.2;
    goofyAnimRef.current.mood = 'talking';
    gameAudio.playGoofyChuckle();
  }, []);

  /**
   * Comical friendly-fire immune reaction when accidentally shot/hit by the player:
   * - VERY FIRST HIT ONLY: "اخ عم تغدر فيني ؟!!" followed immediately by "اا صحي انت ضايف ميزه اني ما انصاب منك يا كفوووو"
   * - SUBSEQUENT HITS: playful immunity reminders without ever repeating "عم تغدر فيني"!
   */
  const triggerGoofyFriendlyFireReaction = useCallback(() => {
    const sim = simRef.current;
    if (sim.goofyFriendlyFireCd > 0) return;
    sim.goofyFriendlyFireCd = 6.5;
    goofyAnimRef.current.stumbleTimer = 0.65;

    if (!sim.goofyFirstHitDone) {
      sim.goofyFirstHitDone = true;
      sim.goofyTalkTimer = 4.8;
      goofyAnimRef.current.mood = 'confused';
      sim.voiceLine = {
        characterId: GOOFY_COMPANION.id,
        speakerAr: GOOFY_COMPANION.nameAr,
        textAr: GOOFY_COMPANION.friendlyFireLine1,
        accentColor: '#facc15',
        expression: 'panicked',
      };
      sim.voiceLineTimer = 2.05;
      sim.voiceLineDuration = 2.05;
      sim.goofyFollowupTimer = 2.0;
      sim.goofyFollowupText = GOOFY_COMPANION.friendlyFireLine2;
    } else {
      const altLines = GOOFY_COMPANION.friendlyFireSubsequentLines;
      const line = altLines[sim.goofySubsequentHitIdx % altLines.length];
      sim.goofySubsequentHitIdx += 1;
      sim.goofyTalkTimer = 2.6;
      sim.goofyFollowupTimer = 0;
      sim.goofyFollowupText = null;
      if (sim.goofyDeliveryPhase === 'idle') {
        goofyAnimRef.current.mood = 'confused';
      }
      sim.voiceLine = {
        characterId: GOOFY_COMPANION.id,
        speakerAr: GOOFY_COMPANION.nameAr,
        textAr: line,
        accentColor: '#facc15',
        expression: 'goofy',
      };
      sim.voiceLineTimer = 3.2;
      sim.voiceLineDuration = 3.2;
    }

    gameAudio.playGoofyChuckle();
    spawnParticleBurst(
      sim.goofyPos.x,
      sim.goofyPos.y + 1.25,
      sim.goofyPos.z,
      8,
      '#fde047',
      4.2,
      0.09,
    );
  }, [spawnParticleBurst]);

  /**
   * When a Large-Belly Bloater is defeated, it bursts and randomly spawns:
   *  - 1 Fast Spider (1/3 chance)
   *  - 3 Fast Spiders (1/3 chance)
   *  - 1 Winged Dragon Enemy (1/3 chance)
   */
  const spawnBloaterBurstMinions = useCallback(
    (bx: number, by: number, bz: number, rotY: number) => {
      const sim = simRef.current;
      const dSpec = diffSpecRef.current;
      const waveScale = (1 + (sim.wave - 1) * 0.13) * dSpec.zombieHpMult;
      const speedBonus = Math.min(1.4, (sim.wave - 1) * 0.1);
      const spdMult = dSpec.zombieSpeedMult;
      const dmgMult = dSpec.zombieDamageMult;
      const gb = mapCfg.grenadeBounds;
      const floorNum = getFloorForY(by, mapId);
      const baseFloorY = floorNum === 3 ? 8.05 : floorNum === 2 ? 4.05 : 0.08;
      const roll = Math.random();
      const spawnedSpecs: ZombieEntity[] = [];

      const makeSafePos = (ox: number, oz: number): [number, number, number] => [
        THREE.MathUtils.clamp(bx + ox, gb.minX + 0.5, gb.maxX - 0.5),
        baseFloorY,
        THREE.MathUtils.clamp(bz + oz, gb.minZ + 0.5, gb.maxZ - 0.5),
      ];

      if (roll < 1 / 3) {
        // Outcome 1: 1 Fast Spider
        const pos = makeSafePos(0, 0);
        spawnedSpecs.push({
          id: sim.nextEntityId++,
          archetype: 'spider',
          windowId: mapCfg.windows[0]?.id ?? 'burst',
          floor: floorNum,
          spawnPos: pos,
          yardPos: pos,
          windowOuterPos: pos,
          windowInnerPos: pos,
          windowRotY: rotY,
          spawnDirectlyInside: true,
          maxHp: Math.round(38 * waveScale),
          speed: (5.5 + speedBonus * 0.7) * 0.85 * spdMult,
          damage: Math.max(5, Math.round(9 * dmgMult)),
          mass: 5.5,
          scale: 0.95,
          skinColor: '#18181b',
          clothesColor: '#27142b',
          pantsColor: '#18181b',
          eyeColor: '#ef4444',
          points: 70,
        });
        gameAudio.playSpiderHiss();
        sim.toastAr = 'انفجر الزومبي المنتفخ! خرج عنكبوت سريع!';
        sim.toastTimer = 3.2;
      } else if (roll < 2 / 3) {
        // Outcome 2: 3 Fast Spiders scattered in a 120° ring
        for (let k = 0; k < 3; k++) {
          const ang = rotY + (k / 3) * Math.PI * 2;
          const pos = makeSafePos(Math.cos(ang) * 0.85, Math.sin(ang) * 0.85);
          spawnedSpecs.push({
            id: sim.nextEntityId++,
            archetype: 'spider',
            windowId: mapCfg.windows[0]?.id ?? 'burst',
            floor: floorNum,
            spawnPos: pos,
            yardPos: pos,
            windowOuterPos: pos,
            windowInnerPos: pos,
            windowRotY: ang,
            spawnDirectlyInside: true,
            maxHp: Math.round(32 * waveScale),
            speed: (5.3 + speedBonus * 0.65 + k * 0.2) * 0.85 * spdMult,
            damage: Math.max(5, Math.round(8 * dmgMult)),
            mass: 5.2,
            scale: 0.88 + (k % 2) * 0.08,
            skinColor: '#18181b',
            clothesColor: '#27142b',
            pantsColor: '#18181b',
            eyeColor: '#ef4444',
            points: 60,
          });
        }
        gameAudio.playSpiderHiss();
        sim.toastAr = 'انفجر الزومبي المنتفخ! خرجت 3 عناكب سريعة!';
        sim.toastTimer = 3.4;
      } else {
        // Outcome 3: 1 Winged Dragon Enemy!
        const pos = makeSafePos(0, 0);
        spawnedSpecs.push({
          id: sim.nextEntityId++,
          archetype: 'dragon',
          windowId: mapCfg.windows[0]?.id ?? 'burst',
          floor: floorNum,
          spawnPos: pos,
          yardPos: pos,
          windowOuterPos: pos,
          windowInnerPos: pos,
          windowRotY: rotY,
          spawnDirectlyInside: true,
          maxHp: Math.round(215 * waveScale),
          speed: (3.6 + speedBonus * 0.45) * 0.85 * spdMult,
          damage: Math.max(8, Math.round(20 * dmgMult)),
          mass: 24.0,
          scale: 1.0,
          skinColor: '#7f1d1d',
          clothesColor: '#5c1118',
          pantsColor: '#450a0a',
          eyeColor: '#fde047',
          points: 260,
        });
        gameAudio.playDragonRoar(true);
        spawnParticleBurst(bx, by + 1.2, bz, 22, '#f97316', 9.0, 0.2);
        sim.toastAr = 'انفجر الزومبي المنتفخ! ظهر تنين ناري مرعب!';
        sim.toastTimer = 3.8;
      }

      setZombies((prev) => [...prev, ...spawnedSpecs]);
    },
    [mapCfg, mapId, spawnParticleBurst],
  );

  const maybeSpawnPowerupDrop = useCallback(
    (x: number, y: number, z: number) => {
      if (powerupDropsRef.current.length >= 4) return;
      const roll = Math.random();
      let kind: PowerupDropKind | null = null;
      // Rare pickups (~1 in 234 kills each for Kaboom, Double Points, Insta-Kill)
      // Max Ammo is the more common/average drop (~1 in 24 kills)
      if (roll < RARE_POWERUP_DROP_PROB) {
        kind = 'kaboom';
      } else if (roll < RARE_POWERUP_DROP_PROB * 2) {
        kind = 'double_points';
      } else if (roll < RARE_POWERUP_DROP_PROB * 3) {
        kind = 'insta_kill';
      } else if (roll < RARE_POWERUP_DROP_PROB * 3 + MAX_AMMO_DROP_PROB) {
        kind = 'max_ammo';
      }
      if (!kind) return;

      const gb = mapCfg.grenadeBounds;
      const fl = getFloorForY(y, mapId);
      const dropY = (fl === 3 ? 8.0 : fl === 2 ? 4.0 : 0.0) + 0.85;
      const dropX = THREE.MathUtils.clamp(x, gb.minX + 0.6, gb.maxX - 0.6);
      const dropZ = THREE.MathUtils.clamp(z, gb.minZ + 0.6, gb.maxZ - 0.6);
      const entity: PowerupDropEntity = {
        id: simRef.current.nextEntityId++,
        kind,
        position: [dropX, dropY, dropZ],
        spawnedAt: simRef.current.elapsedSec,
        durationSec: 26.0,
      };
      powerupDropsRef.current = [...powerupDropsRef.current, entity];
      setPowerupDrops(powerupDropsRef.current);
      gameAudio.playPowerupSpawn();
      spawnParticleBurst(
        dropX,
        dropY,
        dropZ,
        14,
        POWERUP_DROP_META[kind].glow,
        5.0,
        0.14,
      );
    },
    [mapCfg, mapId, spawnParticleBurst],
  );

  const removePowerupDropById = useCallback((dropId: number) => {
    powerupDropsRef.current = powerupDropsRef.current.filter(
      (d) => d.id !== dropId,
    );
    setPowerupDrops(powerupDropsRef.current);
  }, []);

  const eliminateZombie = useCallback(
    (
      id: number,
      impX: number,
      impY: number,
      impZ: number,
      hitZone: HitZone,
      allowAirborneLaunch = false,
      suppressDrops = false,
      bankToShalban = false,
    ) => {
      const rt = zombiesMapRef.current.get(id);
      if (!rt) return;

      let rx = rt.spec.windowInnerPos[0];
      let ry = rt.spec.windowInnerPos[1] + 0.05;
      let rz = rt.spec.windowInnerPos[2];
      if (rt.body && isBodyAlive(rt.body)) {
        const p = rt.body.translation();
        rx = p.x;
        ry = Math.max(0.05, p.y);
        rz = p.z;
      }

      const ragdollForceScale = getConfig('ragdollForceScale');
      const arch = rt.spec.archetype;

      zombiesMapRef.current.delete(id);
      setZombies((prev) => prev.filter((z) => z.id !== id));

      if (arch === 'bloater') {
        // Large-Belly Bloater bursts dramatically & spawns 1 spider, 3 spiders, or a dragon!
        simRef.current.camShake = Math.min(1.2, simRef.current.camShake + 0.65);
        spawnParticleBurst(rx, ry + 1.1, rz, 26, '#84cc16', 9.0, 0.2);
        spawnParticleBurst(rx, ry + 1.0, rz, 18, '#f59e0b', 7.5, 0.16);
        spawnParticleBurst(rx, ry + 0.9, rz, 12, '#991b1b', 6.5, 0.14);
        spawnMuzzleSmoke(rx, ry + 1.1, rz, 0, 1.1, 0, 5, 1.7);
        if (!suppressDrops) {
          spawnBloaterBurstMinions(rx, ry, rz, rt.rotY);
        }
      } else if (arch === 'spider') {
        const sn = rt.spiderCurNormal;
        const sc = 0.38 * rt.spec.scale;
        spawnParticleBurst(
          rx + sn.x * sc,
          ry + sn.y * sc,
          rz + sn.z * sc,
          16,
          '#84cc16',
          6.5,
          0.12,
        );
        spawnParticleBurst(
          rx + sn.x * sc,
          ry + sn.y * sc,
          rz + sn.z * sc,
          10,
          '#27272a',
          5.5,
          0.1,
        );
      } else if (arch === 'dragon') {
        simRef.current.camShake = Math.min(1.2, simRef.current.camShake + 0.55);
        spawnParticleBurst(rx, ry + 1.3, rz, 28, '#f97316', 10.0, 0.22);
        spawnParticleBurst(rx, ry + 1.35, rz, 18, '#fde047', 8.5, 0.16);
        spawnMuzzleSmoke(rx, ry + 1.3, rz, 0, 1.2, 0, 6, 1.9);
      } else {
        const ragId = simRef.current.nextEntityId++;
        pushRagdoll({
          id: ragId,
          position: [rx, ry, rz],
          rotY: rt.rotY,
          scale: rt.spec.scale,
          skinColor: rt.spec.skinColor,
          clothesColor: rt.spec.clothesColor,
          pantsColor: rt.spec.pantsColor,
          impulse: allowAirborneLaunch
            ? {x: impX, y: impY, z: impZ}
            : {
                x: impX * ragdollForceScale * 1.15,
                y: THREE.MathUtils.clamp(impY * ragdollForceScale, -3.5, 0.35),
                z: impZ * ragdollForceScale * 1.15,
              },
          hitZone,
          detached: {...rt.anim.detached},
          spin: {
            x: (Math.random() - 0.5) * (allowAirborneLaunch ? 9.5 : 4.0),
            y: (Math.random() - 0.5) * (allowAirborneLaunch ? 11.0 : 4.5),
            z: (Math.random() - 0.5) * (allowAirborneLaunch ? 9.5 : 4.0),
          },
          createdAt: performance.now(),
          allowAirborneLaunch,
        });
      }

      const ptsMult = simRef.current.doublePointsTimer > 0 ? 2 : 1;
      const bonus = hitZone === 'head' ? 50 : 0;
      const earned = (rt.spec.points + bonus) * ptsMult;
      if (bankToShalban) {
        // Shalban banks collected points internally and delivers them every 3 minutes via yellow hand aura!
        simRef.current.goofyBankedPoints += earned;
      } else {
        simRef.current.points += earned;
        simRef.current.hitStop = 0.015;
        if (hitZone === 'head' && arch !== 'bloater') {
          simRef.current.toastAr = `إصابة رأس قاضية! (+${50 * ptsMult})`;
          simRef.current.toastTimer = 1.4;
        }
        setGameState((prev) => ({...prev, score: prev.score + earned}));
      }

      // Roll for zombie defeat power-up drop (Max Ammo common; Kaboom / Double Points / Insta-Kill rare ~1/234 each!)
      if (!suppressDrops) {
        maybeSpawnPowerupDrop(rx, ry, rz);
      }

      // Track rapid multi-kills: `horde_clear` ONLY triggers at 10+ kills within 5 consecutive seconds (or full wave clear)
      const nowSec = simRef.current.elapsedSec;
      const rk = simRef.current.recentKillTimes.filter((t) => nowSec - t <= 5.0);
      rk.push(nowSec);
      simRef.current.recentKillTimes = rk;
      if (rk.length >= 10) {
        simRef.current.recentKillTimes = [];
        tryTriggerCharacterBark('horde_clear');
      }

      // Progressive kill-based character leveling (Lv2 = 100 kills, Lv3 = 150 kills, Lv4 = 200 kills...)
      onEarnXp(1);

      // Hardcore (Zoro) 500-Kill Reward Tracker: Grant Groza immediately upon reaching 500 kills (Survival Hardcore only)!
      if (gameMode === 'survival' && diffSpecRef.current.id === 'hardcore') {
        const wasUnlocked = grozaUnlockedRef.current;
        const nextTotal = hardcoreKillsRef.current + 1;
        onHardcoreKill();
        if (!wasUnlocked && nextTotal >= HARDCORE_GROZA_KILLS_REQ) {
          grozaUnlockedRef.current = true;
          const simNow = simRef.current;
          const gConcrete: ConcreteTier =
            loadoutRef.current.customizations.groza?.concreteLevel ?? 0;
          const gMag = getEffectiveWeaponMagSize('groza', gConcrete);
          const gSlot = {
            id: 'groza' as WeaponId,
            ammo: gMag,
            reserve: gMag * 8,
          };
          if (simNow.slots[1] === null) {
            simNow.slots[1] = gSlot;
            simNow.activeSlot = 1;
            syncEquippedWeaponVisuals('groza', simNow.slots[0].id);
          } else {
            simNow.slots[simNow.activeSlot] = gSlot;
            const other = simNow.slots[simNow.activeSlot === 0 ? 1 : 0];
            syncEquippedWeaponVisuals('groza', other ? other.id : null);
          }
          simNow.reloadTimer = 0;
          simNow.reloadStage = 0;
          syncMagHidden(false);
          triggerWeaponDraw('groza');
          gameAudio.playVictoryFanfare();
          spawnParticleBurst(
            simNow.playerPos.x,
            simNow.playerPos.y + 1.2,
            simNow.playerPos.z,
            26,
            '#ef4444',
            8.0,
            0.18,
          );
          simNow.toastAr =
            '💀 مبروك 500 قتلة في هارد كور! تم منحك Groza فوراً ودخل رشاش MJ3 💎 «من يستحقه سيأخذه» صندوق الأسلحة!';
          simNow.toastTimer = 6.5;
        }
      }

      gameAudio.playZombieKillRandom(hitZone === 'head', arch, id);
      if (arch !== 'bloater' && arch !== 'spider' && arch !== 'dragon') {
        spawnParticleBurst(
          rx,
          ry + (hitZone === 'head' ? 1.55 : 1.05),
          rz,
          10,
          hitZone === 'head' ? '#facc15' : '#b91c1c',
          5.5,
          0.14,
        );
      }
    },
    [
      pushRagdoll,
      setGameState,
      onEarnXp,
      onHardcoreKill,
      syncEquippedWeaponVisuals,
      triggerWeaponDraw,
      syncMagHidden,
      spawnParticleBurst,
      spawnMuzzleSmoke,
      spawnBloaterBurstMinions,
      maybeSpawnPowerupDrop,
      tryTriggerCharacterBark,
    ],
  );

  const triggerExplosion = useCallback(
    (ex: number, ey: number, ez: number, radius: number, power: number) => {
      // Multi-stage Mechanical Detonation: layered SFX + 3D fireball/shockwave + shrapnel + smoke column!
      gameAudio.playMechanicalExplosion();
      simRef.current.lastNoise = {
        x: ex,
        y: ey,
        z: ez,
        time: simRef.current.elapsedSec,
        radius: 28,
      };
      simRef.current.camShake = Math.min(1.5, simRef.current.camShake + 1.05);
      blastRef.current = {
        active: true,
        x: ex,
        y: ey,
        z: ez,
        radius,
        progress: 0,
      };
      // Bright fiery sparks + hot metal fragments + dense dust & rising explosion smoke
      spawnParticleBurst(ex, ey + 0.45, ez, 26, '#f97316', 11.5, 0.22);
      spawnParticleBurst(ex, ey + 0.6, ez, 16, '#fef08a', 13.5, 0.14);
      spawnParticleBurst(ex, ey + 0.3, ez, 14, '#475569', 8.5, 0.16);
      spawnMuzzleSmoke(ex, ey + 0.65, ez, 0, 1.4, 0, 7, 2.2);
      for (let s = 0; s < 6; s++) {
        const ang = (s / 6) * Math.PI * 2 + Math.random() * 0.4;
        spawnCasingOrMag(
          ex,
          ey + 0.4,
          ez,
          Math.cos(ang) * (5 + Math.random() * 4),
          4.5 + Math.random() * 3.5,
          Math.sin(ang) * (5 + Math.random() * 4),
          'armor',
          '#334155',
        );
      }

      const chainList: Array<{x: number; y: number; z: number; id: string}> =
        [];
      propsMapRef.current.forEach((pr) => {
        if (!pr.body || !isBodyAlive(pr.body) || pr.exploded) return;
        const p = pr.body.translation();
        const dist = Math.hypot(p.x - ex, p.y - ey, p.z - ez);
        if (dist < radius && dist > 0.05) {
          const falloff = 1 - dist / radius;
          const nx = (p.x - ex) / dist;
          const nz = (p.z - ez) / dist;
          const force = power * 0.85 * falloff;
          pr.body.applyImpulse(
            toVec3({x: nx * force, y: 4.5 + force * 0.25, z: nz * force}),
            true,
          );
          pr.body.applyTorqueImpulse(
            toVec3({
              x: (Math.random() - 0.5) * 12,
              y: (Math.random() - 0.5) * 12,
              z: (Math.random() - 0.5) * 12,
            }),
            true,
          );
          if (pr.kind === 'explosive' && dist < radius * 0.85) {
            pr.exploded = true;
            chainList.push({x: p.x, y: p.y, z: p.z, id: pr.id});
          }
        }
      });

      const toKill: Array<{
        id: number;
        ix: number;
        iy: number;
        iz: number;
      }> = [];
      const shockOuterRadius = radius * 1.85;
      zombiesMapRef.current.forEach((zt, zid) => {
        if (!zt.body || !isBodyAlive(zt.body)) return;
        const zp = zt.body.translation();
        const dist = Math.hypot(zp.x - ex, zp.y - ey, zp.z - ez);
        if (dist < radius) {
          const falloff = 1 - dist / radius;
          const inv = dist > 0.05 ? 1 / dist : 1;
          const nx = dist > 0.05 ? (zp.x - ex) * inv : Math.cos(zid);
          const nz = dist > 0.05 ? (zp.z - ez) * inv : Math.sin(zid);
          const dmg = 145 * falloff + 45;
          zt.hp -= dmg;
          zt.anim.hitFlash = 1;
          zt.anim.knockdown = 1.45;
          zt.anim.getUpProgress = 0;
          zt.anim.blastRecoilTimer = 0.85;
          const imp = Math.min(18, power * (0.55 + falloff * 0.55));
          if (zt.hp <= 0) {
            toKill.push({
              id: zid,
              ix: nx * imp,
              iy: 1.5 + falloff * 1.4,
              iz: nz * imp,
            });
          } else {
            zt.knockVx += nx * 7.8 * falloff;
            zt.knockVz += nz * 7.8 * falloff;
            // Knock climbing zombies off windows (#4) & spiders off walls/ceilings!
            if (zt.anim.climbProgress < 1 && zt.approachProgress >= 1) {
              zt.anim.windowPhase = 'window_fall';
              zt.anim.windowActionTimer = 0;
              zt.windowTimer = 1.1;
              zt.fallThudPlayed = false;
            }
            if (
              zt.spec.archetype === 'spider' &&
              (zt.spiderSurface === 'wall' || zt.spiderSurface === 'ceiling')
            ) {
              zt.spiderSurface = 'drop';
              zt.spiderWallAxis = null;
              zt.spiderDropVy = -2.2;
              zt.spiderNormal.set(0, 1, 0);
              zt.spiderClimbTimer = 3.0 + Math.random() * 2.5;
            }
          }
        } else if (dist < shockOuterRadius) {
          // #13 Outer shockwave ring: surviving zombies shield face & step/stumble backward!
          const inv = dist > 0.05 ? 1 / dist : 1;
          const nx = (zp.x - ex) * inv;
          const nz = (zp.z - ez) * inv;
          const outerFalloff = 1 - (dist - radius) / Math.max(0.5, shockOuterRadius - radius);
          zt.anim.blastRecoilTimer = Math.max(zt.anim.blastRecoilTimer, 0.78);
          zt.anim.stagger = Math.min(1.2, zt.anim.stagger + 0.7);
          zt.anim.staggerBack = Math.min(1.2, zt.anim.staggerBack + 0.85);
          zt.knockVx += nx * (3.8 + outerFalloff * 3.0);
          zt.knockVz += nz * (3.8 + outerFalloff * 3.0);
        }
      });

      toKill.forEach((k) =>
        eliminateZombie(k.id, k.ix, Math.max(12, k.iy * 5), k.iz, 'torso', true),
      );

      // If player's explosion hits Shalban, he stays completely immune & delivers his comical reaction!
      {
        const gp = simRef.current.goofyPos;
        if (Math.hypot(gp.x - ex, gp.y - ey, gp.z - ez) < radius) {
          triggerGoofyFriendlyFireReaction();
        }
      }

      if (chainList.length > 0) {
        const removeIds = new Set(chainList.map((c) => c.id));
        setPropsList((prev) => prev.filter((p) => !removeIds.has(p.id)));
        chainList.forEach((c) => {
          window.setTimeout(() => {
            if (!simRef.current.ended) {
              triggerExplosion(c.x, c.y, c.z, 5.4, 24);
            }
          }, 120);
        });
      }
    },
    [
      eliminateZombie,
      spawnParticleBurst,
      spawnMuzzleSmoke,
      spawnCasingOrMag,
      triggerGoofyFriendlyFireReaction,
    ],
  );

  const spawnZombieFromWindow = useCallback(() => {
    const sim = simRef.current;
    const isCampaign = gameMode === 'campaign';
    const stageCfg = isCampaign
      ? sim.campaignStage === 1 && sim.campaignSubStage === 'lounge'
        ? CAMPAIGN_LOUNGE_WAVE
        : CAMPAIGN_STAGES[sim.campaignStage]
      : null;

    let pool = mapCfg.windows;
    if (stageCfg) {
      const stageWins = mapCfg.windows.filter((w) =>
        stageCfg.spawnZones.includes(w.zone),
      );
      if (stageWins.length > 0) pool = stageWins;
    } else {
      const unlockedZones: Array<0 | 1 | 2 | 3 | 4 | 5 | 6> = [0];
      if (mapId === 'forest_manor') {
        if (sim.doorsOpen.door1) unlockedZones.push(2);
        if (sim.doorsOpen.door4) unlockedZones.push(3);
        if (sim.doorsOpen.door5) unlockedZones.push(4);
        if (sim.doorsOpen.door6) unlockedZones.push(5);
        if (sim.doorsOpen.door8) unlockedZones.push(6);
      } else {
        if (sim.doorsOpen.door3) unlockedZones.push(1);
        if (sim.doorsOpen.door2) unlockedZones.push(2);
        if (sim.doorsOpen.door4) unlockedZones.push(3);
        if (sim.doorsOpen.door6) unlockedZones.push(4);
        if (sim.doorsOpen.door7) unlockedZones.push(5);
        if (sim.doorsOpen.door8) unlockedZones.push(6);
      }

      const pZone = getZoneForPoint(
        sim.playerPos.x,
        sim.playerPos.y,
        sim.playerPos.z,
        mapId,
      );
      const zoneWindows = mapCfg.windows.filter((w) =>
        unlockedZones.includes(w.zone),
      );
      const localWindows = zoneWindows.filter((w) => w.zone === pZone);
      pool =
        localWindows.length > 0 && Math.random() < 0.72
          ? localWindows
          : zoneWindows;
    }
    let chosenWin = pool[Math.floor(Math.random() * pool.length)];
    if (stageCfg && pool.length > 0) {
      // Rotate smoothly across all rooms in the stage so zombies emerge gradually across rooms ("شوي شوي")!
      chosenWin = pool[sim.campaignWindowCursor % pool.length];
      sim.campaignWindowCursor += 1;
    }

    const r = Math.random();
    let archetype: ZombieArchetype = 'walker';
    const bloaterChance = stageCfg
      ? stageCfg.bloaterChance
      : mapId === 'forest_manor'
        ? Math.min(0.34, 0.24 + (sim.wave - 1) * 0.025)
        : Math.min(0.14, Math.max(0, (sim.wave - 2) * 0.03));
    const bruteChance = stageCfg
      ? stageCfg.bruteChance
      : Math.min(0.24, Math.max(0, (sim.wave - 2) * 0.05));
    const runnerChance = stageCfg
      ? stageCfg.runnerChance
      : Math.min(0.36, Math.max(0, (sim.wave - 1) * 0.08));
    const spiderChance = stageCfg ? 0.13 : 0.11;
    if (r < bloaterChance) {
      archetype = 'bloater';
    } else if (r < bloaterChance + bruteChance) {
      archetype = 'brute';
    } else if (r < bloaterChance + bruteChance + runnerChance) {
      archetype = 'runner';
    } else if (r < bloaterChance + bruteChance + runnerChance + spiderChance) {
      archetype = 'spider';
    }

    // Pale desiccated gray-green undead skin + varied dirty/blood-stained tattered clothes!
    const skinPalette = ['#8c9888', '#98a192', '#7e8a7f', '#92988b'];
    const clothesPalette = [
      '#4f2020',
      '#3d414a',
      '#473a2e',
      '#2d3b34',
      '#572626',
    ];
    const pantsPalette = ['#232730', '#312523', '#272f2c'];

    const dSpec = diffSpecRef.current;
    const id = sim.nextEntityId++;
    const waveScale =
      (stageCfg ? stageCfg.hpMult : 1 + (sim.wave - 1) * 0.13) *
      dSpec.zombieHpMult;
    const speedBonus = stageCfg
      ? (stageCfg.stage - 1) * 0.22
      : Math.min(1.45, (sim.wave - 1) * 0.11);
    const stageSpeedMult =
      (stageCfg ? stageCfg.speedMult : 1.0) * dSpec.zombieSpeedMult;
    const stageDmgMult =
      (stageCfg ? stageCfg.damageMult : 1.0) * dSpec.zombieDamageMult;
    // #19 Clear speed variation with heavier, grounded stride pace!
    const personalPace = 0.84 + Math.random() * 0.3;
    const spec: ZombieEntity = {
      id,
      archetype,
      windowId: chosenWin.id,
      floor: chosenWin.floor,
      // Spawn OUTSIDE in the visible foggy yard so the player sees them walking toward the window!
      spawnPos: [...chosenWin.yardPos],
      yardPos: [...chosenWin.yardPos],
      windowOuterPos: [...chosenWin.outerPos],
      windowInnerPos: [...chosenWin.innerPos],
      windowRotY: chosenWin.rotationY,
      maxHp:
        archetype === 'spider'
          ? Math.round(36 * waveScale)
          : archetype === 'bloater'
            ? Math.round(165 * waveScale)
            : archetype === 'brute'
              ? Math.round(185 * waveScale)
              : archetype === 'runner'
                ? Math.round(58 * waveScale)
                : Math.round(85 * waveScale),
      // 15% heavier, more realistic pace across all enemy archetypes!
      speed:
        (archetype === 'spider'
          ? (5.2 + speedBonus * 0.6) * (0.94 + Math.random() * 0.14)
          : archetype === 'bloater'
            ? (1.82 + speedBonus * 0.42) * (0.94 + Math.random() * 0.12)
            : archetype === 'runner'
              ? (4.35 + speedBonus) * (0.94 + Math.random() * 0.2)
              : archetype === 'brute'
                ? (1.92 + speedBonus * 0.5) * (0.92 + Math.random() * 0.14)
                : (2.6 + speedBonus * 0.68) * personalPace) *
        0.85 *
        stageSpeedMult,
      damage: Math.max(
        6,
        Math.round(
          (archetype === 'spider'
            ? 8
            : archetype === 'bloater'
              ? 18
              : archetype === 'brute'
                ? 22
                : archetype === 'runner'
                  ? 12
                  : 14) * stageDmgMult,
        ),
      ),
      // Heavy realistic physical mass (spiders ~5.4, slim walkers ~11.5, runners ~8.2, brutes ~22.0, bloater ~26.0)
      mass:
        archetype === 'spider'
          ? 5.4
          : archetype === 'bloater'
            ? 26.0
            : archetype === 'brute'
              ? 22.0
              : archetype === 'runner'
                ? 8.2
                : 11.5,
      scale:
        archetype === 'spider'
          ? 0.92 + (id % 2) * 0.08
          : archetype === 'bloater'
            ? 1.15
            : archetype === 'brute'
              ? 1.2
              : archetype === 'runner'
                ? 0.94
                : 0.98 + (id % 3) * 0.035,
      skinColor:
        archetype === 'spider'
          ? '#18181b'
          : archetype === 'bloater'
            ? '#7f996e'
            : skinPalette[id % skinPalette.length],
      clothesColor:
        archetype === 'spider'
          ? '#27142b'
          : archetype === 'bloater'
            ? '#3b4a2e'
            : archetype === 'brute'
              ? '#2e1a1c'
              : clothesPalette[id % clothesPalette.length],
      pantsColor:
        archetype === 'spider' ? '#18181b' : pantsPalette[id % pantsPalette.length],
      eyeColor:
        archetype === 'spider'
          ? '#ef4444'
          : archetype === 'bloater'
            ? '#a3e635'
            : '#c25144',
      points:
        archetype === 'spider'
          ? 65
          : archetype === 'bloater'
            ? 150
            : archetype === 'brute'
              ? 170
              : archetype === 'runner'
                ? 95
                : 75,
    };

    if (sim.globalZombieVoiceCooldown <= 0) {
      gameAudio.playZombieApproachRandom();
      sim.globalZombieVoiceCooldown = 0.85;
    }

    setZombies((prev) => [...prev, spec]);
  }, [mapId, mapCfg, gameMode]);

  /** Spawns custom test zombies on demand directly inside Sezar Arena ("ساحة سيزار")! */
  const spawnArenaZombies = useCallback(
    (archetype: ZombieArchetype, count: number) => {
      const sim = simRef.current;
      const dSpec = diffSpecRef.current;
      const gb = mapCfg.grenadeBounds;
      const fwdX = -Math.sin(sim.rotY);
      const fwdZ = -Math.cos(sim.rotY);
      const rightX = Math.cos(sim.rotY);
      const rightZ = -Math.sin(sim.rotY);
      const skinPalette = ['#8c9888', '#98a192', '#7e8a7f', '#92988b'];
      const clothesPalette = ['#4f2020', '#3d414a', '#473a2e', '#2d3b34', '#572626'];
      const pantsPalette = ['#232730', '#312523', '#272f2c'];
      const facePlayerYaw = Math.atan2(fwdX, fwdZ);
      const newSpecs: ZombieEntity[] = [];
      const safeCount = Math.max(1, Math.min(10, count));

      for (let i = 0; i < safeCount; i++) {
        const dist = 10.5 + (i % 3) * 2.4;
        const spreadIdx = i - (safeCount - 1) * 0.5;
        const lat = spreadIdx * 2.1;
        const sx = THREE.MathUtils.clamp(
          sim.playerPos.x + fwdX * dist + rightX * lat,
          gb.minX + 1.2,
          gb.maxX - 1.2,
        );
        const sz = THREE.MathUtils.clamp(
          sim.playerPos.z + fwdZ * dist + rightZ * lat,
          gb.minZ + 1.2,
          gb.maxZ - 1.2,
        );
        const pos: [number, number, number] = [sx, 0.08, sz];
        const id = sim.nextEntityId++;
        newSpecs.push({
          id,
          archetype,
          windowId: 'arena_direct',
          floor: 1,
          spawnPos: pos,
          yardPos: pos,
          windowOuterPos: pos,
          windowInnerPos: pos,
          windowRotY: facePlayerYaw,
          spawnDirectlyInside: true,
          maxHp:
            archetype === 'spider'
              ? Math.round(42 * dSpec.zombieHpMult)
              : archetype === 'dragon'
                ? Math.round(240 * dSpec.zombieHpMult)
                : archetype === 'bloater'
                  ? Math.round(175 * dSpec.zombieHpMult)
                  : archetype === 'brute'
                    ? Math.round(200 * dSpec.zombieHpMult)
                    : archetype === 'runner'
                      ? Math.round(62 * dSpec.zombieHpMult)
                      : Math.round(92 * dSpec.zombieHpMult),
          speed:
            (archetype === 'spider'
              ? 5.2
              : archetype === 'dragon'
                ? 3.6
                : archetype === 'bloater'
                  ? 1.85
                  : archetype === 'runner'
                    ? 4.4
                    : archetype === 'brute'
                      ? 1.95
                      : 2.65) *
            0.85 *
            dSpec.zombieSpeedMult,
          damage: Math.max(
            6,
            Math.round(
              (archetype === 'spider'
                ? 8
                : archetype === 'dragon'
                  ? 20
                  : archetype === 'bloater'
                    ? 18
                    : archetype === 'brute'
                      ? 22
                      : archetype === 'runner'
                        ? 12
                        : 14) * dSpec.zombieDamageMult,
            ),
          ),
          mass:
            archetype === 'spider'
              ? 5.4
              : archetype === 'dragon'
                ? 24.0
                : archetype === 'bloater'
                  ? 26.0
                  : archetype === 'brute'
                    ? 22.0
                    : archetype === 'runner'
                      ? 8.2
                      : 11.5,
          scale:
            archetype === 'spider'
              ? 0.95
              : archetype === 'dragon'
                ? 1.0
                : archetype === 'bloater'
                  ? 1.15
                  : archetype === 'brute'
                    ? 1.2
                    : archetype === 'runner'
                      ? 0.94
                      : 1.0,
          skinColor:
            archetype === 'spider'
              ? '#18181b'
              : archetype === 'dragon'
                ? '#7f1d1d'
                : archetype === 'bloater'
                  ? '#7f996e'
                  : skinPalette[id % skinPalette.length],
          clothesColor:
            archetype === 'spider'
              ? '#27142b'
              : archetype === 'dragon'
                ? '#5c1118'
                : archetype === 'bloater'
                  ? '#3b4a2e'
                  : archetype === 'brute'
                    ? '#2e1a1c'
                    : clothesPalette[id % clothesPalette.length],
          pantsColor:
            archetype === 'spider'
              ? '#18181b'
              : archetype === 'dragon'
                ? '#450a0a'
                : pantsPalette[id % pantsPalette.length],
          eyeColor:
            archetype === 'spider'
              ? '#ef4444'
              : archetype === 'dragon'
                ? '#fde047'
                : archetype === 'bloater'
                  ? '#a3e635'
                  : '#c25144',
          points: 100,
        });
        spawnParticleBurst(sx, 0.9, sz, 10, '#38bdf8', 4.8, 0.12);
      }

      if (archetype === 'dragon') gameAudio.playDragonRoar(true);
      else if (archetype === 'spider') gameAudio.playSpiderHiss();
      else gameAudio.playZombieApproachRandom();

      setZombies((prev) => [...prev, ...newSpecs]);
    },
    [mapCfg, spawnParticleBurst],
  );

  // =========================================================================
  // MAIN 60Hz SIMULATION LOOP
  // =========================================================================
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.08);
    const sim = simRef.current;
    const tClock = state.clock.getElapsedTime();
    const curSlot = sim.slots[sim.activeSlot] ?? sim.slots[0];
    const otherSlotIdx: 0 | 1 = sim.activeSlot === 0 ? 1 : 0;
    const otherSlot = sim.slots[otherSlotIdx];
    const spec = WEAPONS[curSlot.id];
    const curCust = loadoutRef.current.customizations[curSlot.id];
    const curStock = STOCK_OPTIONS[curCust?.stock ?? 'standard'];
    const curScope = SCOPE_OPTIONS[curCust?.scope ?? 'hybrid_laser'];

    const hasPerk = (p: MagicPerkId) => sim.ownedPerks.includes(p);

    // Wider BodyCam FOV (105°) + Sprint FOV kick + Full 5-Scope ADS Magnification (up to 6x-8x Sniper!)
    const aspect = size.width / Math.max(1, size.height);
    if (camera instanceof THREE.PerspectiveCamera) {
      const zoroLiftFov =
        sim.zoroHoverAlpha * 3.5 +
        (sim.zoroCineLiftTimer > 0
          ? Math.sin((sim.zoroCineLiftTimer / 1.25) * Math.PI) * 5.2
          : 0);
      const baseWideFov =
        getConfig('fov') +
        (sim.slideTimer > 0 ? 7 : sim.isSprinting ? 4.5 : 0) +
        zoroLiftFov +
        sim.ahmedSpinCamAlpha * 8.0;
      const hipFov =
        aspect < 1
          ? Math.min(120, baseWideFov / Math.pow(Math.max(aspect, 0.52), 0.14))
          : baseWideFov;
      const scopedAdsFov = spec.isMelee ? spec.adsFov : curScope.adsFov;
      const targetFov = THREE.MathUtils.lerp(hipFov, scopedAdsFov, sim.adsAlpha);
      sim.currentFov = approach(
        sim.currentFov,
        targetFov,
        13 * curStock.adsSpeedMult * curScope.adsSpeedMult,
        dt,
      );
      if (Math.abs(camera.fov - sim.currentFov) > 0.15) {
        camera.fov = sim.currentFov;
        camera.updateProjectionMatrix();
      }
    }

    // Live Thermal / Night Vision Scope Scene Modulators (zero React re-renders!)
    const scopeVisionActive =
      gameStateRef.current.status === 'PLAYING' &&
      !isPaused &&
      !spec.isMelee &&
      sim.adsAlpha > 0.55;
    if (scopeVisionActive && curScope.id === 'thermal') {
      visionModeRef.current = 'thermal';
    } else if (scopeVisionActive && curScope.id === 'night_vision') {
      visionModeRef.current = 'nvg';
    } else {
      visionModeRef.current = 'normal';
    }
    if (nvgLightRef.current) {
      if (visionModeRef.current === 'nvg') {
        nvgLightRef.current.intensity = 95;
        nvgLightRef.current.position.copy(camera.position);
      } else {
        nvgLightRef.current.intensity = 0;
      }
    }

    camera.rotation.order = 'YXZ';

    if (!playerAlive) {
      sim.deathElapsed += dt;
      _deathCamPos.set(
        sim.playerPos.x + Math.sin(sim.rotY) * 2.6,
        Math.max(sim.playerPos.y + 0.85, sim.playerPos.y + 1.9 - sim.deathElapsed * 0.55),
        sim.playerPos.z + Math.cos(sim.rotY) * 2.6,
      );
      camera.position.lerp(_deathCamPos, Math.min(1, 5 * dt));
      _deathLookAt.set(sim.playerPos.x, sim.playerPos.y + 0.48, sim.playerPos.z);
      camera.lookAt(_deathLookAt);
      return;
    }

    const chestOffX = getConfig('cameraX');
    const chestOffZ = getConfig('cameraZ');

    const syncBodyCam = (
      x: number,
      y: number,
      z: number,
      yaw: number,
      pitch: number,
      roll: number,
      latPeek = 0,
    ) => {
      const sinY = Math.sin(yaw);
      const cosY = Math.cos(yaw);
      const totalLat = chestOffX + latPeek;
      const camX = x + totalLat * cosY + chestOffZ * sinY;
      const camZ = z - totalLat * sinY + chestOffZ * cosY;
      camera.position.set(camX, y, camZ);
      camera.rotation.set(pitch, yaw, roll, 'YXZ');
      if (fpsRigRef.current) {
        fpsRigRef.current.position.copy(camera.position);
        fpsRigRef.current.rotation.copy(camera.rotation);
      }
    };

    // Live Interactive 360° 3D Armory Studio Camera OR Animated Cinematic Main Menu Warehouse Sweep!
    if (gameStateRef.current.status === 'START') {
      if (armoryOpen) {
        const o = armoryOrbitRef.current;
        const zoomDist = 3.35 / Math.max(0.75, Math.min(1.55, o.zoom));
        if (camera instanceof THREE.PerspectiveCamera) {
          const studioFov = aspect < 1 ? 58 : 44;
          if (Math.abs(camera.fov - studioFov) > 0.2) {
            camera.fov = studioFov;
            camera.updateProjectionMatrix();
          }
        }
        camera.position.set(0, 34.35, zoomDist);
        camera.lookAt(0, 34.12, 0);
      } else {
        if (camera instanceof THREE.PerspectiveCamera) {
          const menuFov = aspect < 1 ? 74 : 62;
          if (Math.abs(camera.fov - menuFov) > 0.2) {
            camera.fov = menuFov;
            camera.updateProjectionMatrix();
          }
        }
        if (mapId === 'sezar_arena') {
          const orbitAng = tClock * 0.22;
          camera.position.set(
            Math.sin(orbitAng) * 16.0,
            6.5 + Math.sin(tClock * 0.35) * 1.1,
            4.0 + Math.cos(orbitAng) * 14.0,
          );
          camera.lookAt(0, 1.8, -8.0);
          if (menuSweepLightRef.current) {
            menuSweepLightRef.current.position.set(
              Math.cos(tClock * 0.5) * 12,
              8.0,
              Math.sin(tClock * 0.5) * 10,
            );
            menuSweepLightRef.current.intensity = 34;
          }
        } else if (mapId === 'campaign_theater') {
          // Dramatic sweeping cinematic preview across the Grand Theater & Rose Garden!
          const orbitAng = tClock * 0.2;
          const camX = Math.sin(orbitAng) * 12.5;
          const camY = 5.4 + Math.sin(tClock * 0.36) * 1.1;
          const camZ = -2.0 + Math.cos(orbitAng) * 7.2;
          camera.position.set(camX, camY, camZ);
          camera.lookAt(
            Math.sin(tClock * 0.16) * 4.0,
            2.6,
            -15.5,
          );
          if (menuSweepLightRef.current) {
            menuSweepLightRef.current.position.set(
              Math.cos(tClock * 0.45) * 10,
              7.5,
              -9 + Math.sin(tClock * 0.45) * 6,
            );
            menuSweepLightRef.current.intensity =
              38 + Math.sin(tClock * 2.1) * 9;
          }
        } else if (mapId === 'forest_manor') {
          // Sweeping exterior orbit showcasing the 3-story building, glowing windows & surrounding forest!
          const orbitAng = tClock * 0.18 + 0.35;
          const camX = Math.sin(orbitAng) * 27.5;
          const camY = 7.4 + Math.sin(tClock * 0.35) * 1.6;
          const camZ = Math.cos(orbitAng) * 25.5;
          camera.position.set(camX, camY, camZ);
          camera.lookAt(0, 5.2, 0);
          if (menuSweepLightRef.current) {
            menuSweepLightRef.current.position.set(
              Math.cos(tClock * 0.45) * 18,
              9.0,
              Math.sin(tClock * 0.45) * 16,
            );
            menuSweepLightRef.current.intensity =
              38 + Math.sin(tClock * 2.2) * 8;
          }
        } else {
          const camX = 2.0 + Math.sin(tClock * 0.22) * 11.5;
          const camY = 4.5 + Math.sin(tClock * 0.38) * 0.7;
          const camZ = -4.5 + Math.cos(tClock * 0.22) * 8.0;
          camera.position.set(camX, camY, camZ);
          camera.lookAt(
            1.5 + Math.sin(tClock * 0.15) * 3.5,
            1.8,
            -12.0 + Math.cos(tClock * 0.15) * 2.5,
          );
          if (menuSweepLightRef.current) {
            menuSweepLightRef.current.position.set(
              Math.cos(tClock * 0.55) * 12,
              6.0,
              -9 + Math.sin(tClock * 0.55) * 8,
            );
            menuSweepLightRef.current.intensity =
              32 + Math.sin(tClock * 2.4) * 10;
          }
        }
      }
      return;
    }

    if (isPaused || gameStateRef.current.status !== 'PLAYING' || sim.ended) {
      if (!sim.campaignCutsceneActive && !sim.endingCutsceneActive) {
        syncBodyCam(
          sim.playerPos.x,
          sim.playerPos.y + getConfig('cameraY'),
          sim.playerPos.z,
          sim.rotY,
          sim.pitch,
          0,
        );
      }
      return;
    }

    // ------------------------------------------------------------------
    // 0A. CAMPAIGN MODE OPENING CINEMATIC CUTSCENE (Room 4, 2nd Floor!)
    //  1) Sezar stands cleaning his M416, wondering how everything went crazy
    //  2) Shalban approaches quietly from behind to reveal he's there
    //  3) Sezar happily turns & hugs Shalban
    //  4) Sezar says let's go find Sisi -> marks Sisi's location on map!
    // ------------------------------------------------------------------
    if (
      gameMode === 'campaign' &&
      sim.campaignCutsceneActive &&
      !sim.introCutscenePlayed
    ) {
      const pBody = playerBodyRef.current;
      if (pBody && isBodyAlive(pBody)) {
        pBody.setLinvel({x: 0, y: 0, z: 0}, true);
        pBody.setTranslation(
          {
            x: mapCfg.playerSpawn[0],
            y: mapCfg.playerSpawn[1],
            z: mapCfg.playerSpawn[2],
          },
          true,
        );
      }

      const wantsSkip = hudActionRef.current.skipCutscene > 0;
      if (wantsSkip) hudActionRef.current.skipCutscene = 0;

      sim.campaignCutsceneElapsed += dt;
      const ct = wantsSkip
        ? CAMPAIGN_INTRO_DURATION_SEC
        : sim.campaignCutsceneElapsed;

      const finishCutscene = () => {
        sim.introCutscenePlayed = true;
        sim.campaignCutsceneActive = false;
        sezarCutsceneAnimRef.current.active = false;
        setInCutscene(false);
        // Flush any accumulated pointer/touch look deltas from during the cutscene!
        lookDeltaRef.current.dx = 0;
        lookDeltaRef.current.dy = 0;
        lookDeltaRef.current.wheelSwap = 0;
        touchRef.current.aimDeltaX = 0;
        touchRef.current.aimDeltaY = 0;
        sim.rotY = 0.0;
        sim.pitch = -0.02;
        sim.playerPos.set(...mapCfg.playerSpawn);
        syncBodyCam(
          sim.playerPos.x,
          sim.playerPos.y + getConfig('cameraY'),
          sim.playerPos.z,
          sim.rotY,
          sim.pitch,
          0,
        );
        sim.goofyPos.set(18.15, 4.0, 15.1);
        sim.goofyRotY = 0.15;
        sim.goofyVelX = 0;
        sim.goofyVelZ = 0;
        goofyAnimRef.current.mood = 'follow';
        goofyAnimRef.current.speedRatio = 0;
        if (goofyGroupRef.current) {
          goofyGroupRef.current.position.copy(sim.goofyPos);
          goofyGroupRef.current.rotation.y = sim.goofyRotY;
        }
        sim.spawnTimer = 1.85; // Gradual ("شوي شوي") zombie emergence begins right after cutscene!
        sim.toastAr =
          'تم تحديد موقع سيسي على الخريطة (حديقة الورود)! • Sisi marked on map — Clear the rooms!';
        sim.toastTimer = 5.2;
        gameAudio.playPowerupChime();
        sim.hudTimer = 1.0; // Force immediate HUD sync next frame
      };

      if (ct >= CAMPAIGN_INTRO_DURATION_SEC) {
        finishCutscene();
        return;
      }

      // Determine active cinematic dialogue beat (0..3)
      let beatIdx = 0;
      for (let i = 0; i < CAMPAIGN_INTRO_BEATS.length; i++) {
        if (ct >= CAMPAIGN_INTRO_BEATS[i].startSec) beatIdx = i;
      }
      const beat = CAMPAIGN_INTRO_BEATS[beatIdx];
      if (beatIdx !== sim.campaignCutsceneStep) {
        sim.campaignCutsceneStep = beatIdx;
        if (beatIdx === 1) {
          gameAudio.playGoofyChuckle();
        } else if (beatIdx === 2) {
          gameAudio.playConfirmSelect();
        } else if (beatIdx === 3) {
          gameAudio.playWeaponSwitch();
        }
      }

      const sezarAnim = sezarCutsceneAnimRef.current;
      const gAnim = goofyAnimRef.current;
      sezarAnim.active = true;
      sezarAnim.y = 4.0;

      if (camera instanceof THREE.PerspectiveCamera) {
        const cineFov = aspect < 1 ? 66 : 52;
        if (Math.abs(camera.fov - cineFov) > 0.2) {
          camera.fov = cineFov;
          camera.updateProjectionMatrix();
        }
      }

      if (ct < 4.6) {
        // BEAT 1: Sezar stands in Room 4 cleaning his M416 rifle, confused by the sudden outbreak
        const p = ct / 4.6;
        sezarAnim.phase = 'clean';
        sezarAnim.x = 16.4;
        sezarAnim.z = 16.0;
        sezarAnim.rotY = 0.25;
        // Shalban waits out of sight near Room 4's back corner ready to approach from behind
        sim.goofyPos.set(19.6, 4.0, 18.6);
        sim.goofyRotY = 0.72;
        gAnim.mood = 'follow';
        gAnim.speedRatio = 0;

        const camX = THREE.MathUtils.lerp(15.2, 16.05, p);
        const camZ = THREE.MathUtils.lerp(13.65, 13.85, p);
        camera.position.set(camX, 5.42 + Math.sin(ct * 0.8) * 0.04, camZ);
        camera.lookAt(16.4, 5.22, 16.0);
      } else if (ct < 8.2) {
        // BEAT 2: Shalban walks quietly from behind Sezar to reveal he is there!
        const p = (ct - 4.6) / 3.6;
        const walkP = Math.min(1, p / 0.72);
        const ease = walkP * walkP * (3 - 2 * walkP);

        sezarAnim.phase = p > 0.76 ? 'turn' : 'clean';
        sezarAnim.x = 16.4;
        sezarAnim.z = 16.0;
        sezarAnim.rotY =
          p > 0.76
            ? THREE.MathUtils.lerp(0.25, -2.25, (p - 0.76) / 0.24)
            : 0.25;

        sim.goofyPos.set(
          THREE.MathUtils.lerp(19.6, 17.35, ease),
          4.0,
          THREE.MathUtils.lerp(18.6, 16.85, ease),
        );
        sim.goofyRotY = 0.78;
        gAnim.speedRatio = walkP < 1 ? 0.88 : 0;
        gAnim.mood = walkP < 1 ? 'follow' : 'talking';

        // Cinematic angle showing Sezar in foreground and Shalban stepping up from behind!
        const camX = THREE.MathUtils.lerp(15.45, 14.55, p);
        const camZ = THREE.MathUtils.lerp(14.0, 15.1, p);
        camera.position.set(camX, 5.56, camZ);
        camera.lookAt(16.85, 5.26, 16.45);
      } else if (ct < 11.8) {
        // BEAT 3: Sezar slings M416, steps in & happily hugs Shalban!
        const p = (ct - 8.2) / 3.6;
        const stepIn = Math.min(1, p / 0.28);
        const easeIn = stepIn * stepIn * (3 - 2 * stepIn);

        sezarAnim.phase = 'hug';
        sezarAnim.x = THREE.MathUtils.lerp(16.4, 16.82, easeIn);
        sezarAnim.z = THREE.MathUtils.lerp(16.0, 16.38, easeIn);
        sezarAnim.rotY = -2.35; // Facing directly toward Shalban

        sim.goofyPos.set(
          THREE.MathUtils.lerp(17.35, 17.16, easeIn),
          4.0,
          THREE.MathUtils.lerp(16.85, 16.72, easeIn),
        );
        sim.goofyRotY = 0.79; // Facing directly into Sezar's hug!
        gAnim.speedRatio = 0;
        gAnim.mood = 'hug';

        if (ct >= 8.95 && !sim.campaignCutsceneHugFxDone) {
          sim.campaignCutsceneHugFxDone = true;
          gameAudio.playPowerupChime();
          spawnParticleBurst(17.0, 5.35, 16.55, 14, '#fde047', 2.8, 0.085);
          spawnParticleBurst(17.0, 5.45, 16.55, 10, '#34d399', 2.4, 0.08);
        }

        // Warm cinematic orbit around their happy reunion hug
        const arc = -0.35 + p * 0.95;
        camera.position.set(
          17.0 + Math.cos(arc) * 2.55,
          5.48,
          16.55 + Math.sin(arc) * 2.55,
        );
        camera.lookAt(17.0, 5.28, 16.55);
      } else {
        // BEAT 4: Step apart side-by-side, Sezar raises M416 & says let's go find Sisi!
        const p = (ct - 11.8) / (CAMPAIGN_INTRO_DURATION_SEC - 11.8);
        const ease = p * p * (3 - 2 * p);

        sezarAnim.phase = 'ready';
        sezarAnim.x = THREE.MathUtils.lerp(16.82, 16.5, ease);
        sezarAnim.z = THREE.MathUtils.lerp(16.38, 16.2, ease);
        sezarAnim.rotY = THREE.MathUtils.lerp(-2.35, 0.0, Math.min(1, p * 1.6));

        sim.goofyPos.set(
          THREE.MathUtils.lerp(17.16, 18.15, ease),
          4.0,
          THREE.MathUtils.lerp(16.72, 15.1, ease),
        );
        sim.goofyRotY = THREE.MathUtils.lerp(0.79, 0.12, ease);
        gAnim.speedRatio = p < 0.6 ? 0.5 : 0;
        gAnim.mood = 'proud';

        // Smooth pull into Room 4 doorway / BodyCam perspective
        const camX = THREE.MathUtils.lerp(15.2, 16.45, ease);
        const camY = THREE.MathUtils.lerp(5.52, 5.44, ease);
        const camZ = THREE.MathUtils.lerp(18.2, 16.24, ease);
        camera.position.set(camX, camY, camZ);
        camera.lookAt(
          THREE.MathUtils.lerp(17.1, 16.5, ease),
          THREE.MathUtils.lerp(5.3, 5.38, ease),
          THREE.MathUtils.lerp(15.6, 10.5, ease),
        );
      }

      if (goofyGroupRef.current) {
        goofyGroupRef.current.position.copy(sim.goofyPos);
        goofyGroupRef.current.rotation.y = sim.goofyRotY;
      }

      // Animate warm reunion particles during the cutscene
      if (particlesMeshRef.current) {
        const pMesh = particlesMeshRef.current;
        const pool = particlePoolRef.current;
        for (let i = 0; i < pool.length; i++) {
          const pt = pool[i];
          if (pt.active) {
            pt.life -= dt;
            if (pt.life <= 0) {
              pt.active = false;
              _dummyObj.position.set(0, -100, 0);
              _dummyObj.scale.set(0.001, 0.001, 0.001);
            } else {
              pt.vy -= 4.5 * dt;
              pt.x += pt.vx * dt;
              pt.y += pt.vy * dt;
              pt.z += pt.vz * dt;
              const s = pt.size * (pt.life / pt.maxLife);
              _dummyObj.position.set(pt.x, pt.y, pt.z);
              _dummyObj.scale.set(s, s, s);
              _dummyObj.rotation.set(pt.life * 6, pt.life * 5, 0);
              _tmpColor.set(pt.color);
              pMesh.setColorAt(i, _tmpColor);
            }
          } else {
            _dummyObj.position.set(0, -100, 0);
            _dummyObj.scale.set(0.001, 0.001, 0.001);
          }
          _dummyObj.updateMatrix();
          pMesh.setMatrixAt(i, _dummyObj.matrix);
        }
        pMesh.instanceMatrix.needsUpdate = true;
        if (pMesh.instanceColor) pMesh.instanceColor.needsUpdate = true;
      }

      // Sync cutscene subtitle banner to HUD
      sim.hudTimer += dt;
      if (sim.hudTimer >= 0.08) {
        sim.hudTimer = 0;
        const s0 = sim.slots[0];
        const s1 = sim.slots[1];
        const cur = sim.slots[sim.activeSlot] ?? sim.slots[0];
        const curSpec = WEAPONS[cur.id];
        const activeChar = charStateRef.current;
        onHudSync({
          hp: sim.hp,
          maxHp: maxHealth,
          shieldHp: sim.shieldHp,
          maxShieldHp: sim.maxShieldHp,
          boostEnergy: sim.boostEnergy,
          medkits: sim.medkits,
          maxMedkits: 4,
          isRegenerating: false,
          points: sim.points,
          wave: 1,
          zombiesRemaining: sim.zombiesToSpawn,
          activeSlot: sim.activeSlot,
          slot1Id: s0.id,
          slot1Ammo: s0.ammo,
          slot1Reserve: s0.reserve,
          slot1MaxAmmo: WEAPONS[s0.id].magSize,
          slot1UpgradeLevel: sim.weaponUpgrades[s0.id] ?? 0,
          slot2Id: s1 ? s1.id : null,
          slot2Ammo: s1 ? s1.ammo : 0,
          slot2Reserve: s1 ? s1.reserve : 0,
          slot2MaxAmmo: s1 ? WEAPONS[s1.id].magSize : 0,
          slot2UpgradeLevel: s1 ? (sim.weaponUpgrades[s1.id] ?? 0) : 0,
          weaponId: cur.id,
          weaponUpgradeLevel: sim.weaponUpgrades[cur.id] ?? 0,
          hardcoreKills: hardcoreKillsRef.current,
          grozaUnlocked: grozaUnlockedRef.current,
          isMelee: Boolean(curSpec.isMelee),
          activeScope: 'hybrid_laser',
          ammo: cur.ammo,
          reserveAmmo: cur.reserve,
          maxAmmo: curSpec.magSize,
          grenades: sim.grenades,
          maxGrenades: MAX_GRENADES,
          reloading: false,
          reloadStageAr: null,
          swapping: false,
          isAiming: false,
          adsAlpha: 0,
          isSprinting: false,
          isCrouching: false,
          isProne: false,
          isSliding: false,
          bipodDeployed: false,
          canDeployBipod: false,
          bipodArcRatio: 0,
          barrelHeat: 0,
          mj3RoundsFired: 0,
          mj3OverheatLockSec: 0,
          peekState: 0,
          canDoubleJump: false,
          kickCooldownRatio: 1,
          ownedPerks: [],
          stealthActiveSec: 0,
          stealthCooldownSec: 0,
          thornCharges: 0,
          thornCooldownSec: 0,
          reviveReady: false,
          mysteryRolling: false,
          mysteryOffer: null,
          voiceLine: null,
          powerOn: false,
          activeBoxRoomAr: mapCfg.mysteryBoxSpots[0].roomNameAr,
          boxRadarPos: null,
          powerRadarPos: null,
          companionRadarPos: null,
          upgradeMachineRadarPos: null,
          nearbyPrompt: null,
          doublePointsSec: 0,
          instaKillSec: 0,
          kaboomFlash: 0,
          toastAr: null,
          damageFlash: 0,
          damageDirAngleDeg: 0,
          damageDirAlpha: 0,
          radarBlips: [],
          playerFloor: 2,
          roomNameAr: 'الطابق ٢ — الغرفة الفندقية ٤ • Room 4',
          crosshairSpread: 0.14,
          hitMarker: 0,
          hitMarkerHead: false,
          pointerLocked: false,
          elapsedSec: 0,
          characterId: activeChar.id,
          characterLevel: activeChar.level,
          characterXp: activeChar.xp,
          characterXpNeeded: getXpForNextLevel(activeChar.level),
          abilityActiveSec: 0,
          abilityCooldownSec: 0,
          allyActiveSec: 0,
          mindControlAlpha: 0,
          zoroHoverAlpha: 0,
          zoroScaryVariant: null,
          ahmedSpinStep: 0,
          shalbanTransferFlash: 0,
          shalbanStance: sim.goofyStance,
          shalbanAbilityActiveSec: 0,
          shalbanAbilityCooldownSec: 0,
          shalbanBoostSec: 0,
          shalbanAbilityDisabled: Boolean(diffSpecRef.current.disableShalbanAbility),
          difficulty,
          maxMagicPerks: diffSpecRef.current.maxMagicPerks,
          maxJumps: diffSpecRef.current.maxJumps,
          arenaAiFrozen: false,
          arenaFps: 60,
          gameMode: 'campaign',
          campaignChapter: 1,
          campaignStage: 1,
          campaignSubStage: 'corridor',
          campaignObjectiveAr: null,
          campaignDifficultyAr: CAMPAIGN_STAGES[1].difficultyAr,
          campaignRadarTarget: null,
          solarPieceCollected: false,
          solarDoorUnlocked: false,
          solarRadarPos: null,
          sisiRadarPos: null,
          sisiDistanceM: null,
          highwaySpeedKmh: 0,
          highwayProgressPct: 0,
          highwayCarsRemaining: 0,
          campaignCutsceneActive: true,
          campaignCutsceneKind: 'intro',
          campaignCutsceneStep: beatIdx,
          campaignCutsceneSpeakerId: beat.speakerId,
          campaignCutsceneSpeakerAr: beat.speakerAr,
          campaignCutsceneTextAr: beat.textAr,
          campaignCutsceneTextEn: beat.textEn,
          campaignShowToBeContinued: false,
        });
      }
      return;
    }

    // ------------------------------------------------------------------
    // 0B. CAMPAIGN FINAL ENDING CINEMATIC CUTSCENE (Rose Garden!)
    //  1) Sisi sits seriously on high wall edge (dark purple/black aura) -> drops gracefully down
    //  2) Sezar shakes her hand ("عم سلم عليا بالإيد") & says "الحمدلله عسلامتك"
    //  3) Sezar gives her a pistol ("واعطيا مسدس") -> Sisi grips it seriously
    //  4) Dramatic "يتبع" ("To be continued") title card -> Unlocks 💎 Premium Dual Pistols + VICTORY!
    // ------------------------------------------------------------------
    if (gameMode === 'campaign' && sim.endingCutsceneActive) {
      const pBody = playerBodyRef.current;
      if (pBody && isBodyAlive(pBody)) {
        pBody.setLinvel({x: 0, y: 0, z: 0}, true);
      }

      const wantsSkip = hudActionRef.current.skipCutscene > 0;
      if (wantsSkip) hudActionRef.current.skipCutscene = 0;

      sim.endingCutsceneElapsed += dt;
      const et = wantsSkip
        ? sim.endingCutsceneElapsed < 11.4
          ? 11.6
          : CAMPAIGN_ENDING_DURATION_SEC
        : sim.endingCutsceneElapsed;
      if (wantsSkip && sim.endingCutsceneElapsed < 11.4) {
        sim.endingCutsceneElapsed = 11.6;
      }

      if (et >= CAMPAIGN_ENDING_DURATION_SEC) {
        sim.endingCutsceneActive = false;
        sim.ended = true;
        sezarCutsceneAnimRef.current.active = false;
        setInCutscene(false);
        // Grant the permanent 💎 Premium Dual Pistols reward ONLY now at Campaign Final Completion!
        onCampaignFinalComplete();
        const victoryBonus = 1500;
        sim.points += victoryBonus;
        gameAudio.playVictoryFanfare();
        setGameState((prev) => ({
          ...prev,
          status: 'VICTORY',
          level: 3,
          score: prev.score + victoryBonus,
        }));
        return;
      }

      let beatIdx = 0;
      for (let i = 0; i < CAMPAIGN_ENDING_BEATS.length; i++) {
        if (et >= CAMPAIGN_ENDING_BEATS[i].startSec) beatIdx = i;
      }
      const beat = CAMPAIGN_ENDING_BEATS[beatIdx];
      if (beatIdx !== sim.endingCutsceneStep) {
        sim.endingCutsceneStep = beatIdx;
        if (beatIdx === 0) {
          gameAudio.playPowerupChime();
        } else if (beatIdx === 1) {
          gameAudio.playConfirmSelect();
        } else if (beatIdx === 2) {
          gameAudio.playWeaponSwitch();
        } else if (beatIdx === 3) {
          gameAudio.playVictoryFanfare();
        }
      }

      if (camera instanceof THREE.PerspectiveCamera) {
        const cineFov = aspect < 1 ? 64 : 50;
        if (Math.abs(camera.fov - cineFov) > 0.2) {
          camera.fov = cineFov;
          camera.updateProjectionMatrix();
        }
      }

      const sezarAnim = sezarCutsceneAnimRef.current;
      const sisiAnim = sisiCutsceneAnimRef.current;
      const gAnim = goofyAnimRef.current;
      sezarAnim.active = true;
      sisiAnim.override = true;

      // Place Shalban respectfully nearby in the Rose Garden watching the reunion
      sim.goofyPos.set(2.35, 0.0, -40.8);
      sim.goofyRotY = 0.65;
      gAnim.speedRatio = 0;
      gAnim.dualMgActive = false;
      gAnim.mood = beatIdx >= 2 ? 'proud' : 'follow';
      if (goofyGroupRef.current) {
        goofyGroupRef.current.position.copy(sim.goofyPos);
        goofyGroupRef.current.rotation.y = sim.goofyRotY;
      }

      if (et < 3.4) {
        // BEAT 1: Sisi sits seriously on high wall edge (Y=4.4, Z=-45.55), then drops down gracefully!
        const p = et / 3.4;
        sezarAnim.phase = 'look_up';
        sezarAnim.showGiftPistol = false;
        sezarAnim.x = 0.0;
        sezarAnim.y = 0.0;
        sezarAnim.z = -40.8;
        sezarAnim.rotY = 0.0;

        if (p < 0.56) {
          sisiAnim.pose = 'sit_ledge';
          sisiAnim.x = 0.0;
          sisiAnim.y = 4.4;
          sisiAnim.z = -45.55;
          sisiAnim.rotY = Math.PI;
          sisiAnim.holdingPistol = false;
          camera.position.set(
            THREE.MathUtils.lerp(2.4, 1.5, p / 0.56),
            THREE.MathUtils.lerp(2.5, 4.9, p / 0.56),
            THREE.MathUtils.lerp(-40.2, -42.4, p / 0.56),
          );
          camera.lookAt(0.0, 4.95, -45.5);
        } else {
          const dropP = (p - 0.56) / 0.44;
          const ease = dropP * dropP * (3 - 2 * dropP);
          sisiAnim.pose = 'drop_down';
          sisiAnim.x = 0.0;
          sisiAnim.y =
            THREE.MathUtils.lerp(4.4, 0.0, ease) +
            Math.sin(dropP * Math.PI) * 0.65;
          sisiAnim.z = THREE.MathUtils.lerp(-45.55, -42.85, ease);
          sisiAnim.rotY = Math.PI;
          sisiAnim.holdingPistol = false;
          camera.position.set(
            THREE.MathUtils.lerp(1.5, 2.55, ease),
            THREE.MathUtils.lerp(4.9, 1.85, ease),
            THREE.MathUtils.lerp(-42.4, -41.6, ease),
          );
          camera.lookAt(
            0.0,
            THREE.MathUtils.lerp(4.5, 1.3, ease),
            THREE.MathUtils.lerp(-45.2, -42.5, ease),
          );
        }
      } else if (et < 7.4) {
        // BEAT 2: Sezar steps up, shakes Sisi's hand ("عم سلم عليا بالإيد") & says "الحمدلله عسلامتك"!
        const p = (et - 3.4) / 4.0;
        const stepP = Math.min(1, p / 0.25);
        const easeStep = stepP * stepP * (3 - 2 * stepP);

        sezarAnim.phase = 'handshake';
        sezarAnim.showGiftPistol = false;
        sezarAnim.x = 0.0;
        sezarAnim.y = 0.0;
        sezarAnim.z = THREE.MathUtils.lerp(-40.8, -41.72, easeStep);
        sezarAnim.rotY = 0.0;

        sisiAnim.pose = 'handshake';
        sisiAnim.x = 0.0;
        sisiAnim.y = 0.0;
        sisiAnim.z = -42.72;
        sisiAnim.rotY = Math.PI;
        sisiAnim.holdingPistol = false;

        const orb = -0.35 + p * 0.55;
        camera.position.set(
          Math.cos(orb) * 2.55,
          1.62,
          -42.2 + Math.sin(orb) * 1.4,
        );
        camera.lookAt(0.0, 1.28, -42.22);
      } else if (et < 11.4) {
        // BEAT 3: Sezar hands Sisi a tactical pistol ("واعطيا مسدس") -> Sisi takes & grips it seriously!
        const p = (et - 7.4) / 4.0;
        const handed = p >= 0.48;

        sezarAnim.phase = handed ? 'ending_stand' : 'give_pistol';
        sezarAnim.showGiftPistol = !handed;
        sezarAnim.x = -0.1;
        sezarAnim.y = 0.0;
        sezarAnim.z = -41.68;
        sezarAnim.rotY = 0.04;

        sisiAnim.pose = handed ? 'hold_pistol' : 'receive_pistol';
        sisiAnim.x = 0.08;
        sisiAnim.y = 0.0;
        sisiAnim.z = -42.72;
        sisiAnim.rotY = Math.PI - 0.05;
        sisiAnim.holdingPistol = handed;

        if (handed && !sim.endingCutsceneGiveFxDone) {
          sim.endingCutsceneGiveFxDone = true;
          gameAudio.playReloadBoltRack();
          spawnParticleBurst(0.15, 1.25, -42.22, 14, '#a855f7', 3.4, 0.09);
          spawnParticleBurst(0.15, 1.25, -42.22, 10, '#fde047', 2.8, 0.08);
        }

        camera.position.set(
          THREE.MathUtils.lerp(2.2, 1.75, p),
          1.56,
          THREE.MathUtils.lerp(-41.9, -40.7, p),
        );
        camera.lookAt(0.05, 1.32, -42.35);
      } else {
        // BEAT 4: Dramatic wide moonlit pull-back with "يتبع" ("To be continued")!
        const p = (et - 11.4) / (CAMPAIGN_ENDING_DURATION_SEC - 11.4);
        const ease = p * p * (3 - 2 * p);

        sezarAnim.phase = 'ending_stand';
        sezarAnim.showGiftPistol = false;
        sezarAnim.x = -0.65;
        sezarAnim.y = 0.0;
        sezarAnim.z = -42.0;
        sezarAnim.rotY = Math.PI - 0.12;

        sisiAnim.pose = 'hold_pistol';
        sisiAnim.x = 0.65;
        sisiAnim.y = 0.0;
        sisiAnim.z = -42.2;
        sisiAnim.rotY = Math.PI + 0.1;
        sisiAnim.holdingPistol = true;

        camera.position.set(
          THREE.MathUtils.lerp(0.6, 0.0, ease),
          THREE.MathUtils.lerp(1.75, 2.95, ease),
          THREE.MathUtils.lerp(-39.2, -35.8, ease),
        );
        camera.lookAt(0.0, 1.55, -42.4);
      }

      // Animate aura/reunion particles during the ending cutscene
      if (particlesMeshRef.current) {
        const pMesh = particlesMeshRef.current;
        const pool = particlePoolRef.current;
        for (let i = 0; i < pool.length; i++) {
          const pt = pool[i];
          if (pt.active) {
            pt.life -= dt;
            if (pt.life <= 0) {
              pt.active = false;
              _dummyObj.position.set(0, -100, 0);
              _dummyObj.scale.set(0.001, 0.001, 0.001);
            } else {
              pt.vy -= 4.0 * dt;
              pt.x += pt.vx * dt;
              pt.y += pt.vy * dt;
              pt.z += pt.vz * dt;
              const s = pt.size * (pt.life / pt.maxLife);
              _dummyObj.position.set(pt.x, pt.y, pt.z);
              _dummyObj.scale.set(s, s, s);
              _dummyObj.rotation.set(pt.life * 6, pt.life * 5, 0);
              _tmpColor.set(pt.color);
              pMesh.setColorAt(i, _tmpColor);
            }
          } else {
            _dummyObj.position.set(0, -100, 0);
            _dummyObj.scale.set(0.001, 0.001, 0.001);
          }
          _dummyObj.updateMatrix();
          pMesh.setMatrixAt(i, _dummyObj.matrix);
        }
        pMesh.instanceMatrix.needsUpdate = true;
        if (pMesh.instanceColor) pMesh.instanceColor.needsUpdate = true;
      }

      sim.hudTimer += dt;
      if (sim.hudTimer >= 0.08) {
        sim.hudTimer = 0;
        const s0 = sim.slots[0];
        const s1 = sim.slots[1];
        const cur = sim.slots[sim.activeSlot] ?? sim.slots[0];
        const curSpec = WEAPONS[cur.id];
        const activeChar = charStateRef.current;
        onHudSync({
          hp: sim.hp,
          maxHp: maxHealth,
          shieldHp: sim.shieldHp,
          maxShieldHp: sim.maxShieldHp,
          boostEnergy: sim.boostEnergy,
          medkits: sim.medkits,
          maxMedkits: 4,
          isRegenerating: false,
          points: sim.points,
          wave: 3,
          zombiesRemaining: 0,
          activeSlot: sim.activeSlot,
          slot1Id: s0.id,
          slot1Ammo: s0.ammo,
          slot1Reserve: s0.reserve,
          slot1MaxAmmo: WEAPONS[s0.id].magSize,
          slot1UpgradeLevel: sim.weaponUpgrades[s0.id] ?? 0,
          slot2Id: s1 ? s1.id : null,
          slot2Ammo: s1 ? s1.ammo : 0,
          slot2Reserve: s1 ? s1.reserve : 0,
          slot2MaxAmmo: s1 ? WEAPONS[s1.id].magSize : 0,
          slot2UpgradeLevel: s1 ? (sim.weaponUpgrades[s1.id] ?? 0) : 0,
          weaponId: cur.id,
          weaponUpgradeLevel: sim.weaponUpgrades[cur.id] ?? 0,
          hardcoreKills: hardcoreKillsRef.current,
          grozaUnlocked: grozaUnlockedRef.current,
          isMelee: Boolean(curSpec.isMelee),
          activeScope: 'hybrid_laser',
          ammo: cur.ammo,
          reserveAmmo: cur.reserve,
          maxAmmo: curSpec.magSize,
          grenades: sim.grenades,
          maxGrenades: MAX_GRENADES,
          reloading: false,
          reloadStageAr: null,
          swapping: false,
          isAiming: false,
          adsAlpha: 0,
          isSprinting: false,
          isCrouching: false,
          isProne: false,
          isSliding: false,
          bipodDeployed: false,
          canDeployBipod: false,
          bipodArcRatio: 0,
          barrelHeat: 0,
          mj3RoundsFired: 0,
          mj3OverheatLockSec: 0,
          peekState: 0,
          canDoubleJump: false,
          kickCooldownRatio: 1,
          ownedPerks: sim.ownedPerks,
          stealthActiveSec: 0,
          stealthCooldownSec: 0,
          thornCharges: sim.thornCharges,
          thornCooldownSec: 0,
          reviveReady: sim.reviveReady,
          mysteryRolling: false,
          mysteryOffer: null,
          voiceLine: null,
          powerOn: sim.powerOn,
          activeBoxRoomAr: mapCfg.mysteryBoxSpots[sim.activeBoxIdx].roomNameAr,
          boxRadarPos: null,
          powerRadarPos: null,
          companionRadarPos: null,
          upgradeMachineRadarPos: null,
          nearbyPrompt: null,
          doublePointsSec: 0,
          instaKillSec: 0,
          kaboomFlash: 0,
          toastAr: null,
          damageFlash: 0,
          damageDirAngleDeg: 0,
          damageDirAlpha: 0,
          radarBlips: [],
          playerFloor: 1,
          roomNameAr: 'حديقة الورود الخارجية • Rose Garden',
          crosshairSpread: 0.14,
          hitMarker: 0,
          hitMarkerHead: false,
          pointerLocked: false,
          elapsedSec: sim.elapsedSec,
          characterId: activeChar.id,
          characterLevel: activeChar.level,
          characterXp: activeChar.xp,
          characterXpNeeded: getXpForNextLevel(activeChar.level),
          abilityActiveSec: 0,
          abilityCooldownSec: 0,
          allyActiveSec: 0,
          mindControlAlpha: 0,
          zoroHoverAlpha: 0,
          zoroScaryVariant: null,
          ahmedSpinStep: 0,
          shalbanTransferFlash: 0,
          shalbanStance: sim.goofyStance,
          shalbanAbilityActiveSec: 0,
          shalbanAbilityCooldownSec: 0,
          shalbanBoostSec: 0,
          shalbanAbilityDisabled: Boolean(diffSpecRef.current.disableShalbanAbility),
          difficulty,
          maxMagicPerks: diffSpecRef.current.maxMagicPerks,
          maxJumps: diffSpecRef.current.maxJumps,
          arenaAiFrozen: false,
          arenaFps: 60,
          gameMode: 'campaign',
          campaignChapter: 1,
          campaignStage: 3,
          campaignSubStage: 'garden',
          campaignObjectiveAr: null,
          campaignDifficultyAr: CAMPAIGN_STAGES[3].difficultyAr,
          campaignRadarTarget: null,
          solarPieceCollected: true,
          solarDoorUnlocked: true,
          solarRadarPos: null,
          sisiRadarPos: null,
          sisiDistanceM: null,
          highwaySpeedKmh: 0,
          highwayProgressPct: 0,
          highwayCarsRemaining: 0,
          campaignCutsceneActive: true,
          campaignCutsceneKind: 'ending',
          campaignCutsceneStep: beatIdx,
          campaignCutsceneSpeakerId: beat.speakerId,
          campaignCutsceneSpeakerAr: beat.speakerAr,
          campaignCutsceneTextAr: beat.textAr,
          campaignCutsceneTextEn: beat.textEn,
          campaignShowToBeContinued: et >= 11.6,
        });
      }
      return;
    }

    if (sim.hitStop > 0) {
      sim.hitStop = Math.max(0, sim.hitStop - dt);
      return;
    }

    sim.elapsedSec += dt;
    elapsedSecRef.current = sim.elapsedSec;
    if (delta > 0.001 && delta < 0.25) {
      sim.arenaFps = sim.arenaFps * 0.9 + (1 / delta) * 0.1;
    }
    sim.doublePointsTimer = Math.max(0, sim.doublePointsTimer - dt);
    sim.instaKillTimer = Math.max(0, sim.instaKillTimer - dt);
    sim.kaboomFlash = Math.max(0, sim.kaboomFlash - dt * 1.8);
    sim.repairCooldown = Math.max(0, sim.repairCooldown - dt);
    sim.grenadeCooldown = Math.max(0, sim.grenadeCooldown - dt);
    sim.healCooldown = Math.max(0, sim.healCooldown - dt);
    sim.damageDirAlpha = Math.max(0, sim.damageDirAlpha - dt * 0.9);
    if (sim.voiceLineTimer > 0) {
      sim.voiceLineTimer -= dt;
      if (sim.voiceLineTimer <= 0) sim.voiceLine = null;
    }
    sim.globalZombieVoiceCooldown = Math.max(
      0,
      sim.globalZombieVoiceCooldown - dt,
    );

    const activeChar = charStateRef.current;

    // Trigger Sinister Villain Laugh + Wave Start Character Bark at Wave 1 (skip in Sezar Arena)!
    if (launchCountdown <= 0 && !sim.wave1LaughPlayed) {
      sim.wave1LaughPlayed = true;
      if (!isArenaMode && sim.wave === 1) {
        gameAudio.playSinisterWaveIntro();
      }
      if (!isArenaMode) {
        tryTriggerCharacterBark('wave_start');
      }
    }

    // ------------------------------------------------------------------
    // 0C. SEZAR ARENA SANDBOX COMMAND HANDLER (Spawn Zombies, Equip ANY Weapon, Upgrades, Freeze AI!)
    // ------------------------------------------------------------------
    if (isArenaMode && hudActionRef.current.arenaCommand) {
      const cmd = hudActionRef.current.arenaCommand;
      hudActionRef.current.arenaCommand = null;
      if (cmd.kind === 'spawn_zombie') {
        spawnArenaZombies(cmd.archetype, cmd.count);
        sim.toastAr = `🧪 تم توليد ×${cmd.count} (${cmd.archetype}) في ساحة سيزار!`;
        sim.toastTimer = 2.0;
      } else if (cmd.kind === 'clear_zombies') {
        zombiesMapRef.current.clear();
        setZombies([]);
        setRagdolls([]);
        gameAudio.playCrispClick();
        sim.toastAr = '🧹 تم تنظيف الساحة من جميع الزومبي!';
        sim.toastTimer = 1.8;
      } else if (cmd.kind === 'toggle_ai_freeze') {
        sim.arenaAiFrozen = !sim.arenaAiFrozen;
        gameAudio.playConfirmSelect();
        sim.toastAr = sim.arenaAiFrozen
          ? '❄️ تم تجميد حركة الزومبي لاختبار الضرر والثبات!'
          : '▶ تم تفعيل ذكاء وحركة الزومبي (AI Active)!';
        sim.toastTimer = 2.2;
      } else if (cmd.kind === 'equip_weapon') {
        const wId = cmd.weaponId;
        const wConc: ConcreteTier = isConcreteUpgradeableWeapon(wId)
          ? (loadoutRef.current.customizations[wId]?.concreteLevel ?? 0)
          : 0;
        const wMag = WEAPONS[wId].isMelee
          ? 0
          : getEffectiveWeaponMagSize(wId, wConc);
        const wRes = WEAPONS[wId].isMelee
          ? 0
          : wId === 'groza'
            ? wMag * 8
            : wId === 'mj3'
              ? wMag * 5
              : getInitialReserveAmmo(wId);
        sim.slots[sim.activeSlot] = {id: wId, ammo: wMag, reserve: wRes};
        sim.mj3BipodManual = false;
        sim.bipodArcRatio = 0;
        sim.reloadTimer = 0;
        sim.reloadStage = 0;
        sim.burstRemaining = 0;
        syncMagHidden(false);
        const slung = sim.slots[sim.activeSlot === 0 ? 1 : 0];
        syncEquippedWeaponVisuals(wId, slung ? slung.id : null);
        triggerWeaponDraw(wId);
        sim.toastAr = `🧪 تم تجهيز: ${WEAPONS[wId].nameAr}`;
        sim.toastTimer = 2.2;
      } else if (cmd.kind === 'set_upgrade_level') {
        const curW = (sim.slots[sim.activeSlot] ?? sim.slots[0]).id;
        const nextLv = Math.max(0, Math.min(MAX_WEAPON_UPGRADES, cmd.level));
        sim.weaponUpgrades[curW] = nextLv;
        setActiveUpgradeLevel(nextLv);
        if (nextLv > 0) gameAudio.playWeaponUpgradeMachine(nextLv);
        else gameAudio.playCrispClick();
        sim.toastAr = `⚡ مستوى تطوير ${WEAPONS[curW].shortAr}: Lv.${nextLv}/${MAX_WEAPON_UPGRADES}`;
        sim.toastTimer = 2.2;
      } else if (cmd.kind === 'refill_all') {
        sim.hp = maxHealth;
        sim.shieldHp = sim.maxShieldHp;
        sim.boostEnergy = 100;
        sim.medkits = 4;
        sim.grenades = MAX_GRENADES;
        sim.abilityCooldownTimer = 0;
        sim.mj3RoundsSinceCool = 0;
        sim.mj3BarrelHeat = 0;
        sim.mj3OverheatLockTimer = 0;
        sim.points = Math.max(sim.points, 999999);
        const s0 = sim.slots[0];
        if (!WEAPONS[s0.id].isMelee) {
          const m0 = getEffectiveWeaponMagSize(
            s0.id,
            isConcreteUpgradeableWeapon(s0.id)
              ? (loadoutRef.current.customizations[s0.id]?.concreteLevel ?? 0)
              : 0,
          );
          s0.ammo = m0;
          s0.reserve = m0 * 8;
        }
        const s1 = sim.slots[1];
        if (s1 && !WEAPONS[s1.id].isMelee) {
          const m1 = getEffectiveWeaponMagSize(
            s1.id,
            isConcreteUpgradeableWeapon(s1.id)
              ? (loadoutRef.current.customizations[s1.id]?.concreteLevel ?? 0)
              : 0,
          );
          s1.ammo = m1;
          s1.reserve = m1 * 8;
        }
        gameAudio.playPowerupChime();
        sim.toastAr = '🔋 تم شحن الصحة والذخيرة والقدرات وتبريد السبطانة!';
        sim.toastTimer = 2.2;
      }
    }

    // Periodic rare (10% chance) third-person Caesar <-> Sisi dialogue roll during gameplay!
    if (
      launchCountdown <= 0 &&
      (activeChar.id === 'caesar' || activeChar.id === 'sisi')
    ) {
      sim.thirdPersonCheckTimer -= dt;
      if (sim.thirdPersonCheckTimer <= 0) {
        sim.thirdPersonCheckTimer = 22.0 + Math.random() * 8.0;
        tryTriggerThirdPersonBark();
      }
    }

    // ------------------------------------------------------------------
    // 0. Magic Perk Timers & Auto-Regenerating Health + Blood Shield!
    // ------------------------------------------------------------------
    // Perk 1: Stealth (7s invisible every 60s — auto-activates when ready!)
    if (hasPerk('stealth')) {
      if (sim.stealthActiveTimer > 0) {
        sim.stealthActiveTimer = Math.max(0, sim.stealthActiveTimer - dt);
      } else if (sim.stealthCooldownTimer > 0) {
        sim.stealthCooldownTimer = Math.max(0, sim.stealthCooldownTimer - dt);
      } else if (zombiesMapRef.current.size > 0) {
        sim.stealthActiveTimer = 7.0;
        sim.stealthCooldownTimer = 60.0;
        gameAudio.playPowerupChime();
        sim.toastAr = 'تفعيل عباءة التخفي — 7 ثوانٍ!';
        sim.toastTimer = 2.0;
      }
    }

    // Perk 2: Blood Shield + 4-Zombie Retaliation Aura (recharges every 120s!)
    if (hasPerk('blood_shield')) {
      sim.maxShieldHp = 80;
      if (sim.thornCharges <= 0 && sim.thornRechargeTimer > 0) {
        sim.thornRechargeTimer = Math.max(0, sim.thornRechargeTimer - dt);
        if (sim.thornRechargeTimer <= 0) {
          sim.thornCharges = 4;
          gameAudio.playPowerupChime();
          sim.toastAr = 'تجدّد درع الدماء والانتقام (4/4 ضربات)!';
          sim.toastTimer = 2.2;
        }
      }
    }

    // Character 1 (Caesar - نقاوة الروح): +2% at Lv1 -> +50% faster healing at Lv30!
    const dSpec = diffSpecRef.current;
    const isHardcore = dSpec.id === 'hardcore';
    const caesarBonusMult =
      activeChar.id === 'caesar'
        ? 1 + getCaesarHealBonusPct(activeChar.level) / 100
        : 1.0;
    const regenDelay = isHardcore
      ? 5.0
      : activeChar.id === 'caesar'
        ? 3.1
        : 3.8;

    // Active Boost Energy slowly ticks HP recovery even during skirmishes!
    if (sim.boostEnergy > 0 && sim.hp > 0) {
      sim.boostEnergy = Math.max(0, sim.boostEnergy - 3.2 * dt);
      if (sim.hp < maxHealth) {
        sim.hp = Math.min(maxHealth, sim.hp + 4.5 * caesarBonusMult * dt);
      }
    }

    sim.timeSinceDamage += dt;
    if (sim.timeSinceDamage >= regenDelay && sim.hp > 0) {
      if (sim.hp < maxHealth) {
        sim.hp = Math.min(maxHealth, sim.hp + 15 * caesarBonusMult * dt);
        sim.isRegenerating = true;
        if (activeChar.id === 'caesar' && !sim.wasCaesarRegen) {
          sim.wasCaesarRegen = true;
          tryTriggerCharacterBark('ability');
        }
      } else if (sim.maxShieldHp > 0 && sim.shieldHp < sim.maxShieldHp) {
        sim.shieldHp = Math.min(
          sim.maxShieldHp,
          sim.shieldHp + 14 * caesarBonusMult * dt,
        );
        sim.isRegenerating = true;
      } else {
        sim.isRegenerating = false;
        sim.wasCaesarRegen = false;
      }
    } else {
      sim.isRegenerating = sim.boostEnergy > 0 && sim.hp < maxHealth;
      sim.wasCaesarRegen = false;
    }

    const body = playerBodyRef.current;
    const input = inputRef.current;
    const touch = touchRef.current;
    const actions = input?.actions;
    const hudQ = hudActionRef.current;
    const recoilScale = getConfig('recoilScale');
    const usingTouch = touch.usingTouch;
    const extraAssist = assistOnRef.current;

    if (launchCountdown > 0) {
      sim.launchElapsed += dt;
      const anyMoveOrFire =
        actions?.up ||
        actions?.down ||
        actions?.left ||
        actions?.right ||
        actions?.confirm ||
        touch.stickActive ||
        touch.held.fire ||
        touch.held.fireLeft;
      if (sim.launchElapsed > 0.5 && anyMoveOrFire) {
        onEarlyLaunchRelease();
      }
      if (body && isBodyAlive(body)) {
        body.setLinvel({x: 0, y: body.linvel().y, z: 0}, true);
        const t = body.translation();
        sim.playerPos.set(t.x, t.y, t.z);
      }
      syncBodyCam(
        sim.playerPos.x,
        sim.playerPos.y + getConfig('cameraY'),
        sim.playerPos.z,
        sim.rotY,
        sim.pitch,
        0,
      );
      return;
    }

    // ------------------------------------------------------------------
    // 1. ADS (Aim Down Sights) State Management (Touch `منظار` + HUD + Right-Click/V)
    // ------------------------------------------------------------------
    const touchAimTap = (touch.taps.aimToggle ?? 0) > 0;
    if (touchAimTap) touch.taps.aimToggle = 0;
    const hudAimTap = hudQ.aimToggle > 0;
    if (hudAimTap) hudQ.aimToggle = 0;
    if (touchAimTap || hudAimTap) {
      sim.touchAdsOn = !sim.touchAdsOn;
      gameAudio.playCrispClick();
    }
    const canAim =
      !spec.isMelee && !spec.noAds && sim.reloadTimer <= 0 && sim.swapTimer <= 0;
    if (!canAim) sim.touchAdsOn = false;
    const wantsAds =
      canAim &&
      (usingTouch ? sim.touchAdsOn : Boolean(actions?.aim) || sim.touchAdsOn);
    const adsRate = 12 * curStock.adsSpeedMult * curScope.adsSpeedMult;
    sim.adsAlpha = approach(sim.adsAlpha, wantsAds ? 1 : 0, adsRate, dt);
    playerAnimRef.current.adsAlpha = sim.adsAlpha;

    // 1B. Fast In-Gameplay Scope Switching across ALL 5 Scopes [N] / Touch / HUD!
    const cycleScopeKey = Boolean(actions?.cycleScope);
    const touchCycleScope = (touch.taps.cycleScope ?? 0) > 0;
    if (touchCycleScope) touch.taps.cycleScope = 0;
    const hudCycleScope = hudQ.cycleScope > 0;
    if (hudCycleScope) hudQ.cycleScope = 0;
    const wantsCycleScope =
      (cycleScopeKey && !sim.lastCycleScopeHeld) ||
      touchCycleScope ||
      hudCycleScope;
    sim.lastCycleScopeHeld = cycleScopeKey;
    if (wantsCycleScope && !spec.isMelee && !spec.noAds && sim.swapTimer <= 0) {
      const nextIdx = (SCOPE_IDS.indexOf(curScope.id) + 1) % SCOPE_IDS.length;
      const nextScopeId = SCOPE_IDS[nextIdx];
      onCycleActiveScope(curSlot.id);
      gameAudio.playCrispClick();
      sim.toastAr = `🔭 المنظار: ${SCOPE_OPTIONS[nextScopeId].nameAr}`;
      sim.toastTimer = 1.65;
    }

    // 1C. Dedicated Deployable Bipod / Support Button ("مسند") for MJ3 & PKC LMG [B] / Touch / HUD!
    const canDeployBipodNow =
      (curSlot.id === 'mj3' || curSlot.id === 'heavy_support_mg') &&
      sim.swapTimer <= 0;
    if (!canDeployBipodNow && sim.mj3BipodManual) {
      sim.mj3BipodManual = false;
      sim.bipodArcRatio = 0;
    }
    const bipodKey = Boolean(actions?.bipod);
    const touchBipod = (touch.taps.bipod ?? 0) > 0;
    if (touchBipod) touch.taps.bipod = 0;
    const hudBipod = hudQ.bipodToggle > 0;
    if (hudBipod) hudQ.bipodToggle = 0;
    const wantsBipodToggle =
      (bipodKey && !sim.lastBipodHeld) || touchBipod || hudBipod;
    sim.lastBipodHeld = bipodKey;
    if (wantsBipodToggle && canDeployBipodNow) {
      sim.mj3BipodManual = !sim.mj3BipodManual;
      if (sim.mj3BipodManual) {
        sim.bipodAnchorYaw = sim.rotY;
        sim.bipodArcRatio = 0;
        sim.isSprinting = false;
        sim.slideTimer = 0;
        sim.peekState = 0;
        gameAudio.playReloadBoltRack();
        sim.toastAr =
          '▼ تم تثبيت المسند (Bipod) — زاوية دوران 180° وثبات فائق! • 180° Bipod Deployed!';
        sim.toastTimer = 2.6;
      } else {
        sim.bipodArcRatio = 0;
        gameAudio.playCrispClick();
        sim.toastAr = '▲ تم طي المسند • Bipod Stowed';
        sim.toastTimer = 1.5;
      }
    }

    // ------------------------------------------------------------------
    // 2. BodyCam Look + ADS Precision Sensitivity (smoothly scales with 8x Sniper magnification!)
    // ------------------------------------------------------------------
    const scopedSensFloor = Math.max(0.2, Math.min(0.68, curScope.adsFov / 75));
    const adsSensMult = THREE.MathUtils.lerp(1.0, scopedSensFloor, sim.adsAlpha);
    let deltaYaw = 0;
    let deltaPitch = 0;

    if (usingTouch) {
      if (
        Math.abs(touch.aimDeltaX) > 0.01 ||
        Math.abs(touch.aimDeltaY) > 0.01
      ) {
        const touchSens = 0.0056 * spec.turnMult * adsSensMult;
        deltaYaw = -touch.aimDeltaX * touchSens;
        deltaPitch = -touch.aimDeltaY * touchSens * 0.72;
        touch.aimDeltaX = 0;
        touch.aimDeltaY = 0;
      }
    } else {
      const look = lookDeltaRef.current;
      if (Math.abs(look.dx) > 0.01 || Math.abs(look.dy) > 0.01) {
        const mouseSens = 0.0023 * spec.turnMult * adsSensMult;
        deltaYaw = -look.dx * mouseSens;
        deltaPitch = -look.dy * mouseSens;
        look.dx = 0;
        look.dy = 0;
      }
    }

    sim.rotY += deltaYaw;
    // Enforce exact 180-degree aiming/rotation arc (±90° around anchor) while deployed on MJ3/LMG Bipod!
    if (sim.mj3BipodManual) {
      const relYaw =
        THREE.MathUtils.euclideanModulo(
          sim.rotY - sim.bipodAnchorYaw + Math.PI,
          Math.PI * 2,
        ) - Math.PI;
      const halfArc = Math.PI * 0.5; // 90° left + 90° right = 180° total rotation arc!
      const clampedRel = THREE.MathUtils.clamp(relYaw, -halfArc, halfArc);
      sim.rotY = sim.bipodAnchorYaw + clampedRel;
      sim.bipodArcRatio = clampedRel / halfArc;
    } else {
      sim.bipodArcRatio = 0;
    }
    sim.pitch = THREE.MathUtils.clamp(
      sim.pitch + deltaPitch,
      sim.mj3BipodManual ? -Math.PI * 0.28 : -Math.PI * 0.4,
      sim.mj3BipodManual ? Math.PI * 0.34 : Math.PI * 0.4,
    );

    const normTurnX = THREE.MathUtils.clamp(
      (deltaYaw / Math.max(0.016, dt)) * 0.14,
      -1.2,
      1.2,
    );
    const normTurnY = THREE.MathUtils.clamp(
      (deltaPitch / Math.max(0.016, dt)) * 0.14,
      -1.2,
      1.2,
    );
    playerAnimRef.current.turnVelX = approach(
      playerAnimRef.current.turnVelX,
      normTurnX,
      16,
      dt,
    );
    playerAnimRef.current.turnVelY = approach(
      playerAnimRef.current.turnVelY,
      normTurnY,
      16,
      dt,
    );
    sim.turnRoll = approach(
      sim.turnRoll,
      -normTurnX * 0.045 * (1 - sim.adsAlpha * 0.65),
      9,
      dt,
    );
    sim.hitRoll = approach(sim.hitRoll, 0, 8.5, dt);

    if (usingTouch || extraAssist) {
      const coneRad =
        ((usingTouch ? getConfig('aimAssistDegrees') : 16) * Math.PI) / 180;
      let bestAngleDiff = coneRad;
      let targetYaw: number | null = null;
      let targetPitch: number | null = null;
      const eyeY = sim.playerPos.y + sim.currentEyeHeight;

      zombiesMapRef.current.forEach((zt) => {
        if (!zt.body || !isBodyAlive(zt.body)) return;
        const zp = zt.body.translation();
        const isSp = zt.spec.archetype === 'spider';
        const aimX = isSp ? zp.x + zt.spiderCurNormal.x * 0.38 * zt.spec.scale : zp.x;
        const aimY = isSp
          ? zp.y + zt.spiderCurNormal.y * 0.38 * zt.spec.scale
          : zp.y +
            (zt.spec.archetype === 'dragon' ? 1.45 : 1.24) * zt.spec.scale;
        const aimZ = isSp ? zp.z + zt.spiderCurNormal.z * 0.38 * zt.spec.scale : zp.z;
        const dx = aimX - sim.playerPos.x;
        const dz = aimZ - sim.playerPos.z;
        const horizDist = Math.hypot(dx, dz);
        if (horizDist < 0.35 || horizDist > 24) return;

        const zYaw = Math.atan2(-dx, -dz);
        const yawDiff =
          THREE.MathUtils.euclideanModulo(
            zYaw - sim.rotY + Math.PI,
            Math.PI * 2,
          ) - Math.PI;
        if (Math.abs(yawDiff) < bestAngleDiff) {
          const dy = aimY - eyeY;
          const zPitch = Math.atan2(dy, horizDist);
          const dist3D = Math.hypot(horizDist, dy);
          const wallD = raycastFacility3D(
            sim.playerPos.x,
            eyeY,
            sim.playerPos.z,
            dx / dist3D,
            dy / dist3D,
            dz / dist3D,
            dist3D,
            sim.doorsOpen,
            mapId,
            gameMode === 'campaign' && sim.hasDescendedFromUpperFloor,
          );
          if (wallD >= dist3D - 0.45) {
            bestAngleDiff = Math.abs(yawDiff);
            targetYaw = zYaw;
            targetPitch = zPitch;
          }
        }
      });

      if (
        targetYaw !== null &&
        targetPitch !== null &&
        (!touch.aimDragging || touch.held.fire || extraAssist)
      ) {
        const pullRate = usingTouch ? (touch.held.fire ? 7.5 : 3.2) : 4.2;
        const yawDiff =
          THREE.MathUtils.euclideanModulo(
            targetYaw - sim.rotY + Math.PI,
            Math.PI * 2,
          ) - Math.PI;
        sim.rotY += yawDiff * Math.min(1, pullRate * dt);
        if (sim.mj3BipodManual) {
          const relYaw =
            THREE.MathUtils.euclideanModulo(
              sim.rotY - sim.bipodAnchorYaw + Math.PI,
              Math.PI * 2,
            ) - Math.PI;
          const halfArc = Math.PI * 0.5;
          const clampedRel = THREE.MathUtils.clamp(relYaw, -halfArc, halfArc);
          sim.rotY = sim.bipodAnchorYaw + clampedRel;
          sim.bipodArcRatio = clampedRel / halfArc;
        }
        sim.pitch += (targetPitch - sim.pitch) * Math.min(1, pullRate * 0.7 * dt);
      }
    }

    // ------------------------------------------------------------------
    // 3. Auto-Sprint (Joystick UP / Shift) + Contextual Slide & Crouch!
    // ------------------------------------------------------------------
    let forwardInput = 0;
    let strafeInput = 0;
    if (actions) {
      if (actions.up) forwardInput += 1;
      if (actions.down) forwardInput -= 1;
      if (actions.right) strafeInput += 1;
      if (actions.left) strafeInput -= 1;
    }
    let stickSprintRequested = false;
    if (touch.stickActive) {
      const shaped = shapeStick(
        touch.stickX,
        touch.stickY,
        getConfig('touchDeadZone'),
        getConfig('touchSteerExpo'),
      );
      strafeInput += shaped.x;
      forwardInput += -shaped.y;
      // Pull left joystick UP past 72% -> Automatic Tactical Sprint!
      if (touch.stickY < -0.72) {
        stickSprintRequested = true;
      }
    }

    const inputMag = Math.hypot(forwardInput, strafeInput);
    if (inputMag > 1) {
      forwardInput /= inputMag;
      strafeInput /= inputMag;
    }

    // Edge-trigger Prone (Z / Touch `انبطاح`), Peek Left (`[` / Touch `↖`), Peek Right (`]` / Touch `↗`)
    const proneKey = Boolean(actions?.prone);
    const touchProne = (touch.taps.prone ?? 0) > 0;
    if (touchProne) touch.taps.prone = 0;
    const hudProne = hudQ.prone > 0;
    if (hudProne) hudQ.prone = 0;
    const wantsProne = (proneKey && !sim.lastProneHeld) || touchProne || hudProne;
    sim.lastProneHeld = proneKey;
    if (wantsProne) {
      sim.isProne = !sim.isProne;
      if (sim.isProne) {
        sim.isCrouching = false;
        sim.slideTimer = 0;
        sim.isSprinting = false;
      }
      gameAudio.playCrispClick();
    }

    const pLeftKey = Boolean(actions?.peekLeft);
    const touchPLeft = (touch.taps.peekLeft ?? 0) > 0;
    if (touchPLeft) touch.taps.peekLeft = 0;
    const hudPLeft = hudQ.peekLeft > 0;
    if (hudPLeft) hudQ.peekLeft = 0;
    if ((pLeftKey && !sim.lastPeekLeftHeld) || touchPLeft || hudPLeft) {
      sim.peekState = sim.peekState === -1 ? 0 : -1;
      gameAudio.playCrispClick();
    }
    sim.lastPeekLeftHeld = pLeftKey;

    const pRightKey = Boolean(actions?.peekRight);
    const touchPRight = (touch.taps.peekRight ?? 0) > 0;
    if (touchPRight) touch.taps.peekRight = 0;
    const hudPRight = hudQ.peekRight > 0;
    if (hudPRight) hudQ.peekRight = 0;
    if ((pRightKey && !sim.lastPeekRightHeld) || touchPRight || hudPRight) {
      sim.peekState = sim.peekState === 1 ? 0 : 1;
      gameAudio.playCrispClick();
    }
    sim.lastPeekRightHeld = pRightKey;

    // Firing ALWAYS breaks sprint immediately and shoots directly with zero sprint-out delay,
    // and smoothly resumes sprinting the instant fire is released / burst ends while holding Sprint!
    const rawFireInput = Boolean(
      (!usingTouch && (input?.pointer.down || actions?.confirm)) ||
        (usingTouch && (touch.held.fire || touch.held.fireLeft)),
    );
    const activeBurstLock =
      rawFireInput || sim.burstRemaining > 0 || sim.fireCooldown > 0.05;

    const sprintWanted =
      !activeBurstLock &&
      forwardInput > 0.45 &&
      !wantsAds &&
      sim.reloadTimer <= 0 &&
      (stickSprintRequested || Boolean(actions?.sprint));

    if (sprintWanted && sim.mj3BipodManual) {
      sim.mj3BipodManual = false;
      sim.bipodArcRatio = 0;
    }
    if (sprintWanted && (sim.isCrouching || sim.isProne) && sim.slideTimer <= 0) {
      sim.isCrouching = false;
      sim.isProne = false;
    }
    sim.isSprinting =
      sprintWanted && !sim.isCrouching && !sim.isProne && sim.slideTimer <= 0;
    if (rawFireInput) {
      sim.isSprinting = false;
      playerAnimRef.current.isSprinting = false;
    }
    if (sim.isSprinting) {
      sim.peekState = 0;
    }

    // Edge-trigger Contextual Slide / Crouch Button (C / Ctrl / Touch Slide-Crouch)
    const csKey = Boolean(actions?.crouchSlide);
    const csTouch = (touch.taps.crouchSlide ?? 0) > 0;
    if (csTouch) touch.taps.crouchSlide = 0;
    const csHud = hudQ.crouchSlide > 0;
    if (csHud) hudQ.crouchSlide = 0;
    const wantsCrouchSlide =
      (csKey && !sim.lastCrouchSlideHeld) || csTouch || csHud;
    sim.lastCrouchSlideHeld = csKey;

    if (wantsCrouchSlide) {
      if (sim.slideTimer > 0) {
        sim.slideTimer = 0;
        sim.isCrouching = true;
        sim.isProne = false;
      } else if (sim.isSprinting) {
        sim.slideTimer = 0.65;
        sim.isSprinting = false;
        sim.isCrouching = false;
        sim.isProne = false;
        sim.peekState = 0;
        sim.slideDirX = -Math.sin(sim.rotY);
        sim.slideDirZ = -Math.cos(sim.rotY);
        gameAudio.playPlayerSlide();
      } else if (sim.isProne) {
        sim.isProne = false;
        sim.isCrouching = true;
        gameAudio.playCrispClick();
      } else {
        sim.isCrouching = !sim.isCrouching;
        gameAudio.playCrispClick();
      }
    }

    // Smooth lateral camera peek & lean tilt
    sim.peekOffset = approach(sim.peekOffset, sim.peekState * 0.42, 12, dt);
    sim.peekRoll = approach(sim.peekRoll, -sim.peekState * 0.16, 12, dt);

    const sinY = Math.sin(sim.rotY);
    const cosY = Math.cos(sim.rotY);
    const moveWorldX = -sinY * forwardInput + cosY * strafeInput;
    const moveWorldZ = -cosY * forwardInput - sinY * strafeInput;

    const backPenalty = otherSlot
      ? Math.max(0, (WEAPONS[otherSlot.id].weight - 0.85) * 0.04)
      : 0;
    const adsSpeedMult = 1 - sim.adsAlpha * 0.28;
    const boostSpeedMult = sim.boostEnergy > 10 ? 1.1 : 1.0;
    const turboMult = (hasPerk('turbo_sprint') ? 1.38 : 1.0) * boostSpeedMult;
    const stanceSpeedMult = sim.isProne
      ? 0.36
      : sim.isCrouching
        ? 0.56
        : sim.isSprinting
          ? 1.44 * turboMult
          : boostSpeedMult;
    const effectiveSpeedMult =
      Math.max(0.56, spec.speedMult * curStock.speedMult - backPenalty) *
      adsSpeedMult *
      stanceSpeedMult;
    const baseSpeed = getConfig('playerSpeed') * effectiveSpeedMult;

    let targetVx = sim.mj3BipodManual ? 0 : moveWorldX * baseSpeed;
    let targetVz = sim.mj3BipodManual ? 0 : moveWorldZ * baseSpeed;

    // Active Slide burst overrides velocity smoothly & knocks down zombies in path!
    if (sim.slideTimer > 0) {
      sim.slideTimer = Math.max(0, sim.slideTimer - dt);
      const slideFrac = sim.slideTimer / 0.65;
      const slideSpd =
        getConfig('playerSpeed') * (1.85 * turboMult) * (0.45 + slideFrac * 0.75);
      targetVx = sim.slideDirX * slideSpd;
      targetVz = sim.slideDirZ * slideSpd;

      // Knock down any zombie you slide directly into (#18 knockdown + slow get-up)!
      zombiesMapRef.current.forEach((zt) => {
        if (!zt.body || !isBodyAlive(zt.body)) return;
        const zp = zt.body.translation();
        const d = Math.hypot(
          zp.x - sim.playerPos.x,
          zp.y - sim.playerPos.y,
          zp.z - sim.playerPos.z,
        );
        if (d < 1.65 && zt.anim.knockdown < 0.5) {
          zt.anim.knockdown = 1.35;
          zt.anim.getUpProgress = 0;
          zt.anim.lowerHitReact = 1.1;
          zt.knockVx += sim.slideDirX * 5.6;
          zt.knockVz += sim.slideDirZ * 5.6;
          gameAudio.playZombieFallThud();
        }
      });

      if (sim.slideTimer <= 0) {
        // End slide standing smoothly if still pushing forward, else crouch
        sim.isCrouching = forwardInput <= 0.3;
      }
    }

    const accelRate = (inputMag > 0.05 || sim.slideTimer > 0 ? 12 : 14) / Math.sqrt(spec.weight);
    sim.velX = approach(sim.velX, targetVx, accelRate, dt);
    sim.velZ = approach(sim.velZ, targetVz, accelRate, dt);

    sim.recoilPushX = approach(sim.recoilPushX, 0, 11, dt);
    sim.recoilPushZ = approach(sim.recoilPushZ, 0, 11, dt);

    // Jump & Double Jump (Space / Touch `قفز` — press again in mid-air for Double Jump!)
    sim.jumpLockTimer = Math.max(0, sim.jumpLockTimer - dt);
    const jumpKey = Boolean(actions?.jump);
    const touchJump = (touch.taps.jump ?? 0) > 0;
    if (touchJump) touch.taps.jump = 0;
    const hudJump = hudQ.jump > 0;
    if (hudJump) hudQ.jump = 0;
    const wantsJump = (jumpKey && !sim.lastJumpHeld) || touchJump || hudJump;
    sim.lastJumpHeld = jumpKey;

    if (body && isBodyAlive(body)) {
      const curVel = body.linvel();
      const t = body.translation();
      sim.playerPos.set(t.x, t.y, t.z);

      // Once descending from the starting upper floor ("بس نزلت من الطابق الأول"), all windows become non-penetrable to bullets!
      if (
        gameMode === 'campaign' &&
        !sim.hasDescendedFromUpperFloor &&
        t.y < 2.2
      ) {
        sim.hasDescendedFromUpperFloor = true;
        setWindowsNonPenetrable(true);
        sim.toastAr =
          'النوافذ أصبحت غير قابلة لاختراق الرصاص! • Windows are now bulletproof!';
        sim.toastTimer = 3.4;
      }

      // Reliable grounded detection across all floors (1, 2, 3) & staircases across all maps!
      const nearFloor1 = t.y <= 0.24;
      const nearFloor2 =
        mapId === 'campaign_theater'
          ? t.y >= 3.82 && t.y <= 4.3 && t.z >= 5.4
          : mapId === 'forest_manor'
            ? t.y >= 3.82 && t.y <= 4.28
            : t.y >= 3.85 && t.y <= 4.25 && t.z <= -7.5;
      const nearFloor3 =
        mapId === 'forest_manor' && t.y >= 7.82 && t.y <= 8.28;
      const onStairBand =
        mapId === 'campaign_theater'
          ? t.x >= -20.5 &&
            t.x <= -14.3 &&
            t.z >= -4.6 &&
            t.z <= 6.6 &&
            t.y <= 4.35
          : mapId === 'forest_manor'
            ? (t.x >= 9.5 && t.x <= 13.9 && t.z >= -8.5 && t.z <= 2.5 && t.y <= 4.35) ||
              (t.x >= -13.9 &&
                t.x <= -9.5 &&
                t.z >= -7.5 &&
                t.z <= 3.5 &&
                t.y >= 3.7 &&
                t.y <= 8.35)
            : t.x >= 20.6 && t.z <= 2.4 && t.z >= -10.5;
      const groundedNow =
        sim.jumpLockTimer <= 0 &&
        Math.abs(curVel.y) < 0.35 &&
        (nearFloor1 || nearFloor2 || nearFloor3 || onStairBand);

      if (groundedNow) {
        if (!sim.isGrounded && sim.airTime > 0.12) {
          const fallImpact = Math.max(
            0.4,
            Math.min(1.85, sim.peakFallSpeed / 9.2 + sim.airTime * 0.55),
          );
          gameAudio.playPlayerLand(fallImpact);
          if (sim.airTime > 0.68) {
            tryTriggerCharacterBark('high_jump');
          }
        }
        sim.isGrounded = true;
        sim.jumpsUsed = 0;
        sim.airTime = 0;
        sim.peakFallSpeed = 0;
      } else if (Math.abs(curVel.y) > 0.65 || t.y > 0.35) {
        if (!nearFloor2 && !nearFloor3 && !onStairBand) {
          sim.isGrounded = false;
        }
      }
      if (!sim.isGrounded) {
        sim.airTime += dt;
        if (curVel.y < 0) {
          sim.peakFallSpeed = Math.max(sim.peakFallSpeed, -curVel.y);
        }
      }

      let nextVy = curVel.y;
      let moveScaleX = 1.0;
      let moveScaleZ = 1.0;

      if (sim.sisiPhase === 'rising') {
        // SISI WRATH — Very slow, heavy cinematic lift-off rising smoothly off the ground!
        const riseDuration = 1.45;
        sim.sisiTimer += dt;
        sim.invulnTimer = Math.max(sim.invulnTimer, 0.25);
        sim.isGrounded = false;
        const pRise = Math.min(1, sim.sisiTimer / riseDuration);
        // Smooth ease-in-out curve up to +2.15m above starting floor
        const ease =
          pRise < 0.5
            ? 2 * pRise * pRise
            : 1 - Math.pow(-2 * pRise + 2, 2) / 2;
        const targetY = sim.sisiStartY + ease * 2.15;
        nextVy = THREE.MathUtils.clamp((targetY - t.y) * 9.0, 0.18, 2.25);
        moveScaleX = 0.38;
        moveScaleZ = 0.38;
        sim.camShake = Math.max(sim.camShake, 0.08 + pRise * 0.14);

        // Rising crimson ember wisps swirling off the ground beneath Sisi
        sim.sisiRiseSparkCd -= dt;
        if (sim.sisiRiseSparkCd <= 0) {
          sim.sisiRiseSparkCd = 0.09;
          spawnParticleBurst(t.x, t.y + 0.15, t.z, 4, '#ef4444', 3.4, 0.09);
        }

        if (sim.sisiTimer >= riseDuration) {
          sim.sisiPhase = 'diving';
          sim.sisiTimer = 0;
          nextVy = -20.5;
        }
      } else if (sim.sisiPhase === 'diving') {
        // Accelerated downward slam until real ground contact!
        sim.sisiTimer += dt;
        sim.invulnTimer = Math.max(sim.invulnTimer, 0.3);
        moveScaleX = 0.25;
        moveScaleZ = 0.25;
        nextVy = -20.5;

        const impactLanded =
          (sim.sisiTimer > 0.05 &&
            (groundedNow ||
              t.y <= sim.sisiStartY + 0.16 ||
              Math.abs(curVel.y) < 0.85)) ||
          sim.sisiTimer >= 0.72;

        if (impactLanded) {
          sim.sisiPhase = 'idle';
          sim.sisiTimer = 0;
          nextVy = 0;

          const slamRadius = getSisiRadius(activeChar.level);
          // Intense screen shake + camera jolt upon ground impact!
          sim.camShake = 2.6;
          sim.recoilPitch = Math.max(sim.recoilPitch, 0.15);
          sim.hitRoll = (Math.random() < 0.5 ? 1 : -1) * 0.18;
          gameAudio.playSisiSlamImpact();

          wrathWaveRef.current = {
            active: true,
            x: t.x,
            y: t.y,
            z: t.z,
            radius: slamRadius,
            progress: 0,
          };

          // Vivid red sparks bursting radially outward & upward from ground impact!
          spawnParticleBurst(t.x, t.y + 0.25, t.z, 36, '#ef4444', 14.5, 0.18);
          spawnParticleBurst(t.x, t.y + 0.35, t.z, 26, '#ff1a1a', 17.5, 0.11);
          spawnParticleBurst(t.x, t.y + 0.2, t.z, 18, '#dc2626', 10.5, 0.22);
          spawnMuzzleSmoke(t.x, t.y + 0.3, t.z, 0, 0.9, 0, 4, 1.5);
          for (let sp = 0; sp < 8; sp++) {
            const ang = (sp / 8) * Math.PI * 2;
            spawnBulletImpactFX(
              t.x + Math.cos(ang) * 1.15,
              t.y + 0.16,
              t.z + Math.sin(ang) * 1.15,
              'flesh',
            );
          }

          // Eliminate & LAUNCH FLYING every zombie within slamRadius, and stagger outer ring!
          const wrathKills: Array<{
            id: number;
            ix: number;
            iy: number;
            iz: number;
          }> = [];
          const wrathOuter = slamRadius * 1.75;
          zombiesMapRef.current.forEach((zt, zid) => {
            if (!zt.body || !isBodyAlive(zt.body)) return;
            const zp = zt.body.translation();
            const dx = zp.x - t.x;
            const dy = Math.abs(zp.y - t.y);
            const dz = zp.z - t.z;
            const dist = Math.hypot(dx, dz);
            if (dist <= slamRadius && dy < 3.0) {
              const inv = dist > 0.05 ? 1 / dist : 1;
              const nx = dist > 0.05 ? dx * inv : Math.cos(zid);
              const nz = dist > 0.05 ? dz * inv : Math.sin(zid);
              wrathKills.push({
                id: zid,
                ix: nx * 26,
                iy: 22,
                iz: nz * 26,
              });
            } else if (dist <= wrathOuter && dy < 3.5) {
              const inv = dist > 0.05 ? 1 / dist : 1;
              zt.anim.blastRecoilTimer = 0.85;
              zt.anim.stagger = 1.0;
              zt.anim.staggerBack = 1.0;
              zt.knockVx += dx * inv * 5.8;
              zt.knockVz += dz * inv * 5.8;
            }
          });
          wrathKills.forEach((k) =>
            eliminateZombie(k.id, k.ix, k.iy, k.iz, 'torso', true),
          );

          // Blast nearby physics crates & barrels outward!
          propsMapRef.current.forEach((pr) => {
            if (!pr.body || !isBodyAlive(pr.body)) return;
            const pp = pr.body.translation();
            const dist = Math.hypot(pp.x - t.x, pp.y - t.y, pp.z - t.z);
            if (dist < slamRadius && dist > 0.05) {
              pr.body.applyImpulse(
                toVec3({
                  x: ((pp.x - t.x) / dist) * 24,
                  y: 9.0,
                  z: ((pp.z - t.z) / dist) * 24,
                }),
                true,
              );
            }
          });
        }
      } else if (activeChar.id === 'zoro' && sim.mindControlTimer > 0) {
        // ZORRO CINEMATIC LEVITATION: Smoothly rises off the ground on activation and stays
        // elevated throughout the entire active duration of his ability ("يرتفع عن الأرض طول ما هوي مفعلا")!
        const enc = getSpiderEnclosure(t.x, t.y, t.z, mapId);
        const floorBase = enc.floorY;
        const maxCeilY = enc.ceilY ?? mapCfg.ceilingY;
        const maxSafeHoverY = Math.max(floorBase + 0.88, maxCeilY - 1.72);
        const desiredLift = Math.min(1.32, Math.max(0.88, maxSafeHoverY - floorBase));
        sim.zoroHoverBaseY = approach(sim.zoroHoverBaseY, floorBase, 6.0, dt);

        const hoverTargetAlpha =
          sim.mindControlTimer < 0.85
            ? Math.max(0.05, sim.mindControlTimer / 0.85)
            : 1.0;
        sim.zoroHoverAlpha = approach(sim.zoroHoverAlpha, hoverTargetAlpha, 3.0, dt);
        const floatBob = Math.sin(tClock * 2.35) * 0.08 * sim.zoroHoverAlpha;
        const targetHoverY = Math.min(
          maxSafeHoverY,
          sim.zoroHoverBaseY + desiredLift * sim.zoroHoverAlpha + floatBob,
        );
        nextVy = THREE.MathUtils.clamp((targetHoverY - t.y) * 7.8, -3.4, 4.4);
        sim.isGrounded = false;
        sim.jumpsUsed = 0;
        sim.airTime = 0;
        sim.peakFallSpeed = 0;
        sim.isCrouching = false;
        sim.isProne = false;
        sim.slideTimer = 0;
        sim.mj3BipodManual = false;
        sim.bipodArcRatio = 0;
      } else if (sim.zoroDescending) {
        // Smooth, controlled return to normal grounded combat stance when Zorro's ability ends!
        sim.zoroHoverAlpha = approach(sim.zoroHoverAlpha, 0, 4.5, dt);
        sim.airTime = 0;
        sim.peakFallSpeed = 0;
        if (groundedNow || t.y <= sim.zoroHoverBaseY + 0.22) {
          sim.zoroDescending = false;
          sim.zoroHoverAlpha = 0;
          sim.isGrounded = true;
          sim.jumpsUsed = 0;
          nextVy = Math.min(0, curVel.y);
        } else {
          nextVy = THREE.MathUtils.clamp(curVel.y - 8.0 * dt, -4.4, -1.6);
        }
      } else if (wantsJump) {
        if (sim.isGrounded || sim.jumpsUsed === 0) {
          // First Jump (cleanly stows deployed bipod if jumping out of position)
          if (sim.mj3BipodManual) {
            sim.mj3BipodManual = false;
            sim.bipodArcRatio = 0;
          }
          nextVy = 9.6;
          sim.jumpsUsed = 1;
          sim.isGrounded = false;
          sim.jumpLockTimer = 0.14;
          sim.isCrouching = false;
          sim.isProne = false;
          sim.slideTimer = 0;
          gameAudio.playPlayerJump(false);
        } else if (sim.jumpsUsed === 1 && dSpec.maxJumps >= 2) {
          // Double Jump (High Jump! Disabled in Hardcore where maxJumps === 1)
          nextVy = 10.4;
          sim.jumpsUsed = 2;
          sim.jumpLockTimer = 0.14;
          sim.isCrouching = false;
          sim.recoilPushX += -Math.sin(sim.rotY) * 2.4;
          sim.recoilPushZ += -Math.cos(sim.rotY) * 2.4;
          gameAudio.playPlayerJump(true);
          spawnParticleBurst(t.x, t.y + 0.15, t.z, 8, '#38bdf8', 4.5, 0.12);
          tryTriggerCharacterBark('high_jump');
        }
      }

      body.setLinvel(
        toVec3({
          x: sim.velX * moveScaleX + sim.recoilPushX,
          y: nextVy,
          z: sim.velZ * moveScaleZ + sim.recoilPushZ,
        }),
        true,
      );
    }

    // Smooth camera eye-height transition: Stand (1.44) -> Crouch (0.94) -> Slide (0.72) -> Prone (0.44)
    const targetEye = sim.isProne
      ? 0.44
      : sim.slideTimer > 0
        ? 0.72
        : sim.isCrouching
          ? 0.94
          : getConfig('cameraY');
    sim.currentEyeHeight = approach(sim.currentEyeHeight, targetEye, 13, dt);

    const speedNorm = Math.min(
      1.35,
      Math.hypot(sim.velX, sim.velZ) / Math.max(1, getConfig('playerSpeed')),
    );
    playerAnimRef.current.speedRatio = Math.min(1.2, speedNorm);
    playerAnimRef.current.isSprinting = sim.isSprinting;
    playerAnimRef.current.isSliding = sim.slideTimer > 0;
    playerAnimRef.current.strafeVel = approach(
      playerAnimRef.current.strafeVel,
      strafeInput,
      10,
      dt,
    );
    if (speedNorm > 0.06 && sim.slideTimer <= 0) {
      sim.headBobPhase += dt * (sim.isSprinting ? 12.2 : 8.6);
      playerAnimRef.current.walkPhase += dt * (sim.isSprinting ? 11.4 : 7.6);
      // Synced procedural footsteps while walking/sprinting on floor 1 (concrete) or floor 2 (metal)!
      if (
        sim.isGrounded &&
        sim.zoroHoverAlpha <= 0.12 &&
        speedNorm > 0.16 &&
        !sim.isProne
      ) {
        const stepRate = sim.isSprinting ? 3.1 : sim.isCrouching ? 1.55 : 2.15;
        sim.stepCycleAccum += dt * stepRate * Math.min(1.2, speedNorm);
        if (sim.stepCycleAccum >= 1.0) {
          sim.stepCycleAccum = 0;
          gameAudio.playPlayerFootstep(
            sim.isSprinting,
            sim.playerPos.y >= 2.6 ? 2 : 1,
          );
        }
      }
    } else {
      sim.stepCycleAccum = Math.min(0.65, sim.stepCycleAccum);
    }
    const slideTilt = sim.slideTimer > 0 ? -0.14 : 0;
    sim.strafeRoll = approach(
      sim.strafeRoll,
      -strafeInput * 0.036 * (1 - sim.adsAlpha * 0.6) + slideTilt,
      10,
      dt,
    );

    // ------------------------------------------------------------------
    // 4. Dedicated 2-Slot Weapon Switcher (1 / 2 / Q / Wheel / HUD)
    // ------------------------------------------------------------------
    const swapKey = Boolean(actions?.swap);
    const slot1Key = Boolean(actions?.slot1);
    const slot2Key = Boolean(actions?.slot2);
    const wheelTriggered = lookDeltaRef.current.wheelSwap !== 0;
    if (wheelTriggered) lookDeltaRef.current.wheelSwap = 0;

    let desiredSlot: 0 | 1 | null = null;
    if (slotRequestRef.current.seq !== sim.lastSlotReqSeq) {
      sim.lastSlotReqSeq = slotRequestRef.current.seq;
      const req = slotRequestRef.current.target;
      desiredSlot = req === 'toggle' ? otherSlotIdx : req;
    } else if (slot1Key && !sim.lastSlot1Held) {
      desiredSlot = 0;
    } else if (slot2Key && !sim.lastSlot2Held) {
      desiredSlot = 1;
    } else if ((swapKey && !sim.lastSwapHeld) || wheelTriggered) {
      desiredSlot = otherSlotIdx;
    }
    sim.lastSwapHeld = swapKey;
    sim.lastSlot1Held = slot1Key;
    sim.lastSlot2Held = slot2Key;

    if (
      desiredSlot !== null &&
      desiredSlot !== sim.activeSlot &&
      sim.swapPhase === 'none'
    ) {
      if (!sim.slots[desiredSlot]) {
        gameAudio.playErrorBuzz();
        sim.toastAr = `الخانة ٢ فارغة — اجمع ${getConfig('mysteryBoxCost')} نقطة لصندوق الأسلحة!`;
        sim.toastTimer = 2.0;
      } else {
        const outgoingId = curSlot.id;
        const holsterDur = getWeaponSwapPhaseDuration(outgoingId);
        sim.pendingTargetSlot = desiredSlot;
        sim.swapPhase = 'holster';
        sim.swapDuration = holsterDur;
        sim.swapTimer = holsterDur;
        sim.swapSwitchedMid = false;
        sim.mj3BipodManual = false;
        sim.bipodArcRatio = 0;
        sim.reloadTimer = 0;
        sim.reloadStage = 0;
        sim.burstRemaining = 0;
        syncMagHidden(false);
        sim.touchAdsOn = false;
        gameAudio.playWeaponSwitch(getWeaponCarryZone(outgoingId), 'holster');
      }
    }

    if (sim.swapPhase !== 'none') {
      sim.swapTimer = Math.max(0, sim.swapTimer - dt);
      const phaseDur = Math.max(0.08, sim.swapDuration);
      const phaseProg = 1 - sim.swapTimer / phaseDur;
      playerAnimRef.current.swapPhase = sim.swapPhase;
      playerAnimRef.current.swapProgress = phaseProg;
      playerAnimRef.current.swapAnim =
        sim.swapPhase === 'holster' ? phaseProg * 0.5 : 0.5 + phaseProg * 0.5;

      if (sim.swapTimer <= 0) {
        if (sim.swapPhase === 'holster') {
          const targetS = sim.slots[sim.pendingTargetSlot];
          if (targetS) {
            sim.activeSlot = sim.pendingTargetSlot;
            const newBack = sim.slots[sim.activeSlot === 0 ? 1 : 0];
            syncEquippedWeaponVisuals(targetS.id, newBack ? newBack.id : null);
            const drawDur = getWeaponSwapPhaseDuration(targetS.id);
            sim.swapPhase = 'draw';
            sim.swapDuration = drawDur;
            sim.swapTimer = drawDur;
            sim.swapSwitchedMid = true;
            playerAnimRef.current.swapPhase = 'draw';
            playerAnimRef.current.swapProgress = 0;
            gameAudio.playWeaponSwitch(getWeaponCarryZone(targetS.id), 'draw');
          } else {
            sim.swapPhase = 'none';
            playerAnimRef.current.swapPhase = 'none';
            playerAnimRef.current.swapProgress = 0;
            playerAnimRef.current.swapAnim = 0;
          }
        } else {
          sim.swapPhase = 'none';
          playerAnimRef.current.swapPhase = 'none';
          playerAnimRef.current.swapProgress = 0;
          playerAnimRef.current.swapAnim = 0;
        }
      }
    } else {
      playerAnimRef.current.swapPhase = 'none';
      playerAnimRef.current.swapProgress = 0;
      playerAnimRef.current.swapAnim = 0;
    }

    // ------------------------------------------------------------------
    // 5. Real 4-Stage Reload (with Fast Reload Perk!), Boot Kick & Twin-Shot!
    // ------------------------------------------------------------------
    sim.fireCooldown = Math.max(0, sim.fireCooldown - dt);
    sim.burstDelay = Math.max(0, sim.burstDelay - dt);
    sim.burstHeat = Math.max(0, sim.burstHeat - dt * 1.4);
    sim.kickCooldown = Math.max(0, sim.kickCooldown - dt);
    sim.damageFlash = Math.max(0, sim.damageFlash - dt * 2.5);
    sim.hitMarker = Math.max(0, sim.hitMarker - dt * 5.5);
    sim.invulnTimer = Math.max(0, sim.invulnTimer - dt);
    if (sim.toastTimer > 0) {
      sim.toastTimer -= dt;
      if (sim.toastTimer <= 0) sim.toastAr = null;
    }

    const activeSlotObj = sim.slots[sim.activeSlot] ?? sim.slots[0];
    const activeSpec = WEAPONS[activeSlotObj.id];
    const activeCust = loadoutRef.current.customizations[activeSlotObj.id];
    const activeStock = STOCK_OPTIONS[activeCust?.stock ?? 'standard'];
    const activeScope = SCOPE_OPTIONS[activeCust?.scope ?? 'hybrid_laser'];
    // ONLY Groza and MJ3 can be upgraded from inside concrete ("من داخل الخرسانة")!
    const activeConcreteTier: ConcreteTier = isConcreteUpgradeableWeapon(
      activeSlotObj.id,
    )
      ? (activeCust?.concreteLevel ?? 0)
      : 0;
    const activeConcrete = CONCRETE_UPGRADES[activeConcreteTier];
    const activeUpgradeLv = Math.min(
      MAX_WEAPON_UPGRADES,
      sim.weaponUpgrades[activeSlotObj.id] ?? 0,
    );
    // Each Room-6 Machine upgrade makes the weapon 50% stronger than before (+50% per upgrade, up to 6x)!
    const activeUpgradeDamageMult = Math.pow(
      WEAPON_UPGRADE_POWER_MULT,
      activeUpgradeLv,
    );
    const activeUpgradeColor =
      activeUpgradeLv > 0
        ? WEAPON_UPGRADE_COLORS[Math.min(6, activeUpgradeLv)]
        : null;
    const activeEffectiveMag = getEffectiveWeaponMagSize(
      activeSlotObj.id,
      activeConcreteTier,
    );
    const activeEffectiveDamage =
      (activeSpec.damage +
        getGrozaConcreteDamageBonus(activeSlotObj.id, activeConcreteTier)) *
      activeUpgradeDamageMult;
    const activeEffectiveImpulse =
      activeSpec.impulse +
      activeConcrete.impulseBonus +
      activeUpgradeLv * 0.9;

    // Deployable Bipod: Dedicated Support Button [B] (180° arc + high stability on MJ3 / PKC)
    // OR auto-deploy on Crouch/Prone for Heavy Support LMG!
    const isBipodCapable =
      activeSlotObj.id === 'mj3' || activeSlotObj.id === 'heavy_support_mg';
    const autoBipod =
      activeSlotObj.id === 'heavy_support_mg' &&
      (sim.isCrouching || sim.isProne) &&
      sim.slideTimer <= 0 &&
      !sim.isSprinting &&
      sim.isGrounded &&
      sim.swapTimer <= 0;
    const shouldDeployBipod =
      isBipodCapable &&
      sim.swapTimer <= 0 &&
      (sim.mj3BipodManual || autoBipod);
    if (shouldDeployBipod && !sim.bipodDeployed && !sim.mj3BipodManual) {
      gameAudio.playCrispClick();
    }
    sim.bipodDeployed = shouldDeployBipod;
    playerAnimRef.current.bipodDeployAlpha = approach(
      playerAnimRef.current.bipodDeployAlpha,
      shouldDeployBipod ? 1 : 0,
      9,
      dt,
    );

    // MJ3 Thermal Barrel Heat + Random 2.0s–3.0s Overheat Firing Pause after 50 Rounds!
    sim.mj3OverheatWarnCd = Math.max(0, sim.mj3OverheatWarnCd - dt);
    if (sim.mj3OverheatLockTimer > 0) {
      sim.mj3OverheatLockTimer = Math.max(0, sim.mj3OverheatLockTimer - dt);
      if (sim.mj3OverheatLockTimer <= 0) {
        // Cooldown complete -> reset sustained counter so MJ3 is ready for the next 50 rounds!
        sim.mj3RoundsSinceCool = 0;
        sim.mj3CoolDelayTimer = 0;
        gameAudio.playCrispClick();
        if (activeSlotObj.id === 'mj3') {
          sim.toastAr = '✓ بردت سبطانة MJ3 — جاهز للإطلاق! • MJ3 Cooled Down!';
          sim.toastTimer = 2.0;
        }
      }
    } else if (sim.mj3CoolDelayTimer > 0) {
      sim.mj3CoolDelayTimer = Math.max(0, sim.mj3CoolDelayTimer - dt);
    } else if (sim.mj3RoundsSinceCool > 0) {
      sim.mj3RoundsSinceCool = Math.max(0, sim.mj3RoundsSinceCool - dt * 16);
    }

    const targetMj3Heat =
      sim.mj3OverheatLockTimer > 0
        ? Math.max(0.45, Math.min(1.0, sim.mj3OverheatLockTimer / 2.0))
        : sim.mj3RoundsSinceCool >= MJ3_HEAT_THRESHOLD_ROUNDS
          ? 1.0
          : sim.mj3RoundsSinceCool >= 32
            ? ((sim.mj3RoundsSinceCool - 32) /
                (MJ3_HEAT_THRESHOLD_ROUNDS - 32)) *
              0.32
            : 0;
    sim.mj3BarrelHeat = approach(
      sim.mj3BarrelHeat,
      targetMj3Heat,
      targetMj3Heat > sim.mj3BarrelHeat ? 6.5 : 1.8,
      dt,
    );
    playerAnimRef.current.barrelHeat =
      activeSlotObj.id === 'mj3' ? sim.mj3BarrelHeat : 0;

    const startRealReload = () => {
      if (activeSpec.isMelee) return;
      if (activeSlotObj.reserve <= 0) {
        gameAudio.playErrorBuzz();
        tryTriggerCharacterBark('out_of_ammo');
        return;
      }
      const fastPerkMult = hasPerk('fast_reload') ? 2.15 : 1.0;
      const dur =
        activeSpec.reloadTime / (activeStock.reloadSpeedMult * fastPerkMult);
      sim.reloadDuration = dur;
      sim.reloadTimer = dur;
      sim.reloadStage = 0;
      sim.touchAdsOn = false;
      gameAudio.playCrispClick();
    };

    if (sim.reloadTimer > 0) {
      sim.reloadTimer = Math.max(0, sim.reloadTimer - dt);
      const rp = 1 - sim.reloadTimer / Math.max(0.1, sim.reloadDuration);
      playerAnimRef.current.reloading = true;
      playerAnimRef.current.reloadProgress = rp;

      if (sim.reloadStage === 0 && rp >= 0.16) {
        sim.reloadStage = 1;
        syncMagHidden(true);
        gameAudio.playReloadMagOut();
        playerAnimRef.current.reloadJolt = 0.4;
      }
      if (sim.reloadStage === 1 && rp >= 0.31) {
        sim.reloadStage = 2;
        _ejectLocal.set(0.1, -0.44, -0.46);
        _ejectWorld
          .copy(_ejectLocal)
          .applyQuaternion(camera.quaternion)
          .add(camera.position);
        _ejectVel.set(-0.7, -1.0, -0.25).applyQuaternion(camera.quaternion);
        spawnCasingOrMag(
          _ejectWorld.x,
          _ejectWorld.y,
          _ejectWorld.z,
          _ejectVel.x + sim.velX * 0.4,
          _ejectVel.y,
          _ejectVel.z + sim.velZ * 0.4,
          'mag',
          '#1e293b',
        );
      }
      if (sim.reloadStage === 2 && rp >= 0.65) {
        sim.reloadStage = 3;
        syncMagHidden(false);
        gameAudio.playReloadMagIn();
        playerAnimRef.current.reloadJolt = 1.3;
      }
      if (sim.reloadStage === 3 && rp >= 0.76) {
        sim.reloadStage = 4;
        gameAudio.playReloadBoltRack();
        playerAnimRef.current.slideKick = 1.0;
        playerAnimRef.current.reloadJolt = 0.85;
      }

      if (sim.reloadTimer <= 0) {
        const needed = Math.max(0, activeEffectiveMag - activeSlotObj.ammo);
        const loaded = Math.min(needed, activeSlotObj.reserve);
        activeSlotObj.ammo += loaded;
        activeSlotObj.reserve -= loaded;
        sim.reloadStage = 0;
        syncMagHidden(false);
        playerAnimRef.current.reloading = false;
        playerAnimRef.current.reloadProgress = 0;
      }
    } else {
      playerAnimRef.current.reloading = false;
      playerAnimRef.current.reloadProgress = 0;
    }

    const reloadPressed = Boolean(actions?.reload);
    const touchReload = (touch.taps.reload ?? 0) > 0;
    if (touchReload) touch.taps.reload = 0;
    const hudReload = hudQ.reload > 0;
    if (hudReload) hudQ.reload = 0;
    const wantsReload =
      (reloadPressed && !sim.lastReloadHeld) || touchReload || hudReload;
    sim.lastReloadHeld = reloadPressed;

    // Medkit / Healing + Energy Boost (Key H or Bottom-Center `إسعاف` Button!)
    const healKey = Boolean(actions?.heal);
    const hudHeal = hudQ.heal > 0;
    if (hudHeal) hudQ.heal = 0;
    const wantsHeal = (healKey && !sim.lastHealHeld) || hudHeal;
    sim.lastHealHeld = healKey;
    if (wantsHeal && sim.healCooldown <= 0) {
      if (sim.medkits <= 0) {
        gameAudio.playErrorBuzz();
        sim.toastAr = 'لا توجد حقائب إسعاف متبقية!';
        sim.toastTimer = 1.6;
      } else if (sim.hp >= maxHealth && sim.boostEnergy >= 95) {
        gameAudio.playCrispClick();
        sim.toastAr = 'الصحة والطاقة مكتملتان!';
        sim.toastTimer = 1.4;
      } else {
        sim.medkits -= 1;
        sim.healCooldown = 1.4;
        sim.hp = Math.min(maxHealth, sim.hp + 55);
        sim.boostEnergy = Math.min(100, sim.boostEnergy + 50);
        gameAudio.playPowerupChime();
        sim.toastAr = `إسعاف فوري (+55 صحة و+50 طاقة • متبقي ${sim.medkits})`;
        sim.toastTimer = 2.0;
      }
    }

    if (
      wantsReload &&
      !activeSpec.isMelee &&
      sim.reloadTimer <= 0 &&
      sim.swapTimer <= 0 &&
      activeSlotObj.ammo < activeEffectiveMag
    ) {
      startRealReload();
    }

    // ------------------------------------------------------------------
    // 5C. Mechanical Frag Grenades (4 Grenades — Key G or HUD Button!)
    // ------------------------------------------------------------------
    const grenadeKey = Boolean(actions?.grenade);
    const hudGrenade = hudQ.grenade > 0;
    if (hudGrenade) hudQ.grenade = 0;
    const wantsGrenade =
      (grenadeKey && !sim.lastGrenadeHeld) || hudGrenade;
    sim.lastGrenadeHeld = grenadeKey;

    if (wantsGrenade && sim.grenadeCooldown <= 0 && !sim.activeGrenade.active) {
      if (sim.grenades <= 0) {
        gameAudio.playErrorBuzz();
        sim.toastAr = 'لا توجد قنابل متبقية!';
        sim.toastTimer = 1.6;
      } else {
        sim.grenades -= 1;
        sim.grenadeCooldown = 0.85;
        gameAudio.playGrenadePinPull();
        const throwPitch = Math.max(-0.2, Math.min(0.6, sim.pitch + 0.2));
        const cosP = Math.cos(throwPitch);
        const dirX = -Math.sin(sim.rotY) * cosP;
        const dirY = Math.sin(throwPitch);
        const dirZ = -Math.cos(sim.rotY) * cosP;
        const throwSpeed = 14.5;
        sim.activeGrenade = {
          active: true,
          x: sim.playerPos.x + dirX * 0.75,
          y: sim.playerPos.y + sim.currentEyeHeight - 0.1,
          z: sim.playerPos.z + dirZ * 0.75,
          vx: dirX * throwSpeed + sim.velX * 0.35,
          vy: dirY * throwSpeed + 3.8,
          vz: dirZ * throwSpeed + sim.velZ * 0.35,
          rx: 0,
          ry: 0,
          fuse: 1.65,
          bounces: 0,
        };
        sim.toastAr = `رمي قنبلة متفجرة! (متبقي ${sim.grenades})`;
        sim.toastTimer = 1.4;
      }
    }

    // Step active tumbling frag grenade physics & mechanical detonation!
    if (sim.activeGrenade.active) {
      const g = sim.activeGrenade;
      g.fuse -= dt;
      g.vy -= 22 * dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.z += g.vz * dt;
      g.rx += dt * 11;
      g.ry += dt * 9;

      // Perimeter wall bounces (map-aware bounds!)
      const gb = mapCfg.grenadeBounds;
      if (g.x < gb.minX || g.x > gb.maxX) {
        g.x = THREE.MathUtils.clamp(g.x, gb.minX, gb.maxX);
        g.vx *= -0.5;
        gameAudio.playGrenadeBounce();
      }
      if (g.z < gb.minZ || g.z > gb.maxZ) {
        g.z = THREE.MathUtils.clamp(g.z, gb.minZ, gb.maxZ);
        g.vz *= -0.5;
        gameAudio.playGrenadeBounce();
      }
      // Ground / 2nd Floor / 3rd Floor bounce
      const gBaseFloor =
        mapId === 'campaign_theater'
          ? g.y > 3.6 && g.z >= 5.6
            ? 4.0
            : 0.0
          : mapId === 'forest_manor'
            ? g.y > 7.6
              ? 8.0
              : g.y > 3.6
                ? 4.0
                : 0.0
            : g.y > 3.6 && g.z < -8.0
              ? 4.0
              : 0.0;
      const gFloorY = gBaseFloor + 0.14;
      if (g.y < gFloorY) {
        g.y = gFloorY;
        if (Math.abs(g.vy) > 1.4) {
          gameAudio.playGrenadeBounce();
          sim.lastNoise = {
            x: g.x,
            y: g.y,
            z: g.z,
            time: sim.elapsedSec,
            radius: 13,
          };
          spawnParticleBurst(g.x, g.y, g.z, 3, '#cbd5e1', 2.2, 0.06);
        }
        g.vy = Math.abs(g.vy) * 0.42;
        if (g.vy < 0.7) g.vy = 0;
        g.vx *= 0.68;
        g.vz *= 0.68;
        g.bounces += 1;
      }

      grenadeVisRef.current.active = true;
      grenadeVisRef.current.x = g.x;
      grenadeVisRef.current.y = g.y;
      grenadeVisRef.current.z = g.z;
      grenadeVisRef.current.rx = g.rx;
      grenadeVisRef.current.ry = g.ry;
      grenadeVisRef.current.fuseLeft = g.fuse;

      if (g.fuse <= 0) {
        g.active = false;
        grenadeVisRef.current.active = false;
        triggerExplosion(g.x, g.y, g.z, 6.8, 32);
      }
    } else {
      grenadeVisRef.current.active = false;
    }

    // Dedicated Boot KICK Button (F / Touch `ركلة` / HUD)
    // ------------------------------------------------------------------
    // 5B. Character Active Abilities (Sisi: الغضب | Kasia: حارس M416 | Fares: الدرع الحديدي)
    // ------------------------------------------------------------------
    sim.abilityCooldownTimer = Math.max(0, sim.abilityCooldownTimer - dt);
    sim.abilityActiveTimer = Math.max(0, sim.abilityActiveTimer - dt);

    const abilityKey = Boolean(actions?.ability);
    const hudAbility = hudQ.ability > 0;
    if (hudAbility) hudQ.ability = 0;
    const wantsAbility = (abilityKey && !sim.lastAbilityHeld) || hudAbility;
    sim.lastAbilityHeld = abilityKey;

    if (wantsAbility && activeChar.id !== 'caesar') {
      if (sim.abilityCooldownTimer > 0) {
        gameAudio.playErrorBuzz();
        sim.toastAr = `القدرة قيد الشحن (${Math.ceil(sim.abilityCooldownTimer)}ث)`;
        sim.toastTimer = 1.6;
      } else if (activeChar.id === 'sisi' && sim.sisiPhase === 'idle') {
        // SISI: WRATH — Very slow cinematic levitation lift-off -> heavy slam down with screen shake & red sparks!
        sim.abilityCooldownTimer = getSisiCooldown(activeChar.level);
        sim.sisiPhase = 'rising';
        sim.sisiTimer = 0;
        sim.sisiStartY = sim.playerPos.y;
        sim.sisiRiseSparkCd = 0;
        sim.isCrouching = false;
        sim.isProne = false;
        sim.slideTimer = 0;
        sim.isSprinting = false;
        sim.isGrounded = false;
        sim.jumpLockTimer = 0.25;
        gameAudio.playSisiBattleCry();
        tryTriggerCharacterBark('ability');
      } else if (activeChar.id === 'kasia') {
        // KASIA: Summon 3D AI Tactical Companion carrying M416 for 60s..120s every 180s!
        const dur = getKasiaDurationSec(activeChar.level);
        sim.allyActiveTimer = dur;
        sim.abilityActiveTimer = dur;
        sim.abilityCooldownTimer = KASIA_COOLDOWN_SEC;
        sim.allyPos.set(
          sim.playerPos.x - Math.sin(sim.rotY) * 2.0,
          sim.playerPos.y,
          sim.playerPos.z - Math.cos(sim.rotY) * 2.0,
        );
        sim.allyRotY = sim.rotY;
        sim.allyFireCd = 0.2;
        allyAnimRef.current.active = true;
        gameAudio.playAllySummon();
        spawnParticleBurst(
          sim.allyPos.x,
          sim.allyPos.y + 1.1,
          sim.allyPos.z,
          18,
          '#c084fc',
          6.5,
          0.16,
        );
        tryTriggerCharacterBark('ability');
      } else if (activeChar.id === 'fares') {
        // FARES: Iron Bulwark — Heavy damage reduction & rapid fire boost!
        const dur = getFaresDurationSec(activeChar.level);
        sim.abilityActiveTimer = dur;
        sim.abilityCooldownTimer = getFaresCooldown(activeChar.level);
        gameAudio.playPowerupChime();
        spawnParticleBurst(
          sim.playerPos.x,
          sim.playerPos.y + 1.1,
          sim.playerPos.z,
          16,
          '#f59e0b',
          6,
          0.16,
        );
        tryTriggerCharacterBark('ability');
      } else if (activeChar.id === 'zoro') {
        // ZORO: Cinematic Levitation Lift-Off + Low Sinister Evil Laugh + Mind Control + Demonic Black Aura!
        const dur = getZoroDurationSec(activeChar.level);
        const nextVariant =
          sim.zoroLastScaryIdx < 0
            ? Math.floor(Math.random() * ZORO_SCARY_FORMS.length)
            : (sim.zoroLastScaryIdx + 1) % ZORO_SCARY_FORMS.length;
        sim.zoroLastScaryIdx = nextVariant;
        sim.zoroScaryVariant = nextVariant;
        demonicAuraRef.current.variant = nextVariant;
        setZoroScaryVariant(nextVariant);
        const formSpec = ZORO_SCARY_FORMS[nextVariant];

        const zEnc = getSpiderEnclosure(
          sim.playerPos.x,
          sim.playerPos.y,
          sim.playerPos.z,
          mapId,
        );
        sim.zoroHoverBaseY = zEnc.floorY;
        sim.zoroDescending = false;
        sim.zoroCineLiftTimer = 1.25;
        sim.zoroLaughCd = 0.42; // Low evil laugh starts cleanly as Zorro rises off the ground!
        sim.isCrouching = false;
        sim.isProne = false;
        sim.slideTimer = 0;
        sim.mj3BipodManual = false;
        sim.bipodArcRatio = 0;

        sim.abilityActiveTimer = dur;
        sim.mindControlTimer = dur;
        sim.wasMindControlActive = true;
        sim.abilityCooldownTimer = ZORO_COOLDOWN_SEC;
        sim.camShake = Math.min(1.0, sim.camShake + 0.4);
        gameAudio.playZoroMindControlStart();
        spawnParticleBurst(
          sim.playerPos.x,
          sim.playerPos.y + 0.25,
          sim.playerPos.z,
          28,
          '#09090b',
          7.6,
          0.24,
        );
        spawnParticleBurst(
          sim.playerPos.x,
          sim.playerPos.y + 1.15,
          sim.playerPos.z,
          18,
          formSpec.wispAccent,
          6.8,
          0.16,
        );
        sim.toastAr = `الهالة السوداء • ${formSpec.nameAr} (${dur}ث) — يرتفع عن الأرض والزومبي يهاجمون بعضهم!`;
        sim.toastTimer = 3.8;

        // Shalban reacts immediately to Zorro's scary aura, says one of his 3 lines, and steps slightly back!
        const reactLines = GOOFY_COMPANION.zoroAbilityReactionLines;
        const reactLine = reactLines[sim.goofyZoroReactIdx % reactLines.length];
        sim.goofyZoroReactIdx = (sim.goofyZoroReactIdx + 1) % reactLines.length;
        sim.goofyZoroRetreatTimer = Math.min(dur, 7.5);
        sim.goofyFollowupTimer = 0;
        sim.goofyFollowupText = null;
        sim.voiceLine = {
          characterId: GOOFY_COMPANION.id,
          speakerAr: GOOFY_COMPANION.nameAr,
          textAr: reactLine,
          accentColor: GOOFY_COMPANION.accentColor,
          expression: 'panicked',
        };
        sim.voiceLineTimer = 4.2;
        sim.voiceLineDuration = 4.2;
        goofyAnimRef.current.stumbleTimer = 0.45;
        const awayDx = sim.goofyPos.x - sim.playerPos.x;
        const awayDz = sim.goofyPos.z - sim.playerPos.z;
        const awayLen = Math.hypot(awayDx, awayDz) || 1;
        sim.goofyVelX += (awayDx / awayLen) * 3.4;
        sim.goofyVelZ += (awayDz / awayLen) * 3.4;
        gameAudio.playGoofyChuckle();
      } else if (activeChar.id === 'ahmed_youssef') {
        // AHMED YOUSSEF: Oversized Red Umbrella 3× 360° Spins (1-Minute / 60s Cooldown)!
        sim.abilityCooldownTimer = AHMED_YOUSSEF_COOLDOWN_SEC;
        sim.abilityActiveTimer = AHMED_YOUSSEF_SPIN_DURATION_SEC;
        sim.ahmedSpinDuration = AHMED_YOUSSEF_SPIN_DURATION_SEC;
        sim.ahmedSpinTimer = AHMED_YOUSSEF_SPIN_DURATION_SEC;
        sim.ahmedSpinSweepCount = 0;
        sim.ahmedSpinStep = 1;
        sim.ahmedSpinBaseYaw = sim.rotY;
        sim.touchAdsOn = false;
        sim.isCrouching = false;
        sim.isProne = false;
        sim.slideTimer = 0;
        sim.mj3BipodManual = false;
        sim.bipodArcRatio = 0;
        sim.invulnTimer = Math.max(
          sim.invulnTimer,
          AHMED_YOUSSEF_SPIN_DURATION_SEC + 0.2,
        );
        sim.camShake = Math.min(1.1, sim.camShake + 0.42);
        gameAudio.playUmbrellaSpin();
        spawnParticleBurst(
          sim.playerPos.x,
          sim.playerPos.y + 1.15,
          sim.playerPos.z,
          24,
          '#ef4444',
          8.2,
          0.17,
        );
        const cSpec = CHARACTERS.ahmed_youssef;
        const spinDecisive =
          AHMED_YOUSSEF_DECISIVE_LINES[
            sim.ahmedDecisiveIdx % AHMED_YOUSSEF_DECISIVE_LINES.length
          ];
        sim.ahmedDecisiveIdx += 1;
        sim.voiceLine = {
          characterId: 'ahmed_youssef',
          speakerAr: cSpec.nameAr,
          textAr: spinDecisive,
          accentColor: cSpec.accentColor,
          expression: 'serious',
        };
        sim.voiceLineTimer = 3.5;
        sim.voiceLineDuration = 3.5;
        sim.toastAr =
          '☂️ أحمد يوسف: 3 لفات 360° بالمظلة الحمراء العملاقة! • 3× 360° Red Umbrella Spin!';
        sim.toastTimer = 2.8;
      }
    }

    // Ahmed Youssef's 3× 360° Oversized Red Umbrella Active Spin (smooth 3rd-person showcase + 3 radial sweeps!)
    if (sim.ahmedSpinTimer > 0) {
      sim.ahmedSpinTimer = Math.max(0, sim.ahmedSpinTimer - dt);
      const spinProg =
        1 - sim.ahmedSpinTimer / Math.max(0.1, sim.ahmedSpinDuration);
      const uRadius = getAhmedUmbrellaRadius(activeChar.level);
      const uDmg = getAhmedUmbrellaDamage(activeChar.level);
      sim.invulnTimer = Math.max(sim.invulnTimer, 0.22);
      sim.ahmedSpinStep = (
        spinProg < 1 / 3 ? 1 : spinProg < 2 / 3 ? 2 : 3
      ) as 1 | 2 | 3;

      // Smooth 3rd-person camera pull-back envelope (eases out cleanly in final 0.28s!)
      const camTarget =
        sim.ahmedSpinTimer < 0.28
          ? Math.max(0, sim.ahmedSpinTimer / 0.28)
          : 1.0;
      sim.ahmedSpinCamAlpha = approach(sim.ahmedSpinCamAlpha, camTarget, 11.5, dt);

      ahmedUmbrellaRef.current.active = true;
      ahmedUmbrellaRef.current.x = sim.playerPos.x;
      ahmedUmbrellaRef.current.y = sim.playerPos.y;
      ahmedUmbrellaRef.current.z = sim.playerPos.z;
      ahmedUmbrellaRef.current.baseYaw = sim.ahmedSpinBaseYaw;
      ahmedUmbrellaRef.current.progress = spinProg;
      ahmedUmbrellaRef.current.radius = uRadius;

      // Deliver 3 heavy 360° radial sweep impacts (one per full 360° revolution!)
      const sweepThresholds = [0.16, 0.5, 0.84];
      if (
        sim.ahmedSpinSweepCount < 3 &&
        spinProg >= sweepThresholds[sim.ahmedSpinSweepCount]
      ) {
        sim.ahmedSpinSweepCount += 1;
        sim.camShake = Math.min(1.2, sim.camShake + 0.35);
        spawnParticleBurst(
          sim.playerPos.x,
          sim.playerPos.y + 1.15,
          sim.playerPos.z,
          18,
          '#ef4444',
          9.8,
          0.16,
        );
        spawnParticleBurst(
          sim.playerPos.x,
          sim.playerPos.y + 1.35,
          sim.playerPos.z,
          10,
          '#facc15',
          7.4,
          0.11,
        );
        const umbKills: Array<{id: number; ix: number; iy: number; iz: number}> =
          [];
        zombiesMapRef.current.forEach((zt, zid) => {
          if (!zt.body || !isBodyAlive(zt.body)) return;
          const zp = zt.body.translation();
          const dx = zp.x - sim.playerPos.x;
          const dy = Math.abs(zp.y - sim.playerPos.y);
          const dz = zp.z - sim.playerPos.z;
          const dist = Math.hypot(dx, dz);
          if (dist <= uRadius && dy < 2.8) {
            const inv = dist > 0.05 ? 1 / dist : 1;
            const nx = dist > 0.05 ? dx * inv : Math.cos(zid);
            const nz = dist > 0.05 ? dz * inv : Math.sin(zid);
            const dmg =
              sim.instaKillTimer > 0 ? Math.max(9999, zt.hp + 10) : uDmg;
            zt.hp -= dmg;
            zt.anim.hitFlash = 1.0;
            zt.anim.knockdown = 1.25;
            zt.anim.getUpProgress = 0;
            zt.anim.stagger = 1.25;
            zt.knockVx += nx * 8.6;
            zt.knockVz += nz * 8.6;
            if (zt.hp <= 0) {
              umbKills.push({id: zid, ix: nx * 21, iy: 12.5, iz: nz * 21});
            }
          }
        });
        umbKills.forEach((k) =>
          eliminateZombie(k.id, k.ix, k.iy, k.iz, 'torso', true),
        );
      }
      if (sim.ahmedSpinTimer <= 0) {
        ahmedUmbrellaRef.current.active = false;
        sim.ahmedSpinStep = 0;
      }
    } else {
      ahmedUmbrellaRef.current.active = false;
      sim.ahmedSpinStep = 0;
      sim.ahmedSpinCamAlpha = approach(sim.ahmedSpinCamAlpha, 0, 12.0, dt);
    }

    // Ahmed Youssef Personality Loop:
    // 1. NEVER gives Shalban room to talk/debate ("لا يعطي مجال للحديث والنقاش مع شلبان") — cuts him off immediately!
    // 2. Frequent sarcastic jokes ("يمزح كثيراً") + quick-tempered Shalban scolds + sharp decisive "استرجل" lines!
    if (activeChar.id === 'ahmed_youssef' && launchCountdown <= 0) {
      // If Shalban tries to talk at all, Ahmed Youssef cuts him off after ~1.1s with zero discussion!
      if (sim.voiceLine?.characterId === 'shalban') {
        if (sim.ahmedCutOffShalbanTimer <= 0) {
          sim.ahmedCutOffShalbanTimer = 1.15;
        } else {
          sim.ahmedCutOffShalbanTimer -= dt;
          if (sim.ahmedCutOffShalbanTimer <= 0) {
            const cSpec = CHARACTERS.ahmed_youssef;
            const scoldLine =
              AHMED_YOUSSEF_SHALBAN_SCOLD_LINES[
                sim.ahmedScoldIdx % AHMED_YOUSSEF_SHALBAN_SCOLD_LINES.length
              ];
            sim.ahmedScoldIdx += 1;
            sim.goofyTalkTimer = 0;
            sim.goofyFollowupTimer = 0;
            sim.goofyFollowupText = null;
            goofyAnimRef.current.stumbleTimer = Math.max(
              goofyAnimRef.current.stumbleTimer,
              0.55,
            );
            goofyAnimRef.current.mood = 'confused';
            sim.voiceLine = {
              characterId: 'ahmed_youssef',
              speakerAr: cSpec.nameAr,
              textAr: scoldLine,
              accentColor: cSpec.accentColor,
              expression: 'serious',
            };
            sim.voiceLineTimer = 4.2;
            sim.voiceLineDuration = 4.2;
            sim.ahmedBanterCd = 11.5;
          }
        }
      } else {
        sim.ahmedCutOffShalbanTimer = 0;
      }

      sim.ahmedBanterCd -= dt;
      if (sim.ahmedBanterCd <= 0 && sim.voiceLineTimer <= 0) {
        sim.ahmedBanterCd = 10.5 + Math.random() * 5.0;
        const cSpec = CHARACTERS.ahmed_youssef;
        const roll = Math.random();
        let line: string;
        let expr: CharacterExpression = 'normal';
        if (roll < 0.42) {
          // Quick-tempered insult/scold directed at Shalban with zero room for talk!
          line =
            AHMED_YOUSSEF_SHALBAN_SCOLD_LINES[
              sim.ahmedScoldIdx % AHMED_YOUSSEF_SHALBAN_SCOLD_LINES.length
            ];
          sim.ahmedScoldIdx += 1;
          expr = 'serious';
          goofyAnimRef.current.stumbleTimer = Math.max(
            goofyAnimRef.current.stumbleTimer,
            0.42,
          );
        } else if (roll < 0.78) {
          // Frequent sarcastic joke / banter ("يمزح كثيراً")!
          line =
            AHMED_YOUSSEF_JOKE_LINES[
              sim.ahmedJokeIdx % AHMED_YOUSSEF_JOKE_LINES.length
            ];
          sim.ahmedJokeIdx += 1;
          expr = 'normal';
        } else {
          // Sharp, decisive "استرجل" no-nonsense line!
          line =
            AHMED_YOUSSEF_DECISIVE_LINES[
              sim.ahmedDecisiveIdx % AHMED_YOUSSEF_DECISIVE_LINES.length
            ];
          sim.ahmedDecisiveIdx += 1;
          expr = 'serious';
        }
        sim.voiceLine = {
          characterId: 'ahmed_youssef',
          speakerAr: cSpec.nameAr,
          textAr: line,
          accentColor: cSpec.accentColor,
          expression: expr,
        };
        sim.voiceLineTimer = 4.2;
        sim.voiceLineDuration = 4.2;
      }
    }

    // Zoro's Demonic Black Aura, Cinematic Levitation & Low Evil Laugh smooth lifecycle!
    sim.zoroCineLiftTimer = Math.max(0, sim.zoroCineLiftTimer - dt);
    if (sim.mindControlTimer > 0) {
      sim.mindControlTimer = Math.max(0, sim.mindControlTimer - dt);
      const fadeTarget =
        sim.mindControlTimer < 1.35
          ? Math.max(0, sim.mindControlTimer / 1.35)
          : 1.0;
      sim.mindControlAlpha = approach(sim.mindControlAlpha, fadeTarget, 5.2, dt);

      // Synced Low, Sinister Evil Laugh ("ضحكة خافتة شريرة") throughout active levitation!
      if (activeChar.id === 'zoro' && sim.mindControlTimer > 1.1) {
        sim.zoroLaughCd -= dt;
        if (sim.zoroLaughCd <= 0) {
          const isInitial = sim.zoroHoverAlpha < 0.85;
          gameAudio.playZoroEvilLaugh(!isInitial);
          sim.zoroLaughCd = 3.5 + Math.random() * 1.1;
        }
      }

      sim.mindControlAuraEmitCd -= dt;
      if (sim.mindControlAuraEmitCd <= 0) {
        sim.mindControlAuraEmitCd = 0.14;
        const ang = Math.random() * Math.PI * 2;
        const rad = 0.95 + Math.random() * 0.55;
        const curFormAccent =
          sim.zoroScaryVariant !== null
            ? ZORO_SCARY_FORMS[sim.zoroScaryVariant % ZORO_SCARY_FORMS.length]
                .wispAccent
            : '#4c1d95';
        spawnParticleBurst(
          sim.playerPos.x + Math.cos(ang) * rad,
          sim.zoroHoverBaseY + 0.18 + Math.random() * (0.95 + Math.max(0, sim.playerPos.y - sim.zoroHoverBaseY)),
          sim.playerPos.z + Math.sin(ang) * rad,
          3,
          Math.random() < 0.7 ? '#07040d' : curFormAccent,
          2.6,
          0.16,
        );
      }
    } else {
      if (sim.wasMindControlActive) {
        sim.wasMindControlActive = false;
        sim.zoroDescending = true;
        sim.zoroLaughCd = 0;
        gameAudio.playZoroMindControlEnd();
        sim.toastAr = 'تلاشت الهالة السوداء وعاد زورو للأرض • Black Aura Faded';
        sim.toastTimer = 2.2;
      }
      sim.mindControlAlpha = approach(sim.mindControlAlpha, 0, 2.8, dt);
      if (!sim.zoroDescending) {
        sim.zoroHoverAlpha = approach(sim.zoroHoverAlpha, 0, 4.0, dt);
      }
      if (sim.mindControlAlpha <= 0.04 && sim.zoroScaryVariant !== null) {
        sim.zoroScaryVariant = null;
        setZoroScaryVariant(null);
      }
    }
    demonicAuraRef.current.x = sim.playerPos.x;
    demonicAuraRef.current.y = sim.playerPos.y;
    demonicAuraRef.current.z = sim.playerPos.z;
    demonicAuraRef.current.hoverHeight = Math.max(
      0,
      sim.playerPos.y - sim.zoroHoverBaseY,
    );
    demonicAuraRef.current.alpha = sim.mindControlAlpha;

    // Kasia's Summoned M416 Tactical Companion AI Loop!
    if (sim.allyActiveTimer > 0) {
      sim.allyActiveTimer = Math.max(0, sim.allyActiveTimer - dt);
      allyAnimRef.current.active = sim.allyActiveTimer > 0;
      if (sim.allyActiveTimer <= 0) {
        sim.toastAr = 'انتهت مهمة حارس الـ M416!';
        sim.toastTimer = 2.2;
      } else {
        // Follow player at a clean 2.4m flank offset across rooms & floors
        const desiredX = sim.playerPos.x + Math.cos(sim.rotY) * 2.1;
        const desiredZ = sim.playerPos.z - Math.sin(sim.rotY) * 2.1;
        const dxFollow = desiredX - sim.allyPos.x;
        const dzFollow = desiredZ - sim.allyPos.z;
        const followDist = Math.hypot(dxFollow, dzFollow);
        if (followDist > 12 || Math.abs(sim.playerPos.y - sim.allyPos.y) > 2.4) {
          sim.allyPos.set(desiredX, sim.playerPos.y, desiredZ);
        } else if (followDist > 1.4) {
          const step = Math.min(followDist, 6.2 * dt);
          sim.allyPos.x += (dxFollow / followDist) * step;
          sim.allyPos.z += (dzFollow / followDist) * step;
          sim.allyPos.y = approach(sim.allyPos.y, sim.playerPos.y, 10, dt);
          allyAnimRef.current.moving = true;
        } else {
          allyAnimRef.current.moving = false;
        }

        // Acquire nearest zombie & fire M416 bursts!
        sim.allyFireCd = Math.max(0, sim.allyFireCd - dt);
        let bestZId: number | null = null;
        let bestZDist = 24;
        let bestZx = 0;
        let bestZy = 0;
        let bestZz = 0;

        zombiesMapRef.current.forEach((zt, zid) => {
          if (!zt.body || !isBodyAlive(zt.body)) return;
          const zp = zt.body.translation();
          const d = Math.hypot(
            zp.x - sim.allyPos.x,
            zp.y - sim.allyPos.y,
            zp.z - sim.allyPos.z,
          );
          if (d < bestZDist) {
            bestZDist = d;
            bestZId = zid;
            bestZx = zp.x;
            bestZy = zp.y + 1.15;
            bestZz = zp.z;
          }
        });

        if (bestZId !== null) {
          const aimDx = bestZx - sim.allyPos.x;
          const aimDz = bestZz - sim.allyPos.z;
          const targetRot = Math.atan2(-aimDx, -aimDz);
          const diff =
            THREE.MathUtils.euclideanModulo(
              targetRot - sim.allyRotY + Math.PI,
              Math.PI * 2,
            ) - Math.PI;
          sim.allyRotY += THREE.MathUtils.clamp(diff, -10 * dt, 10 * dt);

          if (sim.allyFireCd <= 0) {
            sim.allyFireCd = 0.16; // Rapid M416 fire rate!
            allyAnimRef.current.muzzleFlash = 1.0;
            gameAudio.playGunshotBlast();
            const zt = zombiesMapRef.current.get(bestZId);
            if (zt) {
              const muzX = sim.allyPos.x - Math.sin(sim.allyRotY) * 0.9;
              const muzY = sim.allyPos.y + 1.28;
              const muzZ = sim.allyPos.z - Math.cos(sim.allyRotY) * 0.9;
              spawnTracer(muzX, muzY, muzZ, bestZx, bestZy, bestZz, '#38bdf8');
              const allyDmg =
                sim.instaKillTimer > 0
                  ? Math.max(9999, zt.hp + 10)
                  : 28 + activeChar.level * 1.1;
              zt.hp -= allyDmg;
              zt.anim.hitFlash = 1.0;
              zt.anim.stagger = Math.min(1.0, zt.anim.stagger + 0.45);
              const invAllyD = 1 / Math.max(0.2, bestZDist);
              applyLocalizedZombieHitVisuals(
                zt,
                bestZx,
                bestZy,
                bestZz,
                aimDx * invAllyD,
                0.05,
                aimDz * invAllyD,
                'torso',
                bestZDist,
              );
              if (zt.hp <= 0) {
                const invD = 1 / Math.max(0.2, bestZDist);
                eliminateZombie(
                  bestZId,
                  aimDx * invD * 8,
                  0.5,
                  aimDz * invD * 8,
                  'torso',
                );
              }
            }
          }
        } else if (followDist > 1.4) {
          sim.allyRotY = Math.atan2(-dxFollow, -dzFollow);
        }

        if (allyGroupRef.current) {
          allyGroupRef.current.position.copy(sim.allyPos);
          allyGroupRef.current.rotation.y = sim.allyRotY;
        }
      }
    } else {
      allyAnimRef.current.active = false;
    }

    // ------------------------------------------------------------------
    // 5B2. Goofy Dim-Witted Permanent Companion ("شلبان • Shalban") AI!
    // Accompanies EVERY playable character across BOTH maps with heavy
    // grounded physics, non-blocking pathing, goofy habits & combat help!
    // ------------------------------------------------------------------
    {
      const gAnim = goofyAnimRef.current;
      sim.goofyFireCd = Math.max(0, sim.goofyFireCd - dt);
      sim.goofyWrongWayCd = Math.max(0, sim.goofyWrongWayCd - dt);
      sim.goofyConfusedCd = Math.max(0, sim.goofyConfusedCd - dt);
      sim.goofyProudTimer = Math.max(0, sim.goofyProudTimer - dt);
      sim.goofyTalkTimer = Math.max(0, sim.goofyTalkTimer - dt);
      sim.goofyBoastCd = Math.max(0, sim.goofyBoastCd - dt);
      sim.goofyFriendlyFireCd = Math.max(0, sim.goofyFriendlyFireCd - dt);
      sim.goofyStateTimer = Math.max(0, sim.goofyStateTimer - dt);
      sim.goofyBoostTimer = Math.max(0, sim.goofyBoostTimer - dt);
      sim.goofyZoroRetreatTimer = Math.max(0, sim.goofyZoroRetreatTimer - dt);
      sim.shalbanTransferFlash = Math.max(0, sim.shalbanTransferFlash - dt * 1.45);

      // Helper to unleash Shalban's signature "الرشاش الأخرق" (Dual Heavy MGs for 59s, 4-min cooldown!)
      const activateShalbanDualMg = (isAuto: boolean) => {
        sim.goofyAbilityActiveTimer = SHALBAN_ABILITY_DURATION_SEC;
        sim.goofyAbilityCooldown = 0;
        sim.goofyAutoAbilityTimer = SHALBAN_ABILITY_COOLDOWN_SEC;
        sim.goofyFireCd = 0.08;
        sim.goofyWindupTimer = 0;
        sim.goofyTalkTimer = 0;
        sim.goofyStateTimer = 0;
        gAnim.dualMgActive = true;
        gameAudio.playShalbanDualMgStart();
        spawnParticleBurst(
          sim.goofyPos.x,
          sim.goofyPos.y + 1.25,
          sim.goofyPos.z,
          20,
          '#f59e0b',
          6.8,
          0.16,
        );
        spawnParticleBurst(
          sim.goofyPos.x,
          sim.goofyPos.y + 1.1,
          sim.goofyPos.z,
          12,
          '#fef08a',
          5.6,
          0.12,
        );
        sim.voiceLine = {
          characterId: GOOFY_COMPANION.id,
          speakerAr: GOOFY_COMPANION.nameAr,
          textAr: GOOFY_COMPANION.commandLines.use_ability,
          accentColor: '#f59e0b',
          expression: 'goofy',
        };
        sim.voiceLineTimer = 4.2;
        sim.voiceLineDuration = 4.2;
        sim.toastAr = isAuto
          ? `شلبان فعّل تلقائياً «${GOOFY_COMPANION.abilityNameAr}» (${SHALBAN_ABILITY_DURATION_SEC}ث)! • Auto Dual Heavy MGs!`
          : `شلبان فعّل «${GOOFY_COMPANION.abilityNameAr}» (${SHALBAN_ABILITY_DURATION_SEC}ث)! • Dual Heavy MGs Active!`;
        sim.toastTimer = 3.8;
      };

      // Handle Shalban Command Menu Actions!
      const pendingCmd = hudQ.shalbanCommand;
      if (pendingCmd) {
        hudQ.shalbanCommand = null;
        if (pendingCmd === 'stay_back') {
          sim.goofyStance = 'stay_back';
          sim.goofyTalkTimer = 0;
          sim.goofyStateTimer = 0;
          sim.voiceLine = {
            characterId: GOOFY_COMPANION.id,
            speakerAr: GOOFY_COMPANION.nameAr,
            textAr: GOOFY_COMPANION.commandLines.stay_back,
            accentColor: GOOFY_COMPANION.accentColor,
            expression: 'goofy',
          };
          sim.voiceLineTimer = 3.2;
          sim.voiceLineDuration = 3.2;
          sim.toastAr = 'أمر شلبان: ابقا بعيدا • Shalban: Stay Back';
          sim.toastTimer = 2.4;
          gameAudio.playGoofyChuckle();
        } else if (pendingCmd === 'cover_back') {
          sim.goofyStance = 'cover_back';
          sim.goofyTalkTimer = 0;
          sim.goofyStateTimer = 0;
          sim.voiceLine = {
            characterId: GOOFY_COMPANION.id,
            speakerAr: GOOFY_COMPANION.nameAr,
            textAr: GOOFY_COMPANION.commandLines.cover_back,
            accentColor: GOOFY_COMPANION.accentColor,
            expression: 'goofy',
          };
          sim.voiceLineTimer = 3.2;
          sim.voiceLineDuration = 3.2;
          sim.toastAr = 'أمر شلبان: غطي ضهري • Shalban: Cover My Back';
          sim.toastTimer = 2.4;
          gameAudio.playGoofyChuckle();
        } else if (pendingCmd === 'draw_points') {
          if (sim.points < SHALBAN_POINTS_PULL_COST) {
            gameAudio.playErrorBuzz();
            sim.toastAr = `تحتاج إلى ${SHALBAN_POINTS_PULL_COST} نقطة لسحبة شلبان! • Need ${SHALBAN_POINTS_PULL_COST} PTS`;
            sim.toastTimer = 2.4;
          } else {
            sim.points -= SHALBAN_POINTS_PULL_COST;
            sim.goofyBoostTimer = 45.0;
            sim.goofyAbilityCooldown = Math.max(0, sim.goofyAbilityCooldown - 60);
            sim.goofyAutoAbilityTimer = Math.max(1, sim.goofyAutoAbilityTimer - 60);
            sim.goofyBankedPoints += 150;
            sim.goofyProudTimer = 1.6;
            gameAudio.playWeaponPurchase();
            gameAudio.playGoofyChuckle();
            spawnParticleBurst(
              sim.goofyPos.x,
              sim.goofyPos.y + 1.2,
              sim.goofyPos.z,
              16,
              '#fde047',
              5.4,
              0.13,
            );
            sim.voiceLine = {
              characterId: GOOFY_COMPANION.id,
              speakerAr: GOOFY_COMPANION.nameAr,
              textAr: GOOFY_COMPANION.commandLines.draw_points,
              accentColor: GOOFY_COMPANION.accentColor,
              expression: 'goofy',
            };
            sim.voiceLineTimer = 3.8;
            sim.voiceLineDuration = 3.8;
            sim.toastAr = dSpec.disableShalbanAbility
              ? `شلبان سحب ${SHALBAN_POINTS_PULL_COST} نقطة! تعزيز نيران (45ث)`
              : `شلبان سحب ${SHALBAN_POINTS_PULL_COST} نقطة! تعزيز نيران (45ث) وتسريع الرشاش الأخرق -60ث`;
            sim.toastTimer = 3.4;
          }
        } else if (pendingCmd === 'use_ability') {
          if (dSpec.disableShalbanAbility) {
            gameAudio.playErrorBuzz();
            sim.toastAr = 'لا توجد قدرة لشلبان في وضع هارد كور! • Shalban ability disabled in Hardcore';
            sim.toastTimer = 2.4;
          } else if (sim.goofyAbilityActiveTimer > 0) {
            gameAudio.playCrispClick();
            sim.toastAr = `«${GOOFY_COMPANION.abilityNameAr}» شغال حالياً (${Math.ceil(sim.goofyAbilityActiveTimer)}ث متبقية)!`;
            sim.toastTimer = 2.0;
          } else if (sim.goofyAbilityCooldown > 0) {
            gameAudio.playErrorBuzz();
            const rem = Math.ceil(sim.goofyAbilityCooldown);
            const mins = Math.floor(rem / 60);
            const secs = String(rem % 60).padStart(2, '0');
            sim.toastAr = `«${GOOFY_COMPANION.abilityNameAr}» قيد الشحن (${mins}:${secs})!`;
            sim.toastTimer = 2.2;
          } else {
            activateShalbanDualMg(false);
          }
        }
      }

      // Tick "الرشاش الأخرق" 59s Active Duration & 4-Minute (240s) Automatic Cooldown Cycle (disabled in Hardcore!)
      if (dSpec.disableShalbanAbility) {
        sim.goofyAbilityActiveTimer = 0;
        gAnim.dualMgActive = false;
      } else if (sim.goofyAbilityActiveTimer > 0) {
        sim.goofyAbilityActiveTimer = Math.max(0, sim.goofyAbilityActiveTimer - dt);
        gAnim.dualMgActive = sim.goofyAbilityActiveTimer > 0;
        if (sim.goofyAbilityActiveTimer <= 0) {
          sim.goofyAbilityCooldown = SHALBAN_ABILITY_COOLDOWN_SEC;
          sim.goofyAutoAbilityTimer = SHALBAN_ABILITY_COOLDOWN_SEC;
          sim.toastAr = `انتهى «${GOOFY_COMPANION.abilityNameAr}» — الشحن القادم بعد 4 دقائق`;
          sim.toastTimer = 2.8;
        }
      } else {
        gAnim.dualMgActive = false;
        if (sim.goofyAbilityCooldown > 0) {
          sim.goofyAbilityCooldown = Math.max(0, sim.goofyAbilityCooldown - dt);
        }
        sim.goofyAutoAbilityTimer = Math.max(0, sim.goofyAutoAbilityTimer - dt);
        if (
          sim.goofyAutoAbilityTimer <= 0 &&
          sim.goofyAbilityCooldown <= 0 &&
          sim.goofyDeliveryPhase === 'idle' &&
          zombiesMapRef.current.size > 0
        ) {
          activateShalbanDualMg(true);
        }
      }

      const dualMgOn = sim.goofyAbilityActiveTimer > 0;

      // 3-Minute (180s) Point Delivery Countdown: Shalban approaches & extends hand with yellow aura!
      if (
        sim.goofyDeliveryPhase === 'idle' &&
        !shalbanAuraFlightRef.current.active
      ) {
        sim.goofyDeliveryTimer -= dt;
        if (sim.goofyDeliveryTimer <= 0) {
          sim.goofyDeliveryPhase = 'approach';
          sim.goofyDeliveryPhaseTimer = 6.5;
          sim.toastAr =
            'شلبان يقترب لتسليمك النقاط المتجمعة! • Shalban approaching to deliver points!';
          sim.toastTimer = 2.8;
        }
      }

      // Deliver immediate 2nd line of Shalban's friendly-fire immunity realization!
      if (sim.goofyFollowupTimer > 0) {
        sim.goofyFollowupTimer -= dt;
        if (sim.goofyFollowupTimer <= 0 && sim.goofyFollowupText) {
          const followText = sim.goofyFollowupText;
          sim.goofyFollowupText = null;
          sim.voiceLine = {
            characterId: GOOFY_COMPANION.id,
            speakerAr: GOOFY_COMPANION.nameAr,
            textAr: followText,
            accentColor: GOOFY_COMPANION.accentColor,
            expression: 'goofy',
          };
          sim.voiceLineTimer = 4.2;
          sim.voiceLineDuration = 4.2;
          sim.goofyProudTimer = 2.6;
          sim.goofyTalkTimer = 2.6;
          gAnim.mood = 'proud';
          gameAudio.playGoofyChuckle();
        }
      }

      // Handle explicit Talk trigger ([T] key or HUD `تحدّث • Talk` chip)
      const talkKey = Boolean(actions?.talk);
      const hudTalk = hudQ.talkCompanion > 0;
      if (hudTalk) hudQ.talkCompanion = 0;
      const wantsDirectTalk = (talkKey && !sim.lastTalkHeld) || hudTalk;
      sim.lastTalkHeld = talkKey;
      if (wantsDirectTalk) {
        triggerGoofyStory();
      }

      // 1. Startled & confused by nearby explosions / massive blasts!
      if (
        sim.lastNoise.radius >= 24 &&
        sim.lastNoise.time > sim.goofyLastNoiseTime &&
        sim.elapsedSec - sim.lastNoise.time < 0.65
      ) {
        sim.goofyLastNoiseTime = sim.lastNoise.time;
        const bdx = sim.goofyPos.x - sim.lastNoise.x;
        const bdz = sim.goofyPos.z - sim.lastNoise.z;
        const bd = Math.hypot(bdx, bdz) || 1;
        if (bd < 18) {
          gAnim.stumbleTimer = 1.2;
          gAnim.mood = 'confused';
          sim.goofyStateTimer = 1.45;
          sim.goofyVelX += (bdx / bd) * 3.8;
          sim.goofyVelZ += (bdz / bd) * 3.8;
        }
      }

      // 2. Stance-aware positioning ("ابقا بعيدا" / "غطي ضهري" / Zorro aura step-back / default flank)
      const gb = mapCfg.grenadeBounds;
      const zoroRetreating = sim.goofyZoroRetreatTimer > 0;
      let rawTargetX =
        sim.playerPos.x - Math.cos(sim.rotY) * 2.55 - Math.sin(sim.rotY) * 0.6;
      let rawTargetZ =
        sim.playerPos.z + Math.sin(sim.rotY) * 2.55 - Math.cos(sim.rotY) * 0.6;
      if (zoroRetreating) {
        const ax = sim.goofyPos.x - sim.playerPos.x;
        const az = sim.goofyPos.z - sim.playerPos.z;
        const al = Math.hypot(ax, az);
        const dirX = al > 0.15 ? ax / al : Math.sin(sim.rotY);
        const dirZ = al > 0.15 ? az / al : Math.cos(sim.rotY);
        rawTargetX = sim.playerPos.x + dirX * 5.8;
        rawTargetZ = sim.playerPos.z + dirZ * 5.8;
      } else if (sim.goofyStance === 'stay_back') {
        rawTargetX =
          sim.playerPos.x + Math.sin(sim.rotY) * 7.2 - Math.cos(sim.rotY) * 1.9;
        rawTargetZ =
          sim.playerPos.z + Math.cos(sim.rotY) * 7.2 + Math.sin(sim.rotY) * 1.9;
      } else if (sim.goofyStance === 'cover_back') {
        rawTargetX = sim.playerPos.x + Math.sin(sim.rotY) * 2.45;
        rawTargetZ = sim.playerPos.z + Math.cos(sim.rotY) * 2.45;
      }
      const flankX = THREE.MathUtils.clamp(rawTargetX, gb.minX + 0.8, gb.maxX - 0.8);
      const flankZ = THREE.MathUtils.clamp(rawTargetZ, gb.minZ + 0.8, gb.maxZ - 0.8);
      const dxToFlank = flankX - sim.goofyPos.x;
      const dzToFlank = flankZ - sim.goofyPos.z;
      const distToFlank = Math.hypot(dxToFlank, dzToFlank);
      const dxToPlayer = sim.playerPos.x - sim.goofyPos.x;
      const dzToPlayer = sim.playerPos.z - sim.goofyPos.z;
      const distToPlayer = Math.hypot(dxToPlayer, dzToPlayer);
      const floorGap = Math.abs(sim.playerPos.y - sim.goofyPos.y);

      const maxLeash = sim.goofyStance === 'stay_back' ? 21.5 : 17.5;
      if (distToPlayer > maxLeash || floorGap > 3.1) {
        const safeX = THREE.MathUtils.clamp(
          sim.playerPos.x - Math.cos(sim.rotY) * 2.4,
          gb.minX + 0.7,
          gb.maxX - 0.7,
        );
        const safeZ = THREE.MathUtils.clamp(
          sim.playerPos.z + Math.sin(sim.rotY) * 2.4,
          gb.minZ + 0.7,
          gb.maxZ - 0.7,
        );
        sim.goofyPos.set(safeX, sim.playerPos.y, safeZ);
        sim.goofyVelX = 0;
        sim.goofyVelZ = 0;
      } else {
        // Smooth grounded floor elevation tracking (snaps cleanly to Floor 1/2/3 or stairs)
        sim.goofyPos.y = approach(sim.goofyPos.y, sim.playerPos.y, 7.5, dt);
      }

      // 3. React to doorways / low openings & nearby breached windows!
      const goofyUnderLow = isUnderLowObstacle(
        sim.goofyPos.x,
        sim.goofyPos.y,
        sim.goofyPos.z,
        mapId,
      );
      let nearActiveWindow = false;
      for (let wIdx = 0; wIdx < mapCfg.windows.length; wIdx++) {
        const w = mapCfg.windows[wIdx];
        if (Math.abs(w.wallPos[1] - sim.goofyPos.y) > 1.8) continue;
        const wd = Math.hypot(
          sim.goofyPos.x - w.wallPos[0],
          sim.goofyPos.z - w.wallPos[2],
        );
        if (wd < 3.1 && (windowBoardsRef.current[w.id] ?? 0) < 3) {
          nearActiveWindow = true;
          break;
        }
      }
      gAnim.duckAlpha = approach(
        gAnim.duckAlpha,
        goofyUnderLow || (nearActiveWindow && gAnim.mood === 'window_peek') ? 1 : 0,
        7.5,
        dt,
      );

      // 4. Acquire nearest visible enemy on same floor (prioritizes rear threats when "غطي ضهري" is active!)
      let bestZId: number | null = null;
      let bestScore = dualMgOn ? 23.0 : 16.5;
      let bestZx = 0;
      let bestZy = 0;
      let bestZz = 0;
      const pFwdX = -Math.sin(sim.rotY);
      const pFwdZ = -Math.cos(sim.rotY);
      const maxRange = dualMgOn ? 23.0 : 16.5;
      zombiesMapRef.current.forEach((zt, zid) => {
        if (!zt.body || !isBodyAlive(zt.body)) return;
        const zp = zt.body.translation();
        const isSp = zt.spec.archetype === 'spider';
        // Allow Shalban to target spiders crawling up walls & ceilings overhead!
        const maxVertDelta = isSp ? 11.8 : 2.4;
        if (Math.abs(zp.y - sim.goofyPos.y) > maxVertDelta) return;
        const tx = isSp ? zp.x + zt.spiderCurNormal.x * 0.38 * zt.spec.scale : zp.x;
        const ty = isSp
          ? zp.y + zt.spiderCurNormal.y * 0.38 * zt.spec.scale
          : zp.y + (zt.spec.archetype === 'dragon' ? 1.4 : 1.12);
        const tz = isSp ? zp.z + zt.spiderCurNormal.z * 0.38 * zt.spec.scale : zp.z;
        const d3 = Math.hypot(
          tx - sim.goofyPos.x,
          ty - (sim.goofyPos.y + 1.2),
          tz - sim.goofyPos.z,
        );
        if (d3 < maxRange && d3 > 0.2) {
          let score = d3;
          if (sim.goofyStance === 'cover_back') {
            const relPx = tx - sim.playerPos.x;
            const relPz = tz - sim.playerPos.z;
            const relPd = Math.hypot(relPx, relPz) || 1;
            const dotFwd = (relPx * pFwdX + relPz * pFwdZ) / relPd;
            // Strongly prefer zombies sneaking behind the player's back!
            if (dotFwd < 0.15) score *= 0.55;
          }
          if (score < bestScore) {
            const wallCheck = raycastFacility3D(
              sim.goofyPos.x,
              sim.goofyPos.y + 1.2,
              sim.goofyPos.z,
              (tx - sim.goofyPos.x) / d3,
              (ty - (sim.goofyPos.y + 1.2)) / d3,
              (tz - sim.goofyPos.z) / d3,
              d3,
              sim.doorsOpen,
              mapId,
              gameMode === 'campaign' && sim.hasDescendedFromUpperFloor,
            );
            if (wallCheck >= d3 - 0.85) {
              bestScore = score;
              bestZId = zid;
              bestZx = tx;
              bestZy = ty;
              bestZz = tz;
            }
          }
        }
      });

      // 5. Decide Goofy State Machine (3-Min Delivery -> Talking -> Stumbled -> Wrong Way -> Confused -> Proud -> Follow/Peek)
      let desiredVx = 0;
      let desiredVz = 0;
      const isDeliveringPoints = sim.goofyDeliveryPhase !== 'idle';

      if (sim.goofyDeliveryPhase === 'approach') {
        sim.goofyDeliveryPhaseTimer -= dt;
        gAnim.mood = 'deliver_approach';
        gAnim.handAuraAlpha = approach(gAnim.handAuraAlpha, 0.35, 3.0, dt);

        // Move straight toward a clear spot ~2.1m in front/side of the player
        const meetX = THREE.MathUtils.clamp(
          sim.playerPos.x - Math.sin(sim.rotY) * 2.15,
          gb.minX + 0.7,
          gb.maxX - 0.7,
        );
        const meetZ = THREE.MathUtils.clamp(
          sim.playerPos.z - Math.cos(sim.rotY) * 2.15,
          gb.minZ + 0.7,
          gb.maxZ - 0.7,
        );
        const mdx = meetX - sim.goofyPos.x;
        const mdz = meetZ - sim.goofyPos.z;
        const mDist = Math.hypot(mdx, mdz);
        if (mDist > 0.45) {
          desiredVx = (mdx / mDist) * 4.9;
          desiredVz = (mdz / mDist) * 4.9;
        }
        const toPYaw = Math.atan2(-dxToPlayer, -dzToPlayer);
        const turnP =
          THREE.MathUtils.euclideanModulo(
            toPYaw - sim.goofyRotY + Math.PI,
            Math.PI * 2,
          ) - Math.PI;
        sim.goofyRotY += THREE.MathUtils.clamp(turnP, -8.5 * dt, 8.5 * dt);

        if (
          (distToPlayer <= 3.15 && floorGap < 1.5) ||
          sim.goofyDeliveryPhaseTimer <= 0
        ) {
          // If blocked by geometry when timer hits 0, step smoothly into view near player
          if (distToPlayer > 5.0 || floorGap >= 1.5) {
            sim.goofyPos.set(meetX, sim.playerPos.y, meetZ);
            sim.goofyVelX = 0;
            sim.goofyVelZ = 0;
          }
          sim.goofyDeliveryPhase = 'extend';
          sim.goofyDeliveryPhaseTimer = 0.85;
          sim.goofyAuraTrailEmitCd = 0;
          gAnim.mood = 'deliver_hand';
          gameAudio.playShalbanAuraLaunch();
          if (sim.voiceLineTimer <= 0) {
            sim.voiceLine = {
              characterId: GOOFY_COMPANION.id,
              speakerAr: GOOFY_COMPANION.nameAr,
              textAr: GOOFY_COMPANION.deliveryExtendLine,
              accentColor: GOOFY_COMPANION.accentColor,
              expression: 'goofy',
            };
            sim.voiceLineTimer = 3.2;
            sim.voiceLineDuration = 3.2;
          }
        }
      } else if (sim.goofyDeliveryPhase === 'extend') {
        sim.goofyDeliveryPhaseTimer -= dt;
        gAnim.mood = 'deliver_hand';
        gAnim.handAuraAlpha = approach(gAnim.handAuraAlpha, 1.0, 7.5, dt);
        desiredVx = 0;
        desiredVz = 0;

        // Face player directly while extending his hand!
        const toPYaw = Math.atan2(-dxToPlayer, -dzToPlayer);
        const turnP =
          THREE.MathUtils.euclideanModulo(
            toPYaw - sim.goofyRotY + Math.PI,
            Math.PI * 2,
          ) - Math.PI;
        sim.goofyRotY += THREE.MathUtils.clamp(turnP, -10.0 * dt, 10.0 * dt);

        // Compute world position of Shalban's extended left hand (-0.31 local X, -0.56 local Z)
        const cosG = Math.cos(sim.goofyRotY);
        const sinG = Math.sin(sim.goofyRotY);
        const handX = sim.goofyPos.x - 0.31 * cosG - 0.56 * sinG;
        const handY = sim.goofyPos.y + 1.32;
        const handZ = sim.goofyPos.z + 0.31 * sinG - 0.56 * cosG;

        sim.goofyAuraTrailEmitCd -= dt;
        if (sim.goofyAuraTrailEmitCd <= 0) {
          sim.goofyAuraTrailEmitCd = 0.1;
          spawnParticleBurst(handX, handY, handZ, 3, '#fde047', 2.4, 0.085);
        }

        if (sim.goofyDeliveryPhaseTimer <= 0) {
          // Launch the glowing yellow aura orb through the air toward the player!
          const minScavenged = 250 + sim.wave * 50;
          const transferPts = Math.max(minScavenged, sim.goofyBankedPoints);
          sim.goofyBankedPoints = 0;

          shalbanAuraFlightRef.current = {
            active: true,
            startX: handX,
            startY: handY,
            startZ: handZ,
            endX: sim.playerPos.x,
            endY: sim.playerPos.y + 1.15,
            endZ: sim.playerPos.z,
            progress: 0,
            amount: transferPts,
          };
          spawnParticleBurst(handX, handY, handZ, 16, '#facc15', 5.2, 0.13);
          sim.goofyDeliveryPhase = 'hold';
          sim.goofyDeliveryPhaseTimer = 0.65;
        }
      } else if (sim.goofyDeliveryPhase === 'hold') {
        sim.goofyDeliveryPhaseTimer -= dt;
        gAnim.mood = 'deliver_hand';
        gAnim.handAuraAlpha = approach(gAnim.handAuraAlpha, 0, 3.6, dt);
        desiredVx = 0;
        desiredVz = 0;
        const toPYaw = Math.atan2(-dxToPlayer, -dzToPlayer);
        const turnP =
          THREE.MathUtils.euclideanModulo(
            toPYaw - sim.goofyRotY + Math.PI,
            Math.PI * 2,
          ) - Math.PI;
        sim.goofyRotY += THREE.MathUtils.clamp(turnP, -8.0 * dt, 8.0 * dt);

        if (sim.goofyDeliveryPhaseTimer <= 0) {
          sim.goofyDeliveryPhase = 'idle';
          sim.goofyDeliveryTimer = SHALBAN_DELIVERY_INTERVAL_SEC;
          sim.goofyProudTimer = 1.4;
          gAnim.handAuraAlpha = 0;
        }
      } else if (sim.goofyTalkTimer > 0) {
        gAnim.handAuraAlpha = approach(gAnim.handAuraAlpha, 0, 5.0, dt);
        gAnim.mood = 'talking';
        // Face player enthusiastically while telling his short random story!
        const toPYaw = Math.atan2(-dxToPlayer, -dzToPlayer);
        const turnP =
          THREE.MathUtils.euclideanModulo(
            toPYaw - sim.goofyRotY + Math.PI,
            Math.PI * 2,
          ) - Math.PI;
        sim.goofyRotY += THREE.MathUtils.clamp(turnP, -7.0 * dt, 7.0 * dt);
      } else if (gAnim.stumbleTimer > 0) {
        gAnim.mood = 'confused';
      } else if (sim.goofyStateTimer > 0 && gAnim.mood === 'wrong_way') {
        // Enthusiastically running the wrong way for ~1.3s before realizing!
        desiredVx = sim.goofyWrongDirX * 3.85;
        desiredVz = sim.goofyWrongDirZ * 3.85;
        const wrongYaw = Math.atan2(-sim.goofyWrongDirX, -sim.goofyWrongDirZ);
        const turnW =
          THREE.MathUtils.euclideanModulo(
            wrongYaw - sim.goofyRotY + Math.PI,
            Math.PI * 2,
          ) - Math.PI;
        sim.goofyRotY += THREE.MathUtils.clamp(turnW, -7.5 * dt, 7.5 * dt);
        if (sim.goofyStateTimer <= 0.06) {
          gAnim.mood = 'confused';
          sim.goofyStateTimer = 0.75;
        }
      } else if (sim.goofyStateTimer > 0 && gAnim.mood === 'confused') {
        // Paused scratching his crooked helmet in confusion!
        desiredVx = 0;
        desiredVz = 0;
      } else if (sim.goofyProudTimer > 0) {
        gAnim.mood = 'proud';
        if (distToFlank > 2.2) {
          desiredVx = (dxToFlank / distToFlank) * 2.4;
          desiredVz = (dzToFlank / distToFlank) * 2.4;
        }
      } else {
        // Trigger occasional comical wrong-way sprint (~every 18-26s, paused while "الرشاش الأخرق" is shredding!)
        if (
          !dualMgOn &&
          sim.goofyWrongWayCd <= 0 &&
          distToPlayer < 9.0 &&
          (distToFlank > 2.0 || bestZId !== null)
        ) {
          sim.goofyWrongWayCd = 18.0 + Math.random() * 10.0;
          if (Math.random() < 0.42) {
            const awayAng =
              Math.atan2(dzToFlank, dxToFlank) +
              Math.PI +
              (Math.random() - 0.5) * 0.9;
            sim.goofyWrongDirX = Math.cos(awayAng);
            sim.goofyWrongDirZ = Math.sin(awayAng);
            gAnim.mood = 'wrong_way';
            sim.goofyStateTimer = 1.15 + Math.random() * 0.45;
          }
        }

        if (gAnim.mood !== 'wrong_way') {
          if (nearActiveWindow && bestZId === null && distToFlank < 3.4) {
            gAnim.mood = 'window_peek';
          } else {
            gAnim.mood = 'follow';
          }
          if (distToFlank > 1.35) {
            const catchSpeed = distToFlank > 6.5 ? 4.4 : 3.35;
            desiredVx = (dxToFlank / distToFlank) * catchSpeed;
            desiredVz = (dzToFlank / distToFlank) * catchSpeed;
          }
        }
      }

      // 6. Non-Blocking Player Yield: ALWAYS sidestep smoothly if player walks near Shalban (extra buffer when spooked by Zorro's aura!)
      const minComfortDist = zoroRetreating
        ? 5.2
        : sim.goofyStance === 'stay_back'
          ? 4.4
          : 1.65;
      if (
        !isDeliveringPoints &&
        distToPlayer < minComfortDist &&
        distToPlayer > 0.04
      ) {
        const pushOut = ((minComfortDist - distToPlayer) / minComfortDist) * 4.4;
        desiredVx -= (dxToPlayer / distToPlayer) * pushOut;
        desiredVz -= (dzToPlayer / distToPlayer) * pushOut;
      }

      // 7. Heavy Grounded Momentum & Wall/Corner Collision Avoidance (confuses him briefly on corners!)
      sim.goofyVelX = approach(sim.goofyVelX, desiredVx, 5.8, dt);
      sim.goofyVelZ = approach(sim.goofyVelZ, desiredVz, 5.8, dt);
      const stepVx = sim.goofyVelX * dt;
      const stepVz = sim.goofyVelZ * dt;
      const stepMag = Math.hypot(stepVx, stepVz);

      if (stepMag > 0.002) {
        const dirMoveX = stepVx / stepMag;
        const dirMoveZ = stepVz / stepMag;
        const wallDist = raycastFacility3D(
          sim.goofyPos.x,
          sim.goofyPos.y + 0.9,
          sim.goofyPos.z,
          dirMoveX,
          0,
          dirMoveZ,
          stepMag + 0.72,
          sim.doorsOpen,
          mapId,
        );
        if (wallDist > stepMag + 0.56) {
          sim.goofyPos.x = THREE.MathUtils.clamp(
            sim.goofyPos.x + stepVx,
            gb.minX + 0.6,
            gb.maxX - 0.6,
          );
          sim.goofyPos.z = THREE.MathUtils.clamp(
            sim.goofyPos.z + stepVz,
            gb.minZ + 0.6,
            gb.maxZ - 0.6,
          );
        } else {
          // Bumped into a corner/wall -> cancel velocity & briefly look confused!
          sim.goofyVelX *= -0.25;
          sim.goofyVelZ *= -0.25;
          if (sim.goofyConfusedCd <= 0 && sim.goofyTalkTimer <= 0) {
            sim.goofyConfusedCd = 11.0 + Math.random() * 6.0;
            gAnim.mood = 'confused';
            sim.goofyStateTimer = 1.15;
          }
        }
      }

      const goofyActualSpeed = Math.hypot(sim.goofyVelX, sim.goofyVelZ);
      gAnim.speedRatio = Math.min(1.3, goofyActualSpeed / 3.0);

      if (!isDeliveringPoints) {
        gAnim.handAuraAlpha = approach(gAnim.handAuraAlpha, 0, 5.0, dt);
      }

      // Step flying yellow point-transfer aura traveling from Shalban's extended hand to the player!
      if (shalbanAuraFlightRef.current.active) {
        const fl = shalbanAuraFlightRef.current;
        fl.endX = sim.playerPos.x;
        fl.endY = sim.playerPos.y + 1.15;
        fl.endZ = sim.playerPos.z;
        fl.progress = Math.min(1, fl.progress + dt * 1.12);

        sim.goofyAuraTrailEmitCd -= dt;
        if (sim.goofyAuraTrailEmitCd <= 0) {
          sim.goofyAuraTrailEmitCd = 0.065;
          const ease = fl.progress * fl.progress * (3 - 2 * fl.progress);
          const ox = THREE.MathUtils.lerp(fl.startX, fl.endX, ease);
          const oy =
            THREE.MathUtils.lerp(fl.startY, fl.endY, ease) +
            Math.sin(fl.progress * Math.PI) * 0.72;
          const oz = THREE.MathUtils.lerp(fl.startZ, fl.endZ, ease);
          spawnParticleBurst(ox, oy, oz, 2, '#fef08a', 1.8, 0.08);
        }

        if (fl.progress >= 1) {
          fl.active = false;
          const delivered = fl.amount;
          sim.points += delivered;
          sim.shalbanTransferFlash = 1.0;
          setGameState((prev) => ({...prev, score: prev.score + delivered}));
          gameAudio.playShalbanPointsReceived();
          spawnParticleBurst(
            sim.playerPos.x,
            sim.playerPos.y + 1.15,
            sim.playerPos.z,
            22,
            '#fde047',
            6.5,
            0.15,
          );
          sim.toastAr = `شلبان نقل لك +${delivered} نقطة عبر الهالة الصفراء! • Shalban delivered +${delivered} PTS!`;
          sim.toastTimer = 3.8;
        }
      }

      // 8. Combat Loop: "الرشاش الأخرق" (59s Dual Heavy MGs high-accuracy shred) OR Normal Goofy Combat!
      if (
        !isDeliveringPoints &&
        bestZId !== null &&
        (dualMgOn ||
          (sim.goofyTalkTimer <= 0 &&
            gAnim.mood !== 'wrong_way' &&
            gAnim.mood !== 'confused' &&
            gAnim.stumbleTimer <= 0))
      ) {
        const aimDx = bestZx - sim.goofyPos.x;
        const aimDz = bestZz - sim.goofyPos.z;
        const aimYaw = Math.atan2(-aimDx, -aimDz);
        const turnA =
          THREE.MathUtils.euclideanModulo(
            aimYaw - sim.goofyRotY + Math.PI,
            Math.PI * 2,
          ) - Math.PI;
        const aimTurnRate = dualMgOn ? 12.5 : 6.5;
        sim.goofyRotY += THREE.MathUtils.clamp(
          turnA,
          -aimTurnRate * dt,
          aimTurnRate * dt,
        );

        if (dualMgOn) {
          // "الرشاش الأخرق": Rapid alternating dual heavy machine guns shredding zombies with high accuracy!
          if (sim.goofyFireCd <= 0) {
            sim.goofyFireCd = 0.105; // ~9.5 high-impact rounds/sec alternating left & right heavy MGs!
            const zt = zombiesMapRef.current.get(bestZId);
            if (zt && zt.body && isBodyAlive(zt.body)) {
              const zp = zt.body.translation();
              const isHeadCrit = Math.random() < 0.28;
              const hitX = zp.x;
              const hitY =
                zp.y +
                (zt.spec.archetype === 'spider'
                  ? 0.42
                  : zt.spec.archetype === 'dragon'
                    ? 1.45
                    : isHeadCrit
                      ? 1.56
                      : 1.12);
              const hitZ = zp.z;
              const fdx = hitX - sim.goofyPos.x;
              const fdz = hitZ - sim.goofyPos.z;
              const fd = Math.hypot(fdx, fdz) || 1;

              const isLeftBarrel = sim.goofyDualMgSide === 0;
              sim.goofyDualMgSide = isLeftBarrel ? 1 : 0;
              const sideSign = isLeftBarrel ? -1 : 1;
              const cosG = Math.cos(sim.goofyRotY);
              const sinG = Math.sin(sim.goofyRotY);
              const muzX = sim.goofyPos.x + sideSign * 0.37 * cosG - 1.25 * sinG;
              const muzY = sim.goofyPos.y + 1.26;
              const muzZ = sim.goofyPos.z - sideSign * 0.37 * sinG - 1.25 * cosG;

              if (isLeftBarrel) gAnim.leftMuzzleFlash = 1.0;
              else gAnim.rightMuzzleFlash = 1.0;

              gameAudio.playRealisticGunshot('minigun');
              spawnTracer(
                muzX,
                muzY,
                muzZ,
                hitX,
                hitY,
                hitZ,
                isLeftBarrel ? '#fde047' : '#f59e0b',
              );

              const baseDualDmg = sim.goofyBoostTimer > 0 ? 58 : 46;
              const gDmg =
                sim.instaKillTimer > 0
                  ? Math.max(9999, zt.hp + 10)
                  : isHeadCrit
                    ? Math.round(baseDualDmg * 1.45)
                    : baseDualDmg;
              zt.hp -= gDmg;
              zt.anim.hitFlash = 1.0;
              zt.anim.stagger = Math.min(1.2, zt.anim.stagger + 0.6);
              zt.knockVx = THREE.MathUtils.clamp(
                zt.knockVx + (fdx / fd) * 2.2,
                -4.2,
                4.2,
              );
              zt.knockVz = THREE.MathUtils.clamp(
                zt.knockVz + (fdz / fd) * 2.2,
                -4.2,
                4.2,
              );
              applyLocalizedZombieHitVisuals(
                zt,
                hitX,
                hitY,
                hitZ,
                fdx / fd,
                0.05,
                fdz / fd,
                isHeadCrit ? 'head' : 'torso',
                fd,
              );

              if (zt.hp <= 0) {
                eliminateZombie(
                  bestZId,
                  (fdx / fd) * 12.5,
                  0.6,
                  (fdz / fd) * 12.5,
                  isHeadCrit ? 'head' : 'torso',
                  false,
                  false,
                  true,
                );
              } else {
                gameAudio.playZombieHit(isHeadCrit);
              }
            }
          }
        } else if (sim.goofyFireCd <= 0) {
          if (sim.goofyWindupTimer <= 0) {
            // Comical beat-late hesitation before pulling the trigger / swinging!
            sim.goofyWindupTimer =
              sim.goofyBoostTimer > 0
                ? 0.22
                : 0.36 + Math.random() * 0.24;
            sim.goofyTargetZId = bestZId;
            gAnim.mood = 'attack_windup';
          } else {
            sim.goofyWindupTimer -= dt;
            if (sim.goofyWindupTimer <= 0) {
              sim.goofyFireCd =
                sim.goofyBoostTimer > 0
                  ? 0.38 + Math.random() * 0.16
                  : 0.58 + Math.random() * 0.32;
              const targetId = sim.goofyTargetZId ?? bestZId;
              const zt = zombiesMapRef.current.get(targetId);
              if (zt && zt.body && isBodyAlive(zt.body)) {
                const zp = zt.body.translation();
                const hitX = zp.x;
                const hitY =
                  zp.y +
                  (zt.spec.archetype === 'spider'
                    ? 0.42
                    : zt.spec.archetype === 'dragon'
                      ? 1.4
                      : 1.1);
                const hitZ = zp.z;
                const fdx = hitX - sim.goofyPos.x;
                const fdz = hitZ - sim.goofyPos.z;
                const fd = Math.hypot(fdx, fdz) || 1;

                // 18% clumsy comical whiff (reduced when boosted by points pull) — still proud!
                const clumsyMiss =
                  Math.random() < (sim.goofyBoostTimer > 0 ? 0.06 : 0.18);
                const muzX = sim.goofyPos.x - Math.sin(sim.goofyRotY) * 0.82;
                const muzY = sim.goofyPos.y + 1.12;
                const muzZ = sim.goofyPos.z - Math.cos(sim.goofyRotY) * 0.82;

                if (fd < 2.2) {
                  gAnim.swingPhase = 1.0;
                  gameAudio.playMeleeSwing(false);
                } else {
                  gAnim.muzzleFlash = 1.0;
                  gameAudio.playRealisticGunshot('smg');
                  spawnTracer(
                    muzX,
                    muzY,
                    muzZ,
                    clumsyMiss ? hitX + (Math.random() - 0.5) * 1.4 : hitX,
                    clumsyMiss ? hitY + 0.5 : hitY,
                    clumsyMiss ? hitZ + (Math.random() - 0.5) * 1.4 : hitZ,
                    '#facc15',
                  );
                }

                if (!clumsyMiss) {
                  const baseNormDmg = sim.goofyBoostTimer > 0 ? 50 : 34;
                  const gDmg =
                    sim.instaKillTimer > 0
                      ? Math.max(9999, zt.hp + 10)
                      : baseNormDmg;
                  zt.hp -= gDmg;
                  zt.anim.hitFlash = 1.0;
                  zt.anim.stagger = Math.min(1.1, zt.anim.stagger + 0.52);
                  applyLocalizedZombieHitVisuals(
                    zt,
                    hitX,
                    hitY,
                    hitZ,
                    fdx / fd,
                    0.05,
                    fdz / fd,
                    'torso',
                    fd,
                  );
                  if (zt.hp <= 0) {
                    eliminateZombie(
                      targetId,
                      (fdx / fd) * 9.0,
                      0.4,
                      (fdz / fd) * 9.0,
                      'torso',
                      false,
                      false,
                      true,
                    );
                    // Proud chest-puff after scoring a kill!
                    sim.goofyProudTimer = 1.15;
                    if (
                      sim.goofyBoastCd <= 0 &&
                      sim.voiceLineTimer <= 0 &&
                      Math.random() < 0.25
                    ) {
                      sim.goofyBoastCd = 34.0;
                      const boasts = GOOFY_COMPANION.clumsyBoasts;
                      sim.voiceLine = {
                        characterId: GOOFY_COMPANION.id,
                        speakerAr: GOOFY_COMPANION.nameAr,
                        textAr: boasts[Math.floor(Math.random() * boasts.length)],
                        accentColor: GOOFY_COMPANION.accentColor,
                        expression: 'goofy',
                      };
                      sim.voiceLineTimer = 3.6;
                      sim.voiceLineDuration = 3.6;
                      gameAudio.playGoofyChuckle();
                    }
                  } else {
                    gameAudio.playZombieHit(false);
                  }
                } else {
                  // Even when he misses clumsily, he acts proud!
                  sim.goofyProudTimer = 0.85;
                }
              }
            }
          }
        }
      } else if (
        goofyActualSpeed > 0.25 &&
        sim.goofyTalkTimer <= 0 &&
        gAnim.mood !== 'wrong_way'
      ) {
        const moveYaw = Math.atan2(-sim.goofyVelX, -sim.goofyVelZ);
        const turnM =
          THREE.MathUtils.euclideanModulo(
            moveYaw - sim.goofyRotY + Math.PI,
            Math.PI * 2,
          ) - Math.PI;
        sim.goofyRotY += THREE.MathUtils.clamp(turnM, -6.0 * dt, 6.0 * dt);
      }

      if (goofyGroupRef.current) {
        goofyGroupRef.current.position.copy(sim.goofyPos);
        goofyGroupRef.current.rotation.y = sim.goofyRotY;
      }
    }

    const kickPressed = Boolean(actions?.kick);
    const touchKick = (touch.taps.kick ?? 0) > 0;
    if (touchKick) touch.taps.kick = 0;
    const hudKick = hudQ.kick > 0;
    if (hudKick) hudQ.kick = 0;
    const wantsKick =
      (kickPressed && !sim.lastKickHeld) || touchKick || hudKick;
    sim.lastKickHeld = kickPressed;

    if (wantsKick && sim.kickCooldown <= 0) {
      sim.kickCooldown = 1.15;
      playerAnimRef.current.kickAnim = 1.0;
      sim.camShake = Math.min(1.0, sim.camShake + 0.3);
      gameAudio.playMeleePunch();
      gameAudio.playJumpLandingThud();

      const fwdX = -Math.sin(sim.rotY);
      const fwdZ = -Math.cos(sim.rotY);
      spawnParticleBurst(
        sim.playerPos.x + fwdX * 1.15,
        sim.playerPos.y + 0.85,
        sim.playerPos.z + fwdZ * 1.15,
        10,
        '#f59e0b',
        5.0,
        0.13,
      );

      const kickKillList: Array<{
        id: number;
        ix: number;
        iy: number;
        iz: number;
      }> = [];
      zombiesMapRef.current.forEach((zt, zid) => {
        if (!zt.body || !isBodyAlive(zt.body)) return;
        const zp = zt.body.translation();
        const dy = Math.abs(zp.y - sim.playerPos.y);
        const dx = zp.x - sim.playerPos.x;
        const dz = zp.z - sim.playerPos.z;
        const d = Math.hypot(dx, dz);
        if (d < 3.6 && dy < 1.8 && d > 0.05) {
          const nx = dx / d;
          const nz = dz / d;
          const dot = nx * fwdX + nz * fwdZ;
          if (dot > 0.25 || d < 1.6) {
            zt.hp -= sim.instaKillTimer > 0 ? Math.max(9999, zt.hp + 10) : 38;
            zt.anim.knockdown = 1.45;
            zt.anim.getUpProgress = 0;
            zt.anim.stagger = 1.25;
            zt.anim.staggerBack = 1.1;
            zt.anim.torsoKick = 1.4;
            zt.anim.upperHitReact = 1.0;
            zt.anim.hitFlash = 1.0;
            zt.anim.attackPhase = 0;
            zt.knockVx += nx * 7.8;
            zt.knockVz += nz * 7.8;
            gameAudio.playZombieFallThud();
            if (zt.hp <= 0) {
              kickKillList.push({id: zid, ix: nx * 13, iy: 0.6, iz: nz * 13});
            }
          }
        }
      });
      kickKillList.forEach((k) =>
        eliminateZombie(k.id, k.ix, k.iy, k.iz, 'torso'),
      );

      // Check if player accidentally kicked Shalban (immune to damage -> comical reaction!)
      {
        const gdx = sim.goofyPos.x - sim.playerPos.x;
        const gdy = Math.abs(sim.goofyPos.y - sim.playerPos.y);
        const gdz = sim.goofyPos.z - sim.playerPos.z;
        const gd = Math.hypot(gdx, gdz);
        if (gd < 3.4 && gdy < 1.8 && gd > 0.05) {
          if ((gdx * fwdX + gdz * fwdZ) / gd > 0.25 || gd < 1.55) {
            triggerGoofyFriendlyFireReaction();
          }
        }
      }

      propsMapRef.current.forEach((pr) => {
        if (!pr.body || !isBodyAlive(pr.body)) return;
        const pp = pr.body.translation();
        const d = Math.hypot(
          pp.x - sim.playerPos.x,
          pp.y - sim.playerPos.y,
          pp.z - sim.playerPos.z,
        );
        if (d < 3.6 && d > 0.05) {
          pr.body.applyImpulse(
            toVec3({
              x: ((pp.x - sim.playerPos.x) / d) * 20,
              y: 2.2,
              z: ((pp.z - sim.playerPos.z) / d) * 20,
            }),
            true,
          );
        }
      });
    }

    sim.camShake = Math.max(0, sim.camShake - dt * 4.5);
    sim.recoilPitch = approach(sim.recoilPitch, 0, 8.8, dt);
    sim.recoilYaw = approach(sim.recoilYaw, 0, 10.2, dt);

    const adsBobMult = 1 - sim.adsAlpha * 0.65;
    const breathePitch = Math.sin(tClock * 1.45) * 0.0055 * adsBobMult;
    const breatheRoll = Math.cos(tClock * 1.1) * 0.0045 * adsBobMult;
    const stompBobY =
      sim.slideTimer > 0
        ? 0
        : (Math.sin(sim.headBobPhase * 2) * (sim.isSprinting ? 0.072 : 0.05) +
            Math.sin(sim.headBobPhase * 4) * 0.012) *
          Math.min(1.2, speedNorm) *
          adsBobMult;
    const stompRoll =
      sim.slideTimer > 0
        ? 0
        : Math.sin(sim.headBobPhase) *
          (sim.isSprinting ? 0.026 : 0.018) *
          Math.min(1.2, speedNorm) *
          adsBobMult;
    const shakeAmp = sim.camShake > 1.0 ? 0.09 : 0.05;
    const shakeX = (Math.random() - 0.5) * sim.camShake * shakeAmp;
    const shakeY = (Math.random() - 0.5) * sim.camShake * shakeAmp;
    const shakeRoll =
      sim.camShake > 0.65 ? (Math.random() - 0.5) * sim.camShake * 0.045 : 0;

    const finalEyeX = sim.playerPos.x + shakeX;
    const finalEyeY = sim.playerPos.y + sim.currentEyeHeight + stompBobY + shakeY;
    const finalEyeZ = sim.playerPos.z;
    const finalYaw = sim.rotY + sim.recoilYaw;
    const zoroFloatPitch =
      sim.zoroCineLiftTimer > 0
        ? Math.sin((sim.zoroCineLiftTimer / 1.25) * Math.PI) * 0.045
        : 0;
    const zoroFloatRoll =
      sim.zoroHoverAlpha > 0.02
        ? Math.sin(tClock * 1.65) * 0.024 * sim.zoroHoverAlpha
        : 0;
    const finalPitch = THREE.MathUtils.clamp(
      sim.pitch + sim.recoilPitch + breathePitch + zoroFloatPitch,
      -Math.PI * 0.44,
      Math.PI * 0.44,
    );
    const finalRoll =
      sim.strafeRoll +
      sim.turnRoll +
      sim.hitRoll +
      sim.peekRoll +
      stompRoll +
      breatheRoll +
      shakeRoll +
      zoroFloatRoll;

    if (sim.ahmedSpinCamAlpha > 0.02) {
      // Smooth Cinematic 3rd-Person Pull-Back during Ahmed Youssef's 3× 360° Oversized Red Umbrella Spin!
      // Clamped cleanly against walls & ceilings so the camera never clips outside rooms!
      const backDirX = Math.sin(finalYaw);
      const backDirZ = Math.cos(finalYaw);
      const wallClear = raycastFacility3D(
        sim.playerPos.x,
        sim.playerPos.y + 1.55,
        sim.playerPos.z,
        backDirX,
        0.18,
        backDirZ,
        4.7,
        sim.doorsOpen,
        mapId,
      );
      const pullDist =
        Math.max(1.85, Math.min(4.35, wallClear - 0.45)) * sim.ahmedSpinCamAlpha;
      const encSpin = getSpiderEnclosure(
        sim.playerPos.x,
        sim.playerPos.y,
        sim.playerPos.z,
        mapId,
      );
      const maxCamY = (encSpin.ceilY ?? mapCfg.ceilingY) - 0.45;
      const spinCamX = finalEyeX + backDirX * pullDist;
      const spinCamY = Math.min(maxCamY, finalEyeY + 1.05 * sim.ahmedSpinCamAlpha);
      const spinCamZ = finalEyeZ + backDirZ * pullDist;
      camera.position.set(spinCamX, spinCamY, spinCamZ);
      _deathLookAt.set(
        sim.playerPos.x,
        sim.playerPos.y + 1.28,
        sim.playerPos.z,
      );
      camera.lookAt(_deathLookAt);
      if (fpsRigRef.current) {
        fpsRigRef.current.visible = sim.ahmedSpinCamAlpha < 0.2;
        fpsRigRef.current.position.copy(camera.position);
        fpsRigRef.current.rotation.copy(camera.rotation);
      }
    } else {
      if (fpsRigRef.current) {
        fpsRigRef.current.visible = true;
      }
      syncBodyCam(
        finalEyeX,
        finalEyeY,
        finalEyeZ,
        finalYaw,
        finalPitch,
        finalRoll,
        sim.peekOffset,
      );
    }

    const lookDirX = -Math.sin(finalYaw) * Math.cos(finalPitch);
    const lookDirY = Math.sin(finalPitch);
    const lookDirZ = -Math.cos(finalYaw) * Math.cos(finalPitch);

    // Sisi's signature first-time spider sight reaction ("يا امييي عنكبوت") with panicked UI expression!
    if (activeChar.id === 'sisi' && !sim.sisiSawSpider) {
      let spottedSpider = false;
      zombiesMapRef.current.forEach((zt) => {
        if (spottedSpider || zt.spec.archetype !== 'spider') return;
        if (!zt.body || !isBodyAlive(zt.body)) return;
        const zp = zt.body.translation();
        if (Math.abs(zp.y - sim.playerPos.y) > 11.8) return;
        const dx = zp.x + zt.spiderCurNormal.x * 0.35 - camera.position.x;
        const dy = zp.y + zt.spiderCurNormal.y * 0.35 - camera.position.y;
        const dz = zp.z + zt.spiderCurNormal.z * 0.35 - camera.position.z;
        const d = Math.hypot(dx, dy, dz);
        if (d < 18.0 && d > 0.15) {
          const dot = (dx * lookDirX + dy * lookDirY + dz * lookDirZ) / d;
          if (dot > 0.42 || d < 4.2) {
            const wallD = raycastFacility3D(
              camera.position.x,
              camera.position.y,
              camera.position.z,
              dx / d,
              dy / d,
              dz / d,
              d,
              sim.doorsOpen,
              mapId,
            );
            if (wallD >= d - 0.55) {
              spottedSpider = true;
            }
          }
        }
      });
      if (spottedSpider) {
        sim.sisiSawSpider = true;
        const cSpec = CHARACTERS.sisi;
        sim.voiceLine = {
          characterId: 'sisi',
          speakerAr: cSpec.nameAr,
          textAr: SISI_FIRST_SPIDER_LINE,
          accentColor: '#fb7185',
          expression: 'panicked',
        };
        sim.voiceLineTimer = 3.4;
        sim.voiceLineDuration = 3.4;
        sim.globalBarkCooldownUntil = Math.max(
          sim.globalBarkCooldownUntil,
          sim.elapsedSec + 35.0,
        );
        sim.camShake = Math.max(sim.camShake, 0.36);
        gameAudio.playSpiderHiss();
      }
    }

    let aimedDamagedWindowId: string | null = null;
    for (const w of mapCfg.windows) {
      const boards = windowBoardsRef.current[w.id] ?? 0;
      if (boards >= MAX_WINDOW_BOARDS) continue;
      const wx = w.wallPos[0] - camera.position.x;
      const wy = w.wallPos[1] + 1.75 - camera.position.y;
      const wz = w.wallPos[2] - camera.position.z;
      const wDist = Math.hypot(wx, wy, wz);
      if (wDist < 4.2 && wDist > 0.4) {
        const dot = (wx * lookDirX + wy * lookDirY + wz * lookDirZ) / wDist;
        if (dot > 0.88) {
          aimedDamagedWindowId = w.id;
          break;
        }
      }
    }

    let zombieInCrosshair = false;
    if (aimedDamagedWindowId) {
      zombiesMapRef.current.forEach((zt) => {
        if (!zt.body || !isBodyAlive(zt.body)) return;
        const zp = zt.body.translation();
        const dx = zp.x - camera.position.x;
        const dy = zp.y + 1.1 - camera.position.y;
        const dz = zp.z - camera.position.z;
        const d = Math.hypot(dx, dy, dz);
        if (d < 5.5 && d > 0.2) {
          const dot = (dx * lookDirX + dy * lookDirY + dz * lookDirZ) / d;
          if (dot > 0.94) zombieInCrosshair = true;
        }
      });
    }

    const pointerDownNow = Boolean(!usingTouch && input?.pointer.down);
    const pointerJustClicked = pointerDownNow && !sim.lastPointerDown;
    sim.lastPointerDown = pointerDownNow;

    let repairedByClick = false;
    if (pointerJustClicked && aimedDamagedWindowId && !zombieInCrosshair) {
      repairedByClick = repairWindowById(aimedDamagedWindowId);
    }

    const wantsFire =
      !repairedByClick &&
      Boolean(
        (!usingTouch && (input?.pointer.down || actions?.confirm)) ||
          (usingTouch && (touch.held.fire || touch.held.fireLeft)),
      );

    const continueBurst =
      sim.burstRemaining > 0 &&
      sim.burstDelay <= 0 &&
      !activeSpec.isMelee &&
      activeSlotObj.ammo > 0;
    const triggerNewShot = wantsFire && sim.fireCooldown <= 0;

    if (
      (triggerNewShot || continueBurst) &&
      sim.reloadTimer <= 0 &&
      sim.swapTimer <= 0
    ) {
      if (activeSpec.isMelee) {
        // STARTER BASEBALL BAT / HEAVY AXE MELEE SWING!
        sim.fireCooldown = 1 / activeSpec.fireRate;
        playerAnimRef.current.batSwing = 1.0;
        sim.camShake = Math.min(0.8, sim.camShake + 0.24);
        gameAudio.playMeleeSwing(
          activeSpec.id === 'heavy_axe',
          activeUpgradeLv,
        );

        const fwdX = -Math.sin(finalYaw);
        const fwdZ = -Math.cos(finalYaw);
        const batKills: Array<{
          id: number;
          ix: number;
          iz: number;
          zone: HitZone;
        }> = [];
        let landedHit = false;

        zombiesMapRef.current.forEach((zt, zid) => {
          if (!zt.body || !isBodyAlive(zt.body)) return;
          const zp = zt.body.translation();
          const dx = zp.x - sim.playerPos.x;
          const dy = Math.abs(zp.y - sim.playerPos.y);
          const dz = zp.z - sim.playerPos.z;
          const d = Math.hypot(dx, dz);
          if (d < activeSpec.range && dy < 1.8 && d > 0.05) {
            const nx = dx / d;
            const nz = dz / d;
            const dot = nx * fwdX + nz * fwdZ;
            if (dot > 0.35 || d < 1.45) {
              landedHit = true;
              const isHead = finalPitch > 0.1;
              const dmg =
                sim.instaKillTimer > 0
                  ? Math.max(9999, zt.hp + 10)
                  : activeEffectiveDamage * (isHead ? 1.65 : 1.0);
              zt.hp -= dmg;
              zt.anim.hitFlash = 1.0;
              zt.anim.stagger = 1.15;
              zt.anim.staggerBack = 0.95;
              zt.anim.staggerSide = (Math.random() - 0.5) * 0.9;
              zt.anim.knockdown = Math.max(zt.anim.knockdown, 1.15);
              zt.anim.getUpProgress = 0;
              zt.anim.upperHitReact = 1.15;
              if (isHead) zt.anim.headKick = 1.5;
              else zt.anim.torsoKick = 1.3;
              const meleeMassFactor = 11.5 / Math.max(7.5, zt.spec.mass);
              zt.knockVx = THREE.MathUtils.clamp(
                zt.knockVx + nx * 3.8 * meleeMassFactor,
                -4.6,
                4.6,
              );
              zt.knockVz = THREE.MathUtils.clamp(
                zt.knockVz + nz * 3.8 * meleeMassFactor,
                -4.6,
                4.6,
              );
              zt.hitSlowTimer = Math.max(zt.hitSlowTimer, 0.72);
              zt.hitSlowFactor = Math.min(zt.hitSlowFactor, 0.25);
              // Knock window-clinging zombie off sill if struck by melee!
              if (
                zt.anim.climbProgress < 1 &&
                (zt.anim.windowPhase === 'one_hand_grab' ||
                  zt.anim.windowPhase === 'two_hand_cling')
              ) {
                zt.anim.windowPhase = 'window_fall';
                zt.anim.windowActionTimer = 0;
                zt.windowTimer = 1.1;
                zt.windowFallCount += 1;
                zt.fallThudPlayed = false;
              }
              sim.hitMarker = 1.0;
              sim.hitMarkerHead = isHead;
              const hitPtX = zp.x - nx * 0.22;
              const hitPtY = zp.y + (isHead ? 1.58 : 1.12);
              const hitPtZ = zp.z - nz * 0.22;
              applyLocalizedZombieHitVisuals(
                zt,
                hitPtX,
                hitPtY,
                hitPtZ,
                nx,
                isHead ? 0.25 : 0.05,
                nz,
                isHead ? 'head' : 'torso',
                d,
              );
              if (zt.hp <= 0) {
                // Extra +35 melee hustle bonus so player feels rewarded earning first gun!
                sim.points += sim.doublePointsTimer > 0 ? 70 : 35;
                batKills.push({
                  id: zid,
                  ix: nx * activeSpec.impulse,
                  iz: nz * activeSpec.impulse,
                  zone: isHead ? 'head' : 'torso',
                });
              }
            }
          }
        });

        if (landedHit) {
          gameAudio.playZombieHit(finalPitch > 0.1);
        }
        batKills.forEach((k) =>
          eliminateZombie(k.id, k.ix, 0.7, k.iz, k.zone),
        );

        // Check if player accidentally swung bat/axe at Shalban (immune -> dramatic reaction!)
        {
          const gdx = sim.goofyPos.x - sim.playerPos.x;
          const gdy = Math.abs(sim.goofyPos.y - sim.playerPos.y);
          const gdz = sim.goofyPos.z - sim.playerPos.z;
          const gd = Math.hypot(gdx, gdz);
          if (gd < activeSpec.range && gdy < 1.8 && gd > 0.05) {
            if ((gdx * fwdX + gdz * fwdZ) / gd > 0.32 || gd < 1.5) {
              triggerGoofyFriendlyFireReaction();
            }
          }
        }

        // Baseball bat also smashes physics crates & barrels!
        propsMapRef.current.forEach((pr) => {
          if (!pr.body || !isBodyAlive(pr.body) || pr.exploded) return;
          const pp = pr.body.translation();
          const d = Math.hypot(
            pp.x - sim.playerPos.x,
            pp.y - sim.playerPos.y,
            pp.z - sim.playerPos.z,
          );
          if (d < activeSpec.range && d > 0.05) {
            const nx = (pp.x - sim.playerPos.x) / d;
            const nz = (pp.z - sim.playerPos.z) / d;
            if (nx * fwdX + nz * fwdZ > 0.35) {
              pr.body.applyImpulse(
                toVec3({x: nx * 16, y: 2.0, z: nz * 16}),
                true,
              );
              gameAudio.playMeleePunch();
              if (pr.kind === 'explosive') {
                pr.hp -= 35;
                if (pr.hp <= 0) {
                  pr.exploded = true;
                  removePropById(pr.id);
                  triggerExplosion(pp.x, pp.y, pp.z, 5.6, 26);
                }
              }
            }
          }
        });
      } else if (activeSpec.id === 'mj3' && sim.mj3OverheatLockTimer > 0) {
        // Firing temporarily paused for 2.0–3.0s while MJ3 overheated barrel cools down!
        if (sim.mj3OverheatWarnCd <= 0) {
          sim.mj3OverheatWarnCd = 0.48;
          gameAudio.playCrispClick();
        }
      } else if (activeSlotObj.ammo <= 0) {
        if (activeSlotObj.reserve > 0) {
          startRealReload();
        } else {
          sim.fireCooldown = 0.35;
          gameAudio.playCrispClick();
          gameAudio.playErrorBuzz();
          tryTriggerCharacterBark('out_of_ammo');
        }
      } else {
        activeSlotObj.ammo -= 1;
        const faresFireBoost =
          activeChar.id === 'fares' && sim.abilityActiveTimer > 0
            ? 1.25 + (activeChar.level / 30) * 0.3
            : 1.0;
        if (continueBurst) {
          sim.burstRemaining = Math.max(0, sim.burstRemaining - 1);
          sim.burstDelay = 0.068;
          if (sim.burstRemaining === 0) {
            sim.fireCooldown = 1 / (activeSpec.fireRate * faresFireBoost);
          }
        } else if (
          activeSpec.burstCount &&
          activeSpec.burstCount > 1 &&
          activeSlotObj.ammo > 0
        ) {
          sim.burstRemaining = activeSpec.burstCount - 1;
          sim.burstDelay = 0.068;
          sim.fireCooldown = 1 / (activeSpec.fireRate * faresFireBoost);
        } else {
          sim.burstRemaining = 0;
          sim.fireCooldown = 1 / (activeSpec.fireRate * faresFireBoost);
        }
        if (activeSpec.id === 'mj3') {
          const prevRounds = Math.floor(sim.mj3RoundsSinceCool);
          sim.mj3RoundsSinceCool += 1;
          sim.mj3CoolDelayTimer = 1.5;
          if (
            prevRounds < MJ3_HEAT_THRESHOLD_ROUNDS &&
            sim.mj3RoundsSinceCool >= MJ3_HEAT_THRESHOLD_ROUNDS &&
            sim.mj3OverheatLockTimer <= 0
          ) {
            // Random 2.0s–3.0s firing pause while the overheated MJ3 barrel glows & cools down!
            const overheatPause = 2.0 + Math.random() * 1.0;
            sim.mj3OverheatLockTimer = overheatPause;
            sim.mj3BarrelHeat = 1.0;
            sim.barrelSmokeTimer = Math.max(sim.barrelSmokeTimer, overheatPause);
            gameAudio.playErrorBuzz();
            sim.toastAr = `🔥 سخنت سبطانة MJ3 بعد 50 طلقة! توقف الإطلاق للتبريد (${overheatPause.toFixed(1)}ث)! • MJ3 Overheated (${overheatPause.toFixed(1)}s pause)!`;
            sim.toastTimer = overheatPause + 0.4;
          }
        }
        const bipodRecoilMult = sim.bipodDeployed
          ? activeSpec.id === 'mj3' || sim.mj3BipodManual
            ? 0.16
            : 0.34
          : 1.0;
        const stanceRecoil = sim.isProne ? 0.58 : sim.isCrouching ? 0.78 : 1.0;
        const progHeatMult = activeSpec.progressiveRecoil
          ? 1 + sim.burstHeat * 0.55
          : 1.0;
        sim.burstHeat = Math.min(1.8, sim.burstHeat + 0.16);
        const adsRecoilFactor =
          (1 - sim.adsAlpha * 0.35) *
          activeStock.recoilMult *
          activeConcrete.recoilMult *
          stanceRecoil *
          bipodRecoilMult *
          progHeatMult;
        playerAnimRef.current.recoil = Math.min(
          1.55,
          playerAnimRef.current.recoil +
            activeSpec.recoilKick * recoilScale * adsRecoilFactor,
        );
        const isDualShot = activeSpec.id === 'dual_pistols';
        let dualShotIsLeft = false;
        if (isDualShot) {
          dualShotIsLeft = playerAnimRef.current.dualPistolSide === 1;
          playerAnimRef.current.dualPistolSide = dualShotIsLeft ? 0 : 1;
          if (dualShotIsLeft) {
            playerAnimRef.current.dualLeftKick = 1.0;
            playerAnimRef.current.dualLeftFlash = 1.0;
          } else {
            playerAnimRef.current.slideKick = 1.0;
            playerAnimRef.current.muzzleFlash = 1.0;
          }
        } else {
          playerAnimRef.current.slideKick = 1.0;
          playerAnimRef.current.muzzleFlash = 1.0;
        }
        if (activeSpec.id === 'magnum_revolver') {
          playerAnimRef.current.cylinderAngle += Math.PI / 3;
        }
        if (activeSpec.id === 'heavy_minigun') {
          playerAnimRef.current.spinAngle += 0.95;
        }

        if (activeSpec.sfx === 'laser') {
          gameAudio.playArcadeLaser(activeUpgradeLv);
        } else {
          gameAudio.playRealisticGunshot(
            getWeaponCaliber(activeSpec.id),
            activeUpgradeLv,
          );
        }
        // Broadcast gunfire noise event so distant zombies pause & look toward the sound (#8)
        sim.lastNoise = {
          x: sim.playerPos.x,
          y: sim.playerPos.y,
          z: sim.playerPos.z,
          time: sim.elapsedSec,
          radius: 19,
        };
        // #6 Window Duck/Crawl Evasion: zombies outside a window in player's firing cone duck beneath the sill!
        zombiesMapRef.current.forEach((zWin) => {
          if (
            zWin.anim.climbProgress < 1 &&
            zWin.windowDuckCd <= 0 &&
            (zWin.anim.windowPhase === 'none' ||
              zWin.anim.windowPhase === 'tear_boards' ||
              zWin.anim.windowPhase === 'one_hand_grab')
          ) {
            if (!zWin.body || !isBodyAlive(zWin.body)) return;
            const wzp = zWin.body.translation();
            const wdx = wzp.x - camera.position.x;
            const wdz = wzp.z - camera.position.z;
            const wd = Math.hypot(wdx, wdz) || 1;
            const aimDot = (wdx * lookDirX + wdz * lookDirZ) / wd;
            if (wd < 16 && aimDot > 0.82 && Math.random() < 0.42) {
              zWin.windowDuckCd = 5.5;
              if (zWin.approachProgress >= 0.85) {
                zWin.anim.windowPhase = 'window_duck_crawl';
                zWin.anim.windowActionTimer = 0;
                zWin.windowTimer = 1.25 + Math.random() * 0.45;
              } else {
                zWin.anim.duckFactor = 1.0;
              }
            }
          }
        });
        // Distinct mechanical pump-rack / manual bolt-cycle sound right after firing!
        if (
          activeSpec.id === 'pump_shotgun' ||
          activeSpec.id === 'bolt_marksman'
        ) {
          window.setTimeout(() => {
            if (!simRef.current.ended) {
              gameAudio.playReloadBoltRack();
              playerAnimRef.current.slideKick = 0.85;
            }
          }, 260);
        }

        const fwdX = -Math.sin(finalYaw);
        const fwdZ = -Math.cos(finalYaw);
        const bipodPushMult = sim.bipodDeployed
          ? activeSpec.id === 'mj3' || sim.mj3BipodManual
            ? 0.08
            : 0.2
          : 1.0;
        sim.recoilPushX -=
          fwdX *
          activeSpec.playerPushback *
          recoilScale *
          activeStock.recoilMult *
          bipodPushMult;
        sim.recoilPushZ -=
          fwdZ *
          activeSpec.playerPushback *
          recoilScale *
          activeStock.recoilMult *
          bipodPushMult;
        sim.recoilPitch = Math.min(
          0.22,
          sim.recoilPitch +
            activeSpec.recoilKick * 0.055 * recoilScale * adsRecoilFactor,
        );
        sim.recoilYaw +=
          (Math.random() - 0.5) *
          activeSpec.recoilKick *
          0.03 *
          recoilScale *
          adsRecoilFactor;
        sim.camShake = Math.min(
          1.0,
          sim.camShake +
            activeSpec.recoilKick *
              0.32 *
              recoilScale *
              activeStock.recoilMult *
              bipodRecoilMult,
        );

        _muzzleLocal.set(
          isDualShot
            ? THREE.MathUtils.lerp(
                dualShotIsLeft ? -0.22 : 0.22,
                dualShotIsLeft ? -0.11 : 0.04,
                sim.adsAlpha,
              )
            : THREE.MathUtils.lerp(0.22, 0.0, sim.adsAlpha),
          THREE.MathUtils.lerp(-0.18, -0.1, sim.adsAlpha),
          -1.02,
        );
        _muzzleWorld
          .copy(_muzzleLocal)
          .applyQuaternion(camera.quaternion)
          .add(camera.position);

        // Emit rich muzzle smoke puffs right from the barrel + heat-smoke trail timer!
        const isHeavyBlastGun =
          activeSpec.id === 'double_shotgun' ||
          activeSpec.id === 'pump_shotgun' ||
          activeSpec.id === 'auto_shotgun' ||
          activeSpec.id === 'american_colt' ||
          activeSpec.id === 'bolt_marksman' ||
          activeSpec.id === 'magnum_revolver' ||
          activeSpec.id === 'battle_rifle';
        const smokeScale = isHeavyBlastGun ? 1.4 : 1.0;
        spawnMuzzleSmoke(
          _muzzleWorld.x,
          _muzzleWorld.y,
          _muzzleWorld.z,
          lookDirX,
          lookDirY,
          lookDirZ,
          activeSpec.id === 'double_shotgun' ||
            activeSpec.id === 'pump_shotgun' ||
            activeSpec.id === 'auto_shotgun'
            ? 3
            : 2,
          smokeScale,
        );
        sim.barrelSmokeTimer = 0.75;
        sim.barrelSmokeEmitCd = 0.12;

        if (
          activeSpec.id !== 'shock_cannon' &&
          activeSpec.id !== 'mark2' &&
          activeSpec.id !== 'magnum_revolver' &&
          activeSpec.id !== 'double_shotgun'
        ) {
          _ejectLocal.set(
            THREE.MathUtils.lerp(0.32, 0.12, sim.adsAlpha),
            -0.15,
            -0.4,
          );
          _ejectWorld
            .copy(_ejectLocal)
            .applyQuaternion(camera.quaternion)
            .add(camera.position);
          _ejectVel
            .set(
              1.9 + Math.random() * 1.1,
              1.7 + Math.random() * 0.9,
              0.4 + Math.random() * 0.6,
            )
            .applyQuaternion(camera.quaternion);
          spawnCasingOrMag(
            _ejectWorld.x,
            _ejectWorld.y,
            _ejectWorld.z,
            _ejectVel.x + sim.velX * 0.4,
            _ejectVel.y,
            _ejectVel.z + sim.velZ * 0.4,
            activeSpec.id === 'pump_shotgun' || activeSpec.id === 'auto_shotgun'
              ? 'shell'
              : 'brass',
          );
        }

        const stanceSpread = sim.isProne ? 0.5 : sim.isCrouching ? 0.72 : 1.0;
        const bipodSpreadMult = sim.bipodDeployed
          ? activeSpec.id === 'mj3' || sim.mj3BipodManual
            ? 0.24
            : 0.42
          : 1.0;
        const hipLaserMult = activeScope.hipSpreadMult ?? 1.0;
        const adsSpreadScale =
          THREE.MathUtils.lerp(
            hipLaserMult,
            activeSpec.adsSpreadMult * activeScope.adsSpreadMult,
            sim.adsAlpha,
          ) *
          activeStock.spreadMult *
          stanceSpread *
          bipodSpreadMult;
        const recoilBloom =
          playerAnimRef.current.recoil * 0.03 * adsSpreadScale;

        // Perk 4: Double-Shot splits EVERY single bullet into 2 twin projectiles out of the muzzle!
        const hasDoubleShot = hasPerk('double_shot');
        const totalProjectiles = activeSpec.pellets * (hasDoubleShot ? 2 : 1);

        for (let p = 0; p < totalProjectiles; p++) {
          const effSpread =
            activeSpec.spread * adsSpreadScale +
            recoilBloom +
            (hasDoubleShot && activeSpec.pellets === 1 ? 0.014 : 0);
          const twinOffsetYaw =
            hasDoubleShot && activeSpec.pellets === 1
              ? p === 0
                ? -0.008
                : 0.008
              : 0;
          const spreadYaw =
            (Math.random() - 0.5) * 2 * effSpread + twinOffsetYaw;
          const spreadPitch = (Math.random() - 0.5) * 2 * effSpread * 0.7;
          const sYaw = finalYaw + spreadYaw;
          const sPitch = finalPitch + spreadPitch;
          const cosP = Math.cos(sPitch);
          const dirX = -Math.sin(sYaw) * cosP;
          const dirY = Math.sin(sPitch);
          const dirZ = -Math.cos(sYaw) * cosP;

          const surfaceDist = raycastFacility3D(
            camera.position.x,
            camera.position.y,
            camera.position.z,
            dirX,
            dirY,
            dirZ,
            activeSpec.range,
            sim.doorsOpen,
            mapId,
            gameMode === 'campaign' && sim.hasDescendedFromUpperFloor,
          );

          type HitCandidate = {
            dist: number;
            hitY: number;
            hitX: number;
            hitZ: number;
            kind: 'zombie' | 'prop';
            zombieId?: number;
            propId?: string;
          };
          // Non-blocking accidental friendly-fire check on Shalban (passes bullets cleanly through!)
          if (sim.goofyFriendlyFireCd <= 0) {
            const gvx = sim.goofyPos.x - camera.position.x;
            const gvy = sim.goofyPos.y + 0.95 - camera.position.y;
            const gvz = sim.goofyPos.z - camera.position.z;
            const gProj = gvx * dirX + gvy * dirY + gvz * dirZ;
            if (gProj > 0.3 && gProj < surfaceDist) {
              const ghx = camera.position.x + dirX * gProj;
              const ghy = camera.position.y + dirY * gProj;
              const ghz = camera.position.z + dirZ * gProj;
              const gHorizErr = Math.hypot(
                ghx - sim.goofyPos.x,
                ghz - sim.goofyPos.z,
              );
              if (
                gHorizErr <= 0.56 &&
                ghy >= sim.goofyPos.y - 0.05 &&
                ghy <= sim.goofyPos.y + 1.92
              ) {
                triggerGoofyFriendlyFireReaction();
              }
            }
          }

          const hits: HitCandidate[] = [];

          zombiesMapRef.current.forEach((zt, zid) => {
            if (!zt.body || !isBodyAlive(zt.body)) return;
            const zp = zt.body.translation();
            const arch = zt.spec.archetype;
            if (arch === 'spider') {
              // True 3D surface-aligned sphere hitbox so spiders on floors, vertical walls & ceilings are ALWAYS cleanly targetable by ALL weapons!
              const sn = zt.spiderCurNormal;
              const sc = 0.38 * zt.spec.scale;
              const cx = zp.x + sn.x * sc;
              const cy = zp.y + sn.y * sc;
              const cz = zp.z + sn.z * sc;
              const vx = cx - camera.position.x;
              const vy = cy - camera.position.y;
              const vz = cz - camera.position.z;
              const proj = vx * dirX + vy * dirY + vz * dirZ;
              // Slight tolerance (+0.32) past wall/ceiling plane so spiders clinging flush to a wall/ceiling are hit BEFORE the surface behind them!
              if (proj > 0.2 && proj < surfaceDist + 0.36) {
                const hx = camera.position.x + dirX * proj;
                const hy = camera.position.y + dirY * proj;
                const hz = camera.position.z + dirZ * proj;
                const err3D = Math.hypot(hx - cx, hy - cy, hz - cz);
                const hitRad =
                  (0.66 + (usingTouch || extraAssist ? 0.16 : 0)) *
                  zt.spec.scale;
                if (err3D <= hitRad) {
                  hits.push({
                    dist: proj,
                    hitX: hx,
                    hitY: hy - zp.y,
                    hitZ: hz,
                    kind: 'zombie',
                    zombieId: zid,
                  });
                }
              }
              return;
            }
            const midOffset = arch === 'dragon' ? 1.4 : 0.95;
            const zMidY = zp.y + midOffset * zt.spec.scale;
            const vx = zp.x - camera.position.x;
            const vy = zMidY - camera.position.y;
            const vz = zp.z - camera.position.z;
            const proj = vx * dirX + vy * dirY + vz * dirZ;
            if (proj > 0.25 && proj < surfaceDist) {
              const hx = camera.position.x + dirX * proj;
              const hy = camera.position.y + dirY * proj;
              const hz = camera.position.z + dirZ * proj;
              const horizErr = Math.hypot(hx - zp.x, hz - zp.z);
              const baseRad =
                arch === 'dragon'
                  ? 0.85
                  : arch === 'bloater'
                    ? 0.72
                    : 0.58;
              const hitRad =
                (baseRad + (usingTouch || extraAssist ? 0.14 : 0)) *
                zt.spec.scale;
              const minHitY = arch === 'dragon' ? zp.y + 0.32 : zp.y - 0.12;
              const maxHitY =
                arch === 'dragon'
                  ? zp.y + 2.45 * zt.spec.scale
                  : zp.y + 1.94 * zt.spec.scale;
              if (horizErr <= hitRad && hy >= minHitY && hy <= maxHitY) {
                hits.push({
                  dist: proj,
                  hitX: hx,
                  hitY: hy - zp.y,
                  hitZ: hz,
                  kind: 'zombie',
                  zombieId: zid,
                });
              }
            }
          });

          propsMapRef.current.forEach((pr, pid) => {
            if (!pr.body || !isBodyAlive(pr.body) || pr.exploded) return;
            const pp = pr.body.translation();
            const vx = pp.x - camera.position.x;
            const vy = pp.y - camera.position.y;
            const vz = pp.z - camera.position.z;
            const proj = vx * dirX + vy * dirY + vz * dirZ;
            if (proj > 0.25 && proj < surfaceDist) {
              const hx = camera.position.x + dirX * proj;
              const hy = camera.position.y + dirY * proj;
              const hz = camera.position.z + dirZ * proj;
              const err3D = Math.hypot(hx - pp.x, hy - pp.y, hz - pp.z);
              const rad = pr.kind === 'crate' ? 0.72 : 0.68;
              if (err3D <= rad) {
                hits.push({
                  dist: proj,
                  hitX: hx,
                  hitY: hy,
                  hitZ: hz,
                  kind: 'prop',
                  propId: pid,
                });
              }
            }
          });

          hits.sort((a, b) => a.dist - b.dist);

          let endDist = surfaceDist;
          let shockPoint: [number, number, number] | null = null;

          for (const h of hits) {
            if (h.kind === 'zombie' && h.zombieId !== undefined) {
              const zt = zombiesMapRef.current.get(h.zombieId);
              if (!zt || !zt.body || !isBodyAlive(zt.body)) continue;
              const zp = zt.body.translation();
              const hx = h.hitX;
              const hy = zp.y + h.hitY;
              const hz = h.hitZ;

              const relX = hx - zp.x;
              const relZ = hz - zp.z;
              const zCos = Math.cos(zt.rotY);
              const zSin = Math.sin(zt.rotY);
              const localX =
                (relX * zCos - relZ * zSin) / Math.max(0.5, zt.spec.scale);
              const normY = h.hitY / Math.max(0.5, zt.spec.scale);

              const isCreature =
                zt.spec.archetype === 'spider' ||
                zt.spec.archetype === 'dragon';
              let hitZone: HitZone = 'torso';
              if (zt.spec.archetype === 'dragon') {
                hitZone = normY >= 1.62 ? 'head' : 'torso';
              } else if (zt.spec.archetype === 'spider') {
                hitZone = normY >= 0.55 ? 'head' : 'torso';
              } else if (normY >= 1.32) {
                hitZone = 'head';
              } else if (normY <= 0.72) {
                hitZone = localX < 0 ? 'leftLeg' : 'rightLeg';
              } else if (localX < -0.22) {
                hitZone = 'leftArm';
              } else if (localX > 0.22) {
                hitZone = 'rightArm';
              }

              if (hitZone === 'head') {
                zt.anim.headKick = 1.35;
                if (!isCreature && !zt.anim.detached.headGear) {
                  zt.anim.detached.headGear = true;
                  spawnCasingOrMag(
                    hx,
                    hy + 0.1,
                    hz,
                    dirX * 3.8 + (Math.random() - 0.5) * 1.5,
                    3.2,
                    dirZ * 3.8 + (Math.random() - 0.5) * 1.5,
                    'armor',
                    '#475569',
                  );
                  spawnParticleBurst(hx, hy, hz, 9, '#facc15', 5.5, 0.14);
                }
              } else if (hitZone === 'leftArm') {
                zt.anim.lArmKick = 1.45;
                if (!zt.anim.detached.leftArm) {
                  zt.anim.detached.leftArm = true;
                  spawnCasingOrMag(
                    hx,
                    hy,
                    hz,
                    dirX * 3.2 - 1.2,
                    2.4,
                    dirZ * 3.2,
                    'armor',
                    '#334155',
                  );
                  spawnParticleBurst(hx, hy, hz, 7, '#64748b', 5.0, 0.13);
                }
              } else if (hitZone === 'rightArm') {
                zt.anim.rArmKick = 1.45;
                if (!zt.anim.detached.rightArm) {
                  zt.anim.detached.rightArm = true;
                  spawnCasingOrMag(
                    hx,
                    hy,
                    hz,
                    dirX * 3.2 + 1.2,
                    2.4,
                    dirZ * 3.2,
                    'armor',
                    '#334155',
                  );
                  spawnParticleBurst(hx, hy, hz, 7, '#64748b', 5.0, 0.13);
                }
              } else if (hitZone === 'leftLeg') {
                zt.anim.lLegKick = 1.5;
                if (!zt.anim.detached.leftLeg) {
                  zt.anim.detached.leftLeg = true;
                  zt.anim.knockdown = Math.max(zt.anim.knockdown, 1.05);
                  spawnCasingOrMag(
                    hx,
                    hy,
                    hz,
                    dirX * 3.0,
                    2.0,
                    dirZ * 3.0,
                    'armor',
                    '#475569',
                  );
                  spawnParticleBurst(hx, hy, hz, 7, '#94a3b8', 4.8, 0.13);
                }
              } else if (hitZone === 'rightLeg') {
                zt.anim.rLegKick = 1.5;
                if (!zt.anim.detached.rightLeg) {
                  zt.anim.detached.rightLeg = true;
                  zt.anim.knockdown = Math.max(zt.anim.knockdown, 1.05);
                  spawnCasingOrMag(
                    hx,
                    hy,
                    hz,
                    dirX * 3.0,
                    2.0,
                    dirZ * 3.0,
                    'armor',
                    '#475569',
                  );
                  spawnParticleBurst(hx, hy, hz, 7, '#94a3b8', 4.8, 0.13);
                }
              } else {
                zt.anim.torsoKick = 1.1;
              }

              const zoneMult = hitZone === 'head' ? 1.8 : 1.0;
              const dmg =
                sim.instaKillTimer > 0
                  ? Math.max(9999, zt.hp + 10)
                  : activeEffectiveDamage * zoneMult;
              zt.hp -= dmg;
              zt.anim.hitFlash = 1.0;
              zt.anim.stagger = Math.min(1.25, zt.anim.stagger + 0.68);
              sim.hitMarker = 1.0;
              sim.hitMarkerHead = hitZone === 'head';

              // #7 Directional Stagger (backward or lateral in zombie local space!)
              const hitLocalSide = dirX * zCos - dirZ * zSin;
              const hitLocalBack = dirX * zSin + dirZ * zCos;
              const heavyHit = activeSpec.impulse >= 9.5 || dmg >= 45;
              const stagScale = heavyHit ? 1.05 : 0.55;
              zt.anim.staggerBack = THREE.MathUtils.clamp(
                zt.anim.staggerBack + hitLocalBack * stagScale,
                -1.2,
                1.2,
              );
              zt.anim.staggerSide = THREE.MathUtils.clamp(
                zt.anim.staggerSide + hitLocalSide * stagScale * 1.15,
                -1.2,
                1.2,
              );

              // #16 Distinct Upper-Body (head/shoulders) vs Lower-Body (knees/hips buckle) Hit Reaction!
              if (hitZone === 'leftLeg' || hitZone === 'rightLeg') {
                zt.anim.lowerHitReact = Math.min(1.3, zt.anim.lowerHitReact + 0.95);
                zt.legInjuredTimer = Math.max(zt.legInjuredTimer, 6.5);
              } else {
                zt.anim.upperHitReact = Math.min(1.3, zt.anim.upperHitReact + 0.9);
              }

              // #3 & #4 Shooting a zombie grabbing/clinging to a window causes grip slip or fall!
              if (
                zt.hp > 0 &&
                zt.anim.climbProgress < 1 &&
                (zt.anim.windowPhase === 'one_hand_grab' ||
                  zt.anim.windowPhase === 'two_hand_cling' ||
                  zt.anim.windowPhase === 'reclimb_jump')
              ) {
                if (heavyHit || Math.random() < 0.55) {
                  zt.anim.windowPhase = 'window_fall';
                  zt.anim.windowActionTimer = 0;
                  zt.windowTimer = 1.1;
                  zt.windowFallCount += 1;
                  zt.fallThudPlayed = false;
                  gameAudio.playZombieGripSlip();
                } else {
                  zt.anim.windowPhase = 'grip_slip';
                  zt.anim.windowActionTimer = 0;
                  zt.windowTimer = 0.62;
                  gameAudio.playZombieGripSlip();
                }
              }

              // Weighty, mass-proportional hit knockback & strong movement impedance (zero floaty skating!)
              const massRatio = 11.5 / Math.max(7.5, zt.spec.mass);
              const kbStrength = Math.min(
                3.6,
                (activeEffectiveImpulse * 0.26) * massRatio,
              );
              zt.knockVx = THREE.MathUtils.clamp(
                zt.knockVx + dirX * kbStrength,
                -4.2,
                4.2,
              );
              zt.knockVz = THREE.MathUtils.clamp(
                zt.knockVz + dirZ * kbStrength,
                -4.2,
                4.2,
              );
              // Heavy stopping power slows & impedes zombie advance proportional to shot strength!
              const stopDur = heavyHit ? 0.62 : 0.36;
              const slowFloor = heavyHit ? 0.28 : 0.52;
              zt.hitSlowTimer = Math.max(zt.hitSlowTimer, stopDur);
              zt.hitSlowFactor = Math.min(zt.hitSlowFactor, slowFloor);

              // Shooting a wall/ceiling-climbing spider with heavy impact knocks it off the surface!
              if (
                zt.spec.archetype === 'spider' &&
                (zt.spiderSurface === 'wall' || zt.spiderSurface === 'ceiling') &&
                (heavyHit || Math.random() < 0.35)
              ) {
                zt.spiderSurface = 'drop';
                zt.spiderWallAxis = null;
                zt.spiderDropVy = -2.0;
                zt.spiderNormal.set(0, 1, 0);
                zt.spiderClimbTimer = 2.8 + Math.random() * 2.5;
              }

              // #18 Heavy impact knockdown -> full fall + slow struggling get-up!
              if (activeSpec.impulse >= 12.5 || (hitZone === 'leftLeg' || hitZone === 'rightLeg') && activeSpec.impulse >= 9) {
                if (zt.anim.knockdown <= 0.1) {
                  gameAudio.playZombieFallThud();
                }
                zt.anim.knockdown = Math.max(zt.anim.knockdown, 1.15);
                zt.anim.getUpProgress = 0;
              }

              spawnBulletImpactFX(hx, hy, hz, 'flesh');
              applyLocalizedZombieHitVisuals(
                zt,
                hx,
                hy,
                hz,
                dirX,
                dirY,
                dirZ,
                hitZone,
                h.dist,
              );
              if (hitZone === 'head') {
                spawnParticleBurst(hx, hy, hz, 4, '#fde047', 4.5, 0.09);
              }
              if (activeUpgradeColor) {
                spawnParticleBurst(hx, hy, hz, 5, activeUpgradeColor, 5.8, 0.11);
              }

              if (zt.hp <= 0) {
                eliminateZombie(
                  h.zombieId,
                  dirX * activeEffectiveImpulse,
                  THREE.MathUtils.clamp(dirY * 1.2 + 0.3, -1.5, 1.2),
                  dirZ * activeEffectiveImpulse,
                  hitZone,
                );
              } else {
                gameAudio.playZombieHit(hitZone === 'head');
              }

              if (activeSpec.explosiveRadius) {
                shockPoint = [hx, hy, hz];
              }
              if (!activeSpec.piercing) {
                endDist = h.dist;
                break;
              }
            } else if (h.kind === 'prop' && h.propId) {
              const pr = propsMapRef.current.get(h.propId);
              if (pr && pr.body && isBodyAlive(pr.body) && !pr.exploded) {
                const hx = h.hitX;
                const hy = h.hitY;
                const hz = h.hitZ;
                const propForce = activeSpec.impulse * 0.72;
                pr.body.applyImpulse(
                  toVec3({
                    x: dirX * propForce,
                    y: 0.9 + propForce * 0.08,
                    z: dirZ * propForce,
                  }),
                  true,
                );
                pr.body.applyTorqueImpulse(
                  toVec3({
                    x: (Math.random() - 0.5) * 6,
                    y: (Math.random() - 0.5) * 6,
                    z: (Math.random() - 0.5) * 6,
                  }),
                  true,
                );

                spawnBulletImpactFX(
                  hx,
                  hy,
                  hz,
                  pr.kind === 'crate' ? 'wall' : 'metal',
                );
                spawnParticleBurst(
                  hx,
                  hy,
                  hz,
                  7,
                  pr.kind === 'crate'
                    ? '#d97706'
                    : pr.kind === 'explosive'
                      ? '#ef4444'
                      : '#e2e8f0',
                  5.5,
                  0.11,
                );

                if (pr.kind === 'explosive') {
                  pr.hp -= activeSpec.damage;
                  if (pr.hp <= 0) {
                    pr.exploded = true;
                    const ep = pr.body.translation();
                    removePropById(pr.id);
                    triggerExplosion(ep.x, ep.y, ep.z, 5.6, 26);
                  }
                }
                if (activeSpec.explosiveRadius) {
                  shockPoint = [hx, hy, hz];
                }
                endDist = h.dist;
                break;
              }
            }
          }

          const endX = camera.position.x + dirX * endDist;
          const endY = camera.position.y + dirY * endDist;
          const endZ = camera.position.z + dirZ * endDist;
          if (endDist === surfaceDist && surfaceDist < activeSpec.range) {
            spawnBulletImpactFX(endX, endY, endZ, 'wall');
            if (activeUpgradeColor) {
              spawnParticleBurst(endX, endY, endZ, 4, activeUpgradeColor, 5.0, 0.095);
            }
            if (activeSpec.explosiveRadius && !shockPoint) {
              shockPoint = [endX, endY, endZ];
            }
          }

          if (shockPoint && activeSpec.explosiveRadius) {
            triggerExplosion(
              shockPoint[0],
              shockPoint[1],
              shockPoint[2],
              activeSpec.explosiveRadius,
              22,
            );
          }

          spawnTracer(
            _muzzleWorld.x,
            _muzzleWorld.y,
            _muzzleWorld.z,
            endX,
            endY,
            endZ,
            activeUpgradeColor
              ? activeUpgradeColor
              : hasDoubleShot
                ? '#facc15'
                : activeSpec.accentColor,
          );
        }

        if (activeSlotObj.ammo <= 0) {
          if (activeSlotObj.reserve > 0) {
            startRealReload();
          } else {
            tryTriggerCharacterBark('out_of_ammo');
          }
        }
      }
    }

    // ------------------------------------------------------------------
    // 6. Dynamic Relocating Mystery Box, Main Electrical Power Switch & Doors
    // ------------------------------------------------------------------
    const triggerBoxRelocationIfExhausted = () => {
      if (sim.boxPullsLeft <= 0 && !sim.boxRelocating) {
        const oldSpot = mapCfg.mysteryBoxSpots[sim.activeBoxIdx];
        sim.boxRelocating = true;
        sim.boxRelocateTimer = 1.35;
        setBoxRelocating(true);
        gameAudio.playMysteryBoxRelocate();
        spawnParticleBurst(
          oldSpot.position[0],
          oldSpot.position[1] + 1.2,
          oldSpot.position[2],
          24,
          '#f59e0b',
          8.5,
          0.18,
        );
        sim.toastAr = 'يختفي صندوق الأسلحة وينتقل إلى غرفة أخرى!';
        sim.toastTimer = 2.4;
      }
    };

    if (sim.boxRelocating) {
      sim.boxRelocateTimer -= dt;
      if (sim.boxRelocateTimer <= 0) {
        sim.boxRelocating = false;
        setBoxRelocating(false);
        const otherIndices = mapCfg.mysteryBoxSpots
          .map((_, idx) => idx)
          .filter((idx) => idx !== sim.activeBoxIdx);
        const nextIdx =
          otherIndices[Math.floor(Math.random() * otherIndices.length)];
        sim.activeBoxIdx = nextIdx;
        sim.boxPullsLeft = 4 + Math.floor(Math.random() * 5);
        setActiveBoxIdx(nextIdx);
        const nextSpot = mapCfg.mysteryBoxSpots[nextIdx];
        spawnParticleBurst(
          nextSpot.position[0],
          nextSpot.position[1] + 1.4,
          nextSpot.position[2],
          22,
          '#f59e0b',
          7.5,
          0.18,
        );
        sim.toastAr = `انتقل صندوق الأسلحة إلى: ${nextSpot.roomNameAr}!`;
        sim.toastTimer = 4.2;
      }
    }

    if (sim.mysteryRolling) {
      sim.mysteryRollTimer -= dt;
      sim.mysteryCycleTimer -= dt;
      if (sim.mysteryCycleTimer <= 0) {
        sim.mysteryCycleTimer = 0.16;
        const randW = WEAPON_IDS[Math.floor(Math.random() * WEAPON_IDS.length)];
        setPreviewWeapon(randW);
      }
      if (sim.mysteryRollTimer <= 0) {
        sim.mysteryRolling = false;
        const s0Id = sim.slots[0].id;
        const s1Id = sim.slots[1]?.id;
        const candidates = WEAPON_IDS.filter(
          (id) =>
            id !== s0Id &&
            id !== s1Id &&
            (isArenaMode ||
              ((id !== 'dual_pistols' || dualPistolsUnlockedRef.current) &&
                (id !== 'groza' || grozaUnlockedRef.current) &&
                (id !== 'mj3' || grozaUnlockedRef.current))),
        );
        const pool = candidates.length > 0 ? candidates : WEAPON_IDS;
        // Mystery Box Drop Table:
        // - American Colt ("الكولت الأمريكي"): STRICT 10% Rare Drop Chance when eligible!
        // - MJ3 & Groza: enter the Mystery Box pool after 500 Hardcore kills (Zoro)
        // - Automatic Shotgun ("شوت غان اوتيك"): Common Drop in the standard pool!
        const commonPool = pool.filter((id) => id !== 'american_colt');
        const fallbackPool = commonPool.length > 0 ? commonPool : pool;
        const rRoll = Math.random();
        let awarded: WeaponId;
        if (pool.includes('american_colt') && rRoll < 0.1) {
          awarded = 'american_colt';
        } else {
          const rRest = Math.random();
          if (grozaUnlockedRef.current && fallbackPool.includes('mj3') && rRest < 0.15) {
            awarded = 'mj3';
          } else if (
            grozaUnlockedRef.current &&
            fallbackPool.includes('groza') &&
            rRest < 0.26
          ) {
            awarded = 'groza';
          } else if (fallbackPool.includes('mark2') && rRest < 0.35) {
            awarded = 'mark2';
          } else if (fallbackPool.includes('auto_shotgun') && rRest < 0.47) {
            // Common drop weighting for Automatic Shotgun alongside all other weapons
            awarded = 'auto_shotgun';
          } else {
            awarded =
              fallbackPool[Math.floor(Math.random() * fallbackPool.length)];
          }
        }

        setPreviewWeapon(awarded);
        sim.mysteryOffer = {weaponId: awarded, timeLeft: 9.0};
        gameAudio.playPowerupChime();
      }
    }

    if (sim.mysteryOffer) {
      sim.mysteryOffer.timeLeft -= dt;
      let decision = hudQ.mysteryDecision;
      if (decision !== 'none') hudQ.mysteryDecision = 'none';
      const eNow = Boolean(actions?.interact);
      const qNow = Boolean(actions?.swap);
      if (decision === 'none' && eNow && !sim.lastInteractHeld) {
        decision = 'accept';
        sim.lastInteractHeld = true;
      } else if (decision === 'none' && qNow && !sim.lastSwapHeld) {
        decision = 'decline';
        sim.lastSwapHeld = true;
      }

      if (decision === 'accept') {
        const awarded = sim.mysteryOffer.weaponId;
        const awardedConcrete: ConcreteTier = isConcreteUpgradeableWeapon(awarded)
          ? (loadoutRef.current.customizations[awarded]?.concreteLevel ?? 0)
          : 0;
        const awardedMag = getEffectiveWeaponMagSize(awarded, awardedConcrete);
        const initialReserve =
          awarded === 'groza'
            ? awardedMag * 8
            : awarded === 'mj3'
              ? awardedMag * 5
              : getInitialReserveAmmo(awarded);
        if (sim.slots[1] === null) {
          sim.slots[1] = {
            id: awarded,
            ammo: awardedMag,
            reserve: initialReserve,
          };
          sim.activeSlot = 1;
          syncEquippedWeaponVisuals(awarded, sim.slots[0].id);
        } else {
          sim.slots[sim.activeSlot] = {
            id: awarded,
            ammo: awardedMag,
            reserve: initialReserve,
          };
          const slung = sim.slots[sim.activeSlot === 0 ? 1 : 0];
          syncEquippedWeaponVisuals(awarded, slung ? slung.id : null);
        }
        sim.mysteryOffer = null;
        setMysteryRolling(false);
        sim.reloadTimer = 0;
        sim.reloadStage = 0;
        syncMagHidden(false);
        sim.touchAdsOn = false;
        gameAudio.playWeaponPurchase();
        triggerWeaponDraw(awarded);
        sim.toastAr =
          awarded === 'mj3'
            ? `💎 «من يستحقه سيأخذه» — تم أخذ ${WEAPONS.mj3.nameAr} (${awardedMag}+${initialReserve})!`
            : awarded === 'american_colt'
              ? `★ سلاح نادر (10%)! تم أخذ ${WEAPONS.american_colt.nameAr} (${awardedMag}+${initialReserve})!`
              : `تم أخذ: ${WEAPONS[awarded].nameAr} (${awardedMag}+${initialReserve})`;
        sim.toastTimer = 3.6;
        triggerBoxRelocationIfExhausted();
      } else if (decision === 'decline' || sim.mysteryOffer.timeLeft <= 0) {
        sim.mysteryOffer = null;
        setMysteryRolling(false);
        gameAudio.playCrispClick();
        sim.toastAr = 'أبقيت على سلاحك الحالي';
        sim.toastTimer = 1.8;
        triggerBoxRelocationIfExhausted();
      }
    }

    let nearbyPrompt: HudSnapshot['nearbyPrompt'] = null;
    const activeBoxSpot = mapCfg.mysteryBoxSpots[sim.activeBoxIdx];
    const distActiveBox = Math.hypot(
      sim.playerPos.x - activeBoxSpot.position[0],
      sim.playerPos.y - activeBoxSpot.position[1],
      sim.playerPos.z - activeBoxSpot.position[2],
    );
    const distPowerSwitch = Math.hypot(
      sim.playerPos.x - mapCfg.powerSwitch[0],
      sim.playerPos.y - mapCfg.powerSwitch[1],
      sim.playerPos.z - mapCfg.powerSwitch[2],
    );
    const distMagic1 = Math.hypot(
      sim.playerPos.x - mapCfg.magicAltars[0][0],
      sim.playerPos.y - mapCfg.magicAltars[0][1],
      sim.playerPos.z - mapCfg.magicAltars[0][2],
    );
    const distMagic2 = Math.hypot(
      sim.playerPos.x - mapCfg.magicAltars[1][0],
      sim.playerPos.y - mapCfg.magicAltars[1][1],
      sim.playerPos.z - mapCfg.magicAltars[1][2],
    );
    const distUpgradeMachine = mapCfg.upgradeMachine
      ? Math.hypot(
          sim.playerPos.x - mapCfg.upgradeMachine[0],
          sim.playerPos.y - mapCfg.upgradeMachine[1],
          sim.playerPos.z - mapCfg.upgradeMachine[2],
        )
      : 999;

    const boxCost = getConfig('mysteryBoxCost');
    const magicCost = getConfig('magicToolCost');

    let closestLockedDoor: (typeof mapCfg.doors)[number] | null = null;
    let bestDoorDist = 3.1;
    for (const dSpec of mapCfg.doors) {
      if (sim.doorsOpen[dSpec.id]) continue;
      const dist = Math.hypot(
        sim.playerPos.x - dSpec.position[0],
        sim.playerPos.y - dSpec.position[1],
        sim.playerPos.z - dSpec.position[2],
      );
      if (dist < bestDoorDist) {
        bestDoorDist = dist;
        closestLockedDoor = dSpec;
      }
    }

    // Wall-Mounted Weapon Proximity Detection (Both Maps!)
    let closestWallWeapon: (typeof mapCfg.wallWeapons)[number] | null = null;
    let bestWallDist = 2.65;
    for (const ww of mapCfg.wallWeapons) {
      const floorY = ww.position[1] - 1.55;
      if (Math.abs(sim.playerPos.y - floorY) > 1.7) continue;
      const dist = Math.hypot(
        sim.playerPos.x - ww.position[0],
        sim.playerPos.z - ww.position[2],
      );
      if (dist < bestWallDist) {
        bestWallDist = dist;
        closestWallWeapon = ww;
      }
    }

    let closestWinId: string | null = aimedDamagedWindowId;
    if (!closestWinId) {
      let bestWinDist = 2.9;
      for (const w of mapCfg.windows) {
        const b = windowBoardsRef.current[w.id] ?? 0;
        if (b >= MAX_WINDOW_BOARDS) continue;
        const d = Math.hypot(
          sim.playerPos.x - w.wallPos[0],
          sim.playerPos.y - w.wallPos[1],
          sim.playerPos.z - w.wallPos[2],
        );
        if (d < bestWinDist) {
          bestWinDist = d;
          closestWinId = w.id;
        }
      }
    }

    const distSolarPiece =
      gameMode === 'campaign' && !sim.solarPieceCollected
        ? Math.hypot(
            sim.playerPos.x - CAMPAIGN_MAP_LOCATIONS.solarPiecePos[0],
            sim.playerPos.y - CAMPAIGN_MAP_LOCATIONS.solarPiecePos[1],
            sim.playerPos.z - CAMPAIGN_MAP_LOCATIONS.solarPiecePos[2],
          )
        : 999;
    const distSolarMechanism =
      gameMode === 'campaign' && !sim.doorsOpen.door3
        ? Math.min(
            Math.hypot(
              sim.playerPos.x - CAMPAIGN_MAP_LOCATIONS.solarMechanismPos[0],
              sim.playerPos.y - CAMPAIGN_MAP_LOCATIONS.solarMechanismPos[1],
              sim.playerPos.z - CAMPAIGN_MAP_LOCATIONS.solarMechanismPos[2],
            ),
            Math.hypot(
              sim.playerPos.x - -11.0,
              sim.playerPos.y - 4.0,
              sim.playerPos.z - 9.25,
            ),
          )
        : 999;

    if (gameMode === 'campaign' && !sim.solarPieceCollected && distSolarPiece < 3.0) {
      nearbyPrompt = {
        type: 'solar_piece',
        labelAr: 'التقاط قطعة الطاقة الشمسية ☀ • Take Solar Piece',
        cost: 0,
        canAfford: true,
      };
    } else if (
      gameMode === 'campaign' &&
      !sim.doorsOpen.door3 &&
      distSolarMechanism < 3.4
    ) {
      const remCorridor = sim.zombiesToSpawn + zombiesMapRef.current.size;
      if (!sim.solarPieceCollected) {
        nearbyPrompt = {
          type: 'door3',
          labelAr:
            'آلية الطاقة الشمسية — أحضر قطعة الطاقة الشمسية من الغرفة ٣ ☀',
          cost: 0,
          canAfford: false,
          requiresPower: true,
        };
      } else if (!sim.corridorCleared) {
        nearbyPrompt = {
          type: 'door3',
          labelAr: `آلية الطاقة الشمسية — طهّر الممر الطويل أولاً (متبقي ${remCorridor} زومبي)`,
          cost: 0,
          canAfford: false,
          requiresPower: true,
        };
      } else {
        nearbyPrompt = {
          type: 'solar_mechanism',
          labelAr:
            'تركيب قطعة الطاقة الشمسية وفتح صالة الطابق ٢ ☀ • Place Solar Piece',
          cost: 0,
          canAfford: true,
        };
      }
    } else if (!sim.powerOn && distPowerSwitch < 3.2) {
      nearbyPrompt = {
        type: 'power',
        labelAr: 'تفعيل التيار الكهربائي الرئيسي',
        cost: 0,
        canAfford: true,
      };
    } else if (mapCfg.upgradeMachine && distUpgradeMachine < 3.3) {
      const curWId = activeSlotObj.id;
      const curLv = sim.weaponUpgrades[curWId] ?? 0;
      const isMaxed = curLv >= MAX_WEAPON_UPGRADES;
      nearbyPrompt = {
        type: 'upgrade_machine',
        labelAr: !sim.powerOn
          ? 'آلة تطوير الأسلحة — تحتاج إلى الكهرباء أولاً'
          : isMaxed
            ? `آلة التطوير — ${WEAPONS[curWId].shortAr} وصل للحد الأقصى (6/6 MAX)`
            : `تطوير ${WEAPONS[curWId].shortAr} (Lv.${curLv}→${curLv + 1}/${MAX_WEAPON_UPGRADES} • +50% قوة)`,
        cost: !sim.powerOn || isMaxed ? 0 : WEAPON_UPGRADE_COST,
        canAfford: sim.powerOn && !isMaxed && sim.points >= WEAPON_UPGRADE_COST,
        requiresPower: !sim.powerOn,
        upgradeLevel: curLv,
        maxUpgradeLevel: MAX_WEAPON_UPGRADES,
      };
    } else if (distMagic1 < 2.9 || distMagic2 < 2.9) {
      const magicCap = dSpec.maxMagicPerks;
      const reachedMagicCap = sim.ownedPerks.length >= magicCap;
      if (!reachedMagicCap) {
        nearbyPrompt = {
          type: 'magic',
          labelAr: sim.powerOn
            ? `الأداة السحرية (${sim.ownedPerks.length}/${magicCap})`
            : 'تحتاج إلى تفعيل التيار الكهربائي أولاً',
          cost: sim.powerOn ? magicCost : 0,
          canAfford: sim.powerOn && sim.points >= magicCost,
          requiresPower: !sim.powerOn,
        };
      } else if (magicCap < MAGIC_PERK_IDS.length) {
        nearbyPrompt = {
          type: 'magic',
          labelAr: `الحد الأقصى للقدرات السحرية (${magicCap}/${magicCap}) في هارد كور`,
          cost: 0,
          canAfford: false,
          requiresPower: false,
        };
      }
    } else if (
      !sim.mysteryRolling &&
      !sim.mysteryOffer &&
      !sim.boxRelocating &&
      distActiveBox < 2.9
    ) {
      nearbyPrompt = {
        type: 'box',
        labelAr: 'صندوق الأسلحة',
        cost: boxCost,
        canAfford: sim.points >= boxCost,
      };
    } else if (closestWallWeapon) {
      const ownsWallGun =
        sim.slots[0].id === closestWallWeapon.weaponId ||
        sim.slots[1]?.id === closestWallWeapon.weaponId;
      const wSpec = WEAPONS[closestWallWeapon.weaponId];
      const price = ownsWallGun
        ? closestWallWeapon.ammoCost
        : closestWallWeapon.cost;
      nearbyPrompt = {
        type: 'wall_weapon',
        labelAr: ownsWallGun
          ? `ذخيرة جدارية: ${wSpec.shortAr}`
          : `سلاح جداري: ${wSpec.nameAr}`,
        cost: price,
        canAfford: sim.points >= price,
        wallWeaponId: closestWallWeapon.id,
        wallAmmoOnly: ownsWallGun,
      };
    } else if (closestLockedDoor) {
      if (gameMode === 'campaign') {
        nearbyPrompt = {
          type: closestLockedDoor.id,
          labelAr: `${closestLockedDoor.labelAr} — طهّر المرحلة الحالية للفتح تلقائياً`,
          cost: 0,
          canAfford: false,
          requiresPower: true,
        };
      } else {
        const dCost = getConfig(closestLockedDoor.costKey);
        const lockedByPower = Boolean(
          closestLockedDoor.requiresPower && !sim.powerOn,
        );
        nearbyPrompt = {
          type: closestLockedDoor.id,
          labelAr: lockedByPower
            ? `${closestLockedDoor.labelAr} — تحتاج لتفعيل الكهرباء أولاً`
            : closestLockedDoor.labelAr,
          cost: lockedByPower ? 0 : dCost,
          canAfford: !lockedByPower && sim.points >= dCost,
          requiresPower: lockedByPower,
        };
      }
    } else if (closestWinId) {
      const boards = windowBoardsRef.current[closestWinId] ?? 0;
      nearbyPrompt = {
        type: 'window',
        labelAr: `إصلاح الشباك (${boards}/${MAX_WINDOW_BOARDS})`,
        cost: 0,
        canAfford: true,
        windowId: closestWinId,
        boards,
      };
    } else if (
      Math.hypot(
        sim.playerPos.x - sim.goofyPos.x,
        sim.playerPos.y - sim.goofyPos.y,
        sim.playerPos.z - sim.goofyPos.z,
      ) < 3.4
    ) {
      nearbyPrompt = {
        type: 'companion_talk',
        labelAr: `تحدّث مع ${GOOFY_COMPANION.shortAr} • Talk to Shalban`,
        cost: 0,
        canAfford: true,
      };
    }

    const interactKey = Boolean(actions?.interact);
    const hudInteract = hudQ.interact > 0;
    if (hudInteract) hudQ.interact = 0;
    const wantsInteract = (interactKey && !sim.lastInteractHeld) || hudInteract;
    sim.lastInteractHeld = interactKey;

    if (wantsInteract && nearbyPrompt) {
      if (nearbyPrompt.type === 'solar_piece' && !sim.solarPieceCollected) {
        sim.solarPieceCollected = true;
        setSolarPieceCollected(true);
        gameAudio.playPowerupChime();
        spawnParticleBurst(
          CAMPAIGN_MAP_LOCATIONS.solarPiecePos[0],
          CAMPAIGN_MAP_LOCATIONS.solarPiecePos[1] + 1.15,
          CAMPAIGN_MAP_LOCATIONS.solarPiecePos[2],
          22,
          '#fde047',
          6.8,
          0.15,
        );
        sim.points += 150;
        setGameState((prev) => ({...prev, score: prev.score + 150}));
        sim.toastAr = sim.corridorCleared
          ? '☀ حصلت على قطعة الطاقة الشمسية (+150)! ضعها الآن في آلية الباب بنهاية الممر!'
          : '☀ حصلت على قطعة الطاقة الشمسية (+150)! طهّر الـ40 زومبي بالممر ثم ضعها في آلية الباب!';
        sim.toastTimer = 4.6;
      } else if (
        nearbyPrompt.type === 'solar_mechanism' &&
        sim.solarPieceCollected &&
        sim.corridorCleared &&
        !sim.doorsOpen.door3
      ) {
        // Place Solar Power Piece into Door Mechanism -> Unlock door3 -> Smooth transition into Connected 2F Lounge!
        sim.solarDoorUnlocked = true;
        unlockDoorById('door3');
        sim.campaignSubStage = 'lounge';
        sim.campaignPhase = 'combat';
        sim.zombiesToSpawn = CAMPAIGN_LOUNGE_WAVE.totalZombies;
        sim.spawnTimer = 1.65;
        sim.hp = Math.min(maxHealth, sim.hp + 20);
        sim.points += 250;
        setGameState((prev) => ({...prev, score: prev.score + 300}));
        gameAudio.playPowerRestore();
        gameAudio.playDoorOpen();
        spawnParticleBurst(
          CAMPAIGN_MAP_LOCATIONS.solarMechanismPos[0],
          CAMPAIGN_MAP_LOCATIONS.solarMechanismPos[1] + 1.5,
          CAMPAIGN_MAP_LOCATIONS.solarMechanismPos[2],
          26,
          '#38bdf8',
          7.4,
          0.16,
        );
        spawnParticleBurst(-11.0, 5.4, 9.25, 18, '#fde047', 6.2, 0.14);
        sim.toastAr =
          '☀ تم تركيب قطعة الطاقة الشمسية وفُتحت صالة الطابق ٢ المتصلة (+250)! تقدم بحذر نحو درج المسرح!';
        sim.toastTimer = 5.0;
        tryTriggerCharacterBark('power_on');
      } else if (nearbyPrompt.type === 'companion_talk') {
        triggerGoofyStory();
      } else if (nearbyPrompt.type === 'window' && nearbyPrompt.windowId) {
        repairWindowById(nearbyPrompt.windowId);
      } else if (nearbyPrompt.type === 'power' && !sim.powerOn) {
        // ACTIVATE MAIN ELECTRICAL POWER!
        sim.powerOn = true;
        setPowerOn(true);
        setGameState((prev) => ({...prev, score: prev.score + 300}));
        gameAudio.playPowerRestore();
        window.setTimeout(() => {
          if (!simRef.current.ended) {
            gameAudio.playRoom6PowerUnlock();
          }
        }, 720);
        sim.lastNoise = {
          x: mapCfg.powerSwitch[0],
          y: mapCfg.powerSwitch[1] + 1.5,
          z: mapCfg.powerSwitch[2],
          time: sim.elapsedSec,
          radius: 26,
        };
        spawnParticleBurst(
          mapCfg.powerSwitch[0] + 0.5,
          mapCfg.powerSwitch[1] + 1.6,
          mapCfg.powerSwitch[2],
          24,
          '#22d3ee',
          8.0,
          0.16,
        );
        sim.toastAr =
          mapId === 'forest_manor'
            ? 'تم تفعيل الكهرباء! اشتغلت الأداة السحرية وفُتح قفل خزنة الطابق الثالث!'
            : 'تم تفعيل الكهرباء! اشتغلت الأداة السحرية وفُتح قفل باب الغرفة السادسة!';
        sim.toastTimer = 4.6;
        tryTriggerCharacterBark('power_on');
      } else if (nearbyPrompt.requiresPower) {
        gameAudio.playDoorLocked();
        sim.toastAr =
          gameMode === 'campaign'
            ? nearbyPrompt.type === 'door3'
              ? !sim.solarPieceCollected
                ? 'أحضر قطعة الطاقة الشمسية من الغرفة ٣ أولاً ☀!'
                : 'طهّر جميع الـ40 زومبي بالممر الطويل أولاً لتفعيل آلية الباب!'
              : 'اقضِ على جميع زومبي المنطقة الحالية لتُفتح البوابة تلقائياً!'
            : mapId === 'forest_manor'
              ? 'تحتاج إلى تفعيل التيار الكهربائي أولاً (الطابق الثاني)!'
              : 'تحتاج إلى تفعيل التيار الكهربائي أولاً (غرفة ٥)!';
        sim.toastTimer = 2.8;
      } else if (!nearbyPrompt.canAfford) {
        gameAudio.playDoorLocked();
        sim.toastAr =
          nearbyPrompt.type === 'upgrade_machine' &&
          (nearbyPrompt.upgradeLevel ?? 0) >= MAX_WEAPON_UPGRADES
            ? `وصل هذا السلاح للحد الأقصى من التطوير (${MAX_WEAPON_UPGRADES}/${MAX_WEAPON_UPGRADES})!`
            : nearbyPrompt.type === 'magic' &&
                sim.ownedPerks.length >= dSpec.maxMagicPerks
              ? `وصلت للحد الأقصى (${dSpec.maxMagicPerks}/${dSpec.maxMagicPerks}) من القدرات السحرية في هارد كور!`
              : `تحتاج إلى ${nearbyPrompt.cost.toLocaleString()} نقطة!`;
        sim.toastTimer = 2.4;
      } else if (nearbyPrompt.type === 'upgrade_machine') {
        const upWId = activeSlotObj.id;
        const curLv = sim.weaponUpgrades[upWId] ?? 0;
        if (curLv >= MAX_WEAPON_UPGRADES) {
          gameAudio.playErrorBuzz();
          sim.toastAr = `هذا السلاح وصل للحد الأقصى (${MAX_WEAPON_UPGRADES}/${MAX_WEAPON_UPGRADES})!`;
          sim.toastTimer = 2.4;
        } else {
          sim.points -= WEAPON_UPGRADE_COST;
          const nextLv = curLv + 1;
          sim.weaponUpgrades[upWId] = nextLv;
          setActiveUpgradeLevel(nextLv);
          // Refill upgraded weapon mag & reserve ammo to full!
          if (!WEAPONS[upWId].isMelee) {
            const upConc: ConcreteTier = isConcreteUpgradeableWeapon(upWId)
              ? (loadoutRef.current.customizations[upWId]?.concreteLevel ?? 0)
              : 0;
            const upMag = getEffectiveWeaponMagSize(upWId, upConc);
            activeSlotObj.ammo = upMag;
            activeSlotObj.reserve =
              upWId === 'groza'
                ? upMag * 8
                : upWId === 'mj3'
                  ? upMag * 5
                  : getInitialReserveAmmo(upWId);
            sim.reloadTimer = 0;
            sim.reloadStage = 0;
            syncMagHidden(false);
          }
          gameAudio.playWeaponUpgradeMachine(nextLv);
          const upColor = WEAPON_UPGRADE_COLORS[Math.min(6, nextLv)];
          if (mapCfg.upgradeMachine) {
            spawnParticleBurst(
              mapCfg.upgradeMachine[0],
              mapCfg.upgradeMachine[1] + 1.5,
              mapCfg.upgradeMachine[2],
              26,
              upColor,
              7.5,
              0.16,
            );
          }
          sim.toastAr = `⚡ تم تطوير ${WEAPONS[upWId].shortAr} إلى Lv.${nextLv}/${MAX_WEAPON_UPGRADES} (+50% قوة • ${WEAPON_UPGRADE_TIER_LABELS_AR[nextLv]})!`;
          sim.toastTimer = 4.4;
        }
      } else if (nearbyPrompt.type === 'magic') {
        if (sim.ownedPerks.length >= dSpec.maxMagicPerks) {
          gameAudio.playErrorBuzz();
          sim.toastAr = `القدرات السحرية محدودة بـ ${dSpec.maxMagicPerks} فقط في وضع هارد كور!`;
          sim.toastTimer = 2.4;
        } else {
        const unowned = MAGIC_PERK_IDS.filter(
          (p) => !sim.ownedPerks.includes(p),
        );
        if (unowned.length > 0) {
          sim.points -= magicCost;
          const granted = unowned[Math.floor(Math.random() * unowned.length)];
          sim.ownedPerks = [...sim.ownedPerks, granted];
          gameAudio.playMagicMachineActivate();

          if (granted === 'stealth') {
            sim.stealthActiveTimer = 7.0;
            sim.stealthCooldownTimer = 60.0;
          } else if (granted === 'blood_shield') {
            sim.maxShieldHp = 80;
            sim.shieldHp = 80;
            sim.thornCharges = 4;
            sim.thornRechargeTimer = 0;
          } else if (granted === 'self_revive') {
            sim.reviveReady = true;
          }

          spawnParticleBurst(
            sim.playerPos.x,
            sim.playerPos.y + 1.2,
            sim.playerPos.z,
            24,
            MAGIC_PERKS[granted].color,
            8,
            0.18,
          );
          sim.toastAr = `قدرة سحرية (${sim.ownedPerks.length}/${dSpec.maxMagicPerks}): ${MAGIC_PERKS[granted].nameAr}!`;
          sim.toastTimer = 4.2;
        }
        }
      } else if (nearbyPrompt.type === 'box') {
        sim.points -= boxCost;
        sim.boxPullsLeft -= 1;
        sim.mysteryRolling = true;
        sim.mysteryRollTimer = 1.9;
        sim.mysteryCycleTimer = 0.05;
        setMysteryRolling(true);
        gameAudio.playMysteryBoxPull();
        tryTriggerCharacterBark('box_pull');
      } else if (
        nearbyPrompt.type === 'wall_weapon' &&
        nearbyPrompt.wallWeaponId
      ) {
        const ww = mapCfg.wallWeapons.find(
          (w) => w.id === nearbyPrompt.wallWeaponId,
        );
        if (ww) {
          const wSpec = WEAPONS[ww.weaponId];
          const fullReserve = getInitialReserveAmmo(ww.weaponId);
          sim.points -= nearbyPrompt.cost;
          if (nearbyPrompt.wallAmmoOnly) {
            if (sim.slots[0].id === ww.weaponId) {
              sim.slots[0].ammo = wSpec.magSize;
              sim.slots[0].reserve = fullReserve;
            }
            if (sim.slots[1] && sim.slots[1].id === ww.weaponId) {
              sim.slots[1].ammo = wSpec.magSize;
              sim.slots[1].reserve = fullReserve;
            }
            sim.reloadTimer = 0;
            sim.reloadStage = 0;
            syncMagHidden(false);
            gameAudio.playWeaponPurchase();
            sim.toastAr = `تم شراء ذخيرة كاملة لـ ${wSpec.shortAr}!`;
            sim.toastTimer = 2.4;
          } else {
            if (sim.slots[1] === null) {
              sim.slots[1] = {
                id: ww.weaponId,
                ammo: wSpec.magSize,
                reserve: fullReserve,
              };
              sim.activeSlot = 1;
              syncEquippedWeaponVisuals(ww.weaponId, sim.slots[0].id);
            } else {
              sim.slots[sim.activeSlot] = {
                id: ww.weaponId,
                ammo: wSpec.magSize,
                reserve: fullReserve,
              };
              const slung = sim.slots[sim.activeSlot === 0 ? 1 : 0];
              syncEquippedWeaponVisuals(ww.weaponId, slung ? slung.id : null);
            }
            sim.reloadTimer = 0;
            sim.reloadStage = 0;
            sim.burstRemaining = 0;
            syncMagHidden(false);
            sim.touchAdsOn = false;
            gameAudio.playWeaponPurchase();
            triggerWeaponDraw(ww.weaponId);
            spawnParticleBurst(
              ww.position[0],
              ww.position[1],
              ww.position[2],
              14,
              '#f59e0b',
              5.0,
              0.12,
            );
            sim.toastAr = `تم شراء ${wSpec.nameAr} من الجدار!`;
            sim.toastTimer = 3.0;
          }
        }
      } else {
        const doorId = nearbyPrompt.type as DoorId;
        sim.points -= nearbyPrompt.cost;
        unlockDoorById(doorId);
        setGameState((prev) => ({...prev, score: prev.score + 200}));
        gameAudio.playDoorOpen();
        sim.lastNoise = {
          x: sim.playerPos.x,
          y: sim.playerPos.y + 1.2,
          z: sim.playerPos.z,
          time: sim.elapsedSec,
          radius: 18,
        };
        const foundDoor = mapCfg.doors.find((d) => d.id === doorId);
        sim.toastAr = `تم فتح ${foundDoor?.labelAr ?? doorId}!`;
        sim.toastTimer = 3.0;
      }
    }

    // ------------------------------------------------------------------
    // 6B. Collect & Expire Zombie Defeat Power-Up Drops (Max Ammo / Kaboom / 2x / Insta-Kill!)
    // ------------------------------------------------------------------
    if (powerupDropsRef.current.length > 0) {
      const dropsSnapshot = powerupDropsRef.current;
      for (let i = 0; i < dropsSnapshot.length; i++) {
        const drop = dropsSnapshot[i];
        const age = sim.elapsedSec - drop.spawnedAt;
        if (age >= drop.durationSec) {
          removePowerupDropById(drop.id);
          continue;
        }
        const horizD = Math.hypot(
          sim.playerPos.x - drop.position[0],
          sim.playerPos.z - drop.position[2],
        );
        const vertD = Math.abs(sim.playerPos.y + 0.85 - drop.position[1]);
        if (horizD < 1.85 && vertD < 1.85) {
          removePowerupDropById(drop.id);
          gameAudio.playPowerupPickup(drop.kind);
          spawnParticleBurst(
            drop.position[0],
            drop.position[1],
            drop.position[2],
            22,
            POWERUP_DROP_META[drop.kind].glow,
            7.5,
            0.16,
          );

          if (drop.kind === 'max_ammo') {
            // Refill full mag + full reserve for BOTH weapon slots + full grenades!
            const s0 = sim.slots[0];
            if (!WEAPONS[s0.id].isMelee) {
              const m0 = getEffectiveWeaponMagSize(
                s0.id,
                isConcreteUpgradeableWeapon(s0.id)
                  ? (loadoutRef.current.customizations[s0.id]?.concreteLevel ?? 0)
                  : 0,
              );
              s0.ammo = m0;
              s0.reserve =
                s0.id === 'groza'
                  ? m0 * 8
                  : s0.id === 'mj3'
                    ? m0 * 5
                    : getInitialReserveAmmo(s0.id);
            }
            const s1 = sim.slots[1];
            if (s1 && !WEAPONS[s1.id].isMelee) {
              const m1 = getEffectiveWeaponMagSize(
                s1.id,
                isConcreteUpgradeableWeapon(s1.id)
                  ? (loadoutRef.current.customizations[s1.id]?.concreteLevel ?? 0)
                  : 0,
              );
              s1.ammo = m1;
              s1.reserve =
                s1.id === 'groza'
                  ? m1 * 8
                  : s1.id === 'mj3'
                    ? m1 * 5
                    : getInitialReserveAmmo(s1.id);
            }
            sim.grenades = MAX_GRENADES;
            sim.reloadTimer = 0;
            sim.reloadStage = 0;
            syncMagHidden(false);
            sim.toastAr = 'ذخيرة كاملة (MAX AMMO)! تم شحن جميع الأسلحة والقنابل!';
            sim.toastTimer = 3.2;
          } else if (drop.kind === 'double_points') {
            sim.doublePointsTimer = 30.0;
            sim.toastAr = 'مضاعفة النقاط ×2 مفعّلة لمدة 30 ثانية!';
            sim.toastTimer = 3.2;
          } else if (drop.kind === 'insta_kill') {
            sim.instaKillTimer = 30.0;
            sim.toastAr = 'ضربة قاضية (INSTA-KILL)! طلقة واحدة تقضي على أي عدو لمدة 30ث!';
            sim.toastTimer = 3.4;
          } else if (drop.kind === 'kaboom') {
            sim.kaboomFlash = 1.0;
            sim.camShake = 1.4;
            const kaboomIds: number[] = [];
            zombiesMapRef.current.forEach((_zt, zid) => kaboomIds.push(zid));
            kaboomIds.forEach((zid) => {
              const zt = zombiesMapRef.current.get(zid);
              if (!zt) return;
              const zp =
                zt.body && isBodyAlive(zt.body)
                  ? zt.body.translation()
                  : {
                      x: zt.spec.windowInnerPos[0],
                      y: zt.spec.windowInnerPos[1],
                      z: zt.spec.windowInnerPos[2],
                    };
              spawnParticleBurst(zp.x, zp.y + 1.1, zp.z, 16, '#f59e0b', 9.0, 0.18);
              eliminateZombie(zid, 0, 14, 0, 'torso', true, true);
            });
            const kBonus = sim.doublePointsTimer > 0 ? 800 : 400;
            sim.points += kBonus;
            setGameState((prev) => ({...prev, score: prev.score + kBonus}));
            sim.toastAr = `انفجار شامل (KABOOM!) — تم القضاء على جميع الأعداء! (+${kBonus})`;
            sim.toastTimer = 3.8;
          }
        }
      }
    }

    // ------------------------------------------------------------------
    // 7. STRUCTURED CAMPAIGN STAGE PROGRESSION OR INFINITE WAVE SPAWNER
    //    (Disabled in Sezar Arena — zombies spawn strictly on demand!)
    // ------------------------------------------------------------------
    const activeCount = zombiesMapRef.current.size;
    if (isArenaMode) {
      // On-demand sandbox arena: never auto-spawns waves!
    } else if (gameMode === 'campaign') {
      const activeStageCfg =
        sim.campaignStage === 1 && sim.campaignSubStage === 'lounge'
          ? CAMPAIGN_LOUNGE_WAVE
          : CAMPAIGN_STAGES[sim.campaignStage];

      if (sim.campaignPhase === 'combat') {
        if (sim.zombiesToSpawn > 0) {
          sim.spawnTimer -= dt;
          if (sim.spawnTimer <= 0 && activeCount < activeStageCfg.maxConcurrent) {
            spawnZombieFromWindow();
            sim.zombiesToSpawn -= 1;
            sim.spawnTimer = activeStageCfg.spawnIntervalSec * dSpec.spawnRateMult;
          }
        } else if (activeCount === 0) {
          if (sim.campaignStage === 1 && sim.campaignSubStage === 'corridor') {
            // 40-Zombie Long Corridor Cleared -> Guide player to place Solar Power Piece into door3 mechanism!
            sim.corridorCleared = true;
            sim.campaignPhase = 'transition';
            sim.campaignTransitionTimer = 9999; // Waits cleanly for player to place the Solar Power Piece!
            sim.hp = Math.min(maxHealth, sim.hp + 25);
            sim.medkits = Math.min(4, sim.medkits + 1);
            sim.points += 250;
            gameAudio.playLevelUpStinger();
            tryTriggerCharacterBark('horde_clear');
            sim.toastAr = sim.solarPieceCollected
              ? 'تم تطهير الـ40 زومبي! ضع قطعة الطاقة الشمسية ☀ في آلية الباب لفتح صالة الطابق ٢!'
              : 'تم تطهير الـ40 زومبي! التقط قطعة الطاقة الشمسية ☀ من الغرفة ٣ وضعها في آلية الباب!';
            sim.toastTimer = 5.6;
            setGameState((prev) => ({...prev, score: prev.score + 300}));
          } else if (sim.campaignStage === 1 && sim.campaignSubStage === 'lounge') {
            // Connected 2F Upper Lounge Cleared -> Open Grand Staircase Gate into the Massive Theater!
            // (💎 Premium Dual Pistols reward is strictly reserved for final Campaign completion!)
            unlockDoorById('door1');
            sim.campaignPhase = 'transition';
            sim.campaignTransitionTimer = 10.0;
            sim.hp = Math.min(maxHealth, sim.hp + 30);
            sim.points += 300;
            gameAudio.playLevelUpStinger();
            gameAudio.playDoorOpen();
            tryTriggerCharacterBark('horde_clear');
            sim.toastAr =
              'تم تطهير صالة الطابق ٢! فُتحت بوابة درج المسرح الكبير (+300 نقطة) — انزل إلى القاعة!';
            sim.toastTimer = 5.2;
            setGameState((prev) => ({...prev, score: prev.score + 400}));
          } else if (sim.campaignStage === 2) {
            // Stage 2 (Massive Theater) Cleared -> Open Grand Rose Garden Archway for the Final Hardest Stage!
            unlockDoorById('door2');
            sim.campaignPhase = 'transition';
            sim.campaignTransitionTimer = 10.0;
            sim.hp = Math.min(maxHealth, sim.hp + 40);
            sim.medkits = Math.min(4, sim.medkits + 1);
            sim.grenades = Math.min(MAX_GRENADES, sim.grenades + 1);
            sim.points += 400;
            replenishExplosives();
            gameAudio.playLevelUpStinger();
            gameAudio.playDoorOpen();
            tryTriggerCharacterBark('horde_clear');
            sim.toastAr =
              'تم تطهير المسرح الكبير! فُتحت بوابة حديقة الورود (+400 نقطة وإسعاف) — المعركة النهائية لإنقاذ سيسي بالخارج!';
            sim.toastTimer = 5.4;
            setGameState((prev) => ({...prev, score: prev.score + 600}));
          } else if (!sim.endingCutsceneStarted) {
            // Stage 3 (Outdoor Rose Garden) Final Zombies Defeated -> Launch Final Ending Cutscene with Sisi & "يتبع"!
            sim.campaignPhase = 'complete';
            sim.endingCutsceneStarted = true;
            sim.endingCutsceneActive = true;
            sim.endingCutsceneElapsed = 0;
            sim.endingCutsceneStep = -1;
            sim.endingCutsceneGiveFxDone = false;
            sim.hudTimer = 1.0;
            setInCutscene(true);
            gameAudio.playLevelUpStinger();
          }
        }
      } else if (sim.campaignPhase === 'transition') {
        if (sim.campaignStage === 1 && sim.campaignSubStage === 'corridor') {
          // Wait smoothly for player to collect & place the Solar Power Piece at door3 mechanism!
        } else {
          sim.campaignTransitionTimer -= dt;
          const enteredNextArea =
            sim.campaignStage === 1
              ? sim.playerPos.y < 2.4 && sim.playerPos.z < 5.6
              : sim.playerPos.z < -18.4;
          if (enteredNextArea || sim.campaignTransitionTimer <= 0) {
            const nextStage = (sim.campaignStage + 1) as 2 | 3;
            const nextCfg = CAMPAIGN_STAGES[nextStage];
            sim.campaignStage = nextStage;
            sim.campaignSubStage = nextStage === 2 ? 'theater' : 'garden';
            sim.campaignPhase = 'combat';
            sim.wave = nextStage;
            sim.zombiesToSpawn = nextCfg.totalZombies;
            sim.spawnTimer = 0.85;
            sim.toastAr = `${nextCfg.nameAr} — ${nextCfg.difficultyAr}!`;
            sim.toastTimer = 4.8;
            tryTriggerCharacterBark('wave_start');
            setGameState((prev) => ({...prev, level: nextStage}));
          }
        }
      }
    } else if (sim.waveBreakTimer > 0) {
      sim.waveBreakTimer -= dt;
      if (sim.waveBreakTimer <= 0) {
        sim.zombiesToSpawn = 6 + sim.wave * 3;
        sim.spawnTimer = 0.45;
        sim.toastAr = `بدأت الموجة ${sim.wave} ∞ — استعد للهجوم!`;
        sim.toastTimer = 2.5;
        tryTriggerCharacterBark('wave_start');
      }
    } else if (sim.zombiesToSpawn > 0) {
      sim.spawnTimer -= dt;
      const maxConcurrent = Math.min(
        isHardcore ? 16 : 14,
        (isHardcore ? 6 : 5) + Math.floor(sim.wave * 1.5),
      );
      if (sim.spawnTimer <= 0 && activeCount < maxConcurrent) {
        spawnZombieFromWindow();
        sim.zombiesToSpawn -= 1;
        sim.spawnTimer = Math.max(
          0.38,
          (1.95 - sim.wave * 0.14) * dSpec.spawnRateMult,
        );
      }
    } else if (activeCount === 0) {
      sim.wave += 1;
      sim.hp = Math.min(maxHealth, sim.hp + 25);
      sim.waveBreakTimer = 3.0;
      if (sim.wave % 2 === 0) {
        if (sim.grenades < MAX_GRENADES) {
          sim.grenades = Math.min(MAX_GRENADES, sim.grenades + 1);
        }
        if (sim.medkits < 4) {
          sim.medkits = Math.min(4, sim.medkits + 1);
        }
      }
      if (sim.wave % 3 === 0) {
        replenishExplosives();
      }
      const waveBonus = 250 + sim.wave * 40;
      sim.points += 150;
      gameAudio.playLevelUpStinger();
      sim.toastAr = `موجة مكتملة! +25 صحة و+150 نقطة — الموجة ${sim.wave}...`;
      sim.toastTimer = 2.8;
      tryTriggerCharacterBark('horde_clear');
      setGameState((prev) => ({
        ...prev,
        level: sim.wave,
        score: prev.score + waveBonus,
      }));
    }

    // ------------------------------------------------------------------
    // 8. Zombie 20-Behavior AI (Zero-GC Pools + Smooth Steering & Elevation Flow):
    //    Window Grab/Cling/Slip/Fall/Reclimb/Crawl, Crowding, Sound Investigation,
    //    Warning Roar, Rush, Wall Bracing, Prop Shoving, Low Crouch & Spider Climbing!
    // ------------------------------------------------------------------
    sim.frameTick = (sim.frameTick + 1) & 0x7fffffff;
    const pFloor = getFloorForY(sim.playerPos.y, mapId);
    const pZone = getZoneForPoint(
      sim.playerPos.x,
      sim.playerPos.y,
      sim.playerPos.z,
      mapId,
    );
    const zombieSpeedMult = extraAssist && !isHardcore ? 0.84 : 1.0;
    const smartAI = Boolean(dSpec.smartZombieAI);
    const playerInvisible = sim.stealthActiveTimer > 0;
    const mindControlActive = sim.mindControlTimer > 0;

    // Reset pre-allocated scratch buffers (zero heap allocations per frame!)
    _thornKillPool.length = 0;
    _mcKillPool.length = 0;
    _mcKilledSet.clear();
    _indoorPosPool.length = 0;
    for (const k in _windowSillOwner) delete _windowSillOwner[k];
    for (const k in _windowQueueCounts) delete _windowQueueCounts[k];

    const thornEliminations = _thornKillPool;
    const mindControlKills = _mcKillPool;
    const mindControlKilledIds = _mcKilledSet;
    const activeWindowSillOwner = _windowSillOwner;
    const windowQueueCounts = _windowQueueCounts;
    const indoorPositions = _indoorPosPool;

    // Pre-pass for #15 (Window & Corridor Crowding): track active window climber & neighbor positions
    zombiesMapRef.current.forEach((zt, zid) => {
      if (!zt.body || !isBodyAlive(zt.body)) return;
      if (zt.anim.climbProgress < 1 && zt.approachProgress >= 1) {
        windowQueueCounts[zt.spec.windowId] =
          (windowQueueCounts[zt.spec.windowId] ?? 0) + 1;
        if (
          activeWindowSillOwner[zt.spec.windowId] === undefined &&
          zt.anim.windowPhase !== 'window_fall' &&
          zt.anim.windowPhase !== 'window_duck_crawl'
        ) {
          activeWindowSillOwner[zt.spec.windowId] = zid;
        }
      } else if (zt.anim.climbProgress >= 1) {
        const zp = zt.body.translation();
        indoorPositions.push({id: zid, x: zp.x, y: zp.y, z: zp.z});
      }
    });

    zombiesMapRef.current.forEach((zt, zid) => {
      if (!zt.body || !isBodyAlive(zt.body)) return;

      // Per-zombie behavioral cooldowns
      zt.windowDuckCd = Math.max(0, zt.windowDuckCd - dt);
      zt.roarCooldown = Math.max(0, zt.roarCooldown - dt);
      zt.shoveCooldown = Math.max(0, zt.shoveCooldown - dt);
      zt.legInjuredTimer = Math.max(0, zt.legInjuredTimer - dt);
      if (zt.hitSlowTimer > 0) {
        zt.hitSlowTimer = Math.max(0, zt.hitSlowTimer - dt);
        if (zt.hitSlowTimer <= 0) {
          zt.hitSlowFactor = 1.0;
        }
      }
      zt.anim.blastRecoilTimer = Math.max(0, zt.anim.blastRecoilTimer - dt);
      zt.anim.shoveTimer = Math.max(0, zt.anim.shoveTimer - dt);
      zt.anim.roarTimer = Math.max(0, zt.anim.roarTimer - dt);
      zt.anim.investigateTimer = Math.max(0, zt.anim.investigateTimer - dt);

      // Phase 0: Visible Approach across the Foggy Exterior Yard BEFORE reaching the window!
      if (zt.approachProgress < 1) {
        zt.anim.tearingBoard = false;
        zt.anim.windowPhase = 'none';
        zt.anim.duckFactor = Math.max(0, zt.anim.duckFactor - dt * 0.85);
        const [yx, yy, yz] = zt.spec.yardPos;
        const [ox, oy, oz] = zt.spec.windowOuterPos;
        const yardDist = Math.max(1.5, Math.hypot(ox - yx, oz - yz));
        const legSlow =
          zt.anim.detached.leftLeg || zt.anim.detached.rightLeg ? 0.55 : 1.0;
        const duckSlow = zt.anim.duckFactor > 0.2 ? 0.58 : 1.0;
        const walkRate = (zt.spec.speed * 0.74 * legSlow * duckSlow) / yardDist;
        zt.approachProgress = Math.min(1, zt.approachProgress + dt * walkRate);
        zt.anim.moveSpeedRatio = 0.74 * legSlow * duckSlow;
        // Slight lateral lane offset so approaching zombies don't stack identically (#15)
        const latCos = Math.cos(zt.spec.windowRotY);
        const latSin = Math.sin(zt.spec.windowRotY);
        const latShift = zt.windowLateralOffset * (1 - zt.approachProgress * 0.65);
        const ax =
          THREE.MathUtils.lerp(yx, ox, zt.approachProgress) + latCos * latShift;
        const ay = THREE.MathUtils.lerp(yy, oy, zt.approachProgress);
        const az =
          THREE.MathUtils.lerp(yz, oz, zt.approachProgress) - latSin * latShift;
        zt.body.setTranslation(toVec3({x: ax, y: ay, z: az}), true);
        zt.body.setLinvel(toVec3({x: 0, y: 0, z: 0}), true);
        zt.rotY = zt.spec.windowRotY;
        if (zt.group) zt.group.rotation.y = zt.rotY;
        return;
      }

      // Phase 1: Detailed Window-Edge Interactions (#1 Grab, #2 Cling, #3 Slip, #4 Fall, #5 Reclimb Jump, #6 Duck/Crawl, #15 Crowding)!
      if (zt.anim.climbProgress < 1) {
        const boardsLeft = windowBoardsRef.current[zt.spec.windowId] ?? 0;
        const [ox, oy, oz] = zt.spec.windowOuterPos;
        const [ix, iy, iz] = zt.spec.windowInnerPos;
        const baseFloorY = Math.min(oy, iy);
        const sillX = (ox + ix) * 0.5;
        const sillZ = (oz + iz) * 0.5;
        const latCos = Math.cos(zt.spec.windowRotY);
        const latSin = Math.sin(zt.spec.windowRotY);
        const queueCount = windowQueueCounts[zt.spec.windowId] ?? 1;
        const isPrimarySillOwner =
          activeWindowSillOwner[zt.spec.windowId] === undefined ||
          activeWindowSillOwner[zt.spec.windowId] === zid;

        // #6 Active Duck & Crawl underneath the concrete window sill to dodge incoming gunfire!
        if (zt.anim.windowPhase === 'window_duck_crawl') {
          zt.anim.tearingBoard = false;
          zt.anim.duckFactor = 1.0;
          zt.anim.windowActionTimer += dt;
          zt.windowTimer -= dt;
          const sway = Math.sin(zt.anim.windowActionTimer * 3.0) * 0.65;
          const wx = ox + latCos * sway;
          const wz = oz - latSin * sway;
          zt.body.setTranslation(toVec3({x: wx, y: baseFloorY, z: wz}), true);
          zt.body.setLinvel(toVec3({x: 0, y: 0, z: 0}), true);
          zt.rotY = zt.spec.windowRotY;
          if (zt.group) zt.group.rotation.y = zt.rotY;
          if (zt.windowTimer <= 0) {
            zt.anim.duckFactor = 0;
            zt.anim.windowPhase = boardsLeft > 0 ? 'tear_boards' : 'one_hand_grab';
            zt.anim.windowActionTimer = 0;
            zt.windowTimer = 0.85;
          }
          return;
        }

        // Boards still nailed up -> tear planks (with crowding jostle if multiple zombies at same window!)
        if (zt.anim.climbProgress === 0 && boardsLeft > 0) {
          zt.anim.tearingBoard = true;
          zt.anim.windowPhase = 'tear_boards';
          zt.anim.crowdJostle = queueCount > 1 ? 0.9 : 0;
          const spreadLat = isPrimarySillOwner ? 0 : zt.windowLateralOffset;
          const backPad = isPrimarySillOwner ? 0 : 0.48;
          const outDirX = ox - sillX;
          const outDirZ = oz - sillZ;
          const outLen = Math.hypot(outDirX, outDirZ) || 1;
          const bx = ox + latCos * spreadLat + (outDirX / outLen) * backPad;
          const bz = oz - latSin * spreadLat + (outDirZ / outLen) * backPad;
          zt.body.setTranslation(toVec3({x: bx, y: oy, z: bz}), true);
          zt.body.setLinvel(toVec3({x: 0, y: 0, z: 0}), true);
          zt.rotY = zt.spec.windowRotY;
          if (zt.group) zt.group.rotation.y = zt.rotY;

          if (isPrimarySillOwner) {
            zt.tearTimer -= dt;
            if (zt.tearTimer <= 0) {
              zt.tearTimer =
                (zt.spec.archetype === 'brute' ? 1.85 : 2.6) *
                (smartAI ? 0.72 : 1.0);
              tearWindowBoard(zt.spec.windowId);
              gameAudio.playFootstepWood();
              if (sim.globalZombieVoiceCooldown <= 0) {
                gameAudio.playZombieApproachRandom();
                sim.globalZombieVoiceCooldown = 1.25;
              }
              spawnParticleBurst(ox, oy + 1.45, oz, 6, '#92400e', 4.0, 0.1);
            }
          }
          return;
        }

        zt.anim.tearingBoard = false;

        // #15 Crowding Queue outside an open window while another zombie occupies the sill!
        if (!isPrimarySillOwner && zt.anim.windowPhase !== 'vault_in') {
          zt.anim.windowPhase = 'none';
          zt.anim.crowdJostle = 1.0;
          zt.anim.grabReach = 0.72;
          zt.anim.moveSpeedRatio = 0.45;
          const outDirX = ox - sillX;
          const outDirZ = oz - sillZ;
          const outLen = Math.hypot(outDirX, outDirZ) || 1;
          const jostleX =
            Math.sin(tClock * 3.8 + zid * 1.7) * 0.2 + zt.windowLateralOffset * 0.85;
          const qx = ox + latCos * jostleX + (outDirX / outLen) * 0.72;
          const qz = oz - latSin * jostleX + (outDirZ / outLen) * 0.72;
          zt.body.setTranslation(toVec3({x: qx, y: baseFloorY, z: qz}), true);
          zt.body.setLinvel(toVec3({x: 0, y: 0, z: 0}), true);
          zt.rotY = zt.spec.windowRotY;
          if (zt.group) zt.group.rotation.y = zt.rotY;
          return;
        }

        zt.anim.crowdJostle = queueCount > 1 ? 0.65 : 0;

        // Spiders vault briskly through open windows straight into floor/wall/ceiling hunting!
        if (zt.spec.archetype === 'spider') {
          zt.anim.windowPhase = 'vault_in';
        } else if (
          zt.anim.windowPhase === 'none' ||
          zt.anim.windowPhase === 'tear_boards'
        ) {
          // Initialize humanoid window-ledge breach choreography at #1 One-Hand Grab
          zt.anim.windowPhase = 'one_hand_grab';
          zt.anim.windowHandSide = Math.random() < 0.5 ? -1 : 1;
          zt.anim.windowActionTimer = 0;
          zt.windowTimer = zt.spec.archetype === 'runner' ? 0.65 : 0.92;
        }

        zt.anim.windowActionTimer += dt;
        const wp = zt.anim.windowPhase;

        if (wp === 'one_hand_grab') {
          // #1 One-hand ledge grab & haul-up attempt
          zt.windowTimer -= dt;
          const pullFrac = Math.min(1, zt.anim.windowActionTimer / 0.85);
          const gx = THREE.MathUtils.lerp(ox, sillX, 0.35 + pullFrac * 0.15);
          const gz = THREE.MathUtils.lerp(oz, sillZ, 0.35 + pullFrac * 0.15);
          zt.body.setTranslation(toVec3({x: gx, y: baseFloorY, z: gz}), true);
          zt.body.setLinvel(toVec3({x: 0, y: 0, z: 0}), true);
          zt.rotY = zt.spec.windowRotY;
          if (zt.group) zt.group.rotation.y = zt.rotY;

          if (zt.windowTimer <= 0) {
            // Advance to #2 Two-Hand Cling on window frame!
            zt.anim.windowPhase = 'two_hand_cling';
            zt.anim.windowActionTimer = 0;
            zt.windowTimer = zt.spec.archetype === 'runner' ? 0.72 : 1.05;
            gameAudio.playZombieWindowCling();
            if (sim.globalZombieVoiceCooldown <= 0) {
              gameAudio.playZombieApproachRandom();
              sim.globalZombieVoiceCooldown = 1.25;
            }
          }
          return;
        }

        if (wp === 'two_hand_cling') {
          // #2 Two-hand cling on frame, trembling & pushing head inward!
          zt.windowTimer -= dt;
          const cx = THREE.MathUtils.lerp(ox, sillX, 0.58);
          const cz = THREE.MathUtils.lerp(oz, sillZ, 0.58);
          zt.body.setTranslation(toVec3({x: cx, y: baseFloorY + 0.08, z: cz}), true);
          zt.body.setLinvel(toVec3({x: 0, y: 0, z: 0}), true);
          zt.rotY = zt.spec.windowRotY;
          if (zt.group) zt.group.rotation.y = zt.rotY;

          if (zt.windowTimer <= 0) {
            // #3 Probabilistic grip failure (much lower in Hardcore smart AI!)
            const slipChance =
              zt.windowFallCount < 2
                ? smartAI
                  ? 0.12
                  : zt.spec.archetype === 'brute'
                    ? 0.25
                    : 0.42
                : 0;
            if (Math.random() < slipChance) {
              zt.anim.windowPhase = 'grip_slip';
              zt.anim.windowActionTimer = 0;
              zt.windowTimer = 0.58;
              gameAudio.playZombieGripSlip();
              spawnParticleBurst(sillX, baseFloorY + 0.98, sillZ, 5, '#94a3b8', 2.8, 0.07);
            } else {
              zt.anim.windowPhase = 'vault_in';
              zt.anim.windowActionTimer = 0;
            }
          }
          return;
        }

        if (wp === 'grip_slip') {
          // #3 Hand slips off sill -> reels & staggers backward!
          zt.windowTimer -= dt;
          const slipT = Math.min(1, zt.anim.windowActionTimer / 0.58);
          const sx = THREE.MathUtils.lerp(sillX, ox, 0.45 + slipT * 0.55);
          const sz = THREE.MathUtils.lerp(sillZ, oz, 0.45 + slipT * 0.55);
          zt.body.setTranslation(toVec3({x: sx, y: baseFloorY, z: sz}), true);
          zt.body.setLinvel(toVec3({x: 0, y: 0, z: 0}), true);
          zt.rotY = zt.spec.windowRotY;
          if (zt.group) zt.group.rotation.y = zt.rotY;

          if (zt.windowTimer <= 0) {
            if (Math.random() < 0.68) {
              // #4 Full drop & fall onto outer ground with impact thud!
              zt.anim.windowPhase = 'window_fall';
              zt.anim.windowActionTimer = 0;
              zt.windowTimer = 1.05;
              zt.windowFallCount += 1;
              zt.fallThudPlayed = false;
            } else {
              // Recovers footing and tries #1 grab again
              zt.anim.windowPhase = 'one_hand_grab';
              zt.anim.windowActionTimer = 0;
              zt.windowTimer = 0.72;
            }
          }
          return;
        }

        if (wp === 'window_fall') {
          // #4 Falls back & slams onto the exterior ground with clear thud + dust!
          zt.windowTimer -= dt;
          const outDirX = ox - sillX;
          const outDirZ = oz - sillZ;
          const outLen = Math.hypot(outDirX, outDirZ) || 1;
          const dropT = Math.min(1, zt.anim.windowActionTimer * 2.2);
          const fx = ox + (outDirX / outLen) * (0.45 * dropT);
          const fz = oz + (outDirZ / outLen) * (0.45 * dropT);
          zt.body.setTranslation(toVec3({x: fx, y: baseFloorY, z: fz}), true);
          zt.body.setLinvel(toVec3({x: 0, y: 0, z: 0}), true);
          zt.rotY = zt.spec.windowRotY;
          if (zt.group) zt.group.rotation.y = zt.rotY;

          if (!zt.fallThudPlayed && zt.anim.windowActionTimer >= 0.24) {
            zt.fallThudPlayed = true;
            gameAudio.playZombieFallThud();
            spawnParticleBurst(fx, baseFloorY + 0.15, fz, 8, '#64748b', 3.4, 0.11);
          }
          if (zt.windowTimer <= 0) {
            // #5 Still alive after falling -> attempts reclimb jump back onto the window!
            zt.anim.windowPhase = 'reclimb_jump';
            zt.anim.windowActionTimer = 0;
            zt.windowTimer = 0.76;
          }
          return;
        }

        if (wp === 'reclimb_jump') {
          // #5 Coils and leaps back up toward the window sill!
          zt.windowTimer -= dt;
          const jp = Math.min(1, zt.anim.windowActionTimer / 0.76);
          const jx = THREE.MathUtils.lerp(ox, sillX, jp * 0.55);
          const jz = THREE.MathUtils.lerp(oz, sillZ, jp * 0.55);
          zt.body.setTranslation(toVec3({x: jx, y: baseFloorY, z: jz}), true);
          zt.body.setLinvel(toVec3({x: 0, y: 0, z: 0}), true);
          zt.rotY = zt.spec.windowRotY;
          if (zt.group) zt.group.rotation.y = zt.rotY;

          if (zt.windowTimer <= 0) {
            zt.anim.windowPhase = 'vault_in';
            zt.anim.windowActionTimer = 0;
          }
          return;
        }

        // Spiders vault briskly through open windows straight into hunting/wall-climbing!
        if (zt.spec.archetype === 'spider' && zt.anim.windowPhase !== 'vault_in') {
          zt.anim.windowPhase = 'vault_in';
          zt.anim.windowActionTimer = 0;
        }
        // Final vault_in over the window sill into the facility!
        zt.anim.windowPhase = 'vault_in';
        const climbRate =
          (zt.spec.archetype === 'spider'
            ? 1.45
            : zt.spec.archetype === 'runner'
              ? 0.98
              : zt.spec.archetype === 'brute'
                ? 0.52
                : 0.74) * (smartAI ? 1.24 : 1.0);
        zt.anim.climbProgress = Math.min(
          1,
          zt.anim.climbProgress + dt * climbRate,
        );
        const p = zt.anim.climbProgress;
        const cx = THREE.MathUtils.lerp(ox, ix, p);
        const cz = THREE.MathUtils.lerp(oz, iz, p);
        const cy = baseFloorY + Math.sin(p * Math.PI) * 0.92;

        zt.body.setTranslation(toVec3({x: cx, y: cy, z: cz}), true);
        zt.body.setLinvel(toVec3({x: 0, y: 0, z: 0}), true);
        zt.rotY = zt.spec.windowRotY;
        if (zt.group) zt.group.rotation.y = zt.rotY;

        if (p >= 0.45 && !zt.splinterEmitted) {
          zt.splinterEmitted = true;
          spawnParticleBurst(cx, baseFloorY + 1.35, cz, 7, '#92400e', 4.0, 0.1);
        }
        if (p >= 1) {
          zt.anim.windowPhase = 'none';
          zt.anim.duckFactor = 0;
          zt.anim.lowerHitReact = 0.65;
          zt.hitSlowTimer = 0.35;
          zt.hitSlowFactor = 0.4;
          gameAudio.playZombieFallThud();
          spawnParticleBurst(cx, baseFloorY + 0.12, cz, 6, '#64748b', 2.8, 0.1);
        }
        return;
      }

      zt.anim.tearingBoard = false;
      zt.anim.windowPhase = 'none';
      zt.anim.duckFactor = 0;
      zt.anim.mindControlled = mindControlActive;

      const zp = zt.body.translation();
      const zFloor = getFloorForY(zp.y, mapId);
      const zZone = getZoneForPoint(zp.x, zp.y, zp.z, mapId);

      // ==================================================================
      // SPIDER WALL & CEILING CLIMBING BEHAVIOR (Floors <-> Walls <-> Ceilings!)
      // Smoothly aligns 3D orientation to exact surface normal across rooms,
      // corridors, massive theater & outdoor rose garden walls without sticking!
      // ==================================================================
      if (zt.spec.archetype === 'spider') {
        const enc = getSpiderEnclosure(zp.x, zp.y, zp.z, mapId);
        const huntTargetX = mindControlActive
          ? zp.x + Math.sin(tClock * 1.3 + zid) * 4.5
          : playerInvisible
            ? zp.x + Math.sin(tClock * 0.9 + zid) * 5.0
            : sim.playerPos.x;
        const huntTargetY = mindControlActive || playerInvisible ? enc.floorY : sim.playerPos.y;
        const huntTargetZ = mindControlActive
          ? zp.z + Math.cos(tClock * 1.3 + zid) * 4.5
          : playerInvisible
            ? zp.z + Math.cos(tClock * 0.9 + zid) * 5.0
            : sim.playerPos.z;

        const targetInsideEnc =
          Math.abs(huntTargetY - enc.floorY) < 2.2 &&
          huntTargetX >= enc.minX - 0.8 &&
          huntTargetX <= enc.maxX + 0.8 &&
          huntTargetZ >= enc.minZ - 0.8 &&
          huntTargetZ <= enc.maxZ + 0.8;

        const alignSpiderGroup = () => {
          zt.spiderCurNormal.lerp(zt.spiderNormal, Math.min(1, dt * 11)).normalize();
          _spiderUp.copy(zt.spiderCurNormal);
          // Project forward direction tangent to surface normal -> local -Z forward => local +Z back = -forward
          _spiderBack.copy(zt.spiderForward).multiplyScalar(-1);
          const dotBack = _spiderBack.dot(_spiderUp);
          _spiderBack.addScaledVector(_spiderUp, -dotBack);
          if (_spiderBack.lengthSq() < 1e-4) {
            _spiderBack.set(0, 0, 1);
            const d2 = _spiderBack.dot(_spiderUp);
            _spiderBack.addScaledVector(_spiderUp, -d2);
            if (_spiderBack.lengthSq() < 1e-4) _spiderBack.set(1, 0, 0);
          }
          _spiderBack.normalize();
          _spiderRight.crossVectors(_spiderUp, _spiderBack).normalize();
          _spiderBack.crossVectors(_spiderRight, _spiderUp).normalize();
          _spiderBasis.makeBasis(_spiderRight, _spiderUp, _spiderBack);
          _spiderQuat.setFromRotationMatrix(_spiderBasis);
          if (zt.group) {
            zt.group.quaternion.slerp(_spiderQuat, Math.min(1, dt * 12));
          }
        };

        zt.spiderClimbTimer = Math.max(0, zt.spiderClimbTimer - dt);

        if (zt.spiderSurface === 'wall') {
          zt.anim.isWallClimbing = true;
          const spd = zt.spec.speed * zombieSpeedMult * (zt.hitSlowTimer > 0 ? zt.hitSlowFactor : 1.0) * 0.92;
          const axis = zt.spiderWallAxis ?? 'minX';
          let moveX = 0;
          let moveY = 0;
          let moveZ = 0;
          const climbYGoal =
            enc.ceilY !== null
              ? enc.ceilY - 0.1
              : Math.min(enc.wallTopY - 0.18, 2.35 + Math.sin(tClock * 1.4 + zid) * 0.45);

          const horizDistToTarget = Math.hypot(
            huntTargetX - zt.spiderPos.x,
            huntTargetZ - zt.spiderPos.z,
          );

          // Move horizontally along the wall toward the target while climbing upward!
          if (axis === 'minX' || axis === 'maxX') {
            const dzGoal = huntTargetZ - zt.spiderPos.z;
            const dyGoal = climbYGoal - zt.spiderPos.y;
            const mag = Math.hypot(dzGoal, dyGoal) || 1;
            moveZ = (dzGoal / mag) * spd;
            moveY = (dyGoal / mag) * spd;
            zt.spiderPos.x = axis === 'minX' ? enc.minX + 0.05 : enc.maxX - 0.05;
            zt.spiderPos.z = THREE.MathUtils.clamp(
              zt.spiderPos.z + moveZ * dt,
              enc.minZ + 0.48,
              enc.maxZ - 0.48,
            );
            zt.spiderPos.y = THREE.MathUtils.clamp(
              zt.spiderPos.y + moveY * dt,
              enc.floorY + 0.08,
              enc.wallTopY - 0.08,
            );
          } else {
            const dxGoal = huntTargetX - zt.spiderPos.x;
            const dyGoal = climbYGoal - zt.spiderPos.y;
            const mag = Math.hypot(dxGoal, dyGoal) || 1;
            moveX = (dxGoal / mag) * spd;
            moveY = (dyGoal / mag) * spd;
            zt.spiderPos.z = axis === 'minZ' ? enc.minZ + 0.05 : enc.maxZ - 0.05;
            zt.spiderPos.x = THREE.MathUtils.clamp(
              zt.spiderPos.x + moveX * dt,
              enc.minX + 0.48,
              enc.maxX - 0.48,
            );
            zt.spiderPos.y = THREE.MathUtils.clamp(
              zt.spiderPos.y + moveY * dt,
              enc.floorY + 0.08,
              enc.wallTopY - 0.08,
            );
          }

          if (Math.hypot(moveX, moveY, moveZ) > 0.08) {
            zt.spiderForward.set(moveX, moveY, moveZ).normalize();
          }
          zt.anim.moveSpeedRatio = 1.18;
          zt.body.setTranslation(toVec3(zt.spiderPos), true);
          zt.body.setLinvel(toVec3({x: 0, y: 0, z: 0}), true);
          alignSpiderGroup();

          // Transition Wall -> Ceiling when reaching indoor ceiling!
          if (enc.ceilY !== null && zt.spiderPos.y >= enc.ceilY - 0.24 && targetInsideEnc) {
            zt.spiderSurface = 'ceiling';
            zt.spiderPos.x += zt.spiderNormal.x * 0.42;
            zt.spiderPos.z += zt.spiderNormal.z * 0.42;
            zt.spiderPos.y = enc.ceilY - 0.04;
            zt.spiderNormal.set(0, -1, 0);
            zt.spiderWallAxis = null;
            zt.spiderClimbTimer = 4.2 + Math.random() * 4.0;
          } else if (
            !targetInsideEnc ||
            zt.spiderClimbTimer <= 0 ||
            (enc.ceilY === null && horizDistToTarget < 3.6 && zt.spiderPos.y > 1.55) ||
            (horizDistToTarget < 2.15 && zt.spiderPos.y < enc.floorY + 2.4)
          ) {
            // Drop cleanly off the wall to ambush or follow target into another room!
            zt.spiderSurface = 'drop';
            zt.spiderWallAxis = null;
            zt.spiderDropVy = -1.6;
            zt.spiderPos.x += zt.spiderNormal.x * 0.48;
            zt.spiderPos.z += zt.spiderNormal.z * 0.48;
            zt.spiderNormal.set(0, 1, 0);
            if (sim.globalZombieVoiceCooldown <= 0.2) {
              gameAudio.playSpiderHiss();
              sim.globalZombieVoiceCooldown = 1.0;
            }
          }
          return;
        }

        if (zt.spiderSurface === 'ceiling') {
          zt.anim.isWallClimbing = true;
          const spd = zt.spec.speed * zombieSpeedMult * (zt.hitSlowTimer > 0 ? zt.hitSlowFactor : 1.0) * 1.04;
          const dxC = huntTargetX - zt.spiderPos.x;
          const dzC = huntTargetZ - zt.spiderPos.z;
          const dC = Math.hypot(dxC, dzC) || 1;
          const vxC = (dxC / dC) * spd;
          const vzC = (dzC / dC) * spd;

          zt.spiderPos.x = THREE.MathUtils.clamp(
            zt.spiderPos.x + vxC * dt,
            enc.minX + 0.5,
            enc.maxX - 0.5,
          );
          zt.spiderPos.z = THREE.MathUtils.clamp(
            zt.spiderPos.z + vzC * dt,
            enc.minZ + 0.5,
            enc.maxZ - 0.5,
          );
          zt.spiderPos.y = (enc.ceilY ?? zt.spiderPos.y) - 0.04;
          zt.spiderNormal.set(0, -1, 0);
          zt.spiderForward.set(vxC, 0, vzC).normalize();
          zt.anim.moveSpeedRatio = 1.32;
          zt.body.setTranslation(toVec3(zt.spiderPos), true);
          zt.body.setLinvel(toVec3({x: 0, y: 0, z: 0}), true);
          alignSpiderGroup();

          // Ambush drop straight down from the ceiling once overhead or timer expires or player left room!
          if (!targetInsideEnc || dC < 2.85 || zt.spiderClimbTimer <= 0 || enc.ceilY === null) {
            zt.spiderSurface = 'drop';
            zt.spiderDropVy = -2.4;
            zt.spiderNormal.set(0, 1, 0);
            if (sim.globalZombieVoiceCooldown <= 0.2) {
              gameAudio.playSpiderHiss();
              sim.globalZombieVoiceCooldown = 1.0;
            }
          }
          return;
        }

        if (zt.spiderSurface === 'drop') {
          zt.anim.isWallClimbing = false;
          zt.spiderDropVy = Math.max(-16.0, zt.spiderDropVy - 21.0 * dt);
          const dxD = huntTargetX - zt.spiderPos.x;
          const dzD = huntTargetZ - zt.spiderPos.z;
          const dD = Math.hypot(dxD, dzD) || 1;
          const airDrift = Math.min(2.8, dD);
          zt.spiderPos.x = THREE.MathUtils.clamp(
            zt.spiderPos.x + (dxD / dD) * airDrift * dt,
            enc.minX + 0.45,
            enc.maxX - 0.45,
          );
          zt.spiderPos.z = THREE.MathUtils.clamp(
            zt.spiderPos.z + (dzD / dD) * airDrift * dt,
            enc.minZ + 0.45,
            enc.maxZ - 0.45,
          );
          zt.spiderPos.y += zt.spiderDropVy * dt;
          zt.spiderNormal.set(0, 1, 0);
          if (dD > 0.1) zt.spiderForward.set(dxD / dD, 0, dzD / dD).normalize();
          zt.anim.moveSpeedRatio = 0.85;

          if (zt.spiderPos.y <= enc.floorY + 0.08) {
            zt.spiderPos.y = enc.floorY + 0.06;
            zt.spiderSurface = 'floor';
            zt.spiderSeekWall = false;
            zt.spiderTargetWallAxis = null;
            zt.spiderClimbTimer = 3.2 + Math.random() * 3.6;
            zt.spiderDropVy = 0;
            zt.rotY = Math.atan2(-zt.spiderForward.x, -zt.spiderForward.z);
          }
          zt.body.setTranslation(toVec3(zt.spiderPos), true);
          zt.body.setLinvel(toVec3({x: 0, y: 0, z: 0}), true);
          alignSpiderGroup();
          return;
        }

        // On Floor: keep spiderPos continuously synced & check for smooth zero-GC wall latching!
        zt.anim.isWallClimbing = false;
        zt.spiderPos.set(zp.x, zp.y, zp.z);
        zt.spiderNormal.set(0, 1, 0);
        zt.spiderForward.set(-Math.sin(zt.rotY), 0, -Math.cos(zt.rotY)).normalize();
        alignSpiderGroup();

        if (
          zt.spiderClimbTimer <= 0 &&
          targetInsideEnc &&
          !mindControlActive &&
          zt.anim.attackPhase === 0 &&
          zt.anim.knockdown <= 0.05
        ) {
          const dPlayerFloor = Math.hypot(
            huntTargetX - zp.x,
            huntTargetZ - zp.z,
          );
          if (dPlayerFloor > 2.6 && dPlayerFloor < 18.5) {
            const dMinX = Math.abs(zp.x - enc.minX);
            const dMaxX = Math.abs(enc.maxX - zp.x);
            const dMinZ = Math.abs(zp.z - enc.minZ);
            const dMaxZ = Math.abs(enc.maxZ - zp.z);

            let nearAxis: 'minX' | 'maxX' | 'minZ' | 'maxZ' = 'minX';
            let nearDist = dMinX;
            let nearNx = 1;
            let nearNz = 0;
            if (dMaxX < nearDist) {
              nearAxis = 'maxX';
              nearDist = dMaxX;
              nearNx = -1;
              nearNz = 0;
            }
            if (dMinZ < nearDist) {
              nearAxis = 'minZ';
              nearDist = dMinZ;
              nearNx = 0;
              nearNz = 1;
            }
            if (dMaxZ < nearDist) {
              nearAxis = 'maxZ';
              nearDist = dMaxZ;
              nearNx = 0;
              nearNz = -1;
            }

            if (nearDist <= 1.25) {
              // Latch smoothly onto the wall with blended entry!
              zt.spiderSurface = 'wall';
              zt.spiderWallAxis = nearAxis;
              zt.spiderSeekWall = false;
              zt.spiderTargetWallAxis = null;
              zt.spiderClimbTimer = 4.6 + Math.random() * 4.4;
              const targetWX =
                nearAxis === 'minX'
                  ? enc.minX + 0.05
                  : nearAxis === 'maxX'
                    ? enc.maxX - 0.05
                    : THREE.MathUtils.clamp(zp.x, enc.minX + 0.5, enc.maxX - 0.5);
              const targetWZ =
                nearAxis === 'minZ'
                  ? enc.minZ + 0.05
                  : nearAxis === 'maxZ'
                    ? enc.maxZ - 0.05
                    : THREE.MathUtils.clamp(zp.z, enc.minZ + 0.5, enc.maxZ - 0.5);
              zt.spiderPos.set(
                THREE.MathUtils.lerp(zp.x, targetWX, 0.55),
                Math.max(enc.floorY + 0.14, zp.y),
                THREE.MathUtils.lerp(zp.z, targetWZ, 0.55),
              );
              zt.spiderNormal.set(nearNx, 0, nearNz);
              zt.spiderForward.set(0, 1, 0);
              zt.body.setTranslation(toVec3(zt.spiderPos), true);
              zt.body.setLinvel(toVec3({x: 0, y: 0, z: 0}), true);
              alignSpiderGroup();
              return;
            } else if (!zt.spiderSeekWall && nearDist < 8.0) {
              zt.spiderSeekWall = true;
              zt.spiderTargetWallAxis = nearAxis;
            }
          } else {
            zt.spiderSeekWall = false;
          }
        }
      }

      // Zoro Mind-Control Target Selection: pick nearest OTHER indoor zombie to attack & eat!
      let mcTarget: {id: number; x: number; y: number; z: number} | null = null;
      let mcDist = Infinity;
      if (mindControlActive) {
        let bestSameFloorDist = Infinity;
        let bestAnyFloorDist = Infinity;
        let bestAnyFloor: {id: number; x: number; y: number; z: number} | null = null;
        for (let k = 0; k < indoorPositions.length; k++) {
          const peer = indoorPositions[k];
          if (peer.id === zid || mindControlKilledIds.has(peer.id)) continue;
          const pd = Math.hypot(peer.x - zp.x, peer.z - zp.z);
          if (Math.abs(peer.y - zp.y) < 2.2) {
            if (pd < bestSameFloorDist) {
              bestSameFloorDist = pd;
              mcTarget = peer;
            }
          } else if (pd < bestAnyFloorDist) {
            bestAnyFloorDist = pd;
            bestAnyFloor = peer;
          }
        }
        if (!mcTarget && bestAnyFloor) {
          mcTarget = bestAnyFloor;
          mcDist = bestAnyFloorDist;
        } else if (mcTarget) {
          mcDist = bestSameFloorDist;
        }
      }

      // Floor-aware + Doorway-aware Navigation across ALL floors & staircases!
      let targetX = sim.playerPos.x;
      let targetZ = sim.playerPos.z;
      if (mindControlActive) {
        if (mcTarget) {
          targetX = mcTarget.x;
          targetZ = mcTarget.z;
        } else {
          // Lone mind-controlled zombie wanders disoriented away from player
          targetX = zp.x + Math.sin(tClock * 0.9 + zid) * 4.5;
          targetZ = zp.z + Math.cos(tClock * 0.9 + zid) * 4.5;
        }
      } else if (playerInvisible) {
        targetX = zp.x + Math.sin(tClock * 0.7 + zid) * 4;
        targetZ = zp.z + Math.cos(tClock * 0.7 + zid) * 4;
      } else if (mapId === 'campaign_theater') {
        const hotelDoorX = (xPos: number) =>
          xPos < -11 ? -16.5 : xPos < 0 ? -5.5 : xPos < 11 ? 5.5 : 16.5;

        if (zFloor !== pFloor) {
          if (zFloor === 2 && pFloor === 1) {
            // Exit hotel room -> Solar Door [-11, 9.25] -> Grand Staircase top [-17.5, 6.4] -> Down to [-17.5, -4.4]
            if (zp.z > 12.6) {
              targetX = hotelDoorX(zp.x);
              targetZ = 11.4;
            } else if (zp.x > -10.5) {
              targetX = -11.5;
              targetZ = 9.25;
            } else if (zp.x > -14.8) {
              targetX = -17.5;
              targetZ = 8.4;
            } else {
              targetX = -17.5;
              targetZ = -4.6;
            }
          } else {
            // Floor 1 -> Theater -> Grand Staircase bottom [-17.5, -4.4] -> Up to [-17.5, 8.2]
            if (zp.z < -18.0) {
              targetX = 0.0;
              targetZ = -17.0;
            } else if (zp.x > -14.8 && zp.z < 5.0) {
              targetX = -17.5;
              targetZ = -4.6;
            } else {
              targetX = -17.5;
              targetZ = 8.2;
            }
          }
        } else if (zFloor === 2) {
          // Hotel Room <-> Long Corridor <-> Solar Doorway [-11, 9.25] <-> Connected Upper Lounge!
          const zInRoom = zp.z > 12.7;
          const pInRoom = sim.playerPos.z > 12.7;
          const zRoomDoor = hotelDoorX(zp.x);
          const pRoomDoor = hotelDoorX(sim.playerPos.x);
          const zInLounge = zp.x < -11.1;
          const pInLounge = sim.playerPos.x < -11.1;

          if (zInRoom && (!pInRoom || zRoomDoor !== pRoomDoor)) {
            targetX = zRoomDoor;
            targetZ = 11.1;
          } else if (zInLounge !== pInLounge) {
            if (Math.hypot(zp.x - -11.0, zp.z - 9.25) > 1.4) {
              targetX = -11.0;
              targetZ = 9.25;
            }
          } else if (!zInRoom && pInRoom) {
            if (Math.hypot(zp.x - pRoomDoor, zp.z - 12.0) > 1.35) {
              targetX = pRoomDoor;
              targetZ = 12.0;
            }
          }
        } else if ((zp.z < -18.0) !== (sim.playerPos.z < -18.0)) {
          // Route smoothly through Grand Rose Garden Archway at [0, -18.0]!
          if (Math.hypot(zp.x, zp.z - -18.0) > 1.8) {
            targetX = 0.0;
            targetZ = -18.0;
          }
        }
      } else if (mapId === 'forest_manor') {
        if (zFloor !== pFloor) {
          if (zFloor === 1 && pFloor > 1) {
            // Route Floor 1 -> South Lobby -> Stair 1->2 Bottom (11.75, 3.4) -> Climb North to (-9.6)
            if (zp.z < 0.0 && zp.x < 9.5) {
              targetX = 0;
              targetZ = 1.6;
            } else if (zp.x < 10.0) {
              targetX = 11.75;
              targetZ = 4.0;
            } else {
              targetX = 11.75;
              targetZ = -9.6;
            }
          } else if (zFloor === 2 && pFloor === 3) {
            // Route Floor 2 -> West Study -> Stair 2->3 Bottom (-11.75, -9.2) -> Climb South to (+5.2)
            if (zp.x > 2.2) {
              targetX = 1.2;
              targetZ = 0.0;
            } else if (zp.x > -9.8 && zp.z > -8.2) {
              targetX = -5.5;
              targetZ = -9.8;
            } else if (zp.x > -10.0) {
              targetX = -11.75;
              targetZ = -9.6;
            } else {
              targetX = -11.75;
              targetZ = 5.5;
            }
          } else if (zFloor === 3 && pFloor < 3) {
            // Route Floor 3 -> West Landing -> Stair 2->3 Top (-11.75, 4.4) -> Descend North to (-9.6)
            if (zp.x > 2.2) {
              targetX = 1.2;
              targetZ = 0.0;
            } else if (zp.x > -9.8 && zp.z < 3.6) {
              targetX = -5.5;
              targetZ = 6.2;
            } else if (zp.x > -10.0) {
              targetX = -11.75;
              targetZ = 4.6;
            } else {
              targetX = -11.75;
              targetZ = -9.5;
            }
          } else if (zFloor === 2 && pFloor === 1) {
            // Route Floor 2 -> East Landing -> Stair 1->2 Top (11.75, -9.6) -> Descend South to (+4.0)
            if (zp.x < 1.8) {
              targetX = 2.8;
              targetZ = 0.0;
            } else if (zp.x < 9.8 && zp.z > -8.4) {
              targetX = 6.0;
              targetZ = -9.8;
            } else if (zp.x < 10.0) {
              targetX = 11.75;
              targetZ = -9.8;
            } else {
              targetX = 11.75;
              targetZ = 4.2;
            }
          }
        } else if (zFloor === 1 && zZone !== pZone) {
          // Pass through Floor 1 Central Doorway (0, 0)
          if (Math.hypot(zp.x, zp.z) > 1.4) {
            targetX = 0;
            targetZ = 0;
          }
        } else if ((zFloor === 2 || zFloor === 3) && zZone !== pZone) {
          // Pass through Floor 2 / Floor 3 Central Doorway (2.0, 0)
          if (Math.hypot(zp.x - 2.0, zp.z) > 1.4) {
            targetX = 2.0;
            targetZ = 0;
          }
        }
      } else if (zFloor !== pFloor) {
        if (zFloor === 1 && pFloor === 2) {
          if (zZone === 0) {
            targetX = -4;
            targetZ = 14;
          } else if (zZone === 1) {
            targetX = 4;
            targetZ = 6;
          } else if (zp.x < 21.0 && zp.z < 2.2) {
            targetX = 23.0;
            targetZ = 3.2;
          } else {
            targetX = 23.0;
            targetZ = -11.5;
          }
        } else {
          if (zp.x < 21.0) {
            targetX = 23.0;
            targetZ = -12.0;
          } else {
            targetX = 23.0;
            targetZ = 3.4;
          }
        }
      } else if (zFloor === 1 && zZone !== pZone) {
        if ((zZone === 5 && pZone !== 5) || (pZone === 5 && zZone !== 5)) {
          const dDoor7 = Math.hypot(zp.x - -20, zp.z - -2);
          if (dDoor7 > 1.4) {
            targetX = -20;
            targetZ = -2;
          }
        } else if ((zZone === 6 && pZone !== 6) || (pZone === 6 && zZone !== 6)) {
          const dDoor8 = Math.hypot(zp.x - 2, zp.z - -22);
          if (dDoor8 > 1.4) {
            targetX = 2;
            targetZ = -22;
          }
        } else if ((zZone === 0 && pZone !== 0) || (pZone === 0 && zZone !== 0)) {
          const dDoor1 = Math.hypot(zp.x - -4, zp.z - 14);
          if (dDoor1 > 1.3) {
            targetX = -4;
            targetZ = 14;
          }
        } else if (zZone === 2 || pZone === 2) {
          const dDoor2 = Math.hypot(zp.x - 4, zp.z - 6);
          if (dDoor2 > 1.4) {
            targetX = 4;
            targetZ = 6;
          }
        }
      } else if (zFloor === 2 && zZone !== pZone) {
        targetZ = -16.0;
      }

      // HARDCORE SMART ZOMBIE AI: predictive player-velocity intercept + coordinated flanking spread!
      if (
        smartAI &&
        !mindControlActive &&
        !playerInvisible &&
        zFloor === pFloor &&
        zZone === pZone
      ) {
        const directD = Math.hypot(
          sim.playerPos.x - zp.x,
          sim.playerPos.z - zp.z,
        );
        if (directD > 2.2 && directD < 15.0) {
          // 1. Predictive pursuit: lead moving target along player's live velocity
          const leadT = THREE.MathUtils.clamp(
            directD / Math.max(3.5, zt.spec.speed * 1.45),
            0.12,
            0.68,
          );
          targetX += sim.velX * leadT;
          targetZ += sim.velZ * leadT;

          // 2. Coordinated left/right flanking so the horde spreads to cut off escape routes!
          if (directD > 3.2 && directD < 12.0) {
            const flankLane = (zid % 3) - 1; // -1 left flank, 0 direct pressure, +1 right flank
            if (flankLane !== 0) {
              const invD = 1 / directD;
              const perpX = -(sim.playerPos.z - zp.z) * invD;
              const perpZ = (sim.playerPos.x - zp.x) * invD;
              const flankDist = Math.min(2.15, (directD - 2.6) * 0.42);
              targetX += perpX * flankLane * flankDist;
              targetZ += perpZ * flankLane * flankDist;
            }
          }
          const gbSmart = mapCfg.grenadeBounds;
          targetX = THREE.MathUtils.clamp(
            targetX,
            gbSmart.minX + 0.6,
            gbSmart.maxX - 0.6,
          );
          targetZ = THREE.MathUtils.clamp(
            targetZ,
            gbSmart.minZ + 0.6,
            gbSmart.maxZ - 0.6,
          );
        }
      }

      // If a floor spider is actively seeking a wall to climb, bias its target cleanly toward the chosen wall!
      if (
        zt.spec.archetype === 'spider' &&
        zt.spiderSurface === 'floor' &&
        zt.spiderSeekWall &&
        zt.spiderTargetWallAxis
      ) {
        const sEnc = getSpiderEnclosure(zp.x, zp.y, zp.z, mapId);
        if (zt.spiderTargetWallAxis === 'minX') {
          targetX = sEnc.minX + 0.35;
          targetZ = THREE.MathUtils.clamp(targetZ, sEnc.minZ + 0.8, sEnc.maxZ - 0.8);
        } else if (zt.spiderTargetWallAxis === 'maxX') {
          targetX = sEnc.maxX - 0.35;
          targetZ = THREE.MathUtils.clamp(targetZ, sEnc.minZ + 0.8, sEnc.maxZ - 0.8);
        } else if (zt.spiderTargetWallAxis === 'minZ') {
          targetZ = sEnc.minZ + 0.35;
          targetX = THREE.MathUtils.clamp(targetX, sEnc.minX + 0.8, sEnc.maxX - 0.8);
        } else {
          targetZ = sEnc.maxZ - 0.35;
          targetX = THREE.MathUtils.clamp(targetX, sEnc.minX + 0.8, sEnc.maxX - 0.8);
        }
      }

      const dx = targetX - zp.x;
      const dz = targetZ - zp.z;
      const dist = Math.hypot(dx, dz) || 1;
      const rawNx = dx / dist;
      const rawNz = dz / dist;
      // Exponentially smooth steering vector so zombies curve fluidly around doorways, corridors & stairs without snapping!
      const steerRate =
        zt.spec.archetype === 'spider' ? 11.5 : smartAI ? 9.8 : 7.8;
      zt.steerX = approach(zt.steerX, rawNx, steerRate, dt);
      zt.steerZ = approach(zt.steerZ, rawNz, steerRate, dt);
      const steerLen = Math.hypot(zt.steerX, zt.steerZ);
      const nx = steerLen > 0.05 ? zt.steerX / steerLen : rawNx;
      const nz = steerLen > 0.05 ? zt.steerZ / steerLen : rawNz;

      const toPlayerX = sim.playerPos.x - zp.x;
      const toPlayerY = Math.abs(sim.playerPos.y - zp.y);
      const toPlayerZ = sim.playerPos.z - zp.z;
      const distPlayer = Math.hypot(toPlayerX, toPlayerZ);

      const legCrippled = zt.anim.detached.leftLeg || zt.anim.detached.rightLeg;
      const bothLegsHit = zt.anim.detached.leftLeg && zt.anim.detached.rightLeg;
      const isDownOrRising = zt.anim.knockdown > 0.1 || zt.anim.getUpProgress > 0;

      // #8 Brief Pause & Head/Body Turn toward Sudden Loud Noise!
      if (
        !isDownOrRising &&
        zt.anim.roarTimer <= 0 &&
        zt.anim.attackPhase === 0 &&
        zt.anim.blastRecoilTimer <= 0 &&
        distPlayer > 5.4 &&
        sim.lastNoise.time > zt.noiseReactedAt &&
        sim.elapsedSec - sim.lastNoise.time < 0.75
      ) {
        const ndx = sim.lastNoise.x - zp.x;
        const ndz = sim.lastNoise.z - zp.z;
        const nd = Math.hypot(ndx, ndz);
        if (nd > 1.2 && nd <= sim.lastNoise.radius) {
          zt.noiseReactedAt = sim.lastNoise.time;
          if (Math.random() < 0.42) {
            const noiseYaw = Math.atan2(-ndx, -ndz);
            const relLook =
              THREE.MathUtils.euclideanModulo(
                noiseYaw - zt.rotY + Math.PI,
                Math.PI * 2,
              ) - Math.PI;
            zt.anim.lookYawOffset = relLook;
            zt.anim.investigateTimer = 0.62 + Math.random() * 0.25;
          }
        }
      }

      // #17 Warning Roar before initiating aggressive close-range rush!
      if (
        !playerInvisible &&
        !isDownOrRising &&
        !legCrippled &&
        zFloor === pFloor &&
        zt.anim.attackPhase === 0 &&
        zt.anim.roarTimer <= 0 &&
        zt.anim.investigateTimer <= 0 &&
        zt.anim.blastRecoilTimer <= 0 &&
        zt.roarCooldown <= 0 &&
        distPlayer >= 4.2 &&
        distPlayer <= 8.8
      ) {
        zt.roarCooldown = 14.0 + Math.random() * 6.0;
        if (Math.random() < 0.52) {
          zt.anim.roarTimer = 0.66;
          zt.anim.isRushing = true;
          if (sim.globalZombieVoiceCooldown <= 0.25) {
            gameAudio.playZombieWarningRoar();
            sim.globalZombieVoiceCooldown = 1.1;
          }
        }
      }

      // #9 Close-Range Aggressive Adrenaline Surge / Rush (against player OR against fellow zombies during Zoro Mind Control!)
      const closeRushEligible = mindControlActive
        ? Boolean(mcTarget) &&
          !legCrippled &&
          !isDownOrRising &&
          mcDist < 9.5 &&
          mcDist > 1.35 &&
          zt.anim.blastRecoilTimer <= 0
        : !playerInvisible &&
          !legCrippled &&
          !isDownOrRising &&
          zFloor === pFloor &&
          distPlayer < (smartAI ? 8.8 : 6.4) &&
          distPlayer > 1.65 &&
          zt.anim.blastRecoilTimer <= 0;
      zt.anim.isRushing = closeRushEligible;

      // #10 Outstretched Grabbing Arms when closing into melee reach!
      const wantGrab = mindControlActive
        ? Boolean(mcTarget) &&
          !isDownOrRising &&
          mcDist < 3.8 &&
          zt.anim.roarTimer <= 0 &&
          zt.anim.blastRecoilTimer <= 0
        : !playerInvisible &&
          !isDownOrRising &&
          zFloor === pFloor &&
          distPlayer < 3.55 &&
          zt.anim.roarTimer <= 0 &&
          zt.anim.blastRecoilTimer <= 0;
      zt.anim.grabReach = approach(zt.anim.grabReach, wantGrab ? 1 : 0, 8, dt);

      // Stagger secondary spatial sensor probes across 3 frames per zombie for ultra-stable FPS during large waves!
      if ((sim.frameTick + zid) % 3 === 0) {
        zt.cachedUnderLow =
          !isDownOrRising && isUnderLowObstacle(zp.x, zp.y, zp.z, mapId);
        zt.cachedWallLean =
          !isDownOrRising && (legCrippled || zt.legInjuredTimer > 0)
            ? detectWallOrPillarSide(zp.x, zp.z, zt.rotY, mapId)
            : 0;
      }
      // #11 Quick Crouch/Duck when passing under doorways, low overhangs, or shelves!
      zt.anim.lowCrouch = approach(
        zt.anim.lowCrouch,
        zt.cachedUnderLow ? 1 : 0,
        8.5,
        dt,
      );

      // #12 Leg-Injured Wall/Pillar Bracing (holds nearby wall or pillar while limping!)
      zt.anim.wallLeanSide = isDownOrRising ? 0 : zt.cachedWallLean;

      // #14 Shove / Push Light Physics Crates & Barrels blocking the zombie's path!
      if (
        !isDownOrRising &&
        zt.shoveCooldown <= 0 &&
        zt.anim.attackPhase === 0 &&
        zt.anim.roarTimer <= 0
      ) {
        propsMapRef.current.forEach((pr) => {
          if (zt.shoveCooldown > 0 || !pr.body || !isBodyAlive(pr.body) || pr.exploded) {
            return;
          }
          const pp = pr.body.translation();
          const pdx = pp.x - zp.x;
          const pdy = Math.abs(pp.y - (zp.y + 0.6));
          const pdz = pp.z - zp.z;
          const pd = Math.hypot(pdx, pdz);
          if (pd > 0.1 && pd < 1.48 && pdy < 1.1) {
            const pDot = (pdx * nx + pdz * nz) / pd;
            if (pDot > 0.4) {
              zt.shoveCooldown = 1.65;
              zt.anim.shoveTimer = 0.46;
              const shoveStrength = zt.spec.archetype === 'brute' ? 16 : 9.5;
              pr.body.applyImpulse(
                toVec3({
                  x: (pdx / pd) * shoveStrength,
                  y: 1.6,
                  z: (pdz / pd) * shoveStrength,
                }),
                true,
              );
              pr.body.applyTorqueImpulse(
                toVec3({
                  x: (Math.random() - 0.5) * 4.5,
                  y: (Math.random() - 0.5) * 4.5,
                  z: (Math.random() - 0.5) * 4.5,
                }),
                true,
              );
              gameAudio.playFootstepWood();
              spawnParticleBurst(pp.x, pp.y + 0.3, pp.z, 4, '#a16207', 2.8, 0.08);
            }
          }
        });
      }

      // #15 Corridor / Chokepoint Crowding & Smoothly-Filtered Lateral Separation (zero side-to-side jitter!)
      let rawSepX = 0;
      let rawSepZ = 0;
      let nearbyPeers = 0;
      for (let k = 0; k < indoorPositions.length; k++) {
        const peer = indoorPositions[k];
        if (peer.id === zid) continue;
        if (Math.abs(peer.y - zp.y) > 1.4) continue;
        const sdx = zp.x - peer.x;
        const sdz = zp.z - peer.z;
        const sd = Math.hypot(sdx, sdz);
        if (sd > 0.03 && sd < 1.32) {
          nearbyPeers++;
          const push = (1.32 - sd) / 1.32;
          rawSepX += (sdx / sd) * push * 1.55;
          rawSepZ += (sdz / sd) * push * 1.55;
        }
      }
      const sepMag = Math.hypot(rawSepX, rawSepZ);
      if (sepMag > 1.75) {
        rawSepX = (rawSepX / sepMag) * 1.75;
        rawSepZ = (rawSepZ / sepMag) * 1.75;
      }
      zt.smoothSepX = approach(zt.smoothSepX, rawSepX, 6.5, dt);
      zt.smoothSepZ = approach(zt.smoothSepZ, rawSepZ, 6.5, dt);
      zt.anim.crowdJostle = approach(
        zt.anim.crowdJostle,
        Math.min(1, nearbyPeers * 0.5),
        6.5,
        dt,
      );

      zt.groanTimer -= dt;
      if (
        zt.groanTimer <= 0 &&
        distPlayer < 13 &&
        zt.anim.attackPhase === 0 &&
        zt.anim.roarTimer <= 0 &&
        sim.globalZombieVoiceCooldown <= 0
      ) {
        if (zt.spec.archetype === 'spider') {
          gameAudio.playSpiderHiss();
        } else if (zt.spec.archetype === 'dragon') {
          gameAudio.playDragonRoar(false);
        } else {
          gameAudio.playZombieApproachRandom();
        }
        sim.globalZombieVoiceCooldown = 1.25;
        zt.groanTimer = 4.2 + Math.random() * 4.5;
      }

      // High ground friction kills knockback quickly so heavy zombies stagger instead of sliding!
      zt.knockVx = approach(zt.knockVx, 0, 14.0, dt);
      zt.knockVz = approach(zt.knockVz, 0, 14.0, dt);

      const curVel = zt.body.linvel();
      const onStairs =
        mapId === 'campaign_theater'
          ? zp.x >= -20.5 &&
            zp.x <= -14.3 &&
            zp.z >= -4.6 &&
            zp.z <= 6.6 &&
            zp.y <= 4.35
          : mapId === 'forest_manor'
            ? (zp.x >= 9.5 && zp.x <= 13.9 && zp.z >= -8.5 && zp.z <= 2.5 && zp.y <= 4.35) ||
              (zp.x >= -13.9 &&
                zp.x <= -9.5 &&
                zp.z >= -7.5 &&
                zp.z <= 3.5 &&
                zp.y >= 3.7 &&
                zp.y <= 8.35)
            : zp.x > 20.6 && zp.z < 2.4 && zp.z > -10.5;
      const nearFloor1Z = zp.y <= 0.24;
      const nearFloor2Z =
        mapId === 'campaign_theater'
          ? zp.y >= 3.82 && zp.y <= 4.3 && zp.z >= 5.4
          : mapId === 'forest_manor'
            ? zp.y >= 3.82 && zp.y <= 4.3
            : zp.y >= 3.82 && zp.y <= 4.3 && zp.z <= -7.5;
      const nearFloor3Z =
        mapId === 'forest_manor' && zp.y >= 7.82 && zp.y <= 8.3;
      const zGrounded = nearFloor1Z || nearFloor2Z || nearFloor3Z || onStairs;

      // Heavy realistic falling from 2nd floor / high ledges: impact thud + dust + knee buckle!
      if (!zGrounded && curVel.y < -1.4) {
        zt.wasAirborne = true;
        zt.airFallSpeed = Math.max(zt.airFallSpeed, -curVel.y);
      } else if (zt.wasAirborne && zGrounded) {
        if (zt.airFallSpeed > 3.6) {
          gameAudio.playZombieFallThud();
          spawnParticleBurst(zp.x, zp.y + 0.12, zp.z, 8, '#64748b', 3.2, 0.12);
          zt.anim.lowerHitReact = Math.max(zt.anim.lowerHitReact, 0.95);
          zt.hitSlowTimer = Math.max(zt.hitSlowTimer, 0.65);
          zt.hitSlowFactor = Math.min(zt.hitSlowFactor, 0.25);
          if (zt.airFallSpeed > 8.5) {
            zt.anim.knockdown = Math.max(zt.anim.knockdown, 0.9);
            zt.anim.getUpProgress = 0;
          }
        }
        zt.wasAirborne = false;
        zt.airFallSpeed = 0;
      }

      const stopStandOff =
        zt.spec.archetype === 'dragon'
          ? 2.65 * zt.spec.scale
          : zt.spec.archetype === 'spider'
            ? 1.35 * zt.spec.scale
            : 1.54 * zt.spec.scale;
      const isSwinging = zt.anim.attackPhase > 0;
      const arenaFrozen = isArenaMode && sim.arenaAiFrozen;
      const shouldAdvance =
        !arenaFrozen &&
        (mindControlActive
          ? !mcTarget || mcDist > Math.max(1.15, stopStandOff * 0.8)
          : playerInvisible || distPlayer > stopStandOff || toPlayerY > 1.4) &&
        !isSwinging &&
        !isDownOrRising &&
        zt.anim.roarTimer <= 0 &&
        zt.anim.investigateTimer <= 0 &&
        zt.anim.blastRecoilTimer <= 0;

      const legPenalty = bothLegsHit
        ? 0.36
        : legCrippled
          ? 0.54
          : zt.legInjuredTimer > 0
            ? 0.7
            : 1.0;
      const rushSpeedMult = zt.anim.isRushing
        ? zt.spec.archetype === 'runner'
          ? 1.24
          : zt.spec.archetype === 'brute'
            ? 1.28
            : 1.26
        : 1.0;
      const crouchPenalty = zt.anim.lowCrouch > 0.4 ? 0.82 : 1.0;
      const hitImpedance = zt.hitSlowTimer > 0 ? zt.hitSlowFactor : 1.0;
      const moveFactor = shouldAdvance
        ? (mindControlActive
            ? mcTarget
              ? 1.12
              : 0.42
            : playerInvisible
              ? 0.45
              : 1.0) *
          legPenalty *
          rushSpeedMult *
          crouchPenalty *
          hitImpedance
        : 0.0;
      const desiredSpd = zt.spec.speed * zombieSpeedMult * moveFactor;

      // Mass-weighted smooth horizontal acceleration/deceleration (faster stopping, grounded inertia!)
      const isStopping = desiredSpd < 0.08;
      const inertiaRate = isStopping
        ? 8.5
        : Math.max(3.6, 58.0 / Math.max(6.0, zt.spec.mass));
      const targetVelX = nx * desiredSpd + (shouldAdvance ? zt.smoothSepX : zt.smoothSepX * 0.25);
      const targetVelZ = nz * desiredSpd + (shouldAdvance ? zt.smoothSepZ : zt.smoothSepZ * 0.25);
      zt.curVx = approach(zt.curVx, targetVelX, inertiaRate, dt);
      zt.curVz = approach(zt.curVz, targetVelZ, inertiaRate, dt);
      const actualSpeed = Math.hypot(zt.curVx, zt.curVz);
      // Smooth stride ratio settles cleanly to 0 when planting feet to swipe or roar (zero marching-in-place!)
      const targetMoveRatio = actualSpeed < 0.14 ? 0 : actualSpeed / 2.65;
      zt.smoothMoveRatio = approach(zt.smoothMoveRatio, targetMoveRatio, 9.0, dt);
      zt.anim.moveSpeedRatio = zt.smoothMoveRatio;

      // Smooth stair & elevation vertical velocity (prevents stair hopping or floor-lip stutter!)
      const climbingUpStairs = onStairs && pFloor > zFloor;
      const descendingStairs = onStairs && pFloor < zFloor;
      const groundedVy = onStairs
        ? climbingUpStairs
          ? THREE.MathUtils.clamp(curVel.y, -0.5, 3.6)
          : descendingStairs
            ? Math.min(-1.25, curVel.y)
            : THREE.MathUtils.clamp(curVel.y, -1.2, 2.8)
        : zGrounded
          ? Math.min(-0.45, curVel.y)
          : Math.min(0.0, curVel.y - 4.5 * dt);
      zt.body.setLinvel(
        toVec3({
          x: zt.curVx + zt.knockVx,
          y: groundedVy,
          z: zt.curVz + zt.knockVz,
        }),
        true,
      );

      // Fluid heading rotation: blends smoothly with actual movement vector & close-range target lock!
      const hasMoveDir = actualSpeed > 0.35;
      const moveFaceX = hasMoveDir ? zt.curVx / actualSpeed : nx;
      const moveFaceZ = hasMoveDir ? zt.curVz / actualSpeed : nz;
      const faceX = mindControlActive
        ? mcTarget
          ? (mcTarget.x - zp.x) / Math.max(0.1, mcDist)
          : moveFaceX
        : !playerInvisible && distPlayer < 4.2 && toPlayerY < 1.5
          ? toPlayerX / Math.max(0.1, distPlayer)
          : moveFaceX;
      const faceZ = mindControlActive
        ? mcTarget
          ? (mcTarget.z - zp.z) / Math.max(0.1, mcDist)
          : moveFaceZ
        : !playerInvisible && distPlayer < 4.2 && toPlayerY < 1.5
          ? toPlayerZ / Math.max(0.1, distPlayer)
          : moveFaceZ;
      const desiredZRot = Math.atan2(-faceX, -faceZ);
      const zTurn =
        THREE.MathUtils.euclideanModulo(
          desiredZRot - zt.rotY + Math.PI,
          Math.PI * 2,
        ) - Math.PI;
      const turnRate = isDownOrRising
        ? 1.6
        : zt.anim.isRushing
          ? smartAI
            ? 9.2
            : 7.8
          : smartAI
            ? 7.8
            : 6.2;
      // Exponential angular ease + velocity clamp for buttery-smooth turns without snapping!
      const smoothTurnStep = zTurn * (1 - Math.exp(-turnRate * dt));
      const appliedTurn = THREE.MathUtils.clamp(
        smoothTurnStep,
        -turnRate * dt,
        turnRate * dt,
      );
      zt.rotY += appliedTurn;
      // Feed smooth angular turn velocity into ZombieVisual for natural head-lead & corner banking!
      const rawTurnLean = THREE.MathUtils.clamp(
        (appliedTurn / Math.max(0.016, dt)) * 0.22,
        -1,
        1,
      );
      zt.anim.turnLean = approach(zt.anim.turnLean, rawTurnLean, 7.5, dt);
      if (zt.group && zt.spec.archetype !== 'spider') {
        zt.group.rotation.y = zt.rotY;
      }

      zt.attackCooldown = Math.max(0, zt.attackCooldown - dt);
      const armReach =
        zt.spec.archetype === 'dragon'
          ? 3.45 * zt.spec.scale
          : zt.spec.archetype === 'spider'
            ? 1.75 * zt.spec.scale
            : 1.96 * zt.spec.scale;

      if (zt.anim.attackPhase > 0) {
        const swingSpeed =
          zt.spec.archetype === 'spider'
            ? 2.25
            : zt.spec.archetype === 'runner'
              ? 1.85
              : zt.spec.archetype === 'dragon'
                ? 1.25
                : 1.45;
        zt.anim.attackPhase += dt * swingSpeed;

        if (zt.anim.attackPhase >= 0.48 && !zt.attackHitApplied) {
          zt.attackHitApplied = true;
          if (mindControlActive) {
            // Zoro Mind Control: Zombies furiously attack & devour each other!
            if (
              mcTarget &&
              !mindControlKilledIds.has(mcTarget.id) &&
              mcDist <= armReach + 0.55 &&
              Math.abs(mcTarget.y - zp.y) < 1.9
            ) {
              const targetRt = zombiesMapRef.current.get(mcTarget.id);
              if (targetRt && targetRt.body && isBodyAlive(targetRt.body)) {
                const biteDmg =
                  sim.instaKillTimer > 0
                    ? Math.max(9999, targetRt.hp + 10)
                    : Math.max(24, Math.round(zt.spec.damage * 2.1));
                const bdx = mcTarget.x - zp.x;
                const bdz = mcTarget.z - zp.z;
                const bInv = 1 / Math.max(0.1, Math.hypot(bdx, bdz));
                const bnx = bdx * bInv;
                const bnz = bdz * bInv;
                targetRt.hp -= biteDmg;
                targetRt.anim.hitFlash = 1.0;
                targetRt.anim.stagger = Math.min(1.25, targetRt.anim.stagger + 0.72);
                targetRt.anim.torsoKick = 1.15;
                targetRt.knockVx = THREE.MathUtils.clamp(
                  targetRt.knockVx + bnx * 3.0,
                  -4.0,
                  4.0,
                );
                targetRt.knockVz = THREE.MathUtils.clamp(
                  targetRt.knockVz + bnz * 3.0,
                  -4.0,
                  4.0,
                );
                applyLocalizedZombieHitVisuals(
                  targetRt,
                  mcTarget.x - bnx * 0.2,
                  mcTarget.y + 1.08,
                  mcTarget.z - bnz * 0.2,
                  bnx,
                  0.06,
                  bnz,
                  'torso',
                  mcDist,
                );
                gameAudio.playMeleePunch();
                if (targetRt.hp <= 0) {
                  mindControlKilledIds.add(mcTarget.id);
                  mindControlKills.push({
                    id: mcTarget.id,
                    ix: bnx * 10.5,
                    iz: bnz * 10.5,
                  });
                }
              }
            }
          } else if (
            !playerInvisible &&
            distPlayer <= armReach + 0.25 &&
            toPlayerY < 1.6 &&
            sim.invulnTimer <= 0
          ) {
            sim.invulnTimer = 0.42;
            sim.timeSinceDamage = 0;
            sim.isRegenerating = false;

            const armPenalty =
              zt.anim.detached.leftArm && zt.anim.detached.rightArm
                ? 0.6
                : zt.anim.detached.leftArm || zt.anim.detached.rightArm
                  ? 0.82
                  : 1.0;
            const faresShieldMult =
              activeChar.id === 'fares' && sim.abilityActiveTimer > 0
                ? 1 - getFaresReductionPct(activeChar.level) / 100
                : 1.0;
            let dmg = dSpec.hitsToDie
              ? Math.ceil(maxHealth / dSpec.hitsToDie) // Hardcore: strictly 3 zombie strikes (34 dmg per hit on 100 HP)!
              : Math.round(
                  zt.spec.damage *
                    armPenalty *
                    faresShieldMult *
                    (extraAssist ? 0.78 : 1.0),
                );

            // Absorb into extra Blood-Shield HP bar first!
            if (sim.shieldHp > 0) {
              const absorbed = Math.min(sim.shieldHp, dmg);
              sim.shieldHp -= absorbed;
              dmg -= absorbed;
            }
            if (dmg > 0) {
              sim.hp = Math.max(0, sim.hp - dmg);
            }

            // Character Critical HP (<= 20%) OR Heavy Damage Bark (all 4 characters!)
            if (sim.hp > 0 && sim.hp <= maxHealth * 0.2) {
              tryTriggerCharacterBark('low_hp');
            } else if (
              dmg >= 14 ||
              zt.spec.archetype === 'brute' ||
              zt.spec.archetype === 'dragon'
            ) {
              tryTriggerCharacterBark('heavy_damage');
            }

            sim.damageFlash = 1.0;
            // Compute exact relative direction angle to attacking zombie for directional red blood arc!
            const attackerYaw = Math.atan2(-(zp.x - sim.playerPos.x), -(zp.z - sim.playerPos.z));
            const relRad =
              THREE.MathUtils.euclideanModulo(
                sim.rotY - attackerYaw + Math.PI,
                Math.PI * 2,
              ) - Math.PI;
            sim.damageDirAngleDeg = (relRad * 180) / Math.PI;
            sim.damageDirAlpha = 1.0;
            sim.camShake = Math.min(1.2, sim.camShake + 0.6);
            sim.hitRoll = zt.anim.attackArm === 'right' ? 0.14 : -0.14;

            const pushAwayX = toPlayerX / Math.max(0.1, distPlayer);
            const pushAwayZ = toPlayerZ / Math.max(0.1, distPlayer);
            sim.recoilPushX +=
              pushAwayX * (zt.spec.archetype === 'brute' ? 5.5 : 2.6);
            sim.recoilPushZ +=
              pushAwayZ * (zt.spec.archetype === 'brute' ? 5.5 : 2.6);
            gameAudio.playMeleePunch();
            gameAudio.playGeneralDamage();

            // Perk 2 Retaliation: First 4 zombies that strike you instantly die! Recharges every 120s!
            if (hasPerk('blood_shield') && sim.thornCharges > 0) {
              sim.thornCharges -= 1;
              if (sim.thornCharges === 0) {
                sim.thornRechargeTimer = 120.0;
              }
              thornEliminations.push({
                id: zid,
                ix: -pushAwayX * 14,
                iz: -pushAwayZ * 14,
              });
              spawnParticleBurst(zp.x, zp.y + 1.1, zp.z, 14, '#ef4444', 7, 0.16);
              sim.toastAr = `انتقام الدماء! متبقي (${sim.thornCharges}/4)`;
              sim.toastTimer = 1.6;
            }

            // Perk 5: One-Time Self-Revive when HP hits 0!
            if (sim.hp <= 0) {
              if (sim.reviveReady) {
                sim.reviveReady = false;
                sim.hp = maxHealth;
                sim.shieldHp = sim.maxShieldHp;
                sim.invulnTimer = 3.0;
                sim.damageFlash = 0;
                gameAudio.playPowerupChime();
                gameAudio.playChiptuneExplosion();
                sim.toastAr = 'إعادة إلى الحياة! تم صدّ الزومبي واستعادة الصحة!';
                sim.toastTimer = 3.5;
                spawnParticleBurst(
                  sim.playerPos.x,
                  sim.playerPos.y + 1.0,
                  sim.playerPos.z,
                  28,
                  '#10b981',
                  10,
                  0.22,
                );
                // Knock back all nearby zombies so revive is completely safe!
                zombiesMapRef.current.forEach((otherZ) => {
                  if (!otherZ.body || !isBodyAlive(otherZ.body)) return;
                  const ozp = otherZ.body.translation();
                  const odx = ozp.x - sim.playerPos.x;
                  const odz = ozp.z - sim.playerPos.z;
                  const od = Math.hypot(odx, odz) || 1;
                  if (od < 6.5) {
                    otherZ.anim.knockdown = 1.6;
                    otherZ.knockVx += (odx / od) * 9.5;
                    otherZ.knockVz += (odz / od) * 9.5;
                  }
                });
              } else if (isArenaMode) {
                // In Sezar Arena sandbox, auto-restore health at 0 HP so testing never interrupts!
                sim.hp = maxHealth;
                sim.invulnTimer = 2.0;
                gameAudio.playPowerupChime();
                sim.toastAr = '🛡️ إعادة تعبئة الصحة تلقائياً في ساحة سيزار!';
                sim.toastTimer = 2.2;
              } else {
                sim.ended = true;
                handlePlayerDefeat(
                  sim.playerPos.x,
                  sim.playerPos.y,
                  sim.playerPos.z,
                  sim.rotY,
                  pushAwayX,
                  pushAwayZ,
                  otherSlot ? otherSlot.id : null,
                );
              }
            }
          }
        }

        if (zt.anim.attackPhase >= 1) {
          zt.anim.attackPhase = 0;
          zt.attackHitApplied = false;
          zt.attackCooldown =
            zt.spec.archetype === 'spider'
              ? 0.48
              : zt.spec.archetype === 'runner'
                ? 0.55
                : zt.spec.archetype === 'dragon'
                  ? 1.1
                  : 0.85;
        }
      } else if (
        !arenaFrozen &&
        (mindControlActive
          ? Boolean(mcTarget) &&
            mcDist <= armReach + 0.32 &&
            Math.abs((mcTarget?.y ?? zp.y) - zp.y) < 1.85
          : !playerInvisible &&
            distPlayer <= armReach &&
            toPlayerY < (zt.spec.archetype === 'dragon' ? 2.1 : 1.55)) &&
        zt.attackCooldown <= 0 &&
        !isDownOrRising &&
        zt.anim.roarTimer <= 0 &&
        zt.anim.blastRecoilTimer <= 0
      ) {
        zt.anim.attackPhase = 0.01;
        zt.attackHitApplied = false;
        if (zt.anim.detached.rightArm && !zt.anim.detached.leftArm) {
          zt.anim.attackArm = 'left';
        } else if (zt.anim.detached.leftArm && !zt.anim.detached.rightArm) {
          zt.anim.attackArm = 'right';
        } else {
          zt.anim.attackArm = Math.random() < 0.5 ? 'right' : 'left';
        }
        if (zt.spec.archetype === 'dragon') {
          gameAudio.playDragonRoar(true);
          spawnParticleBurst(
            zp.x - Math.sin(zt.rotY) * 1.1,
            zp.y + 1.45,
            zp.z - Math.cos(zt.rotY) * 1.1,
            14,
            '#f97316',
            7.5,
            0.16,
          );
        } else if (zt.spec.archetype === 'spider') {
          gameAudio.playSpiderHiss();
        } else {
          gameAudio.playZombieAttackRandom();
        }
      }
    });

    if (thornEliminations.length > 0) {
      thornEliminations.forEach((t) =>
        eliminateZombie(t.id, t.ix, 0.8, t.iz, 'torso'),
      );
    }
    if (mindControlKills.length > 0) {
      mindControlKills.forEach((k) =>
        eliminateZombie(k.id, k.ix, 0.5, k.iz, 'torso'),
      );
    }

    // ------------------------------------------------------------------
    // 9. Update Pooled Particles, 3D Tracers & Casings/Mags/Armor Pieces
    // ------------------------------------------------------------------
    if (particlesMeshRef.current) {
      const pMesh = particlesMeshRef.current;
      const pool = particlePoolRef.current;
      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        if (p.active) {
          p.life -= dt;
          if (p.life <= 0) {
            p.active = false;
            _dummyObj.position.set(0, -100, 0);
            _dummyObj.scale.set(0.001, 0.001, 0.001);
          } else {
            p.vy -= 24 * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.z += p.vz * dt;
            if (p.y < 0.06) {
              p.y = 0.06;
              p.vy *= -0.25;
              p.vx *= 0.55;
              p.vz *= 0.55;
            }
            const s = p.size * (p.life / p.maxLife);
            _dummyObj.position.set(p.x, p.y, p.z);
            _dummyObj.scale.set(s, s, s);
            _dummyObj.rotation.set(p.life * 8, p.life * 6, 0);
            _tmpColor.set(p.color);
            pMesh.setColorAt(i, _tmpColor);
          }
        } else {
          _dummyObj.position.set(0, -100, 0);
          _dummyObj.scale.set(0.001, 0.001, 0.001);
        }
        _dummyObj.updateMatrix();
        pMesh.setMatrixAt(i, _dummyObj.matrix);
      }
      pMesh.instanceMatrix.needsUpdate = true;
      if (pMesh.instanceColor) pMesh.instanceColor.needsUpdate = true;
    }

    if (tracersMeshRef.current) {
      const tMesh = tracersMeshRef.current;
      const pool = tracerPoolRef.current;
      for (let i = 0; i < pool.length; i++) {
        const tr = pool[i];
        if (tr.active) {
          tr.life -= dt;
          if (tr.life <= 0) {
            tr.active = false;
            _dummyObj.position.set(0, -100, 0);
            _dummyObj.scale.set(0.001, 0.001, 0.001);
          } else {
            const dx = tr.x2 - tr.x1;
            const dy = tr.y2 - tr.y1;
            const dz = tr.z2 - tr.z1;
            const len = Math.max(0.1, Math.hypot(dx, dy, dz));
            const horiz = Math.hypot(dx, dz) || 1e-4;
            _dummyObj.position.set(
              (tr.x1 + tr.x2) * 0.5,
              (tr.y1 + tr.y2) * 0.5,
              (tr.z1 + tr.z2) * 0.5,
            );
            _dummyObj.rotation.set(
              -Math.atan2(dy, horiz),
              Math.atan2(dx, dz),
              0,
              'YXZ',
            );
            const thick = 0.036 * (tr.life / tr.maxLife);
            _dummyObj.scale.set(thick, thick, len);
            _tmpColor.set(tr.color);
            tMesh.setColorAt(i, _tmpColor);
          }
        } else {
          _dummyObj.position.set(0, -100, 0);
          _dummyObj.scale.set(0.001, 0.001, 0.001);
        }
        _dummyObj.updateMatrix();
        tMesh.setMatrixAt(i, _dummyObj.matrix);
      }
      tMesh.instanceMatrix.needsUpdate = true;
      if (tMesh.instanceColor) tMesh.instanceColor.needsUpdate = true;
    }

    if (casingsMeshRef.current) {
      const cMesh = casingsMeshRef.current;
      const pool = casingPoolRef.current;
      for (let i = 0; i < pool.length; i++) {
        const c = pool[i];
        if (c.active) {
          c.life -= dt;
          if (c.life <= 0) {
            c.active = false;
            _dummyObj.position.set(0, -100, 0);
            _dummyObj.scale.set(0.001, 0.001, 0.001);
          } else {
            c.vy -= 26 * dt;
            c.x += c.vx * dt;
            c.y += c.vy * dt;
            c.z += c.vz * dt;
            c.rx += c.vrx * dt;
            c.ry += c.vry * dt;
            const baseFloor =
              mapId === 'campaign_theater'
                ? c.y > 3.5 && c.z >= 5.6
                  ? 4.0
                  : 0.0
                : mapId === 'forest_manor'
                  ? c.y > 7.5
                    ? 8.0
                    : c.y > 3.5
                      ? 4.0
                      : 0.0
                  : c.y > 3.5 && c.z < -4.0
                    ? 4.0
                    : 0.0;
            const floorY =
              baseFloor +
              (c.kind === 'armor' ? 0.09 : c.kind === 'mag' ? 0.045 : 0.025);
            if (c.y < floorY) {
              c.y = floorY;
              c.vy =
                Math.abs(c.vy) *
                (c.kind === 'mag' || c.kind === 'armor' ? 0.24 : 0.34);
              if (c.vy < 0.35) c.vy = 0;
              c.vx *= 0.55;
              c.vz *= 0.55;
              c.vrx *= 0.4;
              c.vry *= 0.4;
            }
            _dummyObj.position.set(c.x, c.y, c.z);
            _dummyObj.rotation.set(c.rx, c.ry, c.rz);
            if (c.kind === 'armor') {
              _dummyObj.scale.set(0.24, 0.14, 0.24);
            } else if (c.kind === 'mag') {
              _dummyObj.scale.set(0.055, 0.22, 0.09);
            } else if (c.kind === 'shell') {
              _dummyObj.scale.set(0.026, 0.026, 0.075);
            } else {
              _dummyObj.scale.set(0.015, 0.015, 0.048);
            }
            _tmpColor.set(c.color);
            cMesh.setColorAt(i, _tmpColor);
          }
        } else {
          _dummyObj.position.set(0, -100, 0);
          _dummyObj.scale.set(0.001, 0.001, 0.001);
        }
        _dummyObj.updateMatrix();
        cMesh.setMatrixAt(i, _dummyObj.matrix);
      }
      cMesh.instanceMatrix.needsUpdate = true;
      if (cMesh.instanceColor) cMesh.instanceColor.needsUpdate = true;
    }

    // Lingering hot-barrel smoke wisp after firing (+ MJ3 thermal vapor after 50+ rounds, capped for silky FPS!)
    if (
      sim.barrelSmokeTimer > 0 ||
      (activeSlotObj.id === 'mj3' && sim.mj3BarrelHeat > 0.14)
    ) {
      sim.barrelSmokeTimer = Math.max(0, sim.barrelSmokeTimer - dt);
      sim.barrelSmokeEmitCd -= dt;
      if (sim.barrelSmokeEmitCd <= 0) {
        sim.barrelSmokeEmitCd =
          activeSlotObj.id === 'mj3' && sim.mj3BarrelHeat > 0.14 ? 0.2 : 0.14;
        _muzzleLocal.set(
          THREE.MathUtils.lerp(0.22, 0.0, sim.adsAlpha),
          THREE.MathUtils.lerp(-0.17, -0.09, sim.adsAlpha),
          -0.98,
        );
        _muzzleWorld
          .copy(_muzzleLocal)
          .applyQuaternion(camera.quaternion)
          .add(camera.position);
        spawnMuzzleSmoke(
          _muzzleWorld.x,
          _muzzleWorld.y,
          _muzzleWorld.z,
          0,
          0.38,
          0,
          1,
          activeSlotObj.id === 'mj3' && sim.mj3BarrelHeat > 0.35 ? 0.92 : 0.65,
        );
      }
    }

    if (smokeMeshRef.current) {
      const sMesh = smokeMeshRef.current;
      const pool = smokePoolRef.current;
      for (let i = 0; i < pool.length; i++) {
        const sm = pool[i];
        if (sm.active) {
          sm.life -= dt;
          if (sm.life <= 0) {
            sm.active = false;
            _dummyObj.position.set(0, -100, 0);
            _dummyObj.scale.set(0.001, 0.001, 0.001);
          } else {
            const age = 1 - sm.life / sm.maxLife;
            sm.vx *= Math.max(0, 1 - dt * 2.2);
            sm.vz *= Math.max(0, 1 - dt * 2.2);
            sm.x += sm.vx * dt;
            sm.y += sm.vy * dt;
            sm.z += sm.vz * dt;
            sm.rot += dt * 1.4;
            // Grow quickly then dissipate cleanly at tail
            const envelope = age < 0.72 ? 1 : (1 - age) / 0.28;
            const sc =
              THREE.MathUtils.lerp(sm.startSize, sm.endSize, age) *
              Math.max(0.01, envelope);
            _dummyObj.position.set(sm.x, sm.y, sm.z);
            _dummyObj.rotation.set(sm.rot, sm.rot * 0.7, 0);
            _dummyObj.scale.set(sc, sc, sc);
          }
        } else {
          _dummyObj.position.set(0, -100, 0);
          _dummyObj.scale.set(0.001, 0.001, 0.001);
        }
        _dummyObj.updateMatrix();
        sMesh.setMatrixAt(i, _dummyObj.matrix);
      }
      sMesh.instanceMatrix.needsUpdate = true;
    }

    // Update 3D Bullet Impact Flashes
    if (impactsMeshRef.current) {
      const iMesh = impactsMeshRef.current;
      const pool = impactPoolRef.current;
      for (let i = 0; i < pool.length; i++) {
        const im = pool[i];
        if (im.active) {
          im.life -= dt;
          if (im.life <= 0) {
            im.active = false;
            _dummyObj.position.set(0, -100, 0);
            _dummyObj.scale.set(0.001, 0.001, 0.001);
          } else {
            const sc = im.size * (im.life / im.maxLife);
            _dummyObj.position.set(im.x, im.y, im.z);
            _dummyObj.rotation.set(im.life * 10, im.life * 7, 0);
            _dummyObj.scale.set(sc, sc, sc);
            _tmpColor.set(im.color);
            iMesh.setColorAt(i, _tmpColor);
          }
        } else {
          _dummyObj.position.set(0, -100, 0);
          _dummyObj.scale.set(0.001, 0.001, 0.001);
        }
        _dummyObj.updateMatrix();
        iMesh.setMatrixAt(i, _dummyObj.matrix);
      }
      iMesh.instanceMatrix.needsUpdate = true;
      if (iMesh.instanceColor) iMesh.instanceColor.needsUpdate = true;
    }

    // Update Temporary Floor & Wall Crimson Splatter Decals (fade out cleanly for performance!)
    if (decalsMeshRef.current) {
      const dMesh = decalsMeshRef.current;
      const pool = decalPoolRef.current;
      for (let i = 0; i < pool.length; i++) {
        const d = pool[i];
        if (d.active) {
          d.life -= dt;
          if (d.life <= 0) {
            d.active = false;
            _dummyObj.position.set(0, -100, 0);
            _dummyObj.scale.set(0.001, 0.001, 0.001);
          } else {
            const fade = d.life < 1.6 ? Math.max(0.02, d.life / 1.6) : 1.0;
            _dummyObj.position.set(d.x, d.y, d.z);
            _dummyObj.rotation.set(d.rotX, d.rotY, d.rotZ);
            _dummyObj.scale.set(d.sizeX * fade, d.sizeZ * fade, 1);
          }
        } else {
          _dummyObj.position.set(0, -100, 0);
          _dummyObj.scale.set(0.001, 0.001, 0.001);
        }
        _dummyObj.updateMatrix();
        dMesh.setMatrixAt(i, _dummyObj.matrix);
      }
      dMesh.instanceMatrix.needsUpdate = true;
    }

    // ------------------------------------------------------------------
    // 10. Throttled HUD Sync (~14 Hz)
    // ------------------------------------------------------------------
    sim.hudTimer += dt;
    if (sim.hudTimer >= 0.07) {
      sim.hudTimer = 0;
      const s0 = sim.slots[0];
      const s1 = sim.slots[1];
      const cur = sim.slots[sim.activeSlot] ?? sim.slots[0];
      const curSpec = WEAPONS[cur.id];
      const reloadStageAr =
        sim.reloadTimer > 0
          ? cur.id === 'american_colt'
            ? sim.reloadStage <= 1
              ? 'إخراج المخزن الفارغ من المقبض...'
              : sim.reloadStage === 2
                ? 'إدخال مخزن الكولت الجديد...'
                : 'سحب وإطلاق السلايد لتلقيم الطلقة...'
            : cur.id === 'auto_shotgun'
              ? sim.reloadStage <= 1
                ? 'فك خزان الأسطوانة الفارغ...'
                : sim.reloadStage === 2
                  ? 'تركيب خزان 12G ممتلئ...'
                  : 'سحب وإطلاق مقبض الترباس...'
              : sim.reloadStage <= 1
                ? 'سحب المخزن الفارغ...'
                : sim.reloadStage === 2
                  ? 'إدخال المخزن الممتلئ...'
                  : 'سحب الترباس...'
          : null;
      // Compute player-heading-relative tactical radar blips for the Minimap (up to 12 nearest zombies)
      const radarRange = 22;
      const rCos = Math.cos(sim.rotY);
      const rSin = Math.sin(sim.rotY);
      const radarBlips: Array<{rx: number; rz: number; isBrute: boolean}> = [];
      zombiesMapRef.current.forEach((zt) => {
        if (radarBlips.length >= 12 || !zt.body || !isBodyAlive(zt.body)) return;
        const zp = zt.body.translation();
        const wx = zp.x - sim.playerPos.x;
        const wz = zp.z - sim.playerPos.z;
        // Transform world delta into player local right (+X) and forward (-Z)
        const localRight = wx * rCos - wz * rSin;
        const localBack = wx * rSin + wz * rCos;
        const rx = THREE.MathUtils.clamp(localRight / radarRange, -0.92, 0.92);
        const rz = THREE.MathUtils.clamp(localBack / radarRange, -0.92, 0.92);
        radarBlips.push({
          rx,
          rz,
          isBrute:
            zt.spec.archetype === 'brute' ||
            zt.spec.archetype === 'bloater' ||
            zt.spec.archetype === 'dragon',
        });
      });

      // Project Active Mystery Box & Power Switch onto Minimap Radar (clamped to rim!)
      const toRadarCoord = (tx: number, tz: number) => {
        const wx = tx - sim.playerPos.x;
        const wz = tz - sim.playerPos.z;
        const localRight = wx * rCos - wz * rSin;
        const localBack = wx * rSin + wz * rCos;
        return {
          rx: THREE.MathUtils.clamp(localRight / radarRange, -0.92, 0.92),
          rz: THREE.MathUtils.clamp(localBack / radarRange, -0.92, 0.92),
        };
      };
      const curBoxSpot = mapCfg.mysteryBoxSpots[sim.activeBoxIdx];
      const boxRadarPos = toRadarCoord(
        curBoxSpot.position[0],
        curBoxSpot.position[2],
      );
      const powerRadarPos = sim.powerOn
        ? null
        : toRadarCoord(mapCfg.powerSwitch[0], mapCfg.powerSwitch[2]);
      const companionRadarPos = toRadarCoord(
        sim.goofyPos.x,
        sim.goofyPos.z,
      );
      const upgradeMachineRadarPos =
        mapCfg.upgradeMachine && sim.powerOn
          ? toRadarCoord(mapCfg.upgradeMachine[0], mapCfg.upgradeMachine[2])
          : null;

      let campaignObjectiveAr: string | null = null;
      let campaignDifficultyAr: string | null = null;
      let campaignRadarTarget: {rx: number; rz: number} | null = null;
      let solarRadarPos: {rx: number; rz: number} | null = null;
      let sisiRadarPos: {rx: number; rz: number} | null = null;
      let sisiDistanceM: number | null = null;
      let nextRouteStep: 'solar_piece' | 'solar_door' | 'stairs' | 'garden' | 'none' =
        'none';

      if (gameMode === 'campaign') {
        const sCfg =
          sim.campaignStage === 1 && sim.campaignSubStage === 'lounge'
            ? CAMPAIGN_LOUNGE_WAVE
            : CAMPAIGN_STAGES[sim.campaignStage];
        campaignDifficultyAr = sCfg.difficultyAr;
        const [sx, , sz] = CAMPAIGN_MAP_LOCATIONS.sisiLocation;
        sisiRadarPos = toRadarCoord(sx, sz);
        sisiDistanceM = Math.max(
          1,
          Math.round(Math.hypot(sx - sim.playerPos.x, sz - sim.playerPos.z)),
        );

        if (sim.campaignStage === 1 && sim.campaignSubStage === 'corridor') {
          if (!sim.solarPieceCollected) {
            solarRadarPos = toRadarCoord(
              CAMPAIGN_MAP_LOCATIONS.solarPiecePos[0],
              CAMPAIGN_MAP_LOCATIONS.solarPiecePos[2],
            );
            nextRouteStep = 'solar_piece';
            campaignObjectiveAr = sim.corridorCleared
              ? 'التقط قطعة الطاقة الشمسية ☀ من الغرفة ٣ ثم ضعها في آلية الباب! • Grab Solar Piece (Room 3)'
              : sCfg.objectiveAr;
            campaignRadarTarget = solarRadarPos;
          } else {
            solarRadarPos = toRadarCoord(
              CAMPAIGN_MAP_LOCATIONS.solarMechanismPos[0],
              CAMPAIGN_MAP_LOCATIONS.solarMechanismPos[2],
            );
            nextRouteStep = 'solar_door';
            campaignObjectiveAr = sim.corridorCleared
              ? sCfg.transitionObjectiveAr
              : 'طهّر ما تبقى من الـ40 زومبي بالممر ثم ضع قطعة الطاقة الشمسية ☀ في الباب!';
            campaignRadarTarget = solarRadarPos;
          }
        } else if (sim.campaignStage === 1 && sim.campaignSubStage === 'lounge') {
          campaignObjectiveAr =
            sim.campaignPhase === 'transition'
              ? sCfg.transitionObjectiveAr
              : sCfg.objectiveAr;
          campaignRadarTarget = toRadarCoord(-17.5, 6.2);
          nextRouteStep = 'stairs';
        } else if (sim.campaignStage === 2) {
          campaignObjectiveAr =
            sim.campaignPhase === 'transition'
              ? sCfg.transitionObjectiveAr
              : sCfg.objectiveAr;
          if (sim.campaignPhase === 'transition') {
            campaignRadarTarget = toRadarCoord(0.0, -18.0);
            nextRouteStep = 'garden';
          } else if (sim.playerPos.y >= 2.4) {
            campaignRadarTarget = toRadarCoord(-17.5, -4.0);
            nextRouteStep = 'stairs';
          }
        } else if (sim.campaignStage === 3) {
          campaignObjectiveAr = sCfg.objectiveAr;
          if (sim.playerPos.z > -18.5) {
            campaignRadarTarget = toRadarCoord(0.0, -32.0);
            nextRouteStep = 'garden';
          }
        }

        if (nextRouteStep !== routeGuideStepRef.current) {
          routeGuideStepRef.current = nextRouteStep;
          setRouteGuideStep(nextRouteStep);
        }
      }

      onHudSync({
        hp: sim.hp,
        maxHp: maxHealth,
        shieldHp: sim.shieldHp,
        maxShieldHp: sim.maxShieldHp,
        boostEnergy: sim.boostEnergy,
        medkits: sim.medkits,
        maxMedkits: 4,
        isRegenerating: sim.isRegenerating,
        points: sim.points,
        wave: sim.wave,
        zombiesRemaining: sim.zombiesToSpawn + zombiesMapRef.current.size,
        activeSlot: sim.activeSlot,
        slot1Id: s0.id,
        slot1Ammo: s0.ammo,
        slot1Reserve: s0.reserve,
        slot1MaxAmmo: getEffectiveWeaponMagSize(
          s0.id,
          isConcreteUpgradeableWeapon(s0.id)
            ? (loadoutRef.current.customizations[s0.id]?.concreteLevel ?? 0)
            : 0,
        ),
        slot1UpgradeLevel: sim.weaponUpgrades[s0.id] ?? 0,
        slot2Id: s1 ? s1.id : null,
        slot2Ammo: s1 ? s1.ammo : 0,
        slot2Reserve: s1 ? s1.reserve : 0,
        slot2MaxAmmo: s1
          ? getEffectiveWeaponMagSize(
              s1.id,
              isConcreteUpgradeableWeapon(s1.id)
                ? (loadoutRef.current.customizations[s1.id]?.concreteLevel ?? 0)
                : 0,
            )
          : 0,
        slot2UpgradeLevel: s1 ? (sim.weaponUpgrades[s1.id] ?? 0) : 0,
        weaponId: cur.id,
        weaponUpgradeLevel: sim.weaponUpgrades[cur.id] ?? 0,
        hardcoreKills: hardcoreKillsRef.current,
        grozaUnlocked: grozaUnlockedRef.current,
        isMelee: Boolean(curSpec.isMelee),
        activeScope: activeScope.id,
        ammo: cur.ammo,
        reserveAmmo: cur.reserve,
        maxAmmo: getEffectiveWeaponMagSize(
          cur.id,
          isConcreteUpgradeableWeapon(cur.id)
            ? (loadoutRef.current.customizations[cur.id]?.concreteLevel ?? 0)
            : 0,
        ),
        grenades: sim.grenades,
        maxGrenades: MAX_GRENADES,
        reloading: sim.reloadTimer > 0,
        reloadStageAr,
        swapping: sim.swapTimer > 0,
        isAiming: sim.adsAlpha > 0.35,
        adsAlpha: sim.adsAlpha,
        isSprinting: sim.isSprinting,
        isCrouching: sim.isCrouching,
        isProne: sim.isProne,
        isSliding: sim.slideTimer > 0,
        bipodDeployed: sim.bipodDeployed,
        canDeployBipod:
          cur.id === 'mj3' || cur.id === 'heavy_support_mg',
        bipodArcRatio: sim.bipodArcRatio,
        barrelHeat: cur.id === 'mj3' ? sim.mj3BarrelHeat : 0,
        mj3RoundsFired: Math.floor(sim.mj3RoundsSinceCool),
        mj3OverheatLockSec: cur.id === 'mj3' ? sim.mj3OverheatLockTimer : 0,
        peekState: sim.peekState,
        canDoubleJump:
          dSpec.maxJumps >= 2 && !sim.isGrounded && sim.jumpsUsed === 1,
        kickCooldownRatio: Math.max(
          0,
          Math.min(1, 1 - sim.kickCooldown / 1.15),
        ),
        ownedPerks: sim.ownedPerks,
        stealthActiveSec: sim.stealthActiveTimer,
        stealthCooldownSec: sim.stealthCooldownTimer,
        thornCharges: sim.thornCharges,
        thornCooldownSec: sim.thornRechargeTimer,
        reviveReady: sim.reviveReady,
        mysteryRolling: sim.mysteryRolling,
        mysteryOffer: sim.mysteryOffer ? {...sim.mysteryOffer} : null,
        voiceLine: sim.voiceLine
          ? {
              ...sim.voiceLine,
              timeLeft: sim.voiceLineTimer,
              duration: sim.voiceLineDuration,
            }
          : null,
        powerOn: sim.powerOn,
        activeBoxRoomAr: curBoxSpot.roomNameAr,
        boxRadarPos,
        powerRadarPos,
        companionRadarPos,
        upgradeMachineRadarPos,
        nearbyPrompt,
        doublePointsSec: sim.doublePointsTimer,
        instaKillSec: sim.instaKillTimer,
        kaboomFlash: sim.kaboomFlash,
        toastAr: sim.toastAr,
        damageFlash: sim.damageFlash,
        damageDirAngleDeg: sim.damageDirAngleDeg,
        damageDirAlpha: sim.damageDirAlpha,
        radarBlips,
        playerFloor: getFloorForY(sim.playerPos.y, mapId),
        roomNameAr: getRoomNameAr(
          sim.playerPos.x,
          sim.playerPos.y,
          sim.playerPos.z,
          mapId,
        ),
        crosshairSpread: Math.min(
          1,
          (curSpec.spread * 3.5 + playerAnimRef.current.recoil * 0.55) *
            (1 - sim.adsAlpha * 0.65) *
            (sim.isProne ? 0.5 : sim.isCrouching ? 0.72 : 1),
        ),
        hitMarker: sim.hitMarker,
        hitMarkerHead: sim.hitMarkerHead,
        pointerLocked: lookDeltaRef.current.locked,
        elapsedSec: sim.elapsedSec,
        characterId: activeChar.id,
        characterLevel: activeChar.level,
        characterXp: activeChar.xp,
        characterXpNeeded: getXpForNextLevel(activeChar.level),
        abilityActiveSec: sim.abilityActiveTimer,
        abilityCooldownSec: sim.abilityCooldownTimer,
        allyActiveSec: sim.allyActiveTimer,
        mindControlAlpha: sim.mindControlAlpha,
        zoroHoverAlpha: sim.zoroHoverAlpha,
        zoroScaryVariant: sim.zoroScaryVariant,
        ahmedSpinStep: sim.ahmedSpinStep,
        shalbanTransferFlash: sim.shalbanTransferFlash,
        shalbanStance: sim.goofyStance,
        shalbanAbilityActiveSec: sim.goofyAbilityActiveTimer,
        shalbanAbilityCooldownSec: sim.goofyAbilityCooldown,
        shalbanBoostSec: sim.goofyBoostTimer,
        shalbanAbilityDisabled: Boolean(dSpec.disableShalbanAbility),
        difficulty,
        maxMagicPerks: dSpec.maxMagicPerks,
        maxJumps: dSpec.maxJumps,
        arenaAiFrozen: sim.arenaAiFrozen,
        arenaFps: Math.round(sim.arenaFps),
        gameMode,
        campaignChapter: 1,
        campaignStage: sim.campaignStage,
        campaignSubStage: sim.campaignSubStage,
        campaignObjectiveAr,
        campaignDifficultyAr,
        campaignRadarTarget,
        solarPieceCollected: sim.solarPieceCollected,
        solarDoorUnlocked: sim.solarDoorUnlocked,
        solarRadarPos,
        sisiRadarPos,
        sisiDistanceM,
        highwaySpeedKmh: 0,
        highwayProgressPct: 0,
        highwayCarsRemaining: 0,
        campaignCutsceneActive: false,
        campaignCutsceneKind: null,
        campaignCutsceneStep: 4,
        campaignCutsceneSpeakerId: null,
        campaignCutsceneSpeakerAr: null,
        campaignCutsceneTextAr: null,
        campaignCutsceneTextEn: null,
        campaignShowToBeContinued: false,
      });
    }
  });

  return (
    <group>
      {/* Dynamic Power-Reactive Lighting Boost once Main Electrical Power is ON! */}
      <ambientLight
        color={powerOn ? '#64748b' : '#2f3a4d'}
        intensity={powerOn ? 0.55 : 0.0}
      />

      {mapId === 'sezar_arena' ? (
        <SezarArenaEnvironment
          powerOn={powerOn}
          mysteryRolling={mysteryRolling}
          previewWeapon={previewWeapon}
          propsList={propsList}
          registerPropBody={registerPropBody}
        />
      ) : mapId === 'campaign_theater' ? (
        <CampaignTheaterEnvironment
          doorsOpen={doorsOpen}
          powerOn={powerOn}
          activeBoxIdx={activeBoxIdx}
          boxRelocating={boxRelocating}
          mysteryRolling={mysteryRolling}
          previewWeapon={previewWeapon}
          windowBoards={windowBoards}
          onRepairWindow={repairWindowById}
          propsList={propsList}
          registerPropBody={registerPropBody}
          showSisiObjective={gameMode === 'campaign' && !inCutscene}
          sisiCutsceneRef={sisiCutsceneAnimRef}
          windowsNonPenetrable={windowsNonPenetrable}
          solarPieceCollected={solarPieceCollected}
          routeGuideStep={inCutscene ? 'none' : routeGuideStep}
        />
      ) : mapId === 'forest_manor' ? (
        <ForestManorEnvironment
          doorsOpen={doorsOpen}
          powerOn={powerOn}
          activeBoxIdx={activeBoxIdx}
          boxRelocating={boxRelocating}
          mysteryRolling={mysteryRolling}
          previewWeapon={previewWeapon}
          windowBoards={windowBoards}
          onRepairWindow={repairWindowById}
          propsList={propsList}
          registerPropBody={registerPropBody}
        />
      ) : (
        <FacilityEnvironment
          doorsOpen={doorsOpen}
          powerOn={powerOn}
          activeBoxIdx={activeBoxIdx}
          boxRelocating={boxRelocating}
          mysteryRolling={mysteryRolling}
          previewWeapon={previewWeapon}
          windowBoards={windowBoards}
          onRepairWindow={repairWindowById}
          propsList={propsList}
          registerPropBody={registerPropBody}
        />
      )}

      {playerAlive && (
        <RigidBody
          ref={playerBodyRef}
          colliders={false}
          mass={2.4}
          type="dynamic"
          position={mapCfg.playerSpawn}
          linearDamping={0.1}
          lockRotations
          name="player">
          <CapsuleCollider
            args={[0.45, 0.36]}
            position={[0, 0.81, 0]}
            friction={0}
          />
        </RigidBody>
      )}

      {/* Dynamic Sweeping Warehouse Spotlight for the Animated Main Menu */}
      {gameState.status === 'START' && !armoryOpen && (
        <pointLight
          ref={menuSweepLightRef}
          color="#f59e0b"
          intensity={32}
          distance={26}
          decay={1.2}
          position={[4, 6, -9]}
        />
      )}

      {/* Night Vision (NVG) Dynamic Illuminator Light (illuminates dark rooms when NVG Scope ADS is active!) */}
      <pointLight
        ref={nvgLightRef}
        color="#4ade80"
        intensity={0}
        distance={38}
        decay={1.0}
        castShadow={false}
      />

      {/* Interactive 360° 3D Armory Weapon Inspection Stage (Pre-Start) */}
      {gameState.status === 'START' && armoryOpen && (() => {
        const cust = loadout.customizations[armoryPreviewWeapon];
        return (
          <ArmoryShowcase3D
            weaponId={armoryPreviewWeapon}
            stockId={(cust?.stock ?? 'standard') as StockId}
            scopeId={(cust?.scope ?? 'hybrid_laser') as ScopeId}
            concreteLevel={(cust?.concreteLevel ?? 0) as ConcreteTier}
            orbitRef={armoryOrbitRef}
          />
        );
      })()}

      {/* Campaign Mode Opening Cutscene 3D Actor (Sezar cleaning M416 & hugging Shalban in Room 4!) */}
      {gameMode === 'campaign' && (
        <CampaignSezarCutscene3D animRef={sezarCutsceneAnimRef} />
      )}

      {/* Multi-Part 3D First-Person BodyCam Weapon Rig (with 4-stage reload, bipod & 5 new scopes!) */}
      {playerAlive &&
        gameState.status !== 'START' &&
        !inCutscene &&
        (() => {
          const displayCust = loadout.customizations[weaponId];
          const backCust = backWeaponId
            ? loadout.customizations[backWeaponId]
            : undefined;
          const charVisual = CHARACTERS[characterId];
          return (
            <BodyCamWeaponRig
              weaponId={weaponId}
              stockId={(displayCust?.stock ?? 'standard') as StockId}
              scopeId={(displayCust?.scope ?? 'hybrid_laser') as ScopeId}
              concreteLevel={
                (isConcreteUpgradeableWeapon(weaponId)
                  ? (displayCust?.concreteLevel ?? 0)
                  : 0) as ConcreteTier
              }
              upgradeLevel={activeUpgradeLevel}
              backWeaponId={backWeaponId}
              backStockId={backCust?.stock}
              backScopeId={backCust?.scope}
              sleeveColor={charVisual.sleeveColor}
              gloveColor={charVisual.gloveColor}
              skinColor={charVisual.skinColor}
              leanMuscularBuild={characterId === 'zoro'}
              zoroScaryVariant={characterId === 'zoro' ? zoroScaryVariant : null}
              hideMag={hideMag}
              animRef={playerAnimRef}
              rigRef={fpsRigRef}
            />
          );
        })()}

      {/* Kasia's Summoned 3D M416 AI Companion */}
      <AllyCompanion3D allyRef={allyGroupRef} animRef={allyAnimRef} />

      {/* Permanent Goofy Dim-Witted AI Companion ("شلبان • Shalban") for ALL Characters! */}
      <GoofyCompanion3D companionRef={goofyGroupRef} animRef={goofyAnimRef} />

      {/* Shalban's 3-Minute Flying Glowing Yellow Point-Transfer Aura Orb & Trail */}
      <ShalbanYellowAuraFlight3D flightRef={shalbanAuraFlightRef} />

      {/* Zoro's Demonic Black Aura 3D Vortex & Swirling Shadow Tendrils */}
      <DemonicBlackAura3D auraRef={demonicAuraRef} />

      {/* Ahmed Youssef's Oversized Red 3D Umbrella (3× 360° Spins!) */}
      <AhmedRedUmbrella3D umbrellaRef={ahmedUmbrellaRef} />

      {/* Sisi's Wrath Expanding Shockwave Ring */}
      <WrathShockwave3D waveRef={wrathWaveRef} />

      {/* Mechanical Multi-Stage Explosion Rig & Live 3D Frag Grenade */}
      <MechanicalExplosion3D blastRef={blastRef} />
      <ActiveGrenade3D grenadeRef={grenadeVisRef} />

      {zombies.map((z) => (
        <ZombieActor
          key={z.id}
          spec={z}
          registerZombie={registerZombie}
          visionModeRef={visionModeRef}
        />
      ))}

      {powerupDrops.map((drop) => (
        <PowerupDrop3D
          key={drop.id}
          drop={drop}
          elapsedSecRef={elapsedSecRef}
        />
      ))}

      {ragdolls.map((rd) => (
        <ArticulatedRagdoll key={rd.id} ragdoll={rd} />
      ))}

      <instancedMesh
        ref={particlesMeshRef}
        args={[undefined, undefined, MAX_PARTICLES]}
        frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial />
      </instancedMesh>

      <instancedMesh
        ref={tracersMeshRef}
        args={[undefined, undefined, MAX_TRACERS]}
        frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      <instancedMesh
        ref={casingsMeshRef}
        args={[undefined, undefined, MAX_CASINGS]}
        frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial metalness={0.75} roughness={0.3} />
      </instancedMesh>

      {/* Zero-GC Instanced Barrel Muzzle Smoke Puffs */}
      <instancedMesh
        ref={smokeMeshRef}
        args={[undefined, undefined, MAX_SMOKE]}
        frustumCulled={false}>
        <dodecahedronGeometry args={[0.5, 0]} />
        <meshLambertMaterial
          color="#cbd5e1"
          transparent
          opacity={0.32}
          depthWrite={false}
        />
      </instancedMesh>

      {/* Zero-GC Instanced Bullet Impact Flash Sparks */}
      <instancedMesh
        ref={impactsMeshRef}
        args={[undefined, undefined, MAX_IMPACTS]}
        frustumCulled={false}>
        <octahedronGeometry args={[0.6, 0]} />
        <meshBasicMaterial />
      </instancedMesh>

      {/* Zero-GC Temporary Floor & Wall Crimson Splatter Decals */}
      <instancedMesh
        ref={decalsMeshRef}
        args={[undefined, undefined, MAX_DECALS]}
        frustumCulled={false}>
        <circleGeometry args={[0.5, 9]} />
        <meshBasicMaterial
          color="#7f1d1d"
          transparent
          opacity={0.78}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  );
}

function GraphicsController({
  graphicsSettings,
}: {
  graphicsSettings: GraphicsSettings;
}) {
  const gl = useThree((s) => s.gl);
  const setDpr = useThree((s) => s.setDpr);
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    if (gl) {
      gl.shadowMap.enabled = graphicsSettings.shadows;
      gl.shadowMap.needsUpdate = true;
    }
    if (typeof setDpr === 'function') {
      const targetDpr = Math.max(
        0.65,
        Math.min(
          typeof window !== 'undefined'
            ? Math.max(1.35, window.devicePixelRatio || 1)
            : 1.35,
          graphicsSettings.resolutionScale,
        ),
      );
      setDpr(targetDpr);
    }
    if (typeof invalidate === 'function') {
      invalidate();
    }
  }, [gl, setDpr, invalidate, graphicsSettings.shadows, graphicsSettings.resolutionScale]);

  return null;
}

function SunLight({
  shadows,
  preset,
}: {
  shadows: boolean;
  preset: GraphicsSettings['preset'];
}) {
  const lightRef = useRef<THREE.DirectionalLight>(null);
  const {camera} = useThree();
  const mapRes = preset === 'high' ? 1024 : 512;

  useFrame(() => {
    const light = lightRef.current;
    if (!light) return;
    camera.getWorldDirection(_sunForward);
    _sunFocus
      .copy(camera.position)
      .addScaledVector(_sunForward, SUN_FOCUS_DISTANCE);
    _sunFocus.y = 0;

    light.position.set(
      _sunFocus.x + SUN_OFFSET[0],
      _sunFocus.y + SUN_OFFSET[1],
      _sunFocus.z + SUN_OFFSET[2],
    );
    light.target.position.copy(_sunFocus);
    light.target.updateMatrixWorld();
  });

  return (
    <directionalLight
      ref={lightRef}
      intensity={getConfig('sunIntensity')}
      color={getConfig('sunColor')}
      castShadow={shadows}
      shadow-mapSize={[mapRes, mapRes]}
      shadow-camera-near={0.5}
      shadow-camera-far={72}
      shadow-camera-left={-SUN_SHADOW_EXTENT}
      shadow-camera-right={SUN_SHADOW_EXTENT}
      shadow-camera-top={SUN_SHADOW_EXTENT}
      shadow-camera-bottom={-SUN_SHADOW_EXTENT}
      shadow-bias={-0.0005}
      shadow-normalBias={0.02}
    />
  );
}

function canCreateWebGLContext(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const probeCanvas = document.createElement('canvas');
    probeCanvas.width = 1;
    probeCanvas.height = 1;
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    probeCanvas.width = 0;
    probeCanvas.height = 0;
    return true;
  } catch {
    return false;
  }
}

function WebGlUnavailableFallback() {
  return (
    <div
      role="alert"
      dir="rtl"
      className="w-full h-full flex items-center justify-center bg-zinc-950 text-zinc-300 p-6 text-center text-sm">
      الرسوميات ثلاثية الأبعاد (WebGL2) غير متوفرة في هذا المتصفح حالياً.
    </div>
  );
}

const WEBGL_CONTEXT_ERROR_RE = /webgl2? context/i;

class CanvasErrorBoundary extends Component<
  {children: React.ReactNode},
  {error: Error | null}
> {
  state: {error: Error | null} = {error: null};

  static getDerivedStateFromError(error: Error) {
    return {error};
  }

  componentDidCatch(error: Error) {
    if (WEBGL_CONTEXT_ERROR_RE.test(error?.message ?? '')) {
      console.error(error);
    }
  }

  render() {
    const {error} = this.state;
    if (error) {
      if (!WEBGL_CONTEXT_ERROR_RE.test(error.message ?? '')) {
        throw error;
      }
      return <WebGlUnavailableFallback />;
    }
    return this.props.children;
  }
}

function CanvasSleepInvalidator({
  paused,
  visible,
}: {
  paused: boolean;
  visible: boolean;
}) {
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const clock = useThree((s) => s.clock);
  const frameloop = useThree((s) => s.frameloop);
  const maxElapsedRef = useRef(0);
  const prevFrameloopRef = useRef(frameloop);

  useFrame((state, delta) => {
    const frameClock = state?.clock;
    if (typeof frameClock?.elapsedTime !== 'number') return;
    if (frameClock.elapsedTime < maxElapsedRef.current) {
      const safeDelta = Number.isFinite(delta)
        ? Math.min(Math.max(delta, 0), 0.1)
        : 0;
      frameClock.elapsedTime = maxElapsedRef.current + safeDelta;
    }
    maxElapsedRef.current = frameClock.elapsedTime;
  }, -100);

  useEffect(() => {
    if (
      typeof clock?.elapsedTime === 'number' &&
      clock.elapsedTime < maxElapsedRef.current
    ) {
      clock.elapsedTime = maxElapsedRef.current;
    }
    const prevFrameloop = prevFrameloopRef.current;
    prevFrameloopRef.current = frameloop;
    if (!visible || frameloop === 'never' || typeof invalidate !== 'function') {
      return;
    }
    if (paused || prevFrameloop !== 'always') {
      invalidate();
    }
    if (!paused) return;
    const canvas = gl?.domElement;
    if (typeof canvas?.addEventListener !== 'function') return;
    const handleRestored = () => invalidate();
    canvas.addEventListener('webglcontextrestored', handleRestored);
    return () => {
      canvas.removeEventListener('webglcontextrestored', handleRestored);
    };
  }, [clock, frameloop, gl, invalidate, paused, visible]);

  return null;
}

const INITIAL_CAMERA_CONFIG = {
  fov: getConfig('fov'),
  near: 0.06,
  far: 180,
  position: [
    MAP_LOCATIONS.playerSpawn[0],
    getConfig('cameraY'),
    MAP_LOCATIONS.playerSpawn[2],
  ] as [number, number, number],
};

export interface GameProps {
  gameMode: GameMode;
  difficulty: DifficultyId;
  mapId: MapId;
  graphicsSettings: GraphicsSettings;
  gameState: GameState;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
  gameStateRef: MutableRefObject<GameState>;
  externalInputRef: MutableRefObject<InputSnapshot>;
  touchRef: MutableRefObject<TouchState>;
  slotRequestRef: MutableRefObject<SlotRequest>;
  hudActionRef: MutableRefObject<HudActionQueue>;
  loadout: ArmoryLoadout;
  dualPistolsUnlocked: boolean;
  grozaUnlocked: boolean;
  hardcoreKills: number;
  onHardcoreKill: () => void;
  onCycleActiveScope: (weaponId: WeaponId) => void;
  onCampaignFinalComplete: () => void;
  characterId: CharacterId;
  characterLevel: number;
  characterXp: number;
  onEarnXp: (amount: number) => void;
  armoryOpen: boolean;
  armoryPreviewWeapon: WeaponId;
  armoryOrbitRef: MutableRefObject<ArmoryOrbitState>;
  assistOnRef: MutableRefObject<boolean>;
  isPaused: boolean;
  showWorldLabels: boolean;
  launchCountdown: number;
  onEarlyLaunchRelease: () => void;
  onHudSync: (hud: HudSnapshot) => void;
}

export function Game({
  gameMode,
  difficulty,
  mapId,
  graphicsSettings,
  gameState,
  setGameState,
  gameStateRef,
  externalInputRef,
  touchRef,
  slotRequestRef,
  hudActionRef,
  loadout,
  dualPistolsUnlocked,
  grozaUnlocked,
  hardcoreKills,
  onHardcoreKill,
  onCycleActiveScope,
  onCampaignFinalComplete,
  characterId,
  characterLevel,
  characterXp,
  onEarnXp,
  armoryOpen,
  armoryPreviewWeapon,
  armoryOrbitRef,
  assistOnRef,
  isPaused,
  showWorldLabels,
  launchCountdown,
  onEarlyLaunchRelease,
  onHudSync,
}: GameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useInput(containerRef, {enabled: true, externalInputRef});
  const lookDeltaRef = useRef({dx: 0, dy: 0, locked: false, wheelSwap: 0});
  const lastFreePointerRef = useRef<{x: number; y: number} | null>(null);
  const [webGlAvailable, setWebGlAvailable] = useState(canCreateWebGLContext);
  const isPageVisible = usePageVisibility();

  useEffect(() => {
    const onPointerLockChange = () => {
      const locked = Boolean(document.pointerLockElement);
      lookDeltaRef.current.locked = locked;
      if (!locked) {
        lastFreePointerRef.current = null;
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      if (isPaused || gameStateRef.current.status !== 'PLAYING') return;
      if (touchRef.current.usingTouch) return;
      if (document.pointerLockElement) {
        lookDeltaRef.current.dx += e.movementX;
        lookDeltaRef.current.dy += e.movementY;
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (isPaused || gameStateRef.current.status !== 'PLAYING') return;
      if (Math.abs(e.deltaY) > 4) {
        lookDeltaRef.current.wheelSwap = e.deltaY > 0 ? 1 : -1;
      }
    };

    document.addEventListener('pointerlockchange', onPointerLockChange);
    document.addEventListener('mousemove', onMouseMove);
    window.addEventListener('wheel', onWheel, {passive: true});
    return () => {
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      document.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('wheel', onWheel);
    };
  }, [isPaused, gameStateRef, touchRef]);

  useEffect(() => {
    if (isPaused || gameState.status !== 'PLAYING') {
      if (document.pointerLockElement) {
        try {
          document.exitPointerLock();
        } catch {}
      }
      lookDeltaRef.current.dx = 0;
      lookDeltaRef.current.dy = 0;
      lookDeltaRef.current.locked = false;
      lastFreePointerRef.current = null;
    }
  }, [isPaused, gameState.status]);

  const handleContainerPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'touch' || e.pointerType === 'pen') return;
      if (isPaused || gameStateRef.current.status !== 'PLAYING') return;
      lastFreePointerRef.current = {x: e.clientX, y: e.clientY};
      if (!document.pointerLockElement) {
        const canvas = containerRef.current?.querySelector('canvas');
        if (canvas && canvas.requestPointerLock) {
          Promise.resolve(canvas.requestPointerLock()).catch(() => {});
        }
      }
    },
    [isPaused, gameStateRef],
  );

  const handleContainerPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'touch' || e.pointerType === 'pen') return;
      if (isPaused || gameStateRef.current.status !== 'PLAYING') return;
      if (document.pointerLockElement) return;
      const prev = lastFreePointerRef.current;
      if (prev) {
        const dx = e.clientX - prev.x;
        const dy = e.clientY - prev.y;
        if (Math.abs(dx) < 120 && Math.abs(dy) < 120) {
          lookDeltaRef.current.dx += dx * 1.15;
          lookDeltaRef.current.dy += dy * 1.15;
        }
      }
      lastFreePointerRef.current = {x: e.clientX, y: e.clientY};
    },
    [isPaused, gameStateRef],
  );

  const handleContainerPointerLeave = useCallback(() => {
    lastFreePointerRef.current = null;
  }, []);

  const pgWindow =
    typeof window !== 'undefined' ? (window as PlaygroundWindow) : undefined;
  const isHeadlessRenderThrottled =
    pgWindow?.__PLAYGROUND_RENDER_ON_CAPTURE__ === true ||
    typeof pgWindow?.__PLAYGROUND_WRAP_WEBGL_RENDERER__ === 'function';

  const bgColor = useMemo(
    () => new THREE.Color(getConfig('backgroundColor')),
    [],
  );

  const createGlRenderer = useCallback(
    (defaultProps: Record<string, unknown>) => {
      try {
        const context =
          !defaultProps.context &&
          defaultProps.canvas instanceof HTMLCanvasElement
            ? (defaultProps.canvas.getContext('webgl2', {
                alpha: false,
                antialias: false,
                powerPreference: 'high-performance',
                preserveDrawingBuffer: false,
              }) ?? undefined)
            : undefined;
        const renderer = new THREE.WebGLRenderer({
          ...defaultProps,
          ...(context ? {context} : {}),
          alpha: false,
          antialias: false,
          powerPreference: 'high-performance',
          preserveDrawingBuffer: false,
        });
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.12;
        return renderer;
      } catch (err) {
        console.error(err);
        setWebGlAvailable(false);
        return new Promise<never>(() => {});
      }
    },
    [],
  );

  return (
    <div
      ref={containerRef}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={handleContainerPointerDown}
      onPointerMove={handleContainerPointerMove}
      onPointerLeave={handleContainerPointerLeave}
      className="w-full h-full canvas-wrapper cursor-crosshair">
      {webGlAvailable ? (
        <CanvasErrorBoundary>
          <Canvas
            frameloop={
              !isPageVisible
                ? 'never'
                : gameState.status === 'START'
                  ? 'always'
                  : isPaused && !isHeadlessRenderThrottled
                    ? 'demand'
                    : 'always'
            }
            shadows
            dpr={graphicsSettings.resolutionScale}
            camera={INITIAL_CAMERA_CONFIG}
            gl={createGlRenderer}
            style={{width: '100%', height: '100%', display: 'block'}}>
            <color attach="background" args={[bgColor]} />
            <fog
              attach="fog"
              args={[
                getConfig('backgroundColor'),
                19,
                graphicsSettings.viewDistance,
              ]}
            />
            <GraphicsController graphicsSettings={graphicsSettings} />
            <CanvasSleepInvalidator paused={isPaused} visible={isPageVisible} />
            <Suspense fallback={null}>
              {mapId === 'campaign_highway' ? (
                <HighwayChaseScene
                  difficulty={difficulty}
                  graphicsSettings={graphicsSettings}
                  gameState={gameState}
                  setGameState={setGameState}
                  gameStateRef={gameStateRef}
                  inputRef={inputRef}
                  touchRef={touchRef}
                  lookDeltaRef={lookDeltaRef}
                  slotRequestRef={slotRequestRef}
                  hudActionRef={hudActionRef}
                  loadout={loadout}
                  characterLevel={characterLevel}
                  characterXp={characterXp}
                  onEarnXp={onEarnXp}
                  onCampaignFinalComplete={onCampaignFinalComplete}
                  armoryOpen={armoryOpen}
                  armoryPreviewWeapon={armoryPreviewWeapon}
                  armoryOrbitRef={armoryOrbitRef}
                  assistOnRef={assistOnRef}
                  isPaused={isPaused}
                  onCycleActiveScope={onCycleActiveScope}
                  onHudSync={onHudSync}
                />
              ) : (
                <>
                  <ambientLight
                    color={getConfig('ambientColor')}
                    intensity={getConfig('ambientIntensity')}
                  />
                  <SunLight
                    shadows={graphicsSettings.shadows}
                    preset={graphicsSettings.preset}
                  />
                  <hemisphereLight
                    color={getConfig('hemiSkyColor')}
                    groundColor={getConfig('hemiGroundColor')}
                    intensity={getConfig('hemiIntensity')}
                  />
                  {/* Lightweight Shadow-Free Cool Rim Light for Crisp Zombie & Architecture Silhouette Contrast */}
                  <directionalLight
                    position={[-16, 15, -18]}
                    intensity={0.85}
                    color="#8fb7e8"
                    castShadow={false}
                  />

                  <Physics
                    gravity={[0, getConfig('gravity'), 0]}
                    paused={isPaused || gameState.status !== 'PLAYING'}
                    timeStep={1 / 60}
                    interpolate={false}>
                    <Scene
                      gameMode={gameMode}
                      difficulty={difficulty}
                      mapId={mapId}
                      graphicsSettings={graphicsSettings}
                      gameState={gameState}
                      setGameState={setGameState}
                      inputRef={inputRef}
                      touchRef={touchRef}
                      lookDeltaRef={lookDeltaRef}
                      slotRequestRef={slotRequestRef}
                      hudActionRef={hudActionRef}
                      loadout={loadout}
                      dualPistolsUnlocked={dualPistolsUnlocked}
                      grozaUnlocked={grozaUnlocked}
                      hardcoreKills={hardcoreKills}
                      onHardcoreKill={onHardcoreKill}
                      onCycleActiveScope={onCycleActiveScope}
                      onCampaignFinalComplete={onCampaignFinalComplete}
                      characterId={characterId}
                      characterLevel={characterLevel}
                      characterXp={characterXp}
                      onEarnXp={onEarnXp}
                      armoryOpen={armoryOpen}
                      armoryPreviewWeapon={armoryPreviewWeapon}
                      armoryOrbitRef={armoryOrbitRef}
                      assistOnRef={assistOnRef}
                      isPaused={isPaused}
                      showWorldLabels={showWorldLabels}
                      launchCountdown={launchCountdown}
                      onEarlyLaunchRelease={onEarlyLaunchRelease}
                      onHudSync={onHudSync}
                      gameStateRef={gameStateRef}
                    />
                  </Physics>
                </>
              )}
            </Suspense>
          </Canvas>
        </CanvasErrorBoundary>
      ) : (
        <WebGlUnavailableFallback />
      )}
    </div>
  );
}
