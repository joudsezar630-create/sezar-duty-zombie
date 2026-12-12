import { useEffect, useState } from "react";

export type GameState = Record<string, unknown> | string;
export type MenuOverlay = Record<string, unknown> | string | null;
export type ZombieDeathAudioStatus = Record<string, unknown> | string | null;

export interface MusicTrack {
  id: string;
  title?: string;
  url?: string;
  loop?: boolean;
  volume?: number;
}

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

export function useIsMobile(breakpointPx = 768): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.innerWidth < breakpointPx;
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleResize = () => setIsMobile(window.innerWidth < breakpointPx);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [breakpointPx]);

  return isMobile;
}
