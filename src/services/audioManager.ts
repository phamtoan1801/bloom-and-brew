import type { TimeOfDay } from '../config/lightingPresets';
import type { SpatialZone } from '../data/types';
import type { MusicTrackId } from '../stores/useAudioStore';

export interface AudioBusVolumes {
  master?: number;
  bgm: number;
  ambient: number;
  sfx?: number;
  ui?: number;
}

export type AudioBusName = 'master' | 'bgm' | 'ambient' | 'sfx' | 'ui';
export type AudioMode = '2d' | '3d';

export const AUDIO_BUS_GAINS: Record<AudioBusName, number> = {
  master: 1.0,
  bgm: 0.82,
  ambient: 0.68,
  sfx: 0.95,
  ui: 0.78,
};

export const AUDIO_MODE_BOOST: Record<AudioMode, number> = {
  '2d': 1.0,
  '3d': 1.25,
};

export function computeBusGain(
  bus: AudioBusName,
  sliderValue: number,
  mode: AudioMode,
): number {
  const clamped = Math.max(0, Math.min(1, sliderValue));
  if (clamped === 0) return 0;
  const modeScale = bus === 'master' ? 1.0 : AUDIO_MODE_BOOST[mode];
  return Math.min(1.45, clamped * AUDIO_BUS_GAINS[bus] * modeScale);
}

/**
 * Studio-grade 5-bus Web Audio synthesizer for Bloom & Brew 3D:
 * - Buses: master (via DynamicsCompressor + algorithmic stereo room Convolver reverb), music, ambience, sfx, ui
 * - 3 Selectable Musical Sequencers: acoustic_morning, jazz_lofi, evening_waltz
 * - Zone-aware & Time-of-Day Spatial Ambience (indoor espresso/porcelain bed vs outdoor breeze/birds/bicycle bell)
 * - Event-driven SFX: doorway shop bell, surface footsteps (wood/stair/street), flower snip, espresso steam, celebration chime
 */
class BloomAudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbReturn: GainNode | null = null;

  private bgmGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private uiGain: GainNode | null = null;

  private indoorBedGain: GainNode | null = null;
  private outdoorBedGain: GainNode | null = null;
  private rainBedGain: GainNode | null = null;
  private indoorSource: AudioBufferSourceNode | null = null;
  private outdoorSource: AudioBufferSourceNode | null = null;
  private rainSource: AudioBufferSourceNode | null = null;

  private isPlaying = false;
  private audioMode: AudioMode = '2d';
  private timeOfDay: TimeOfDay = 'morning';
  private weather: 'clear' | 'petals' | 'rain' = 'petals';
  private zone: SpatialZone = 'floor1';
  private track: MusicTrackId = 'jazz_lofi';

  private musicInterval: number | null = null;
  private ambienceEventInterval: number | null = null;
  private stepTick = 0;

  private volumes = {
    master: 0.95,
    bgm: 0.78,
    ambient: 0.72,
    sfx: 0.88,
    ui: 0.78,
  };

  private cooldowns = new Map<string, number>();

  // Progression tables
  private readonly jazzChords: number[][] = [
    [293.66, 349.23, 440.0, 523.25, 659.25], // Dm9
    [196.0, 329.63, 392.0, 493.88, 659.25], // G13
    [261.63, 329.63, 392.0, 493.88, 587.33], // Cmaj9
    [220.0, 277.18, 349.23, 392.0, 523.25], // A7#5
  ];

  private readonly acousticArpeggios: number[][] = [
    [130.81, 261.63, 329.63, 392.0, 493.88, 392.0], // Cmaj7
    [110.0, 220.0, 261.63, 329.63, 392.0, 329.63], // Am7
    [87.31, 174.61, 261.63, 329.63, 440.0, 329.63], // Fmaj7
    [98.0, 196.0, 293.66, 392.0, 493.88, 392.0], // G6
  ];

  private readonly waltzChords: number[][] = [
    [261.63, 329.63, 392.0, 523.25], // C
    [220.0, 261.63, 329.63, 440.0], // Am
    [174.61, 220.0, 261.63, 349.23], // F
    [196.0, 246.94, 293.66, 392.0], // G
  ];

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) {
          this.ctx.suspend().catch(() => {});
        } else if (this.isPlaying) {
          this.ctx.resume().catch(() => {});
        }
      });
    }
  }

  private canTrigger(key: string, minIntervalMs: number): boolean {
    const now = performance.now();
    const last = this.cooldowns.get(key) ?? 0;
    if (now - last < minIntervalMs) return false;
    this.cooldowns.set(key, now);
    return true;
  }

  private createWarmImpulse(ctx: AudioContext): AudioBuffer {
    const duration = 1.45;
    const length = Math.floor(ctx.sampleRate * duration);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const decay = Math.pow(1 - i / length, 2.4);
        const white = (Math.random() * 2 - 1) * decay;
        lp = lp * 0.72 + white * 0.28;
        data[i] = lp * 0.45;
      }
    }
    return impulse;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      this.compressor = ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -10;
      this.compressor.knee.value = 12;
      this.compressor.ratio.value = 6;
      this.compressor.attack.value = 0.008;
      this.compressor.release.value = 0.2;

      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = computeBusGain('master', this.volumes.master, this.audioMode);
      this.masterGain.connect(this.compressor);
      this.compressor.connect(ctx.destination);

      this.reverbNode = ctx.createConvolver();
      this.reverbNode.buffer = this.createWarmImpulse(ctx);
      this.reverbReturn = ctx.createGain();
      this.reverbReturn.gain.value = 0.3;
      this.reverbNode.connect(this.reverbReturn);
      this.reverbReturn.connect(this.masterGain);

      this.bgmGain = ctx.createGain();
      this.bgmGain.gain.value = computeBusGain('bgm', this.volumes.bgm, this.audioMode);
      this.bgmGain.connect(this.masterGain);
      this.bgmGain.connect(this.reverbNode);

      this.ambientGain = ctx.createGain();
      this.ambientGain.gain.value = computeBusGain('ambient', this.volumes.ambient, this.audioMode);
      this.ambientGain.connect(this.masterGain);

      this.sfxGain = ctx.createGain();
      this.sfxGain.gain.value = computeBusGain('sfx', this.volumes.sfx, this.audioMode);
      this.sfxGain.connect(this.masterGain);
      this.sfxGain.connect(this.reverbNode);

      this.uiGain = ctx.createGain();
      this.uiGain.gain.value = computeBusGain('ui', this.volumes.ui, this.audioMode);
      this.uiGain.connect(this.masterGain);
    }
    return this.ctx;
  }

  public start(bgmVol = 0.78, ambientVol = 0.72, masterVol = 0.95, sfxVol = 0.88, uiVol = 0.78): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    this.setAllVolumes({
      master: masterVol,
      bgm: bgmVol,
      ambient: ambientVol,
      sfx: sfxVol,
      ui: uiVol,
    });
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.stepTick = 0;

    this.startMusicLoop();
    this.startSpatialAmbience();
    this.startOrganicEvents();
  }

  public stop(): void {
    this.isPlaying = false;
    this.stopMusicLoop();
    if (this.ambienceEventInterval !== null) {
      window.clearInterval(this.ambienceEventInterval);
      this.ambienceEventInterval = null;
    }
    for (const src of [this.indoorSource, this.outdoorSource, this.rainSource]) {
      if (src) {
        try {
          src.stop();
          src.disconnect();
        } catch {
          // ignore
        }
      }
    }
    this.indoorSource = null;
    this.outdoorSource = null;
    this.rainSource = null;
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  public setTimeOfDay(time: TimeOfDay): void {
    this.timeOfDay = time;
    this.updateSpatialMix();
  }

  public setWeather(weather: 'clear' | 'petals' | 'rain'): void {
    this.weather = weather;
    this.updateSpatialMix();
  }

  public setZone(zone: SpatialZone): void {
    if (this.zone === zone) return;
    this.zone = zone;
    this.updateSpatialMix();
  }

  public setMusicTrack(track: MusicTrackId): void {
    if (this.track === track) return;
    this.track = track;
    if (this.isPlaying) {
      this.stopMusicLoop();
      this.stepTick = 0;
      this.startMusicLoop();
    }
  }

  public setVolumes(bgmVol: number, ambientVol: number): void {
    this.setAllVolumes({ bgm: bgmVol, ambient: ambientVol });
  }

  public setAudioMode(mode: AudioMode): void {
    if (this.audioMode === mode) return;
    this.audioMode = mode;
    this.setAllVolumes({});
  }

  public setAllVolumes(vols: Partial<AudioBusVolumes>): void {
    if (vols.master !== undefined) this.volumes.master = vols.master;
    if (vols.bgm !== undefined) this.volumes.bgm = vols.bgm;
    if (vols.ambient !== undefined) this.volumes.ambient = vols.ambient;
    if (vols.sfx !== undefined) this.volumes.sfx = vols.sfx;
    if (vols.ui !== undefined) this.volumes.ui = vols.ui;

    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.masterGain?.gain.setTargetAtTime(computeBusGain('master', this.volumes.master, this.audioMode), t, 0.1);
    this.bgmGain?.gain.setTargetAtTime(computeBusGain('bgm', this.volumes.bgm, this.audioMode), t, 0.12);
    this.ambientGain?.gain.setTargetAtTime(computeBusGain('ambient', this.volumes.ambient, this.audioMode), t, 0.12);
    this.sfxGain?.gain.setTargetAtTime(computeBusGain('sfx', this.volumes.sfx, this.audioMode), t, 0.08);
    this.uiGain?.gain.setTargetAtTime(computeBusGain('ui', this.volumes.ui, this.audioMode), t, 0.08);
  }

  // ==================== MUSICAL SEQUENCER ====================
  private stopMusicLoop(): void {
    if (this.musicInterval !== null) {
      window.clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }

  private startMusicLoop(): void {
    this.stopMusicLoop();
    const tickMs = this.track === 'jazz_lofi' ? 680 : this.track === 'acoustic_morning' ? 460 : 540;
    this.tickMusic();
    this.musicInterval = window.setInterval(() => this.tickMusic(), tickMs);
  }

  private tickMusic(): void {
    if (!this.isPlaying || !this.ctx || !this.bgmGain) return;

    if (this.track === 'jazz_lofi') {
      const beat = this.stepTick % 8;
      if (beat === 0) {
        const chordIdx = Math.floor(this.stepTick / 8) % this.jazzChords.length;
        this.playRhodesChord(this.jazzChords[chordIdx], 4.8);
      }
      // Gentle lofi brushed percussion
      this.playBrushTick(beat % 2 === 0 ? 0.075 : 0.045);
      if (beat === 4) this.playSoftKick();
    } else if (this.track === 'acoustic_morning') {
      const bar = Math.floor(this.stepTick / 6) % this.acousticArpeggios.length;
      const noteIdx = this.stepTick % 6;
      const freq = this.acousticArpeggios[bar][noteIdx];
      this.playPluckedGuitar(freq, noteIdx === 0 ? 0.26 : 0.18);
    } else {
      // evening_waltz (3/4 feel)
      const beat = this.stepTick % 6;
      const chordIdx = Math.floor(this.stepTick / 6) % this.waltzChords.length;
      const chord = this.waltzChords[chordIdx];
      if (beat === 0) {
        this.playWarmStringPad(chord, 3.1);
        this.playCelestaNote(chord[3], 0.22);
      } else if (beat === 2 || beat === 4) {
        this.playCelestaNote(chord[(beat / 2) % chord.length] * 1.5, 0.16);
      }
    }

    this.stepTick++;
  }

  private playRhodesChord(freqs: number[], duration: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const now = this.ctx.currentTime;
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.bgmGain) return;
      const osc = this.ctx.createOscillator();
      const mod = this.ctx.createOscillator();
      const modGain = this.ctx.createGain();
      const env = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.045);

      // Subtle tine bell overtone
      mod.type = 'sine';
      mod.frequency.setValueAtTime(f * 3, now + idx * 0.045);
      modGain.gain.setValueAtTime(f * 0.18, now + idx * 0.045);
      modGain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.045 + 0.35);

      env.gain.setValueAtTime(0.0001, now + idx * 0.045);
      env.gain.linearRampToValueAtTime(0.24 / freqs.length, now + idx * 0.045 + 0.06);
      env.gain.exponentialRampToValueAtTime(0.0006, now + duration);

      mod.connect(modGain).connect(osc.frequency);
      osc.connect(env).connect(this.bgmGain);
      osc.start(now + idx * 0.045);
      mod.start(now + idx * 0.045);
      osc.stop(now + duration + 0.1);
      mod.stop(now + duration + 0.1);
    });
  }

  private playPluckedGuitar(freq: number, level: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.frequency.exponentialRampToValueAtTime(480, now + 0.9);

    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(level, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0008, now + 1.45);

    osc.connect(filter).connect(env).connect(this.bgmGain);
    osc.start(now);
    osc.stop(now + 1.5);
  }

  private playWarmStringPad(freqs: number[], duration: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const now = this.ctx.currentTime;
    freqs.slice(0, 3).forEach((f) => {
      if (!this.ctx || !this.bgmGain) return;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const env = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(650, now);
      env.gain.setValueAtTime(0.0005, now);
      env.gain.linearRampToValueAtTime(0.065, now + 0.65);
      env.gain.exponentialRampToValueAtTime(0.0005, now + duration);
      osc.connect(filter).connect(env).connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + duration + 0.08);
    });
  }

  private playCelestaNote(freq: number, level: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(level, now + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0006, now + 1.25);
    osc.connect(env).connect(this.bgmGain);
    osc.start(now);
    osc.stop(now + 1.3);
  }

  private playBrushTick(level: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.045);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 5200;
    const env = this.ctx.createGain();
    env.gain.value = level;
    src.connect(filter).connect(env).connect(this.bgmGain);
    src.start(now);
  }

  private playSoftKick(): void {
    if (!this.ctx || !this.bgmGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.14);
    env.gain.setValueAtTime(0.18, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(env).connect(this.bgmGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  // ==================== SPATIAL AMBIENCE ====================
  private startSpatialAmbience(): void {
    if (!this.ctx || !this.ambientGain || this.indoorSource) return;

    const createNoiseLoop = (cutoffHz: number, type: BiquadFilterType, gainVal: number) => {
      if (!this.ctx || !this.ambientGain) return { source: null, gain: null };
      const bufSize = this.ctx.sampleRate * 3;
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufSize; i++) {
        const w = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.025 * w) / 1.025;
        lastOut = data[i];
        data[i] *= 1.8;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = cutoffHz;

      const gain = this.ctx.createGain();
      gain.gain.value = gainVal;

      src.connect(filter).connect(gain).connect(this.ambientGain);
      src.start();
      return { source: src, gain };
    };

    const indoor = createNoiseLoop(440, 'lowpass', 0.7);
    const outdoor = createNoiseLoop(900, 'bandpass', 0.15);
    const rain = createNoiseLoop(1350, 'bandpass', 0.0);
    this.indoorSource = indoor.source;
    this.indoorBedGain = indoor.gain;
    this.outdoorSource = outdoor.source;
    this.outdoorBedGain = outdoor.gain;
    this.rainSource = rain.source;
    this.rainBedGain = rain.gain;
    this.updateSpatialMix();
  }

  private updateSpatialMix(): void {
    if (!this.ctx || !this.indoorBedGain || !this.outdoorBedGain) return;
    const t = this.ctx.currentTime;
    const isOutdoor = this.zone === 'street' || this.zone === 'balcony';
    this.indoorBedGain.gain.setTargetAtTime(isOutdoor ? 0.18 : 0.78, t, 0.35);
    this.outdoorBedGain.gain.setTargetAtTime(isOutdoor ? 0.72 : 0.16, t, 0.35);
    this.rainBedGain?.gain.setTargetAtTime(
      this.weather === 'rain' ? (isOutdoor ? 0.42 : 0.14) : 0.0,
      t,
      0.35,
    );
  }

  private startOrganicEvents(): void {
    if (this.ambienceEventInterval !== null) window.clearInterval(this.ambienceEventInterval);
    this.ambienceEventInterval = window.setInterval(() => {
      if (!this.isPlaying) return;
      const roll = Math.random();
      if ((this.timeOfDay === 'morning' || this.zone === 'street' || this.zone === 'balcony') && roll < 0.42) {
        this.playBirdChirp();
      } else if (this.zone === 'floor1' && roll >= 0.42 && roll < 0.65) {
        this.playEspressoSteamBurst();
      } else if (this.zone === 'floor2' && roll >= 0.42 && roll < 0.68) {
        this.playPorcelainClink();
      } else if (this.zone === 'street' && roll >= 0.78) {
        this.playBicycleBell();
      } else if (this.timeOfDay === 'evening' && roll >= 0.68) {
        this.playEveningCricket();
      }
    }, 3200);
  }

  private playBirdChirp(): void {
    if (!this.ctx || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const baseFreq = 2250 + Math.random() * 650;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.24, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.94, now + 0.16);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    osc.connect(gain).connect(this.ambientGain);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  private playEveningCricket(): void {
    if (!this.ctx || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.08;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(4150, t);
      gain.gain.setValueAtTime(0.0005, t);
      gain.gain.linearRampToValueAtTime(0.025, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0005, t + 0.06);
      osc.connect(gain).connect(this.ambientGain);
      osc.start(t);
      osc.stop(t + 0.07);
    }
  }

  private playEspressoSteamBurst(): void {
    if (!this.ctx || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.55);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 3400;
    filter.Q.value = 1.2;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.14;
    src.connect(filter).connect(gain).connect(this.ambientGain);
    src.start(now);
  }

  private playPorcelainClink(): void {
    if (!this.ctx || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2850 + Math.random() * 350, now);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.18);
    osc.connect(gain).connect(this.ambientGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  private playBicycleBell(): void {
    if (!this.ctx || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    [0, 0.14].forEach((offset) => {
      if (!this.ctx || !this.ambientGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1960, now + offset);
      gain.gain.setValueAtTime(0.11, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + offset + 0.22);
      osc.connect(gain).connect(this.ambientGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.24);
    });
  }

  // ==================== EVENT-DRIVEN SFX & UI ====================
  public playUiHover(): void {
    if (!this.isPlaying || !this.canTrigger('hover', 95)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.uiGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(740, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.03);
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.045);
    osc.connect(gain).connect(this.uiGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playClickPop(): void {
    if (!this.isPlaying || !this.canTrigger('click', 45)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.uiGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(580, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.055);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(gain).connect(this.uiGain);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  public playPanelToggle(open: boolean): void {
    if (!this.isPlaying || !this.canTrigger('panel', 90)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.uiGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(open ? 380 : 540, now);
    osc.frequency.exponentialRampToValueAtTime(open ? 620 : 340, now + 0.11);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain).connect(this.uiGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playDoorBell(): void {
    if (!this.isPlaying || !this.canTrigger('doorbell', 1800)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const notes = [1046.5, 1318.5, 1567.98]; // C6 - E6 - G6 warm brass wind-chime
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.09);
      gain.gain.setValueAtTime(0.26, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.09 + 0.65);
      osc.connect(gain).connect(this.sfxGain!);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.7);
    });
  }

  public playFootstep(surface: 'wood' | 'stair' | 'street'): void {
    if (!this.isPlaying || !this.canTrigger('step', 220)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = surface === 'street' ? 'triangle' : 'sine';
    const baseFreq = surface === 'wood' ? 145 : surface === 'stair' ? 175 : 115;
    osc.frequency.setValueAtTime(baseFreq + Math.random() * 18, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.065);
    gain.gain.setValueAtTime(surface === 'stair' ? 0.2 : 0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.08);
    osc.connect(gain).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playFlowerSnip(): void {
    if (!this.isPlaying || !this.canTrigger('snip', 60)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    // Crisp metallic florist shears snip + bright leaf rustle
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.045);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playStemRemove(): void {
    if (!this.isPlaying || !this.canTrigger('stemRem', 60)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.08);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playCoffeeOrder(): void {
    if (!this.isPlaying || !this.canTrigger('order', 400)) return;
    this.playEspressoSteamBurst();
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.18);
    gain.gain.setValueAtTime(0.1, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(gain).connect(this.sfxGain);
    osc.start(now + 0.08);
    osc.stop(now + 0.38);
  }

  public playFloorSwitch(up: boolean): void {
    if (!this.isPlaying || !this.canTrigger('floorSwitch', 180)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const notes = up ? [523.25, 659.25] : [659.25, 523.25];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.08);
      gain.gain.setValueAtTime(0.2, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.25);
      osc.connect(gain).connect(this.sfxGain!);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.28);
    });
  }

  public playCelebrationChime(): void {
    if (!this.isPlaying || !this.canTrigger('celebrate', 600)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.085);
      gain.gain.setValueAtTime(0.24, now + idx * 0.085);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.085 + 0.8);
      osc.connect(gain).connect(this.sfxGain!);
      osc.start(now + idx * 0.085);
      osc.stop(now + idx * 0.085 + 0.85);
    });
  }

  public playCatMeow(): void {
    if (!this.isPlaying || !this.canTrigger('catMeow', 600)) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(430, now + 0.42);

    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(1080, now);
    harmonic.frequency.exponentialRampToValueAtTime(1480, now + 0.14);
    harmonic.frequency.exponentialRampToValueAtTime(860, now + 0.42);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1150, now);
    filter.Q.value = 1.8;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

    osc.connect(filter);
    harmonic.connect(filter);
    filter.connect(gain).connect(this.sfxGain);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 0.46);
    harmonic.stop(now + 0.46);
  }
}

export const audioManager = new BloomAudioManager();
