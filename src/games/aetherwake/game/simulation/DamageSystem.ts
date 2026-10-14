import { HitZone, Vec3 } from '../../types/game';
import { DAMAGE_TUNING } from '../../config/tuning';
import { Ship } from './Ship';
import { v3Dot, v3Sub } from '../../utils/math';

export class DamageSystem {
  /**
   * Determine which hit zone of the ship was struck
   * using relative hit position along the ship's local coordinates.
   */
  public static calculateHitZone(
    ship: Ship,
    impactPos: Vec3
  ): { zone: HitZone; multiplier: number; isEngineBay: boolean } {
    const fwd = ship.getForwardVector();
    const toHit = v3Sub(impactPos, ship.position);

    // Longitudinal position along forward axis (-shipLength/2 to +shipLength/2)
    // ship length is approximately 10 meters, so half-length is ~5
    const forwardProjection = v3Dot(toHit, fwd);
    const shipHalfLength = 5.0;
    const normalizedLongitudinal = forwardProjection / shipHalfLength; // -1 (stern) to +1 (bow)

    const verticalOffset = impactPos.y - ship.position.y;

    if (normalizedLongitudinal > 0.5) {
      // Front 25% -> Bow Armor
      return {
        zone: 'bow',
        multiplier: DAMAGE_TUNING.bowMultiplier * ship.config.armorFront,
        isEngineBay: false,
      };
    } else if (normalizedLongitudinal < -0.45) {
      // Rear 25% -> Engine Bay Weak Point!
      return {
        zone: 'engine',
        multiplier: DAMAGE_TUNING.engineMultiplier * ship.config.armorRear,
        isEngineBay: true,
      };
    } else if (verticalOffset > 1.8) {
      // Top hits -> Upper Deck
      return {
        zone: 'upper',
        multiplier: DAMAGE_TUNING.topMultiplier,
        isEngineBay: false,
      };
    } else if (verticalOffset < -1.8) {
      // Underbelly
      return {
        zone: 'underbelly',
        multiplier: DAMAGE_TUNING.bottomMultiplier,
        isEngineBay: false,
      };
    } else {
      // Mid Hull
      return {
        zone: 'mid',
        multiplier: DAMAGE_TUNING.sideMultiplier * ship.config.armorSide,
        isEngineBay: false,
      };
    }
  }

  /**
   * Calculate ramming damage when two ships collide
   */
  public static resolveRammingDamage(
    shipA: Ship,
    shipB: Ship,
    relativeSpeed: number
  ): { damageA: number; damageB: number } {
    if (relativeSpeed < DAMAGE_TUNING.minRamSpeed) {
      return { damageA: 0, damageB: 0 };
    }

    const baseDmg = DAMAGE_TUNING.ramBaseDamage + relativeSpeed * DAMAGE_TUNING.ramSpeedFactor;

    // Check if shipA rammed with prow into shipB
    const fwdA = shipA.getForwardVector();
    const toB = v3Sub(shipB.position, shipA.position);
    const dotA = v3Dot(fwdA, toB) / (Math.sqrt(toB.x * toB.x + toB.z * toB.z) || 1);

    const fwdB = shipB.getForwardVector();
    const toA = v3Sub(shipA.position, shipB.position);
    const dotB = v3Dot(fwdB, toA) / (Math.sqrt(toA.x * toA.x + toA.z * toA.z) || 1);

    let dmgOnA = baseDmg * 0.7;
    let dmgOnB = baseDmg * 0.7;

    if (dotA > 0.6) {
      // Ship A hit with prow
      dmgOnB *= 1.4;
      dmgOnA *= shipA.config.armorFront; // reinforced prow reduces self-damage
    }

    if (dotB > 0.6) {
      // Ship B hit with prow
      dmgOnA *= 1.4;
      dmgOnB *= shipB.config.armorFront;
    }

    return {
      damageA: Math.round(dmgOnA),
      damageB: Math.round(dmgOnB),
    };
  }
}
