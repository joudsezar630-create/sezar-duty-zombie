import React from "react";

interface EnvironmentMapProps {
  intensity?: number;
  ambientColor?: string;
}

export function EnvironmentMap({
  intensity = 1,
  ambientColor = "#ffffff",
}: EnvironmentMapProps) {
  return (
    <group name="environment-map" userData={{ intensity, ambientColor }}>
      <ambientLight intensity={intensity * 0.4} color={ambientColor} />
      <directionalLight position={[10, 20, 10]} intensity={intensity} />
    </group>
  );
}

export default EnvironmentMap;
