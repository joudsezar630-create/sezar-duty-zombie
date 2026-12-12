import React from "react";

export type SisiCampaignCutsceneState = Record<string, unknown> | string | null;
export type ZombieAnimState = Record<string, unknown> | string | null;
export type CampaignSezarCutsceneAnimState = Record<string, unknown> | string | null;
export type GoofyCompanionAnimState = Record<string, unknown> | string | null;
export type ArmoryOrbitState = Record<string, unknown> | string | null;
export type BodyCamWeaponAnimState = Record<string, unknown> | string | null;

interface RagdollAndWeaponsProps {
  activeWeapon?: string;
  ragdollEnabled?: boolean;
}

export function RagdollAndWeapons({
  activeWeapon = "rifle",
  ragdollEnabled = true,
}: RagdollAndWeaponsProps) {
  return (
    <group
      name="ragdoll-and-weapons"
      userData={{ activeWeapon, ragdollEnabled }}
    >
      <mesh visible={false} />
    </group>
  );
}

export function ActiveGrenade3D(props: Record<string, unknown>) {
  return <group name="active-grenade-3d" userData={props} />;
}

export function AhmedRedUmbrella3D(props: Record<string, unknown>) {
  return <group name="ahmed-red-umbrella-3d" userData={props} />;
}

export function AllyCompanion3D(props: Record<string, unknown>) {
  return <group name="ally-companion-3d" userData={props} />;
}

export function ArmoryShowcase3D(props: Record<string, unknown>) {
  return <group name="armory-showcase-3d" userData={props} />;
}

export function ArticulatedRagdoll(props: Record<string, unknown>) {
  return <group name="articulated-ragdoll" userData={props} />;
}

export function BodyCamWeaponRig(props: Record<string, unknown>) {
  return <group name="bodycam-weapon-rig" userData={props} />;
}

export function CampaignSezarCutscene3D(props: Record<string, unknown>) {
  return <group name="campaign-sezar-cutscene-3d" userData={props} />;
}

export function DemonicBlackAura3D(props: Record<string, unknown>) {
  return <group name="demonic-black-aura-3d" userData={props} />;
}

export function DragonVisual(props: Record<string, unknown>) {
  return <group name="dragon-visual" userData={props} />;
}

export function GoofyCompanion3D(props: Record<string, unknown>) {
  return <group name="goofy-companion-3d" userData={props} />;
}

export function MechanicalExplosion3D(props: Record<string, unknown>) {
  return <group name="mechanical-explosion-3d" userData={props} />;
}

export function ShalbanYellowAuraFlight3D(props: Record<string, unknown>) {
  return <group name="shalban-yellow-aura-flight-3d" userData={props} />;
}

export function SpiderVisual(props: Record<string, unknown>) {
  return <group name="spider-visual" userData={props} />;
}

export function WrathShockwave3D(props: Record<string, unknown>) {
  return <group name="wrath-shockwave-3d" userData={props} />;
}

export function ZombieVisual(props: Record<string, unknown>) {
  return <group name="zombie-visual" userData={props} />;
}

export default RagdollAndWeapons;
