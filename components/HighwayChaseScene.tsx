import React from "react";

interface HighwayChaseSceneProps {
  speed?: number;
  onExit?: () => void;
}

export function HighwayChaseScene({
  speed = 1,
  onExit,
}: HighwayChaseSceneProps) {
  return (
    <group name="highway-chase-scene" userData={{ speed }}>
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 25, 10]} intensity={1.2} />
      {onExit && <mesh visible={false} userData={{ onExit }} />}
    </group>
  );
}

export default HighwayChaseScene;
