import { AxialCoord, TileRuntime, TileState, Vec3 } from '../types/game';
import { ARENA_TUNING } from '../config/tuning';

export class TileGrid {
  public tiles: Map<string, TileRuntime> = new Map();
  public collapseTimer = 0;
  public collapseWarningRing: number | null = null;
  public collapseWarningTimer = 0;
  private destroyedCount = 0;

  constructor() {
    this.generate();
  }

  public static coordKey(coord: AxialCoord): string {
    return `${coord.q},${coord.r}`;
  }

  public static hexDistance(a: AxialCoord, b: AxialCoord = { q: 0, r: 0 }): number {
    const dq = a.q - b.q;
    const dr = a.r - b.r;
    const ds = -dq - dr;
    return Math.max(Math.abs(dq), Math.abs(dr), Math.abs(ds));
  }

  public static axialToWorld(coord: AxialCoord, hexSize = ARENA_TUNING.hexSize): Vec3 {
    const x = hexSize * Math.sqrt(3) * (coord.q + coord.r / 2);
    const z = hexSize * 1.5 * coord.r;
    return { x, y: 0, z };
  }

  public static worldToAxial(world: { x: number; z: number }, hexSize = ARENA_TUNING.hexSize): AxialCoord {
    const q_frac = (Math.sqrt(3) / 3 * world.x - 1 / 3 * world.z) / hexSize;
    const r_frac = (2 / 3 * world.z) / hexSize;
    return TileGrid.cubeRound(q_frac, r_frac);
  }

  private static cubeRound(q_frac: number, r_frac: number): AxialCoord {
    const s_frac = -q_frac - r_frac;

    let q = Math.round(q_frac);
    let r = Math.round(r_frac);
    let s = Math.round(s_frac);

    const q_diff = Math.abs(q - q_frac);
    const r_diff = Math.abs(r - r_frac);
    const s_diff = Math.abs(s - s_frac);

    if (q_diff > r_diff && q_diff > s_diff) {
      q = -r - s;
    } else if (r_diff > s_diff) {
      r = -q - s;
    }

    return { q, r };
  }

  public generate() {
    this.tiles.clear();
    this.collapseTimer = 0;
    this.collapseWarningRing = null;
    this.collapseWarningTimer = 0;
    this.destroyedCount = 0;

    const radius = ARENA_TUNING.platformRadius;
    for (let q = -radius; q <= radius; q++) {
      const r1 = Math.max(-radius, -q - radius);
      const r2 = Math.min(radius, -q + radius);
      for (let r = r1; r <= r2; r++) {
        const coord: AxialCoord = { q, r };
        const id = TileGrid.coordKey(coord);
        const worldPosition = TileGrid.axialToWorld(coord);
        this.tiles.set(id, {
          id,
          coord,
          state: 'intact',
          stateTime: 0,
          fallDelay: ARENA_TUNING.crackDelay,
          worldPosition: { ...worldPosition },
          fallSpeed: 0,
          rotationOffset: {
            x: (Math.random() - 0.5) * 0.4,
            y: (Math.random() - 0.5) * 0.4,
            z: (Math.random() - 0.5) * 0.4,
          },
          dwellTimer: 0,
          isCollapseWarning: false,
        });
      }
    }
  }

  public getTileAt(coord: AxialCoord): TileRuntime | undefined {
    return this.tiles.get(TileGrid.coordKey(coord));
  }

  public getTileAtWorld(pos: { x: number; z: number }): TileRuntime | undefined {
    const coord = TileGrid.worldToAxial(pos);
    return this.getTileAt(coord);
  }

  public isSupported(pos: { x: number; z: number }): boolean {
    const tile = this.getTileAtWorld(pos);
    if (!tile) return false;
    return tile.state === 'intact' || (tile.state === 'cracked' && tile.stateTime < tile.fallDelay);
  }

  public crackTile(tile: TileRuntime, onCrack?: (tile: TileRuntime) => void): boolean {
    if (tile.state === 'intact') {
      tile.state = 'cracked';
      tile.stateTime = 0;
      tile.fallDelay = ARENA_TUNING.crackDelay;
      tile.isCollapseWarning = false;
      onCrack?.(tile);
      return true;
    }
    return false;
  }

  public accelerateTile(tile: TileRuntime) {
    if (tile.state === 'cracked') {
      const timeLeft = tile.fallDelay - tile.stateTime;
      if (timeLeft > ARENA_TUNING.shockwaveAcceleratedCrackDelay) {
        tile.fallDelay = tile.stateTime + ARENA_TUNING.shockwaveAcceleratedCrackDelay;
      }
    }
  }

