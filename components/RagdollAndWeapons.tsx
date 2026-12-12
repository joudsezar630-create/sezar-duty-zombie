import React from "react";

export type SisiCampaignCutsceneState = Record<string, unknown> | string | null;
export type ZombieAnimState = Record<string, unknown> | string | null;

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

export function ShalbanYellowAuraFlight3D(props: Record<string, unknown>) {
  return <group name="shalban-yellow-aura-flight-3d" userData={props} />;
}

export function SpiderVisual(props: Record<string, unknown>) {
  return <group name="spider-visual" userData={props} />;
}

export function WrathShockwave3D(props: Record<string, unknown>) {
  return <group name="wrath-shockwave-3d" userData={props} />;
}

export default RagdollAndWeapons;
