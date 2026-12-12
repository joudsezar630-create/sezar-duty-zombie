import { useCallback, useEffect, useState } from "react";

export type BaseGameState = Record<string, unknown> | string;
export type ConfigValues = Record<string, unknown>;
export type GameConfig = Record<string, unknown>;
export type HostPlaygroundBootState = Record<string, unknown>;
export type PlaygroundBootState = Record<string, unknown>;
export type PlaygroundResumeState = Record<string, unknown>;

export interface BooleanConfigEntry {
  key: string;
  label?: string;
  defaultValue?: boolean;
}

export interface NumberConfigEntry {
  key: string;
  label?: string;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
}

export interface ColorConfigEntry {
  key: string;
  label?: string;
  defaultValue?: string;
}

export interface SelectConfigEntry {
  key: string;
  label?: string;
  defaultValue?: string;
  options?: string[];
}

export interface Vector2ConfigEntry {
  key: string;
  label?: string;
  defaultValue?: { x: number; y: number };
}

export type ConfigEntry =
  | BooleanConfigEntry
  | NumberConfigEntry
  | ColorConfigEntry
  | SelectConfigEntry
  | Vector2ConfigEntry
  | Record<string, unknown>;

export interface UsePlaygroundResumeOptions {
  onResume?: (state?: PlaygroundResumeState) => void;
}

export interface PlaygroundRpcClient {
  call: (...args: unknown[]) => Promise<unknown>;
  send: (...args: unknown[]) => void;
  notify: (...args: unknown[]) => void;
}

export interface PlaygroundController {
  ready: boolean;
  data: Record<string, unknown>;
  config: ConfigValues;
  setConfig: React.Dispatch<React.SetStateAction<ConfigValues>>;
  bootState: PlaygroundBootState;
  locale: string;
  setData: (patch: Record<string, unknown>) => void;
}

export const userRpc: PlaygroundRpcClient = {
  call: async () => null,
  send: () => {},
  notify: () => {},
};

export function getPlaygroundBootState(): PlaygroundBootState {
  return {};
}

export function getPlaygroundLocale(): string {
  if (typeof navigator !== "undefined" && navigator.language) {
    return navigator.language;
  }
  return "en";
}

export function syncDocumentLocaleDirection(locale?: string): void {
  if (typeof document === "undefined") return;
  const lang = locale || getPlaygroundLocale();
  const isRtl = /^(ar|he|fa|ur)/i.test(lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = isRtl ? "rtl" : "ltr";
}

export function useRpc(
  _methodName?: string,
): PlaygroundRpcClient & { loading: boolean; error: unknown } {
  const call = useCallback(async (...args: unknown[]) => {
    return userRpc.call(...args);
  }, []);

  return {
    ...userRpc,
    call,
    loading: false,
    error: null,
  };
}

export function usePlayground(
  _options?: Record<string, unknown>,
): PlaygroundController {
  const [data, setDataState] = useState<Record<string, unknown>>({});
  const [config, setConfig] = useState<ConfigValues>({});
  const [bootState] = useState<PlaygroundBootState>(() => getPlaygroundBootState());
  const locale = getPlaygroundLocale();

  const setData = useCallback((patch: Record<string, unknown>) => {
    setDataState((prev) => ({ ...prev, ...patch }));
  }, []);

  return {
    ready: true,
    data,
    config,
    setConfig,
    bootState,
    locale,
    setData,
  };
}

export function usePlaygroundGameLifecycle(
  _options?: Record<string, unknown> | (() => void),
  _onStop?: () => void,
): void {}

export function usePlaygroundResume(
  options?: UsePlaygroundResumeOptions | (() => void),
): boolean {
  const [resumed, setResumed] = useState(false);

  useEffect(() => {
    const handler =
      typeof options === "function" ? options : options?.onResume;
    const onFocus = () => {
      setResumed(true);
      handler?.();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [options]);

  return resumed;
}

export default {
  userRpc,
  useRpc,
  usePlayground,
  usePlaygroundGameLifecycle,
  usePlaygroundResume,
  getPlaygroundBootState,
  getPlaygroundLocale,
  syncDocumentLocaleDirection,
};
