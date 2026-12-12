import { useEffect, useState } from "react";

export interface PlaygroundRpcClient {
  call: (...args: unknown[]) => Promise<unknown>;
  send: (...args: unknown[]) => void;
  notify: (...args: unknown[]) => void;
}

export const userRpc: PlaygroundRpcClient = {
  call: async () => null,
  send: () => {},
  notify: () => {},
};

export function usePlaygroundGameLifecycle(
  _options?: Record<string, unknown>,
): void {}

export function usePlaygroundResume(_callback?: () => void): boolean {
  const [resumed, setResumed] = useState(false);

  useEffect(() => {
    const onFocus = () => setResumed(true);
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  return resumed;
}

export default {
  userRpc,
  usePlaygroundGameLifecycle,
  usePlaygroundResume,
};
