import { GAME_CONFIG, EVENTS } from '../config/GameConfig.js';
import { BEE_STATES } from '../entities/Bee.js';

/**
 * Resolves Sting attacks and swept Sting Dash multi-hit attacks against shoppers.
 */
export class StingSystem {
  constructor(eventBus) {
    this.eventBus = eventBus;
  }

  update(player, shoppers, collisionSystem, effects, camera) {
    // 1. Standard Sting attack (Space)
    if (player.state === BEE_STATES.STINGING && !player.stingHitApplied) {
      const hb = player.getStingHitbox();
      let hitTarget = null;
      let bestDistSq = Infinity;

      for (let i = 0; i < shoppers.length; i++) {
        const s = shoppers[i];
        if (collisionSystem.circlesOverlap(hb.x, hb.y, hb.radius, s.x, s.y, s.radius)) {
          const dSq = (s.x - hb.x) ** 2 + (s.y - hb.y) ** 2;
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            hitTarget = s;
          }
        }
      }

      if (hitTarget) {
        player.stingHitApplied = true;
        hitTarget.sting(player.x, player.y);
        effects.emitStingImpact(hitTarget.x, hitTarget.y);
        camera.shake(6, 0.14);
        this.eventBus.emit(EVENTS.SHOPPER_STUNG, {
          shopper: hitTarget,
          viaDash: false,
          x: hitTarget.x,
          y: hitTarget.y
        });
      }
    }

    // 2. Active Sting Dash swept multi-hit window
    if (player.isDashHitboxActive()) {
      for (let i = 0; i < shoppers.length; i++) {
        const s = shoppers[i];
        if (player.dashHitShoppers.has(s.id)) continue;

        if (
          collisionSystem.segmentCircleOverlap(
            player.prevX,
            player.prevY,
            player.x,
            player.y,
            GAME_CONFIG.player.dashHitRadius,
            s.x,
            s.y,
            s.radius
          )
        ) {
          player.dashHitShoppers.add(s.id);
          player.dashHitCount += 1;
          s.sting(player.x, player.y);
          effects.emitDashHit(s.x, s.y);
          camera.shake(7 + Math.min(player.dashHitCount, 4) * 1.5, 0.16);
          this.eventBus.emit(EVENTS.DASH_HIT, {
            shopper: s,
            hitCount: player.dashHitCount,
            x: s.x,
            y: s.y
          });
          this.eventBus.emit(EVENTS.SHOPPER_STUNG, {
            shopper: s,
            viaDash: true,
            hitCount: player.dashHitCount,
            x: s.x,
            y: s.y
          });
        }
      }
    }
  }
}
