/**
 * Upbeat Anime RPG Music & Layered SFX Engine
 * 4 warm musical chord-progression loops with 400ms crossfades & AudioBuffer SFX!
 */

export type MusicTrack = 'hub' | 'battle' | 'boss' | 'sanctuary';

interface TrackConfig {
  bpm: number;
  chords: number[][]; // MIDI notes
  melody: number[];
  bass: number[];
  wave: OscillatorType;
}

const TRACKS: Record<MusicTrack, TrackConfig> = {
  hub: {
    bpm: 120,
    chords: [
      [60, 64, 67, 71], // Cmaj7
      [57, 60, 64, 67], // Am7
      [53, 57, 60, 64], // Fmaj7
      [55, 59, 62, 67], // G7
    ],
    melody: [72, 76, 79, 76, 74, 72, 71, 69, 67, 72, 74, 76, 79, 81, 79, 74],
    bass: [48, 48, 45, 45, 41, 41, 43, 43],
    wave: 'triangle',
  },
  battle: {
    bpm: 144,
    chords: [
      [57, 60, 64, 67], // Am7
      [53, 57, 60, 64], // Fmaj7
      [60, 64, 67, 71], // Cmaj7
      [55, 59, 62, 67], // G
    ],
    melody: [69, 72, 76, 79, 76, 72, 74, 72, 71, 67, 72, 76, 79, 83, 81, 76],
    bass: [45, 45, 41, 41, 48, 48, 43, 43],
    wave: 'sawtooth',
  },
  boss: {
    bpm: 156,
    chords: [
      [50, 53, 57, 60], // Dm7
      [55, 58, 62, 65], // Gm7
      [58, 62, 65, 69], // Bbmaj7
      [57, 61, 64, 67], // A7
    ],
    melody: [74, 77, 81, 77, 79, 74, 77, 72, 74, 79, 81, 82, 81, 79, 76, 73],
    bass: [38, 38, 43, 43, 46, 46, 45, 45],
    wave: 'sawtooth',
  },
  sanctuary: {
    bpm: 96,
    chords: [
      [65, 69, 72, 76], // Fmaj7
      [64, 67, 71, 74], // Em7
      [62, 65, 69, 72], // Dm7
      [60, 64, 67, 71], // Cmaj7
    ],
    melody: [77, 76, 72, 69, 72, 74, 76, 79, 76, 74, 72, 69, 67, 72, 74, 72],
    bass: [41, 41, 40, 40, 38, 38, 48, 48],
    wave: 'sine',
  },
};

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class MusicManager {
  private ctx: AudioContext | null = null;
  private musicMaster: GainNode | null = null;
  private sfxMaster: GainNode | null = null;
  private currentTrack: MusicTrack | null = null;
  private currentGain: GainNode | null = null;
  private stepTimer: number | null = null;
  private stepIndex = 0;
  private musicVol = 0.45;
  private sfxVol = 0.72;
  private muted = false;
  private buffers = new Map<string, AudioBuffer>();

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.musicMaster = this.ctx.createGain();
      this.sfxMaster = this.ctx.createGain();
      this.musicMaster.gain.value = this.muted ? 0 : this.musicVol;
      this.sfxMaster.gain.value = this.muted ? 0 : this.sfxVol;
      this.musicMaster.connect(this.ctx.destination);
      this.sfxMaster.connect(this.ctx.destination);
      this.bakeSfxBuffers();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setVolumes(music: number, sfx: number, muted: boolean): void {
    this.musicVol = Math.max(0, Math.min(1, music));
    this.sfxVol = Math.max(0, Math.min(1, sfx));
    this.muted = muted;
    if (this.ctx && this.musicMaster && this.sfxMaster) {
      const t = this.ctx.currentTime;
      this.musicMaster.gain.setTargetAtTime(muted ? 0 : this.musicVol, t, 0.06);
      this.sfxMaster.gain.setTargetAtTime(muted ? 0 : this.sfxVol, t, 0.04);
    }
  }

  public playTrack(track: MusicTrack): void {
    if (this.currentTrack === track && this.stepTimer !== null) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.musicMaster) return;

    // 400ms smooth crossfade out on previous track gain
    if (this.currentGain) {
      const oldGain = this.currentGain;
      const t = ctx.currentTime;
      oldGain.gain.setValueAtTime(oldGain.gain.value, t);
      oldGain.gain.linearRampToValueAtTime(0, t + 0.4);
      window.setTimeout(() => {
        try { oldGain.disconnect(); } catch { /* noop */ }
      }, 460);
    }
    if (this.stepTimer !== null) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }

    const nextGain = ctx.createGain();
    nextGain.gain.setValueAtTime(0, ctx.currentTime);
    nextGain.gain.linearRampToValueAtTime(0.32, ctx.currentTime + 0.4);
    nextGain.connect(this.musicMaster);

    this.currentGain = nextGain;
    this.currentTrack = track;
    this.stepIndex = 0;

    const cfg = TRACKS[track];
    const stepMs = Math.round((60 / cfg.bpm) * 500); // eighth notes

    const tick = () => {
      if (!this.ctx || this.currentGain !== nextGain || this.muted) return;
      const now = this.ctx.currentTime;
      const idx = this.stepIndex++;
      const chordIdx = Math.floor(idx / 4) % cfg.chords.length;

      // Warm pad chord on beat 0 of every bar
      if (idx % 4 === 0) {
        for (const midi of cfg.chords[chordIdx]) {
          const osc = this.ctx.createOscillator();
          const filter = this.ctx.createBiquadFilter();
          const g = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.value = midiToHz(midi);
          filter.type = 'lowpass';
          filter.frequency.value = track === 'boss' ? 1400 : 1900;
          g.gain.setValueAtTime(0.001, now);
          g.gain.linearRampToValueAtTime(0.08, now + 0.05);
          g.gain.exponentialRampToValueAtTime(0.001, now + stepMs * 0.0038);
          osc.connect(filter).connect(g).connect(nextGain);
          osc.start(now);
          osc.stop(now + stepMs * 0.004);
        }
      }

      // Bouncy bassline on even steps
      if (idx % 2 === 0) {
        const bMidi = cfg.bass[Math.floor(idx / 2) % cfg.bass.length];
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = midiToHz(bMidi);
        g.gain.setValueAtTime(0.18, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + stepMs * 0.0017);
        osc.connect(g).connect(nextGain);
        osc.start(now);
        osc.stop(now + stepMs * 0.0018);
      }

      // Bright bell/marimba lead melody
      const mMidi = cfg.melody[idx % cfg.melody.length];
      const lead = this.ctx.createOscillator();
      const lFilter = this.ctx.createBiquadFilter();
      const lg = this.ctx.createGain();
      lead.type = cfg.wave;
      lead.frequency.value = midiToHz(mMidi);
      lFilter.type = 'lowpass';
      lFilter.frequency.value = track === 'sanctuary' ? 1500 : 2800;
      lg.gain.setValueAtTime(0.001, now);
      lg.gain.linearRampToValueAtTime(track === 'boss' ? 0.08 : 0.11, now + 0.012);
      lg.gain.exponentialRampToValueAtTime(0.001, now + stepMs * 0.0015);
      lead.connect(lFilter).connect(lg).connect(nextGain);
      lead.start(now);
      lead.stop(now + stepMs * 0.0016);

      // Subtle soft hi-hat pulse on energetic tracks
      if (track !== 'sanctuary' && idx % 2 === 1) {
        const src = this.buffers.get('ui_tick');
        if (src) {
          const s = this.ctx.createBufferSource();
          s.buffer = src;
          const hg = this.ctx.createGain();
          hg.gain.value = 0.06;
          s.connect(hg).connect(nextGain);
          s.start(now);
        }
      }
    };

    tick();
    this.stepTimer = window.setInterval(tick, stepMs);
  }

  /** Bake punchy multi-layered AudioBuffers for low-latency crisp SFX */
  private bakeSfxBuffers(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const sr = ctx.sampleRate;

    const bake = (name: string, duration: number, fn: (t: number, i: number) => number) => {
      const len = Math.floor(sr * duration);
      const buf = ctx.createBuffer(1, len, sr);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = Math.max(-1, Math.min(1, fn(i / sr, i)));
      }
      this.buffers.set(name, buf);
    };

    bake('ui_snap', 0.07, (t) => Math.sin(2 * Math.PI * (520 + t * 2400) * t) * Math.exp(-t * 46) * 0.5);
    bake('ui_tick', 0.03, (t) => (Math.random() * 2 - 1) * Math.exp(-t * 140) * 0.45);
    bake('stretch', 0.14, (t) => Math.sin(2 * Math.PI * (240 + t * 480) * t) * Math.sin(Math.PI * (t / 0.14)) * 0.25);
    bake('launch', 0.26, (t) => {
      const env = Math.sin(Math.PI * (t / 0.26));
      return (Math.sin(2 * Math.PI * (220 + t * 920) * t) * 0.55 + (Math.random() * 2 - 1) * 0.3) * env * 0.65;
    });
    bake('bounce', 0.12, (t) => (Math.sin(2 * Math.PI * (420 - t * 900) * t) * 0.7 + Math.sin(2 * Math.PI * 880 * t) * 0.25) * Math.exp(-t * 28) * 0.55);
    bake('bump', 0.22, (t) => (Math.sin(2 * Math.PI * 523.25 * t) * 0.45 + Math.sin(2 * Math.PI * 659.25 * t) * 0.35 + Math.sin(2 * Math.PI * 783.99 * t) * 0.25) * Math.exp(-t * 14) * 0.6);
    bake('laser', 0.36, (t) => {
      const env = Math.exp(-t * 5.2);
      return (Math.sin(2 * Math.PI * (680 - t * 420) * t) * 0.5 + Math.sin(2 * Math.PI * 1360 * t) * 0.22 + (Math.random() * 2 - 1) * 0.22) * env * 0.55;
    });
    bake('saw', 0.24, (t) => Math.sign(Math.sin(2 * Math.PI * (190 + t * 180) * t)) * 0.18 * Math.exp(-t * 8));
    bake('crit', 0.28, (t) => (Math.sin(2 * Math.PI * (960 - t * 1200) * t) * 0.5 + (Math.random() * 2 - 1) * 0.45) * Math.exp(-t * 11) * 0.7);
    bake('cutin', 0.42, (t) => {
      const env = t < 0.08 ? t / 0.08 : Math.exp(-(t - 0.08) * 6);
      return (Math.sin(2 * Math.PI * (520 + t * 1500) * t) * 0.5 + Math.sin(2 * Math.PI * 1046 * t) * 0.3) * env * 0.6;
    });
    bake('fanfare', 0.68, (t) => {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      const idx = Math.min(3, Math.floor(t / 0.14));
      return (Math.sin(2 * Math.PI * notes[idx] * t) * 0.55 + Math.sin(2 * Math.PI * notes[idx] * 2 * t) * 0.2) * Math.exp(-Math.max(0, t - idx * 0.14) * 5) * 0.55;
    });
    bake('loot', 0.18, (t) => (Math.sin(2 * Math.PI * (1174 + t * 900) * t) * 0.6 + Math.sin(2 * Math.PI * 1760 * t) * 0.3) * Math.exp(-t * 18) * 0.45);
    bake('splash', 0.32, (t) => (Math.random() * 2 - 1) * Math.sin(Math.PI * (t / 0.32)) * Math.exp(-t * 5) * 0.55);
  }

  public sfx(name: string, pitchScale = 1): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxMaster || this.muted) return;
    const buf = this.buffers.get(name);
    if (!buf) return;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = Math.max(0.6, Math.min(1.9, pitchScale * (0.94 + Math.random() * 0.12)));
    src.connect(this.sfxMaster);
    src.start();
  }
}

export const musicManager = new MusicManager();
