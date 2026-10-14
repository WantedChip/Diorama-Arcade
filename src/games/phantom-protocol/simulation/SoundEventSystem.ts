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
   * Find sounds audible at guard position, accounting for guard hearing radius
   * and 75% sound dampening when occluded by solid walls (BUG-PP-07).
   */
  public getSoundsNear(
    guardPos: Vec3,
    guardHearingRadius: number,
    collision?: { hasLineOfSight: (x1: number, z1: number, x2: number, z2: number) => boolean }
  ): SoundEvent[] {
    const heard: SoundEvent[] = [];
    for (const ev of this.events) {
      const dist = Math.hypot(guardPos.x - ev.position.x, guardPos.z - ev.position.z);
      const hasLos = collision ? collision.hasLineOfSight(guardPos.x, guardPos.z, ev.position.x, ev.position.z) : true;
      // 75% dampening if blocked by solid walls (radius reduced to 25%)
      const effectiveRadius = hasLos ? ev.radius : ev.radius * 0.25;

      if (dist <= effectiveRadius && dist <= guardHearingRadius) {
        heard.push(ev);
      }
    }
    return heard;
  }

  public clear() {
    this.events = [];
  }
}