  public crackRadius(
    center: { x: number; z: number },
    radius: number,
    onCrack?: (tile: TileRuntime) => void,
    excludeCoord?: AxialCoord
  ): number {
    let affected = 0;
    for (const tile of this.tiles.values()) {
      if (tile.state === 'gone' || tile.state === 'falling') continue;
      if (excludeCoord && tile.coord.q === excludeCoord.q && tile.coord.r === excludeCoord.r) {
        continue; // LOW-01: Exclude tile directly beneath stomper on first shockwave
      }
      const dx = tile.worldPosition.x - center.x;
      const dz = tile.worldPosition.z - center.z;
      const dist = Math.hypot(dx, dz);
      // tile radius ~ 1.0
      if (dist <= radius + ARENA_TUNING.hexSize * 0.6) {
        if (tile.state === 'intact') {
          if (this.crackTile(tile, onCrack)) {
            affected++;
          }
        } else if (tile.state === 'cracked') {
          this.accelerateTile(tile);
          affected++;
        }
      }
    }
    return affected;
  }

  public update(
    dt: number,
    onCrack?: (tile: TileRuntime) => void,
    onFall?: (tile: TileRuntime) => void,
    occupiedTileIds?: Set<string>
  ) {
    // 1. Collapse wave management
    this.collapseTimer += dt;
    const outermost = this.getOutermostIntactRing();

    // MED-05: When only core remains (outermost <= 1), halt collapse timer progression
    if (outermost <= 1) {
      this.collapseTimer = 0;
      this.collapseWarningRing = null;
    } else if (
      this.collapseWarningRing === null &&
      this.collapseTimer >= ARENA_TUNING.collapseWaveInterval - ARENA_TUNING.collapseWaveWarning
    ) {
      this.collapseWarningRing = outermost;
      this.collapseWarningTimer = ARENA_TUNING.collapseWaveWarning;
      this.setRingWarning(outermost, true);
    }

    if (this.collapseWarningRing !== null) {
      this.collapseWarningTimer -= dt;
      if (this.collapseWarningTimer <= 0) {
        // Trigger crack on the warning ring
        this.crackRing(this.collapseWarningRing, onCrack);
        this.setRingWarning(this.collapseWarningRing, false);
        this.collapseWarningRing = null;
        this.collapseTimer = 0;
      }
    }

    // HIGH-05: Smoothly decay dwell timers on unoccupied intact tiles
    if (occupiedTileIds) {
      for (const tile of this.tiles.values()) {
        if (tile.state === 'intact' && !occupiedTileIds.has(tile.id) && tile.dwellTimer > 0) {
          tile.dwellTimer = Math.max(0, tile.dwellTimer - dt * 2.0);
        }
      }
    }

    // 2. Tile lifecycles
    for (const tile of this.tiles.values()) {
      if (tile.state === 'cracked') {
        tile.stateTime += dt;
        if (tile.stateTime >= tile.fallDelay) {
          tile.state = 'falling';
          tile.stateTime = 0;
          this.destroyedCount++;
          onFall?.(tile);
        }
      } else if (tile.state === 'falling') {
        tile.stateTime += dt;
        tile.fallSpeed += 24.0 * dt;
        tile.worldPosition.y -= tile.fallSpeed * dt;

        if (tile.stateTime >= ARENA_TUNING.fallingAnimationTime || tile.worldPosition.y < -30) {
          tile.state = 'gone';
        }
      }
    }
  }

  public getOutermostIntactRing(): number {
    let maxRing = 0;
    for (const tile of this.tiles.values()) {
      if (tile.state === 'intact') {
        const ring = TileGrid.hexDistance(tile.coord);
        if (ring > maxRing) {
          maxRing = ring;
        }
      }
    }
    return maxRing;
  }

  private setRingWarning(ring: number, warning: boolean) {
    for (const tile of this.tiles.values()) {
      if (tile.state === 'intact' && TileGrid.hexDistance(tile.coord) === ring) {
        tile.isCollapseWarning = warning;
      }
    }
  }

  private crackRing(ring: number, onCrack?: (tile: TileRuntime) => void) {
    for (const tile of this.tiles.values()) {
      if (tile.state === 'intact' && TileGrid.hexDistance(tile.coord) === ring) {
        this.crackTile(tile, onCrack);
      }
    }
  }

  public getDestroyedCount(): number {
    return this.destroyedCount;
  }

  public getRemainingIntactCount(): number {
    let count = 0;
    for (const tile of this.tiles.values()) {
      if (tile.state === 'intact' || (tile.state === 'cracked' && tile.stateTime < tile.fallDelay)) {
        count++;
      }
    }
    return count;
  }
}
