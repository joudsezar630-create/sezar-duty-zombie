// tslint:disable
/* eslint-disable */
import {
  Activity,
  Info,
  Play,
  RotateCw,
  Settings,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import type {ArmoryOrbitState} from './components/RagdollAndWeapons';
import {
  AHMED_YOUSSEF_COOLDOWN_SEC,
  CAMPAIGN_INTRO_BEATS,
  CAMPAIGN_STAGE2_INTRO_BEATS,
  CAMPAIGN_STAGES,
  CHARACTER_IDS,
  CHARACTERS,
  CONCRETE_TIERS,
  CONCRETE_UPGRADES,
  createDefaultLoadout,
  createDefaultRoster,
  DEFAULT_GRAPHICS_SETTINGS,
  DEFAULT_HUD_CONTROL_OVERRIDE,
  DEFAULT_HUD_SETTINGS,
  DIFFICULTIES,
  DIFFICULTY_IDS,
  getAhmedUmbrellaDamage,
  getAhmedUmbrellaRadius,
  getCaesarHealBonusPct,
  GRAPHICS_PRESETS,
  getConfig,
  getEffectiveWeaponMagSize,
  getFaresCooldown,
  getFaresDurationSec,
  getFaresReductionPct,
  getHudItemRect,
  getKasiaDurationSec,
  getSisiCooldown,
  getSisiRadius,
  getWeaponAmmoTypeLabel,
  getXpForNextLevel,
  getZoroDurationSec,
  HARDCORE_GROZA_KILLS_REQ,
  HUD_CONTROL_ITEMS,
  isConcreteUpgradeableWeapon,
  KASIA_COOLDOWN_SEC,
  MAGIC_PERKS,
  MAIN_MENU_TIPS,
  MAP_IDS,
  MAPS,
  MAX_CHARACTER_LEVEL,
  MAX_WEAPON_UPGRADES,
  MJ3_HEAT_THRESHOLD_ROUNDS,
  SCOPE_IDS,
  SCOPE_OPTIONS,
  SHALBAN_POINTS_PULL_COST,
  STOCK_IDS,
  STOCK_OPTIONS,
  THEME,
  WEAPON_CATEGORIES,
  WEAPON_IDS,
  WEAPON_UPGRADE_COLORS,
  WEAPON_UPGRADE_COST,
  WEAPONS,
  ZOMBIE_DEATH_AUDIO_CONFIG,
  ZORO_SCARY_FORMS,
} from './constants';
import {Game, type HudActionQueue, type SlotRequest} from './Game';
import {createInitialInputSnapshot, type InputSnapshot} from './input';
import {
  createTouchState,
  TouchControlsOverlay,
  useTouchMode,
  useTouchReset,
} from './TouchControls';
import type {
  ArenaCommand,
  ArmoryLoadout,
  CampaignChapter,
  CharacterExpression,
  CharacterId,
  CharacterRosterState,
  ConcreteTier,
  DifficultyId,
  GameMode,
  GraphicsPresetId,
  GraphicsSettings,
  HudControlId,
  HudControlOverride,
  HudSettings,
  HudSnapshot,
  MapId,
  ScopeId,
  ShalbanCommand,
  SpeakerId,
  StockId,
  WeaponId,
  ZombieArchetype,
} from './types';
import {
  gameAudio,
  GameState,
  MenuOverlay,
  useIsMobile,
  type ZombieDeathAudioStatus,
} from './utils/helper';
import {
  usePlayground,
  usePlaygroundGameLifecycle,
  usePlaygroundResume,
  useRpc,
} from './utils/usePlayground';

function createInitialHud(
  wave: number,
  roster: CharacterRosterState,
  mapId: MapId = 'warehouse',
  gameMode: GameMode = 'survival',
  dualPistolsUnlocked = false,
  grozaUnlocked = false,
  grozaConcreteLevel: ConcreteTier = 0,
  hardcoreKills = 0,
  campaignChapter: CampaignChapter = 1,
  difficulty: DifficultyId = 'normal',
): HudSnapshot {
  const maxHp = getConfig('maxHealth');
  const diffSpec = DIFFICULTIES[difficulty];
  const isCampaign = gameMode === 'campaign';
  const isArena = gameMode === 'sezar_arena';
  const isStage2Highway = isCampaign && campaignChapter === 2;
  const effCharId: CharacterId = isStage2Highway
    ? 'sisi'
    : isCampaign
      ? 'caesar'
      : roster.selected;
  const charProg = roster.progress[effCharId];
  const s1 = CAMPAIGN_STAGES[1];
  const useDualStarter = !isCampaign && !isArena && dualPistolsUnlocked;
  const startWithHardcoreGroza =
    !isCampaign && !isArena && difficulty === 'hardcore' && grozaUnlocked;
  const dualMag = WEAPONS.dual_pistols.magSize;
  const grozaMag = getEffectiveWeaponMagSize('groza', grozaConcreteLevel);
  const mj3Mag = WEAPONS.mj3.magSize;
  const slot1Id: WeaponId = isArena
    ? 'mj3'
    : isStage2Highway
      ? 'm1911'
      : useDualStarter
        ? 'dual_pistols'
        : 'baseball_bat';
  const slot2Id: WeaponId | null = isArena
    ? 'groza'
    : isStage2Highway
      ? 'mp5'
      : isCampaign
        ? 'm416'
        : startWithHardcoreGroza
          ? 'groza'
          : null;
  const activeWeaponId: WeaponId = isArena
    ? 'mj3'
    : isStage2Highway
      ? 'mp5'
      : isCampaign
        ? 'm416'
        : startWithHardcoreGroza
          ? 'groza'
          : slot1Id;
  const activeMag = isArena
    ? mj3Mag
    : isStage2Highway
      ? WEAPONS.mp5.magSize
      : isCampaign
        ? WEAPONS.m416.magSize
        : startWithHardcoreGroza
          ? grozaMag
          : useDualStarter
            ? dualMag
            : 0;
  return {
    hp: maxHp,
    maxHp,
    shieldHp: 0,
    maxShieldHp: 0,
    boostEnergy: 30,
    medkits: 3,
    maxMedkits: 4,
    isRegenerating: false,
    points: isArena
      ? 999999
      : isStage2Highway
        ? 400
        : isCampaign
          ? 250
          : getConfig('startingPoints'),
    wave: isArena ? 1 : isStage2Highway ? 2 : isCampaign ? 1 : wave,
    zombiesRemaining: isArena
      ? 0
      : isStage2Highway
        ? 10
        : isCampaign
          ? s1.totalZombies
          : 6 + wave * 3,
    activeSlot: isCampaign || startWithHardcoreGroza ? 1 : 0,
    slot1Id,
    slot1Ammo: isArena
      ? mj3Mag
      : isStage2Highway
        ? WEAPONS.m1911.magSize
        : useDualStarter
          ? dualMag
          : 0,
    slot1Reserve: isArena
      ? mj3Mag * 5
      : isStage2Highway
        ? WEAPONS.m1911.magSize * 8
        : useDualStarter
          ? dualMag * 8
          : 0,
    slot1MaxAmmo: isArena
      ? mj3Mag
      : isStage2Highway
        ? WEAPONS.m1911.magSize
        : useDualStarter
          ? dualMag
          : 0,
    slot1UpgradeLevel: 0,
    slot2Id,
    slot2Ammo: slot2Id ? (slot2Id === 'groza' ? grozaMag : WEAPONS[slot2Id].magSize) : 0,
    slot2Reserve: slot2Id
      ? (slot2Id === 'groza' ? grozaMag : WEAPONS[slot2Id].magSize) * 8
      : 0,
    slot2MaxAmmo: slot2Id ? (slot2Id === 'groza' ? grozaMag : WEAPONS[slot2Id].magSize) : 0,
    slot2UpgradeLevel: 0,
    weaponId: activeWeaponId,
    weaponUpgradeLevel: 0,
    hardcoreKills,
    grozaUnlocked,
    isMelee: activeWeaponId === 'baseball_bat',
    activeScope: 'hybrid_laser',
    ammo: activeMag,
    reserveAmmo: activeMag * 8,
    maxAmmo: activeMag,
    grenades: 4,
    maxGrenades: 4,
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
    powerOn: isArena,
    activeBoxRoomAr: isArena
      ? 'ساحة سيزار • Sezar Arena'
      : isCampaign
        ? 'ممر الغرف الفندقية (ط٢)'
        : 'غرفة متقدمة',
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
    playerFloor: isCampaign ? 2 : 1,
    roomNameAr: isArena
      ? 'ساحة سيزار • Sezar Arena'
      : isCampaign
        ? 'الطابق ٢ — الغرفة الفندقية ٤ • Room 4'
        : mapId === 'forest_manor'
          ? 'الطابق ١ — البهو الأرضي'
          : 'غرفة التحكم (غرفة ١)',
    crosshairSpread: 0.14,
    hitMarker: 0,
    hitMarkerHead: false,
    pointerLocked: false,
    elapsedSec: 0,
    characterId: effCharId,
    characterLevel: charProg.level,
    characterXp: charProg.xp,
    characterXpNeeded: getXpForNextLevel(charProg.level),
    abilityActiveSec: 0,
    abilityCooldownSec: 0,
    allyActiveSec: 0,
    mindControlAlpha: 0,
    zoroHoverAlpha: 0,
    zoroScaryVariant: null,
    ahmedSpinStep: 0,
    shalbanTransferFlash: 0,
    shalbanStance: 'follow',
    shalbanAbilityActiveSec: 0,
    shalbanAbilityCooldownSec: 0,
    shalbanBoostSec: 0,
    shalbanAbilityDisabled: Boolean(diffSpec.disableShalbanAbility),
    difficulty,
    maxMagicPerks: diffSpec.maxMagicPerks,
    maxJumps: diffSpec.maxJumps,
    arenaAiFrozen: false,
    arenaFps: 60,
    gameMode,
    campaignChapter,
    campaignStage: isStage2Highway ? 2 : 1,
    campaignSubStage: isStage2Highway ? 'highway' : 'corridor',
    campaignObjectiveAr: isStage2Highway
      ? 'سيزار يسوق المتور — دافعي بسيسي وصدّي سيارات الأمن!'
      : isCampaign
        ? s1.objectiveAr
        : null,
    campaignDifficultyAr: isStage2Highway
      ? 'مطاردة الطريق السريع • Highway Escape'
      : isCampaign
        ? s1.difficultyAr
        : null,
    campaignRadarTarget: null,
    solarPieceCollected: isStage2Highway,
    solarDoorUnlocked: isStage2Highway,
    solarRadarPos: null,
    sisiRadarPos: null,
    sisiDistanceM: null,
    highwaySpeedKmh: 0,
    highwayProgressPct: 0,
    highwayCarsRemaining: isStage2Highway ? 10 : 0,
    campaignCutsceneActive: isCampaign,
    campaignCutsceneKind: isStage2Highway
      ? 'stage2_intro'
      : isCampaign
        ? 'intro'
        : null,
    campaignCutsceneStep: 0,
    campaignCutsceneSpeakerId: isStage2Highway
      ? CAMPAIGN_STAGE2_INTRO_BEATS[0].speakerId
      : isCampaign
        ? CAMPAIGN_INTRO_BEATS[0].speakerId
        : null,
    campaignCutsceneSpeakerAr: isStage2Highway
      ? CAMPAIGN_STAGE2_INTRO_BEATS[0].speakerAr
      : isCampaign
        ? CAMPAIGN_INTRO_BEATS[0].speakerAr
        : null,
    campaignCutsceneTextAr: isStage2Highway
      ? CAMPAIGN_STAGE2_INTRO_BEATS[0].textAr
      : isCampaign
        ? CAMPAIGN_INTRO_BEATS[0].textAr
        : null,
    campaignCutsceneTextEn: isStage2Highway
      ? CAMPAIGN_STAGE2_INTRO_BEATS[0].textEn
      : isCampaign
        ? CAMPAIGN_INTRO_BEATS[0].textEn
        : null,
    campaignShowToBeContinued: false,
  };
}

function formatBodyCamTime(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const secs = sec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}

function tryLockLandscape(): void {
  try {
    const orient = screen?.orientation as
      | (ScreenOrientation & {lock?: (type: string) => Promise<void>})
      | undefined;
    if (orient && typeof orient.lock === 'function') {
      Promise.resolve(orient.lock('landscape')).catch(() => {});
    }
  } catch {}
}

/** Stylized vector portrait badge for each hero + Shalban the goofy companion! */
function CharacterPortrait({
  id,
  expression = 'normal',
  sizeClass = 'w-12 h-12 sm:w-14 sm:h-14',
  zoroForm = null,
}: {
  id: SpeakerId;
  expression?: CharacterExpression;
  sizeClass?: string;
  zoroForm?: number | null;
}) {
  if (id === 'security') {
    return (
      <svg
        viewBox="0 0 64 64"
        className={`${sizeClass} rounded-lg border-2 shrink-0`}
        style={{
          borderColor: '#38bdf8',
          backgroundColor: '#0b1324',
        }}>
        {/* Red & Blue Flashing Quarantine Siren Glow */}
        <circle cx="14" cy="14" r="9" fill="#ef4444" opacity="0.32" />
        <circle cx="50" cy="14" r="9" fill="#3b82f6" opacity="0.34" />
        {/* Armored Tactical Shoulders */}
        <path d="M8 64 C10 47, 21 43, 32 43 C43 43, 54 47, 56 64 Z" fill="#172554" />
        <rect x="22" y="48" width="20" height="5" rx="1.5" fill="#f59e0b" />
        {/* Riot Helmet & Dark Quarantine Visor */}
        <path d="M17 31 C16 11, 48 11, 47 31 Z" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />
        <rect x="20" y="22" width="24" height="10" rx="3" fill="#020617" stroke="#38bdf8" strokeWidth="1.2" />
        <line x1="23" y1="25" x2="34" y2="25" stroke="#7dd3fc" strokeWidth="1.3" opacity="0.8" />
        {/* Respirator Mask */}
        <rect x="24" y="33" width="16" height="9" rx="3" fill="#334155" stroke="#94a3b8" strokeWidth="1" />
        <circle cx="28" cy="37.5" r="2.2" fill="#0f172a" />
        <circle cx="36" cy="37.5" r="2.2" fill="#0f172a" />
      </svg>
    );
  }
  if (id === 'shalban') {
    const shocked = expression === 'panicked';
    return (
      <svg
        viewBox="0 0 64 64"
        className={`${sizeClass} rounded-lg border shrink-0`}
        style={{
          borderColor: shocked ? '#f97316' : 'rgba(250, 204, 21, 0.7)',
          backgroundColor: 'rgba(19, 34, 38, 0.45)',
        }}>
        {/* Patched Teal Vest Shoulders */}
        <path d="M10 64 C12 48, 22 44, 32 44 C42 44, 52 48, 54 64 Z" fill="#0f766e" />
        <rect x="20" y="50" width="24" height="5" rx="2" fill="#facc15" />
        {/* Neck & Goofy Face */}
        <rect x="27" y="36" width="10" height="10" rx="3" fill="#e8be9e" />
        <circle cx="32" cy="28" r="13" fill="#e8be9e" />
        {/* Crooked Oversized Yellow Hard-Hat (pops upward when comically shocked!) */}
        <g transform={shocked ? 'translate(0,-3) rotate(-18 32 20)' : 'rotate(-11 32 20)'}>
          <path d="M15 24 C16 8, 48 8, 49 24 Z" fill="#facc15" stroke="#ca8a04" strokeWidth="1.5" />
          <rect x="13" y="21" width="38" height="4.5" rx="2" fill="#eab308" />
          <circle cx="32" cy="16" r="3.5" fill="#fef08a" stroke="#1e293b" strokeWidth="1.2" />
        </g>
        {shocked ? (
          <>
            {/* Dramatic betrayed wide-eyed shock! */}
            <circle cx="26" cy="28" r="4.8" fill="#ffffff" stroke="#1e293b" strokeWidth="1.2" />
            <circle cx="38" cy="28" r="4.8" fill="#ffffff" stroke="#1e293b" strokeWidth="1.2" />
            <circle cx="26" cy="28" r="1.4" fill="#111827" />
            <circle cx="38" cy="28" r="1.4" fill="#111827" />
            <ellipse cx="32" cy="36.5" rx="4.5" ry="3.6" fill="#7f1d1d" stroke="#fde047" strokeWidth="1" />
          </>
        ) : (
          <>
            {/* Mismatched Wide Googly Eyes + Cheerful Buck-Toothed Grin */}
            <circle cx="26" cy="28" r="4.2" fill="#ffffff" stroke="#1e293b" strokeWidth="1.1" />
            <circle cx="38" cy="29" r="3.1" fill="#ffffff" stroke="#1e293b" strokeWidth="1.1" />
            <circle cx="27" cy="27.5" r="1.5" fill="#111827" />
            <circle cx="37.2" cy="29.6" r="1.3" fill="#111827" />
            <path d="M25 35 Q32 40 39 35" stroke="#7f1d1d" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            <rect x="30" y="35.5" width="4" height="3.2" rx="0.8" fill="#ffffff" />
          </>
        )}
      </svg>
    );
  }
  const c = CHARACTERS[id];
  const isPanicked = expression === 'panicked';
  const isEmotional = expression === 'emotional';
  const isSerious = expression === 'serious';
  return (
    <svg
      viewBox="0 0 64 64"
      className={`${sizeClass} rounded-lg border-2 shrink-0`}
      style={{
        borderColor: isPanicked
          ? '#ef4444'
          : isSerious && id === 'sisi'
            ? '#7e22ce'
            : c.accentColor,
        backgroundColor: isPanicked
          ? '#2a0a12'
          : isSerious && id === 'sisi'
            ? '#12071d'
            : '#0f141c',
      }}>
      {/* Shoulders / Tactical Jacket */}
      <path d="M10 64 C12 48, 22 44, 32 44 C42 44, 52 48, 54 64 Z" fill={c.outfitColor} />
      <path d="M26 44 L32 54 L38 44 Z" fill={c.accentColor} opacity="0.85" />
      {/* Neck & Face */}
      <rect x="27" y="36" width="10" height="10" rx="3" fill={c.skinColor} />
      <circle cx="32" cy="26" r="13" fill={c.skinColor} />
      {/* Distinct Hair / Helmet Silhouettes */}
      {id === 'caesar' && (
        <>
          <path d="M19 24 C19 12, 45 12, 45 24 L43 18 L21 18 Z" fill={c.hairColor} />
          {isEmotional ? (
            <>
              {/* Concerned / wistful eyebrows & soft expression */}
              <path d="M22 23 L29 21" stroke="#111827" strokeWidth="2" strokeLinecap="round" />
              <path d="M42 23 L35 21" stroke="#111827" strokeWidth="2" strokeLinecap="round" />
              <circle cx="26" cy="26.5" r="2.2" fill="#111827" />
              <circle cx="38" cy="26.5" r="2.2" fill="#111827" />
              <path d="M28 34 Q32 32 36 34" stroke="#7c2d12" strokeWidth="1.6" fill="none" />
            </>
          ) : (
            <>
              <rect x="23" y="24" width="6" height="3" rx="1" fill="#111827" />
              <rect x="35" y="24" width="6" height="3" rx="1" fill="#111827" />
            </>
          )}
        </>
      )}
      {id === 'sisi' && (
        <>
          {/* Bright lively side-twin hair & radiant expressive eyes */}
          <path d="M17 28 C16 11, 48 11, 47 28 C44 19, 20 19, 17 28 Z" fill={c.hairColor} />
          <circle cx="16" cy="31" r="5" fill={c.hairColor} />
          <circle cx="48" cy="31" r="5" fill={c.hairColor} />
          {isPanicked ? (
            <>
              {/* Wide panicked eyes, tiny shocked pupils, raised scared brows, sweat drop & screaming mouth! */}
              <path d="M21 21 Q25 18 29 21" stroke="#7f1d1d" strokeWidth="2" fill="none" />
              <path d="M35 21 Q39 18 43 21" stroke="#7f1d1d" strokeWidth="2" fill="none" />
              <circle cx="26" cy="26.5" r="4.2" fill="#ffffff" stroke="#1e1b4b" strokeWidth="1.3" />
              <circle cx="38" cy="26.5" r="4.2" fill="#ffffff" stroke="#1e1b4b" strokeWidth="1.3" />
              <circle cx="26" cy="26.5" r="1.3" fill="#1e1b4b" />
              <circle cx="38" cy="26.5" r="1.3" fill="#1e1b4b" />
              {/* Blue panic sweat drop */}
              <path d="M44 21 Q47 25 44 27 Q41 25 44 21 Z" fill="#38bdf8" />
              {/* Wide shocked open mouth */}
              <ellipse cx="32" cy="34.5" rx="4.2" ry="3.4" fill="#7f1d1d" stroke="#fecdd3" strokeWidth="1" />
            </>
          ) : isSerious ? (
            <>
              {/* Dark Purple & Black Aura Wisps + Serious Furrowed Brows & Composed Expression ("ملامحا جاده") */}
              <path d="M5 62 Q4 38 12 24 Q10 42 14 55 Z" fill="#090312" stroke="#7e22ce" strokeWidth="1" opacity="0.9" />
              <path d="M59 62 Q60 38 52 24 Q54 42 50 55 Z" fill="#090312" stroke="#7e22ce" strokeWidth="1" opacity="0.9" />
              <path d="M21 22.5 L29 24.5" stroke="#1f1215" strokeWidth="2.1" strokeLinecap="round" />
              <path d="M43 22.5 L35 24.5" stroke="#1f1215" strokeWidth="2.1" strokeLinecap="round" />
              <ellipse cx="26" cy="27" rx="2.8" ry="2.0" fill="#18122b" />
              <ellipse cx="38" cy="27" rx="2.8" ry="2.0" fill="#18122b" />
              <circle cx="26.5" cy="26.8" r="1.05" fill="#c084fc" />
              <circle cx="38.5" cy="26.8" r="1.05" fill="#c084fc" />
              <path d="M28 34 L36 34" stroke="#881337" strokeWidth="1.8" strokeLinecap="round" />
            </>
          ) : isEmotional ? (
            <>
              <path d="M22 23 L29 21.5" stroke="#9f1239" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M42 23 L35 21.5" stroke="#9f1239" strokeWidth="1.8" strokeLinecap="round" />
              <circle cx="26" cy="27" r="3" fill="#1e1b4b" />
              <circle cx="38" cy="27" r="3" fill="#1e1b4b" />
              <circle cx="27" cy="26" r="1.2" fill="#fff" />
              <circle cx="39" cy="26" r="1.2" fill="#fff" />
              <path d="M28 34.5 Q32 32.5 36 34.5" stroke="#be123c" strokeWidth="1.8" fill="none" />
            </>
          ) : (
            <>
              <circle cx="26" cy="27" r="3" fill="#1e1b4b" />
              <circle cx="38" cy="27" r="3" fill="#1e1b4b" />
              <circle cx="27" cy="26" r="1.1" fill="#fff" />
              <circle cx="39" cy="26" r="1.1" fill="#fff" />
              <path d="M28 33 Q32 36 36 33" stroke="#be123c" strokeWidth="1.8" fill="none" />
            </>
          )}
        </>
      )}
      {id === 'kasia' && (
        <>
          {/* Sleek asymmetric dark bob + stylish violet tactical visor */}
          <path d="M18 32 C17 11, 47 11, 46 30 L42 18 L22 22 Z" fill={c.hairColor} />
          <rect x="21" y="22" width="22" height="6" rx="2.5" fill="#7e22ce" stroke="#e9d5ff" strokeWidth="1" />
          <path d="M28 33 Q33 34 36 32" stroke="#9f1239" strokeWidth="1.8" fill="none" />
        </>
      )}
      {id === 'fares' && (
        <>
          {/* Armored Tactical Helmet + Amber Visor */}
          <path d="M18 25 C18 11, 46 11, 46 25 Z" fill="#365314" stroke="#a3e635" strokeWidth="1" />
          <rect x="22" y="22" width="20" height="6" rx="2" fill="#f59e0b" />
        </>
      )}
      {id === 'zoro' && (() => {
        const zf =
          zoroForm !== null && zoroForm !== undefined
            ? ((zoroForm % 4) + 4) % 4
            : null;
        if (zf === 0) {
          // SCARY FORM 0: Abyssal Shadow Veil — engulfed in black-violet smoke, glowing slit eyes & dark veins!
          return (
            <>
              <rect x="0" y="0" width="64" height="64" fill="#05020a" opacity="0.6" />
              <path d="M4 62 Q2 32 14 14 Q9 38 16 54 Z" fill="#030106" stroke="#7e22ce" strokeWidth="1.2" />
              <path d="M60 62 Q62 32 50 14 Q55 38 48 54 Z" fill="#030106" stroke="#7e22ce" strokeWidth="1.2" />
              <path d="M7 64 C9 46, 20 43, 32 43 C44 43, 55 46, 57 64 Z" fill="#2b1f33" />
              <path d="M17 64 L19 45 L32 49 L45 45 L47 64 Z" fill="#09070f" stroke="#581c87" strokeWidth="1.1" />
              <circle cx="32" cy="26" r="13.2" fill="#251c2e" />
              <path d="M18 24 C17 9, 47 9, 46 24 L42 15 L36 19 L31 13 L25 19 L20 16 Z" fill="#050308" />
              {/* Dark shadowy veins & fierce glowing crimson-violet slit eyes */}
              <path d="M20 31 L25 29 M44 31 L39 29" stroke="#581c87" strokeWidth="1.2" />
              <path d="M21 22 L29 25" stroke="#020105" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M43 22 L35 25" stroke="#020105" strokeWidth="2.4" strokeLinecap="round" />
              <ellipse cx="26" cy="27" rx="3.4" ry="1.6" fill="#020104" />
              <ellipse cx="38" cy="27" rx="3.4" ry="1.6" fill="#020104" />
              <ellipse cx="26" cy="27" rx="1.9" ry="0.9" fill="#f43f5e" />
              <ellipse cx="38" cy="27" rx="1.9" ry="0.9" fill="#f43f5e" />
              <path d="M25 34.5 Q32 31.5 39 34.5" stroke="#090412" strokeWidth="2.2" fill="none" />
            </>
          );
        }
        if (zf === 1) {
          // SCARY FORM 1: Hollow Phantom — pale ash-white eerie visage, hollow black eye voids & piercing white pinpoints!
          return (
            <>
              <rect x="0" y="0" width="64" height="64" fill="#03050a" opacity="0.65" />
              <path d="M5 62 Q7 30 16 12 Q12 40 18 55 Z" fill="#05070d" stroke="#cbd5e1" strokeWidth="1.1" />
              <path d="M59 62 Q57 30 48 12 Q52 40 46 55 Z" fill="#05070d" stroke="#cbd5e1" strokeWidth="1.1" />
              <path d="M7 64 C9 46, 20 43, 32 43 C44 43, 55 46, 57 64 Z" fill="#3b414f" />
              <path d="M17 64 L19 45 L32 49 L45 45 L47 64 Z" fill="#0b0d14" stroke="#94a3b8" strokeWidth="1.1" />
              <circle cx="32" cy="26" r="13.2" fill="#cbd5e1" />
              <path d="M18 24 C17 9, 47 9, 46 24 L43 15 L36 19 L31 13 L24 19 L20 16 Z" fill="#020409" />
              {/* Hollow pitch-black eye voids + icy-white pinpoint glare + vertical shadow streaks */}
              <path d="M25 29 L25 37 M39 29 L39 37" stroke="#0f172a" strokeWidth="1.6" opacity="0.85" />
              <circle cx="26" cy="26.5" r="3.9" fill="#020308" />
              <circle cx="38" cy="26.5" r="3.9" fill="#020308" />
              <circle cx="26" cy="26.5" r="1.2" fill="#ffffff" />
              <circle cx="38" cy="26.5" r="1.2" fill="#ffffff" />
              <path d="M26 35 L38 35" stroke="#020409" strokeWidth="2.3" strokeLinecap="round" />
            </>
          );
        }
        if (zf === 2) {
          // SCARY FORM 2: Blood Eclipse — pitch-black eclipse ring behind head, blazing crimson eyes & sinister grin!
          return (
            <>
              <rect x="0" y="0" width="64" height="64" fill="#120206" opacity="0.65" />
              <circle cx="32" cy="25" r="19" fill="#040103" stroke="#dc2626" strokeWidth="2" />
              <path d="M6 62 Q4 36 14 20 Q11 42 16 56 Z" fill="#080104" stroke="#ef4444" strokeWidth="1.1" />
              <path d="M58 62 Q60 36 50 20 Q53 42 48 56 Z" fill="#080104" stroke="#ef4444" strokeWidth="1.1" />
              <path d="M7 64 C9 46, 20 43, 32 43 C44 43, 55 46, 57 64 Z" fill="#3a1c22" />
              <path d="M17 64 L19 45 L32 49 L45 45 L47 64 Z" fill="#0d0407" stroke="#b91c1c" strokeWidth="1.1" />
              <circle cx="32" cy="26" r="13.2" fill="#2e191e" />
              <path d="M18 24 C17 9, 47 9, 46 24 L43 15 L36 19 L31 13 L24 19 L20 16 Z" fill="#050103" />
              <path d="M21 21.5 L29.5 25" stroke="#000" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M43 21.5 L34.5 25" stroke="#000" strokeWidth="2.5" strokeLinecap="round" />
              <ellipse cx="26" cy="27" rx="3.4" ry="2.2" fill="#050002" />
              <ellipse cx="38" cy="27" rx="3.4" ry="2.2" fill="#050002" />
              <circle cx="26" cy="27" r="1.6" fill="#ff1e1e" />
              <circle cx="38" cy="27" r="1.6" fill="#ff1e1e" />
              <path d="M24 34 Q32 39 40 34" stroke="#ef4444" strokeWidth="1.9" fill="#090103" />
            </>
          );
        }
        if (zf === 3) {
          // SCARY FORM 3: Void Fracture — spiky shadow horns, crackling magenta-violet face cracks & blazing void eyes!
          return (
            <>
              <rect x="0" y="0" width="64" height="64" fill="#0b0214" opacity="0.7" />
              {/* Jagged Obsidian Shadow Horns */}
              <path d="M18 19 L11 4 L25 14 Z" fill="#07020d" stroke="#d946ef" strokeWidth="1.1" />
              <path d="M46 19 L53 4 L39 14 Z" fill="#07020d" stroke="#d946ef" strokeWidth="1.1" />
              <path d="M7 64 C9 46, 20 43, 32 43 C44 43, 55 46, 57 64 Z" fill="#291436" />
              <path d="M17 64 L19 45 L32 49 L45 45 L47 64 Z" fill="#090312" stroke="#c026d3" strokeWidth="1.1" />
              <circle cx="32" cy="26" r="13.2" fill="#241630" />
              <path d="M18 24 C17 9, 47 9, 46 24 L43 15 L36 19 L31 13 L24 19 L20 16 Z" fill="#040108" />
              {/* Crackling Void Fracture lines across cheeks */}
              <path d="M22 18 L26 24 L21 31" fill="none" stroke="#e879f9" strokeWidth="1.1" />
              <path d="M42 18 L38 24 L43 31" fill="none" stroke="#e879f9" strokeWidth="1.1" />
              <ellipse cx="26" cy="27" rx="3.2" ry="2.0" fill="#030008" />
              <ellipse cx="38" cy="27" rx="3.2" ry="2.0" fill="#030008" />
              <circle cx="26" cy="27" r="1.45" fill="#f0abfc" />
              <circle cx="38" cy="27" r="1.45" fill="#f0abfc" />
              <path d="M26 35 L29 33 L32 35 L35 33 L38 35" stroke="#d946ef" strokeWidth="1.6" fill="none" />
            </>
          );
        }

        // Normal Zoro look
        return (
          <>
            {/* Rising Demonic Black & Dark-Violet Aura Wisps behind tall lean muscular shoulders */}
            <path d="M6 62 Q4 40 13 26 Q10 42 15 54 Z" fill="#05030a" stroke="#6b21a8" strokeWidth="0.9" opacity="0.9" />
            <path d="M58 62 Q60 40 51 26 Q54 42 49 54 Z" fill="#05030a" stroke="#6b21a8" strokeWidth="0.9" opacity="0.9" />
            {/* Broad Lean Muscular V-Taper Shoulders & Fitted Obsidian Combat Vest */}
            <path d="M7 64 C9 46, 20 43, 32 43 C44 43, 55 46, 57 64 Z" fill={c.skinColor} />
            <path d="M17 64 L19 45 L32 49 L45 45 L47 64 Z" fill="#111318" stroke="#3f3f46" strokeWidth="1" />
            <path d="M27 46 L32 56 L37 46" fill="none" stroke="#a855f7" strokeWidth="1.4" />
            {/* Sharp Swept-Back Jet-Black Hair & Piercing Intense Eyes */}
            <path d="M18 25 C17 10, 47 10, 46 25 L43 16 L36 19 L31 14 L24 19 L20 17 Z" fill={c.hairColor} />
            <path d="M22 23 L29 24.5" stroke="#09090b" strokeWidth="1.9" strokeLinecap="round" />
            <path d="M42 23 L35 24.5" stroke="#09090b" strokeWidth="1.9" strokeLinecap="round" />
            <ellipse cx="26" cy="27" rx="2.6" ry="1.8" fill="#09090b" />
            <ellipse cx="38" cy="27" rx="2.6" ry="1.8" fill="#09090b" />
            <circle cx="26" cy="27" r="1.05" fill="#c084fc" />
            <circle cx="38" cy="27" r="1.05" fill="#c084fc" />
            <path d="M28 34 L36 33.5" stroke="#7c503a" strokeWidth="1.6" strokeLinecap="round" />
          </>
        );
      })()}
      {id === 'ahmed_youssef' && (
        <>
          {/* Oversized Crimson-Red Umbrella Canopy Towering Behind Head & Shoulders */}
          <path
            d="M2 16 Q32 -2 62 16 Q50 13 38 16 Q32 13 26 16 Q14 13 2 16 Z"
            fill="#dc2626"
            stroke="#fca5a5"
            strokeWidth="1.1"
          />
          <line x1="51" y1="15" x2="55" y2="56" stroke="#18181b" strokeWidth="2.4" />
          <circle cx="32" cy="5.5" r="2" fill="#facc15" />
          {/* Sharp Dark Hair + Quick-Tempered Furrowed Brows + Decisive Sarcastic Smirk */}
          <path d="M19 25 C19 12, 45 12, 45 25 L42 18 L22 18 Z" fill={c.hairColor} />
          <path d="M21 21.5 L29.5 24.5" stroke="#171717" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M43 21.5 L34.5 24.5" stroke="#171717" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="26" cy="27" r="2.2" fill="#111827" />
          <circle cx="38" cy="27" r="2.2" fill="#111827" />
          <circle cx="26.6" cy="26.4" r="0.8" fill="#ffffff" />
          <circle cx="38.6" cy="26.4" r="0.8" fill="#ffffff" />
          {isSerious ? (
            <path d="M26 35 L38 34" stroke="#7f1d1d" strokeWidth="2.1" strokeLinecap="round" />
          ) : (
            <path d="M26 34 Q33 37 39 32.5" stroke="#7f1d1d" strokeWidth="2" fill="none" strokeLinecap="round" />
          )}
        </>
      )}
    </svg>
  );
}

function getCharacterAbilitySummary(id: CharacterId, level: number): string {
  if (id === 'caesar') {
    const pct = getCaesarHealBonusPct(level);
    return `تعبئة الدم أسرع بنسبة +${pct}% (تصل إلى +50% عند ليفل 30)`;
  }
  if (id === 'sisi') {
    const rad = getSisiRadius(level);
    const cd = getSisiCooldown(level);
    return `قفزة وضرب الأرض بصرخة أنثوية تُطير وتقضي على الزومبي في مدى ${rad}م كل ${cd}ث (تصل 8.5م / 16ث عند ليفل 30)`;
  }
  if (id === 'kasia') {
    const dur = getKasiaDurationSec(level);
    return `استدعاء مساعد يحمل M416 لمدة ${dur} ثانية كل 3 دقائق (تصل إلى 120 ثانية عند ليفل 30)`;
  }
  if (id === 'zoro') {
    const dur = getZoroDurationSec(level);
    return `يرتفع سينمائياً عن الأرض طوال التفعيل مع ضحكة خافتة شريرة وهالة شيطانية سوداء تسيطر على عقول الزومبي لمدة ${dur}ث كل 3 دقائق (تصل 28ث عند Lv.30) • Levitates with low evil laugh & mind-controls zombies for ${dur}s (3m CD)`;
  }
  if (id === 'ahmed_youssef') {
    const rad = getAhmedUmbrellaRadius(level);
    const dmg = getAhmedUmbrellaDamage(level);
    return `مظلة حمراء عملاقة أكبر من الشخصية تدور 3 لفات 360° بضرر ${dmg} ومدى ${rad}م كل دقيقة (${AHMED_YOUSSEF_COOLDOWN_SEC}ث) — كثير المزاح وسريع الغضب وحاسم بلا نقاش! • 3× 360° Oversized Red Umbrella spins (60s CD)`;
  }
  const dur = getFaresDurationSec(level);
  const red = getFaresReductionPct(level);
  const cd = getFaresCooldown(level);
  return `درع يقلّل الضرر ${red}% ويزيد سرعة الإطلاق لمدة ${dur}ث كل ${cd}ث (تصل 80% / 18ث عند ليفل 30)`;
}

const CLASSIC_BTN =
  'border-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_2px_0_rgba(0,0,0,0.72)] active:translate-y-[1px] transition-all';

const HUD_LAYOUT_STORAGE_KEY = 'sezar_duty_hud_layout_v2';
const CAMPAIGN_REWARDS_STORAGE_KEY = 'sezar_duty_campaign_rewards_v1';
const HARDCORE_PROGRESS_STORAGE_KEY = 'sezar_duty_hardcore_progress_v1';
const ARMORY_LOADOUT_STORAGE_KEY = 'sezar_duty_armory_loadout_v1';

function loadSavedHardcoreProgress(): {
  hardcoreKills: number;
  grozaUnlocked: boolean;
} {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return {hardcoreKills: 0, grozaUnlocked: false};
    }
    const raw = window.localStorage.getItem(HARDCORE_PROGRESS_STORAGE_KEY);
    if (!raw) return {hardcoreKills: 0, grozaUnlocked: false};
    const parsed = JSON.parse(raw) as {
      hardcoreKills?: number;
      grozaUnlocked?: boolean;
    };
    const kills =
      typeof parsed?.hardcoreKills === 'number' &&
      Number.isFinite(parsed.hardcoreKills)
        ? Math.max(0, Math.floor(parsed.hardcoreKills))
        : 0;
    const unlocked =
      Boolean(parsed?.grozaUnlocked) || kills >= HARDCORE_GROZA_KILLS_REQ;
    return {hardcoreKills: kills, grozaUnlocked: unlocked};
  } catch {
    return {hardcoreKills: 0, grozaUnlocked: false};
  }
}

