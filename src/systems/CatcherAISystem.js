import { GAME_CONFIG, EVENTS } from '../config/GameConfig.js';
import { BeeCatcher, CATCHER_STATES } from '../entities/BeeCatcher.js';
import { MARKET_LAYOUT } from '../world/MarketLayout.js';

/**
 * Manages Bee Catcher spawning, difficulty escalation, separation, and net capture checks.
 */
export class CatcherAISystem {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.catchers = [];
    this.elapsedTime = 0;
    this.nextCatcherId = 1;
  }

  reset() {
    this.catchers = [];
    this.elapsedTime = 0;
    this.nextCatcherId = 1;
    for (let i = 0; i < GAME_CONFIG.catchers.initialCount; i++) {
      this.spawnCatcher(i === 1 ? 'advanced' : 'regular', i);
    }
  }

  spawnCatcher(archetypeKey, spawnIdx) {
    const spawns = MARKET_LAYOUT.catcherSpawns;
    const pos = spawns[spawnIdx % spawns.length];
    const catcher = new BeeCatcher(
      this.nextCatcherId++,
      pos.x,
      pos.y,
      archetypeKey,
      this.eventBus
    );
    this.catchers.push(catcher);
    return catcher;
  }

  update(dt, player, market, collisionSystem, effects) {
    this.elapsedTime += dt;

    // Gradually escalate catcher count up to maxCount
    const desiredCount = Math.min(
      GAME_CONFIG.catchers.maxCount,
      GAME_CONFIG.catchers.initialCount +
        Math.floor(this.elapsedTime / GAME_CONFIG.catchers.escalationInterval)
    );
    while (this.catchers.length < desiredCount) {
      const idx = this.catchers.length;
      const type = idx % 2 === 1 ? 'advanced' : 'regular';
      const spawned = this.spawnCatcher(type, idx);
      effects.spawnPopup(spawned.x, spawned.y - 36, 'NEW CATCHER!', '#ff5252', 1.05, 1.3);
    }

    // Update each catcher
    for (let i = 0; i < this.catchers.length; i++) {
      const c = this.catchers[i];
      c.update(dt, player, market.obstacles);
      collisionSystem.resolveObstacles(c, market.obstacles);

      // Evaluate net swipe capture or dodge reward
      if (c.state === CATCHER_STATES.SWIPE && !c.swipeHitEvaluated) {
        c.swipeHitEvaluated = true;
        const hb = c.getNetHitbox();
        // Player dashing out is immune only if outside net radius; fair check against bee center
        if (collisionSystem.circlesOverlap(player.x, player.y, player.radius * 0.78, hb.x, hb.y, hb.radius)) {
          player.catchBee();
          return;
        } else {
          // Player was near the net and dodged it!
          const nearDist = Math.hypot(player.x - hb.x, player.y - hb.y);
          if (nearDist < hb.radius + 78 && !c.dodgeAwarded) {
            c.dodgeAwarded = true;
            this.eventBus.emit(EVENTS.CATCHER_DODGED, {
              x: player.x,
              y: player.y
            });
          }
        }
      }
    }

    // Separation between catchers so they flank rather than stacking
    const sepDist = GAME_CONFIG.catchers.separationRadius;
    for (let i = 0; i < this.catchers.length; i++) {
      for (let j = i + 1; j < this.catchers.length; j++) {
        collisionSystem.resolveCirclePair(this.catchers[i], this.catchers[j], sepDist);
      }
    }
  }

  render(ctx, camera, assets) {
    for (let i = 0; i < this.catchers.length; i++) {
      const c = this.catchers[i];
      if (camera.isVisible(c.x, c.y, 120)) {
        c.render(ctx, assets);
      }
    }
  }
}
