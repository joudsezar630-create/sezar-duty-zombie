import React from "react";

interface CampaignTheaterMapProps {
  intensity?: number;
  ambientColor?: string;
}

export function CampaignTheaterMap({
  intensity = 1,
  ambientColor = "#ffffff",
}: CampaignTheaterMapProps) {
  return (
    <group name="campaign-theater-map" userData={{ intensity, ambientColor }}>
      <ambientLight intensity={intensity * 0.4} color={ambientColor} />
      <directionalLight position={[10, 20, 10]} intensity={intensity} />
    </group>
  );
}

export function CampaignTheaterEnvironment(props: Record<string, unknown>) {
  return <CampaignTheaterMap {...(props as CampaignTheaterMapProps)} />;
}

export default CampaignTheaterMap;
