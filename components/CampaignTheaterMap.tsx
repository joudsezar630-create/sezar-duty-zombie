import React from "react";

interface CampaignTheaterMapProps {
  onSelectMission?: (missionId: string) => void;
  onClose?: () => void;
}

export function CampaignTheaterMap({
  onSelectMission,
  onClose,
}: CampaignTheaterMapProps) {
  return (
    <div className="p-4 text-white">
      <div className="flex items-center justify-between mb-3">
        <h2>Campaign Theater Map</h2>
        {onClose && (
          <button type="button" onClick={onClose}>
            Close
          </button>
        )}
      </div>
      {onSelectMission && (
        <button type="button" onClick={() => onSelectMission("sector-1")}>
          Deploy Sector 1
        </button>
      )}
    </div>
  );
}

export default CampaignTheaterMap;
