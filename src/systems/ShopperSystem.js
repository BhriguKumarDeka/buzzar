import { GAME_CONFIG } from '../config/GameConfig.js';
import { Shopper } from '../entities/Shopper.js';
import { MARKET_LAYOUT } from '../world/MarketLayout.js';

/**
 * Manages shopper spawning, archetype distribution, updates, separation, and post-physics checks.
 */
export class ShopperSystem {
  constructor() {
    this.shoppers = [];
  }

  reset() {
    this.shoppers = [];
    const spawns = [...MARKET_LAYOUT.shopperSpawns];
    for (let i = spawns.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [spawns[i], spawns[j]] = [spawns[j], spawns[i]];
    }

    const count = Math.min(GAME_CONFIG.shoppers.targetCount, spawns.length);
    for (let i = 0; i < count; i++) {
      const pos = spawns[i];
      const archetype = this.pickArchetype(i);
      this.shoppers.push(new Shopper(i + 1, pos.x, pos.y, archetype));
    }
  }

  pickArchetype(idx) {
    const mod = idx % 10;
    if (mod === 2 || mod === 6 || mod === 9) return 'sprinter';
    if (mod === 4 || mod === 8) return 'heavy';
    return 'regular';
  }

  update(dt, player, market, collisionSystem) {
    for (let i = 0; i < this.shoppers.length; i++) {
      const s = this.shoppers[i];
      s.update(dt, player, market.obstacles);
      collisionSystem.resolveObstacles(s, market.obstacles);
    }

    const sepDist = GAME_CONFIG.shoppers.separationRadius;
    for (let i = 0; i < this.shoppers.length; i++) {
      for (let j = i + 1; j < this.shoppers.length; j++) {
        collisionSystem.resolveCirclePair(this.shoppers[i], this.shoppers[j], sepDist);
      }
    }

    // Re-clamp against solid stalls after separation and compute true displacement
    for (let i = 0; i < this.shoppers.length; i++) {
      const s = this.shoppers[i];
      collisionSystem.resolveObstacles(s, market.obstacles);
      s.postPhysicsStep(dt);
    }
  }

  render(ctx, camera, assets, animator) {
    for (let i = 0; i < this.shoppers.length; i++) {
      const s = this.shoppers[i];
      if (camera.isVisible(s.x, s.y, 90)) {
        s.render(ctx, assets, animator);
      }
    }
  }
}
