import { useEffect, useState } from "react";

export type GameState = Record<string, unknown> | string;

export interface GameAudioController {
  play: (soundName?: string) => void;
  stop: (soundName?: string) => void;
  playSfx: (soundName?: string) => void;
  setMuted: (muted: boolean) => void;
  muted: boolean;
}

export const gameAudio: GameAudioController = {
  muted: false,
  play: () => {},
  stop: () => {},
  playSfx: () => {},
  setMuted(value: boolean) {
    this.muted = value;
  },
};

export function usePageVisibility(): boolean {
  const [isVisible, setIsVisible] = useState<boolean>(() => {
    if (typeof document === "undefined") return true;
    return !document.hidden;
  });

  useEffect(() => {
    if (typeof document === "undefined") return;
    const handleVisibilityChange = () => {
      setIsVisible(!document.hidden);
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return isVisible;
}
