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
    this.rushMode = false;
  }

  reset() {
    this.catchers = [];
    this.elapsedTime = 0;
    this.nextCatcherId = 1;
    this.rushMode = false;
    for (let i = 0; i < GAME_CONFIG.catchers.initialCount; i++) {
      this.spawnCatcher(i === 1 ? 'advanced' : 'regular', i);
    }
  }

  setRushMode(enabled) {
    this.rushMode = enabled;
  }

  alertAllToward(tx, ty) {
    for (let i = 0; i < this.catchers.length; i++) {
      const c = this.catchers[i];
      if (c.state === CATCHER_STATES.PATROL) {
        c.patrolTarget.x = tx;
        c.patrolTarget.y = ty;
        c.state = CATCHER_STATES.DETECT;
        c.stateTimer = 0.25;
      }
    }
  }

  sendSwatterForExposedBee(tx, ty, effects) {
    if (this.catchers.length === 0) return null;
    let best = null;
    let bestScore = Infinity;
    for (let i = 0; i < this.catchers.length; i++) {
      const c = this.catchers[i];
      const dist = Math.hypot(c.x - tx, c.y - ty);
      // Prefer a Swatter (regular) catcher when similarly close
      const score = c.archetypeKey === 'regular' ? dist * 0.85 : dist;
      if (score < bestScore) {
        bestScore = score;
        best = c;
      }
    }
    if (best) {
      best.rushTarget(tx, ty, GAME_CONFIG.panicThreshold.exposedDuration + 1.2);
      effects?.spawnPopup(best.x, best.y - 34, 'FOUND YOU!', '#ff5252', 1.15, 1.1);
    }
    return best;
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

    const maxCap = this.rushMode
      ? GAME_CONFIG.bazaarRush.maxCatchers
      : GAME_CONFIG.catchers.maxCount;
    const rushBonusCount = this.rushMode ? 2 : 0;
    const desiredCount = Math.min(
      maxCap,
      GAME_CONFIG.catchers.initialCount +
        rushBonusCount +
        Math.floor(this.elapsedTime / GAME_CONFIG.catchers.escalationInterval)
    );
    while (this.catchers.length < desiredCount) {
      const idx = this.catchers.length;
      const type = idx % 2 === 1 ? 'advanced' : 'regular';
      const spawned = this.spawnCatcher(type, idx);
      effects.spawnPopup(spawned.x, spawned.y - 36, 'NEW CATCHER!', '#ff5252', 1.05, 1.3);
      this.eventBus.emit(EVENTS.CATCHER_SPAWNED, {
        catcher: spawned,
        total: this.catchers.length
      });
    }

    const stepDt = this.rushMode ? dt * GAME_CONFIG.bazaarRush.catcherSpeedMultiplier : dt;
    for (let i = 0; i < this.catchers.length; i++) {
      const c = this.catchers[i];
      c.update(stepDt, player, market.obstacles);
      collisionSystem.resolveObstacles(c, market.obstacles);

      if (c.state === CATCHER_STATES.SWIPE && !c.swipeHitEvaluated && !player.isHiddenInTree) {
        const hb = c.getNetHitbox();
        // During active Sting Dash, only a direct center net hit catches the bee
        const effectiveRadius = player.isDashingActive()
          ? hb.radius * 0.65
          : hb.radius;

        if (
          collisionSystem.circlesOverlap(
            player.x,
            player.y,
            player.radius * 0.78,
            hb.x,
            hb.y,
            effectiveRadius
          )
        ) {
          c.swipeHitEvaluated = true;
          player.catchBee();
          return;
        }
      }
    }

    const sepDist = GAME_CONFIG.catchers.separationRadius;
    for (let i = 0; i < this.catchers.length; i++) {
      for (let j = i + 1; j < this.catchers.length; j++) {
        collisionSystem.resolveCirclePair(this.catchers[i], this.catchers[j], sepDist);
      }
    }
  }

  render(ctx, camera, assets, animator) {
    for (let i = 0; i < this.catchers.length; i++) {
      const c = this.catchers[i];
      if (camera.isVisible(c.x, c.y, 120)) {
        c.render(ctx, assets, animator);
      }
    }
  }
}
