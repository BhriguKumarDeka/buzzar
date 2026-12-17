import { GAME_CONFIG, EVENTS } from '../config/GameConfig.js';
import { BEE_STATES } from '../entities/Bee.js';
import { SHOPPER_STATES } from '../entities/Shopper.js';

/**
 * Resolves automatic contact stings on shopper bump and swept Sting Dash multi-hit attacks.
 */
export class StingSystem {
  constructor(eventBus) {
    this.eventBus = eventBus;
  }

  update(player, shoppers, collisionSystem, effects, camera) {
    if (!player.canAct()) return;

    // 1. Active Sting Dash (Space) swept multi-hit window — slices through crowds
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
      return;
    }

    // 2. Automatic contact sting when flying into / hitting a shopper
    if (
      player.state === BEE_STATES.DASHING ||
      player.state === BEE_STATES.RECOVERING ||
      player.stingCooldownTimer > 0
    ) {
      return;
    }

    for (let i = 0; i < shoppers.length; i++) {
      const s = shoppers[i];
      // Avoid re-stinging a shopper already reeling from an immediate sting
      if (s.state === SHOPPER_STATES.STUNG) continue;

      if (
        collisionSystem.segmentCircleOverlap(
          player.prevX,
          player.prevY,
          player.x,
          player.y,
          player.radius + 8,
          s.x,
          s.y,
          s.radius
        )
      ) {
        if (player.triggerContactSting(s.x, s.y)) {
          s.sting(player.x, player.y);
          effects.emitStingImpact(s.x, s.y);
          camera.shake(6, 0.14);
          this.eventBus.emit(EVENTS.SHOPPER_STUNG, {
            shopper: s,
            viaDash: false,
            x: s.x,
            y: s.y
          });
        }
        break;
      }
    }
  }
}
