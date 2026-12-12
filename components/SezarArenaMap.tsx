import React from "react";

interface SezarArenaMapProps {
  intensity?: number;
  ambientColor?: string;
}

export function SezarArenaMap({
  intensity = 1,
  ambientColor = "#ffffff",
}: SezarArenaMapProps) {
  return (
    <group name="sezar-arena-map" userData={{ intensity, ambientColor }}>
      <ambientLight intensity={intensity * 0.4} color={ambientColor} />
      <directionalLight position={[10, 20, 10]} intensity={intensity} />
    </group>
  );
}

export function SezarArenaEnvironment(props: Record<string, unknown>) {
  return <SezarArenaMap {...(props as SezarArenaMapProps)} />;
}

export default SezarArenaMap;
