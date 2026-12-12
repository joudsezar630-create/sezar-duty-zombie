export interface BackgroundMusicOptions {
  volume?: number;
  loop?: boolean;
  track?: string;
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
