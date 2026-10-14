import { AxialCoord, TileRuntime } from '../types/game';
import { ARENA_TUNING } from '../config/tuning';
import { TileGrid } from '../simulation/TileGrid';

export class SafeTileScorer {
  public static findBestSafeTile(
    currentPos: { x: number; z: number },
    grid: TileGrid,
    enemyPositions: { x: number; z: number }[]
  ): TileRuntime | null {
    let bestScore = -Infinity;
    let bestTile: TileRuntime | null = null;

    const maxRadius = ARENA_TUNING.platformRadius;

    for (const tile of grid.tiles.values()) {
      if (tile.state === 'gone' || tile.state === 'falling') continue;

      const ringDist = TileGrid.hexDistance(tile.coord);
      const distFromEdge = maxRadius - ringDist;

      // Distance to self
      const dx = tile.worldPosition.x - currentPos.x;
      const dz = tile.worldPosition.z - currentPos.z;
      const distToSelf = Math.hypot(dx, dz);

      // Cluster size: count intact neighbors
      let clusterSize = 0;
      let nearbyCracked = 0;
      const neighbors = [
        { q: tile.coord.q + 1, r: tile.coord.r },
        { q: tile.coord.q + 1, r: tile.coord.r - 1 },
        { q: tile.coord.q, r: tile.coord.r - 1 },
        { q: tile.coord.q - 1, r: tile.coord.r },
        { q: tile.coord.q - 1, r: tile.coord.r + 1 },
        { q: tile.coord.q, r: tile.coord.r + 1 },
      ];

      for (const n of neighbors) {
        const neighborTile = grid.getTileAt(n);
        if (neighborTile) {
          if (neighborTile.state === 'intact') clusterSize++;
          else if (neighborTile.state === 'cracked') nearbyCracked++;
        }
      }

      // Enemy pressure
      let minEnemyDist = 999;
      for (const ep of enemyPositions) {
        const ed = Math.hypot(tile.worldPosition.x - ep.x, tile.worldPosition.z - ep.z);
        if (ed < minEnemyDist) minEnemyDist = ed;
      }
      const enemyPressure = minEnemyDist < 5.0 ? (5.0 - minEnemyDist) : 0;

      // Status penalty
      const tileStatusPenalty = tile.state === 'cracked' ? 8.0 : 0;

      // Scoring formula
      const score =
        clusterSize * 2.5 +
        distFromEdge * 2.0 -
        nearbyCracked * 1.5 -
        distToSelf * 0.4 -
        enemyPressure * 1.2 -
        tileStatusPenalty;

      if (score > bestScore) {
        bestScore = score;
        bestTile = tile;
      }
    }

    return bestTile;
  }
}
