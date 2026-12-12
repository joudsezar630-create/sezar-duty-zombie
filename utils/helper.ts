import React, { useEffect, useState } from "react";

export type GamePhase = string;
export type GameState = Record<string, unknown> | string;
export type MenuOverlayState = Record<string, unknown> | string | null;
export type ZombieDeathAudioStatus = Record<string, unknown> | string | null;
export type InputAction = string;
export type MusicTrack = Record<string, unknown> | string;
export type OverlayTone = "dark" | "light" | "accent" | "danger" | string;

export interface Position {
  x: number;
  y: number;
  z?: number;
}

export interface PointerState {
  x: number;
  y: number;
  down: boolean;
  button?: number;
}

export interface InputSnapshot {
  keys?: Record<string, boolean>;
  pointer?: PointerState;
  [key: string]: unknown;
}

export interface Entity {
  id?: string | number;
  position?: Position;
  [key: string]: unknown;
}

export interface SpriteConfig {
  src?: string;
  width?: number;
  height?: number;
  [key: string]: unknown;
}

export interface MenuOverlayProps {
  visible?: boolean;
  title?: string;
  [key: string]: unknown;
}

export interface OverlayProps {
  visible?: boolean;
  tone?: OverlayTone;
  [key: string]: unknown;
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

export const MenuOverlay: React.FC<MenuOverlayProps> = () => {
  return null;
};

export const Overlay: React.FC<OverlayProps> = () => {
  return null;
};

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function createFixedStepper(step: number, min = 0, max = Infinity) {
  let current = clamp(min, min, max);
  const safeStep = Math.max(0.0001, Math.abs(step || 1));
  return {
    get value() {
      return current;
    },
    next() {
      current = clamp(current + safeStep, min, max);
      return current;
    },
    prev() {
      current = clamp(current - safeStep, min, max);
      return current;
    },
    reset(val = min) {
      current = clamp(val, min, max);
      return current;
    },
  };
}

export function drawAsset(
  ctx: CanvasRenderingContext2D | null | undefined,
  ..._args: unknown[]
): void {
  if (!ctx) return;
}

export function drawBackground(
  ctx: CanvasRenderingContext2D | null | undefined,
  width = 1280,
  height = 720,
  color = "#090d16",
): void {
  if (!ctx) return;
  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

export function formatTime(seconds: number): string {
  const total = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function prepareCanvas(
  canvas: HTMLCanvasElement | null | undefined,
  width = 1280,
  height = 720,
): CanvasRenderingContext2D | null {
  if (!canvas) return null;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  return canvas.getContext("2d");
}

export function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function useAssets<T = Record<string, unknown>>(): T {
  return {} as T;
}

export function useAutoFocus<T extends HTMLElement = HTMLElement>(
  ref: React.RefObject<T | null> | { current: T | null } | null | undefined,
  enabled = true,
): void {
  useEffect(() => {
    if (!enabled) return;
    ref?.current?.focus?.();
  }, [ref, enabled]);
}

export function useInput<T = unknown>(initialValue: T) {
  const [value, setValue] = useState<T>(initialValue);
  const reset = () => setValue(initialValue);
  return { value, setValue, onChange: setValue, reset };
}

export function useModalDialog(initialOpen = false) {
  const [isOpen, setIsOpen] = useState<boolean>(initialOpen);
  const open = () => setIsOpen(true);
  const close = () => setIsOpen(false);
  const toggle = () => setIsOpen((prev) => !prev);
  return { isOpen, setIsOpen, open, close, toggle };
}

export function useOverlayFocusNavigation(..._args: unknown[]) {
  return {
    focusedIndex: 0,
    setFocusedIndex: (_idx: number) => {},
    handleKeyDown: (_e: unknown) => {},
  };
}
