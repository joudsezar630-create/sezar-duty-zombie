export interface BackgroundMusicOptions {
  volume?: number;
  loop?: boolean;
  track?: string;
}

export interface SeamlessLoopResult {
  buffer: AudioBuffer;
  startSec?: number;
  endSec?: number;
}

export class BackgroundMusic {
  public volume: number;
  public loop: boolean;
  public track: string;
  public isPlaying = false;

  constructor(options: BackgroundMusicOptions = {}) {
    this.volume = options.volume ?? 0.5;
    this.loop = options.loop ?? true;
    this.track = options.track ?? "default";
  }

  play(track?: string): void {
    if (track) {
      this.track = track;
    }
    this.isPlaying = true;
  }

  pause(): void {
    this.isPlaying = false;
  }

  stop(): void {
    this.isPlaying = false;
  }

  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
  }
}

export function playBackgroundMusic(track?: string): void {
  backgroundMusic.play(track);
}

export function stopBackgroundMusic(): void {
  backgroundMusic.stop();
}

export const backgroundMusic = new BackgroundMusic();
export default BackgroundMusic;

export function createSeamlessLoopBuffer(
  audioContext: AudioContext,
  buffer: AudioBuffer,
  crossfadeSec = 0.05,
): AudioBuffer {
  try {
    const length = buffer.length;
    const channels = buffer.numberOfChannels;
    const sampleRate = buffer.sampleRate;
    const out = audioContext.createBuffer(channels, length, sampleRate);
    const fadeSamples = Math.max(
      0,
      Math.min(Math.floor(length / 4), Math.floor(crossfadeSec * sampleRate)),
    );

    for (let ch = 0; ch < channels; ch++) {
      const src = buffer.getChannelData(ch);
      const dst = out.getChannelData(ch);
      dst.set(src);

      for (let i = 0; i < fadeSamples; i++) {
        const t = i / Math.max(1, fadeSamples);
        const tailIdx = length - fadeSamples + i;
        dst[tailIdx] = src[tailIdx] * (1 - t) + src[i] * t;
      }
    }
    return out;
  } catch {
    return buffer;
  }
}

export interface AudioBoundaries {
  startSec: number;
  endSec: number;
}

export interface BackgroundMusicProps {
  src?: string;
  volume?: number;
  loop?: boolean;
}

export function scanAudioBoundaries(
  buffer: AudioBuffer,
  threshold = 0.01,
): AudioBoundaries {
  try {
    const length = buffer.length;
    const sampleRate = buffer.sampleRate || 44100;
    const data = buffer.numberOfChannels > 0 ? buffer.getChannelData(0) : null;
    if (!data || length === 0) {
      return { startSec: 0, endSec: buffer.duration || 0 };
    }

    let startIdx = 0;
    while (startIdx < length && Math.abs(data[startIdx]) < threshold) {
      startIdx++;
    }

    let endIdx = length - 1;
    while (endIdx > startIdx && Math.abs(data[endIdx]) < threshold) {
      endIdx--;
    }

    return {
      startSec: startIdx / sampleRate,
      endSec: (endIdx + 1) / sampleRate,
    };
  } catch {
    return { startSec: 0, endSec: buffer.duration || 0 };
  }
}
