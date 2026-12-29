import type { Rarity } from '../types/game';

export type HapticType =
  | 'light'
  | 'medium'
  | 'heavy'
  | 'success'
  | 'warning'
  | 'error'
  | 'shatter'
  | 'celebration'
  | (string & {});

interface WebkitWindow {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
}

const HAPTIC_PATTERNS: Record<string, number | number[]> = {
  light: 12,
  tap: 10,
  tick: 8,
  medium: 24,
  flip: 22,
  heavy: [35, 25, 45],
  slam: [45, 20, 60],
  impact: [40, 20, 50],
  success: [18, 30, 28],
  cheers: [16, 28, 20, 28, 32],
  warning: [30, 35, 30],
  refuse: [45, 25, 55],
  error: [40, 35, 40, 35, 65],
  chicken: [35, 45, 35, 45, 55],
  shatter: [25, 18, 18, 16, 65, 30, 45],
  celebration: [20, 25, 20, 25, 35, 30, 55],
};

class KampaiSoundEngine {
  private enabled = true;
  private hapticsEnabled = true;
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.masterGain && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(enabled ? 0.85 : 0.0001, now, 0.015);
      } catch {
        // Ignore restricted audio state
      }
    }
  }

  public setHapticsEnabled(enabled: boolean): void {
    this.hapticsEnabled = enabled;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      // Play a 1-sample silent buffer to satisfy iOS Safari gesture unlock
      const silent = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = silent;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // Ignore unlock failures on headless or restricted environments
    }
  }

  public haptic(type: HapticType): void {
    if (!this.hapticsEnabled) return;
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
      return;
    }

    try {
      const pattern = HAPTIC_PATTERNS[type] ?? 18;
      navigator.vibrate(pattern);
    } catch {
      // Ignore vibration permission errors
    }
  }

  public playTap(): void {
    const ctx = this.getPlayableContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    this.playTone(ctx, {
      type: 'sine',
      freqStart: 780,
      freqEnd: 420,
      startTime: t,
      duration: 0.042,
      gain: 0.14,
    });
    this.playNoiseBurst(ctx, {
      startTime: t,
      duration: 0.018,
      gain: 0.05,
      filterType: 'bandpass',
      frequency: 2400,
      q: 2.2,
    });
  }

  public playIceClink(): void {
    const ctx = this.getPlayableContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Ping 1 — resonant crystal glass
    this.playTone(ctx, {
      type: 'sine',
      freqStart: 2820,
      freqEnd: 2795,
      startTime: t,
      duration: 0.16,
      gain: 0.16,
      attack: 0.002,
    });
    this.playTone(ctx, {
      type: 'triangle',
      freqStart: 5690,
      freqEnd: 5640,
      startTime: t,
      duration: 0.09,
      gain: 0.05,
      attack: 0.001,
    });

    // Ping 2 — staggered higher clink
    this.playTone(ctx, {
      type: 'sine',
      freqStart: 4140,
      freqEnd: 4100,
      startTime: t + 0.055,
      duration: 0.21,
      gain: 0.14,
      attack: 0.002,
    });
    this.playTone(ctx, {
      type: 'sine',
      freqStart: 6210,
      freqEnd: 6150,
      startTime: t + 0.055,
      duration: 0.11,
      gain: 0.045,
      attack: 0.001,
    });

    // Crisp micro splash transient
    this.playNoiseBurst(ctx, {
      startTime: t + 0.015,
      duration: 0.038,
      gain: 0.045,
      filterType: 'bandpass',
      frequency: 3600,
      q: 3.0,
    });
  }

  public playShaker(): void {
    const ctx = this.getPlayableContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Rhythmic cocktail shaker: cha-cha-cha-cha-CHA!
    const hits = [
      { offset: 0.0, freq: 4300, gain: 0.16, dur: 0.075 },
      { offset: 0.11, freq: 5400, gain: 0.12, dur: 0.068 },
      { offset: 0.22, freq: 4400, gain: 0.17, dur: 0.075 },
      { offset: 0.33, freq: 5500, gain: 0.13, dur: 0.068 },
      { offset: 0.44, freq: 4700, gain: 0.22, dur: 0.105 },
    ];

    for (const hit of hits) {
      this.playNoiseBurst(ctx, {
        startTime: t + hit.offset,
        duration: hit.dur,
        gain: hit.gain,
        filterType: 'bandpass',
        frequency: hit.freq,
        q: 2.3,
        attack: 0.008,
      });
    }

    // Subtle internal ice rattle inside the tin
    this.playTone(ctx, {
      type: 'sine',
      freqStart: 3250,
      freqEnd: 3180,
      startTime: t + 0.11,
      duration: 0.06,
      gain: 0.06,
    });
    this.playTone(ctx, {
      type: 'sine',
      freqStart: 3920,
      freqEnd: 3860,
      startTime: t + 0.33,
      duration: 0.075,
      gain: 0.065,
    });
  }

  public playGachaSpin(): void {
    const ctx = this.getPlayableContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Rising sparkling Japanese pentatonic scale (C5 D5 E5 G5 A5 C6 D6 E6)
    const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    notes.forEach((freq, idx) => {
      const start = t + idx * 0.062;
      const gain = 0.085 + idx * 0.008;
      this.playTone(ctx, {
        type: 'triangle',
        freqStart: freq,
        freqEnd: freq * 1.004,
        startTime: start,
        duration: 0.18,
        gain,
        attack: 0.005,
      });
      this.playTone(ctx, {
        type: 'sine',
        freqStart: freq * 2,
        freqEnd: freq * 2,
        startTime: start,
        duration: 0.12,
        gain: gain * 0.32,
        attack: 0.003,
      });
    });

    // Tension shimmer sweep underneath
    this.playFilteredSweep(ctx, {
      type: 'sawtooth',
      freqStart: 261.63,
      freqEnd: 523.25,
      filterStart: 400,
      filterEnd: 3200,
      startTime: t,
      duration: 0.56,
      gain: 0.07,
    });
  }

  public playReveal(rarity: Rarity): void {
    const ctx = this.getPlayableContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    if (rarity === 3) {
      // Clean bright major-9 chime chord (C5, E5, G5, D6)
      const chord = [523.25, 659.25, 783.99, 1174.66];
      chord.forEach((freq, idx) => {
        this.playTone(ctx, {
          type: idx < 3 ? 'triangle' : 'sine',
          freqStart: freq,
          freqEnd: freq,
          startTime: t + idx * 0.032,
          duration: 0.55,
          gain: idx === 3 ? 0.09 : 0.13,
          attack: 0.008,
        });
      });
      return;
    }

    if (rarity === 4) {
      // Shimmering electric-purple triad flourish (D5 -> F#5 -> A5 -> C#6 -> D6)
      const flourish = [587.33, 739.99, 880.0, 1108.73, 1174.66];
      flourish.forEach((freq, idx) => {
        this.playTone(ctx, {
          type: 'triangle',
          freqStart: freq,
          freqEnd: freq * 1.003,
          startTime: t + idx * 0.042,
          duration: 0.65,
          gain: 0.125,
          attack: 0.006,
        });
        this.playTone(ctx, {
          type: 'sine',
          freqStart: freq * 2,
          freqEnd: freq * 2,
          startTime: t + idx * 0.042,
          duration: 0.35,
          gain: 0.045,
          attack: 0.004,
        });
      });

      // Warm electric synth body
      this.playFilteredSweep(ctx, {
        type: 'sawtooth',
        freqStart: 293.66,
        freqEnd: 293.66,
        filterStart: 2200,
        filterEnd: 650,
        startTime: t + 0.06,
        duration: 0.68,
        gain: 0.11,
      });
      return;
    }

    // 5★ LEGENDARY: Sub bass hit + epic brassy anime fanfare + crystalline bell cascade!
    this.playTone(ctx, {
      type: 'sine',
      freqStart: 120,
      freqEnd: 40,
      startTime: t,
      duration: 0.48,
      gain: 0.36,
      attack: 0.005,
    });

    // Brassy anime fanfare progression: G4 -> A4 -> C5 full major chord
    const fanfareSteps: Array<{ offset: number; notes: number[]; dur: number }> = [
      { offset: 0.0, notes: [392.0, 493.88, 587.33], dur: 0.14 },
      { offset: 0.12, notes: [440.0, 554.37, 659.25], dur: 0.14 },
      { offset: 0.24, notes: [523.25, 659.25, 783.99, 1046.5], dur: 0.95 },
    ];

    for (const step of fanfareSteps) {
      for (const freq of step.notes) {
        this.playFilteredSweep(ctx, {
          type: 'sawtooth',
          freqStart: freq,
          freqEnd: freq,
          filterStart: 2800,
          filterEnd: 1100,
          startTime: t + step.offset,
          duration: step.dur,
          gain: 0.085,
        });
      }
    }

    // Sparkling crystalline bell cascade on top
    const bells = [1567.98, 2093.0, 2637.02, 3135.96, 4186.01];
    bells.forEach((freq, idx) => {
      this.playTone(ctx, {
        type: 'sine',
        freqStart: freq,
        freqEnd: freq,
        startTime: t + 0.26 + idx * 0.055,
        duration: 0.52,
        gain: 0.09,
        attack: 0.003,
      });
    });
  }

  public playFakeOutShatter(): void {
    const ctx = this.getPlayableContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // 1) High-frequency crystalline crack & shatter burst
    this.playNoiseBurst(ctx, {
      startTime: t,
      duration: 0.09,
      gain: 0.28,
      filterType: 'highpass',
      frequency: 4200,
      q: 1.4,
      attack: 0.002,
    });
    this.playNoiseBurst(ctx, {
      startTime: t + 0.045,
      duration: 0.22,
      gain: 0.22,
      filterType: 'bandpass',
      frequency: 6200,
      q: 1.2,
      attack: 0.003,
    });

    // Flying glass shard pings
    const shards = [3920, 5280, 6640, 3120, 4760, 5910];
    shards.forEach((freq, idx) => {
      this.playTone(ctx, {
        type: 'triangle',
        freqStart: freq,
        freqEnd: freq * 0.88,
        startTime: t + idx * 0.022,
        duration: 0.11,
        gain: 0.09,
        attack: 0.001,
      });
    });

    // 2) Dramatic pitch-drop bass impact
    this.playTone(ctx, {
      type: 'sine',
      freqStart: 210,
      freqEnd: 34,
      startTime: t + 0.11,
      duration: 0.42,
      gain: 0.42,
      attack: 0.004,
    });

    // 3) Massive golden 5★ climax hit right after shatter!
    const climaxTime = t + 0.25;
    const goldChord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    goldChord.forEach((freq) => {
      this.playFilteredSweep(ctx, {
        type: 'sawtooth',
        freqStart: freq,
        freqEnd: freq,
        filterStart: 3600,
        filterEnd: 1200,
        startTime: climaxTime,
        duration: 0.92,
        gain: 0.085,
      });
    });

    const sparkle = [2093.0, 2637.02, 3135.96, 4186.01];
    sparkle.forEach((freq, idx) => {
      this.playTone(ctx, {
        type: 'sine',
        freqStart: freq,
        freqEnd: freq,
        startTime: climaxTime + 0.04 + idx * 0.05,
        duration: 0.55,
        gain: 0.09,
        attack: 0.002,
      });
    });
  }

  public playRefuseSlam(): void {
    const ctx = this.getPlayableContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Dramatic anime NANI?! taiko sub boom
    this.playTone(ctx, {
      type: 'sine',
      freqStart: 155,
      freqEnd: 38,
      startTime: t,
      duration: 0.38,
      gain: 0.44,
      attack: 0.003,
    });
    this.playNoiseBurst(ctx, {
      startTime: t,
      duration: 0.14,
      gain: 0.24,
      filterType: 'lowpass',
      frequency: 520,
      q: 1.0,
      attack: 0.002,
    });

    // Sharp metallic anime sting (tritone ring)
    this.playTone(ctx, {
      type: 'sawtooth',
      freqStart: 880,
      freqEnd: 865,
      startTime: t + 0.02,
      duration: 0.34,
      gain: 0.12,
      attack: 0.003,
    });
    this.playTone(ctx, {
      type: 'triangle',
      freqStart: 1244.51,
      freqEnd: 1220,
      startTime: t + 0.02,
      duration: 0.38,
      gain: 0.14,
      attack: 0.003,
    });
  }

  public playCoasterFlip(rarity: Rarity): void {
    const ctx = this.getPlayableContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Crisp wood-coaster slap
    this.playNoiseBurst(ctx, {
      startTime: t,
      duration: 0.042,
      gain: 0.2,
      filterType: 'bandpass',
      frequency: 720,
      q: 1.6,
      attack: 0.002,
    });
    this.playTone(ctx, {
      type: 'triangle',
      freqStart: 220,
      freqEnd: 95,
      startTime: t,
      duration: 0.065,
      gain: 0.22,
      attack: 0.002,
    });

    const revealTime = t + 0.075;
    if (rarity === 3) {
      // Soft lucky relief chime (E5 -> G5)
      this.playTone(ctx, {
        type: 'sine',
        freqStart: 659.25,
        freqEnd: 659.25,
        startTime: revealTime,
        duration: 0.26,
        gain: 0.13,
      });
      this.playTone(ctx, {
        type: 'sine',
        freqStart: 783.99,
        freqEnd: 783.99,
        startTime: revealTime + 0.07,
        duration: 0.36,
        gain: 0.14,
      });
      return;
    }

    if (rarity === 4) {
      // Spicy playful slide sting
      this.playTone(ctx, {
        type: 'triangle',
        freqStart: 440,
        freqEnd: 466.16,
        startTime: revealTime,
        duration: 0.3,
        gain: 0.15,
      });
      this.playTone(ctx, {
        type: 'sawtooth',
        freqStart: 659.25,
        freqEnd: 622.25,
        startTime: revealTime + 0.03,
        duration: 0.36,
        gain: 0.09,
      });
      return;
    }

    // 5★ Unhinged: Ominous comic anime doom sting!
    this.playTone(ctx, {
      type: 'sawtooth',
      freqStart: 130.81,
      freqEnd: 123.47,
      startTime: revealTime,
      duration: 0.62,
      gain: 0.16,
    });
    this.playTone(ctx, {
      type: 'sawtooth',
      freqStart: 369.99, // F#4 tritone against C
      freqEnd: 349.23,
      startTime: revealTime,
      duration: 0.58,
      gain: 0.12,
    });
    this.playTone(ctx, {
      type: 'triangle',
      freqStart: 523.25,
      freqEnd: 493.88,
      startTime: revealTime,
      duration: 0.55,
      gain: 0.11,
    });
  }

  public playCheers(): void {
    const ctx = this.getPlayableContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Bright dual crystal glass clink
    const clinks = [
      { offset: 0.0, freq: 2740, dur: 0.28, gain: 0.17 },
      { offset: 0.0, freq: 4110, dur: 0.22, gain: 0.1 },
      { offset: 0.075, freq: 3120, dur: 0.32, gain: 0.16 },
      { offset: 0.075, freq: 5260, dur: 0.2, gain: 0.07 },
    ];
    for (const c of clinks) {
      this.playTone(ctx, {
        type: 'sine',
        freqStart: c.freq,
        freqEnd: c.freq * 0.996,
        startTime: t + c.offset,
        duration: c.dur,
        gain: c.gain,
        attack: 0.002,
      });
    }

    // Warm celebratory major7 harmonic glow (F4, A4, C5, E5)
    const glow = [349.23, 440.0, 523.25, 659.25];
    glow.forEach((freq, idx) => {
      this.playTone(ctx, {
        type: 'triangle',
        freqStart: freq,
        freqEnd: freq,
        startTime: t + 0.06 + idx * 0.025,
        duration: 0.62,
        gain: 0.095,
        attack: 0.025,
      });
    });
  }

  public playChickenOut(): void {
    const ctx = this.getPlayableContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Classic playful comic descending wah-wah trombone slide (Bb4 -> A4 -> Ab4 -> G4 slide)
    const notes = [
      { start: 0.0, dur: 0.2, f0: 466.16, f1: 458.0 },
      { start: 0.22, dur: 0.2, f0: 440.0, f1: 432.0 },
      { start: 0.44, dur: 0.2, f0: 415.3, f1: 408.0 },
      { start: 0.66, dur: 0.48, f0: 392.0, f1: 345.0 },
    ];

    for (const n of notes) {
      this.playFilteredSweep(ctx, {
        type: 'sawtooth',
        freqStart: n.f0,
        freqEnd: n.f1,
        filterStart: 1450,
        filterEnd: 580,
        startTime: t + n.start,
        duration: n.dur,
        gain: 0.14,
      });
    }
  }

  public playReceiptPrint(): void {
    const ctx = this.getPlayableContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Rapid thermal-printer micro clicks
    for (let i = 0; i < 12; i++) {
      const tickTime = t + i * 0.032;
      this.playNoiseBurst(ctx, {
        startTime: tickTime,
        duration: 0.014,
        gain: 0.09,
        filterType: 'bandpass',
        frequency: 2600 + (i % 3) * 350,
        q: 3.5,
        attack: 0.001,
      });
      this.playTone(ctx, {
        type: 'square',
        freqStart: 1450,
        freqEnd: 900,
        startTime: tickTime,
        duration: 0.01,
        gain: 0.03,
        attack: 0.001,
      });
    }

    // Crisp paper tear zip at the end
    const tearStart = t + 0.41;
    try {
      const buffer = this.getNoiseBuffer(ctx);
      if (!buffer || !this.masterGain) return;
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(1.8, tearStart);
      filter.frequency.setValueAtTime(1800, tearStart);
      filter.frequency.exponentialRampToValueAtTime(6400, tearStart + 0.13);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, tearStart);
      env.gain.linearRampToValueAtTime(0.18, tearStart + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, tearStart + 0.14);

      src.connect(filter);
      filter.connect(env);
      env.connect(this.masterGain);

      src.start(tearStart);
      src.stop(tearStart + 0.15);
    } catch {
      // Ignore synthesis errors
    }
  }

  // =========================================================================
  // Low-Level Web Audio Synthesis Primitives
  // =========================================================================

  private ensureContext(): AudioContext | null {
    if (this.ctx) {
      return this.ctx;
    }
    if (typeof window === 'undefined') {
      return null;
    }

    const w = window as unknown as WebkitWindow;
    const AudioCtx = w.AudioContext ?? w.webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }

    try {
      const ctx = new AudioCtx();
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(this.enabled ? 0.85 : 0.0001, ctx.currentTime);

      if (typeof ctx.createDynamicsCompressor === 'function') {
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-14, ctx.currentTime);
        compressor.knee.setValueAtTime(18, ctx.currentTime);
        compressor.ratio.setValueAtTime(4, ctx.currentTime);
        compressor.attack.setValueAtTime(0.004, ctx.currentTime);
        compressor.release.setValueAtTime(0.12, ctx.currentTime);
        masterGain.connect(compressor);
        compressor.connect(ctx.destination);
      } else {
        masterGain.connect(ctx.destination);
      }

      this.ctx = ctx;
      this.masterGain = masterGain;
      return ctx;
    } catch {
      return null;
    }
  }

  private getPlayableContext(): AudioContext | null {
    if (!this.enabled) return null;
    const ctx = this.ensureContext();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      try {
        void ctx.resume().catch(() => {});
      } catch {
        // Ignore resume failure
      }
    }
    return ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer | null {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    try {
      const length = Math.floor(ctx.sampleRate * 1.5);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
      return buffer;
    } catch {
      return null;
    }
  }

  private playTone(
    ctx: AudioContext,
    opts: {
      type: OscillatorType;
      freqStart: number;
      freqEnd: number;
      startTime: number;
      duration: number;
      gain: number;
      attack?: number;
    },
  ): void {
    if (!this.masterGain) return;
    try {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const attack = opts.attack ?? 0.005;
      const endTime = opts.startTime + opts.duration;

      osc.type = opts.type;
      osc.frequency.setValueAtTime(Math.max(20, opts.freqStart), opts.startTime);
      if (opts.freqEnd !== opts.freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.freqEnd), endTime);
      }

      env.gain.setValueAtTime(0.0001, opts.startTime);
      env.gain.linearRampToValueAtTime(opts.gain, opts.startTime + attack);
      env.gain.exponentialRampToValueAtTime(0.0001, endTime);

      osc.connect(env);
      env.connect(this.masterGain);

      osc.start(opts.startTime);
      osc.stop(endTime + 0.02);
    } catch {
      // Ignore synthesis edge errors
    }
  }

  private playFilteredSweep(
    ctx: AudioContext,
    opts: {
      type: OscillatorType;
      freqStart: number;
      freqEnd: number;
      filterStart: number;
      filterEnd: number;
      startTime: number;
      duration: number;
      gain: number;
    },
  ): void {
    if (!this.masterGain) return;
    try {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();
      const endTime = opts.startTime + opts.duration;

      osc.type = opts.type;
      osc.frequency.setValueAtTime(Math.max(20, opts.freqStart), opts.startTime);
      if (opts.freqEnd !== opts.freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.freqEnd), endTime);
      }

      filter.type = 'lowpass';
      filter.Q.setValueAtTime(2.0, opts.startTime);
      filter.frequency.setValueAtTime(Math.max(60, opts.filterStart), opts.startTime);
      filter.frequency.exponentialRampToValueAtTime(Math.max(60, opts.filterEnd), endTime);

      env.gain.setValueAtTime(0.0001, opts.startTime);
      env.gain.linearRampToValueAtTime(opts.gain, opts.startTime + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, endTime);

      osc.connect(filter);
      filter.connect(env);
      env.connect(this.masterGain);

      osc.start(opts.startTime);
      osc.stop(endTime + 0.02);
    } catch {
      // Ignore synthesis edge errors
    }
  }

  private playNoiseBurst(
    ctx: AudioContext,
    opts: {
      startTime: number;
      duration: number;
      gain: number;
      filterType: BiquadFilterType;
      frequency: number;
      q: number;
      attack?: number;
    },
  ): void {
    if (!this.masterGain) return;
    const buffer = this.getNoiseBuffer(ctx);
    if (!buffer) return;

    try {
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = opts.filterType;
      filter.frequency.setValueAtTime(opts.frequency, opts.startTime);
      filter.Q.setValueAtTime(opts.q, opts.startTime);

      const env = ctx.createGain();
      const attack = opts.attack ?? 0.004;
      const endTime = opts.startTime + opts.duration;

      env.gain.setValueAtTime(0.0001, opts.startTime);
      env.gain.linearRampToValueAtTime(opts.gain, opts.startTime + attack);
      env.gain.exponentialRampToValueAtTime(0.0001, endTime);

      src.connect(filter);
      filter.connect(env);
      env.connect(this.masterGain);

      src.start(opts.startTime);
      src.stop(endTime + 0.02);
    } catch {
      // Ignore synthesis edge errors
    }
  }
}

export const soundEngine = new KampaiSoundEngine();
