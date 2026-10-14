class ProceduralAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private isEngineRunning = false;

  // Pre-allocated noise buffer for non-blocking procedural synthesis
  private sharedNoiseBuffer: AudioBuffer | null = null;

  // Atmospheric wind ambient loop
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private isWindRunning = false;

  private sfxVolume = 0.8;
  private masterVolume = 0.8;

  public init() {
    if (this.ctx && this.ctx.state !== 'closed') return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
      this.sfxGain.connect(this.masterGain);

      this.createSharedNoiseBuffer();
      this.setupEngineLoop();
      this.setupWindLoop();
    } catch {
      // Audio not supported or blocked
    }
  }

  private createSharedNoiseBuffer() {
    if (!this.ctx) return;
    try {
      const length = this.ctx.sampleRate * 2.0; // 2.0 seconds pre-allocated
      this.sharedNoiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = this.sharedNoiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        // Pink noise approximation filter
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        data[i] = (b0 + b1 + b2 + white * 0.5362) * 0.22;
      }
    } catch {
      // Ignore
    }
  }

  public setVolumes(master: number, sfx: number) {
    this.masterVolume = master;
    this.sfxVolume = sfx;
    if (this.ctx && this.ctx.state !== 'closed' && this.masterGain && this.sfxGain) {
      this.masterGain.gain.setTargetAtTime(master, this.ctx.currentTime, 0.05);
      this.sfxGain.gain.setTargetAtTime(sfx, this.ctx.currentTime, 0.05);
    }
  }

  public resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  private setupEngineLoop() {
    if (!this.ctx || !this.masterGain) return;
    try {
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.setValueAtTime(0, this.ctx.currentTime);

      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.setValueAtTime(140, this.ctx.currentTime);

      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.setValueAtTime(45, this.ctx.currentTime);

      this.engineOsc2 = this.ctx.createOscillator();
      this.engineOsc2.type = 'triangle';
      this.engineOsc2.frequency.setValueAtTime(90, this.ctx.currentTime);

      this.engineOsc.connect(this.engineFilter);
      this.engineOsc2.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);

      this.engineOsc.start();
      this.engineOsc2.start();
      this.isEngineRunning = true;
    } catch {
      // Ignore
    }
  }

  private setupWindLoop() {
    if (!this.ctx || !this.masterGain || !this.sharedNoiseBuffer) return;
    try {
      this.windGain = this.ctx.createGain();
      this.windGain.gain.setValueAtTime(0.02 * this.sfxVolume, this.ctx.currentTime);

      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'lowpass';
      this.windFilter.frequency.setValueAtTime(220, this.ctx.currentTime);

      this.windSource = this.ctx.createBufferSource();
      this.windSource.buffer = this.sharedNoiseBuffer;
      this.windSource.loop = true;

      this.windSource.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.masterGain);

      this.windSource.start();
      this.isWindRunning = true;
    } catch {
      // Ignore
    }
  }

  public updateAtmosphereAmbience(airspeedNorm: number, altitudeNorm: number) {
    if (!this.ctx || !this.isWindRunning || !this.windGain || !this.windFilter) return;
    const now = this.ctx.currentTime;
    const targetGain = (0.02 + airspeedNorm * 0.12 + altitudeNorm * 0.08) * this.sfxVolume;
    const targetCutoff = 180 + airspeedNorm * 650 + altitudeNorm * 300;

    this.windGain.gain.setTargetAtTime(targetGain, now, 0.2);
    this.windFilter.frequency.setTargetAtTime(targetCutoff, now, 0.25);
  }

  public updateEngineSound(throttleNorm: number, speedNorm: number) {
    if (!this.ctx || !this.isEngineRunning || !this.engineGain || !this.engineOsc || !this.engineFilter) return;
    const now = this.ctx.currentTime;
    const activity = Math.max(0.12, Math.abs(throttleNorm) * 0.7 + speedNorm * 0.3);
    const targetFreq = 42 + activity * 38;
    const targetFilter = 110 + activity * 160;
    const targetGain = 0.06 * this.sfxVolume * (0.4 + activity * 0.6);

    this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.1);
    this.engineFilter.frequency.setTargetAtTime(targetFilter, now, 0.15);
    this.engineGain.gain.setTargetAtTime(targetGain, now, 0.1);
  }

  public playUIClick() {
    this.init();
    this.resume();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(750, now);
    osc.frequency.exponentialRampToValueAtTime(1100, now + 0.06);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playHeavyBroadside(side: 'port' | 'starboard', isPlayer = true) {
    this.init();
    this.resume();
    if (!this.ctx || !this.sfxGain || !this.sharedNoiseBuffer) return;
    const now = this.ctx.currentTime;

    // 1. Stereo Panner (spatial separation for port vs starboard)
    let destinationNode: AudioNode = this.sfxGain;
    if (this.ctx.createStereoPanner) {
      try {
        const panner = this.ctx.createStereoPanner();
        panner.pan.setValueAtTime(side === 'port' ? -0.55 : 0.55, now);
        panner.connect(this.sfxGain);
        destinationNode = panner;
      } catch {
        destinationNode = this.sfxGain;
      }
    }

    // 2. Heavy Sub-Bass Sine Transient (120Hz -> 32Hz)
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(isPlayer ? 120 : 100, now);
    subOsc.frequency.exponentialRampToValueAtTime(32, now + 0.38);

    subGain.gain.setValueAtTime(isPlayer ? 0.75 : 0.45, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    subOsc.connect(subGain);
    subGain.connect(destinationNode);
    subOsc.start(now);
    subOsc.stop(now + 0.45);

    // 3. Gunpowder Blast using pre-computed shared noise buffer
    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = this.sharedNoiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isPlayer ? 550 : 420, now);
    filter.frequency.exponentialRampToValueAtTime(90, now + 0.55);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(isPlayer ? 0.65 : 0.35, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    noiseSource.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(destinationNode);
    noiseSource.start(now);
    noiseSource.stop(now + 0.6);
  }

  public playCannonFire(isPlayer = true) {
    this.playHeavyBroadside('starboard', isPlayer);
  }

  public playSteamWhistle() {
    this.init();
    this.resume();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'triangle';

    // Detuned Victorian steam whistle harmonic pair (880Hz and 886Hz)
    osc1.frequency.setValueAtTime(880, now);
    osc2.frequency.setValueAtTime(886, now);
    osc1.frequency.linearRampToValueAtTime(910, now + 0.15);
    osc1.frequency.linearRampToValueAtTime(880, now + 0.5);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.Q.setValueAtTime(4.0, now);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.3 * this.sfxVolume, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.7);
    osc2.stop(now + 0.7);
  }

  public playHarpoonFire() {
    this.init();
    this.resume();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Pneumatic hiss / snap
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(580, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.2);

    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  public playHarpoonHit() {
    this.init();
    this.resume();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Metallic latch clank
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(740, now + 0.08);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playImpact(isRearCrit = false) {
    this.init();
    this.resume();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isRearCrit ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(isRearCrit ? 220 : 160, now);
    osc.frequency.exponentialRampToValueAtTime(35, now + (isRearCrit ? 0.45 : 0.25));

    gain.gain.setValueAtTime(isRearCrit ? 0.55 : 0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isRearCrit ? 0.48 : 0.28));

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  public playExplosion() {
    this.init();
    this.resume();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Heavy rumble
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(15, now + 1.2);

    gain.gain.setValueAtTime(0.6, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 1.5);

    // Cascading noise using pre-allocated shared buffer
    if (this.sharedNoiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.sharedNoiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(80, now + 0.9);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.5, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(this.sfxGain);
      noise.start(now);
      noise.stop(now + 1.0);
    }
  }

  public playVictorySting() {
    this.init();
    this.resume();
    if (!this.ctx || !this.sfxGain) return;
    const notes = [261.63, 329.63, 392.0, 523.25, 659.25]; // C4, E4, G4, C5, E5
    notes.forEach((freq, idx) => {
      const now = this.ctx!.currentTime + idx * 0.14;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.75);
    });
  }

  public playDefeatSting() {
    this.init();
    this.resume();
    if (!this.ctx || !this.sfxGain) return;
    const notes = [220.0, 196.0, 174.61, 146.83]; // A3, G3, F3, D3
    notes.forEach((freq, idx) => {
      const now = this.ctx!.currentTime + idx * 0.22;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.95);
    });
  }

  public stopEngine() {
    if (this.engineGain && this.ctx && this.ctx.state !== 'closed') {
      this.engineGain.gain.setValueAtTime(0, this.ctx.currentTime);
    }
    if (this.windGain && this.ctx && this.ctx.state !== 'closed') {
      this.windGain.gain.setValueAtTime(0, this.ctx.currentTime);
    }
  }

  public dispose() {
    this.stopEngine();
    if (this.engineOsc) {
      try {
        this.engineOsc.stop();
        this.engineOsc.disconnect();
      } catch {
        // Ignore
      }
      this.engineOsc = null;
    }
    if (this.engineOsc2) {
      try {
        this.engineOsc2.stop();
        this.engineOsc2.disconnect();
      } catch {
        // Ignore
      }
      this.engineOsc2 = null;
    }
    this.isEngineRunning = false;

    if (this.windSource) {
      try {
        this.windSource.stop();
        this.windSource.disconnect();
      } catch {
        // Ignore
      }
      this.windSource = null;
    }
    this.isWindRunning = false;

    if (this.ctx) {
      try {
        this.ctx.close();
      } catch {
        // Ignore
      }
      this.ctx = null;
    }
    this.masterGain = null;
    this.sfxGain = null;
    this.engineGain = null;
    this.engineFilter = null;
    this.windGain = null;
    this.windFilter = null;
    this.sharedNoiseBuffer = null;
  }
}

export const audioSystem = new ProceduralAudioEngine();