function loadSavedDualPistolsUnlocked(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const raw = window.localStorage.getItem(CAMPAIGN_REWARDS_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as {dualPistolsUnlocked?: boolean};
    return Boolean(parsed?.dualPistolsUnlocked);
  } catch {
    return false;
  }
}

function loadSavedArmoryLoadout(): ArmoryLoadout {
  const base = createDefaultLoadout();
  try {
    if (typeof window === 'undefined' || !window.localStorage) return base;
    const raw = window.localStorage.getItem(ARMORY_LOADOUT_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<ArmoryLoadout>;
    if (!parsed?.customizations || typeof parsed.customizations !== 'object') {
      return base;
    }
    const merged = {...base.customizations};
    for (const id of Object.keys(base.customizations) as WeaponId[]) {
      const saved = parsed.customizations[id];
      if (saved && typeof saved === 'object') {
        const concrete =
          saved.concreteLevel === 1 ||
          saved.concreteLevel === 2 ||
          saved.concreteLevel === 3
            ? saved.concreteLevel
            : 0;
        merged[id] = {
          stock:
            saved.stock && saved.stock in STOCK_OPTIONS
              ? saved.stock
              : base.customizations[id].stock,
          scope:
            saved.scope && saved.scope in SCOPE_OPTIONS
              ? saved.scope
              : base.customizations[id].scope,
          // ONLY Groza & MJ3 can be upgraded from inside concrete ("من داخل الخرسانة")!
          ...(isConcreteUpgradeableWeapon(id)
            ? {concreteLevel: concrete as ConcreteTier}
            : {}),
        };
      }
    }
    return {customizations: merged};
  } catch {
    return base;
  }
}

function loadSavedHudSettings(): HudSettings {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return {...DEFAULT_HUD_SETTINGS};
    }
    const raw = window.localStorage.getItem(HUD_LAYOUT_STORAGE_KEY);
    if (!raw) return {...DEFAULT_HUD_SETTINGS};
    const parsed = JSON.parse(raw) as Partial<HudSettings>;
    if (!parsed || typeof parsed !== 'object') {
      return {...DEFAULT_HUD_SETTINGS};
    }
    const num = (v: unknown, fallback: number) =>
      typeof v === 'number' && Number.isFinite(v) ? v : fallback;
    return {
      hudScale: Math.max(0.75, Math.min(1.25, num(parsed.hudScale, DEFAULT_HUD_SETTINGS.hudScale))),
      controlsScale: Math.max(0.8, Math.min(1.25, num(parsed.controlsScale, DEFAULT_HUD_SETTINGS.controlsScale))),
      hudOpacity: Math.max(0.45, Math.min(1.0, num(parsed.hudOpacity, DEFAULT_HUD_SETTINGS.hudOpacity))),
      crosshairScale: Math.max(0.7, Math.min(1.4, num(parsed.crosshairScale, DEFAULT_HUD_SETTINGS.crosshairScale))),
      minimapOffsetX: num(parsed.minimapOffsetX, 0),
      minimapOffsetY: num(parsed.minimapOffsetY, 0),
      hudBarOffsetX: num(parsed.hudBarOffsetX, 0),
      hudBarOffsetY: num(parsed.hudBarOffsetY, 0),
      leftClawOffsetX: num(parsed.leftClawOffsetX, 0),
      leftClawOffsetY: num(parsed.leftClawOffsetY, 0),
      midRightOffsetX: num(parsed.midRightOffsetX, 0),
      midRightOffsetY: num(parsed.midRightOffsetY, 0),
      leftStickOffsetX: num(parsed.leftStickOffsetX, 0),
      leftStickOffsetY: num(parsed.leftStickOffsetY, 0),
      rightButtonsOffsetX: num(parsed.rightButtonsOffsetX, 0),
      rightButtonsOffsetY: num(parsed.rightButtonsOffsetY, 0),
      vitalsOffsetX: num(parsed.vitalsOffsetX, 0),
      vitalsOffsetY: num(parsed.vitalsOffsetY, 0),
      promptOffsetX: num(parsed.promptOffsetX, 0),
      promptOffsetY: num(parsed.promptOffsetY, 0),
      showRecStamp:
        typeof parsed.showRecStamp === 'boolean'
          ? parsed.showRecStamp
          : DEFAULT_HUD_SETTINGS.showRecStamp,
      showCrosshair:
        typeof parsed.showCrosshair === 'boolean'
          ? parsed.showCrosshair
          : DEFAULT_HUD_SETTINGS.showCrosshair,
      buttonOverrides: (() => {
        const out: Partial<Record<HudControlId, HudControlOverride>> = {};
        const rawMap = parsed.buttonOverrides;
        if (rawMap && typeof rawMap === 'object') {
          for (const item of HUD_CONTROL_ITEMS) {
            const entry = (rawMap as Record<string, unknown>)[item.id];
            if (entry && typeof entry === 'object') {
              const e = entry as Partial<HudControlOverride>;
              out[item.id] = {
                x: Math.max(-900, Math.min(900, Math.round(num(e.x, 0)))),
                y: Math.max(-900, Math.min(900, Math.round(num(e.y, 0)))),
                scale: Math.max(0.6, Math.min(1.5, num(e.scale, 1.0))),
                opacity: Math.max(0.25, Math.min(1.0, num(e.opacity, 1.0))),
                visible: typeof e.visible === 'boolean' ? e.visible : true,
              };
            }
          }
        }
        return out;
      })(),
    };
  } catch {
    return {...DEFAULT_HUD_SETTINGS, buttonOverrides: {}};
  }
}

/** Dynamically clamps HUD offsets to the current viewport so rotating portrait/landscape never clips or loses saved offsets! */
function getClampedHudLayout(s: HudSettings, vw: number, vh: number) {
  const safeW = Math.max(320, vw);
  const safeH = Math.max(260, vh);
  const clamp = (v: number, lo: number, hi: number) =>
    Math.max(lo, Math.min(hi, Math.round(v)));
  const isShortLandscape = safeW > safeH && safeH <= 460;
  const maxX = Math.max(40, Math.round(safeW * 0.34));
  const maxY = Math.max(40, Math.round(safeH * 0.38));

  const minimapX = clamp(s.minimapOffsetX, 0, maxX);
  const minimapY = clamp(s.minimapOffsetY, 0, maxY);
  const hudBarX = clamp(s.hudBarOffsetX, -maxX, 0);
  const hudBarY = clamp(s.hudBarOffsetY, 0, maxY);
  const leftClawBaseX = isShortLandscape ? 114 : 16;
  const leftClawBaseY = isShortLandscape ? 8 : 196;
  const leftClawX = clamp(s.leftClawOffsetX, -(leftClawBaseX - 8), maxX);
  const leftClawY = clamp(s.leftClawOffsetY, -(leftClawBaseY - 6), maxY);
  const midRightX = clamp(s.midRightOffsetX, -maxX, 8);
  const midRightY = clamp(s.midRightOffsetY, -Math.round(safeH * 0.25), Math.round(safeH * 0.25));
  const leftStickX = clamp(s.leftStickOffsetX, 0, Math.min(200, maxX));
  const leftStickY = clamp(s.leftStickOffsetY, 0, Math.min(200, maxY));
  const rightButtonsX = clamp(s.rightButtonsOffsetX, 0, Math.min(200, maxX));
  const rightButtonsY = clamp(s.rightButtonsOffsetY, 0, Math.min(200, maxY));
  const vitalsX = clamp(s.vitalsOffsetX, -Math.round(safeW * 0.24), Math.round(safeW * 0.24));
  const vitalsY = clamp(s.vitalsOffsetY, 0, Math.min(180, maxY));
  const promptX = clamp(s.promptOffsetX, -Math.round(safeW * 0.26), Math.round(safeW * 0.26));
  const promptY = clamp(s.promptOffsetY, -24, Math.min(220, maxY));

  return {
    isShortLandscape,
    minimapX,
    minimapY,
    hudBarX,
    hudBarY,
    leftClawBaseX,
    leftClawBaseY,
    leftClawX,
    leftClawY,
    midRightX,
    midRightY,
    leftStickX,
    leftStickY,
    rightButtonsX,
    rightButtonsY,
    vitalsX,
    vitalsY,
    promptX,
    promptY,
  };
}

