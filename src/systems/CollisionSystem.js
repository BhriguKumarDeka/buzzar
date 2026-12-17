/**
 * Simple circle and AABB collision resolution utilities.
 */
export class CollisionSystem {
  constructor(worldWidth, worldHeight) {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
  }

  /**
   * Resolves a circle entity against world bounds and static colliders.
   * Returns true if a collision occurred.
   */
  resolveObstacles(entity, obstacles, padding = 6) {
    let hit = false;

    // World boundaries
    const minX = entity.radius + padding;
    const maxX = this.worldWidth - entity.radius - padding;
    const minY = entity.radius + padding;
    const maxY = this.worldHeight - entity.radius - padding;

    if (entity.x < minX) {
      entity.x = minX;
      hit = true;
    } else if (entity.x > maxX) {
      entity.x = maxX;
      hit = true;
    }
    if (entity.y < minY) {
      entity.y = minY;
      hit = true;
    } else if (entity.y > maxY) {
      entity.y = maxY;
      hit = true;
    }

    // Static obstacles (box or circle)
    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      if (obs.shape === 'circle') {
        const dx = entity.x - obs.x;
        const dy = entity.y - obs.y;
        const minDist = entity.radius + obs.radius;
        const distSq = dx * dx + dy * dy;
        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq) || 0.001;
          const overlap = minDist - dist;
          entity.x += (dx / dist) * overlap;
          entity.y += (dy / dist) * overlap;
          hit = true;
        }
      } else {
        // AABB collider: { x, y, w, h }
        const closestX = Math.max(obs.x, Math.min(entity.x, obs.x + obs.w));
        const closestY = Math.max(obs.y, Math.min(entity.y, obs.y + obs.h));
        const dx = entity.x - closestX;
        const dy = entity.y - closestY;
        const distSq = dx * dx + dy * dy;

        if (distSq < entity.radius * entity.radius) {
          if (distSq > 0.0001) {
            const dist = Math.sqrt(distSq);
            const overlap = entity.radius - dist;
            entity.x += (dx / dist) * overlap;
            entity.y += (dy / dist) * overlap;
          } else {
            // Center is inside AABB: push out along nearest edge
            const leftPen = entity.x - obs.x;
            const rightPen = obs.x + obs.w - entity.x;
            const topPen = entity.y - obs.y;
            const bottomPen = obs.y + obs.h - entity.y;
            const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
            if (minPen === leftPen) entity.x = obs.x - entity.radius;
            else if (minPen === rightPen) entity.x = obs.x + obs.w + entity.radius;
            else if (minPen === topPen) entity.y = obs.y - entity.radius;
            else entity.y = obs.y + obs.h + entity.radius;
          }
          hit = true;
        }
      }
    }

    return hit;
  }

  /**
   * Soft separation between two dynamic circle entities.
   */
  resolveCirclePair(a, b, minDist, weightA = 0.5, weightB = 0.5) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const distSq = dx * dx + dy * dy;
    if (distSq >= minDist * minDist || distSq < 0.00001) return false;
    const dist = Math.sqrt(distSq);
    const overlap = minDist - dist;
    const nx = dx / dist;
    const ny = dy / dist;
    a.x -= nx * overlap * weightA;
    a.y -= ny * overlap * weightA;
    b.x += nx * overlap * weightB;
    b.y += ny * overlap * weightB;
    return true;
  }

  circlesOverlap(ax, ay, ar, bx, by, br) {
    const dx = bx - ax;
    const dy = by - ay;
    const r = ar + br;
    return dx * dx + dy * dy <= r * r;
  }
}
