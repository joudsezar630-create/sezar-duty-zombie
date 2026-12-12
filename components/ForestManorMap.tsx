import React from "react";

interface ForestManorMapProps {
  intensity?: number;
  ambientColor?: string;
}

export function ForestManorMap({
  intensity = 1,
  ambientColor = "#ffffff",
}: ForestManorMapProps) {
  return (
    <group name="forest-manor-map" userData={{ intensity, ambientColor }}>
      <ambientLight intensity={intensity * 0.4} color={ambientColor} />
      <directionalLight position={[10, 20, 10]} intensity={intensity} />
    </group>
  );
}

export default ForestManorMap;
