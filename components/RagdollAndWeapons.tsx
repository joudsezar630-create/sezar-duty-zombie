import React from "react";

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

export default RagdollAndWeapons;
