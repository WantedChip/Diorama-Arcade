/**
 * Phantom Protocol Procedural Web Audio Sound Engine
 * Synthesizes spy-tech stealth SFX without external asset dependencies.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private isMuted: boolean = false;
  private volume: number = 0.7;
  private alarmOscillator: OscillatorNode | null = null;
  private alarmGain: GainNode | null = null;

  // Heartbeat state
  private heartbeatTimer: ReturnType<typeof setTimeout> | null = null;
  private currentAwareness: number = 0;
  private isHeartbeatActive: boolean = false;

  // Lockdown Siren state
  private sirenOsc: OscillatorNode | null = null;
  private sirenLfo: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;

  constructor() {
    // Lazily initialized on first user gesture
  }

  private initCtx() {
    if (typeof window === 'undefined') return;
    if (!this.ctx || this.ctx.state === 'closed') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime);
    }
    if (muted) {
      this.stopHeartbeat();
      this.stopLockdownSiren();
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.isMuted) {
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    }
  }

  public setVolumes(master: number, sfx: number) {
    this.setVolume(master * sfx);
  }

  /**
   * Tension Heartbeat: Accelerates from 60 to 140 BPM when awareness > 70%
   */
  public updateTension(maxAwareness: number) {
    this.currentAwareness = maxAwareness;
    if (maxAwareness >= 70 && !this.isMuted) {
      if (!this.isHeartbeatActive) {
        this.isHeartbeatActive = true;
        this.scheduleHeartbeat();
      }
    } else {
      this.stopHeartbeat();
    }
  }

  private stopHeartbeat() {
    this.isHeartbeatActive = false;
    if (this.heartbeatTimer) {
      clearTimeout(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private scheduleHeartbeat() {
    if (!this.isHeartbeatActive || this.isMuted) return;
    this.playHeartbeatThump((this.currentAwareness - 70) / 30);

    const normalized = Math.max(0, Math.min(1, (this.currentAwareness - 70) / 30));
    const bpm = 60 + normalized * 80; // 60 to 140 BPM
    const intervalMs = (60 / bpm) * 1000;

    this.heartbeatTimer = setTimeout(() => {
      this.scheduleHeartbeat();
    }, intervalMs);
  }

  public playHeartbeatThump(intensity = 0.5) {
    this.initCtx();
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const t = this.ctx.currentTime;
    const clampedIntensity = Math.max(0.2, Math.min(1.0, intensity));

    // "Lub" (first beat, lower sub-bass 82Hz -> 38Hz)
    this.createBeat(t, 82, 38, 0.12, clampedIntensity * 0.45);

    // "Dub" (second beat, snappy 105Hz -> 42Hz)
    this.createBeat(t + 0.14, 105, 42, 0.09, clampedIntensity * 0.6);
  }

  private createBeat(time: number, startFreq: number, endFreq: number, duration: number, volume: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + duration);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(140, time);

    gain.gain.setValueAtTime(volume * this.volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + duration + 0.05);
  }

  /**
   * Continuous emergency lockdown siren with LFO modulation
   */
  public startLockdownSiren() {
    this.initCtx();
    if (!this.ctx || !this.masterGain || this.sirenOsc || this.isMuted) return;

    const t = this.ctx.currentTime;
    this.sirenOsc = this.ctx.createOscillator();
    this.sirenOsc.type = 'sawtooth';

    this.sirenLfo = this.ctx.createOscillator();
    this.sirenLfo.type = 'sine';
    this.sirenLfo.frequency.setValueAtTime(1.25, t); // 1.25 Hz siren sweep

    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(170, t); // +/- 170 Hz
    this.sirenOsc.frequency.setValueAtTime(650, t);
    this.sirenLfo.connect(this.sirenOsc.frequency);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, t);

    this.sirenGain = this.ctx.createGain();
    this.sirenGain.gain.setValueAtTime(0.001, t);
    this.sirenGain.gain.linearRampToValueAtTime(0.18 * this.volume, t + 0.3);

    this.sirenOsc.connect(filter);
    filter.connect(this.sirenGain);
    this.sirenGain.connect(this.masterGain);

    this.sirenLfo.start(t);
    this.sirenOsc.start(t);
  }

  public stopLockdownSiren() {
    if (!this.sirenOsc || !this.sirenGain || !this.ctx) return;
    const t = this.ctx.currentTime;
    this.sirenGain.gain.linearRampToValueAtTime(0.001, t + 0.4);
    const osc = this.sirenOsc;
    const lfo = this.sirenLfo;
    const gain = this.sirenGain;
    this.sirenOsc = null;
    this.sirenLfo = null;
    this.sirenGain = null;

    setTimeout(() => {
      try {
        osc?.stop();
        lfo?.stop();
        osc?.disconnect();
        lfo?.disconnect();
        gain?.disconnect();
      } catch {
        // ignore
      }
    }, 450);
  }

  public playCoinStrike(bounceIndex = 0) {
    this.initCtx();
    if (!this.ctx || !this.masterGain || this.isMuted) return;

    const t = this.ctx.currentTime;
    const baseFreqs = bounceIndex === 0
      ? [3120, 4840, 6210, 8450]
      : [3380, 5120, 6800, 9100];
    const volumeScale = (bounceIndex === 0 ? 0.22 : 0.09) * this.volume;
    const decayTime = bounceIndex === 0 ? 0.38 : 0.18;

    baseFreqs.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.96, t + decayTime);

      const partialVol = (volumeScale / (idx + 1)) * (1.0 - idx * 0.15);
      gain.gain.setValueAtTime(partialVol, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + decayTime);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t);
      osc.stop(t + decayTime + 0.02);
    });
  }

  public playCoinClink() {
    this.playCoinStrike(0);
  }

  public playFootstep(surface: 'marble' | 'carpet' | 'metal' | 'helipad', isRunning: boolean) {
    this.initCtx();
    if (!this.ctx || !this.masterGain || this.isMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    if (surface === 'marble') {
      // Crisp click
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isRunning ? 540 : 380, t);
      osc.frequency.exponentialRampToValueAtTime(80, t + 0.05);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1200, t);

      gain.gain.setValueAtTime(isRunning ? 0.22 : 0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t);
      osc.stop(t + 0.07);
    } else {
      // Muted thud for carpet/helipad
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(40, t + 0.04);

      gain.gain.setValueAtTime(isRunning ? 0.08 : 0.03, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t);
      osc.stop(t + 0.06);
    }
  }

  public playCoinThrow() {
    this.initCtx();
    if (!this.ctx || !this.masterGain || this.isMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, t);
    osc.frequency.exponentialRampToValueAtTime(950, t + 0.12);

    gain.gain.setValueAtTime(0.12, t);
    gain.gain.linearRampToValueAtTime(0.001, t + 0.15);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.16);
  }


  public playBreakerToggle() {
    this.initCtx();
    if (!this.ctx || !this.masterGain || this.isMuted) return;

    const t = this.ctx.currentTime;
    // Heavy mechanical switch + electrical buzz
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, t);
    osc.frequency.setValueAtTime(60, t + 0.05);

    gain.gain.setValueAtTime(0.28, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.25);
  }

  public playVentEnter() {
    this.initCtx();
    if (!this.ctx || !this.masterGain || this.isMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.25);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600, t);

    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.3);
  }

  public playVentExit() {
    this.initCtx();
    if (!this.ctx || !this.masterGain || this.isMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(350, t + 0.2);

    gain.gain.setValueAtTime(0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.25);
  }

  public playObjectivePickup() {
    this.initCtx();
    if (!this.ctx || !this.masterGain || this.isMuted) return;

    const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + idx * 0.08);

      gain.gain.setValueAtTime(0, t + idx * 0.08);
      gain.gain.linearRampToValueAtTime(0.2, t + idx * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.08 + 0.4);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t + idx * 0.08);
      osc.stop(t + idx * 0.08 + 0.45);
    });
  }

  public playSuspiciousAlert() {
    this.initCtx();
    if (!this.ctx || !this.masterGain || this.isMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(440, t);
    osc.frequency.exponentialRampToValueAtTime(620, t + 0.14);

    gain.gain.setValueAtTime(0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.22);
  }

  public playGuardAlert() {
    this.initCtx();
    if (!this.ctx || !this.masterGain || this.isMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(780, t);
    osc.frequency.setValueAtTime(980, t + 0.08);
    osc.frequency.setValueAtTime(660, t + 0.16);

    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.38);
  }

  public playAlarmPanelTrigger() {
    this.initCtx();
    if (!this.ctx || !this.masterGain || this.isMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(880, t);
    osc.frequency.setValueAtTime(440, t + 0.15);

    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.55);
  }

  public playExtractionTick(progress: number) {
    this.initCtx();
    if (!this.ctx || !this.masterGain || this.isMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(300 + progress * 500, t);

    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.06);
  }

  public playVictory() {
    this.initCtx();
    if (!this.ctx || !this.masterGain || this.isMuted) return;

    const t = this.ctx.currentTime;
    const chords = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chords.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + idx * 0.09);

      gain.gain.setValueAtTime(0, t + idx * 0.09);
      gain.gain.linearRampToValueAtTime(0.25, t + idx * 0.09 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.09 + 0.7);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t + idx * 0.09);
      osc.stop(t + idx * 0.09 + 0.75);
    });
  }

  public playFailure() {
    this.initCtx();
    if (!this.ctx || !this.masterGain || this.isMuted) return;

    const t = this.ctx.currentTime;
    [220, 207.65, 196, 174.61].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t + idx * 0.14);

      gain.gain.setValueAtTime(0.25, t + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.14 + 0.35);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t + idx * 0.14);
      osc.stop(t + idx * 0.14 + 0.4);
    });
  }

  public playUIClick() {
    this.initCtx();
    if (!this.ctx || !this.masterGain || this.isMuted) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, t);
    osc.frequency.exponentialRampToValueAtTime(300, t + 0.03);

    gain.gain.setValueAtTime(0.07, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.05);
  }

  public stopAll() {
    this.stopHeartbeat();
    this.stopLockdownSiren();
    if (this.alarmOscillator) {
      try {
        this.alarmOscillator.stop();
        this.alarmOscillator.disconnect();
      } catch {
        // ignore
      }
      this.alarmOscillator = null;
    }
  }

  public destroy() {
    this.stopAll();
    if (this.ctx) {
      try {
        this.ctx.close();
      } catch {
        // ignore
      }
      this.ctx = null;
    }
    this.masterGain = null;
  }
}

export const soundEngine = new SoundEngine();
