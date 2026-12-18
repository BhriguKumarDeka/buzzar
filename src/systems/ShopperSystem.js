import { GAME_CONFIG } from '../config/GameConfig.js';
import { Shopper } from '../entities/Shopper.js';
import { MARKET_LAYOUT } from '../world/MarketLayout.js';

/**
 * Manages shopper spawning, archetype distribution (including Dadaji & Bag Shopper),
 * updates, separation, newspaper swat hits, and post-physics checks.
 */
export class ShopperSystem {
  constructor() {
    this.shoppers = [];
    this.rushMode = false;
    this.nextId = 1;
  }

  reset() {
    this.shoppers = [];
    this.rushMode = false;
    this.nextId = 1;
    const spawns = [...MARKET_LAYOUT.shopperSpawns];
    for (let i = spawns.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [spawns[i], spawns[j]] = [spawns[j], spawns[i]];
    }

    const count = Math.min(GAME_CONFIG.shoppers.targetCount, spawns.length);
    for (let i = 0; i < count; i++) {
      const pos = spawns[i];
      const archetype = this.pickArchetype(i);
      this.shoppers.push(new Shopper(this.nextId++, pos.x, pos.y, archetype));
    }
  }

  setRushMode(enabled) {
    if (this.rushMode === enabled) return;
    this.rushMode = enabled;
    if (enabled) {
      const spawns = MARKET_LAYOUT.shopperSpawns;
      while (this.shoppers.length < GAME_CONFIG.bazaarRush.shopperTargetCount) {
        const idx = this.shoppers.length;
        const pos = spawns[idx % spawns.length];
        this.shoppers.push(new Shopper(this.nextId++, pos.x, pos.y, this.pickArchetype(idx)));
      }
    }
  }

  pickArchetype(idx) {
    const mod = idx % 11;
    if (mod === 1 || mod === 6) return 'dadaji';
    if (mod === 3 || mod === 8) return 'baglady';
    if (mod === 2 || mod === 9) return 'sprinter';
    if (mod === 4 || mod === 10) return 'heavy';
    return 'regular';
  }

  update(dt, player, market, collisionSystem, effects, camera) {
    for (let i = 0; i < this.shoppers.length; i++) {
      const s = this.shoppers[i];
      s.update(dt, player, market.obstacles);
      collisionSystem.resolveObstacles(s, market.obstacles);

      // Dadaji newspaper swat check against player bee
      if (s.swatState === 'STRIKE' && !s.swatHitEvaluated && player && typeof player.canAct === 'function') {
        if (player.canAct() && !player.isDashingActive()) {
          const hb = s.getSwatHitbox();
          if (collisionSystem.circlesOverlap(player.x, player.y, player.radius, hb.x, hb.y, hb.radius)) {
            s.swatHitEvaluated = true;
            player.stun(GAME_CONFIG.player.stunDuration);
            // Push bee away from newspaper swat
            const dx = player.x - s.x;
            const dy = player.y - s.y;
            const len = Math.hypot(dx, dy) || 1;
            player.vx = (dx / len) * 260;
            player.vy = (dy / len) * 260;
            if (effects) {
              effects.spawnRing(hb.x, hb.y, 10, 56, '#ff9800', 4, 0.28);
              effects.spawnBurst(player.x, player.y, 12, ['#ffeb3b', '#ff9800', '#ffffff'], 70, 200, 5, 0.35);
              effects.spawnPopup(player.x, player.y - 26, 'SWATTED!', '#ff9800', 1.15, 0.9);
            }
            if (camera) camera.shake(8, 0.2);
          }
        }
      }
    }

    const sepDist = GAME_CONFIG.shoppers.separationRadius;
    for (let i = 0; i < this.shoppers.length; i++) {
      for (let j = i + 1; j < this.shoppers.length; j++) {
        collisionSystem.resolveCirclePair(this.shoppers[i], this.shoppers[j], sepDist);
      }
    }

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
