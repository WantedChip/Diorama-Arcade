import { useHubStore } from './store';

class SoundFxManager {
  private ctx: AudioContext | null = null;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getMasterGain(): number {
    const settings = useHubStore.getState().settings;
    if (!settings) return 0.5;
    const master = (settings.masterVolume ?? 80) / 100;
    const sfx = (settings.sfxVolume ?? 80) / 100;
    return master * sfx;
  }

  /**
   * Tactile mechanical switch click (for navigation, card select, tab switch)
   */
  public playClick(freq = 1200, duration = 0.02) {
    try {
      const gainMult = this.getMasterGain();
      if (gainMult <= 0.001) return;

      const ctx = this.getContext();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + duration);

      gain.gain.setValueAtTime(0.08 * gainMult, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // AudioContext unavailable or blocked
    }
  }

  /**
   * Ultra-short tactile tick for hovering interactive hardware elements
   */
  public playHoverTick(freq = 1800, duration = 0.008) {
    try {
      const gainMult = this.getMasterGain();
      if (gainMult <= 0.001) return;

      const ctx = this.getContext();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + duration);

      gain.gain.setValueAtTime(0.025 * gainMult, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // ignore
    }
  }

  /**
   * Mechanical relay toggle switch clack
   */
  public playToggle(active: boolean) {
    try {
      const gainMult = this.getMasterGain();
      if (gainMult <= 0.001) return;

      const ctx = this.getContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const freq1 = active ? 840 : 420;
      const freq2 = active ? 1260 : 280;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(freq1, now);
      osc.frequency.exponentialRampToValueAtTime(freq2, now + 0.035);

      gain.gain.setValueAtTime(0.04 * gainMult, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.035);
    } catch {
      // ignore
    }
  }

  /**
   * Low mechanical relay thump (for heavy actions, modal toggle, launch switch)
   */
  public playRelayThump() {
    try {
      const gainMult = this.getMasterGain();
      if (gainMult <= 0.001) return;

      const ctx = this.getContext();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.07);

      gain.gain.setValueAtTime(0.12 * gainMult, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.07);
    } catch {
      // ignore
    }
  }

  /**
   * Arming chime / simulation engage sequence
   */
  public playEngageChime() {
    try {
      const gainMult = this.getMasterGain();
      if (gainMult <= 0.001) return;

      const ctx = this.getContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const freqs = [440, 660, 880, 1320];

      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.04);

        gain.gain.setValueAtTime(0, now);
        gain.gain.setValueAtTime(0.07 * gainMult, now + idx * 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.04 + 0.18);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + idx * 0.04);
        osc.stop(now + idx * 0.04 + 0.18);
      });
    } catch {
      // ignore
    }
  }

  /**
   * Test relay tone sequence for the Hardware Calibration drawer
   */
  public playTestTone() {
    try {
      const gainMult = this.getMasterGain();
      if (gainMult <= 0.001) return;

      const ctx = this.getContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const tones = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6 chord

      tones.forEach((tone, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(tone, now + idx * 0.06);

        gain.gain.setValueAtTime(0.06 * gainMult, now + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.06 + 0.22);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.22);
      });
    } catch {
      // ignore
    }
  }
}

export const soundFx = new SoundFxManager();
export default soundFx;
