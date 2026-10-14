import { Vec2, NavNode } from '../types/game';
import { NAV_NODES } from '../level/levelData';

export class NavigationGraph {
  private nodes: Record<string, NavNode> = NAV_NODES;

  public setNodes(nodes: Record<string, NavNode>) {
    this.nodes = nodes;
  }

  public getNode(id: string): NavNode | undefined {
    return this.nodes[id];
  }

  public getNearestNode(posOrX: Vec2 | number, maybeZ?: number): NavNode {
    const pos = typeof posOrX === 'number' ? { x: posOrX, z: maybeZ ?? 0 } : posOrX;
    const allNodes = Object.values(this.nodes);
    if (allNodes.length === 0) {
      return { id: 'fallback', position: { x: pos.x, z: pos.z }, neighbors: [] };
    }

    let nearest: NavNode = allNodes[0];
    let minDist = Infinity;

    for (const node of allNodes) {
      const dist = Math.hypot(pos.x - node.position.x, pos.z - node.position.z);
      if (dist < minDist) {
        minDist = dist;
        nearest = node;
      }
    }

    return nearest;
  }

  /**
   * Shortest path between startNodeId and endNodeId using BFS/Dijkstra
   */
  public findPath(startNodeId: string, endNodeId: string): Vec2[] {
    if (startNodeId === endNodeId) {
      const node = this.nodes[startNodeId];
      return node ? [{ x: node.position.x, z: node.position.z }] : [];
    }

    const queue: string[] = [startNodeId];
    const visited = new Set<string>([startNodeId]);
    const parent = new Map<string, string>();

    let found = false;

    while (queue.length > 0) {
      const currentId = queue.shift()!;
      if (currentId === endNodeId) {
        found = true;
        break;
      }

      const node = this.nodes[currentId];
      if (!node) continue;

      for (const neighborId of node.neighbors) {
        if (!visited.has(neighborId)) {
          visited.add(neighborId);
          parent.set(neighborId, currentId);
          queue.push(neighborId);
        }
      }
    }

    if (!found) {
      const start = this.nodes[startNodeId];
      return start ? [{ x: start.position.x, z: start.position.z }] : [];
    }

    // Reconstruct path
    const pathIds: string[] = [];
    let curr: string | undefined = endNodeId;
    while (curr) {
      pathIds.unshift(curr);
      curr = parent.get(curr);
    }

    return pathIds.map((id) => ({
      x: this.nodes[id].position.x,
      z: this.nodes[id].position.z,
    }));
  }

  /**
   * Find path from free-world coordinate to another free-world coordinate via nav graph
   */
  public findWorldPath(from: Vec2, to: Vec2): Vec2[] {
    const startNode = this.getNearestNode(from);
    const endNode = this.getNearestNode(to);

    if (!startNode || !endNode || startNode.id === 'fallback' || endNode.id === 'fallback') {
      return [{ x: to.x, z: to.z }];
    }

    const graphPath = this.findPath(startNode.id, endNode.id);
    return [...graphPath, { x: to.x, z: to.z }];
  }
}
