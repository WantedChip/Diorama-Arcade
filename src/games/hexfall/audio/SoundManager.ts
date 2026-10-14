export class SoundManager {
  private static instance: SoundManager | null = null;
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private initialized = false;
  private masterVolume = 0.8;
  private sfxVolume = 0.8;

  public static getInstance(): SoundManager {
    if (!SoundManager.instance) {
      SoundManager.instance = new SoundManager();
    }
    return SoundManager.instance;
  }

  public init() {
    if (this.initialized && this.ctx) return;
    if (typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
      this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);

      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.initialized = true;

      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    } catch {
      // Audio not supported or blocked
    }
  }

  public setVolumes(master: number, sfx: number) {
    this.masterVolume = Math.max(0, Math.min(1, master));
    this.sfxVolume = Math.max(0, Math.min(1, sfx));
    if (this.ctx && this.masterGain && this.sfxGain) {
      this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
      this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
    }
  }

  private ensureContext(): AudioContext | null {
    if (!this.initialized) {
      this.init();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  private cleanupNode(source: AudioScheduledSourceNode, ...connectedNodes: AudioNode[]) {
    source.onended = () => {
      try {
        source.disconnect();
        for (const n of connectedNodes) {
          n.disconnect();
        }
      } catch {
        // Already disconnected
      }
    };
  }

  private makeDistortionCurve(amount = 2.8): Float32Array {
    const k = typeof amount === 'number' ? amount : 50;
    const nSamples = 256;
    const curve = new Float32Array(nSamples);
    const deg = Math.PI / 180;
    for (let i = 0; i < nSamples; ++i) {
      const x = (i * 2) / nSamples - 1;
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  public playClick() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(800, now + 0.05);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    this.cleanupNode(osc, gain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playCountdownTick(isFinal = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;

    osc.type = isFinal ? 'triangle' : 'sine';
    const freq = isFinal ? 880 : 440;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.15);

    gain.gain.setValueAtTime(0.3, now);
    const duration = isFinal ? 0.35 : 0.18;
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    this.cleanupNode(osc, gain);
    osc.start(now);
    osc.stop(now + duration);
  }

  // 7.2 Detuned Turbine Charge Whine & Pneumatic Release Pop
  public playChargeWindup() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Dual detuned oscillators: Sawtooth + Triangle detuned by +7 cents
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const tremolo = ctx.createOscillator();
    const tremoloGain = ctx.createGain();
    const mainGain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(180, now);
    osc1.frequency.exponentialRampToValueAtTime(2600, now + 0.12);

    osc2.type = 'triangle';
    osc2.detune.setValueAtTime(7, now);
    osc2.frequency.setValueAtTime(180, now);
    osc2.frequency.exponentialRampToValueAtTime(2600, now + 0.12);

    // 45Hz amplitude tremolo for mechanical engine vibration
    tremolo.type = 'sine';
    tremolo.frequency.setValueAtTime(45, now);
    tremoloGain.gain.setValueAtTime(0.12, now);
    tremolo.connect(tremoloGain.gain);

    mainGain.gain.setValueAtTime(0.01, now);
    mainGain.gain.linearRampToValueAtTime(0.35, now + 0.10);
    mainGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc1.connect(mainGain);
    osc2.connect(mainGain);
    mainGain.connect(this.sfxGain);

    this.cleanupNode(osc1, osc2, tremolo, tremoloGain, mainGain);
    osc1.start(now);
    osc2.start(now);
    tremolo.start(now);
    osc1.stop(now + 0.14);
    osc2.stop(now + 0.14);
    tremolo.stop(now + 0.14);

    // Pneumatic release pop on charge dash release
    this.playNoiseBurst(0.025, 0.28, 3200, 'bandpass');
  }

  // 7.1 Layered Heavy Kinetic Impact Crunch (3-layer composite)
  public playChargeHit(intensity = 1.0) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Layer 1: Metallic Anvil Transient Snap (square wave 2400Hz -> 300Hz in 12ms)
    const snapOsc = ctx.createOscillator();
    const snapGain = ctx.createGain();
    const snapFilter = ctx.createBiquadFilter();

    snapOsc.type = 'square';
    snapOsc.frequency.setValueAtTime(2400, now);
    snapOsc.frequency.exponentialRampToValueAtTime(320, now + 0.012);

    snapFilter.type = 'highpass';
    snapFilter.frequency.setValueAtTime(1000, now);

    snapGain.gain.setValueAtTime(0.75 * intensity, now);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);

    snapOsc.connect(snapFilter);
    snapFilter.connect(snapGain);
    snapGain.connect(this.sfxGain);

    this.cleanupNode(snapOsc, snapFilter, snapGain);
    snapOsc.start(now);
    snapOsc.stop(now + 0.02);

    // Layer 2: Sub-Bass 808 Thud (distorted sine pitch dive 145Hz -> 32Hz over 280ms)
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();

    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(145, now);
    subOsc.frequency.exponentialRampToValueAtTime(32, now + 0.28);

    subGain.gain.setValueAtTime(0.95 * intensity, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    subOsc.connect(subGain);
    subGain.connect(this.sfxGain);

    this.cleanupNode(subOsc, subGain);
    subOsc.start(now);
    subOsc.stop(now + 0.32);

    // Layer 3: Armor Grinding Metal Clatter (Filtered noise)
    this.playNoiseBurst(0.18, 0.45 * intensity, 1600, 'bandpass');
  }

  public playShieldActivate() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.1);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    this.cleanupNode(osc, gain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  // 7.3 Resonant Kinetic Parry Gong (Harmonic stack + supersonic deflection)
  public playShieldReflect() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Harmonic chime stack: B5 (987.77Hz), E6 (1318.51Hz), G#6 (1661.22Hz)
    const freqs = [987.77, 1318.51, 1661.22];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      const amp = idx === 0 ? 0.6 : 0.35 / idx;
      gain.gain.setValueAtTime(amp, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

      osc.connect(gain);
      gain.connect(this.sfxGain!);

      this.cleanupNode(osc, gain);
      osc.start(now);
      osc.stop(now + 0.55);
    });

    // Supersonic deflection sweep (triangle 420Hz -> 75Hz)
    const sweepOsc = ctx.createOscillator();
    const sweepGain = ctx.createGain();
    sweepOsc.type = 'triangle';
    sweepOsc.frequency.setValueAtTime(420, now);
    sweepOsc.frequency.exponentialRampToValueAtTime(75, now + 0.22);

    sweepGain.gain.setValueAtTime(0.45, now);
    sweepGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    sweepOsc.connect(sweepGain);
    sweepGain.connect(this.sfxGain);

    this.cleanupNode(sweepOsc, sweepGain);
    sweepOsc.start(now);
    sweepOsc.stop(now + 0.25);
  }

  // 7.4 Seismic EMP Stomp with Waveshaper Overdrive & Micro-Arc Snaps
  public playEMPStomp() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Seismic Sub-Rumble (85Hz -> 18Hz)
    const osc = ctx.createOscillator();
    const shaper = ctx.createWaveShaper();
    const gain = ctx.createGain();

    shaper.curve = this.makeDistortionCurve(2.8) as Float32Array<ArrayBuffer>;
    shaper.oversample = '2x';

    osc.type = 'sine';
    osc.frequency.setValueAtTime(85, now);
    osc.frequency.exponentialRampToValueAtTime(18, now + 0.45);

    gain.gain.setValueAtTime(0.9, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

    osc.connect(shaper);
    shaper.connect(gain);
    gain.connect(this.sfxGain);

    this.cleanupNode(osc, shaper, gain);
    osc.start(now);
    osc.stop(now + 0.48);

    // Sequence of 4 discrete micro-arc electrical snaps
    const snapDelays = [0, 0.018, 0.038, 0.065];
    snapDelays.forEach((delay) => {
      this.playNoiseBurst(0.006, 0.35, 2400, 'highpass', delay);
    });
  }

  public playTileCrack() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(650, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.08);
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    this.cleanupNode(osc, gain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  // 7.5 Structural Tile Shear & Abyss Fall
  public playTileFall() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // 1. Ceramic snap
    const snapOsc = ctx.createOscillator();
    const snapGain = ctx.createGain();
    snapOsc.type = 'sawtooth';
    snapOsc.frequency.setValueAtTime(1800, now);
    snapOsc.frequency.exponentialRampToValueAtTime(450, now + 0.04);
    snapGain.gain.setValueAtTime(0.3, now);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    snapOsc.connect(snapGain);
    snapGain.connect(this.sfxGain);
    this.cleanupNode(snapOsc, snapGain);
    snapOsc.start(now);
    snapOsc.stop(now + 0.045);

    // 2. Shearing rumble (lowpass filtered noise)
    this.playNoiseBurst(0.35, 0.28, 120, 'lowpass');

    // 3. Descending Doppler whistle
    const whistleOsc = ctx.createOscillator();
    const whistleGain = ctx.createGain();
    whistleOsc.type = 'sine';
    whistleOsc.frequency.setValueAtTime(320, now);
    whistleOsc.frequency.exponentialRampToValueAtTime(60, now + 0.35);
    whistleGain.gain.setValueAtTime(0.18, now);
    whistleGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    whistleOsc.connect(whistleGain);
    whistleGain.connect(this.sfxGain);
    this.cleanupNode(whistleOsc, whistleGain);
    whistleOsc.start(now);
    whistleOsc.stop(now + 0.35);
  }

  public playMechFall() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.8);
    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    this.cleanupNode(osc, gain);
    osc.start(now);
    osc.stop(now + 0.85);
  }

  public playElimination() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.5);
    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    this.cleanupNode(osc, gain);
    osc.start(now);
    osc.stop(now + 0.55);

    this.playNoiseBurst(0.3, 0.4);
  }

  public playVictory() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    // Fanfare chords: C5 -> E5 -> G5 -> C6
    const notes = [523.25, 659.25, 783.99, 1046.50];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startTime = now + idx * 0.12;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0.3, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.7);

      osc.connect(gain);
      gain.connect(this.sfxGain!);

      this.cleanupNode(osc, gain);
      osc.start(startTime);
      osc.stop(startTime + 0.7);
    });
  }

  public playDefeat() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    // Low dissonant fall
    const notes = [220, 207.65, 196, 174.61];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startTime = now + idx * 0.16;

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0.3, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.6);

      osc.connect(gain);
      gain.connect(this.sfxGain!);

      this.cleanupNode(osc, gain);
      osc.start(startTime);
      osc.stop(startTime + 0.6);
    });
  }

  private playNoiseBurst(
    duration: number,
    volume: number,
    cutoff = 1200,
    filterType: BiquadFilterType = 'lowpass',
    delaySeconds = 0
  ) {
    if (!this.ctx || !this.sfxGain) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    if (bufferSize <= 0) return;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    const startTime = this.ctx.currentTime + delaySeconds;
    filter.frequency.setValueAtTime(cutoff, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    this.cleanupNode(noise, filter, gain);
    noise.start(startTime);
    noise.stop(startTime + duration);
  }

  public cleanup() {
    if (this.ctx && this.ctx.state !== 'closed') {
      try {
        this.ctx.close();
      } catch {
        // audio context close error
      }
      this.ctx = null;
    }
    this.masterGain = null;
    this.sfxGain = null;
    this.initialized = false;
    SoundManager.instance = null;
  }
}
