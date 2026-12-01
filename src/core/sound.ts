/**
 * Native Web Audio API Sound Synthesizer & Live Winamp/Focus Audio Engine
 * Synthesizes retro UI sounds + real-time beat sequencer, EQ filtering, and focus binaural tones.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private bassFilter: BiquadFilterNode | null = null;
  private midFilter: BiquadFilterNode | null = null;
  private trebleFilter: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;
  private focusOscLeft: OscillatorNode | null = null;
  private focusOscRight: OscillatorNode | null = null;
  private focusGain: GainNode | null = null;

  public enabled: boolean = true;

  private ensureAudioGraph(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.5;

      this.bassFilter = this.ctx.createBiquadFilter();
      this.bassFilter.type = 'lowshelf';
      this.bassFilter.frequency.value = 180;

      this.midFilter = this.ctx.createBiquadFilter();
      this.midFilter.type = 'peaking';
      this.midFilter.frequency.value = 1000;
      this.midFilter.Q.value = 1.0;

      this.trebleFilter = this.ctx.createBiquadFilter();
      this.trebleFilter.type = 'highshelf';
      this.trebleFilter.frequency.value = 4000;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;

      this.bassFilter.connect(this.midFilter);
      this.midFilter.connect(this.trebleFilter);
      this.trebleFilter.connect(this.masterGain);
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /** Update 3-band EQ gains in real time (-12 to +12 dB) */
  setEq(bassDb: number, midDb: number, trebleDb: number) {
    if (!this.ctx || !this.bassFilter || !this.midFilter || !this.trebleFilter) return;
    const now = this.ctx.currentTime;
    this.bassFilter.gain.setTargetAtTime(bassDb, now, 0.03);
    this.midFilter.gain.setTargetAtTime(midDb, now, 0.03);
    this.trebleFilter.gain.setTargetAtTime(trebleDb, now, 0.03);
  }

  /** Read live FFT spectrum data (0..255) for Winamp & Focus Studio visualizers */
  getSpectrumBars(count: number = 16): number[] {
    if (!this.analyser) {
      return new Array(count).fill(0);
    }
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(data);
    const out: number[] = [];
    for (let i = 0; i < count; i++) {
      const idx = Math.min(data.length - 1, Math.floor((i / count) * data.length));
      out.push(data[idx]);
    }
    return out;
  }

  /** Trigger a step in the Winamp / Focus Beat Sequencer */
  playSequencerStep(kick: boolean, snare: boolean, chord: boolean, stepIdx: number, reverbMix: number) {
    const ctx = this.ensureAudioGraph();
    if (!ctx || !this.bassFilter) return;
    const now = ctx.currentTime;

    if (kick) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);
      gain.gain.setValueAtTime(0.65, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(this.bassFilter);
      osc.start(now);
      osc.stop(now + 0.19);
    }

    if (snare) {
      // Filtered noise burst + body tone
      const bufferSize = Math.floor(ctx.sampleRate * 0.11);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 900;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.22 + (reverbMix / 100) * 0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.bassFilter);
      noise.start(now);
    }

    if (chord) {
      // Warm lo-fi Rhodes-like triangle triad cycling through minor 7th voicings
      const voicings = [
        [261.63, 311.13, 392.0, 466.16], // Cm7
        [233.08, 277.18, 349.23, 415.3], // Bbm7
        [207.65, 261.63, 311.13, 392.0], // Abmaj7
        [196.0, 246.94, 293.66, 349.23], // G7
      ];
      const freqs = voicings[Math.floor(stepIdx / 2) % voicings.length];
      const tail = 0.22 + (reverbMix / 100) * 0.28;

      freqs.forEach((f) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + tail);
        osc.connect(gain);
        gain.connect(this.bassFilter!);
        osc.start(now);
        osc.stop(now + tail + 0.02);
      });
    }
  }

  /** Toggle 40Hz Gamma / 10Hz Alpha binaural focus tone */
  setFocusBinaural(hzDiff: 0 | 40 | 10, active: boolean) {
    if (!active || hzDiff === 0 || !this.enabled) {
      this.stopFocusBinaural();
      return;
    }

    const ctx = this.ensureAudioGraph();
    if (!ctx || !this.masterGain) return;

    this.stopFocusBinaural();

    const baseFreq = 180;
    const oscL = ctx.createOscillator();
    const oscR = ctx.createOscillator();
    const panL = ctx.createStereoPanner();
    const panR = ctx.createStereoPanner();
    const gain = ctx.createGain();

    oscL.type = 'sine';
    oscR.type = 'sine';
    oscL.frequency.value = baseFreq;
    oscR.frequency.value = baseFreq + hzDiff;
    panL.pan.value = -0.8;
    panR.pan.value = 0.8;
    gain.gain.value = 0.04;

    oscL.connect(panL);
    oscR.connect(panR);
    panL.connect(gain);
    panR.connect(gain);
    gain.connect(this.masterGain);

    oscL.start();
    oscR.start();

    this.focusOscLeft = oscL;
    this.focusOscRight = oscR;
    this.focusGain = gain;
  }

  stopFocusBinaural() {
    try {
      this.focusOscLeft?.stop();
      this.focusOscRight?.stop();
      this.focusOscLeft?.disconnect();
      this.focusOscRight?.disconnect();
      this.focusGain?.disconnect();
    } catch {
      // Ignored
    }
    this.focusOscLeft = null;
    this.focusOscRight = null;
    this.focusGain = null;
  }

  /** Subtle mechanical click for retro buttons and sliders */
  playKeyClick() {
    const ctx = this.ensureAudioGraph();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(800 + Math.random() * 200, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.03);

      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.03);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.03);
    } catch {
      // Ignored
    }
  }

  /** Vintage CRT power-on degauss sound */
  playDegauss() {
    const ctx = this.ensureAudioGraph();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(60, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(240, ctx.currentTime + 0.15);
      osc.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.35);

      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch {
      // Ignored
    }
  }

  /** Floppy drive seek / era transition sound */
  playEraTransition() {
    const ctx = this.ensureAudioGraph();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [440, 660, 880].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, now + idx * 0.05);

        gain.gain.setValueAtTime(0.04, now + idx * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + (idx + 1) * 0.05);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + idx * 0.05);
        osc.stop(now + (idx + 1) * 0.05);
      });
    } catch {
      // Ignored
    }
  }

  /** Critical dissonance alarm when chaos/drift occurs */
  playAlarm() {
    const ctx = this.ensureAudioGraph();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(160, ctx.currentTime + 0.25);

      gain.gain.setValueAtTime(0.16, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.25);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } catch {
      // Ignored
    }
  }

  /** Harmonic victory chime for Kiro Auto-Heal */
  playVictory() {
    const ctx = this.ensureAudioGraph();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);

        gain.gain.setValueAtTime(0.12, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.3);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.3);
      });
    } catch {
      // Ignored
    }
  }
}

export const sound = new SoundEngine();
