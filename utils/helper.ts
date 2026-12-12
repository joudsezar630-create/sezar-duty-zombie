export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function randomRange(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

export function playSound(_name?: string): void {
  // Placeholder helper for offline build compatibility
}

export function formatNumber(num: number): string {
  return num.toLocaleString("en-US");
}

export default {
  cn,
  clamp,
  randomRange,
  playSound,
  formatNumber,
};
