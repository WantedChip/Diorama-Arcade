import { SoundEvent, SoundEventType, Vec3 } from '../types/game';

export class SoundEventSystem {
  private events: SoundEvent[] = [];
  private nextId = 1;

  public emit(
    position: Vec3,
    radius: number,
    loudness: number,
    duration: number,
    sourceType: SoundEventType
  ): SoundEvent {
    const ev: SoundEvent = {
      id: `sound_${this.nextId++}_${Date.now()}`,
      position: { ...position },
      radius,
      loudness,
      duration,
      elapsed: 0,
      sourceType,
    };
    this.events.push(ev);
    return ev;
  }

  public update(dt: number) {
    for (let i = this.events.length - 1; i >= 0; i--) {
      const ev = this.events[i];
      ev.elapsed += dt;
      if (ev.elapsed >= ev.duration) {
        this.events.splice(i, 1);
      }
    }
  }

  public getActiveEvents(): readonly SoundEvent[] {
    return this.events;
  }

  /**
   * Find sounds audible at guard position
   */
  public getSoundsNear(guardPos: Vec3, guardHearingRadius: number): SoundEvent[] {
    const heard: SoundEvent[] = [];
    for (const ev of this.events) {
      // Distance check: guard within sound propagation radius + guard hearing sensitivity
      const dist = Math.hypot(guardPos.x - ev.position.x, guardPos.z - ev.position.z);
      if (dist <= ev.radius) {
        heard.push(ev);
      }
    }
    return heard;
  }

  public clear() {
    this.events = [];
  }
}