export default function App() {
  // --- PLAYGROUND SDK INTEGRATION ---
  const {sdk, isReady} = usePlayground();
  const [exitChat] = useRpc<Record<string, unknown>, void>('ExitChat');
  const isMobile = useIsMobile();
  const sharedInputRef = useRef<InputSnapshot>(createInitialInputSnapshot());
  const touchRef = useRef(createTouchState());
  const slotRequestRef = useRef<SlotRequest>({seq: 0, target: 'toggle'});
  const hudActionRef = useRef<HudActionQueue>({
    aimToggle: 0,
    reload: 0,
    interact: 0,
    kick: 0,
    crouchSlide: 0,
    jump: 0,
    ability: 0,
    grenade: 0,
    heal: 0,
    prone: 0,
    peekLeft: 0,
    peekRight: 0,
    bipodToggle: 0,
    cycleScope: 0,
    talkCompanion: 0,
    skipCutscene: 0,
    shalbanCommand: null,
    arenaCommand: null,
    mysteryDecision: 'none',
  });
  const showTouchControls = useTouchMode(touchRef);

  // Do not remove: Playground save/resume
  const {initialLevel, initialScore, persistenceEnabled, autoStartPending} =
    usePlaygroundResume({
      isReady,
      onAutoStart: () => {
        if (gameStateRef.current.status === 'START') {
          initGame();
        }
      },
    });

  const startLevel = Math.max(1, initialLevel);
  const startScore = initialScore;

  const levelStartScoreRef = useRef(startScore);
  const prevLevelRef = useRef(startLevel);
  const runWonRef = useRef(false);

  const [loadout, setLoadout] = useState<ArmoryLoadout>(() =>
    loadSavedArmoryLoadout(),
  );
  const loadoutRef = useRef(loadout);
  loadoutRef.current = loadout;

  const [dualPistolsUnlocked, setDualPistolsUnlocked] = useState<boolean>(() =>
    loadSavedDualPistolsUnlocked(),
  );
  const dualPistolsUnlockedRef = useRef(dualPistolsUnlocked);
  dualPistolsUnlockedRef.current = dualPistolsUnlocked;

  const [hardcoreProgress, setHardcoreProgress] = useState<{
    hardcoreKills: number;
    grozaUnlocked: boolean;
  }>(() => loadSavedHardcoreProgress());
  const hardcoreProgressRef = useRef(hardcoreProgress);
  hardcoreProgressRef.current = hardcoreProgress;

  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(
          ARMORY_LOADOUT_STORAGE_KEY,
          JSON.stringify(loadout),
        );
      }
    } catch {}
  }, [loadout]);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(
          CAMPAIGN_REWARDS_STORAGE_KEY,
          JSON.stringify({dualPistolsUnlocked}),
        );
      }
    } catch {}
  }, [dualPistolsUnlocked]);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(
          HARDCORE_PROGRESS_STORAGE_KEY,
          JSON.stringify(hardcoreProgress),
        );
      }
    } catch {}
  }, [hardcoreProgress]);

  const [roster, setRoster] = useState<CharacterRosterState>(() =>
    createDefaultRoster(),
  );
  const rosterRef = useRef(roster);
  rosterRef.current = roster;

  const [mainMenuView, setMainMenuView] = useState<'home' | 'play' | 'other'>(
    'home',
  );
  const [gameMode, setGameMode] = useState<GameMode>('survival');
  const gameModeRef = useRef<GameMode>(gameMode);
  gameModeRef.current = gameMode;

  // "ساحة سيزار" (Sezar Arena): Kept unlocked and directly accessible as open!
  const [sezarArenaUnlocked, setSezarArenaUnlocked] = useState(true);
  const sezarArenaUnlockedRef = useRef(true);
  sezarArenaUnlockedRef.current = sezarArenaUnlocked;
  const [isArenaUnlockModalOpen, setIsArenaUnlockModalOpen] = useState(false);
  const [arenaCodeInput, setArenaCodeInput] = useState('');
  const [arenaCodeError, setArenaCodeError] = useState(false);
  const [isArenaPanelOpen, setIsArenaPanelOpen] = useState(false);
  const secretKeyBufRef = useRef('');

  const [difficulty, setDifficulty] = useState<DifficultyId>('normal');
  const difficultyRef = useRef<DifficultyId>(difficulty);
  difficultyRef.current = difficulty;

  const handleSelectDifficulty = useCallback((nextDiff: DifficultyId) => {
    gameAudio.playConfirmSelect();
    setDifficulty(nextDiff);
    difficultyRef.current = nextDiff;
    if (nextDiff === 'hardcore') {
      // Hardcore is strictly exclusive to Zoro ("زورو") in Survival!
      setGameMode('survival');
      gameModeRef.current = 'survival';
      setRoster((prev) => ({...prev, selected: 'zoro'}));
    }
  }, []);

  const [campaignChapter, setCampaignChapter] = useState<CampaignChapter>(1);
  const campaignChapterRef = useRef<CampaignChapter>(campaignChapter);
  campaignChapterRef.current = campaignChapter;

  const [selectedMap, setSelectedMap] = useState<MapId>('warehouse');
  const selectedMapRef = useRef<MapId>(selectedMap);
  selectedMapRef.current = selectedMap;

  const [hudSettings, setHudSettings] = useState<HudSettings>(() =>
    loadSavedHudSettings(),
  );

  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(
          HUD_LAYOUT_STORAGE_KEY,
          JSON.stringify(hudSettings),
        );
      }
    } catch {}
  }, [hudSettings]);

  const [graphicsSettings, setGraphicsSettings] = useState<GraphicsSettings>(
    () => ({...DEFAULT_GRAPHICS_SETTINGS}),
  );

  const [gameState, setGameState] = useState<GameState>({
    status: 'START',
    score: startScore,
    level: startLevel,
  });

  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  const [isGameMenuOpen, setIsGameMenuOpen] = useState(false);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState(false);
  const [isArmoryOpen, setIsArmoryOpen] = useState(false);
  const [isCharactersOpen, setIsCharactersOpen] = useState(false);
  const [isHudSettingsOpen, setIsHudSettingsOpen] = useState(false);
  const [isGraphicsSettingsOpen, setIsGraphicsSettingsOpen] = useState(false);
  const [isHudEditorOpen, setIsHudEditorOpen] = useState(false);
  const [isShalbanCmdOpen, setIsShalbanCmdOpen] = useState(false);
  const [selectedHudButtonId, setSelectedHudButtonId] =
    useState<HudControlId>('fireRight');
  const [editorToolbarCollapsed, setEditorToolbarCollapsed] = useState(false);
  const [draftHudSettings, setDraftHudSettings] = useState<HudSettings>(() => ({
    ...DEFAULT_HUD_SETTINGS,
    buttonOverrides: {},
  }));
  const canvasStageRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState(() =>
    typeof window !== 'undefined'
      ? {w: window.innerWidth, h: Math.max(260, window.innerHeight - 44)}
      : {w: 1280, h: 676},
  );
  const shalbanMenuListRef = useRef<HTMLDivElement>(null);
  const shalbanTapStartYRef = useRef<number | null>(null);
  const shalbanTapMovedRef = useRef(false);
  const hudDragRef = useRef<{
    target: HudControlId | null;
    pointerId: number | null;
    startX: number;
    startY: number;
    initOffX: number;
    initOffY: number;
    defaultLeft: number;
    defaultTop: number;
    width: number;
    height: number;
  }>({
    target: null,
    pointerId: null,
    startX: 0,
    startY: 0,
    initOffX: 0,
    initOffY: 0,
    defaultLeft: 0,
    defaultTop: 0,
    width: 60,
    height: 60,
  });
  const [armoryCategory, setArmoryCategory] = useState<
    'all' | 'pistol' | 'smg' | 'rifle' | 'shotgun' | 'marksman' | 'melee_support'
  >('all');
  const [selectedArmoryWeapon, setSelectedArmoryWeapon] =
    useState<WeaponId>('m1911');
  const armoryOrbitRef = useRef<ArmoryOrbitState>({
    yaw: 0.72,
    pitch: 0.08,
    zoom: 1.0,
    dragging: false,
    autoSpin: true,
    highlightPulse: 0,
  });
  const [armoryAutoSpin, setArmoryAutoSpin] = useState(true);
  const armoryDragRef = useRef<{
    pointerId: number | null;
    lastX: number;
    lastY: number;
  }>({pointerId: null, lastX: 0, lastY: 0});
  const [audioMuted, setAudioMuted] = useState(false);
  const [audioVolume, setAudioVolume] = useState<number>(() =>
    getConfig('defaultSfxVolume'),
  );
  const [zombieDeathStatus, setZombieDeathStatus] =
    useState<ZombieDeathAudioStatus>(() =>
      gameAudio.getZombieDeathAudioStatus(),
    );
  const [zombieDeathUrlInput, setZombieDeathUrlInput] = useState<string>(() =>
    getConfig('zombieDeathAudioUrl'),
  );
  const zombieDeathFileInputRef = useRef<HTMLInputElement>(null);
  const [assistOn, setAssistOn] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [viewportSize, setViewportSize] = useState(() =>
    typeof window !== 'undefined'
      ? {w: window.innerWidth, h: window.innerHeight}
      : {w: 1280, h: 720},
  );
  const isPortraitViewport = viewportSize.h > viewportSize.w;
  const [dismissedRotateHint, setDismissedRotateHint] = useState(false);
  const [levelUpBanner, setLevelUpBanner] = useState<string | null>(null);
  const assistOnRef = useRef(assistOn);
  assistOnRef.current = assistOn;

  const [gameKey, setGameKey] = useState(0);
  const [hud, setHud] = useState<HudSnapshot>(() => {
    const savedHc = loadSavedHardcoreProgress();
    return createInitialHud(
      startLevel,
      createDefaultRoster(),
      'warehouse',
      'survival',
      loadSavedDualPistolsUnlocked(),
      savedHc.grozaUnlocked,
      loadSavedArmoryLoadout().customizations.groza?.concreteLevel ?? 0,
      savedHc.hardcoreKills,
    );
  });
  const [launchCountdown, setLaunchCountdown] = useState(0);
  const [showGoBadge, setShowGoBadge] = useState(false);
  const goFadeTimerRef = useRef<number | null>(null);
  const levelUpTimerRef = useRef<number | null>(null);

  useTouchReset(touchRef, gameState.status, showTouchControls, isGameMenuOpen);

  useEffect(() => {
    gameAudio.setVolume(audioVolume);
  }, [audioVolume]);

  useEffect(() => {
    const defaultUrl =
      getConfig('zombieDeathAudioUrl') ||
      ZOMBIE_DEATH_AUDIO_CONFIG.defaultExternalUrls[0] ||
      '';
    gameAudio.configureZombieDeathAudio({
      maxConcurrentVoices: ZOMBIE_DEATH_AUDIO_CONFIG.maxConcurrentVoices,
      globalCooldownSec: ZOMBIE_DEATH_AUDIO_CONFIG.globalCooldownSec,
      defaultVolume: getConfig('defaultZombieDeathVolume'),
      defaultExternalUrl: defaultUrl,
    });
    return gameAudio.subscribeZombieDeathStatus(setZombieDeathStatus);
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = getConfig('title');
    }
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (active) {
        tryLockLandscape();
      }
    };
    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setViewportSize({w, h});
      if (h <= w) setDismissedRotateHint(false);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  // Measure the exact 3D canvas stage container so live HUD & WYSIWYG Editor match 1:1 on every viewport!
  useEffect(() => {
    const el = canvasStageRef.current;
    if (!el) return;
    const syncStage = () => {
      const rect = el.getBoundingClientRect();
      const nw = Math.max(320, Math.round(rect.width));
      const nh = Math.max(260, Math.round(rect.height));
      setStageSize((prev) =>
        prev.w === nw && prev.h === nh ? prev : {w: nw, h: nh},
      );
    };
    syncStage();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(syncStage);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', syncStage);
    return () => window.removeEventListener('resize', syncStage);
  }, [gameState.status]);

  const toggleFullscreenAndLandscape = useCallback(() => {
    gameAudio.playCrispClick();
    if (document.fullscreenElement) {
      if (typeof document.exitFullscreen === 'function') {
        Promise.resolve(document.exitFullscreen()).catch(() => {});
      }
      return;
    }
    const el = document.documentElement;
    if (el && typeof el.requestFullscreen === 'function') {
      Promise.resolve(el.requestFullscreen())
        .then(() => tryLockLandscape())
        .catch(() => {
          tryLockLandscape();
        });
    } else {
      tryLockLandscape();
    }
  }, []);

  // Earn XP in combat -> auto-levels active character up to Lv 30 + banks shared XP!
  const handleEarnXp = useCallback((amount: number) => {
    if (amount <= 0) return;
    setRoster((prev) => {
      const id: CharacterId =
        gameModeRef.current === 'campaign'
          ? campaignChapterRef.current === 2
            ? 'sisi'
            : 'caesar'
          : prev.selected;
      const cur = prev.progress[id];
      let lv = cur.level;
      let xp = cur.xp + amount;
      let leveled = false;
      while (lv < MAX_CHARACTER_LEVEL) {
        const needed = getXpForNextLevel(lv);
        if (xp >= needed) {
          xp -= needed;
          lv += 1;
          leveled = true;
        } else {
          break;
        }
      }
      if (lv >= MAX_CHARACTER_LEVEL) xp = 0;

      if (leveled) {
        gameAudio.playLevelUpStinger();
        setLevelUpBanner(
          `ارتقاء مستوى! ${CHARACTERS[id].nameAr} وصل إلى Lv.${lv}`,
        );
        if (levelUpTimerRef.current) window.clearTimeout(levelUpTimerRef.current);
        levelUpTimerRef.current = window.setTimeout(
          () => setLevelUpBanner(null),
          2800,
        );
      }

      return {
        ...prev,
        freeXp: prev.freeXp + amount,
        progress: {
          ...prev.progress,
          [id]: {level: lv, xp},
        },
      };
    });
  }, []);

  // Upgrade any character +1 Level in the Characters modal using banked free XP!
  const handleUpgradeCharacter = useCallback((id: CharacterId) => {
    setRoster((prev) => {
      const cur = prev.progress[id];
      if (cur.level >= MAX_CHARACTER_LEVEL) return prev;
      const cost = getXpForNextLevel(cur.level);
      if (prev.freeXp < cost) {
        gameAudio.playErrorBuzz();
        return prev;
      }
      gameAudio.playLevelUpStinger();
      return {
        ...prev,
        freeXp: prev.freeXp - cost,
        progress: {
          ...prev.progress,
          [id]: {level: cur.level + 1, xp: cur.xp},
        },
      };
    });
  }, []);

  const requestSlotSwitch = useCallback((target: 'toggle' | 0 | 1) => {
    slotRequestRef.current = {
      seq: slotRequestRef.current.seq + 1,
      target,
    };
  }, []);

  const handleSelectStock = useCallback((weaponId: WeaponId, stock: StockId) => {
    gameAudio.playConfirmSelect();
    armoryOrbitRef.current.highlightPulse = 1.0;
    setLoadout((prev) => ({
      ...prev,
      customizations: {
        ...prev.customizations,
        [weaponId]: {
          ...prev.customizations[weaponId],
          stock,
        },
      },
    }));
  }, []);

  const handleSelectScope = useCallback((weaponId: WeaponId, scope: ScopeId) => {
    gameAudio.playConfirmSelect();
    armoryOrbitRef.current.highlightPulse = 1.0;
    setLoadout((prev) => ({
      ...prev,
      customizations: {
        ...prev.customizations,
        [weaponId]: {
          ...prev.customizations[weaponId],
          scope,
        },
      },
    }));
  }, []);

  const handleCycleActiveScope = useCallback((weaponId: WeaponId) => {
    setLoadout((prev) => {
      const curCust = prev.customizations[weaponId];
      if (!curCust) return prev;
      const idx = SCOPE_IDS.indexOf(curCust.scope);
      const nextScope = SCOPE_IDS[(idx + 1) % SCOPE_IDS.length];
      return {
        ...prev,
        customizations: {
          ...prev.customizations,
          [weaponId]: {
            ...curCust,
            scope: nextScope,
          },
        },
      };
    });
  }, []);

  const handleSelectConcreteTier = useCallback(
    (weaponId: WeaponId, concreteLevel: ConcreteTier) => {
      // ONLY Groza & MJ3 can be upgraded from inside concrete ("من داخل الخرسانة")!
      // Unlocked via 500 Hardcore kills OR freely testable inside unlocked Sezar Arena!
      const canCustomize =
        hardcoreProgressRef.current.grozaUnlocked ||
        gameModeRef.current === 'sezar_arena';
      if (!isConcreteUpgradeableWeapon(weaponId) || !canCustomize) {
        gameAudio.playErrorBuzz();
        return;
      }
      gameAudio.playConfirmSelect();
      armoryOrbitRef.current.highlightPulse = 1.0;
      setLoadout((prev) => ({
        ...prev,
        customizations: {
          ...prev.customizations,
          [weaponId]: {
            ...prev.customizations[weaponId],
            concreteLevel,
          },
        },
      }));
    },
    [],
  );

  const unlockSezarArena = useCallback(() => {
    sezarArenaUnlockedRef.current = true;
    setSezarArenaUnlocked(true);
    setIsArenaUnlockModalOpen(false);
    setArenaCodeInput('');
    setArenaCodeError(false);
    setMainMenuView('play');
    setGameMode('sezar_arena');
    gameModeRef.current = 'sezar_arena';
    if (difficultyRef.current === 'hardcore') {
      setDifficulty('normal');
      difficultyRef.current = 'normal';
    }
    gameAudio.playVictoryFanfare();
    setLevelUpBanner(
      '🔓 تم فتح «ساحة سيزار • Sezar Arena» بنجاح! يمكنك الآن الدخول وتوليد الزومبي وتجربة جميع الأسلحة!',
    );
    if (levelUpTimerRef.current) window.clearTimeout(levelUpTimerRef.current);
    levelUpTimerRef.current = window.setTimeout(
      () => setLevelUpBanner(null),
      5500,
    );
  }, []);

  const handleSubmitArenaCode = useCallback(
    (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      if (arenaCodeInput.trim() === '0000') {
        unlockSezarArena();
      } else {
        setArenaCodeError(true);
        gameAudio.playErrorBuzz();
      }
    },
    [arenaCodeInput, unlockSezarArena],
  );

  const updateHudButtonOverride = useCallback(
    (id: HudControlId, patch: Partial<HudControlOverride>) => {
      setHudSettings((prev) => {
        const cur = prev.buttonOverrides[id] ?? DEFAULT_HUD_CONTROL_OVERRIDE;
        return {
          ...prev,
          buttonOverrides: {
            ...prev.buttonOverrides,
            [id]: {
              ...cur,
              ...patch,
            },
          },
        };
      });
    },
    [],
  );

  const resetHudButtonOverride = useCallback((id: HudControlId) => {
    gameAudio.playCrispClick();
    setHudSettings((prev) => {
      const next = {...prev.buttonOverrides};
      delete next[id];
      return {...prev, buttonOverrides: next};
    });
  }, []);

  const dispatchArenaCommand = useCallback((cmd: ArenaCommand) => {
    hudActionRef.current.arenaCommand = cmd;
  }, []);

  const handleHardcoreKill = useCallback(() => {
    setHardcoreProgress((prev) => {
      const nextKills = prev.hardcoreKills + 1;
      const justUnlocked =
        !prev.grozaUnlocked && nextKills >= HARDCORE_GROZA_KILLS_REQ;
      if (justUnlocked) {
        setLevelUpBanner(
          '💀 مكافأة هارد كور (500 قتلة)! فُتحت Groza ودخل رشاش MJ3 💎 «من يستحقه سيأخذه» صندوق الأسلحة!',
        );
        if (levelUpTimerRef.current) window.clearTimeout(levelUpTimerRef.current);
        levelUpTimerRef.current = window.setTimeout(
          () => setLevelUpBanner(null),
          6000,
        );
      }
      const updated = {
        hardcoreKills: nextKills,
        grozaUnlocked: prev.grozaUnlocked || justUnlocked,
      };
      hardcoreProgressRef.current = updated;
      return updated;
    });
  }, []);

  const handleCampaignFinalComplete = useCallback(() => {
    if (!dualPistolsUnlockedRef.current) {
      dualPistolsUnlockedRef.current = true;
      setDualPistolsUnlocked(true);
      setLevelUpBanner(
        '💎 مكافأة إتمام الحملة! تم فتح «مسدسين مزدوجين» (بريميوم) كسلاح بداية دائم في البقاء!',
      );
      if (levelUpTimerRef.current) window.clearTimeout(levelUpTimerRef.current);
      levelUpTimerRef.current = window.setTimeout(
        () => setLevelUpBanner(null),
        5600,
      );
    }
  }, []);

  const handleArmoryPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.stopPropagation();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {}
      armoryDragRef.current = {
        pointerId: e.pointerId,
        lastX: e.clientX,
        lastY: e.clientY,
      };
      armoryOrbitRef.current.dragging = true;
    },
    [],
  );

  const handleArmoryPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const d = armoryDragRef.current;
      if (d.pointerId !== e.pointerId) return;
      const dx = e.clientX - d.lastX;
      const dy = e.clientY - d.lastY;
      d.lastX = e.clientX;
      d.lastY = e.clientY;
      armoryOrbitRef.current.yaw += dx * 0.012;
      armoryOrbitRef.current.pitch = Math.max(
        -0.65,
        Math.min(0.65, armoryOrbitRef.current.pitch + dy * 0.009),
      );
    },
    [],
  );

  const handleArmoryPointerEnd = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (armoryDragRef.current.pointerId !== e.pointerId) return;
      armoryDragRef.current.pointerId = null;
      armoryOrbitRef.current.dragging = false;
    },
    [],
  );

  useEffect(() => {
    if (gameState.level !== prevLevelRef.current) {
      prevLevelRef.current = gameState.level;
      levelStartScoreRef.current = gameStateRef.current.score;
    }
  }, [gameState.level]);

  useEffect(() => {
    if (gameState.status === 'GAME_OVER') {
      gameAudio.playDefeatMotif();
    } else if (gameState.status === 'VICTORY') {
      runWonRef.current = true;
    }
  }, [gameState.status]);

  useEffect(() => {
    const canHandleBackKey =
      ['PLAYING', 'PAUSED'].includes(gameState.status) ||
      mainMenuView !== 'home' ||
      isGameMenuOpen ||
      isHowToPlayOpen ||
      isArmoryOpen ||
      isCharactersOpen ||
      isHudSettingsOpen ||
      isGraphicsSettingsOpen ||
      isHudEditorOpen ||
      isArenaUnlockModalOpen ||
      isArenaPanelOpen;
    (window as unknown as Record<string, unknown>).canHandleBackKey =
      canHandleBackKey;
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(
        {
          type: 'PLAYGROUND_CAN_HANDLE_BACK_KEY',
          value: canHandleBackKey,
        },
        '*',
      );
    }
  }, [
    gameState.status,
    mainMenuView,
    isGameMenuOpen,
    isHowToPlayOpen,
    isArmoryOpen,
    isCharactersOpen,
    isHudSettingsOpen,
    isGraphicsSettingsOpen,
    isHudEditorOpen,
    isArenaUnlockModalOpen,
    isArenaPanelOpen,
  ]);

  // Passive Start-Screen Secret Code Sequence: typing "0000" unlocks Sezar Arena!
  useEffect(() => {
    const onSecretKey = (e: KeyboardEvent) => {
      if (sezarArenaUnlockedRef.current) return;
      if (gameStateRef.current.status !== 'START') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key.length === 1 && /[0-9]/.test(e.key)) {
        const next = (secretKeyBufRef.current + e.key).slice(-6);
        secretKeyBufRef.current = next;
        if (next.endsWith('0000')) {
          secretKeyBufRef.current = '';
          unlockSezarArena();
        }
      }
    };
    window.addEventListener('keydown', onSecretKey);
    return () => window.removeEventListener('keydown', onSecretKey);
  }, [unlockSezarArena]);

  useEffect(() => {
    if (hud.campaignCutsceneActive || isGameMenuOpen) {
      setIsShalbanCmdOpen(false);
    }
  }, [hud.campaignCutsceneActive, isGameMenuOpen]);

  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' && e.code !== 'Escape') return;
      if (e.repeat) return;
      if (isArenaUnlockModalOpen) {
        e.preventDefault();
        setIsArenaUnlockModalOpen(false);
        return;
      }
      if (isArenaPanelOpen) {
        e.preventDefault();
        setIsArenaPanelOpen(false);
        return;
      }
      if (isShalbanCmdOpen) {
        e.preventDefault();
        setIsShalbanCmdOpen(false);
        return;
      }
      if (isHudEditorOpen) {
        e.preventDefault();
        setIsHudEditorOpen(false);
        setIsHudSettingsOpen(true);
        return;
      }
      if (isGraphicsSettingsOpen) {
        e.preventDefault();
        setIsGraphicsSettingsOpen(false);
        return;
      }
      if (isHudSettingsOpen) {
        e.preventDefault();
        setIsHudSettingsOpen(false);
        return;
      }
      if (isCharactersOpen) {
        e.preventDefault();
        setIsCharactersOpen(false);
        return;
      }
      if (isHowToPlayOpen) {
        e.preventDefault();
        setIsHowToPlayOpen(false);
        return;
      }
      if (isArmoryOpen) {
        e.preventDefault();
        setIsArmoryOpen(false);
        return;
      }
      if (gameStateRef.current.status === 'PLAYING') {
        e.preventDefault();
        setIsGameMenuOpen((prev) => !prev);
      } else if (
        gameStateRef.current.status === 'GAME_OVER' ||
        gameStateRef.current.status === 'VICTORY'
      ) {
        e.preventDefault();
        setIsGameMenuOpen(false);
        setGameState((prev) => ({...prev, status: 'START'}));
      } else if (gameStateRef.current.status === 'START') {
        if (mainMenuView !== 'home') {
          e.preventDefault();
          setMainMenuView('home');
        } else {
          exitChat({}).catch(() => {});
        }
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [
    mainMenuView,
    isHowToPlayOpen,
    isArmoryOpen,
    isCharactersOpen,
    isHudSettingsOpen,
    isGraphicsSettingsOpen,
    isHudEditorOpen,
    isShalbanCmdOpen,
    isArenaUnlockModalOpen,
    isArenaPanelOpen,
    exitChat,
  ]);

  const clearGoBadgeTimer = useCallback(() => {
    if (goFadeTimerRef.current !== null) {
      window.clearTimeout(goFadeTimerRef.current);
      goFadeTimerRef.current = null;
    }
  }, []);

  const triggerLaunchCountdown = useCallback(() => {
    clearGoBadgeTimer();
    setShowGoBadge(false);
    setLaunchCountdown(3);
  }, [clearGoBadgeTimer]);

  useEffect(() => {
    if (
      gameState.status !== 'PLAYING' ||
      isGameMenuOpen ||
      isHowToPlayOpen ||
      isArmoryOpen ||
      isCharactersOpen ||
      isHudSettingsOpen ||
      isGraphicsSettingsOpen ||
      isHudEditorOpen ||
      launchCountdown <= 0
    ) {
      return;
    }
    const id = window.setTimeout(() => {
      if (launchCountdown <= 1) {
        setLaunchCountdown(0);
        setShowGoBadge(true);
        goFadeTimerRef.current = window.setTimeout(() => {
          setShowGoBadge(false);
        }, 650);
      } else {
        setLaunchCountdown((c) => c - 1);
      }
    }, 550);
    return () => window.clearTimeout(id);
  }, [
    gameState.status,
    isGameMenuOpen,
    isHowToPlayOpen,
    isArmoryOpen,
    isCharactersOpen,
    isHudSettingsOpen,
    isGraphicsSettingsOpen,
    isHudEditorOpen,
    launchCountdown,
  ]);

  useEffect(
    () => () => {
      clearGoBadgeTimer();
      if (levelUpTimerRef.current) window.clearTimeout(levelUpTimerRef.current);
    },
    [clearGoBadgeTimer],
  );

  const handleEarlyLaunchRelease = useCallback(() => {
    if (launchCountdown > 0) {
      setLaunchCountdown(0);
      setShowGoBadge(false);
    }
  }, [launchCountdown]);

  const startRun = useCallback(
    (level: number, score: number) => {
      const mode: GameMode =
        gameModeRef.current === 'sezar_arena' && !sezarArenaUnlockedRef.current
          ? 'survival'
          : gameModeRef.current;
      const chapter = campaignChapterRef.current;
      const effMap: MapId =
        mode === 'sezar_arena'
          ? 'sezar_arena'
          : mode === 'campaign'
            ? chapter === 2
              ? 'campaign_highway'
              : 'campaign_theater'
            : selectedMapRef.current;
      const effHero: CharacterId =
        mode === 'campaign'
          ? chapter === 2
            ? 'sisi'
            : 'caesar'
          : rosterRef.current.selected;
      // Enforce Zoro-exclusivity for Hardcore at run launch too!
      const effDifficulty: DifficultyId =
        difficultyRef.current === 'hardcore' && effHero !== 'zoro'
          ? 'hard'
          : difficultyRef.current;
      if (effDifficulty !== difficultyRef.current) {
        difficultyRef.current = effDifficulty;
        setDifficulty(effDifficulty);
      }
      const clampedLevel = mode === 'campaign' ? chapter : Math.max(1, level);
      levelStartScoreRef.current = score;
      prevLevelRef.current = clampedLevel;
      runWonRef.current = false;
      Object.assign(sharedInputRef.current, createInitialInputSnapshot());
      Object.assign(hudActionRef.current, {
        aimToggle: 0,
        reload: 0,
        interact: 0,
        kick: 0,
        crouchSlide: 0,
        jump: 0,
        ability: 0,
        grenade: 0,
        heal: 0,
        prone: 0,
        peekLeft: 0,
        peekRight: 0,
        bipodToggle: 0,
        cycleScope: 0,
        talkCompanion: 0,
        skipCutscene: 0,
        shalbanCommand: null,
        arenaCommand: null,
        mysteryDecision: 'none',
      });
      setIsGameMenuOpen(false);
      setIsHowToPlayOpen(false);
      setIsArmoryOpen(false);
      setIsCharactersOpen(false);
      setIsHudSettingsOpen(false);
      setIsGraphicsSettingsOpen(false);
      setIsHudEditorOpen(false);
      setIsShalbanCmdOpen(false);
      setIsArenaUnlockModalOpen(false);
      setIsArenaPanelOpen(false);
      setHud(
        createInitialHud(
          clampedLevel,
          rosterRef.current,
          effMap,
          mode,
          dualPistolsUnlockedRef.current,
          hardcoreProgressRef.current.grozaUnlocked,
          loadoutRef.current.customizations.groza?.concreteLevel ?? 0,
          hardcoreProgressRef.current.hardcoreKills,
          chapter,
          effDifficulty,
        ),
      );
      setGameState((prev) => ({
        ...prev,
        status: 'PLAYING',
        level: clampedLevel,
        score,
      }));
      setGameKey((prev) => prev + 1);
      if (mode === 'campaign' || mode === 'sezar_arena') {
        // Campaign launches straight into cutscene; Sezar Arena launches immediately for instant testing!
        clearGoBadgeTimer();
        setShowGoBadge(false);
        setLaunchCountdown(0);
      } else {
        triggerLaunchCountdown();
      }
      gameAudio.playConfirmSelect();

      if (touchRef.current.usingTouch || isMobile) {
        tryLockLandscape();
      }

      if (sdk) {
        sdk.startGame();
      }
    },
    [sdk, triggerLaunchCountdown, isMobile],
  );

  const initGame = useCallback(() => {
    if (persistenceEnabled && !runWonRef.current) {
      startRun(gameStateRef.current.level, levelStartScoreRef.current);
    } else {
      startRun(1, 0);
    }
  }, [startRun, persistenceEnabled]);

  const resetGame = useCallback(() => {
    startRun(1, 0);
  }, [startRun]);

  const handleTryLevelAgain = useCallback(() => {
    setIsGameMenuOpen(false);
    setIsHowToPlayOpen(false);
    setIsHudSettingsOpen(false);
    setIsGraphicsSettingsOpen(false);
    setIsHudEditorOpen(false);
    setIsArenaPanelOpen(false);
    startRun(gameStateRef.current.level, levelStartScoreRef.current);
  }, [startRun]);

  const handleQuitToMenu = useCallback(() => {
    clearGoBadgeTimer();
    setShowGoBadge(false);
    setLaunchCountdown(0);
    setIsGameMenuOpen(false);
    setIsHowToPlayOpen(false);
    setIsArmoryOpen(false);
    setIsCharactersOpen(false);
    setIsHudSettingsOpen(false);
    setIsGraphicsSettingsOpen(false);
    setIsHudEditorOpen(false);
    setIsShalbanCmdOpen(false);
    setIsArenaUnlockModalOpen(false);
    setIsArenaPanelOpen(false);
    setMainMenuView('home');
    setGameState((prev) => ({...prev, status: 'START'}));
  }, [clearGoBadgeTimer]);

  const applyGraphicsPreset = useCallback((preset: GraphicsPresetId) => {
    gameAudio.playConfirmSelect();
    setGraphicsSettings({...GRAPHICS_PRESETS[preset]});
  }, []);

  const openLiveHudEditor = useCallback(() => {
    gameAudio.playCrispClick();
    setDraftHudSettings({
      ...hudSettings,
      buttonOverrides: {...hudSettings.buttonOverrides},
    });
    setSelectedHudButtonId('fireRight');
    setEditorToolbarCollapsed(false);
    setIsHudSettingsOpen(false);
    setIsShalbanCmdOpen(false);
    setIsHudEditorOpen(true);
  }, [hudSettings]);

  const updateDraftHudButton = useCallback(
    (id: HudControlId, patch: Partial<HudControlOverride>) => {
      setDraftHudSettings((prev) => {
        const cur = prev.buttonOverrides[id] ?? DEFAULT_HUD_CONTROL_OVERRIDE;
        return {
          ...prev,
          buttonOverrides: {
            ...prev.buttonOverrides,
            [id]: {
              ...cur,
              ...patch,
            },
          },
        };
      });
    },
    [],
  );

  const resetDraftHudButton = useCallback((id: HudControlId) => {
    gameAudio.playCrispClick();
    setDraftHudSettings((prev) => {
      const next = {...prev.buttonOverrides};
      delete next[id];
      return {...prev, buttonOverrides: next};
    });
  }, []);

  const beginHudDrag = useCallback(
    (target: HudControlId, e: React.PointerEvent<HTMLElement>) => {
      e.stopPropagation();
      setSelectedHudButtonId(target);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {}
      const rect = getHudItemRect(
        target,
        draftHudSettings,
        stageSize.w,
        stageSize.h,
      );
      hudDragRef.current = {
        target,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        initOffX: rect.left - rect.defaultLeft,
        initOffY: rect.top - rect.defaultTop,
        defaultLeft: rect.defaultLeft,
        defaultTop: rect.defaultTop,
        width: rect.width,
        height: rect.height,
      };
    },
    [draftHudSettings, stageSize],
  );

  const moveHudDrag = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const d = hudDragRef.current;
      if (!d.target || d.pointerId !== e.pointerId) return;
      const targetId = d.target;
      const dx = e.clientX - d.startX;
      const dy = e.clientY - d.startY;
      const cw = Math.max(320, stageSize.w);
      const ch = Math.max(260, stageSize.h);
      const nextLeft = Math.max(
        4,
        Math.min(Math.max(4, cw - d.width - 4), Math.round(d.defaultLeft + d.initOffX + dx)),
      );
      const nextTop = Math.max(
        4,
        Math.min(Math.max(4, ch - d.height - 4), Math.round(d.defaultTop + d.initOffY + dy)),
      );
      const nextOffX = nextLeft - d.defaultLeft;
      const nextOffY = nextTop - d.defaultTop;

      setDraftHudSettings((prev) => {
        const cur = prev.buttonOverrides[targetId] ?? DEFAULT_HUD_CONTROL_OVERRIDE;
        return {
          ...prev,
          buttonOverrides: {
            ...prev.buttonOverrides,
            [targetId]: {
              ...cur,
              x: nextOffX,
              y: nextOffY,
            },
          },
        };
      });
    },
    [stageSize],
  );

  const endHudDrag = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (hudDragRef.current.pointerId !== e.pointerId) return;
    hudDragRef.current.target = null;
    hudDragRef.current.pointerId = null;
  }, []);

  const handleToggleAllAudio = useCallback(() => {
    const nextMuted = gameAudio.toggleMute();
    setAudioMuted(nextMuted);
  }, []);

  const handleAudioVolumeChange = useCallback((nextVal: number) => {
    const clamped = Math.max(0, Math.min(1, nextVal));
    setAudioVolume(clamped);
    gameAudio.setVolume(clamped);
    if (clamped === 0) {
      gameAudio.setMuted(true);
      setAudioMuted(true);
    } else if (gameAudio.getMuteState()) {
      gameAudio.setMuted(false);
      setAudioMuted(false);
    }
  }, []);

  const handleToggleZombieDeathMute = useCallback(() => {
    gameAudio.toggleZombieDeathMute();
    gameAudio.playCrispClick();
  }, []);

  const handleZombieDeathVolumeChange = useCallback((nextVal: number) => {
    const clamped = Math.max(0, Math.min(1, nextVal));
    gameAudio.setZombieDeathVolume(clamped);
    if (clamped === 0) {
      gameAudio.setZombieDeathMuted(true);
    }
  }, []);

  const handleLoadZombieDeathUrl = useCallback(
    (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      gameAudio.playCrispClick();
      void gameAudio.setZombieDeathAudioUrl(zombieDeathUrlInput);
    },
    [zombieDeathUrlInput],
  );

  const handleZombieDeathFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      gameAudio.playCrispClick();
      setZombieDeathUrlInput('');
      void gameAudio.loadZombieDeathAudioFile(file);
    },
    [],
  );

  const handleResetZombieDeathAudio = useCallback(() => {
    gameAudio.playCrispClick();
    setZombieDeathUrlInput('');
    gameAudio.clearCustomZombieDeathAudio();
  }, []);

  usePlaygroundGameLifecycle(gameState, sdk);

  const hasAutoplayed = useRef(false);
  useEffect(() => {
    if (
      !hasAutoplayed.current &&
      new URLSearchParams(window.location.search).has('autoplay')
    ) {
      hasAutoplayed.current = true;
      initGame();
    }
  }, [initGame]);

  const anyModalOpen =
    isGameMenuOpen ||
    isHowToPlayOpen ||
    isArmoryOpen ||
    isCharactersOpen ||
    isHudSettingsOpen ||
    isGraphicsSettingsOpen ||
    isHudEditorOpen ||
    isArenaUnlockModalOpen ||
    isArenaPanelOpen;
  const isScenePaused = gameState.status !== 'PLAYING' || anyModalOpen;
  const hpPct = Math.max(
    0,
    Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100),
  );

  const effectiveMapId: MapId =
    gameMode === 'sezar_arena' && sezarArenaUnlocked
      ? 'sezar_arena'
      : gameMode === 'campaign'
        ? campaignChapter === 2
          ? 'campaign_highway'
          : 'campaign_theater'
        : selectedMap;
  const effectiveCharId: CharacterId =
    gameMode === 'campaign'
      ? campaignChapter === 2
        ? 'sisi'
        : 'caesar'
      : roster.selected;
  const activeCharSpec = CHARACTERS[effectiveCharId];
  const activeCharProg = roster.progress[effectiveCharId];
  const xpPct =
    activeCharProg.level >= MAX_CHARACTER_LEVEL
      ? 100
      : Math.min(
          100,
          Math.round(
            (activeCharProg.xp /
              Math.max(1, getXpForNextLevel(activeCharProg.level))) *
              100,
          ),
        );

  const armorySpec = WEAPONS[selectedArmoryWeapon];
  const armoryCust = loadout.customizations[selectedArmoryWeapon];
  const armoryStock = STOCK_OPTIONS[armoryCust.stock];
  const armoryScope = SCOPE_OPTIONS[armoryCust.scope];
  const armoryConcreteTier: ConcreteTier = isConcreteUpgradeableWeapon(
    selectedArmoryWeapon,
  )
    ? (armoryCust.concreteLevel ?? 0)
    : 0;
  const armoryConcrete = CONCRETE_UPGRADES[armoryConcreteTier];
  const armoryEffectiveMag = getEffectiveWeaponMagSize(
    selectedArmoryWeapon,
    armoryConcreteTier,
  );
  const statDamage = Math.min(
    100,
    Math.round(
      (((armorySpec.damage + armoryConcrete.damageBonus) * armorySpec.pellets) /
        150) *
        100,
    ),
  );
  const statStability = Math.min(
    100,
    Math.round(
      Math.max(
        18,
        100 -
          armorySpec.recoilKick *
            52 *
            armoryStock.recoilMult *
            armoryConcrete.recoilMult,
      ),
    ),
  );
  const statAccuracy = Math.min(
    100,
    Math.round(
      Math.max(
        22,
        100 -
          armorySpec.spread *
            520 *
            armoryStock.spreadMult *
            armoryScope.adsSpreadMult,
      ),
    ),
  );
  const statMobility = Math.min(
    100,
    Math.round(armorySpec.speedMult * armoryStock.speedMult * 84),
  );

  const hudOpacityClamped = Math.max(
    0.45,
    Math.min(1.0, hudSettings.hudOpacity),
  );
  const liveHudLayout = getClampedHudLayout(
    hudSettings,
    stageSize.w,
    stageSize.h,
  );
  const liveItemRect = (id: HudControlId) =>
    getHudItemRect(id, hudSettings, stageSize.w, stageSize.h);
  const getHudBtnOv = (id: HudControlId): HudControlOverride =>
    hudSettings.buttonOverrides[id] ?? DEFAULT_HUD_CONTROL_OVERRIDE;
  const activeCustomBtnOv = getHudBtnOv(selectedHudButtonId);
  const activeDraftBtnOv: HudControlOverride =
    draftHudSettings.buttonOverrides[selectedHudButtonId] ??
    DEFAULT_HUD_CONTROL_OVERRIDE;
  const activeBtnMeta =
    HUD_CONTROL_ITEMS.find((i) => i.id === selectedHudButtonId) ??
    HUD_CONTROL_ITEMS[0];
  const rMinimap = liveItemRect('minimap');
  const rWeaponSlots = liveItemRect('weaponSlots');
  const rAbility = liveItemRect('ability');
  const rKick = liveItemRect('kick');
  const rScope = liveItemRect('cycleScope');
  const rBipod = liveItemRect('bipod');
  const rHeal = liveItemRect('heal');
  const rHealthBar = liveItemRect('healthBar');
  const rGrenade = liveItemRect('grenade');
  const rPrompt = liveItemRect('prompt');

  const scrollShalbanMenu = useCallback((deltaY: number) => {
    const el = shalbanMenuListRef.current;
    if (!el) return;
    el.scrollBy({top: deltaY, behavior: 'smooth'});
  }, []);

  return (
    <div
      className="fixed inset-0 overflow-hidden touch-none flex flex-col bg-[#0c1016] text-slate-100 select-none"
      style={{fontFamily: THEME.fontFamily}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@600;700;800;900&display=swap');
        @keyframes sezarTipTicker {
          0% { transform: translate3d(-50%, 0, 0); }
          100% { transform: translate3d(0%, 0, 0); }
        }
        .sezar-tip-track {
          display: flex;
          width: max-content;
          animation: sezarTipTicker 84s linear infinite;
          will-change: transform;
        }
        .sezar-cmd-scroll {
          scrollbar-width: thin;
          scrollbar-color: rgba(250, 204, 21, 0.75) rgba(24, 24, 27, 0.9);
        }
        .sezar-cmd-scroll::-webkit-scrollbar {
          width: 6px;
        }
        .sezar-cmd-scroll::-webkit-scrollbar-track {
          background: rgba(24, 24, 27, 0.9);
          border-radius: 6px;
        }
        .sezar-cmd-scroll::-webkit-scrollbar-thumb {
          background: rgba(250, 204, 21, 0.78);
          border-radius: 6px;
        }
      `}</style>

      {/* ================================================================= */}
      {/* CLASSIC TOP HUD BAR (Zero 360px overflow + Character Lv & XP)     */}
      {/* ================================================================= */}
      {gameState.status === 'PLAYING' && !hud.campaignCutsceneActive && (
        <header
          dir="ltr"
          style={{opacity: hudOpacityClamped}}
          className="w-full max-w-full overflow-x-hidden flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1 px-2 sm:px-3 py-1.5 bg-zinc-950/95 border-b-2 border-zinc-800 z-20 shrink-0">
          <div
            dir="rtl"
            className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
            {/* HP Pill */}
            <div
              className={`flex items-center gap-1.5 rounded bg-zinc-900 border px-1.5 py-0.5 text-[10px] sm:text-xs font-bold whitespace-nowrap ${
                hud.isRegenerating ? 'border-emerald-400' : 'border-zinc-700'
              }`}>
              <Activity
                size={12}
                className={
                  hud.isRegenerating
                    ? 'text-emerald-400 shrink-0'
                    : 'text-red-400 shrink-0'
                }
              />
              <div className="w-11 sm:w-16 h-2 rounded-sm bg-zinc-800 overflow-hidden border border-zinc-700">
                <div
                  className={`h-full transition-all duration-150 ${
                    hud.isRegenerating
                      ? 'bg-emerald-400'
                      : hpPct > 45
                        ? 'bg-emerald-600'
                        : hpPct > 22
                          ? 'bg-amber-500'
                          : 'bg-red-600'
                  }`}
                  style={{width: `${hpPct}%`}}
                />
              </div>
              <span className="text-zinc-100">{Math.ceil(hud.hp)}</span>
            </div>

            {/* Character Name + Level + XP Bar Pill */}
            <div
              className="flex items-center gap-1 rounded bg-zinc-900 border px-1.5 py-0.5 text-[10px] sm:text-xs font-extrabold whitespace-nowrap"
              style={{borderColor: activeCharSpec.accentColor}}>
              <span style={{color: activeCharSpec.accentColor}}>
                {activeCharSpec.nameAr}
              </span>
              <span className="text-amber-300 font-mono">
                Lv.{activeCharProg.level}
              </span>
              <div className="max-[420px]:hidden w-10 h-1.5 rounded-sm bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-amber-400 transition-all duration-200"
                  style={{width: `${xpPct}%`}}
                />
              </div>
            </div>

            {/* Extra Blood-Shield Bar */}
            {hud.maxShieldHp > 0 && (
              <div className="flex items-center gap-1 rounded bg-red-950/90 border border-red-400/70 px-1.5 py-0.5 text-[10px] sm:text-xs font-extrabold text-red-200 whitespace-nowrap">
                <span>درع</span>
                <div className="w-9 h-2 rounded-sm bg-zinc-900 overflow-hidden">
                  <div
                    className="h-full bg-red-400"
                    style={{
                      width: `${Math.min(100, (hud.shieldHp / Math.max(1, hud.maxShieldHp)) * 100)}%`,
                    }}
                  />
                </div>
                <span className="text-[9px] text-amber-300">
                  {hud.thornCharges > 0
                    ? `×${hud.thornCharges}`
                    : `${Math.ceil(hud.thornCooldownSec)}ث`}
                </span>
              </div>
            )}

            {/* Points Pill */}
            <div
              className={`flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] sm:text-xs font-extrabold whitespace-nowrap ${
                hud.doublePointsSec > 0
                  ? 'bg-amber-950/95 border-yellow-300 text-yellow-200 animate-pulse'
                  : 'bg-zinc-900 border-amber-600/60 text-amber-300'
              }`}>
              <span>{hud.points}</span>
              <span className="max-[420px]:hidden">نقطة/PTS</span>
              {hud.doublePointsSec > 0 && (
                <span className="rounded bg-yellow-400 text-zinc-950 px-1 text-[9px] font-black">
                  ×2 ({Math.ceil(hud.doublePointsSec)}s)
                </span>
              )}
            </div>

            {/* Active Insta-Kill Timer Pill */}
            {hud.instaKillSec > 0 && (
              <div className="flex items-center gap-1 rounded bg-red-950/95 border border-red-400 px-1.5 py-0.5 text-[10px] sm:text-xs font-black text-red-200 whitespace-nowrap animate-pulse">
                <span>ضربة قاضية • Insta-Kill</span>
                <span className="font-mono text-amber-300">
                  {Math.ceil(hud.instaKillSec)}s
                </span>
              </div>
            )}

            {/* Active Difficulty Pill */}
            <div
              className={`flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] sm:text-xs font-black whitespace-nowrap ${
                hud.difficulty === 'hardcore'
                  ? 'bg-red-950/95 border-red-400 text-red-200 shadow-[0_0_10px_rgba(220,38,38,0.45)]'
                  : hud.difficulty === 'hard'
                    ? 'bg-orange-950/90 border-orange-400/80 text-orange-200'
                    : hud.difficulty === 'easy'
                      ? 'bg-emerald-950/90 border-emerald-400/80 text-emerald-200'
                      : 'bg-zinc-900 border-zinc-700 text-zinc-200'
              }`}>
              {hud.difficulty === 'hardcore' && <span>💀</span>}
              <span>{DIFFICULTIES[hud.difficulty].shortAr}</span>
              {hud.difficulty === 'hardcore' && (
                <span className="font-mono text-[9px] text-amber-300 border-r border-red-500/50 pr-1 mr-0.5">
                  {hud.grozaUnlocked
                    ? 'Groza + MJ3 ✓'
                    : `Groza/MJ3 ${Math.min(HARDCORE_GROZA_KILLS_REQ, hud.hardcoreKills)}/${HARDCORE_GROZA_KILLS_REQ}`}
                </span>
              )}
            </div>

            {/* Sezar Arena Quick Controls + Live FPS OR Campaign Stage OR Endless Wave Pill */}
            {hud.gameMode === 'sezar_arena' ? (
              <div className="flex flex-wrap items-center gap-1">
                <div className="flex items-center gap-1 rounded bg-cyan-950/95 border border-cyan-400 px-1.5 py-0.5 text-[10px] sm:text-xs font-black text-cyan-100 whitespace-nowrap">
                  <span>🧪 ساحة سيزار</span>
                  <span className="font-mono text-emerald-300">
                    {hud.arenaFps} FPS
                  </span>
                  <span className="text-red-300">({hud.zombiesRemaining})</span>
                </div>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    dispatchArenaCommand({
                      kind: 'spawn_zombie',
                      archetype: 'walker',
                      count: 1,
                    });
                  }}
                  className={`min-h-[26px] px-2 py-0.5 rounded bg-emerald-700 hover:bg-emerald-600 border-emerald-300 text-white font-black text-[10px] whitespace-nowrap pointer-events-auto touch-none ${CLASSIC_BTN}`}>
                  +1 زومبي
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    gameAudio.playCrispClick();
                    setIsArenaPanelOpen(true);
                  }}
                  className={`min-h-[26px] px-2 py-0.5 rounded bg-cyan-500 hover:bg-cyan-400 border-white text-zinc-950 font-black text-[10px] whitespace-nowrap pointer-events-auto touch-none shadow-[0_0_12px_rgba(34,211,238,0.5)] ${CLASSIC_BTN}`}>
                  🧪 لوحة الساحة • Lab
                </button>
              </div>
            ) : hud.gameMode === 'campaign' ? (
              hud.campaignChapter === 2 ? (
                <div className="flex items-center gap-1.5 rounded bg-sky-950/95 border border-sky-400/85 px-1.5 py-0.5 text-[10px] sm:text-xs font-extrabold text-sky-100 whitespace-nowrap">
                  <span>الحملة • المرحلة ٢ (الطريق السريع)</span>
                  <span className="text-amber-300 font-mono">
                    {hud.highwaySpeedKmh}km/h
                  </span>
                  <span className="text-red-300">
                    🚓×{hud.highwayCarsRemaining}
                  </span>
                  <span className="text-emerald-300 font-mono">
                    {hud.highwayProgressPct}%
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-1 rounded bg-rose-950/90 border border-rose-400/80 px-1.5 py-0.5 text-[10px] sm:text-xs font-extrabold text-rose-100 whitespace-nowrap">
                  <span>الحملة • المرحلة {hud.campaignStage}/3</span>
                  <span className="text-amber-300">({hud.zombiesRemaining})</span>
                </div>
              )
            ) : (
              <div className="flex items-center gap-1 rounded bg-zinc-900 border border-zinc-700 px-1.5 py-0.5 text-[10px] sm:text-xs font-bold text-zinc-200 whitespace-nowrap">
                <span>موجة/W{hud.wave} ∞</span>
                <span className="text-red-400">({hud.zombiesRemaining})</span>
              </div>
            )}

            {/* Electrical Power Status Pill (hidden during Stage 2 Highway Chase!) */}
            {!(hud.gameMode === 'campaign' && hud.campaignChapter === 2) && (
              <div
                className={`max-[460px]:hidden flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] sm:text-xs font-extrabold whitespace-nowrap ${
                  hud.powerOn
                    ? 'bg-emerald-950/90 border-emerald-400 text-emerald-300'
                    : 'bg-zinc-900 border-red-500/70 text-red-300'
                }`}>
                <Zap size={11} />
                <span>
                  {hud.powerOn ? 'الكهرباء/PWR: ON' : 'الكهرباء/PWR: OFF'}
                </span>
              </div>
            )}

            {/* Owned Magic Perks */}
            {hud.ownedPerks.length > 0 && (
              <div className="flex flex-wrap items-center gap-1">
                {hud.ownedPerks.map((pid) => {
                  const perk = MAGIC_PERKS[pid];
                  let sub = '';
                  if (pid === 'stealth') {
                    sub =
                      hud.stealthActiveSec > 0
                        ? ` ${Math.ceil(hud.stealthActiveSec)}ث`
                        : hud.stealthCooldownSec > 0
                          ? ` (${Math.ceil(hud.stealthCooldownSec)}ث)`
                          : ' جاهز';
                  } else if (pid === 'self_revive') {
                    sub = hud.reviveReady ? ' ✓' : ' ✗';
                  }
                  return (
                    <span
                      key={pid}
                      className="rounded px-1.5 py-0.5 text-[9px] sm:text-[10px] font-extrabold border whitespace-nowrap"
                      style={{
                        borderColor: perk.color,
                        color: perk.color,
                        backgroundColor: 'rgba(18, 20, 26, 0.92)',
                      }}>
                      {perk.shortAr}
                      {sub}
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              gameAudio.playCrispClick();
              setIsGameMenuOpen(true);
            }}
            data-testid="menu-button"
            className={`shrink-0 min-h-[34px] px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-500 border-amber-300 text-zinc-950 font-black text-[11px] sm:text-xs tracking-wide ${CLASSIC_BTN}`}>
            القائمة • Menu
          </button>
        </header>
      )}

      {/* ================================================================= */}
      {/* 3D CANVAS CONTAINER + NON-BLOCKING OVERLAYS                        */}
      {/* ================================================================= */}
      <div
        ref={canvasStageRef}
        className="flex-1 w-full min-h-0 relative bg-zinc-950 overflow-hidden">
        <Game
          key={`${gameKey}_${gameMode}_${effectiveMapId}_${difficulty}`}
          gameMode={gameMode}
          difficulty={
            difficulty === 'hardcore' && effectiveCharId !== 'zoro'
              ? 'hard'
              : difficulty
          }
          mapId={effectiveMapId}
          graphicsSettings={graphicsSettings}
          gameState={gameState}
          setGameState={setGameState}
          gameStateRef={gameStateRef}
          externalInputRef={sharedInputRef}
          touchRef={touchRef}
          slotRequestRef={slotRequestRef}
          hudActionRef={hudActionRef}
          loadout={loadout}
          dualPistolsUnlocked={dualPistolsUnlocked}
          grozaUnlocked={hardcoreProgress.grozaUnlocked}
          hardcoreKills={hardcoreProgress.hardcoreKills}
          onHardcoreKill={handleHardcoreKill}
          onCycleActiveScope={handleCycleActiveScope}
          onCampaignFinalComplete={handleCampaignFinalComplete}
          characterId={effectiveCharId}
          characterLevel={activeCharProg.level}
          characterXp={activeCharProg.xp}
          onEarnXp={handleEarnXp}
          armoryOpen={isArmoryOpen}
          armoryPreviewWeapon={selectedArmoryWeapon}
          armoryOrbitRef={armoryOrbitRef}
          assistOnRef={assistOnRef}
          isPaused={isScenePaused}
          showWorldLabels={gameState.status === 'PLAYING' && !anyModalOpen}
          launchCountdown={launchCountdown}
          onEarlyLaunchRelease={handleEarlyLaunchRelease}
          onHudSync={setHud}
        />

        {/* ================================================================= */}
        {/* 5 DISTINCT OPTICAL SCOPE ADS LENS OVERLAYS (Sniper 8x / Thermal / NVG / WWII / Hybrid Laser) */}
        {/* ================================================================= */}
        {gameState.status === 'PLAYING' &&
          !anyModalOpen &&
          !hud.isMelee &&
          hud.adsAlpha > 0.55 && (
            <div
              className="absolute inset-0 pointer-events-none z-[14] flex items-center justify-center overflow-hidden"
              style={{
                opacity: Math.min(1, (hud.adsAlpha - 0.55) / 0.3),
              }}>
              {/* 1. LONG-RANGE 6x-8x SNIPER SCOPE (Full Ocular Mask + Mil-Dot Stadia) */}
              {hud.activeScope === 'sniper_8x' && (
                <div className="relative w-full h-full flex items-center justify-center">
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle at center, rgba(14, 165, 233, 0.05) 0%, rgba(14, 165, 233, 0.08) 32%, rgba(2, 6, 14, 0.98) 40%, rgba(2, 6, 14, 1) 100%)',
                    }}
                  />
                  <div className="relative w-[min(74vmin,520px)] h-[min(74vmin,520px)] rounded-full border-[5px] border-zinc-900 shadow-[0_0_0_2px_rgba(56,189,248,0.45),inset_0_0_32px_rgba(56,189,248,0.18)] flex items-center justify-center">
                    <svg viewBox="0 0 200 200" className="w-full h-full">
                      {/* Main precision crosswires */}
                      <line x1="8" y1="100" x2="192" y2="100" stroke="#0f172a" strokeWidth="1.2" />
                      <line x1="100" y1="8" x2="100" y2="192" stroke="#0f172a" strokeWidth="1.2" />
                      {/* Heavy outer duplex posts */}
                      <line x1="8" y1="100" x2="54" y2="100" stroke="#020617" strokeWidth="3.2" />
                      <line x1="146" y1="100" x2="192" y2="100" stroke="#020617" strokeWidth="3.2" />
                      <line x1="100" y1="146" x2="100" y2="192" stroke="#020617" strokeWidth="3.2" />
                      {/* Illuminated Mil-Dot Stadia Ticks */}
                      {[64, 76, 88, 112, 124, 136].map((p) => (
                        <g key={p}>
                          <circle cx={p} cy="100" r="1.4" fill="#38bdf8" />
                          <circle cx="100" cy={p} r="1.4" fill="#38bdf8" />
                        </g>
                      ))}
                      {/* Drop-compensation horizontal ladder */}
                      <line x1="92" y1="112" x2="108" y2="112" stroke="#38bdf8" strokeWidth="0.9" />
                      <line x1="94" y1="124" x2="106" y2="124" stroke="#38bdf8" strokeWidth="0.9" />
                      <circle cx="100" cy="100" r="1.7" fill="#ef4444" />
                    </svg>
                    <div className="absolute bottom-5 rounded bg-black/75 border border-sky-400/50 px-2 py-0.5 text-[10px] font-mono font-black text-sky-300">
                      8.0× SNIPER MIL-DOT
                    </div>
                  </div>
                </div>
              )}

              {/* 2. THERMAL FLIR SCOPE (Cool Dark Sensor Field + Blazing Glowing Targets!) */}
              {hud.activeScope === 'thermal' && (
                <div className="relative w-full h-full flex items-center justify-center">
                  {/* Cool deep-blue thermal background filter (zombies glow hot orange-yellow through 3D!) */}
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle at center, rgba(15, 36, 86, 0.24) 0%, rgba(12, 24, 64, 0.34) 36%, rgba(3, 6, 16, 0.96) 46%, rgba(2, 4, 12, 0.99) 100%)',
                    }}
                  />
                  <div className="relative w-[min(78vmin,540px)] h-[min(78vmin,540px)] rounded-full border-[5px] border-orange-500/60 shadow-[inset_0_0_40px_rgba(249,115,22,0.22)] flex items-center justify-center">
                    <svg viewBox="0 0 200 200" className="w-full h-full">
                      {/* FLIR Sensor Corner Brackets */}
                      <path d="M55 55 L70 55 M55 55 L55 70" stroke="#fb923c" strokeWidth="1.6" fill="none" />
                      <path d="M145 55 L130 55 M145 55 L145 70" stroke="#fb923c" strokeWidth="1.6" fill="none" />
                      <path d="M55 145 L70 145 M55 145 L55 130" stroke="#fb923c" strokeWidth="1.6" fill="none" />
                      <path d="M145 145 L130 145 M145 145 L145 130" stroke="#fb923c" strokeWidth="1.6" fill="none" />
                      {/* Center Thermal Diamond Crosshair */}
                      <line x1="76" y1="100" x2="94" y2="100" stroke="#fef08a" strokeWidth="1.5" />
                      <line x1="106" y1="100" x2="124" y2="100" stroke="#fef08a" strokeWidth="1.5" />
                      <line x1="100" y1="76" x2="100" y2="94" stroke="#fef08a" strokeWidth="1.5" />
                      <line x1="100" y1="106" x2="100" y2="124" stroke="#fef08a" strokeWidth="1.5" />
                      <circle cx="100" cy="100" r="2.2" fill="#f97316" />
                    </svg>
                    <div className="absolute top-6 flex items-center gap-2 rounded bg-black/75 border border-orange-400/60 px-2.5 py-0.5 text-[10px] font-mono font-black text-orange-300">
                      <span>FLIR THERMAL • HOT TARGET</span>
                    </div>
                    <div className="absolute bottom-6 flex items-center gap-1.5 text-[9px] font-mono text-zinc-200 bg-black/70 px-2 py-0.5 rounded">
                      <span className="text-sky-400">COLD</span>
                      <span className="w-16 h-1.5 rounded-sm bg-gradient-to-r from-blue-700 via-orange-500 to-yellow-200" />
                      <span className="text-yellow-300">HOT</span>
                    </div>
                  </div>
                </div>
              )}

              {/* 3. NIGHT VISION (NVG) SCOPE (Bright Green Phosphor Amplification + Scanlines!) */}
              {hud.activeScope === 'night_vision' && (
                <div className="relative w-full h-full flex items-center justify-center">
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle at center, rgba(34, 197, 94, 0.14) 0%, rgba(22, 163, 74, 0.22) 38%, rgba(2, 14, 6, 0.94) 48%, rgba(1, 8, 4, 0.98) 100%)',
                    }}
                  />
                  {/* Subtle NVG Phosphor Scanlines */}
                  <div
                    className="absolute inset-0 opacity-20"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(0deg, rgba(74, 222, 128, 0.28) 0px, rgba(74, 222, 128, 0.28) 1px, transparent 1px, transparent 4px)',
                    }}
                  />
                  <div className="relative w-[min(80vmin,560px)] h-[min(80vmin,560px)] rounded-full border-[5px] border-emerald-500/70 shadow-[inset_0_0_42px_rgba(34,197,94,0.32)] flex items-center justify-center">
                    <svg viewBox="0 0 200 200" className="w-full h-full">
                      <circle cx="100" cy="100" r="24" fill="none" stroke="#4ade80" strokeWidth="1.2" strokeDasharray="6 4" />
                      {/* Illuminated NVG Chevron Reticle */}
                      <path d="M92 106 L100 97 L108 106" fill="none" stroke="#4ade80" strokeWidth="2" />
                      <line x1="60" y1="100" x2="84" y2="100" stroke="#4ade80" strokeWidth="1.4" />
                      <line x1="116" y1="100" x2="140" y2="100" stroke="#4ade80" strokeWidth="1.4" />
                      <circle cx="100" cy="100" r="1.8" fill="#86efac" />
                    </svg>
                    <div className="absolute top-6 rounded bg-emerald-950/85 border border-emerald-400/70 px-2.5 py-0.5 text-[10px] font-mono font-black text-emerald-300">
                      NVG GEN-3 • IR ILLUMINATOR ON
                    </div>
                  </div>
                </div>
              )}

              {/* 4. WWII VINTAGE SCOPE (Aged Brass Bezel + Warm Sepia Rim + Classic German T-Post!) */}
              {hud.activeScope === 'ww2_vintage' && (
                <div className="relative w-full h-full flex items-center justify-center">
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle at center, rgba(217, 119, 6, 0.06) 0%, rgba(180, 83, 9, 0.14) 32%, rgba(18, 12, 6, 0.97) 41%, rgba(8, 6, 4, 1) 100%)',
                    }}
                  />
                  <div className="relative w-[min(70vmin,480px)] h-[min(70vmin,480px)] rounded-full border-[7px] border-amber-800/90 shadow-[0_0_0_2px_rgba(245,158,11,0.5),inset_0_0_36px_rgba(120,53,15,0.45)] flex items-center justify-center">
                    <svg viewBox="0 0 200 200" className="w-full h-full">
                      {/* Authentic WWII German #1 Heavy T-Post Reticle */}
                      <line x1="8" y1="100" x2="84" y2="100" stroke="#0c0a09" strokeWidth="4.2" />
                      <line x1="116" y1="100" x2="192" y2="100" stroke="#0c0a09" strokeWidth="4.2" />
                      <polygon points="100,100 95,112 95,192 105,192 105,112" fill="#0c0a09" />
                      {/* Fine hairline alignment guides */}
                      <line x1="84" y1="100" x2="116" y2="100" stroke="#1c1917" strokeWidth="0.9" />
                      <line x1="100" y1="12" x2="100" y2="100" stroke="#1c1917" strokeWidth="0.8" opacity="0.55" />
                    </svg>
                    <div className="absolute bottom-5 rounded bg-stone-950/85 border border-amber-500/60 px-2.5 py-0.5 text-[10px] font-mono font-black text-amber-300">
                      ZF-39 • WWII VINTAGE 4×
                    </div>
                  </div>
                </div>
              )}

              {/* 5. HYBRID / TACTICAL LASER SIGHT (Open Unobstructed Sight Picture + Laser Lock Dot!) */}
              {hud.activeScope === 'hybrid_laser' && (
                <div className="relative flex flex-col items-center justify-center">
                  <div className="w-2 h-2 rounded-full bg-red-500 shadow-[0_0_12px_#ef4444,0_0_4px_#fff]" />
                </div>
              )}
            </div>
          )}

        {/* BodyCam Vignette + Low-HP Pulsing Bloody Edges */}
        {gameState.status === 'PLAYING' && !anyModalOpen && (
          <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
            <div
              className="absolute inset-0"
              style={{
                boxShadow:
                  hud.isAiming && !hud.isMelee
                    ? 'inset 0 0 110px 30px rgba(2, 6, 14, 0.78)'
                    : 'inset 0 0 80px 22px rgba(2, 6, 14, 0.66)',
              }}
            />
            {/* Persistent Bloody Edge Effect when Health is low (<= 35%) */}
            {hpPct <= 35 && (
              <div
                className="absolute inset-0 animate-pulse"
                style={{
                  boxShadow: `inset 0 0 ${Math.round(95 + (35 - hpPct) * 2)}px ${Math.round(24 + (35 - hpPct) * 0.8)}px rgba(185, 28, 28, 0.72)`,
                }}
              />
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* 4. STANDALONE TACTICAL RADAR / MINIMAP (Independent Position/Size) */}
        {/* ================================================================= */}
        {gameState.status === 'PLAYING' &&
          !anyModalOpen &&
          !hud.campaignCutsceneActive &&
          rMinimap.visible && (
          <div
            style={{
              opacity: rMinimap.opacity,
              top: `${rMinimap.top}px`,
              left: `${rMinimap.left}px`,
              transform: `scale(${rMinimap.scale})`,
              transformOrigin: 'top left',
            }}
            className="absolute z-[34] pointer-events-none flex flex-col items-start gap-1">
            <div className="relative w-[78px] h-[78px] [@media(max-height:450px)]:w-[66px] [@media(max-height:450px)]:h-[66px] sm:w-[92px] sm:h-[92px] rounded-lg border-2 border-zinc-500/80 bg-zinc-950/85 overflow-hidden shadow-xl">
              {/* Tactical Radar Grid & Range Rings */}
              <div className="absolute inset-0 border border-emerald-500/20 rounded-full m-2" />
              <div className="absolute inset-0 border border-emerald-500/15 rounded-full m-5" />
              <div className="absolute inset-x-0 top-1/2 h-[1px] bg-emerald-500/20" />
              <div className="absolute inset-y-0 left-1/2 w-[1px] bg-emerald-500/20" />

              {/* Forward Sight Cone */}
              <div
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full w-10 h-10 opacity-25"
                style={{
                  background:
                    'conic-gradient(from -28deg at 50% 100%, rgba(56,189,248,0.85) 0deg 56deg, transparent 56deg)',
                }}
              />

              {/* Active Dynamic Mystery Box Cyan Marker on Radar */}
              {hud.boxRadarPos && (
                <div
                  title="موقع صندوق الأسلحة"
                  className="absolute w-2.5 h-2.5 rotate-45 bg-cyan-400 border border-white -translate-x-1/2 -translate-y-1/2 shadow-[0_0_6px_#22d3ee]"
                  style={{
                    left: `${50 + hud.boxRadarPos.rx * 43}%`,
                    top: `${50 + hud.boxRadarPos.rz * 43}%`,
                  }}
                />
              )}

              {/* Main Power Switch Amber Marker on Radar (until Power is ON!) */}
              {hud.powerRadarPos && !hud.powerOn && (
                <div
                  title="لوحة التيار الكهربائي"
                  className="absolute w-2.5 h-2.5 rounded-sm bg-amber-400 border border-zinc-950 -translate-x-1/2 -translate-y-1/2 animate-pulse shadow-[0_0_6px_#f59e0b]"
                  style={{
                    left: `${50 + hud.powerRadarPos.rx * 43}%`,
                    top: `${50 + hud.powerRadarPos.rz * 43}%`,
                  }}
                />
              )}

              {/* Goofy Companion (Shalban) Friendly Lime-Yellow Dot on Radar */}
              {hud.companionRadarPos && (
                <div
                  title="شلبان • Shalban"
                  className="absolute w-2.5 h-2.5 rounded-full bg-yellow-300 border border-teal-900 -translate-x-1/2 -translate-y-1/2 shadow-[0_0_6px_#facc15]"
                  style={{
                    left: `${50 + hud.companionRadarPos.rx * 43}%`,
                    top: `${50 + hud.companionRadarPos.rz * 43}%`,
                  }}
                />
              )}

              {/* Room 6 Weapon Upgrade Machine Neon Magenta/Gold Diamond on Radar (once Power is ON!) */}
              {hud.upgradeMachineRadarPos && (
                <div
                  title="آلة تطوير الأسلحة (غرفة ٦) • Weapon Upgrade Machine"
                  className="absolute w-2.5 h-2.5 rotate-45 bg-fuchsia-400 border border-amber-200 -translate-x-1/2 -translate-y-1/2 animate-pulse shadow-[0_0_8px_#e879f9]"
                  style={{
                    left: `${50 + hud.upgradeMachineRadarPos.rx * 43}%`,
                    top: `${50 + hud.upgradeMachineRadarPos.rz * 43}%`,
                  }}
                />
              )}

              {/* Solar Power Piece / Solar Door Mechanism Radar Marker (☀) */}
              {hud.solarRadarPos && !hud.solarDoorUnlocked && (
                <div
                  title="قطعة / آلية الطاقة الشمسية • Solar Piece / Mechanism"
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none"
                  style={{
                    left: `${50 + hud.solarRadarPos.rx * 43}%`,
                    top: `${50 + hud.solarRadarPos.rz * 43}%`,
                  }}>
                  <div className="w-3 h-3 rounded-full bg-amber-300 border-2 border-cyan-200 animate-pulse shadow-[0_0_10px_#fde047]" />
                  <span className="mt-0.5 px-1 rounded bg-amber-950/95 text-[7px] font-black text-amber-200 leading-none whitespace-nowrap">
                    ☀
                  </span>
                </div>
              )}

              {/* Campaign Stage Waypoint Objective Marker (Staircase / Rose Garden Gate) */}
              {hud.campaignRadarTarget &&
                (!hud.solarRadarPos || hud.solarDoorUnlocked) && (
                <div
                  title="هدف المرحلة • Stage Objective"
                  className="absolute w-3 h-3 rotate-45 bg-emerald-400 border-2 border-white -translate-x-1/2 -translate-y-1/2 animate-pulse shadow-[0_0_8px_#34d399]"
                  style={{
                    left: `${50 + hud.campaignRadarTarget.rx * 43}%`,
                    top: `${50 + hud.campaignRadarTarget.rz * 43}%`,
                  }}
                />
              )}

              {/* Sisi's Marked Objective Location Pin on the Map (Rose Garden!) */}
              {hud.sisiRadarPos && (
                <div
                  title="موقع سيسي • Sisi's Location"
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none"
                  style={{
                    left: `${50 + hud.sisiRadarPos.rx * 43}%`,
                    top: `${50 + hud.sisiRadarPos.rz * 43}%`,
                  }}>
                  <div className="w-3 h-3 rounded-full bg-rose-400 border-2 border-white animate-pulse shadow-[0_0_10px_#fb7185]" />
                  <span className="mt-0.5 px-1 rounded bg-rose-950/90 text-[7px] font-black text-rose-200 leading-none whitespace-nowrap">
                    سيسي
                  </span>
                </div>
              )}

              {/* Live Nearby Enemy / Sound Danger Dots */}
              {hud.radarBlips.map((b, i) => (
                <div
                  key={i}
                  className={`absolute rounded-full -translate-x-1/2 -translate-y-1/2 ${
                    b.isBrute
                      ? 'w-2.5 h-2.5 bg-red-500 ring-1 ring-amber-300'
                      : 'w-1.5 h-1.5 bg-red-500 shadow-[0_0_4px_#ef4444]'
                  }`}
                  style={{
                    left: `${50 + b.rx * 44}%`,
                    top: `${50 + b.rz * 44}%`,
                  }}
                />
              ))}

              {/* Player Center Arrow */}
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-amber-400 border border-white shadow" />

              {/* Floor + REC Tag */}
              <div
                dir="ltr"
                className="absolute bottom-0.5 inset-x-1 flex items-center justify-between text-[8px] font-mono font-bold text-zinc-300">
                <span>F{hud.playerFloor}</span>
                {hudSettings.showRecStamp && (
                  <span className="text-red-400">
                    ● {formatBodyCamTime(hud.elapsedSec)}
                  </span>
                )}
              </div>
            </div>
            <div
              dir="rtl"
              className="rounded bg-zinc-950/85 border border-zinc-700 px-1.5 py-0.5 text-[9px] font-bold text-amber-300 whitespace-nowrap">
              {hud.roomNameAr}
            </div>
            {!(hud.gameMode === 'campaign' && hud.campaignChapter === 2) && (
              <div
                dir="rtl"
                className="rounded bg-zinc-950/85 border border-cyan-500/60 px-1.5 py-0.5 text-[8px] font-bold text-cyan-300 whitespace-nowrap">
                ◆ الصندوق/Box: {hud.activeBoxRoomAr}
              </div>
            )}
            {hud.gameMode === 'campaign' &&
              hud.campaignStage === 1 &&
              !hud.solarDoorUnlocked && (
                <div
                  dir="rtl"
                  className={`max-w-[186px] sm:max-w-[245px] rounded border px-1.5 py-0.5 text-[8px] sm:text-[9px] font-black leading-tight flex items-center justify-between gap-1.5 ${
                    hud.solarPieceCollected
                      ? 'bg-cyan-950/92 border-cyan-300 text-cyan-100 shadow-[0_0_10px_rgba(56,189,248,0.35)]'
                      : 'bg-amber-950/90 border-amber-400/85 text-amber-100'
                  }`}>
                  <span>
                    {hud.solarPieceCollected
                      ? '☀ قطعة الطاقة الشمسية معك! ضعها بآلية الباب'
                      : '☀ قطعة الطاقة الشمسية: الغرفة ٣ (ط٢)'}
                  </span>
                </div>
              )}
            {hud.gameMode === 'campaign' && hud.sisiDistanceM !== null && (
              <div
                dir="rtl"
                className="max-w-[186px] sm:max-w-[245px] rounded bg-rose-950/92 border border-rose-300/85 px-1.5 py-0.5 text-[8px] sm:text-[9px] font-black text-rose-100 leading-tight shadow-[0_0_12px_rgba(251,113,133,0.4)] flex items-center justify-between gap-1.5">
                <span>💗 موقع سيسي: حديقة الورود</span>
                <span className="font-mono text-amber-300 shrink-0">
                  {hud.sisiDistanceM}m
                </span>
              </div>
            )}
            {hud.gameMode === 'campaign' && hud.campaignObjectiveAr && (
              <div
                dir="rtl"
                className="max-w-[186px] sm:max-w-[245px] rounded bg-zinc-950/90 border border-rose-400/70 px-1.5 py-0.5 text-[8px] sm:text-[9px] font-extrabold text-rose-100 leading-tight shadow">
                <div>🎯 {hud.campaignObjectiveAr}</div>
                {hud.campaignDifficultyAr && (
                  <div className="text-[7px] sm:text-[8px] text-amber-300">
                    الصعوبة: {hud.campaignDifficultyAr}
                  </div>
                )}
              </div>
            )}

            {/* Highway Chase Escape Progress Strip during Campaign Stage 2 */}
            {hud.gameMode === 'campaign' && hud.campaignChapter === 2 && (
              <div
                dir="rtl"
                className="w-[168px] sm:w-[210px] rounded bg-sky-950/92 border border-sky-400/80 px-2 py-1 flex flex-col gap-0.5 shadow">
                <div className="flex items-center justify-between text-[8px] sm:text-[9px] font-black text-sky-100">
                  <span>🏍️ الهروب على الطريق السريع</span>
                  <span className="text-emerald-300 font-mono">
                    {hud.highwayProgressPct}%
                  </span>
                </div>
                <div className="h-1.5 rounded bg-zinc-900 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-l from-emerald-400 via-sky-400 to-amber-400 transition-all duration-150"
                    style={{width: `${hud.highwayProgressPct}%`}}
                  />
                </div>
              </div>
            )}

            {/* Compact Non-Intrusive Shalban Talk + Command Menu Toggle Row Under Minimap (Survival & Stage 1)! */}
            {!(hud.gameMode === 'campaign' && hud.campaignChapter === 2) && (
            <div className="relative pointer-events-auto flex flex-wrap items-center gap-1 mt-0.5">
              <button
                type="button"
                dir="rtl"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  hudActionRef.current.talkCompanion += 1;
                }}
                title="تحدّث مع شلبان • Talk to Shalban (T)"
                className="pointer-events-auto touch-none px-2 py-0.5 min-h-[26px] rounded-md bg-zinc-950/75 hover:bg-teal-900/85 active:scale-95 border border-yellow-400/75 text-yellow-200 text-[9px] sm:text-[10px] font-extrabold flex items-center gap-1 shadow transition-all">
                <span>💬</span>
                <span>شلبان</span>
                {!showTouchControls && (
                  <span className="text-[8px] text-amber-300/90 font-mono">
                    [T]
                  </span>
                )}
              </button>

              <button
                type="button"
                dir="rtl"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  gameAudio.playCrispClick();
                  setIsShalbanCmdOpen((prev) => !prev);
                }}
                title="قائمة أوامر شلبان • Shalban Commands"
                className={`pointer-events-auto touch-none px-2 py-0.5 min-h-[26px] rounded-md active:scale-95 border text-[9px] sm:text-[10px] font-black flex items-center gap-1 shadow transition-all ${
                  hud.shalbanAbilityActiveSec > 0
                    ? 'bg-amber-500/95 border-yellow-200 text-zinc-950 animate-pulse'
                    : isShalbanCmdOpen
                      ? 'bg-teal-800/95 border-yellow-300 text-yellow-100'
                      : 'bg-zinc-950/80 hover:bg-amber-950/90 border-amber-400/85 text-amber-200'
                }`}>
                <span>🎯</span>
                <span>أوامر شلبان</span>
                {hud.shalbanAbilityDisabled ? null : hud.shalbanAbilityActiveSec > 0 ? (
                  <span className="font-mono text-[9px]">
                    🔥{Math.ceil(hud.shalbanAbilityActiveSec)}ث
                  </span>
                ) : hud.shalbanAbilityCooldownSec <= 0 ? (
                  <span className="text-emerald-300 text-[9px]">⚡</span>
                ) : null}
              </button>

            </div>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* SHALBAN VERTICALLY SCROLLABLE COMMAND MENU POP-UP (Touch & Mouse) */}
        {/* Clamped cleanly inside viewport so NO command is ever clipped!    */}
        {/* ================================================================= */}
        {gameState.status === 'PLAYING' &&
          !anyModalOpen &&
          !hud.campaignCutsceneActive &&
          isShalbanCmdOpen && (
            <div
              dir="rtl"
              onPointerDown={(e) => e.stopPropagation()}
              onWheel={(e) => e.stopPropagation()}
              style={{
                top: liveHudLayout.isShortLandscape
                  ? '8px'
                  : viewportSize.w < 460
                    ? `${Math.min(182, 146 + liveHudLayout.minimapY)}px`
                    : `${Math.min(120, 12 + liveHudLayout.minimapY)}px`,
                left:
                  viewportSize.w < 460
                    ? '10px'
                    : `${Math.min(viewportSize.w - 252, 114 + liveHudLayout.minimapX)}px`,
                maxHeight: liveHudLayout.isShortLandscape
                  ? 'calc(100% - 16px)'
                  : viewportSize.w < 460
                    ? 'min(264px, calc(100% - 196px))'
                    : 'min(290px, calc(100% - 24px))',
              }}
              className="absolute z-[46] w-[min(244px,calc(100%-20px))] rounded-xl bg-zinc-950/96 backdrop-blur-md border-2 border-amber-400/95 p-2 shadow-[0_12px_34px_rgba(0,0,0,0.9)] flex flex-col gap-1.5 pointer-events-auto">
              {/* Sticky Menu Header with Up/Down Scroll Stepper & Close Button */}
              <div className="shrink-0 flex items-center justify-between gap-1 border-b border-zinc-800 pb-1">
                <span className="text-[11px] sm:text-xs font-black text-yellow-300 truncate">
                  أوامر شلبان • Shalban
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label="تمرير للأعلى"
                    onClick={(e) => {
                      e.stopPropagation();
                      scrollShalbanMenu(-90);
                    }}
                    className="w-6 h-6 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-amber-300 text-[10px] font-black flex items-center justify-center">
                    ▲
                  </button>
                  <button
                    type="button"
                    aria-label="تمرير للأسفل"
                    onClick={(e) => {
                      e.stopPropagation();
                      scrollShalbanMenu(90);
                    }}
                    className="w-6 h-6 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-amber-300 text-[10px] font-black flex items-center justify-center">
                    ▼
                  </button>
                  <button
                    type="button"
                    aria-label="إغلاق القائمة"
                    onClick={(e) => {
                      e.stopPropagation();
                      gameAudio.playCrispClick();
                      setIsShalbanCmdOpen(false);
                    }}
                    className="w-6 h-6 rounded bg-zinc-800 hover:bg-red-900 border border-zinc-600 text-[10px] font-bold text-zinc-200 flex items-center justify-center">
                    ✕
                  </button>
                </div>
              </div>

              {/* Vertically Scrollable Command List (Touch Pan-Y + Wheel + Buttons) */}
              <div
                ref={shalbanMenuListRef}
                onPointerDown={(e) => e.stopPropagation()}
                onWheel={(e) => e.stopPropagation()}
                style={{
                  touchAction: 'pan-y',
                  WebkitOverflowScrolling: 'touch',
                }}
                className="sezar-cmd-scroll flex-1 min-h-0 overflow-y-auto overscroll-contain flex flex-col gap-1.5 pl-0.5 py-0.5">
                {(
                  [
                    {
                      cmd: 'stay_back' as ShalbanCommand,
                      label: 'ابقا بعيدا',
                      sub:
                        hud.shalbanStance === 'stay_back'
                          ? '✓ مفعّل • Active'
                          : 'مسافة آمنة • Keep Distance',
                      active: hud.shalbanStance === 'stay_back',
                    },
                    {
                      cmd: 'cover_back' as ShalbanCommand,
                      label: 'غطي ضهري',
                      sub:
                        hud.shalbanStance === 'cover_back'
                          ? '✓ مفعّل • Active'
                          : 'حماية خلفية • Rear Guard',
                      active: hud.shalbanStance === 'cover_back',
                    },
                    {
                      cmd: 'draw_points' as ShalbanCommand,
                      label: 'اسحب سحبه من نقاطي',
                      sub: hud.shalbanAbilityDisabled
                        ? `${SHALBAN_POINTS_PULL_COST} نقطة • تعزيز نيران (45ث)`
                        : `${SHALBAN_POINTS_PULL_COST} نقطة • تعزيز وشحن -60ث`,
                      active: hud.shalbanBoostSec > 0,
                    },
                    ...(hud.shalbanAbilityDisabled
                      ? []
                      : [
                          {
                            cmd: 'use_ability' as ShalbanCommand,
                            label: 'استخدم قدرتك الآن',
                            sub:
                              hud.shalbanAbilityActiveSec > 0
                                ? `الرشاش الأخرق شغال (${Math.ceil(hud.shalbanAbilityActiveSec)}ث)`
                                : hud.shalbanAbilityCooldownSec > 0
                                  ? `الرشاش الأخرق (${Math.floor(Math.ceil(hud.shalbanAbilityCooldownSec) / 60)}:${String(Math.ceil(hud.shalbanAbilityCooldownSec) % 60).padStart(2, '0')})`
                                  : 'الرشاش الأخرق (59ث) • جاهز ⚡',
                            active: hud.shalbanAbilityActiveSec > 0,
                          },
                        ]),
                  ] as const
                ).map((item) => (
                  <button
                    key={item.cmd}
                    type="button"
                    style={{touchAction: 'pan-y'}}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      shalbanTapStartYRef.current = e.clientY;
                      shalbanTapMovedRef.current = false;
                    }}
                    onPointerMove={(e) => {
                      if (
                        shalbanTapStartYRef.current !== null &&
                        Math.abs(e.clientY - shalbanTapStartYRef.current) > 8
                      ) {
                        shalbanTapMovedRef.current = true;
                      }
                    }}
                    onPointerUp={() => {
                      shalbanTapStartYRef.current = null;
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (shalbanTapMovedRef.current) {
                        shalbanTapMovedRef.current = false;
                        return;
                      }
                      hudActionRef.current.shalbanCommand = item.cmd;
                      setIsShalbanCmdOpen(false);
                    }}
                    className={`shrink-0 w-full min-h-[44px] px-2.5 py-2 rounded-lg border text-right flex flex-col justify-center leading-tight active:scale-[0.98] transition-all ${
                      item.cmd === 'use_ability' &&
                      hud.shalbanAbilityActiveSec > 0
                        ? 'bg-amber-600/95 border-yellow-200 text-zinc-950'
                        : item.cmd === 'use_ability' &&
                            hud.shalbanAbilityCooldownSec <= 0
                          ? 'bg-orange-900/90 hover:bg-orange-800 border-amber-400 text-amber-100'
                          : item.active
                            ? 'bg-emerald-950/95 border-emerald-400 text-emerald-100'
                            : 'bg-zinc-900/95 hover:bg-zinc-800 border-zinc-700 text-zinc-100'
                    }`}>
                    <span className="text-xs font-black">{item.label}</span>
                    <span
                      className={`text-[9px] font-bold mt-0.5 ${
                        item.cmd === 'use_ability' &&
                        hud.shalbanAbilityActiveSec > 0
                          ? 'text-zinc-900'
                          : 'text-amber-300/90'
                      }`}>
                      {item.sub}
                    </span>
                  </button>
                ))}
              </div>

              <div className="shrink-0 text-center text-[9px] font-bold text-zinc-400 border-t border-zinc-800/80 pt-0.5">
                {hud.shalbanAbilityDisabled
                  ? '💀 هارد كور: لا توجد قدرة لشلبان'
                  : '↕ اسحب للأعلى أو الأسفل • Scroll Up/Down'}
              </div>
            </div>
          )}

        {/* ================================================================= */}
        {/* 3. STANDALONE WEAPON SLOTS + AMMO (Completely Separated Widget!)  */}
        {/* ================================================================= */}
        {gameState.status === 'PLAYING' &&
          !anyModalOpen &&
          !hud.campaignCutsceneActive &&
          rWeaponSlots.visible && (
          <div
            dir="rtl"
            style={{
              opacity: rWeaponSlots.opacity,
              left: `${rWeaponSlots.left}px`,
              top: `${rWeaponSlots.top}px`,
              width: `${rWeaponSlots.width}px`,
              transform: `scale(${rWeaponSlots.scale})`,
              transformOrigin: 'center center',
            }}
            className="absolute z-[35] flex flex-col items-end gap-1 pointer-events-auto touch-none">
            <div className="w-full flex items-center justify-end gap-1">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  requestSlotSwitch(0);
                }}
                className={`min-h-[28px] flex-1 min-w-0 flex items-center justify-center gap-1 rounded px-1.5 py-0.5 text-[9px] sm:text-[10px] font-extrabold truncate pointer-events-auto touch-none ${CLASSIC_BTN} ${
                  hud.activeSlot === 0
                    ? 'bg-zinc-200 border-amber-400 text-zinc-950'
                    : 'bg-zinc-900/90 border-zinc-600 text-zinc-200 hover:bg-zinc-800'
                }`}>
                <span className="rounded-sm bg-zinc-950 px-1 text-[8px] text-amber-400 shrink-0">
                  1
                </span>
                {WEAPONS[hud.slot1Id].isPremiumReward && (
                  <span className="text-cyan-400 text-[9px] shrink-0">💎</span>
                )}
                <span className="truncate">{WEAPONS[hud.slot1Id].shortAr}</span>
                {hud.slot1UpgradeLevel > 0 && (
                  <span
                    className="rounded px-0.5 text-[8px] font-black text-zinc-950 shrink-0"
                    style={{
                      backgroundColor:
                        WEAPON_UPGRADE_COLORS[Math.min(6, hud.slot1UpgradeLevel)],
                    }}>
                    +{hud.slot1UpgradeLevel}
                  </span>
                )}
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  requestSlotSwitch('toggle');
                }}
                title="تبديل السلاح (Q)"
                className={`min-w-[26px] min-h-[28px] shrink-0 rounded bg-amber-600 hover:bg-amber-500 border-amber-300 text-zinc-950 font-black text-[10px] px-1 flex items-center justify-center pointer-events-auto touch-none ${CLASSIC_BTN}`}>
                ⇄
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  requestSlotSwitch(1);
                }}
                className={`min-h-[28px] flex-1 min-w-0 flex items-center justify-center gap-1 rounded px-1.5 py-0.5 text-[9px] sm:text-[10px] font-extrabold truncate pointer-events-auto touch-none ${CLASSIC_BTN} ${
                  hud.activeSlot === 1 && hud.slot2Id
                    ? 'bg-zinc-200 border-amber-400 text-zinc-950'
                    : 'bg-zinc-900/90 border-zinc-600 text-zinc-300 hover:bg-zinc-800'
                }`}>
                <span className="rounded-sm bg-zinc-950 px-1 text-[8px] text-amber-400 shrink-0">
                  2
                </span>
                {hud.slot2Id && WEAPONS[hud.slot2Id].isPremiumReward && (
                  <span className="text-cyan-400 text-[9px] shrink-0">💎</span>
                )}
                <span className="truncate">
                  {hud.slot2Id ? WEAPONS[hud.slot2Id].shortAr : 'فارغة'}
                </span>
                {hud.slot2Id && hud.slot2UpgradeLevel > 0 && (
                  <span
                    className="rounded px-0.5 text-[8px] font-black text-zinc-950 shrink-0"
                    style={{
                      backgroundColor:
                        WEAPON_UPGRADE_COLORS[Math.min(6, hud.slot2UpgradeLevel)],
                    }}>
                    +{hud.slot2UpgradeLevel}
                  </span>
                )}
              </button>
            </div>

            <div className="w-full flex flex-wrap items-center justify-end gap-1 rounded bg-zinc-950/90 border border-zinc-700 px-1.5 py-0.5 text-[9px] sm:text-[10px] font-extrabold shadow">
              {WEAPONS[hud.weaponId].isPremiumReward && (
                <span className="rounded bg-cyan-950 border border-cyan-400/80 px-1 text-[8px] font-black text-cyan-200">
                  💎
                </span>
              )}
              {WEAPONS[hud.weaponId].inscriptionAr && (
                <span className="max-[440px]:hidden rounded bg-amber-950/90 border border-amber-400/70 px-1 text-[8px] font-black text-amber-200">
                  «{WEAPONS[hud.weaponId].inscriptionAr}»
                </span>
              )}
              {hud.weaponUpgradeLevel > 0 && (
                <span
                  className="rounded px-1 text-[8px] font-black text-zinc-950"
                  style={{
                    backgroundColor:
                      WEAPON_UPGRADE_COLORS[Math.min(6, hud.weaponUpgradeLevel)],
                  }}>
                  Lv.{hud.weaponUpgradeLevel}/{MAX_WEAPON_UPGRADES}
                </span>
              )}
              <span
                className={`font-mono ${
                  !hud.isMelee && hud.ammo === 0 && hud.reserveAmmo === 0
                    ? 'text-red-400 font-black'
                    : 'text-white'
                }`}>
                {hud.isMelee
                  ? '∞'
                  : hud.reloading
                    ? 'تلقيم...'
                    : `${hud.ammo} / ${hud.reserveAmmo}`}
              </span>
              <span className="rounded bg-zinc-800 px-1 text-[8px] text-cyan-300 font-mono">
                {getWeaponAmmoTypeLabel(hud.weaponId)}
              </span>
            </div>
          </div>
        )}

        {/* STANDALONE CHARACTER ABILITY BUTTON (Independent Position/Size/Opacity!) */}
        {gameState.status === 'PLAYING' &&
          !anyModalOpen &&
          !hud.campaignCutsceneActive &&
          rAbility.visible &&
          (activeCharSpec.abilityType === 'passive' ? (
            <div
              dir="rtl"
              style={{
                opacity: rAbility.opacity,
                left: `${rAbility.left}px`,
                top: `${rAbility.top}px`,
                width: `${rAbility.width}px`,
                height: `${rAbility.height}px`,
                transform: `scale(${rAbility.scale})`,
                transformOrigin: 'center center',
              }}
              className="absolute z-[35] rounded border border-emerald-500/70 bg-emerald-950/85 px-1.5 text-[10px] font-extrabold text-emerald-200 flex items-center justify-center gap-1 whitespace-nowrap pointer-events-none">
              <Zap size={10} className="text-emerald-400 shrink-0" />
              <span className="truncate">
                نقاوة +{getCaesarHealBonusPct(activeCharProg.level)}%
              </span>
            </div>
          ) : (
            <button
              type="button"
              dir="rtl"
              style={{
                opacity: rAbility.opacity,
                left: `${rAbility.left}px`,
                top: `${rAbility.top}px`,
                width: `${rAbility.width}px`,
                height: `${rAbility.height}px`,
                transform: `scale(${rAbility.scale})`,
                transformOrigin: 'center center',
              }}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                hudActionRef.current.ability += 1;
              }}
              title={`${activeCharSpec.abilityNameAr} (X)`}
              className={`absolute z-[35] rounded px-1.5 text-[10px] font-extrabold flex items-center justify-center gap-1 whitespace-nowrap pointer-events-auto touch-none overflow-hidden ${CLASSIC_BTN} ${
                hud.abilityActiveSec > 0
                  ? effectiveCharId === 'zoro'
                    ? 'bg-zinc-950 border-purple-400 text-purple-200 shadow-[0_0_16px_rgba(88,28,135,0.9)] animate-pulse'
                    : effectiveCharId === 'ahmed_youssef'
                      ? 'bg-red-600 border-amber-300 text-white shadow-[0_0_18px_rgba(239,68,68,0.9)] animate-pulse'
                      : 'bg-purple-600 border-purple-200 text-white'
                  : hud.abilityCooldownSec <= 0
                    ? effectiveCharId === 'zoro'
                      ? 'bg-zinc-950 hover:bg-purple-950 border-purple-400 text-purple-200 animate-pulse'
                      : effectiveCharId === 'ahmed_youssef'
                        ? 'bg-red-700 hover:bg-red-600 border-amber-300 text-white shadow-[0_0_14px_rgba(239,68,68,0.6)] animate-pulse'
                        : 'bg-rose-700 hover:bg-rose-600 border-rose-300 text-white animate-pulse'
                    : 'bg-zinc-900/85 border-zinc-700 text-zinc-400'
              }`}>
              {effectiveCharId === 'ahmed_youssef' &&
                hud.abilityCooldownSec > 0 &&
                hud.abilityActiveSec <= 0 && (
                  <div
                    className="absolute inset-y-0 right-0 bg-red-600/25 pointer-events-none transition-all duration-200"
                    style={{
                      width: `${Math.max(0, Math.min(100, (1 - hud.abilityCooldownSec / AHMED_YOUSSEF_COOLDOWN_SEC) * 100))}%`,
                    }}
                  />
                )}
              {effectiveCharId === 'ahmed_youssef' ? (
                <span className="shrink-0 relative z-10">☂️</span>
              ) : (
                <Zap size={10} className="shrink-0 relative z-10" />
              )}
              <span className="truncate relative z-10">
                {effectiveCharId === 'ahmed_youssef' && hud.ahmedSpinStep > 0
                  ? `لفة ${hud.ahmedSpinStep}/3 (360°)`
                  : activeCharSpec.abilityNameAr}
              </span>
              <span className="font-mono text-[9px] shrink-0 relative z-10">
                {hud.abilityActiveSec > 0
                  ? effectiveCharId === 'ahmed_youssef'
                    ? '360°'
                    : `${Math.ceil(hud.abilityActiveSec)}ث`
                  : hud.abilityCooldownSec > 0
                    ? `${Math.ceil(hud.abilityCooldownSec)}ث`
                    : '[X]'}
              </span>
            </button>
          ))}

        {/* STANDALONE KICK BUTTON (Independent Position/Size/Opacity!) */}
        {gameState.status === 'PLAYING' &&
          !anyModalOpen &&
          !hud.campaignCutsceneActive &&
          !(hud.gameMode === 'campaign' && hud.campaignChapter === 2) &&
          rKick.visible && (
            <button
              type="button"
              dir="rtl"
              style={{
                opacity: rKick.opacity,
                left: `${rKick.left}px`,
                top: `${rKick.top}px`,
                width: `${rKick.width}px`,
                height: `${rKick.height}px`,
                transform: `scale(${rKick.scale})`,
                transformOrigin: 'center center',
              }}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                hudActionRef.current.kick += 1;
              }}
              className={`absolute z-[35] rounded px-1.5 text-[10px] font-extrabold flex items-center justify-center whitespace-nowrap pointer-events-auto touch-none ${CLASSIC_BTN} ${
                hud.kickCooldownRatio >= 0.99
                  ? 'bg-amber-700/90 border-amber-400 text-white hover:bg-amber-600'
                  : 'bg-zinc-900/80 border-zinc-700 text-zinc-400'
              }`}>
              ركلة [F]
            </button>
          )}

        {/* STANDALONE DESKTOP QUICK SCOPE SWITCH BUTTON (On touch, rendered by TouchControlsOverlay at the exact same coords!) */}
        {gameState.status === 'PLAYING' &&
          !showTouchControls &&
          !anyModalOpen &&
          !hud.campaignCutsceneActive &&
          !hud.isMelee &&
          !WEAPONS[hud.weaponId].noAds &&
          rScope.visible && (
            <button
              type="button"
              dir="rtl"
              style={{
                opacity: rScope.opacity,
                left: `${rScope.left}px`,
                top: `${rScope.top}px`,
                width: `${rScope.width}px`,
                height: `${rScope.height}px`,
                transform: `scale(${rScope.scale})`,
                transformOrigin: 'center center',
              }}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                hudActionRef.current.cycleScope += 1;
              }}
              title="تبديل السكوب فوراً • Quick Scope Switch [N]"
              className={`absolute z-[35] rounded-lg px-1 text-[9px] font-black flex flex-col items-center justify-center leading-tight pointer-events-auto touch-none bg-cyan-950/95 hover:bg-cyan-900 border-cyan-400/85 text-cyan-200 ${CLASSIC_BTN}`}>
              <span>🔭 {SCOPE_OPTIONS[hud.activeScope].shortAr}</span>
              <span className="font-mono text-[8px] text-amber-300">[N]</span>
            </button>
          )}

        {/* STANDALONE DESKTOP 180° BIPOD BUTTON (On touch, rendered by TouchControlsOverlay at the exact same coords!) */}
        {gameState.status === 'PLAYING' &&
          !showTouchControls &&
          !anyModalOpen &&
          !hud.campaignCutsceneActive &&
          hud.canDeployBipod &&
          rBipod.visible && (
            <button
              type="button"
              dir="rtl"
              style={{
                opacity: rBipod.opacity,
                left: `${rBipod.left}px`,
                top: `${rBipod.top}px`,
                width: `${rBipod.width}px`,
                height: `${rBipod.height}px`,
                transform: `scale(${rBipod.scale})`,
                transformOrigin: 'center center',
              }}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                hudActionRef.current.bipodToggle += 1;
              }}
              title="تثبيت/طي المسند (زاوية دوران 180°) • Toggle 180° Bipod [B]"
              className={`absolute z-[35] rounded-lg px-1 text-[9px] font-black flex flex-col items-center justify-center leading-tight pointer-events-auto touch-none ${CLASSIC_BTN} ${
                hud.bipodDeployed
                  ? 'bg-emerald-600 border-emerald-200 text-white shadow-[0_0_12px_rgba(16,185,129,0.7)]'
                  : 'bg-amber-950/95 hover:bg-amber-900 border-amber-400 text-amber-200'
              }`}>
              <span>▼ مسند</span>
              <span className="font-mono text-[8px]">
                {hud.bipodDeployed ? '180° ON' : '[B]'}
              </span>
            </button>
          )}

        {/* STANDALONE HEAL / MEDKIT BUTTON (COMPLETELY SEPARATED FROM HEALTH BAR & GRENADE!) */}
        {gameState.status === 'PLAYING' &&
          !anyModalOpen &&
          !hud.campaignCutsceneActive &&
          rHeal.visible && (
            <button
              type="button"
              dir="rtl"
              style={{
                opacity: rHeal.opacity,
                left: `${rHeal.left}px`,
                top: `${rHeal.top}px`,
                width: `${rHeal.width}px`,
                height: `${rHeal.height}px`,
                transform: `scale(${rHeal.scale})`,
                transformOrigin: 'center center',
              }}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                hudActionRef.current.heal += 1;
              }}
              title="إسعاف وشفاء • Heal (H)"
              className={`absolute z-[35] px-1.5 py-0.5 rounded-lg text-[10px] font-extrabold flex flex-col items-center justify-center leading-tight pointer-events-auto touch-none ${CLASSIC_BTN} ${
                hud.medkits > 0
                  ? 'bg-emerald-800/95 border-emerald-300 text-white hover:bg-emerald-700'
                  : 'bg-zinc-900/85 border-zinc-700 text-zinc-500'
              }`}>
              <span>+ إسعاف</span>
              <span className="text-[9px] font-mono">({hud.medkits})</span>
            </button>
          )}

        {/* STANDALONE HEALTH & BOOST BAR (COMPLETELY SEPARATED FROM HEAL & GRENADE!) */}
        {gameState.status === 'PLAYING' &&
          !anyModalOpen &&
          !hud.campaignCutsceneActive &&
          rHealthBar.visible && (
            <div
              dir="rtl"
              style={{
                opacity: rHealthBar.opacity,
                left: `${rHealthBar.left}px`,
                top: `${rHealthBar.top}px`,
                width: `${rHealthBar.width}px`,
                height: `${rHealthBar.height}px`,
                transform: `scale(${rHealthBar.scale})`,
                transformOrigin: 'center center',
              }}
              className="absolute z-[35] rounded-lg bg-zinc-950/90 border border-zinc-600 px-2 py-1 shadow-xl flex flex-col justify-center gap-1 pointer-events-none">
              <div className="flex items-center gap-1">
                <span className="text-[8px] font-bold text-amber-300">
                  طاقة
                </span>
                <div className="flex-1 h-1.5 rounded-sm bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-l from-amber-300 to-amber-500 transition-all duration-150"
                    style={{
                      width: `${Math.max(0, Math.min(100, hud.boostEnergy))}%`,
                    }}
                  />
                </div>
              </div>
              <div className="relative h-3 rounded-sm bg-zinc-800 overflow-hidden border border-zinc-700">
                <div
                  className={`h-full transition-all duration-150 ${
                    hpPct > 50
                      ? 'bg-emerald-500'
                      : hpPct > 25
                        ? 'bg-amber-400'
                        : 'bg-red-600 animate-pulse'
                  }`}
                  style={{width: `${hpPct}%`}}
                />
                <span className="absolute inset-0 flex items-center justify-center text-[9px] font-mono font-black text-white drop-shadow">
                  {hud.difficulty === 'hardcore'
                    ? `💀 ${Math.max(0, Math.min(3, Math.ceil(hud.hp / Math.ceil(hud.maxHp / 3))))}/3 • ${Math.ceil(hud.hp)}`
                    : `${Math.ceil(hud.hp)} / ${hud.maxHp}`}
                </span>
              </div>
            </div>
          )}

        {/* STANDALONE GRENADE / FRAG BUTTON (COMPLETELY SEPARATED FROM HEALTH BAR & HEAL!) */}
        {gameState.status === 'PLAYING' &&
          !anyModalOpen &&
          !hud.campaignCutsceneActive &&
          rGrenade.visible && (
            <button
              type="button"
              dir="rtl"
              style={{
                opacity: rGrenade.opacity,
                left: `${rGrenade.left}px`,
                top: `${rGrenade.top}px`,
                width: `${rGrenade.width}px`,
                height: `${rGrenade.height}px`,
                transform: `scale(${rGrenade.scale})`,
                transformOrigin: 'center center',
              }}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                hudActionRef.current.grenade += 1;
              }}
              title="رمي قنبلة • Grenade (G)"
              className={`absolute z-[35] px-1.5 py-0.5 rounded-lg text-[10px] font-extrabold flex flex-col items-center justify-center leading-tight pointer-events-auto touch-none ${CLASSIC_BTN} ${
                hud.grenades > 0
                  ? 'bg-red-800/95 border-red-300 text-white hover:bg-red-700'
                  : 'bg-zinc-900/85 border-zinc-700 text-zinc-500'
              }`}>
              <span>قنبلة</span>
              <span className="text-[9px] font-mono">({hud.grenades})</span>
            </button>
          )}

        {/* Active Ability / Stealth Vignettes */}
        {gameState.status === 'PLAYING' && hud.stealthActiveSec > 0 && (
          <div
            className="absolute inset-0 pointer-events-none z-10"
            style={{
              boxShadow: 'inset 0 0 90px 24px rgba(168, 85, 247, 0.42)',
            }}
          />
        )}
        {gameState.status === 'PLAYING' &&
          effectiveCharId === 'fares' &&
          hud.abilityActiveSec > 0 && (
            <div
              className="absolute inset-0 pointer-events-none z-10"
              style={{
                boxShadow: 'inset 0 0 80px 18px rgba(245, 158, 11, 0.35)',
              }}
            />
          )}
        {gameState.status === 'PLAYING' &&
          effectiveCharId === 'ahmed_youssef' &&
          hud.ahmedSpinStep > 0 && (
            <div
              className="absolute inset-0 pointer-events-none z-10"
              style={{
                boxShadow:
                  'inset 0 0 110px 26px rgba(220, 38, 38, 0.55), inset 0 0 42px 8px rgba(250, 204, 21, 0.35)',
              }}
            />
          )}

        {/* Zoro's Smooth-Fading Demonic Black Aura Screen-Edge Vignette (Adapts per Scary Form!) */}
        {gameState.status === 'PLAYING' && hud.mindControlAlpha > 0.01 && (() => {
          const zForm =
            hud.zoroScaryVariant !== null
              ? ZORO_SCARY_FORMS[hud.zoroScaryVariant % ZORO_SCARY_FORMS.length]
              : ZORO_SCARY_FORMS[0];
          return (
            <div
              className="absolute inset-0 pointer-events-none z-10 transition-opacity duration-150"
              style={{
                opacity: Math.max(0, Math.min(1, hud.mindControlAlpha)),
                boxShadow: `inset 0 0 135px 46px rgba(4, 2, 10, 0.94), inset 0 0 68px 16px ${zForm.vignetteAccentRgba}`,
              }}
            />
          );
        })()}

        {/* Shalban's Glowing Yellow Aura Point-Delivery Arrival Glow */}
        {gameState.status === 'PLAYING' && hud.shalbanTransferFlash > 0.02 && (
          <div
            className="absolute inset-0 pointer-events-none z-[17] transition-opacity duration-150"
            style={{
              opacity: Math.min(0.88, hud.shalbanTransferFlash),
              boxShadow:
                'inset 0 0 120px 36px rgba(250, 204, 21, 0.72), inset 0 0 54px 12px rgba(254, 240, 138, 0.65)',
            }}
          />
        )}

        {/* Active Insta-Kill Subtle Crimson Aura */}
        {gameState.status === 'PLAYING' && hud.instaKillSec > 0 && (
          <div
            className="absolute inset-0 pointer-events-none z-10"
            style={{
              boxShadow: 'inset 0 0 75px 14px rgba(239, 68, 68, 0.34)',
            }}
          />
        )}

        {/* Golden White-Hot Screen Flash when Kaboom triggers! */}
        {gameState.status === 'PLAYING' && hud.kaboomFlash > 0.02 && (
          <div
            className="absolute inset-0 pointer-events-none z-[18]"
            style={{
              opacity: Math.min(0.85, hud.kaboomFlash),
              background:
                'radial-gradient(circle at center, rgba(254, 249, 195, 0.95) 0%, rgba(245, 158, 11, 0.72) 60%, rgba(234, 88, 12, 0.35) 100%)',
            }}
          />
        )}

        {gameState.status === 'PLAYING' && hud.damageFlash > 0.04 && (
          <div
            className="absolute inset-0 pointer-events-none z-10 transition-opacity duration-100"
            style={{
              opacity: hud.damageFlash * 0.55,
              boxShadow: 'inset 0 0 85px 28px rgba(220, 38, 38, 0.9)',
            }}
          />
        )}

        {gameState.status === 'PLAYING' &&
          hud.isRegenerating &&
          hud.damageFlash <= 0.04 && (
            <div
              className="absolute inset-0 pointer-events-none z-10"
              style={{
                boxShadow: 'inset 0 0 55px 10px rgba(16, 185, 129, 0.22)',
              }}
            />
          )}

        {/* Directional Blood / Damage Arc Indicator + Crosshair + Hitmarker */}
        {gameState.status === 'PLAYING' &&
          !anyModalOpen &&
          !hud.campaignCutsceneActive &&
          launchCountdown <= 0 && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-[15]">
              {/* Red Directional Damage Arc rotating around center toward attacker! */}
              {hud.damageDirAlpha > 0.04 && (
                <div
                  className="absolute w-44 h-44 sm:w-56 sm:h-56 flex items-start justify-center"
                  style={{
                    opacity: Math.min(1, hud.damageDirAlpha),
                    transform: `rotate(${hud.damageDirAngleDeg}deg)`,
                  }}>
                  <svg viewBox="0 0 120 40" className="w-28 h-10 drop-shadow-[0_0_8px_rgba(239,68,68,0.95)]">
                    <path
                      d="M 14 34 Q 60 -6 106 34 Q 60 12 14 34 Z"
                      fill="rgba(220, 38, 38, 0.92)"
                    />
                  </svg>
                </div>
              )}

              <div
                className="relative flex items-center justify-center"
                style={{
                  transform: `scale(${hudSettings.crosshairScale})`,
                }}>
              {hudSettings.showCrosshair && (!hud.isAiming || hud.isMelee) && (
                <div className="relative w-12 h-12 flex items-center justify-center">
                  <div className="w-1 h-1 rounded-full bg-amber-300 shadow-[0_0_4px_#000]" />
                  {!hud.isMelee && (
                    <>
                      <div
                        className="absolute w-[2px] h-2.5 bg-white/90 shadow-[0_0_3px_#000]"
                        style={{
                          transform: `translateY(${-(8 + hud.crosshairSpread * 16)}px)`,
                        }}
                      />
                      <div
                        className="absolute w-[2px] h-2.5 bg-white/90 shadow-[0_0_3px_#000]"
                        style={{
                          transform: `translateY(${8 + hud.crosshairSpread * 16}px)`,
                        }}
                      />
                      <div
                        className="absolute h-[2px] w-2.5 bg-white/90 shadow-[0_0_3px_#000]"
                        style={{
                          transform: `translateX(${-(8 + hud.crosshairSpread * 16)}px)`,
                        }}
                      />
                      <div
                        className="absolute h-[2px] w-2.5 bg-white/90 shadow-[0_0_3px_#000]"
                        style={{
                          transform: `translateX(${8 + hud.crosshairSpread * 16}px)`,
                        }}
                      />
                    </>
                  )}
                </div>
              )}

              {hud.hitMarker > 0.05 && (
                <div
                  className="absolute flex items-center justify-center"
                  style={{opacity: Math.min(1, hud.hitMarker)}}>
                  <div
                    className={`absolute w-5 h-[2px] rotate-45 ${
                      hud.hitMarkerHead ? 'bg-amber-300' : 'bg-red-400'
                    }`}
                  />
                  <div
                    className={`absolute w-5 h-[2px] -rotate-45 ${
                      hud.hitMarkerHead ? 'bg-amber-300' : 'bg-red-400'
                    }`}
                  />
                </div>
              )}
              </div>
            </div>
          )}

        {/* Contextual Toasts + Level-Up Banner */}
        {gameState.status === 'PLAYING' &&
          !anyModalOpen &&
          !hud.campaignCutsceneActive && (
          <div
            dir="rtl"
            className="absolute top-14 inset-x-0 flex flex-col items-center gap-1 pointer-events-none z-[32] px-4">
            {showTouchControls &&
              isPortraitViewport &&
              !dismissedRotateHint && (
                <div className="pointer-events-auto flex items-center gap-2 rounded bg-zinc-950/95 border border-zinc-600 px-3 py-1 text-[11px] font-bold text-zinc-100 shadow-lg">
                  <span>يفضّل الوضع الأفقي وملء الشاشة</span>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      toggleFullscreenAndLandscape();
                    }}
                    className="rounded bg-amber-500 px-2 py-0.5 text-[10px] font-black text-zinc-950">
                    أفقي ⛶
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setDismissedRotateHint(true);
                    }}
                    className="text-zinc-400 hover:text-white px-1">
                    ✕
                  </button>
                </div>
              )}
            {levelUpBanner && (
              <div className="rounded bg-amber-500 border-2 border-white px-3.5 py-1 text-xs font-black text-zinc-950 shadow-xl">
                ★ {levelUpBanner} ★
              </div>
            )}
            {/* Zoro's Active Changing Scary Appearance Portrait & Form Readout! */}
            {effectiveCharId === 'zoro' &&
              hud.zoroScaryVariant !== null &&
              hud.mindControlAlpha > 0.05 && (() => {
                const zForm =
                  ZORO_SCARY_FORMS[
                    hud.zoroScaryVariant % ZORO_SCARY_FORMS.length
                  ];
                return (
                  <div
                    style={{
                      opacity: Math.min(1, hud.mindControlAlpha * 1.1),
                      borderColor: zForm.wispAccent,
                    }}
                    className="rounded-xl bg-zinc-950/90 border-2 px-2.5 py-1 shadow-[0_0_22px_rgba(0,0,0,0.9)] flex items-center gap-2 transition-opacity duration-150">
                    <CharacterPortrait
                      id="zoro"
                      zoroForm={hud.zoroScaryVariant}
                      sizeClass="w-10 h-10 sm:w-11 sm:h-11"
                    />
                    <div className="flex flex-col items-start text-right leading-tight">
                      <span
                        className="text-[10px] sm:text-xs font-black"
                        style={{color: zForm.wispAccent}}>
                        زورو • {zForm.nameAr}
                      </span>
                      <span className="text-[9px] font-bold text-zinc-300">
                        {hud.zoroHoverAlpha > 0.08
                          ? `يرتفع عن الأرض • ضحكة شريرة خافتة (${Math.ceil(hud.abilityActiveSec)}ث)`
                          : `الهالة السوداء مفعّلة (${Math.ceil(hud.abilityActiveSec)}ث)`}
                      </span>
                    </div>
                  </div>
                );
              })()}
            {/* Ahmed Youssef Active 3× 360° Oversized Red Umbrella Spin Indicator! */}
            {effectiveCharId === 'ahmed_youssef' && hud.ahmedSpinStep > 0 && (
              <div className="rounded-xl bg-red-950/92 border-2 border-amber-300 px-3 py-1 shadow-[0_0_24px_rgba(239,68,68,0.75)] flex items-center gap-2 animate-pulse">
                <CharacterPortrait
                  id="ahmed_youssef"
                  expression="serious"
                  sizeClass="w-9 h-9 sm:w-10 sm:h-10"
                />
                <div className="flex flex-col items-start text-right leading-tight">
                  <span className="text-[11px] sm:text-xs font-black text-amber-300">
                    ☂️ أحمد يوسف • المظلة الحمراء العملاقة
                  </span>
                  <span className="text-[10px] font-black text-white">
                    دوران 360° — لفة {hud.ahmedSpinStep} / 3 • Spin {hud.ahmedSpinStep}/3
                  </span>
                </div>
              </div>
            )}
            {hud.shalbanAbilityActiveSec > 0 && (
              <div className="rounded-lg bg-amber-950/92 border border-amber-400 px-3 py-0.5 text-[11px] font-black text-amber-200 shadow-[0_0_14px_rgba(245,158,11,0.45)] flex items-center gap-1.5">
                <span>🔥 شلبان: الرشاش الأخرق (رشاشين ثقال)</span>
                <span className="font-mono text-yellow-300">
                  {Math.ceil(hud.shalbanAbilityActiveSec)}ث
                </span>
              </div>
            )}
            {hud.bipodDeployed && (
              <div className="rounded-lg bg-emerald-950/92 border border-emerald-400 px-3 py-1 text-[11px] font-extrabold text-emerald-200 shadow flex flex-col items-center gap-1">
                <span>
                  ▼ مسند مفعّل (Bipod) — زاوية دوران 180° • ثبات فائق وتحكم بالارتداد
                </span>
                <div className="w-40 h-1.5 rounded-full bg-zinc-900 border border-emerald-500/60 relative overflow-hidden">
                  <div
                    className="absolute top-0 bottom-0 w-3 rounded-full bg-amber-300 shadow-[0_0_6px_#fde047] -translate-x-1/2"
                    style={{
                      left: `${Math.max(5, Math.min(95, 50 - hud.bipodArcRatio * 45))}%`,
                    }}
                  />
                </div>
              </div>
            )}
            {hud.weaponId === 'mj3' &&
              (hud.mj3OverheatLockSec > 0 || hud.barrelHeat > 0.05) && (
                <div
                  className={`rounded-lg px-3 py-0.5 text-[10px] sm:text-[11px] font-black flex items-center gap-2 border ${
                    hud.mj3OverheatLockSec > 0
                      ? 'bg-red-950/95 border-red-400 text-red-100 shadow-[0_0_18px_rgba(239,68,68,0.65)] animate-pulse'
                      : 'bg-orange-950/92 border-orange-400 text-orange-200 shadow-[0_0_14px_rgba(249,115,22,0.5)]'
                  }`}>
                  <span>
                    {hud.mj3OverheatLockSec > 0
                      ? `🔥 تبريد سبطانة MJ3 — توقف الإطلاق (${hud.mj3OverheatLockSec.toFixed(1)}ث)`
                      : `🔥 سبطانة MJ3 ساخنة (${hud.mj3RoundsFired}/${MJ3_HEAT_THRESHOLD_ROUNDS} طلقة)`}
                  </span>
                  <div className="w-16 h-2 rounded-sm bg-zinc-900 overflow-hidden border border-orange-500/60">
                    <div
                      className="h-full bg-gradient-to-l from-yellow-300 via-orange-500 to-red-600 transition-all duration-100"
                      style={{width: `${Math.round(hud.barrelHeat * 100)}%`}}
                    />
                  </div>
                </div>
              )}
            {hud.reloadStageAr && (
              <div className="rounded bg-zinc-950/90 border border-zinc-600 px-3 py-0.5 text-[11px] font-extrabold text-amber-300 shadow">
                {hud.reloadStageAr}
              </div>
            )}
            {hud.voiceLine && (() => {
              const vl = hud.voiceLine;
              const isCompanionLine = vl.characterId === 'shalban';
              const tl = vl.timeLeft ?? 2.0;
              const dur = Math.max(0.5, vl.duration ?? 3.0);
              const elapsed = dur - tl;
              const fadeIn = Math.min(1, elapsed / 0.25);
              const fadeOut = Math.min(1, tl / 0.75);
              const smoothOpacity = Math.max(0.08, Math.min(fadeIn, fadeOut));

              // Transparent, non-intrusive floating story/reaction text for Shalban!
              if (isCompanionLine) {
                return (
                  <div
                    style={{opacity: smoothOpacity}}
                    className="max-w-lg px-2 py-1 pointer-events-none flex items-center gap-2 transition-opacity duration-150 bg-transparent">
                    <CharacterPortrait
                      id="shalban"
                      expression={vl.expression ?? 'goofy'}
                      sizeClass="w-8 h-8 sm:w-9 sm:h-9"
                    />
                    <div className="flex flex-col items-start text-right leading-snug">
                      <span className="text-[10px] font-black text-yellow-300 [text-shadow:0_1px_4px_rgba(0,0,0,0.95),0_0_8px_rgba(0,0,0,0.85)]">
                        {vl.speakerAr}
                      </span>
                      <span className="text-xs sm:text-sm font-extrabold text-white/95 [text-shadow:0_1px_5px_rgba(0,0,0,0.98),0_0_12px_rgba(0,0,0,0.9)]">
                        «{vl.textAr}»
                      </span>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  style={{
                    opacity: smoothOpacity,
                    borderColor:
                      vl.expression === 'panicked'
                        ? '#ef4444'
                        : vl.accentColor,
                  }}
                  className={`max-w-lg rounded-xl border-2 px-3 py-1.5 text-xs sm:text-sm font-extrabold shadow-2xl flex items-center gap-2.5 transition-opacity duration-150 ${
                    vl.expression === 'panicked'
                      ? 'bg-rose-950/95 text-rose-50 animate-pulse shadow-[0_0_24px_rgba(239,68,68,0.65)]'
                      : vl.expression === 'emotional'
                        ? 'bg-zinc-950/95 text-amber-100 shadow-[0_0_18px_rgba(245,158,11,0.3)]'
                        : 'bg-zinc-950/95 text-zinc-100'
                  }`}>
                  <CharacterPortrait
                    id={vl.characterId}
                    expression={vl.expression ?? 'normal'}
                    zoroForm={
                      vl.characterId === 'zoro' ? hud.zoroScaryVariant : null
                    }
                    sizeClass="w-10 h-10 sm:w-11 sm:h-11"
                  />
                  <div className="flex flex-col items-start text-right leading-snug">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="text-[11px] font-black"
                        style={{color: vl.accentColor}}>
                        {vl.speakerAr}
                      </span>
                      {vl.expression === 'panicked' && (
                        <span className="rounded bg-red-600 px-1.5 py-0.2 text-[9px] font-black text-white">
                          ذعر! • SCARED!
                        </span>
                      )}
                    </div>
                    <span
                      className={
                        vl.expression === 'panicked'
                          ? 'text-sm sm:text-base font-black text-white'
                          : vl.expression === 'emotional'
                            ? 'italic text-amber-100'
                            : ''
                      }>
                      «{vl.textAr}»
                    </span>
                  </div>
                </div>
              );
            })()}
            {hud.toastAr && (
              <div className="rounded bg-zinc-950/88 border border-amber-500/60 px-3 py-1 text-[11px] sm:text-xs font-bold text-amber-200 shadow-lg text-center">
                {hud.toastAr}
              </div>
            )}
          </div>
        )}

        {/* Mystery Box Weapon Choice Box: Strictly z-[38] ABOVE TouchControls + Instant Touch! */}
        {gameState.status === 'PLAYING' &&
          !anyModalOpen &&
          hud.mysteryOffer && (
            <div
              dir="rtl"
              className="absolute bottom-24 sm:bottom-16 left-1/2 -translate-x-1/2 z-[38] pointer-events-auto touch-none w-[90%] max-w-xs">
              <div className="rounded-xl bg-zinc-950/95 border-2 border-cyan-400 p-3 shadow-2xl flex flex-col items-center gap-2 text-center">
                <div className="text-xs font-black text-cyan-300">
                  صندوق الأسلحة • Mystery Box ({Math.ceil(hud.mysteryOffer.timeLeft)}s)
                </div>
                <div className="text-sm font-black text-amber-300 flex flex-wrap items-center justify-center gap-1">
                  {WEAPONS[hud.mysteryOffer.weaponId].isPremiumReward && (
                    <span className="rounded bg-cyan-950 border border-cyan-400 px-1.5 py-0.2 text-[9px] text-cyan-200">
                      💎 بريميوم
                    </span>
                  )}
                  {WEAPONS[hud.mysteryOffer.weaponId].isRareBoxDrop && (
                    <span className="rounded bg-amber-950 border border-amber-300 px-1.5 py-0.2 text-[9px] text-amber-200 animate-pulse">
                      ★ نادر 10% • RARE
                    </span>
                  )}
                  <span>{WEAPONS[hud.mysteryOffer.weaponId].nameAr}</span>
                </div>
                {WEAPONS[hud.mysteryOffer.weaponId].inscriptionAr && (
                  <div className="rounded bg-amber-950/90 border border-amber-400/80 px-2.5 py-0.5 text-[11px] font-black text-amber-200">
                    «{WEAPONS[hud.mysteryOffer.weaponId].inscriptionAr}»
                  </div>
                )}
                <div className="w-full grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      hudActionRef.current.mysteryDecision = 'accept';
                    }}
                    className={`min-h-[44px] px-2 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 border-emerald-300 text-white font-black text-xs pointer-events-auto touch-none ${CLASSIC_BTN}`}>
                    {hud.slot2Id ? 'تبديل • Swap' : 'أخذ • Take'}
                    {!showTouchControls && ' [E]'}
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      hudActionRef.current.mysteryDecision = 'decline';
                    }}
                    className={`min-h-[44px] px-2 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 border-zinc-500 text-zinc-200 font-bold text-xs pointer-events-auto touch-none ${CLASSIC_BTN}`}>
                    رفض • Keep
                    {!showTouchControls && ' [Q]'}
                  </button>
                </div>
              </div>
            </div>
          )}

        {/* Standalone Proximity Interaction Box: Strictly z-[36] ABOVE Bottom Health/Boost Dock! */}
        {gameState.status === 'PLAYING' &&
          !anyModalOpen &&
          hud.nearbyPrompt &&
          rPrompt.visible && (
            <div
              dir="rtl"
              style={{
                opacity: rPrompt.opacity,
                left: `${rPrompt.left}px`,
                top: `${rPrompt.top}px`,
                width: `${rPrompt.width}px`,
                transform: `scale(${rPrompt.scale})`,
                transformOrigin: 'center center',
              }}
              className="absolute z-[36] pointer-events-auto touch-none flex justify-center">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  hudActionRef.current.interact += 1;
                }}
                className={`min-w-[148px] max-w-[260px] min-h-[44px] rounded px-3 py-1.5 flex flex-col items-center justify-center gap-0.5 text-center pointer-events-auto touch-none ${CLASSIC_BTN} ${
                  hud.nearbyPrompt.requiresPower
                    ? 'bg-red-950/95 border-red-400 text-red-100'
                      : hud.nearbyPrompt.type === 'solar_piece' ||
                          hud.nearbyPrompt.type === 'solar_mechanism'
                        ? 'bg-amber-950/95 border-amber-300 text-amber-100 animate-pulse shadow-[0_0_16px_rgba(250,204,21,0.45)]'
                      : hud.nearbyPrompt.type === 'power'
                        ? 'bg-emerald-950/95 border-emerald-300 text-emerald-100 animate-pulse'
                      : hud.nearbyPrompt.type === 'upgrade_machine'
                        ? hud.nearbyPrompt.canAfford
                          ? 'bg-gradient-to-l from-fuchsia-950/95 via-purple-950/95 to-amber-950/95 border-amber-300 text-amber-100 shadow-[0_0_18px_rgba(232,121,249,0.55)]'
                          : 'bg-zinc-950/95 border-fuchsia-500/80 text-fuchsia-200'
                      : hud.nearbyPrompt.type === 'magic'
                        ? hud.nearbyPrompt.canAfford
                          ? 'bg-purple-950/95 border-purple-300 text-purple-100'
                          : 'bg-zinc-950/95 border-purple-500/70 text-purple-200'
                        : hud.nearbyPrompt.type === 'wall_weapon'
                          ? hud.nearbyPrompt.canAfford
                            ? 'bg-cyan-950/95 border-cyan-300 text-cyan-100'
                            : 'bg-zinc-950/95 border-red-500/80 text-red-200'
                          : hud.nearbyPrompt.type === 'companion_talk'
                            ? 'bg-teal-950/95 border-yellow-300 text-yellow-100'
                            : hud.nearbyPrompt.type === 'window'
                              ? 'bg-amber-950/95 border-amber-400 text-amber-100'
                              : hud.nearbyPrompt.canAfford
                                ? 'bg-zinc-900/95 border-amber-400 text-zinc-100'
                                : 'bg-zinc-950/95 border-red-500/80 text-red-200'
                }`}>
                <div className="text-[11px] font-black leading-tight">
                  {hud.nearbyPrompt.labelAr}
                </div>
                <div className="flex items-center gap-1.5 text-[10px] font-bold">
                  {!hud.nearbyPrompt.requiresPower && (
                    <span className="rounded-sm bg-amber-500 px-1.5 text-[9px] font-black text-zinc-950">
                      {showTouchControls ? 'تفاعل • Use' : 'E'}
                    </span>
                  )}
                  {hud.nearbyPrompt.requiresPower ? (
                    <span className="text-red-300">
                      {gameMode === 'campaign'
                        ? hud.nearbyPrompt.type === 'door3'
                          ? !hud.solarPieceCollected
                            ? '☀ أحضر قطعة الطاقة الشمسية من الغرفة ٣ • Get Solar Piece'
                            : '🔒 طهّر الـ40 زومبي بالممر أولاً • Clear Corridor First'
                          : '🔒 طهّر زومبي المنطقة الحالية للفتح • Clear Area to Open'
                        : selectedMap === 'forest_manor'
                          ? '⚡ فعّل الكهرباء (الطابق ٢ • Floor 2 Power)'
                          : '⚡ فعّل الكهرباء (غرفة ٥ • Room 5 Power)'}
                    </span>
                  ) : hud.nearbyPrompt.type === 'solar_piece' ? (
                    <span className="text-amber-300">
                      التقاط قطعة الطاقة الشمسية • Collect ☀
                    </span>
                  ) : hud.nearbyPrompt.type === 'solar_mechanism' ? (
                    <span className="text-cyan-300">
                      تركيب وفتح صالة الطابق ٢ • Unlock Door ☀
                    </span>
                  ) : hud.nearbyPrompt.type === 'power' ? (
                    <span className="text-emerald-300">
                      تشغيل الكهرباء • Power ON ⚡
                    </span>
                  ) : hud.nearbyPrompt.type === 'companion_talk' ? (
                    <span className="text-yellow-300">
                      قصة عشوائية • Random Story [E / T]
                    </span>
                  ) : hud.nearbyPrompt.type === 'upgrade_machine' ? (
                    (hud.nearbyPrompt.upgradeLevel ?? 0) >= MAX_WEAPON_UPGRADES ? (
                      <span className="text-fuchsia-300">
                        الحد الأقصى للتطوير • MAX 6/6 ⚡
                      </span>
                    ) : (
                      <span className="text-amber-300">
                        {WEAPON_UPGRADE_COST.toLocaleString()} نقطة / PTS • طلقات ملونة +50% قوة
                      </span>
                    )
                  ) : hud.nearbyPrompt.cost > 0 ? (
                    <span>{hud.nearbyPrompt.cost} نقطة / PTS</span>
                  ) : (
                    <span className="text-amber-300">إصلاح • Repair (+25)</span>
                  )}
                </div>
              </button>
            </div>
          )}

        {/* Launch Countdown Badge */}
        {gameState.status === 'PLAYING' &&
          !anyModalOpen &&
          (launchCountdown > 0 || showGoBadge) && (
            <div
              dir="rtl"
              className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
              <div className="rounded-xl bg-zinc-950/90 border-2 border-amber-500 px-6 py-3 text-center shadow-2xl">
                <div className="text-2xl sm:text-3xl font-black text-amber-400">
                  {launchCountdown > 0 ? launchCountdown : 'انطلق!'}
                </div>
                <div className="text-[11px] font-bold text-zinc-300">
                  {launchCountdown > 0
                    ? gameMode === 'campaign'
                      ? `الحملة • سيزار (Lv.${activeCharProg.level}) • الغرفة ٤ (ط٢)`
                      : dualPistolsUnlocked
                        ? `${activeCharSpec.nameAr} (Lv.${activeCharProg.level}) • 💎 مسدسين مزدوجين (بريميوم)`
                        : `${activeCharSpec.nameAr} (Lv.${activeCharProg.level}) • مضرب البيسبول`
                    : gameMode === 'campaign'
                      ? 'اخرج من الغرفة ٤ وطهّر الطابق الثاني!'
                      : 'راقب الشبابيك!'}
                </div>
              </div>
            </div>
          )}

        {/* Desktop Compact Control Hint (positioned safely above bottom health/tools dock) */}
        {gameState.status === 'PLAYING' &&
          !showTouchControls &&
          !anyModalOpen &&
          !hud.campaignCutsceneActive && (
            <div
              dir="rtl"
              className="absolute bottom-14 inset-x-0 flex justify-center pointer-events-none z-10">
              <div className="rounded bg-zinc-950/75 border border-zinc-800 px-2.5 py-0.5 text-[10px] text-zinc-300 font-semibold">
                {hud.gameMode === 'campaign' && hud.campaignChapter === 2
                  ? hud.pointerLocked
                    ? 'A / D توجيه المتور • الفأرة تصويب • زر أيسر إطلاق • زر أيمن منظار • Q تبديل • R تلقيم • G قنبلة • H إسعاف • X الغضب'
                    : 'انقر لقفل الفأرة • A / D توجيه المتور • دافع بسيسي ضد سيارات الأمن!'
                  : hud.pointerLocked
                    ? `N تبديل السكوب • B مسند (180°) • Z انبطاح • [/] ميل • H إسعاف • G قنبلة • Space قفز×${hud.maxJumps} • C تزحلق • F ركلة • R تلقيم • E تفاعل`
                    : 'انقر لقفل الفأرة • N تبديل سكوب • B مسند 180° • Z انبطاح • H إسعاف • G قنبلة • زر أيمن منظار • E تفاعل'}
              </div>
            </div>
          )}

        {/* Multi-Finger Tactical Touch Controls (Left Claw Fire + Peek/Prone + Stick | Right Scope/Reload/Jump/Slide/Fire) */}
        {showTouchControls &&
          gameState.status === 'PLAYING' &&
          !anyModalOpen &&
          !hud.campaignCutsceneActive && (
            <TouchControlsOverlay
              touchRef={touchRef}
              isAiming={hud.isAiming}
              isMelee={hud.isMelee}
              noAds={Boolean(WEAPONS[hud.weaponId].noAds)}
              isSprinting={hud.isSprinting}
              isCrouching={hud.isCrouching}
              isProne={hud.isProne}
              isSliding={hud.isSliding}
              peekState={hud.peekState}
              scopeShortAr={SCOPE_OPTIONS[hud.activeScope].shortAr}
              canDoubleJump={hud.canDoubleJump}
              canDeployBipod={hud.canDeployBipod}
              bipodDeployed={hud.bipodDeployed}
              hudSettings={hudSettings}
              stageWidth={stageSize.w}
              stageHeight={stageSize.h}
            />
          )}

        {/* ================================================================= */}
        {/* LIVE 1:1 UNGROUPED PER-BUTTON DRAG-AND-DROP HUD EDITOR (20 ITEMS!)*/}
        {/* Every single button is completely standalone — ZERO merged groups! */}
        {/* ================================================================= */}
        {isHudEditorOpen && (
          <div
            data-playground-modal="true"
            className="absolute inset-0 z-50 bg-black/58 select-none touch-none overflow-hidden">
            {/* Subtle alignment grid + center crosshair guides */}
            <div
              className="absolute inset-0 pointer-events-none opacity-20"
              style={{
                backgroundImage:
                  'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
                backgroundSize: '36px 36px',
              }}
            />
            <div className="absolute inset-y-0 left-1/2 w-[1px] bg-amber-400/20 pointer-events-none" />
            <div className="absolute inset-x-0 top-1/2 h-[1px] bg-amber-400/20 pointer-events-none" />

            {/* Compact Collapsible Per-Button Editor Bar positioned cleanly in the open zone (ZERO overlap with buttons!) */}
            <div
              dir="rtl"
              style={{
                top: stageSize.h > stageSize.w ? '104px' : '8px',
              }}
              className="absolute left-1/2 -translate-x-1/2 z-[64] w-[min(336px,calc(100%-20px))] rounded-xl bg-zinc-950/96 border-2 border-amber-400 px-2.5 py-1.5 shadow-[0_10px_32px_rgba(0,0,0,0.85)] flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] sm:text-xs font-black text-amber-300 truncate">
                    تعديل الـ HUD • Customize HUD
                  </div>
                  <div className="text-[9px] font-bold text-cyan-300 truncate">
                    الزر المحدد: {activeBtnMeta.labelAr} • {activeBtnMeta.labelEn}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      updateDraftHudButton(selectedHudButtonId, {
                        visible: !activeDraftBtnOv.visible,
                      });
                    }}
                    className={`px-1.5 py-0.5 rounded border text-[9px] font-black ${
                      activeDraftBtnOv.visible
                        ? 'bg-emerald-700 border-emerald-300 text-white'
                        : 'bg-red-900 border-red-400 text-red-100'
                    }`}>
                    {activeDraftBtnOv.visible ? 'ظاهر' : 'مخفي'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorToolbarCollapsed((c) => !c)}
                    className="px-2 py-0.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[9px] font-bold text-zinc-200">
                    {editorToolbarCollapsed ? 'أدوات ▾' : 'تصغير ▴'}
                  </button>
                </div>
              </div>

              {!editorToolbarCollapsed && (
                <>
                  {/* Independent Per-Button Scale & Opacity Sliders (ONLY affects the selected button!) */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className="flex flex-col gap-0.5 rounded bg-zinc-900 border border-zinc-700 px-2 py-1 text-[9px] font-bold text-zinc-200">
                      <div className="flex justify-between">
                        <span>حجم الزر</span>
                        <span className="text-emerald-300 font-mono">
                          {Math.round(activeDraftBtnOv.scale * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.6}
                        max={1.5}
                        step={0.05}
                        value={activeDraftBtnOv.scale}
                        onChange={(e) =>
                          updateDraftHudButton(selectedHudButtonId, {
                            scale: parseFloat(e.target.value),
                          })
                        }
                        className="w-full accent-emerald-400"
                      />
                    </label>
                    <label className="flex flex-col gap-0.5 rounded bg-zinc-900 border border-zinc-700 px-2 py-1 text-[9px] font-bold text-zinc-200">
                      <div className="flex justify-between">
                        <span>شفافية الزر</span>
                        <span className="text-amber-300 font-mono">
                          {Math.round(activeDraftBtnOv.opacity * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.25}
                        max={1.0}
                        step={0.05}
                        value={activeDraftBtnOv.opacity}
                        onChange={(e) =>
                          updateDraftHudButton(selectedHudButtonId, {
                            opacity: parseFloat(e.target.value),
                          })
                        }
                        className="w-full accent-amber-400"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-4 gap-1">
                    <button
                      type="button"
                      onClick={() => resetDraftHudButton(selectedHudButtonId)}
                      className={`min-h-[30px] px-1 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 border-zinc-500 text-cyan-200 font-bold text-[9px] ${CLASSIC_BTN}`}>
                      إعادة الزر
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setDraftHudSettings({
                          ...DEFAULT_HUD_SETTINGS,
                          buttonOverrides: {},
                        });
                      }}
                      className={`min-h-[30px] px-1 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 border-zinc-500 text-zinc-200 font-bold text-[9px] ${CLASSIC_BTN}`}>
                      إعادة الكل
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setIsHudEditorOpen(false);
                        setIsHudSettingsOpen(true);
                      }}
                      className={`min-h-[30px] px-1 py-0.5 rounded bg-red-800 hover:bg-red-700 border-red-400 text-white font-extrabold text-[10px] ${CLASSIC_BTN}`}>
                      إلغاء
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playConfirmSelect();
                        setHudSettings({
                          ...draftHudSettings,
                          buttonOverrides: {...draftHudSettings.buttonOverrides},
                        });
                        setIsHudEditorOpen(false);
                      }}
                      className={`min-h-[30px] px-1 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 border-emerald-300 text-white font-black text-[10px] ${CLASSIC_BTN}`}>
                      حفظ ✓
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* ALL 20 COMPLETELY SEPARATED, STANDALONE, INDEPENDENTLY DRAGGABLE HUD BUTTONS! */}
            {HUD_CONTROL_ITEMS.map((item) => {
              const r = getHudItemRect(
                item.id,
                draftHudSettings,
                stageSize.w,
                stageSize.h,
              );
              const isSelected = selectedHudButtonId === item.id;
              return (
                <div
                  key={item.id}
                  dir="rtl"
                  onPointerDown={(e) => beginHudDrag(item.id, e)}
                  onPointerMove={moveHudDrag}
                  onPointerUp={endHudDrag}
                  onPointerCancel={endHudDrag}
                  style={{
                    left: `${r.left}px`,
                    top: `${r.top}px`,
                    width: `${r.width}px`,
                    height: `${r.height}px`,
                    transform: `scale(${r.scale})`,
                    transformOrigin: 'center center',
                    opacity: r.visible ? r.opacity : 0.28,
                    borderColor: isSelected ? '#fde047' : item.accentColor,
                  }}
                  className={`absolute cursor-move touch-none border-2 flex flex-col items-center justify-center text-center leading-tight transition-shadow ${
                    item.id === 'joystick' ? 'rounded-full' : 'rounded-xl'
                  } ${
                    isSelected
                      ? 'z-[60] bg-zinc-900/95 ring-2 ring-amber-300 shadow-[0_0_18px_rgba(250,204,21,0.55)]'
                      : 'z-[55] border-dashed bg-zinc-950/82 hover:bg-zinc-900/90 shadow-lg'
                  }`}>
                  {item.id === 'joystick' ? (
                    <div className="w-full h-full rounded-full flex flex-col items-center justify-center relative">
                      <div className="w-11 h-11 rounded-full bg-amber-300/85 border border-white flex items-center justify-center text-[8px] font-black text-zinc-950">
                        ✥
                      </div>
                      <span className="mt-1 text-[8px] font-black text-cyan-200 px-1 rounded bg-zinc-950/80">
                        {item.labelAr}
                      </span>
                    </div>
                  ) : (
                    <>
                      <span
                        className="text-[9px] font-black px-1 truncate max-w-full"
                        style={{color: isSelected ? '#fde047' : item.accentColor}}>
                        {item.labelAr}
                      </span>
                      <span className="text-[7px] font-bold text-zinc-300 truncate max-w-full px-0.5">
                        {r.visible ? item.labelEn : 'مخفي'}
                      </span>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ================================================================= */}
        {/* CAMPAIGN CINEMATIC CUTSCENES (OPENING + FINAL "يتبع" ENDING!)     */}
        {/* ================================================================= */}
        {gameState.status === 'PLAYING' &&
          !anyModalOpen &&
          hud.campaignCutsceneActive && (
            <div className="absolute inset-0 z-[44] pointer-events-none flex flex-col justify-between">
              {/* Top Cinematic Letterbox Bar + Skip Cutscene Button */}
              <div
                dir="rtl"
                className="w-full bg-black/92 border-b border-amber-500/35 px-3 sm:px-5 py-2 [@media(max-height:450px)]:py-1 flex items-center justify-between gap-2 pointer-events-auto">
                <div className="flex items-center gap-2 text-[11px] sm:text-xs font-black text-amber-300">
                  <span
                    className={`w-2 h-2 rounded-full animate-pulse ${
                      hud.campaignCutsceneKind === 'ending'
                        ? 'bg-purple-400'
                        : hud.campaignCutsceneKind === 'stage2_intro'
                          ? 'bg-sky-400'
                          : 'bg-rose-500'
                    }`}
                  />
                  <span>
                    {hud.campaignCutsceneKind === 'ending'
                      ? 'الحملة • المشهد الختامي (حديقة الورود)'
                      : hud.campaignCutsceneKind === 'stage2_intro'
                        ? 'الحملة • المرحلة ٢ — قبل الهروب (الطريق السريع)'
                        : 'الحملة • المشهد الافتتاحي (الغرفة ٤ — الطابق ٢)'}
                  </span>
                </div>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    gameAudio.playCrispClick();
                    hudActionRef.current.skipCutscene += 1;
                  }}
                  className={`min-h-[32px] px-3 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border-amber-400/75 text-amber-200 font-black text-[11px] sm:text-xs pointer-events-auto ${CLASSIC_BTN}`}>
                  {hud.campaignShowToBeContinued
                    ? 'إنهاء • Continue ⏭'
                    : 'تخطي المشهد • Skip ⏭'}
                </button>
              </div>

              {/* Dramatic Center "يتبع" ("To be continued") Title Card at the End of the Final Cutscene! */}
              {hud.campaignCutsceneKind === 'ending' &&
                hud.campaignShowToBeContinued && (
                  <div
                    dir="rtl"
                    className="flex-1 flex flex-col items-center justify-center bg-gradient-to-b from-black/35 via-black/75 to-black/45 px-6 text-center pointer-events-none">
                    <div className="rounded-2xl border-2 border-purple-400/75 bg-zinc-950/85 backdrop-blur-md px-8 py-4 sm:px-12 sm:py-6 shadow-[0_0_55px_rgba(126,34,206,0.65)] flex flex-col items-center gap-1.5">
                      <span className="text-4xl sm:text-6xl font-black tracking-wide text-transparent bg-clip-text bg-gradient-to-l from-amber-300 via-purple-300 to-rose-300 drop-shadow-[0_2px_18px_rgba(168,85,247,0.85)]">
                        يتبع...
                      </span>
                      <span
                        dir="ltr"
                        className="text-xs sm:text-base font-extrabold tracking-[0.28em] uppercase text-purple-200/90">
                        TO BE CONTINUED
                      </span>
                    </div>
                  </div>
                )}

              {/* Bottom Cinematic Letterbox Bar + Bilingual Story Subtitles */}
              <div
                dir="rtl"
                className="w-full bg-black/92 border-t border-amber-500/35 px-3 sm:px-6 py-2.5 [@media(max-height:450px)]:py-1.5 flex items-center justify-center">
                {hud.campaignCutsceneSpeakerId && hud.campaignCutsceneTextAr && (
                  <div className="w-full max-w-2xl flex items-center gap-3">
                    <CharacterPortrait
                      id={hud.campaignCutsceneSpeakerId}
                      expression={
                        hud.campaignCutsceneKind === 'ending' &&
                        hud.campaignCutsceneSpeakerId === 'sisi'
                          ? 'serious'
                          : hud.campaignCutsceneKind === 'stage2_intro' &&
                              hud.campaignCutsceneStep <= 1
                            ? 'emotional'
                            : hud.campaignCutsceneStep === 0 &&
                                hud.campaignCutsceneKind === 'intro'
                              ? 'emotional'
                              : hud.campaignCutsceneSpeakerId === 'shalban'
                                ? 'goofy'
                                : 'normal'
                      }
                      sizeClass="w-11 h-11 sm:w-14 sm:h-14"
                    />
                    <div className="flex-1 min-w-0 flex flex-col gap-0.5 text-right">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs sm:text-sm font-black ${
                            hud.campaignCutsceneSpeakerId === 'security'
                              ? 'text-sky-300'
                              : hud.campaignCutsceneSpeakerId === 'shalban'
                                ? 'text-yellow-300'
                                : hud.campaignCutsceneSpeakerId === 'sisi'
                                  ? 'text-rose-300'
                                  : 'text-emerald-300'
                          }`}>
                          {hud.campaignCutsceneSpeakerAr}
                        </span>
                        <span className="text-[10px] font-mono text-zinc-400">
                          {hud.campaignCutsceneKind === 'stage2_intro'
                            ? `${Math.min(5, hud.campaignCutsceneStep + 1)} / 5`
                            : `${Math.min(4, hud.campaignCutsceneStep + 1)} / 4`}
                        </span>
                      </div>
                      <p className="text-xs sm:text-base [@media(max-height:450px)]:text-xs font-extrabold text-white leading-snug">
                        «{hud.campaignCutsceneTextAr}»
                      </p>
                      {hud.campaignCutsceneTextEn && (
                        <p
                          dir="ltr"
                          className="[@media(max-height:450px)]:hidden text-[10px] sm:text-xs font-semibold text-zinc-300/90 leading-snug text-left">
                          &ldquo;{hud.campaignCutsceneTextEn}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
      </div>

      {/* ================================================================= */}
      {/* LIVELY ANIMATED MAIN MENU OVER LIVE 3D BACKGROUND                 */}
      {/* ================================================================= */}
      {gameState.status === 'START' && !autoStartPending && !anyModalOpen && (
        <div
          data-playground-modal="true"
          data-overlay-container="true"
          dir="rtl"
          className="fixed inset-0 z-40 flex items-center justify-center sm:justify-start p-3 pb-12 sm:p-8 sm:pb-14 bg-gradient-to-l from-black/80 via-black/40 to-black/10 pointer-events-auto">
          {levelUpBanner && (
            <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[45] max-w-[92%] rounded-xl bg-cyan-500 border-2 border-white px-4 py-1.5 text-xs sm:text-sm font-black text-zinc-950 shadow-[0_0_24px_rgba(34,211,238,0.65)] text-center">
              ★ {levelUpBanner} ★
            </div>
          )}
          <div className="w-full max-w-md max-h-[calc(100dvh-58px)] overflow-y-auto flex flex-col gap-3 [@media(max-height:450px)]:gap-1.5 rounded-2xl border border-amber-500/40 bg-zinc-950/75 backdrop-blur-md p-5 [@media(max-height:450px)]:p-3 shadow-[0_0_50px_rgba(0,0,0,0.75)]">
            {/* Live Atmospheric Status Tag + Active Hero Mini-Card */}
            <div className="[@media(max-height:450px)]:hidden flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-400/45 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                <span className="truncate">{MAPS[effectiveMapId].badgeAr}</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-lg bg-zinc-900/90 border border-zinc-700 px-2 py-0.5 text-[11px] font-extrabold shrink-0">
                <span style={{color: activeCharSpec.accentColor}}>
                  {activeCharSpec.nameAr}
                </span>
                <span className="text-amber-300 font-mono">
                  Lv.{activeCharProg.level}
                </span>
              </div>
            </div>

            {/* Glowing Title Header: Sezar Duty Zombie */}
            <div className="flex flex-col gap-0.5">
              <h1
                dir="ltr"
                className="text-right text-2xl sm:text-3xl [@media(max-height:450px)]:text-xl leading-tight font-black tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-orange-400 to-red-500 drop-shadow-[0_2px_14px_rgba(245,158,11,0.5)]">
                {getConfig('title')}
              </h1>
              {mainMenuView === 'home' && (
                <p className="[@media(max-height:450px)]:hidden text-[11px] text-zinc-300 leading-relaxed">
                  {MAPS[effectiveMapId].descAr}
                </p>
              )}
            </div>

            {/* ======================================================= */}
            {/* VIEW 1: CLEAN 3-OPTION MAIN MENU ("العب" | "اعدادات اللعب" | "اخرى") */}
            {/* ======================================================= */}
            {mainMenuView === 'home' && (
              <div className="w-full flex flex-col gap-2.5 [@media(max-height:450px)]:gap-1.5 pt-1">
                {/* 1. العب (Play) */}
                <button
                  type="button"
                  autoFocus
                  data-testid="menu-play-button"
                  onMouseEnter={() => gameAudio.playHoverMicroTone()}
                  onClick={() => {
                    gameAudio.playConfirmSelect();
                    setMainMenuView('play');
                  }}
                  className="group relative overflow-hidden w-full min-h-[54px] [@media(max-height:450px)]:min-h-[44px] px-4 py-3 [@media(max-height:450px)]:py-2 rounded-xl border-2 border-amber-200 bg-gradient-to-l from-amber-500 via-amber-400 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-zinc-950 font-black text-lg sm:text-xl [@media(max-height:450px)]:text-base flex items-center justify-center gap-2.5 shadow-[0_0_26px_rgba(245,158,11,0.5)] hover:shadow-[0_0_34px_rgba(245,158,11,0.75)] active:scale-[0.98] transition-all">
                  <Play size={22} className="fill-zinc-950" />
                  <span>العب • Play</span>
                </button>

                {/* 2. اعدادات اللعب (Gameplay Settings) */}
                <button
                  type="button"
                  data-testid="menu-settings-button"
                  onMouseEnter={() => gameAudio.playHoverMicroTone()}
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsHudSettingsOpen(true);
                  }}
                  className="w-full min-h-[50px] [@media(max-height:450px)]:min-h-[42px] px-4 py-2.5 [@media(max-height:450px)]:py-1.5 rounded-xl border-2 border-cyan-400/75 hover:border-cyan-200 bg-zinc-900/90 hover:bg-cyan-950/90 text-cyan-100 font-black text-base sm:text-lg [@media(max-height:450px)]:text-sm flex items-center justify-center gap-2 shadow-[0_0_16px_rgba(34,211,238,0.18)] hover:shadow-[0_0_22px_rgba(34,211,238,0.38)] active:scale-[0.98] transition-all">
                  <Settings size={18} className="text-cyan-300" />
                  <span>اعدادات اللعب • Gameplay Settings</span>
                </button>

                {/* 3. اخرى (Other) */}
                <button
                  type="button"
                  data-testid="menu-other-button"
                  onMouseEnter={() => gameAudio.playHoverMicroTone()}
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setMainMenuView('other');
                  }}
                  className="w-full min-h-[50px] [@media(max-height:450px)]:min-h-[42px] px-4 py-2.5 [@media(max-height:450px)]:py-1.5 rounded-xl border-2 border-zinc-600 hover:border-amber-400/80 bg-zinc-900/85 hover:bg-zinc-800/95 text-zinc-100 font-black text-base sm:text-lg [@media(max-height:450px)]:text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-all">
                  <Info size={18} className="text-amber-300" />
                  <span>اخرى • Other</span>
                </button>
              </div>
            )}

            {/* ======================================================= */}
            {/* VIEW 2: "العب" (PLAY) — Modes, Sezar Arena (0000), Difficulty & Maps */}
            {/* ======================================================= */}
            {mainMenuView === 'play' && (
              <div className="w-full flex flex-col gap-2.5 [@media(max-height:450px)]:gap-1.5">
                {/* Submenu Header + Back Button */}
                <div className="flex items-center justify-between gap-2 border-b border-zinc-800 pb-1.5">
                  <span className="text-xs sm:text-sm font-black text-amber-300">
                    ▶ العب — اختر النمط والصعوبة والخريطة
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setMainMenuView('home');
                    }}
                    className={`min-h-[30px] px-2.5 py-0.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border-zinc-600 text-zinc-200 font-bold text-[11px] ${CLASSIC_BTN}`}>
                    رجوع • Back
                  </button>
                </div>

                {/* Game Mode Switcher: Survival (البقاء) | Campaign (الحملة) | Sezar Arena (ساحة سيزار — Locked by default, Code "0000"!) */}
                <div className="w-full grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onMouseEnter={() => gameAudio.playHoverMicroTone()}
                    onClick={() => {
                      gameAudio.playConfirmSelect();
                      setGameMode('survival');
                    }}
                    className={`min-h-[40px] [@media(max-height:450px)]:min-h-[34px] px-1.5 py-1.5 rounded-xl border-2 text-center font-black text-[10px] sm:text-xs leading-tight transition-all active:scale-[0.98] ${
                      gameMode === 'survival'
                        ? 'bg-amber-600/95 border-amber-200 text-zinc-950 shadow-[0_0_14px_rgba(245,158,11,0.4)]'
                        : 'bg-zinc-900/85 border-zinc-700 text-zinc-300 hover:border-zinc-500'
                    }`}>
                    البقاء • Survival
                  </button>
                  <button
                    type="button"
                    onMouseEnter={() => gameAudio.playHoverMicroTone()}
                    onClick={() => {
                      gameAudio.playConfirmSelect();
                      setGameMode('campaign');
                      if (difficulty === 'hardcore') {
                        setDifficulty('hard');
                        difficultyRef.current = 'hard';
                      }
                    }}
                    className={`min-h-[40px] [@media(max-height:450px)]:min-h-[34px] px-1.5 py-1.5 rounded-xl border-2 text-center font-black text-[10px] sm:text-xs leading-tight transition-all active:scale-[0.98] ${
                      gameMode === 'campaign'
                        ? 'bg-rose-700/95 border-rose-300 text-white shadow-[0_0_16px_rgba(225,29,72,0.5)]'
                        : 'bg-zinc-900/85 border-zinc-700 text-zinc-300 hover:border-rose-400/70'
                    }`}>
                    الحملة • Campaign
                  </button>
                  <button
                    type="button"
                    onMouseEnter={() => gameAudio.playHoverMicroTone()}
                    onClick={() => {
                      if (!sezarArenaUnlocked) {
                        gameAudio.playCrispClick();
                        setArenaCodeInput('');
                        setArenaCodeError(false);
                        setIsArenaUnlockModalOpen(true);
                        return;
                      }
                      gameAudio.playConfirmSelect();
                      setGameMode('sezar_arena');
                      if (difficulty === 'hardcore') {
                        setDifficulty('normal');
                        difficultyRef.current = 'normal';
                      }
                    }}
                    className={`min-h-[40px] [@media(max-height:450px)]:min-h-[34px] px-1.5 py-1.5 rounded-xl border-2 text-center font-black text-[10px] sm:text-xs leading-tight transition-all active:scale-[0.98] flex flex-col items-center justify-center ${
                      gameMode === 'sezar_arena' && sezarArenaUnlocked
                        ? 'bg-cyan-500/95 border-white text-zinc-950 shadow-[0_0_16px_rgba(34,211,238,0.55)]'
                        : sezarArenaUnlocked
                          ? 'bg-cyan-950/90 border-cyan-400/80 text-cyan-100 hover:border-cyan-200'
                          : 'bg-zinc-950/90 border-zinc-700 text-zinc-300 hover:border-amber-400/80 hover:text-amber-200'
                    }`}>
                    <span>
                      {sezarArenaUnlocked ? '🧪 ساحة سيزار' : '🔒 ساحة سيزار'}
                    </span>
                    {!sezarArenaUnlocked && (
                      <span className="[@media(max-height:450px)]:hidden text-[8px] font-bold text-amber-300/85">
                        مقفل • أدخل الرمز
                      </span>
                    )}
                  </button>
                </div>

                {/* Clear Visible Unlock Code Bar for "ساحة سيزار" (Code: "0000") while locked! */}
                {!sezarArenaUnlocked && (
                  <div className="w-full flex flex-col gap-1">
                    <form
                      onSubmit={handleSubmitArenaCode}
                      onKeyDown={(e) => e.stopPropagation()}
                      className="w-full rounded-xl border border-cyan-500/45 bg-zinc-950/80 px-2.5 py-1.5 flex items-center justify-between gap-1.5">
                      <label
                        htmlFor="sezar-arena-code-inline"
                        className="text-[10px] font-black text-cyan-200 whitespace-nowrap shrink-0">
                        🔒 رمز ساحة سيزار:
                      </label>
                      <input
                        id="sezar-arena-code-inline"
                        type="text"
                        inputMode="numeric"
                        dir="ltr"
                        autoComplete="off"
                        spellCheck={false}
                        value={arenaCodeInput}
                        onChange={(e) => {
                          setArenaCodeInput(e.target.value);
                          if (arenaCodeError) setArenaCodeError(false);
                        }}
                        onKeyDown={(e) => e.stopPropagation()}
                        placeholder="Enter code..."
                        className={`min-w-0 flex-1 h-8 rounded-lg bg-zinc-900 border px-2 text-center font-mono text-xs font-black text-amber-300 placeholder:text-zinc-500 outline-none ${
                          arenaCodeError
                            ? 'border-red-500 focus:border-red-400'
                            : 'border-cyan-500/60 focus:border-amber-400'
                        }`}
                      />
                      <button
                        type="submit"
                        className={`shrink-0 h-8 px-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 border-white text-zinc-950 font-black text-[10px] whitespace-nowrap ${CLASSIC_BTN}`}>
                        فتح 🔓
                      </button>
                    </form>
                    {arenaCodeError && !isArenaUnlockModalOpen && (
                      <div className="text-[10px] font-bold text-red-400 text-center">
                        الرمز غير صحيح! حاول مجدداً • Incorrect unlock code!
                      </div>
                    )}
                  </div>
                )}

                {/* 4 Difficulty Levels Selector: سهل | عادي | صعب | هارد كور (حصرياً لزورو!) */}
                <div className="w-full flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[10px] font-extrabold text-amber-300">
                    <span>مستوى الصعوبة • Difficulty:</span>
                    {difficulty === 'hardcore' && (
                      <span className="rounded bg-red-950/95 border border-red-400/80 px-1.5 py-0.2 text-[9px] text-red-200 font-black">
                        💀 حصري لزورو • Zoro Only
                      </span>
                    )}
                  </div>
                  <div className="w-full grid grid-cols-4 gap-1">
                    {DIFFICULTY_IDS.map((dId) => {
                      const dSpec = DIFFICULTIES[dId];
                      const active = difficulty === dId;
                      return (
                        <button
                          key={dId}
                          type="button"
                          onMouseEnter={() => gameAudio.playHoverMicroTone()}
                          onClick={() => handleSelectDifficulty(dId)}
                          title={dSpec.descAr}
                          className={`min-h-[36px] [@media(max-height:450px)]:min-h-[30px] px-1.5 py-1 rounded-lg border-2 text-center font-black text-[10px] sm:text-[11px] flex flex-col items-center justify-center leading-tight transition-all active:scale-[0.97] ${
                            active
                              ? dId === 'hardcore'
                                ? 'bg-gradient-to-b from-red-700 to-zinc-950 border-red-300 text-white shadow-[0_0_16px_rgba(220,38,38,0.65)]'
                                : dId === 'hard'
                                  ? 'bg-orange-600 border-orange-200 text-zinc-950 shadow-[0_0_12px_rgba(249,115,22,0.45)]'
                                  : dId === 'easy'
                                    ? 'bg-emerald-600 border-emerald-200 text-white shadow-[0_0_12px_rgba(16,185,129,0.4)]'
                                    : 'bg-amber-500 border-amber-200 text-zinc-950 shadow-[0_0_12px_rgba(245,158,11,0.4)]'
                              : dId === 'hardcore'
                                ? 'bg-zinc-950/95 border-red-900/80 text-red-300 hover:border-red-500'
                                : 'bg-zinc-900/85 border-zinc-700 text-zinc-300 hover:border-zinc-500'
                          }`}>
                          <span>
                            {dId === 'hardcore' ? '💀 ' : ''}
                            {dSpec.shortAr}
                          </span>
                          <span className="[@media(max-height:450px)]:hidden text-[8px] opacity-85">
                            {dId === 'hardcore' ? 'زورو فقط' : dSpec.nameEn}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {difficulty === 'hardcore' && (
                    <div className="[@media(max-height:450px)]:hidden rounded-lg bg-red-950/65 border border-red-500/70 px-2.5 py-1.5 text-[9px] sm:text-[10px] font-bold text-red-100 leading-snug flex flex-col gap-1">
                      <div>
                        💀 <span className="text-amber-300 font-black">وضع هارد كور (زورو حصرياً):</span>{' '}
                        زومبي أذكى وأسرع • 3 ضربات فقط • حد 3 قدرات سحرية • قفزة واحدة • بدون قدرة شلبان
                      </div>
                      <div className="flex items-center justify-between gap-1.5 pt-0.5 border-t border-red-500/35 flex-wrap">
                        <span className="text-amber-200 font-black">
                          {hardcoreProgress.grozaUnlocked
                            ? '✓ مكافأة 500 قتلة: Groza + MJ3 💎 (بالصندوق) مفتوحان!'
                            : `🎯 500 قتلة (Groza + MJ3 💎): ${Math.min(HARDCORE_GROZA_KILLS_REQ, hardcoreProgress.hardcoreKills)} / ${HARDCORE_GROZA_KILLS_REQ}`}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              gameAudio.playConfirmSelect();
                              setSelectedArmoryWeapon('mj3');
                              setArmoryCategory('melee_support');
                              armoryOrbitRef.current.yaw = 0.72;
                              armoryOrbitRef.current.pitch = 0.08;
                              armoryOrbitRef.current.zoom = 1.0;
                              armoryOrbitRef.current.highlightPulse = 1.0;
                              setIsArmoryOpen(true);
                            }}
                            className="rounded bg-cyan-600/90 hover:bg-cyan-500 border border-cyan-200/80 px-2 py-0.5 text-[9px] font-black text-zinc-950">
                            💎 MJ3
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              gameAudio.playConfirmSelect();
                              setSelectedArmoryWeapon('groza');
                              setArmoryCategory('rifle');
                              armoryOrbitRef.current.yaw = 0.72;
                              armoryOrbitRef.current.pitch = 0.08;
                              armoryOrbitRef.current.zoom = 1.0;
                              armoryOrbitRef.current.highlightPulse = 1.0;
                              setIsArmoryOpen(true);
                            }}
                            className="rounded bg-red-600/90 hover:bg-red-500 border border-amber-300/80 px-2 py-0.5 text-[9px] font-black text-white">
                            💀 Groza
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Sezar Arena Info Card OR Campaign Chapter 1 & 2 OR Survival Map Selector */}
                {gameMode === 'sezar_arena' && sezarArenaUnlocked ? (
                  <div className="w-full rounded-xl border-2 border-cyan-400/80 bg-cyan-950/55 px-3 py-2 flex flex-col gap-1 text-[10px] sm:text-[11px] text-cyan-100 leading-snug shadow-[0_0_18px_rgba(34,211,238,0.22)]">
                    <div className="flex items-center justify-between gap-2 font-black text-amber-300">
                      <span>🧪 ساحة سيزار المفتوحة • Sezar Arena</span>
                      <span className="rounded bg-emerald-950 border border-emerald-400 px-1.5 py-0.2 text-[9px] text-emerald-200">
                        ✓ مفتوحة • Unlocked
                      </span>
                    </div>
                    <div className="text-zinc-200">
                      ساحة مفتوحة عالية الأداء لاختبار جميع الأسلحة (بما فيها{' '}
                      <strong className="text-cyan-300">MJ3 💎</strong> و
                      <strong className="text-red-300">Groza 💀</strong> والسكوبات الخمسة ومسند 180° وحرارة السبطانة وآلة التطوير ×6)، وتوليد أي نوع زومبي حسب الطلب وتجميد أو تفعيل الذكاء الاصطناعي!
                    </div>
                  </div>
                ) : gameMode === 'campaign' ? (
                  <div className="w-full flex flex-col gap-1.5">
                    <div className="w-full grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onMouseEnter={() => gameAudio.playHoverMicroTone()}
                        onClick={() => {
                          gameAudio.playConfirmSelect();
                          setCampaignChapter(1);
                        }}
                        className={`min-h-[42px] [@media(max-height:450px)]:min-h-[34px] px-2 py-1.5 rounded-xl border-2 text-right flex flex-col justify-center transition-all active:scale-[0.98] ${
                          campaignChapter === 1
                            ? 'bg-rose-950/95 border-rose-400 text-rose-100 shadow-[0_0_14px_rgba(244,63,94,0.38)]'
                            : 'bg-zinc-900/85 border-zinc-700 text-zinc-300 hover:border-zinc-500'
                        }`}>
                        <div className="flex items-center justify-between gap-1 text-[10px] sm:text-xs font-black">
                          <span className="truncate">المرحلة ١: المسرح والورود</span>
                          {campaignChapter === 1 && (
                            <span className="text-[10px] text-emerald-300">✓</span>
                          )}
                        </div>
                        <span className="[@media(max-height:450px)]:hidden text-[9px] text-zinc-300/90 truncate">
                          سيزار • الغرفة ٤ ← المسرح ← الورود
                        </span>
                      </button>
                      <button
                        type="button"
                        onMouseEnter={() => gameAudio.playHoverMicroTone()}
                        onClick={() => {
                          gameAudio.playConfirmSelect();
                          setCampaignChapter(2);
                        }}
                        className={`min-h-[42px] [@media(max-height:450px)]:min-h-[34px] px-2 py-1.5 rounded-xl border-2 text-right flex flex-col justify-center transition-all active:scale-[0.98] ${
                          campaignChapter === 2
                            ? 'bg-sky-950/95 border-sky-400 text-sky-100 shadow-[0_0_14px_rgba(56,189,248,0.42)]'
                            : 'bg-zinc-900/85 border-zinc-700 text-zinc-300 hover:border-sky-400/70'
                        }`}>
                        <div className="flex items-center justify-between gap-1 text-[10px] sm:text-xs font-black">
                          <span className="truncate">المرحلة ٢: الطريق السريع</span>
                          {campaignChapter === 2 && (
                            <span className="text-[10px] text-emerald-300">✓</span>
                          )}
                        </div>
                        <span className="[@media(max-height:450px)]:hidden text-[9px] text-sky-200/90 truncate">
                          🏍️ سيزار يسوق • التحكم بسيسي
                        </span>
                      </button>
                    </div>

                    <div className="[@media(max-height:450px)]:hidden w-full rounded-xl border border-rose-500/50 bg-zinc-950/65 px-3 py-1.5 flex flex-col gap-0.5 text-[10px] text-zinc-200 leading-snug">
                      {campaignChapter === 2 ? (
                        <>
                          <div className="flex items-center justify-between font-black text-sky-300">
                            <span>المرحلة ٢: مطاردة الطريق السريع (المتور)</span>
                            <span className="text-[9px] rounded bg-rose-900/80 border border-rose-400/60 px-1.5 py-0.2 text-rose-100">
                              التحكم بسيسي • Sisi
                            </span>
                          </div>
                          <div>
                            يطمئن سيزار وسيسي على بعضهما قبل وصول سيارات الأمن («وقفو عندكن!»)، ثم تنطلق المطاردة على الطريق السريع: سيزار يسوق المتور وأنت تتحكم بسيسي لصد سيارات الأمن!
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="flex items-center justify-between font-black text-amber-300">
                            <span>المرحلة ١: المسرح الكبير وحديقة الورود</span>
                            <span className="text-[9px] rounded bg-emerald-900/80 border border-emerald-400/60 px-1.5 py-0.2 text-emerald-200">
                              سيزار • Sezar
                            </span>
                          </div>
                          <div>
                            الغرفة ٤ والممر (40 زومبي + ☀ الطاقة الشمسية) ← صالة الطابق ٢ ← المسرح الكبير ← حديقة الورود (الأصعب — إنقاذ سيسي).
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="w-full flex flex-col gap-1">
                    <div className="[@media(max-height:450px)]:hidden text-[11px] font-extrabold text-amber-300">
                      اختر الخريطة • Select Map:
                    </div>
                    <div className="w-full grid grid-cols-2 gap-1.5">
                      {MAP_IDS.map((mId) => {
                        const m = MAPS[mId];
                        const active = selectedMap === mId;
                        return (
                          <button
                            key={mId}
                            type="button"
                            onMouseEnter={() => gameAudio.playHoverMicroTone()}
                            onClick={() => {
                              gameAudio.playConfirmSelect();
                              setSelectedMap(mId);
                            }}
                            className={`min-h-[42px] [@media(max-height:450px)]:min-h-[36px] px-2.5 py-1.5 rounded-xl border-2 text-right flex flex-col justify-center transition-all active:scale-[0.98] ${
                              active
                                ? mId === 'forest_manor'
                                  ? 'bg-emerald-950/95 border-emerald-400 text-emerald-100 shadow-[0_0_16px_rgba(16,185,129,0.35)]'
                                  : 'bg-amber-950/90 border-amber-400 text-amber-100 shadow-[0_0_16px_rgba(245,158,11,0.3)]'
                                : 'bg-zinc-900/85 border-zinc-700 text-zinc-300 hover:border-zinc-500'
                            }`}>
                            <div className="flex items-center justify-between gap-1 text-[10px] sm:text-xs font-black">
                              <span className="truncate">{m.shortAr}</span>
                              {active && (
                                <span className="text-[10px] text-emerald-300">✓</span>
                              )}
                            </div>
                            <span className="[@media(max-height:450px)]:hidden text-[9px] text-zinc-300/90 truncate">
                              {mId === 'forest_manor'
                                ? '3 طوابق • 3 Floors & Forest'
                                : '6 غرف • 6 Rooms & 2 Floors'}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Survival Starter Weapon Indicator (Baseball Bat -> 💎 Premium Dual Pistols after Campaign!) */}
                    <div
                      className={`[@media(max-height:450px)]:hidden mt-0.5 rounded-xl border px-2.5 py-1.5 flex items-center justify-between gap-2 text-[10px] ${
                        dualPistolsUnlocked
                          ? 'bg-cyan-950/65 border-cyan-400/75 text-cyan-100 shadow-[0_0_14px_rgba(34,211,238,0.2)]'
                          : 'bg-zinc-900/80 border-zinc-700/90 text-zinc-300'
                      }`}>
                      <div className="min-w-0 leading-snug">
                        {dualPistolsUnlocked ? (
                          <>
                            <div className="font-black text-cyan-200 flex items-center gap-1 flex-wrap">
                              <span>💎 بريميوم • جوهرة</span>
                              <span className="text-amber-300">
                                سلاح البداية: مسدسين مزدوجين
                              </span>
                            </div>
                            <div className="text-[9px] text-zinc-300 truncate">
                              مفتوح دائماً في نمط البقاء • Equipped in Survival
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="font-extrabold text-amber-200">
                              سلاح البداية: مضرب البيسبول
                            </div>
                            <div className="text-[9px] text-cyan-300/90">
                              أكمل «الحملة» بالكامل لفتح 💎 مسدسين مزدوجين (بريميوم)
                            </div>
                          </>
                        )}
                      </div>
                      {dualPistolsUnlocked && (
                        <button
                          type="button"
                          onClick={() => {
                            gameAudio.playConfirmSelect();
                            setSelectedArmoryWeapon('dual_pistols');
                            setArmoryCategory('pistol');
                            armoryOrbitRef.current.yaw = 0.72;
                            armoryOrbitRef.current.pitch = 0.08;
                            armoryOrbitRef.current.zoom = 1.0;
                            armoryOrbitRef.current.highlightPulse = 1.0;
                            setIsArmoryOpen(true);
                          }}
                          className="shrink-0 rounded-lg bg-cyan-500/90 hover:bg-cyan-400 border border-cyan-200 px-2 py-1 text-[9px] font-black text-zinc-950">
                          معاينة 3D
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Launch Run CTA Button */}
                <button
                  type="button"
                  onMouseEnter={() => gameAudio.playHoverMicroTone()}
                  onClick={initGame}
                  autoFocus
                  data-testid="start-button"
                  className={`group relative overflow-hidden w-full min-h-[50px] [@media(max-height:450px)]:min-h-[42px] px-4 py-2.5 [@media(max-height:450px)]:py-2 rounded-xl border-2 font-black text-base sm:text-lg [@media(max-height:450px)]:text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-all ${
                    gameMode === 'sezar_arena' && sezarArenaUnlocked
                      ? 'bg-gradient-to-l from-cyan-500 via-sky-400 to-emerald-400 hover:from-cyan-400 hover:to-emerald-300 border-white text-zinc-950 shadow-[0_0_24px_rgba(34,211,238,0.5)]'
                      : gameMode === 'campaign'
                        ? 'bg-gradient-to-l from-rose-600 via-red-500 to-amber-500 hover:from-rose-500 hover:to-amber-400 border-rose-200 text-white shadow-[0_0_24px_rgba(225,29,72,0.5)]'
                        : 'bg-gradient-to-l from-amber-500 via-amber-400 to-orange-500 hover:from-amber-400 hover:to-orange-400 border-amber-200 text-zinc-950 shadow-[0_0_24px_rgba(245,158,11,0.45)] hover:shadow-[0_0_32px_rgba(245,158,11,0.7)]'
                  }`}>
                  <Play
                    size={20}
                    className={
                      gameMode === 'campaign' ? 'fill-white' : 'fill-zinc-950'
                    }
                  />
                  <span>
                    {gameMode === 'sezar_arena' && sezarArenaUnlocked
                      ? 'دخول ساحة سيزار • Enter Sezar Arena'
                      : gameMode === 'campaign'
                        ? 'بدء الحملة • Play Campaign'
                        : 'بدء اللعب • Start'}
                  </span>
                </button>
              </div>
            )}

            {/* ======================================================= */}
            {/* VIEW 3: "اخرى" (OTHER) — Armory 3D, Heroes, Graphics, Guide & Quick Utilities */}
            {/* ======================================================= */}
            {mainMenuView === 'other' && (
              <div className="w-full flex flex-col gap-2 [@media(max-height:450px)]:gap-1.5">
                <div className="flex items-center justify-between gap-2 border-b border-zinc-800 pb-1.5">
                  <span className="text-xs sm:text-sm font-black text-amber-300">
                    ✦ اخرى — الترسانة والشخصيات والرسوميات والدليل
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setMainMenuView('home');
                    }}
                    className={`min-h-[30px] px-2.5 py-0.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border-zinc-600 text-zinc-200 font-bold text-[11px] ${CLASSIC_BTN}`}>
                    رجوع • Back
                  </button>
                </div>

                <div className="w-full grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    autoFocus
                    onMouseEnter={() => gameAudio.playHoverMicroTone()}
                    onClick={() => {
                      gameAudio.playConfirmSelect();
                      armoryOrbitRef.current.yaw = 0.72;
                      armoryOrbitRef.current.pitch = 0.08;
                      armoryOrbitRef.current.zoom = 1.0;
                      armoryOrbitRef.current.highlightPulse = 1.0;
                      setIsArmoryOpen(true);
                    }}
                    className="min-h-[48px] [@media(max-height:450px)]:min-h-[40px] px-2.5 py-2 rounded-xl bg-zinc-900/90 hover:bg-cyan-950/90 border-2 border-cyan-400/75 hover:border-cyan-200 text-cyan-200 font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-[0_0_14px_rgba(34,211,238,0.18)] active:scale-[0.98] transition-all">
                    <Settings size={15} />
                    <span>الترسانة • 3D Armory</span>
                  </button>

                  <button
                    type="button"
                    onMouseEnter={() => gameAudio.playHoverMicroTone()}
                    onClick={() => {
                      gameAudio.playConfirmSelect();
                      setIsCharactersOpen(true);
                    }}
                    className="min-h-[48px] [@media(max-height:450px)]:min-h-[40px] px-2.5 py-2 rounded-xl bg-zinc-900/90 hover:bg-amber-950/80 border-2 border-amber-400/65 hover:border-amber-200 text-amber-200 font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-[0_0_14px_rgba(245,158,11,0.16)] active:scale-[0.98] transition-all">
                    <Zap size={15} />
                    <span>الشخصيات • Heroes</span>
                  </button>

                  <button
                    type="button"
                    onMouseEnter={() => gameAudio.playHoverMicroTone()}
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setIsGraphicsSettingsOpen(true);
                    }}
                    className="min-h-[48px] [@media(max-height:450px)]:min-h-[40px] px-2.5 py-2 rounded-xl bg-zinc-900/90 hover:bg-emerald-950/90 border-2 border-emerald-500/65 hover:border-emerald-300 text-emerald-200 font-extrabold text-xs flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all">
                    <Activity size={15} />
                    <span>الرسوميات • Graphics</span>
                  </button>

                  <button
                    type="button"
                    onMouseEnter={() => gameAudio.playHoverMicroTone()}
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setIsHowToPlayOpen(true);
                    }}
                    className="min-h-[48px] [@media(max-height:450px)]:min-h-[40px] px-2.5 py-2 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border-2 border-zinc-600 hover:border-amber-400/75 text-zinc-100 font-extrabold text-xs flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all">
                    <Info size={15} />
                    <span>طريقة اللعب • Guide</span>
                  </button>
                </div>

                {/* Quick Utility Row: Audio Mute + Fullscreen/Landscape */}
                <div className="w-full grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleToggleAllAudio}
                    className="min-h-[40px] px-2.5 py-1.5 rounded-xl bg-zinc-900/85 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-bold text-[11px] flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all">
                    {audioMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                    <span>{audioMuted ? 'الصوت: مكتوم' : 'الصوت: مفعّل'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={toggleFullscreenAndLandscape}
                    className="min-h-[40px] px-2.5 py-1.5 rounded-xl bg-zinc-900/85 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-bold text-[11px] flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all">
                    <span>⛶ {isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة • Fullscreen'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Smooth Non-Blocking Animated Tip Ticker along Bottom of Main Menu */}
          <div
            dir="ltr"
            className="fixed bottom-0 inset-x-0 z-[42] pointer-events-none bg-zinc-950/92 backdrop-blur-md border-t border-amber-500/45 py-1.5 [@media(max-height:450px)]:py-1 flex items-center overflow-hidden shadow-[0_-4px_20px_rgba(0,0,0,0.65)]">
            <div className="relative flex-1 overflow-hidden">
              <div className="sezar-tip-track items-center text-[11px] sm:text-xs font-bold text-amber-100">
                {[0, 1].map((dupIdx) => (
                  <div
                    key={dupIdx}
                    dir="rtl"
                    className="flex items-center shrink-0">
                    {MAIN_MENU_TIPS.map((tip, i) => (
                      <span
                        key={`${dupIdx}_${i}`}
                        className="inline-flex items-center gap-2.5 px-6 whitespace-nowrap">
                        <span className="text-amber-400 font-black">✦</span>
                        <span>{tip}</span>
                      </span>
                    ))}
                  </div>
                ))}
              </div>
              <div className="absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-zinc-950 to-transparent" />
              <div className="absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-zinc-950 to-transparent" />
            </div>
            <div
              dir="rtl"
              className="shrink-0 mr-2 sm:mr-3 ml-1 rounded-md bg-amber-500/20 border border-amber-400/60 px-2 py-0.5 text-[10px] font-black text-amber-300 whitespace-nowrap">
              نصائح • TIPS
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 4 CHARACTERS & XP LEVELING ROSTER MODAL (Lv.1 -> Lv.30)           */}
      {/* ================================================================= */}
      {isCharactersOpen && (
        <MenuOverlay tone="neutral" zIndex={58} backdropClassName="bg-black/82">
          <div
            dir="rtl"
            className="w-full max-w-2xl max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col bg-[#14171d] border-2 border-zinc-500 rounded-xl p-4 [@media(max-height:450px)]:p-2.5 gap-2.5 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-2">
              <h2 className="text-base sm:text-xl font-black text-amber-400">
                الشخصيات وتطوير القدرات • Characters (Lv.1–30)
              </h2>
              <div className="rounded bg-zinc-900 border border-amber-500/60 px-2.5 py-0.5 text-xs font-extrabold text-amber-300">
                رصيد التطوير • Upgrade XP: {roster.freeXp}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CHARACTER_IDS.map((cid) => {
                const c = CHARACTERS[cid];
                const prog = roster.progress[cid];
                const isSelected = roster.selected === cid;
                const isMax = prog.level >= MAX_CHARACTER_LEVEL;
                const needed = getXpForNextLevel(prog.level);
                const barPct = isMax
                  ? 100
                  : Math.min(100, Math.round((prog.xp / needed) * 100));
                const canUpgrade = !isMax && roster.freeXp >= needed;

                return (
                  <div
                    key={cid}
                    className={`rounded-xl border-2 p-2.5 flex flex-col gap-2 transition-colors ${
                      isSelected
                        ? 'bg-zinc-900 border-amber-400 shadow-lg'
                        : 'bg-zinc-950/90 border-zinc-700'
                    }`}>
                    <div className="flex items-start gap-2.5">
                      <CharacterPortrait id={cid} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1 flex-wrap">
                          <span
                            className="text-sm sm:text-base font-black"
                            style={{color: c.accentColor}}>
                            {c.nameAr}
                          </span>
                          <div className="flex items-center gap-1">
                            {cid === 'zoro' && (
                              <span className="rounded bg-red-950/90 border border-red-400/80 px-1.5 py-0.5 text-[9px] font-black text-red-200">
                                💀 هارد كور
                              </span>
                            )}
                            {cid === 'ahmed_youssef' && (
                              <span className="rounded bg-red-950/95 border border-red-400 px-1.5 py-0.5 text-[9px] font-black text-red-200">
                                ☂️ مظلة حمراء ×3
                              </span>
                            )}
                            <span className="rounded bg-zinc-800 border border-amber-500/60 px-1.5 py-0.5 text-[10px] font-mono font-black text-amber-300">
                              Lv.{prog.level}/{MAX_CHARACTER_LEVEL}
                            </span>
                          </div>
                        </div>
                        <div className="text-[10px] font-bold text-zinc-400">
                          {c.roleAr}
                        </div>
                        <div className="text-[10px] text-zinc-300 leading-snug mt-0.5">
                          {c.appearanceAr}
                        </div>
                      </div>
                    </div>

                    {/* Ability Readout */}
                    <div className="rounded-lg bg-zinc-950 border border-zinc-800 p-2 text-[10px] sm:text-[11px] leading-snug">
                      <div className="font-extrabold text-amber-300">
                        القدرة: {c.abilityNameAr}{' '}
                        <span className="text-[9px] text-zinc-400">
                          ({c.abilityType === 'passive' ? 'تلقائية' : 'تفعيل بـ X'})
                        </span>
                      </div>
                      <div className="text-zinc-200 mt-0.5">
                        {getCharacterAbilitySummary(cid, prog.level)}
                      </div>
                    </div>

                    {/* Progressive Zombie-Kill Leveling Bar (Lv2=100, Lv3=150, Lv4=200...) */}
                    <div className="flex flex-col gap-0.5">
                      <div className="flex justify-between text-[10px] font-bold text-zinc-400">
                        <span>
                          {isMax
                            ? 'وصلت الحد الأقصى'
                            : `للڤل ${prog.level + 1} (قتل زومبي)`}
                        </span>
                        <span className="text-amber-300">
                          {isMax ? 'MAX Lv.30' : `${prog.xp} / ${needed} زومبي`}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-sm bg-zinc-800 overflow-hidden">
                        <div
                          className="h-full bg-amber-400 transition-all"
                          style={{width: `${barPct}%`}}
                        />
                      </div>
                    </div>

                    {/* Select & Upgrade Buttons */}
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          gameAudio.playConfirmSelect();
                          setRoster((p) => ({...p, selected: cid}));
                          if (cid !== 'zoro' && difficulty === 'hardcore') {
                            setDifficulty('hard');
                            difficultyRef.current = 'hard';
                          }
                        }}
                        className={`min-h-[38px] px-2 py-1 rounded text-[11px] font-extrabold ${CLASSIC_BTN} ${
                          isSelected
                            ? 'bg-amber-500 border-amber-200 text-zinc-950'
                            : 'bg-zinc-800 hover:bg-zinc-700 border-zinc-500 text-zinc-100'
                        }`}>
                        {isSelected ? '✓ مُختارة • Active' : 'اختيار • Select'}
                      </button>
                      <button
                        type="button"
                        disabled={!canUpgrade}
                        onClick={() => handleUpgradeCharacter(cid)}
                        className={`min-h-[38px] px-2 py-1 rounded text-[10px] font-extrabold ${CLASSIC_BTN} ${
                          isMax
                            ? 'bg-emerald-900/60 border-emerald-500/50 text-emerald-300 opacity-80'
                            : canUpgrade
                              ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-300 text-white'
                              : 'bg-zinc-900 border-zinc-700 text-zinc-500'
                        }`}>
                        {isMax ? 'MAX Lv.30' : `تطوير • Up (${needed})`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={initGame}
                className={`min-h-[46px] px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 border-amber-300 text-zinc-950 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 ${CLASSIC_BTN}`}>
                <Play size={17} />
                العب بـ {activeCharSpec.nameAr} • Play
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsCharactersOpen(false);
                }}
                className={`min-h-[46px] px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border-zinc-500 text-zinc-100 font-bold text-xs sm:text-sm ${CLASSIC_BTN}`}>
                إغلاق • Close
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* ================================================================= */}
      {/* SETTINGS MODAL (HUD Layout, Audio Volume, Quick Graphics Access)  */}
      {/* ================================================================= */}
      {isHudSettingsOpen && (
        <MenuOverlay tone="neutral" zIndex={65} backdropClassName="bg-black/85">
          <div
            dir="rtl"
            className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col bg-[#14171d] border-2 border-zinc-500 rounded-xl p-4 [@media(max-height:450px)]:p-3 gap-2.5 shadow-2xl">
            <h2 className="text-lg sm:text-2xl font-black text-amber-400 text-center">
              اعدادات اللعب • Gameplay Settings
            </h2>

            {/* Primary CTAs: HUD Layout Editor + Graphics Settings Menu */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={openLiveHudEditor}
                className={`min-h-[46px] px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 border-amber-300 text-zinc-950 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 ${CLASSIC_BTN}`}>
                <Settings size={16} />
                تعديل الـ HUD • Customize HUD
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsHudSettingsOpen(false);
                  setIsGraphicsSettingsOpen(true);
                }}
                className={`min-h-[46px] px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 border-emerald-300 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 ${CLASSIC_BTN}`}>
                <Activity size={16} />
                إعدادات الرسوميات • Graphics
              </button>
            </div>

            {/* Integrated Procedural Web Audio API Volume & Mute Controls */}
            <div className="rounded-lg bg-zinc-900 border border-cyan-500/45 p-2.5 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-cyan-300">
                  {audioMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                  <span>الصوت • Audio Volume</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-black text-amber-300">
                    {audioMuted ? '0%' : `${Math.round(audioVolume * 100)}%`}
                  </span>
                  <button
                    type="button"
                    onClick={handleToggleAllAudio}
                    className={`px-2 py-0.5 rounded text-[10px] font-black border ${
                      audioMuted
                        ? 'bg-red-900/90 border-red-400 text-red-100'
                        : 'bg-emerald-800/90 border-emerald-400 text-emerald-100'
                    }`}>
                    {audioMuted ? 'مكتوم • Muted' : 'مفعّل • On'}
                  </button>
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={audioMuted ? 0 : audioVolume}
                onChange={(e) =>
                  handleAudioVolumeChange(parseFloat(e.target.value))
                }
                onPointerUp={() => gameAudio.playCrispClick()}
                className="w-full accent-cyan-400"
              />
            </div>

            {/* External/Custom + Synthesized Fallback Zombie Death Audio Controls */}
            <div className="rounded-lg bg-zinc-900 border border-rose-500/50 p-2.5 flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-rose-300">
                  <span>🧟 صوت موت الزومبي • Zombie Death Audio</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-mono font-black text-amber-300">
                    {audioMuted || zombieDeathStatus.muted
                      ? '0%'
                      : `${Math.round(zombieDeathStatus.volume * 100)}%`}
                  </span>
                  <button
                    type="button"
                    onClick={handleToggleZombieDeathMute}
                    className={`px-2 py-0.5 rounded text-[10px] font-black border ${
                      zombieDeathStatus.muted || audioMuted
                        ? 'bg-red-900/90 border-red-400 text-red-100'
                        : 'bg-emerald-800/90 border-emerald-400 text-emerald-100'
                    }`}>
                    {zombieDeathStatus.muted || audioMuted
                      ? 'مكتوم • Muted'
                      : 'مفعّل • On'}
                  </button>
                  <button
                    type="button"
                    onClick={() => gameAudio.previewZombieDeathSound()}
                    className="px-2 py-0.5 rounded text-[10px] font-black border bg-amber-600 hover:bg-amber-500 border-amber-300 text-zinc-950">
                    ▶ تجربة
                  </button>
                </div>
              </div>

              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={
                  audioMuted || zombieDeathStatus.muted
                    ? 0
                    : zombieDeathStatus.volume
                }
                onChange={(e) =>
                  handleZombieDeathVolumeChange(parseFloat(e.target.value))
                }
                onPointerUp={() => gameAudio.previewZombieDeathSound()}
                className="w-full accent-rose-400"
              />

              {/* External Audio URL (.mp3/.wav/.ogg) Loader + Local Audio File Upload */}
              <form
                onSubmit={handleLoadZombieDeathUrl}
                onKeyDown={(e) => e.stopPropagation()}
                className="flex items-center gap-1.5">
                <input
                  type="text"
                  dir="ltr"
                  value={zombieDeathUrlInput}
                  onChange={(e) => setZombieDeathUrlInput(e.target.value)}
                  onKeyDown={(e) => e.stopPropagation()}
                  placeholder="https://.../zombie-death.mp3 (.wav/.ogg)"
                  className="min-w-0 flex-1 h-8 rounded-md bg-zinc-950 border border-zinc-700 focus:border-rose-400 px-2 text-[10px] font-mono text-zinc-100 placeholder:text-zinc-500 outline-none"
                />
                <button
                  type="submit"
                  className="shrink-0 h-8 px-2.5 rounded-md bg-rose-700 hover:bg-rose-600 border border-rose-300 text-white text-[10px] font-black">
                  تحميل • Load
                </button>
              </form>

              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <input
                  ref={zombieDeathFileInputRef}
                  type="file"
                  accept=".mp3,.wav,.ogg,audio/*"
                  onChange={handleZombieDeathFileChange}
                  className="hidden"
                />
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => zombieDeathFileInputRef.current?.click()}
                    className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-cyan-400/70 text-cyan-200 text-[10px] font-black">
                    📁 رفع ملف (.mp3/.wav/.ogg)
                  </button>
                  {zombieDeathStatus.mode !== 'procedural' && (
                    <button
                      type="button"
                      onClick={handleResetZombieDeathAudio}
                      className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-zinc-200 text-[10px] font-bold">
                      ↺ افتراضي
                    </button>
                  )}
                </div>
                <span
                  className={`text-[9px] font-extrabold ${
                    zombieDeathStatus.mode === 'custom_ready' ||
                    zombieDeathStatus.mode === 'custom_html'
                      ? 'text-emerald-300'
                      : zombieDeathStatus.mode === 'loading'
                        ? 'text-amber-300'
                        : zombieDeathStatus.mode === 'fallback_error'
                          ? 'text-orange-300'
                          : 'text-zinc-400'
                  }`}>
                  {zombieDeathStatus.labelAr} • حد {zombieDeathStatus.maxConcurrentVoices} أصوات
                </span>
              </div>
            </div>

            {/* Quick Size & Opacity Sliders */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="rounded-lg bg-zinc-900 border border-zinc-700 p-2 flex flex-col gap-1">
                <div className="flex justify-between text-[11px] font-bold text-zinc-200">
                  <span>حجم الشريط • HUD Scale</span>
                  <span className="text-amber-300">
                    {Math.round(hudSettings.hudScale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={1.25}
                  step={0.05}
                  value={hudSettings.hudScale}
                  onChange={(e) =>
                    setHudSettings((s) => ({
                      ...s,
                      hudScale: parseFloat(e.target.value),
                    }))
                  }
                  className="w-full accent-amber-500"
                />
              </div>

              <div className="rounded-lg bg-zinc-900 border border-zinc-700 p-2 flex flex-col gap-1">
                <div className="flex justify-between text-[11px] font-bold text-zinc-200">
                  <span>أزرار اللمس • Touch Size</span>
                  <span className="text-amber-300">
                    {Math.round(hudSettings.controlsScale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.8}
                  max={1.25}
                  step={0.05}
                  value={hudSettings.controlsScale}
                  onChange={(e) =>
                    setHudSettings((s) => ({
                      ...s,
                      controlsScale: parseFloat(e.target.value),
                    }))
                  }
                  className="w-full accent-amber-500"
                />
              </div>

              <div className="rounded-lg bg-zinc-900 border border-zinc-700 p-2 flex flex-col gap-1">
                <div className="flex justify-between text-[11px] font-bold text-zinc-200">
                  <span>الشفافية • Opacity</span>
                  <span className="text-amber-300">
                    {Math.round(hudSettings.hudOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.45}
                  max={1.0}
                  step={0.05}
                  value={hudSettings.hudOpacity}
                  onChange={(e) =>
                    setHudSettings((s) => ({
                      ...s,
                      hudOpacity: parseFloat(e.target.value),
                    }))
                  }
                  className="w-full accent-amber-500"
                />
              </div>

              <div className="rounded-lg bg-zinc-900 border border-zinc-700 p-2 flex flex-col gap-1">
                <div className="flex justify-between text-[11px] font-bold text-zinc-200">
                  <span>المؤشر • Crosshair</span>
                  <span className="text-amber-300">
                    {Math.round(hudSettings.crosshairScale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.7}
                  max={1.4}
                  step={0.1}
                  value={hudSettings.crosshairScale}
                  onChange={(e) =>
                    setHudSettings((s) => ({
                      ...s,
                      crosshairScale: parseFloat(e.target.value),
                    }))
                  }
                  className="w-full accent-amber-500"
                />
              </div>
            </div>

            {/* INDIVIDUAL PER-BUTTON HUD CUSTOMIZATION (Position X/Y, Size, Opacity & Visibility per Button!) */}
            <div className="rounded-xl bg-zinc-950/90 border border-amber-500/55 p-2.5 flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="text-xs font-black text-amber-300">
                  🎛️ تخصيص كل زر على حدة • Per-Button HUD Customizer
                </div>
                <button
                  type="button"
                  onClick={() => resetHudButtonOverride(selectedHudButtonId)}
                  className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-[10px] font-bold text-zinc-200">
                  إعادة هذا الزر • Reset Btn
                </button>
              </div>

              {/* Select Any Individual HUD Button */}
              <div className="flex flex-wrap gap-1 max-h-[92px] overflow-y-auto p-0.5">
                {HUD_CONTROL_ITEMS.map((item) => {
                  const isSel = selectedHudButtonId === item.id;
                  const isModified = Boolean(hudSettings.buttonOverrides[item.id]);
                  const isHidden =
                    hudSettings.buttonOverrides[item.id]?.visible === false;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setSelectedHudButtonId(item.id);
                      }}
                      className={`px-2 py-1 rounded-md text-[10px] font-extrabold border flex items-center gap-1 transition-all ${
                        isSel
                          ? 'bg-amber-500 border-white text-zinc-950 shadow'
                          : isHidden
                            ? 'bg-red-950/70 border-red-500/60 text-red-200'
                            : isModified
                              ? 'bg-cyan-950/85 border-cyan-400/75 text-cyan-100'
                              : 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:bg-zinc-800'
                      }`}>
                      <span>{item.labelAr}</span>
                      {isModified && !isSel && (
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-300" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Per-Button Position X / Position Y / Scale / Opacity / Visibility Controls */}
              <div className="rounded-lg bg-zinc-900/95 border border-zinc-700 p-2 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2 border-b border-zinc-800 pb-1">
                  <span className="text-[11px] font-black text-cyan-300">
                    {HUD_CONTROL_ITEMS.find((i) => i.id === selectedHudButtonId)?.labelAr}{' '}
                    •{' '}
                    {HUD_CONTROL_ITEMS.find((i) => i.id === selectedHudButtonId)?.labelEn}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      updateHudButtonOverride(selectedHudButtonId, {
                        visible: !activeCustomBtnOv.visible,
                      });
                    }}
                    className={`px-2 py-0.5 rounded text-[10px] font-black border ${
                      activeCustomBtnOv.visible
                        ? 'bg-emerald-700 border-emerald-300 text-white'
                        : 'bg-red-900 border-red-400 text-red-100'
                    }`}>
                    {activeCustomBtnOv.visible
                      ? 'ظاهر • Visible ON'
                      : 'مخفي • Hidden OFF'}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-[10px] font-bold text-zinc-200">
                  <label className="flex flex-col gap-0.5">
                    <div className="flex justify-between">
                      <span>أفقي • Pos X</span>
                      <span className="font-mono text-amber-300">
                        {activeCustomBtnOv.x}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-400}
                      max={400}
                      step={4}
                      value={Math.max(-400, Math.min(400, activeCustomBtnOv.x))}
                      onChange={(e) =>
                        updateHudButtonOverride(selectedHudButtonId, {
                          x: parseInt(e.target.value, 10),
                        })
                      }
                      className="w-full accent-cyan-400"
                    />
                  </label>

                  <label className="flex flex-col gap-0.5">
                    <div className="flex justify-between">
                      <span>عمودي • Pos Y</span>
                      <span className="font-mono text-amber-300">
                        {activeCustomBtnOv.y}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-400}
                      max={400}
                      step={4}
                      value={Math.max(-400, Math.min(400, activeCustomBtnOv.y))}
                      onChange={(e) =>
                        updateHudButtonOverride(selectedHudButtonId, {
                          y: parseInt(e.target.value, 10),
                        })
                      }
                      className="w-full accent-cyan-400"
                    />
                  </label>

                  <label className="flex flex-col gap-0.5">
                    <div className="flex justify-between">
                      <span>الحجم • Scale</span>
                      <span className="font-mono text-emerald-300">
                        {Math.round(activeCustomBtnOv.scale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.6}
                      max={1.5}
                      step={0.05}
                      value={activeCustomBtnOv.scale}
                      onChange={(e) =>
                        updateHudButtonOverride(selectedHudButtonId, {
                          scale: parseFloat(e.target.value),
                        })
                      }
                      className="w-full accent-emerald-400"
                    />
                  </label>

                  <label className="flex flex-col gap-0.5">
                    <div className="flex justify-between">
                      <span>الشفافية • Opacity</span>
                      <span className="font-mono text-amber-300">
                        {Math.round(activeCustomBtnOv.opacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.25}
                      max={1.0}
                      step={0.05}
                      value={activeCustomBtnOv.opacity}
                      onChange={(e) =>
                        updateHudButtonOverride(selectedHudButtonId, {
                          opacity: parseFloat(e.target.value),
                        })
                      }
                      className="w-full accent-amber-400"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Visibility, Aim Assist & Audio Toggles */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setAssistOn((a) => !a);
                }}
                className={`min-h-[38px] px-2 py-1 rounded text-[10px] font-bold ${CLASSIC_BTN} ${
                  assistOn
                    ? 'bg-emerald-600 border-emerald-300 text-white'
                    : 'bg-zinc-900 border-zinc-600 text-zinc-300'
                }`}>
                مساعدة/Assist: {assistOn ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setHudSettings((s) => ({
                    ...s,
                    showRecStamp: !s.showRecStamp,
                  }));
                }}
                className={`min-h-[38px] px-2 py-1 rounded text-[10px] font-bold ${CLASSIC_BTN} ${
                  hudSettings.showRecStamp
                    ? 'bg-amber-600 border-amber-300 text-zinc-950'
                    : 'bg-zinc-900 border-zinc-600 text-zinc-300'
                }`}>
                REC: {hudSettings.showRecStamp ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setHudSettings((s) => ({
                    ...s,
                    showCrosshair: !s.showCrosshair,
                  }));
                }}
                className={`min-h-[38px] px-2 py-1 rounded text-[10px] font-bold ${CLASSIC_BTN} ${
                  hudSettings.showCrosshair
                    ? 'bg-amber-600 border-amber-300 text-zinc-950'
                    : 'bg-zinc-900 border-zinc-600 text-zinc-300'
                }`}>
                المؤشر/Reticle: {hudSettings.showCrosshair ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={handleToggleAllAudio}
                className={`min-h-[38px] px-2 py-1 rounded bg-zinc-800 border-zinc-500 text-zinc-100 text-[10px] font-bold flex items-center justify-center gap-1 ${CLASSIC_BTN}`}>
                {audioMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                {audioMuted ? 'Mute' : 'SFX'}
              </button>
              <button
                type="button"
                onClick={toggleFullscreenAndLandscape}
                className={`min-h-[38px] px-2 py-1 rounded bg-zinc-800 border-zinc-500 text-zinc-100 text-[10px] font-bold ${CLASSIC_BTN}`}>
                ⛶ {isFullscreen ? 'Exit FS' : 'Full'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setHudSettings({
                    ...DEFAULT_HUD_SETTINGS,
                    buttonOverrides: {},
                  });
                }}
                className={`min-h-[44px] px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border-zinc-600 text-zinc-300 font-bold text-xs sm:text-sm ${CLASSIC_BTN}`}>
                إعادة الكل • Reset All
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => {
                  gameAudio.playConfirmSelect();
                  setIsHudSettingsOpen(false);
                }}
                className={`min-h-[44px] px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 border-emerald-300 text-white font-black text-xs sm:text-sm ${CLASSIC_BTN}`}>
                حفظ وإغلاق • Save ✓
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* ================================================================= */}
      {/* GRAPHICS SETTINGS MENU (Quality / Performance Presets & Toggles!) */}
      {/* ================================================================= */}
      {isGraphicsSettingsOpen && (
        <MenuOverlay tone="neutral" zIndex={68} backdropClassName="bg-black/86">
          <div
            dir="rtl"
            className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col bg-[#14171d] border-2 border-emerald-500/70 rounded-xl p-4 [@media(max-height:450px)]:p-3 gap-2.5 shadow-2xl">
            <h2 className="text-lg sm:text-2xl font-black text-emerald-400 text-center">
              إعدادات الرسوميات • Graphics Settings
            </h2>

            {/* Master Quality / Performance Presets */}
            <div className="flex flex-col gap-1.5">
              <div className="text-[11px] font-extrabold text-amber-300">
                نمط الجودة والأداء • Quality Preset:
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    {
                      id: 'low' as GraphicsPresetId,
                      ar: 'أداء (منخفضة)',
                      en: 'Performance',
                      sub: 'أعلى FPS',
                    },
                    {
                      id: 'medium' as GraphicsPresetId,
                      ar: 'متوازنة',
                      en: 'Balanced',
                      sub: 'افتراضي',
                    },
                    {
                      id: 'high' as GraphicsPresetId,
                      ar: 'جودة عالية',
                      en: 'High Quality',
                      sub: 'HD + ظلال',
                    },
                  ] as const
                ).map((p) => {
                  const active = graphicsSettings.preset === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyGraphicsPreset(p.id)}
                      className={`min-h-[52px] px-2 py-1.5 rounded-xl border-2 flex flex-col items-center justify-center text-center leading-tight ${CLASSIC_BTN} ${
                        active
                          ? 'bg-emerald-600 border-emerald-200 text-white'
                          : 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:bg-zinc-800'
                      }`}>
                      <span className="text-[11px] font-black">{p.ar}</span>
                      <span className="text-[9px] font-bold opacity-90">
                        {p.en}
                      </span>
                      <span className="text-[8px] opacity-75">{p.sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Individual Granular Graphics Controls */}
            <div className="grid grid-cols-1 gap-2">
              {/* Shadows Toggle */}
              <div className="rounded-lg bg-zinc-900 border border-zinc-700 p-2.5 flex items-center justify-between gap-2">
                <div className="flex flex-col">
                  <span className="text-xs font-extrabold text-zinc-100">
                    الظلال الديناميكية • Dynamic Shadows
                  </span>
                  <span className="text-[10px] text-zinc-400">
                    إيقاف الظلال يرفع الأداء • Turn off for max FPS
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setGraphicsSettings((g) => ({...g, shadows: !g.shadows}));
                  }}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-black border ${
                    graphicsSettings.shadows
                      ? 'bg-emerald-600 border-emerald-300 text-white'
                      : 'bg-zinc-800 border-zinc-600 text-zinc-300'
                  }`}>
                  {graphicsSettings.shadows ? 'مفعّل • ON' : 'مغلق • OFF'}
                </button>
              </div>

              {/* Render Resolution Scale (DPR) */}
              <div className="rounded-lg bg-zinc-900 border border-zinc-700 p-2.5 flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs font-extrabold text-zinc-100">
                  <span>دقة العرض • Render Resolution</span>
                  <span className="font-mono text-amber-300">
                    {Math.round(graphicsSettings.resolutionScale * 100)}%
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    {val: 0.75, label: '75% • Fast'},
                    {val: 1.0, label: '100% • Std'},
                    {val: 1.35, label: '135% • Crisp'},
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setGraphicsSettings((g) => ({
                          ...g,
                          resolutionScale: opt.val,
                        }));
                      }}
                      className={`min-h-[34px] px-2 py-1 rounded-lg text-[10px] font-black border ${
                        graphicsSettings.resolutionScale === opt.val
                          ? 'bg-amber-500 border-amber-200 text-zinc-950'
                          : 'bg-zinc-950 border-zinc-700 text-zinc-300 hover:bg-zinc-800'
                      }`}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Particles & Effects Density */}
              <div className="rounded-lg bg-zinc-900 border border-zinc-700 p-2.5 flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs font-extrabold text-zinc-100">
                  <span>المؤثرات والجزيئات • Effects &amp; Particles</span>
                  <span className="text-[10px] font-black text-cyan-300 uppercase">
                    {graphicsSettings.effectsLevel}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      {id: 'low' as GraphicsPresetId, label: 'منخفض • Low'},
                      {id: 'medium' as GraphicsPresetId, label: 'متوسط • Med'},
                      {id: 'high' as GraphicsPresetId, label: 'عالٍ • High'},
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setGraphicsSettings((g) => ({
                          ...g,
                          effectsLevel: opt.id,
                          maxRagdolls:
                            opt.id === 'low' ? 3 : opt.id === 'high' ? 8 : 6,
                        }));
                      }}
                      className={`min-h-[34px] px-2 py-1 rounded-lg text-[10px] font-black border ${
                        graphicsSettings.effectsLevel === opt.id
                          ? 'bg-cyan-500 border-cyan-200 text-zinc-950'
                          : 'bg-zinc-950 border-zinc-700 text-zinc-300 hover:bg-zinc-800'
                      }`}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* View Distance / Fog Range */}
              <div className="rounded-lg bg-zinc-900 border border-zinc-700 p-2.5 flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs font-extrabold text-zinc-100">
                  <span>مدى الرؤية • View Distance</span>
                  <span className="font-mono text-amber-300">
                    {graphicsSettings.viewDistance}m
                  </span>
                </div>
                <input
                  type="range"
                  min={42}
                  max={78}
                  step={4}
                  value={graphicsSettings.viewDistance}
                  onChange={(e) =>
                    setGraphicsSettings((g) => ({
                      ...g,
                      viewDistance: parseInt(e.target.value, 10),
                    }))
                  }
                  className="w-full accent-emerald-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => applyGraphicsPreset('medium')}
                className={`min-h-[44px] px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border-zinc-600 text-zinc-300 font-bold text-xs sm:text-sm ${CLASSIC_BTN}`}>
                افتراضي • Default
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => {
                  gameAudio.playConfirmSelect();
                  setIsGraphicsSettingsOpen(false);
                }}
                className={`min-h-[44px] px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 border-emerald-300 text-white font-black text-xs sm:text-sm ${CLASSIC_BTN}`}>
                تطبيق وإغلاق • Apply
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* ================================================================= */}
      {/* INTERACTIVE 360° 3D ARMORY PREVIEW & CUSTOMIZATION STUDIO (z=55)  */}
      {/* Center viewport stays 100% OPEN to inspect & rotate the 3D gun!   */}
      {/* ================================================================= */}
      {isArmoryOpen && (
        <div
          data-playground-modal="true"
          data-overlay-container="true"
          dir="rtl"
          className="fixed inset-0 z-[55] flex flex-col justify-between pointer-events-none select-none overflow-hidden">
          {/* TOP STUDIO STRIP: Title + Categories + Scrollable Weapon Pills */}
          <div className="pointer-events-auto bg-gradient-to-b from-black/90 via-black/75 to-transparent px-3 pt-2 pb-2.5 flex flex-col gap-1.5 shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-xl font-black text-amber-400">
                  {getConfig('title')} — الترسانة 3D • Armory
                </h2>
                <span className="max-[540px]:hidden rounded bg-cyan-950/90 border border-cyan-400/50 px-2 py-0.5 text-[10px] font-bold text-cyan-200">
                  3D Multi-Part Weapons • 5 New Scopes
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onMouseEnter={() => gameAudio.playHoverMicroTone()}
                  onClick={initGame}
                  className={`min-h-[34px] px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 border-amber-200 text-zinc-950 font-black text-xs flex items-center gap-1 ${CLASSIC_BTN}`}>
                  <Play size={13} className="fill-zinc-950" />
                  بدء • Play
                </button>
                <button
                  type="button"
                  onMouseEnter={() => gameAudio.playHoverMicroTone()}
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsArmoryOpen(false);
                  }}
                  className={`min-h-[34px] px-3 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border-zinc-500 text-zinc-100 font-bold text-xs ${CLASSIC_BTN}`}>
                  عودة • Back
                </button>
              </div>
            </div>

            {/* Category Filter Tabs */}
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {WEAPON_CATEGORIES.map((cat) => {
                const active = armoryCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setArmoryCategory(cat.id);
                    }}
                    className={`shrink-0 px-2 py-0.5 rounded text-[10px] sm:text-xs font-extrabold border transition-colors ${
                      active
                        ? 'bg-zinc-200 border-amber-400 text-zinc-950'
                        : 'bg-zinc-900/90 border-zinc-700 text-zinc-300 hover:bg-zinc-800'
                    }`}>
                    {cat.labelAr}
                  </button>
                );
              })}
            </div>

            {/* Horizontal Weapon Strip */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {WEAPON_IDS.filter(
                (wid) =>
                  armoryCategory === 'all' ||
                  WEAPONS[wid].category === armoryCategory,
              ).map((wid) => {
                const w = WEAPONS[wid];
                const isSelected = wid === selectedArmoryWeapon;
                return (
                  <button
                    key={wid}
                    type="button"
                    onMouseEnter={() => gameAudio.playHoverMicroTone()}
                    onClick={() => {
                      gameAudio.playWeaponSwitch();
                      setSelectedArmoryWeapon(wid);
                      armoryOrbitRef.current.highlightPulse = 1.0;
                    }}
                    className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-extrabold transition-all flex items-center gap-1 ${CLASSIC_BTN} ${
                      isSelected
                        ? w.isHardcoreReward
                          ? 'bg-gradient-to-l from-red-600 via-orange-500 to-amber-400 text-zinc-950 border-white shadow-[0_0_16px_rgba(239,68,68,0.75)]'
                          : w.isPremiumReward
                            ? 'bg-gradient-to-l from-cyan-400 via-sky-400 to-amber-300 text-zinc-950 border-white shadow-[0_0_14px_rgba(56,189,248,0.65)]'
                            : w.isRareBoxDrop
                              ? 'bg-gradient-to-l from-amber-400 via-yellow-300 to-orange-400 text-zinc-950 border-white shadow-[0_0_16px_rgba(250,204,21,0.75)]'
                              : 'bg-amber-500 text-zinc-950 border-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.5)]'
                        : w.isHardcoreReward
                          ? 'bg-red-950/90 text-red-100 border-red-400/80 hover:border-amber-300'
                          : w.isPremiumReward
                            ? 'bg-cyan-950/90 text-cyan-100 border-cyan-400/80 hover:border-cyan-300'
                            : w.isRareBoxDrop
                              ? 'bg-amber-950/90 text-amber-100 border-amber-400/85 hover:border-yellow-200'
                              : 'bg-zinc-900/90 text-zinc-200 border-zinc-700 hover:border-zinc-500'
                    }`}>
                    {w.isPremiumReward && (
                      <span className="text-[11px]">💎</span>
                    )}
                    {w.isRareBoxDrop && (
                      <span className="text-[11px] text-amber-300">★</span>
                    )}
                    <span>{w.shortAr}</span>
                    {w.isPremiumReward &&
                      !w.isHardcoreReward &&
                      !dualPistolsUnlocked && (
                        <span className="text-[9px] opacity-85">🔒</span>
                      )}
                    {w.isHardcoreReward && !hardcoreProgress.grozaUnlocked && (
                      <span className="text-[9px] opacity-90">
                        🔒{Math.min(HARDCORE_GROZA_KILLS_REQ, hardcoreProgress.hardcoreKills)}/500
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* CENTER OPEN 360° DRAG SURFACE OVER LIVE 3D WEAPON STAGE */}
          <div
            onPointerDown={handleArmoryPointerDown}
            onPointerMove={handleArmoryPointerMove}
            onPointerUp={handleArmoryPointerEnd}
            onPointerCancel={handleArmoryPointerEnd}
            className="flex-1 min-h-[120px] relative pointer-events-auto touch-none cursor-grab active:cursor-grabbing flex items-end justify-between px-3 pb-2">
            {/* 360° Hint Pill */}
            <div className="pointer-events-none rounded-full bg-black/60 border border-cyan-400/40 px-2.5 py-0.5 text-[10px] font-bold text-cyan-200">
              ↻ اسحب لتدوير السلاح 360°
            </div>

            {/* Studio Camera Controls (Auto-Spin, Zoom, Reset Angle) */}
            <div className="flex items-center gap-1 pointer-events-auto">
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => {
                  gameAudio.playCrispClick();
                  const next = !armoryAutoSpin;
                  setArmoryAutoSpin(next);
                  armoryOrbitRef.current.autoSpin = next;
                }}
                className={`px-2 py-1 rounded text-[10px] font-bold border ${
                  armoryAutoSpin
                    ? 'bg-cyan-600/80 border-cyan-300 text-white'
                    : 'bg-zinc-900/85 border-zinc-600 text-zinc-300'
                }`}>
                {armoryAutoSpin ? 'تدوير: شغال' : 'تدوير: متوقف'}
              </button>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => {
                  gameAudio.playCrispClick();
                  armoryOrbitRef.current.zoom = Math.min(
                    1.45,
                    armoryOrbitRef.current.zoom + 0.18,
                  );
                }}
                className="px-2 py-1 rounded bg-zinc-900/85 hover:bg-zinc-800 border border-zinc-600 text-zinc-100 text-[10px] font-black">
                +
              </button>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => {
                  gameAudio.playCrispClick();
                  armoryOrbitRef.current.zoom = Math.max(
                    0.8,
                    armoryOrbitRef.current.zoom - 0.18,
                  );
                }}
                className="px-2 py-1 rounded bg-zinc-900/85 hover:bg-zinc-800 border border-zinc-600 text-zinc-100 text-[10px] font-black">
                −
              </button>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => {
                  gameAudio.playCrispClick();
                  armoryOrbitRef.current.yaw = 0.72;
                  armoryOrbitRef.current.pitch = 0.08;
                  armoryOrbitRef.current.zoom = 1.0;
                }}
                className="px-2 py-1 rounded bg-zinc-900/85 hover:bg-zinc-800 border border-zinc-600 text-amber-300 text-[10px] font-bold">
                إعادة
              </button>
            </div>
          </div>

          {/* BOTTOM COMPACT GLASS CUSTOMIZATION & LIVE STATS DOCK */}
          <div className="pointer-events-auto bg-zinc-950/90 backdrop-blur-md border-t border-zinc-700/80 px-3 py-2 flex flex-col gap-1.5 shrink-0 max-h-[46dvh] overflow-y-auto">
            {/* Weapon Title + Compact 4-Bar Performance Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {armorySpec.isHardcoreReward && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-l from-red-600/40 via-orange-500/30 to-amber-400/30 border border-red-400 px-2 py-0.5 text-[10px] font-black text-red-200 shadow-[0_0_12px_rgba(239,68,68,0.45)]">
                      <span>💀</span>
                      <span>مكافأة هارد كور (زورو • 500 قتلة)</span>
                    </span>
                  )}
                  {armorySpec.isPremiumReward && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-l from-cyan-500/30 via-sky-400/25 to-amber-400/30 border border-cyan-300 px-2 py-0.5 text-[10px] font-black text-cyan-200 shadow-[0_0_10px_rgba(56,189,248,0.4)]">
                      <span>💎</span>
                      <span>بريميوم • جوهرة • Premium</span>
                    </span>
                  )}
                  {armorySpec.boxRarityLabelAr && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black border ${
                        armorySpec.isRareBoxDrop
                          ? 'bg-amber-500/25 border-amber-300 text-amber-200 shadow-[0_0_10px_rgba(245,158,11,0.45)]'
                          : 'bg-emerald-950/90 border-emerald-400/80 text-emerald-200'
                      }`}>
                      <span>{armorySpec.boxRarityLabelAr}</span>
                    </span>
                  )}
                  <span className="text-xs sm:text-sm font-black text-amber-300">
                    {armorySpec.nameAr}
                  </span>
                  <span className="rounded bg-zinc-800 border border-zinc-700 px-1.5 py-0.2 text-[9px] font-mono text-cyan-300">
                    {getWeaponAmmoTypeLabel(selectedArmoryWeapon)} • مخزن{' '}
                    {armorySpec.isMelee ? '∞' : armoryEffectiveMag} • وزن{' '}
                    {armorySpec.weight.toFixed(1)}
                  </span>
                </div>
                <div className="[@media(max-height:450px)]:hidden text-[10px] text-zinc-300 leading-snug max-w-2xl">
                  {armorySpec.descAr}
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 text-[9px] sm:text-[10px] min-w-[210px] flex-1 max-w-sm">
                {[
                  {label: 'ضرر/DMG', val: statDamage, bar: 'bg-red-500'},
                  {label: 'ثبات/STB', val: statStability, bar: 'bg-amber-400'},
                  {label: 'دقة/ACC', val: statAccuracy, bar: 'bg-cyan-400'},
                  {label: 'حركة/MOB', val: statMobility, bar: 'bg-emerald-400'},
                ].map((s) => (
                  <div key={s.label} className="flex flex-col gap-0.5">
                    <div className="flex justify-between text-zinc-300 font-bold">
                      <span>{s.label}</span>
                      <span>{s.val}</span>
                    </div>
                    <div className="h-1.5 rounded-sm bg-zinc-800 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-200 ${s.bar}`}
                        style={{width: `${s.val}%`}}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Premium Campaign Reward Status Card for Dual Pistols */}
            {selectedArmoryWeapon === 'dual_pistols' && (
              <div className="rounded-xl border border-cyan-400/65 bg-zinc-900/90 px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-1.5">
                <div className="text-[10px] sm:text-xs font-black text-cyan-200">
                  💎 مسدسين مزدوجين — سلاح بداية بريميوم دائم في نمط البقاء
                </div>
                <span
                  className={`rounded px-1.5 py-0.5 text-[9px] font-black border ${
                    dualPistolsUnlocked
                      ? 'bg-emerald-950/90 border-emerald-400 text-emerald-200'
                      : 'bg-rose-950/90 border-rose-400 text-rose-200'
                  }`}>
                  {dualPistolsUnlocked
                    ? '💎 مفتوح كسلاح بداية للبقاء • Unlocked!'
                    : '🔒 أكمل الحملة بالكامل للفتح • Complete Campaign'}
                </span>
              </div>
            )}

            {/* EXCLUSIVE Concrete-Interior Upgrades ("من داخل الخرسانة") — ONLY for Groza & MJ3! */}
            {isConcreteUpgradeableWeapon(selectedArmoryWeapon) && (
              <div className="flex flex-col gap-1.5">
                {armorySpec.inscriptionAr && (
                  <div className="rounded-xl border-2 border-amber-400/80 bg-gradient-to-l from-cyan-950/90 via-zinc-900/95 to-amber-950/85 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 shadow-[0_0_14px_rgba(245,158,11,0.35)]">
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-amber-300">
                      <span>💎</span>
                      <span>نقش السلاح: «{armorySpec.inscriptionAr}»</span>
                    </div>
                    <span className="rounded-full bg-cyan-500/20 border border-cyan-300 px-2 py-0.5 text-[9px] font-black text-cyan-200">
                      2× سرعة PKC • حرارة بعد 50 طلقة • مسند 180° [B] • تبديل سكوب [N]
                    </span>
                  </div>
                )}

                <div className="rounded-xl border border-red-400/75 bg-zinc-900/95 p-2 flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="text-[10px] sm:text-xs font-black text-amber-300 flex items-center gap-1.5 flex-wrap">
                      <span>
                        🧱 التطوير من داخل الخرسانة (حصري لـ Groza و MJ3 فقط):
                      </span>
                      <span className="text-red-300">{armoryConcrete.nameAr}</span>
                    </div>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[9px] font-black border ${
                        hardcoreProgress.grozaUnlocked
                          ? 'bg-emerald-950/90 border-emerald-400 text-emerald-200'
                          : 'bg-red-950/90 border-red-400 text-red-200'
                      }`}>
                      {hardcoreProgress.grozaUnlocked
                        ? selectedArmoryWeapon === 'mj3'
                          ? '💎 مفتوح في صندوق الأسلحة العشوائي! • In Mystery Box!'
                          : '💀 مفتوح! (500 قتلة هارد كور) • Unlocked!'
                        : `🔒 هارد كور (زورو): ${Math.min(HARDCORE_GROZA_KILLS_REQ, hardcoreProgress.hardcoreKills)} / ${HARDCORE_GROZA_KILLS_REQ} قتلة`}
                    </span>
                  </div>
                  <div className="text-[10px] text-zinc-200 font-semibold">
                    {armoryConcrete.benefitAr}
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {CONCRETE_TIERS.map((tier) => {
                      const specT = CONCRETE_UPGRADES[tier];
                      const active = armoryConcreteTier === tier;
                      return (
                        <button
                          key={tier}
                          type="button"
                          disabled={!hardcoreProgress.grozaUnlocked}
                          onClick={() =>
                            handleSelectConcreteTier(selectedArmoryWeapon, tier)
                          }
                          title={specT.benefitAr}
                          className={`min-h-[36px] px-1.5 py-1 rounded-lg text-[10px] font-black text-center flex flex-col items-center justify-center leading-tight ${CLASSIC_BTN} ${
                            !hardcoreProgress.grozaUnlocked
                              ? 'bg-zinc-950 border-zinc-800 text-zinc-500 cursor-not-allowed'
                              : active
                                ? 'bg-gradient-to-l from-stone-300 via-amber-200 to-red-300 border-amber-300 text-zinc-950 shadow-[0_0_12px_rgba(239,68,68,0.5)]'
                                : 'bg-zinc-950 hover:bg-zinc-800 border-zinc-600 text-zinc-200'
                          }`}>
                          <span className="truncate">{specT.shortAr}</span>
                          <span className="text-[8px] font-mono opacity-85">
                            +{specT.damageBonus} DMG
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

              </div>
            )}

            {/* Clear Detailed Parts / Features Breakdown for any Detailed Multi-Part Weapon (Groza, MJ3, American Colt, Automatic Shotgun) */}
            {armorySpec.partsAr && (
              <div className="rounded-xl border border-zinc-700/90 bg-zinc-900/85 p-2 flex flex-col gap-1">
                <div className="text-[10px] sm:text-xs font-black text-cyan-300">
                  🔧 شرح وتفصيل أجزاء سلاح {armorySpec.shortAr} (
                  {armorySpec.partsAr.length} أجزاء مفصّلة):
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                  {armorySpec.partsAr.map((p, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg bg-zinc-950/90 border border-zinc-800 px-2 py-1 text-[9px] sm:text-[10px] leading-snug">
                      <div className="font-black text-amber-300">
                        {idx + 1}. {p.partAr}
                      </div>
                      <div className="text-zinc-300 mt-0.5">{p.detailAr}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Live Stock (4) & Scope (5) Visual Selectors (Hidden for Melee & No-ADS Minigun) */}
            {!armorySpec.isMelee && !armorySpec.noAds && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <div className="text-[10px] font-extrabold text-amber-300">
                    مقبض الكتف ({armoryStock.nameAr}):
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {STOCK_IDS.map((sid) => {
                      const st = STOCK_OPTIONS[sid];
                      const active = armoryCust.stock === sid;
                      return (
                        <button
                          key={sid}
                          type="button"
                          onClick={() =>
                            handleSelectStock(selectedArmoryWeapon, sid)
                          }
                          title={st.benefitAr}
                          className={`px-1.5 py-1.5 rounded-lg text-[10px] font-extrabold text-center truncate ${CLASSIC_BTN} ${
                            active
                              ? 'bg-amber-500 border-amber-200 text-zinc-950'
                              : 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:bg-zinc-800'
                          }`}>
                          {sid === 'standard'
                            ? 'قياسي'
                            : sid === 'tactical'
                              ? 'تكتيكي'
                              : sid === 'heavy'
                                ? 'ثقيل'
                                : 'خفيف'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <div className="text-[10px] font-extrabold text-cyan-300 truncate">
                    المنظار ({armoryScope.nameAr}) — <span className="text-zinc-300 font-semibold">{armoryScope.benefitAr}</span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-1">
                    {SCOPE_IDS.map((scId) => {
                      const sc = SCOPE_OPTIONS[scId];
                      const active = armoryCust.scope === scId;
                      return (
                        <button
                          key={scId}
                          type="button"
                          onClick={() =>
                            handleSelectScope(selectedArmoryWeapon, scId)
                          }
                          title={sc.benefitAr}
                          className={`px-1.5 py-1.5 rounded-lg text-[10px] font-black flex items-center justify-center gap-1 truncate ${CLASSIC_BTN} ${
                            active
                              ? 'bg-zinc-100 border-cyan-400 text-zinc-950'
                              : 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:bg-zinc-800'
                          }`}>
                          <span
                            className="inline-block w-2 h-2 rounded-full shrink-0"
                            style={{backgroundColor: sc.reticleColor}}
                          />
                          <span className="truncate">{sc.shortAr}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* PAUSE / GAME MENU OVERLAY (ONLY Resume full-width, 4 rows total)  */}
      {/* ================================================================= */}
      {gameState.status === 'PLAYING' &&
        isGameMenuOpen &&
        !isHowToPlayOpen &&
        !isHudSettingsOpen &&
        !isGraphicsSettingsOpen &&
        !isHudEditorOpen && (
          <MenuOverlay tone="neutral" zIndex={40}>
            <div
              dir="rtl"
              className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#14171d] border-2 border-zinc-500 rounded-xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
              <div className="flex flex-col items-center gap-0.5">
                <span className="[@media(max-height:450px)]:hidden text-[10px] font-black tracking-wider text-amber-300/80 uppercase">
                  {getConfig('title')}
                </span>
                <h2 className="text-xl sm:text-2xl [@media(max-height:450px)]:text-lg leading-tight font-black text-amber-400 text-center">
                  إيقاف مؤقت • Paused
                </h2>
              </div>

              <button
                type="button"
                autoFocus
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsGameMenuOpen(false);
                }}
                className={`w-full min-h-[48px] px-4 py-2.5 [@media(max-height:450px)]:py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 border-emerald-300 text-white font-black text-base sm:text-lg [@media(max-height:450px)]:text-sm flex items-center justify-center gap-2 ${CLASSIC_BTN}`}>
                <Play size={20} />
                استئناف • Resume
              </button>

              <div className="w-full grid grid-cols-2 gap-2 [@media(max-height:450px)]:gap-1.5">
                <button
                  type="button"
                  onClick={handleTryLevelAgain}
                  className={`min-h-[46px] px-2.5 py-2 rounded-lg bg-amber-700 hover:bg-amber-600 border-amber-400 text-white font-bold text-[11px] sm:text-xs flex items-center justify-center gap-1.5 ${CLASSIC_BTN}`}>
                  <RotateCw size={14} />
                  إعادة • Retry
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsHudSettingsOpen(true);
                  }}
                  className={`min-h-[46px] px-2.5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border-amber-400/70 text-amber-200 font-bold text-[11px] sm:text-xs flex items-center justify-center gap-1.5 ${CLASSIC_BTN}`}>
                  <Settings size={14} />
                  الإعدادات • Settings
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsGraphicsSettingsOpen(true);
                  }}
                  className={`min-h-[46px] px-2.5 py-2 rounded-lg bg-zinc-800 hover:bg-emerald-950 border-emerald-400/70 text-emerald-200 font-bold text-[11px] sm:text-xs flex items-center justify-center gap-1.5 ${CLASSIC_BTN}`}>
                  <Activity size={14} />
                  الرسوميات • Graphics
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsHowToPlayOpen(true);
                  }}
                  className={`min-h-[46px] px-2.5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border-zinc-500 text-zinc-100 font-bold text-[11px] sm:text-xs flex items-center justify-center gap-1.5 ${CLASSIC_BTN}`}>
                  <Info size={14} />
                  طريقة اللعب • Guide
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setAssistOn((a) => !a);
                  }}
                  className={`min-h-[46px] px-2.5 py-2 rounded-lg font-bold text-[11px] sm:text-xs flex items-center justify-center gap-1.5 ${CLASSIC_BTN} ${
                    assistOn
                      ? 'bg-amber-600 border-amber-300 text-zinc-950'
                      : 'bg-zinc-800 hover:bg-zinc-700 border-zinc-500 text-zinc-100'
                  }`}>
                  مساعدة/Assist: {assistOn ? 'On' : 'Off'}
                </button>
                <button
                  type="button"
                  onClick={handleQuitToMenu}
                  className={`min-h-[46px] px-2.5 py-2 rounded-lg bg-red-800 hover:bg-red-700 border-red-400 text-white font-bold text-[11px] sm:text-xs flex items-center justify-center gap-1.5 ${CLASSIC_BTN}`}>
                  الرئيسية • Main Menu
                </button>
              </div>
            </div>
          </MenuOverlay>
        )}

      {/* ================================================================= */}
      {/* HOW TO PLAY OVERLAY (zIndex=60)                                   */}
      {/* ================================================================= */}
      {isHowToPlayOpen && (
        <MenuOverlay tone="neutral" zIndex={60} backdropClassName="bg-black/90">
          <div
            dir="rtl"
            className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-stretch bg-[#14171d] border-2 border-zinc-500 rounded-xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
            <div className="flex flex-col items-center gap-0.5">
              <span className="[@media(max-height:450px)]:hidden text-[10px] font-black tracking-wider text-amber-300/80 uppercase">
                {getConfig('title')}
              </span>
              <h2 className="text-xl sm:text-2xl [@media(max-height:450px)]:text-lg leading-tight font-black text-amber-400 text-center">
                طريقة اللعب • How to Play
              </h2>
            </div>
            <div className="space-y-2 text-xs sm:text-sm text-zinc-200 leading-relaxed">
              <div className="rounded-lg bg-zinc-900 border border-zinc-700 p-2.5">
                <div className="font-extrabold text-amber-300">
                  النجاة والأسلحة الجدارية وآلة التطوير • Survival, Upgrade Machine &amp; Groza
                </div>
                <p>
                  تبدأ بمضرب البيسبول. اشترِ الأسلحة الجدارية المتدرجة (حتى الـ AKM) أو الصندوق الخشبي (??)، فعّل قاطع الكهرباء لفتح الغرفة السادسة المحصّنة التي تضم <strong>آلة تطوير الأسلحة</strong> (10,000 نقطة للتطوير، حتى 6 مرات، قوة +50% كل مرة مع طلقات ملونة وصوت متطوّر!). وفي وضع «هارد كور» بشخصية زورو: حقق 500 قتلة لفتح <strong>Groza</strong> وإدخال رشاش <strong>MJ3 💎 («من يستحقه سيأخذه»)</strong> لصندوق الأسلحة (ضعف سرعة PKC، سبطانة تسخن بعد 50 طلقة، مسند 180° [B]، وفقط MJ3 وGroza قابلان للتطوير من داخل الخرسانة).
                </p>
                <p dir="ltr" className="text-[11px] text-zinc-400 mt-1">
                  Flip Main Power to enter Room 6 &amp; use the Weapon Upgrade Machine (10,000 pts, max 6x, +50% power each, colored rounds &amp; upgraded firing sound). Reach 500 kills in Hardcore (Zoro) to unlock Groza &amp; add MJ3 💎 to the Mystery Box (2x PKC fire rate, barrel heat after 50 rounds, 180° bipod [B], exclusive concrete upgrades)!
                </p>
              </div>
              <div className="rounded-lg bg-zinc-900 border border-zinc-700 p-2.5">
                <div className="font-extrabold text-zinc-100">
                  التحكم • Controls ({isMobile ? 'Touch + PC' : 'PC + Touch'})
                </div>
                <p>
                  <span className="font-bold text-amber-300">WASD / Stick:</span> حركة • <span className="font-bold text-white">LMB / Fire:</span> إطلاق • <span className="font-bold text-white">RMB/V:</span> منظار ADS • <span className="font-bold text-cyan-300">N:</span> تبديل السكوبات فوراً • <span className="font-bold text-emerald-300">B:</span> مسند MJ3 بزاوية 180° • <span className="font-bold text-white">R:</span> تلقيم • <span className="font-bold text-white">E:</span> تفاعل • <span className="font-bold text-white">Space×2:</span> قفز • <span className="font-bold text-white">C / Z:</span> انحناء/انبطاح • <span className="font-bold text-amber-300">X:</span> القدرة • <span className="font-bold text-white">G / H:</span> قنبلة/إسعاف.
                </p>
              </div>
            </div>
            <button
              type="button"
              autoFocus
              onClick={() => {
                gameAudio.playCrispClick();
                setIsHowToPlayOpen(false);
              }}
              className={`w-full min-h-[48px] px-4 py-2.5 [@media(max-height:450px)]:py-2 rounded-lg bg-amber-600 hover:bg-amber-500 border-amber-300 text-zinc-950 font-black text-base sm:text-lg [@media(max-height:450px)]:text-sm ${CLASSIC_BTN}`}>
              إغلاق والعودة • Close
            </button>
          </div>
        </MenuOverlay>
      )}

      {/* ================================================================= */}
      {/* SEZAR ARENA UNLOCK CODE MODAL (Code: "0000")                      */}
      {/* ================================================================= */}
      {isArenaUnlockModalOpen && (
        <MenuOverlay
          tone="neutral"
          zIndex={70}
          autoFocus={false}
          backdropClassName="bg-black/88">
          <form
            dir="rtl"
            onSubmit={handleSubmitArenaCode}
            onKeyDown={(e) => e.stopPropagation()}
            className="w-full max-w-sm max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col bg-[#111722] border-2 border-cyan-400/85 rounded-xl p-5 [@media(max-height:450px)]:p-3 gap-3 shadow-[0_0_40px_rgba(34,211,238,0.35)]">
            <div className="flex flex-col items-center gap-1 text-center">
              <span className="text-2xl">🔒</span>
              <h2 className="text-lg sm:text-xl font-black text-cyan-300">
                ساحة سيزار • Sezar Arena (مقفل • Locked)
              </h2>
              <p className="text-[11px] sm:text-xs text-zinc-300 leading-snug">
                أدخل رمز الفتح المخصص لفتح وضع «ساحة سيزار» وتجربة جميع الأسلحة وتوليد الزومبي.
              </p>
            </div>
            <div className="flex flex-col gap-1">
              <label
                htmlFor="sezar-arena-code-modal"
                className="text-[11px] font-extrabold text-amber-300 text-center">
                رمز فتح ساحة سيزار • Sezar Arena Unlock Code
              </label>
              <input
                id="sezar-arena-code-modal"
                type="text"
                inputMode="numeric"
                dir="ltr"
                autoFocus
                autoComplete="off"
                spellCheck={false}
                value={arenaCodeInput}
                onChange={(e) => {
                  setArenaCodeInput(e.target.value);
                  if (arenaCodeError) setArenaCodeError(false);
                }}
                onKeyDown={(e) => e.stopPropagation()}
                placeholder="Enter unlock code..."
                className={`w-full min-h-[44px] rounded-lg bg-zinc-950 border-2 px-3 py-2 text-center font-mono text-lg tracking-[0.28em] font-black text-amber-300 placeholder:text-zinc-500 placeholder:tracking-normal outline-none ${
                  arenaCodeError
                    ? 'border-red-500 focus:border-red-400'
                    : 'border-cyan-500/70 focus:border-amber-400'
                }`}
              />
              {arenaCodeError && (
                <span className="text-[11px] font-bold text-red-400 text-center">
                  الرمز غير صحيح! حاول مجدداً • Incorrect unlock code!
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="submit"
                className={`min-h-[44px] px-3 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 border-white text-zinc-950 font-black text-xs sm:text-sm ${CLASSIC_BTN}`}>
                فتح • Unlock 🔓
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsArenaUnlockModalOpen(false);
                }}
                className={`min-h-[44px] px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border-zinc-500 text-zinc-200 font-bold text-xs sm:text-sm ${CLASSIC_BTN}`}>
                إلغاء • Cancel
              </button>
            </div>
          </form>
        </MenuOverlay>
      )}

      {/* ================================================================= */}
      {/* SEZAR ARENA SANDBOX CONTROL PANEL (Spawn Zombies, All Weapons, Lab)*/}
      {/* ================================================================= */}
      {isArenaPanelOpen && gameMode === 'sezar_arena' && (
        <MenuOverlay tone="neutral" zIndex={68} backdropClassName="bg-black/84">
          <div
            dir="rtl"
            className="w-full max-w-2xl max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col bg-[#101620] border-2 border-cyan-400/85 rounded-xl p-4 [@media(max-height:450px)]:p-2.5 gap-2.5 shadow-[0_0_45px_rgba(34,211,238,0.3)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-2">
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-xl font-black text-cyan-300">
                  🧪 لوحة تحكم ساحة سيزار • Sezar Arena Lab
                </h2>
                <span className="rounded bg-emerald-950 border border-emerald-400 px-2 py-0.5 font-mono text-[11px] font-black text-emerald-300">
                  {hud.arenaFps} FPS
                </span>
              </div>
              <button
                type="button"
                autoFocus
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsArenaPanelOpen(false);
                }}
                className={`min-h-[34px] px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 border-emerald-300 text-white font-black text-xs ${CLASSIC_BTN}`}>
                العودة للساحة • Resume ▶
              </button>
            </div>

            {/* Section 1: On-Demand Zombie Spawner & AI Controls */}
            <div className="rounded-xl bg-zinc-950/90 border border-zinc-700 p-2.5 flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-xs font-black text-amber-300">
                  🧟 توليد الزومبي واختبار الذكاء (الحالي: {hud.zombiesRemaining})
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      dispatchArenaCommand({kind: 'toggle_ai_freeze'})
                    }
                    className={`px-2 py-1 rounded text-[10px] font-black border ${
                      hud.arenaAiFrozen
                        ? 'bg-sky-600 border-sky-200 text-white'
                        : 'bg-zinc-800 hover:bg-zinc-700 border-zinc-600 text-zinc-200'
                    }`}>
                    {hud.arenaAiFrozen
                      ? '❄️ AI مجمد (اضغط للتفعيل)'
                      : '▶ AI شغال (تجميد للثبات)'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      dispatchArenaCommand({kind: 'clear_zombies'})
                    }
                    className="px-2 py-1 rounded text-[10px] font-black bg-red-900/90 hover:bg-red-800 border border-red-400 text-red-100">
                    🧹 مسح الكل • Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => dispatchArenaCommand({kind: 'refill_all'})}
                    className="px-2 py-1 rounded text-[10px] font-black bg-emerald-900/90 hover:bg-emerald-800 border border-emerald-400 text-emerald-100">
                    🔋 شحن كامل • Refill
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {(
                  [
                    {arch: 'walker' as ZombieArchetype, label: 'زومبي عادي • Walker'},
                    {arch: 'runner' as ZombieArchetype, label: 'زومبي سريع • Runner'},
                    {arch: 'brute' as ZombieArchetype, label: 'زومبي ضخم • Brute'},
                    {arch: 'bloater' as ZombieArchetype, label: 'زومبي منتفخ • Bloater'},
                    {arch: 'spider' as ZombieArchetype, label: 'عنكبوت متسلق • Spider'},
                    {arch: 'dragon' as ZombieArchetype, label: 'تنين ناري • Dragon'},
                  ] as const
                ).map((item) => (
                  <div
                    key={item.arch}
                    className="rounded-lg bg-zinc-900 border border-zinc-700 p-1.5 flex items-center justify-between gap-1">
                    <span className="text-[10px] font-extrabold text-zinc-200 truncate">
                      {item.label}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          dispatchArenaCommand({
                            kind: 'spawn_zombie',
                            archetype: item.arch,
                            count: 1,
                          });
                          setIsArenaPanelOpen(false);
                        }}
                        className="px-1.5 py-0.5 rounded bg-emerald-700 hover:bg-emerald-600 text-white font-black text-[10px]">
                        +1
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          dispatchArenaCommand({
                            kind: 'spawn_zombie',
                            archetype: item.arch,
                            count: 5,
                          });
                          setIsArenaPanelOpen(false);
                        }}
                        className="px-1.5 py-0.5 rounded bg-amber-600 hover:bg-amber-500 text-zinc-950 font-black text-[10px]">
                        +5
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Section 2: Active Weapon Upgrade (Lv.0..6), Scopes & Exclusive Concrete Core (Groza & MJ3) */}
            <div className="rounded-xl bg-zinc-950/90 border border-zinc-700 p-2.5 flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black text-fuchsia-300">
                  ⚡ آلة التطوير السريعة للسلاح الحالي ({WEAPONS[hud.weaponId].shortAr}):
                </span>
                <div className="flex items-center gap-1">
                  {[0, 1, 2, 3, 4, 5, 6].map((lv) => (
                    <button
                      key={lv}
                      type="button"
                      onClick={() =>
                        dispatchArenaCommand({
                          kind: 'set_upgrade_level',
                          level: lv,
                        })
                      }
                      style={{
                        borderColor:
                          lv > 0 ? WEAPON_UPGRADE_COLORS[lv] : '#52525b',
                      }}
                      className={`min-w-[30px] h-7 rounded border-2 text-[10px] font-black ${
                        hud.weaponUpgradeLevel === lv
                          ? 'bg-white text-zinc-950'
                          : 'bg-zinc-900 text-zinc-200 hover:bg-zinc-800'
                      }`}>
                      +{lv}
                    </button>
                  ))}
                </div>
              </div>

              {!WEAPONS[hud.weaponId].isMelee && !WEAPONS[hud.weaponId].noAds && (
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-[11px] font-black text-cyan-300">
                    🔭 السكوبات الخمسة (أو [N] باللعب):
                  </span>
                  <div className="flex flex-wrap items-center gap-1">
                    {SCOPE_IDS.map((scId) => (
                      <button
                        key={scId}
                        type="button"
                        onClick={() => handleSelectScope(hud.weaponId, scId)}
                        className={`px-2 py-1 rounded text-[10px] font-black border ${
                          hud.activeScope === scId
                            ? 'bg-cyan-400 border-white text-zinc-950'
                            : 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:bg-zinc-800'
                        }`}>
                        {SCOPE_OPTIONS[scId].shortAr}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {isConcreteUpgradeableWeapon(hud.weaponId) && (
                <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-zinc-800">
                  <span className="text-[11px] font-black text-amber-300">
                    🧱 التطوير من داخل الخرسانة ({WEAPONS[hud.weaponId].shortAr}):
                  </span>
                  <div className="flex items-center gap-1">
                    {CONCRETE_TIERS.map((tier) => {
                      const active =
                        (loadout.customizations[hud.weaponId]?.concreteLevel ??
                          0) === tier;
                      return (
                        <button
                          key={tier}
                          type="button"
                          onClick={() =>
                            handleSelectConcreteTier(hud.weaponId, tier)
                          }
                          className={`px-2 py-1 rounded text-[10px] font-black border ${
                            active
                              ? 'bg-amber-400 border-white text-zinc-950'
                              : 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:bg-zinc-800'
                          }`}>
                          {CONCRETE_UPGRADES[tier].shortAr} (+
                          {CONCRETE_UPGRADES[tier].damageBonus})
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Section 3: Instant Weapon Picker — ALL 23 Weapons (MJ3, Groza, Dual Pistols + All Standard Weapons!) */}
            <div className="rounded-xl bg-zinc-950/90 border border-zinc-700 p-2.5 flex flex-col gap-1.5">
              <div className="text-xs font-black text-amber-300">
                🔫 تجهيز فوري لأي سلاح (جميع الـ {WEAPON_IDS.length + 1} سلاحاً — جليل • Galil و ASM ⚡ و MJ3 💎 و Groza 💀 والكولت الأمريكي ★):
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
                {(['baseball_bat', ...WEAPON_IDS] as WeaponId[]).map((wid) => {
                  const w = WEAPONS[wid];
                  const active = hud.weaponId === wid;
                  return (
                    <button
                      key={wid}
                      type="button"
                      onClick={() => {
                        dispatchArenaCommand({
                          kind: 'equip_weapon',
                          weaponId: wid,
                        });
                        setIsArenaPanelOpen(false);
                      }}
                      className={`min-h-[34px] px-2 py-1 rounded-lg border text-[10px] font-black truncate transition-all ${
                        active
                          ? 'bg-amber-400 border-white text-zinc-950 shadow'
                          : wid === 'mj3'
                            ? 'bg-cyan-950/95 hover:bg-cyan-900 border-cyan-400 text-cyan-100'
                            : wid === 'groza'
                              ? 'bg-red-950/95 hover:bg-red-900 border-red-400 text-red-100'
                              : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-200'
                      }`}>
                      {w.isPremiumReward ? '💎 ' : ''}
                      {w.shortAr}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* ================================================================= */}
      {/* CAMPAIGN VICTORY MODAL                                            */}
      {/* ================================================================= */}
      {gameState.status === 'VICTORY' && (
        <MenuOverlay tone="neutral" zIndex={45} backdropClassName="bg-black/85">
          <div
            dir="rtl"
            className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#121916] border-2 border-emerald-400 rounded-xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-[0_0_40px_rgba(16,185,129,0.4)]">
            <div className="flex flex-col items-center gap-1">
              <Trophy size={36} className="[@media(max-height:450px)]:hidden text-amber-400" />
              <span className="[@media(max-height:450px)]:hidden text-[10px] font-black tracking-wider text-emerald-300/90 uppercase">
                {getConfig('title')} — الحملة • Campaign
              </span>
              <h2 className="text-2xl sm:text-3xl [@media(max-height:450px)]:text-xl leading-tight font-black text-emerald-300 text-center">
                انتصار الحملة! • Victory!
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-zinc-200 font-bold text-center leading-relaxed">
              {campaignChapter === 2 ? (
                <>
                  نجح <span className="text-emerald-300">سيزار</span> بقيادة المتور و<span className="text-rose-300">سيسي</span> بالدفاع عنه في الإفلات من سيارات الأمن على الطريق السريع بأمان! 🏍️
                </>
              ) : (
                <>
                  نجح <span className="text-emerald-300">{activeCharSpec.nameAr}</span>{' '}
                  (Lv.{activeCharProg.level}) ورفيقه <span className="text-yellow-300">شلبان</span> في تطهير الغرف الفندقية والمسرح الكبير وحديقة الورود والعثور على <span className="text-purple-300">سيسي</span> بأمان! — <span className="text-amber-300 font-black">يتبع...</span>
                </>
              )}
            </p>
            <div className="w-full rounded-xl bg-cyan-950/75 border border-cyan-400/80 px-3 py-2 text-center shadow-[0_0_16px_rgba(34,211,238,0.28)]">
              <div className="text-xs sm:text-sm font-black text-cyan-200">
                💎 مكافأة بريميوم مفتوحة! • Premium Reward Unlocked!
              </div>
              <div className="text-[11px] text-zinc-200 mt-0.5">
                تم فتح «مسدسين مزدوجين» (بريميوم) كسلاح بداية دائم في نمط البقاء!
              </div>
            </div>
            <div className="rounded-lg bg-zinc-900/90 border border-amber-400/60 px-4 py-1.5 text-sm sm:text-base font-black text-amber-300">
              النتيجة النهائية • Final Score: {gameState.score}
            </div>
            {campaignChapter === 1 && (
              <button
                type="button"
                autoFocus
                onClick={() => {
                  campaignChapterRef.current = 2;
                  setCampaignChapter(2);
                  startRun(2, 0);
                }}
                className={`w-full min-h-[48px] px-4 py-2.5 [@media(max-height:450px)]:py-2 rounded-lg bg-sky-600 hover:bg-sky-500 border-sky-200 text-white font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(56,189,248,0.5)] ${CLASSIC_BTN}`}>
                <Play size={18} className="fill-white" />
                المرحلة ٢: مطاردة الطريق السريع • Play Stage 2
              </button>
            )}
            <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-2 gap-2">
              <button
                type="button"
                autoFocus={campaignChapter === 2}
                onClick={resetGame}
                className={`w-full min-h-[48px] px-4 py-2.5 [@media(max-height:450px)]:py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 border-emerald-300 text-white font-black text-sm sm:text-base flex items-center justify-center gap-2 ${CLASSIC_BTN}`}>
                <RotateCw size={18} />
                العب مجدداً • Play Again
              </button>
              <button
                type="button"
                onClick={handleQuitToMenu}
                className={`w-full min-h-[48px] px-4 py-2.5 [@media(max-height:450px)]:py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border-zinc-500 text-zinc-100 font-bold text-sm sm:text-base ${CLASSIC_BTN}`}>
                القائمة الرئيسية • Main Menu
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* ================================================================= */}
      {/* GAME OVER MODAL                                                    */}
      {/* ================================================================= */}
      {gameState.status === 'GAME_OVER' && (
        <MenuOverlay tone="danger" zIndex={45}>
          <div
            dir="rtl"
            className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#191216] border-2 border-red-600 rounded-xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
            <div className="flex flex-col items-center gap-0.5">
              <span className="[@media(max-height:450px)]:hidden text-[10px] font-black tracking-wider text-amber-300/80 uppercase">
                {getConfig('title')}
              </span>
              <h2 className="text-2xl sm:text-3xl [@media(max-height:450px)]:text-xl leading-tight font-black text-red-400 text-center">
                سقط الناجي! • Game Over
              </h2>
            </div>
            <p className="text-xs sm:text-base text-zinc-200 font-bold text-center">
              {activeCharSpec.nameAr} (Lv.{activeCharProg.level}) •{' '}
              {gameMode === 'campaign'
                ? campaignChapter === 2
                  ? 'الحملة • المرحلة ٢ (الطريق السريع)'
                  : `الحملة • المرحلة ١ (${hud.campaignStage}/3)`
                : `الموجة/Wave ${gameState.level}`}{' '}
              • النتيجة/Score: {gameState.score}
            </p>
            <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-2 gap-2">
              <button
                type="button"
                autoFocus
                onClick={initGame}
                className={`w-full min-h-[48px] px-4 py-2.5 [@media(max-height:450px)]:py-2 rounded-lg bg-red-700 hover:bg-red-600 border-red-400 text-white font-black text-sm sm:text-base flex items-center justify-center gap-2 ${CLASSIC_BTN}`}>
                <RotateCw size={18} />
                حاول مجدداً • Try Again
              </button>
              <button
                type="button"
                onClick={handleQuitToMenu}
                className={`w-full min-h-[48px] px-4 py-2.5 [@media(max-height:450px)]:py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border-zinc-500 text-zinc-100 font-bold text-sm sm:text-base ${CLASSIC_BTN}`}>
                القائمة الرئيسية • Main Menu
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}
    </div>
  );
}
