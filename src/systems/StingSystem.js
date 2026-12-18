import { GAME_CONFIG, EVENTS } from '../config/GameConfig.js';
import { BEE_STATES } from '../entities/Bee.js';
import { CATCHER_STATES } from '../entities/BeeCatcher.js';
import { SHOPPER_STATES } from '../entities/Shopper.js';

/**
 * Resolves automatic contact stings and swept Sting Dash multi-hit attacks across shoppers,
 * Phalwala fruit vendors, and Bee Catchers.
 */
export class StingSystem {
  constructor(eventBus) {
    this.eventBus = eventBus;
  }

  update(player, shoppers, collisionSystem, effects, camera, vendors = [], catchers = []) {
    if (!player.canAct()) return;

    // 1. Active Sting Dash (Space) swept multi-hit window — slices through shoppers, vendors & catchers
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

      for (let i = 0; i < vendors.length; i++) {
        const v = vendors[i];
        const key = `v_${v.id}`;
        if (player.dashHitShoppers.has(key)) continue;
        if (
          collisionSystem.segmentCircleOverlap(
            player.prevX,
            player.prevY,
            player.x,
            player.y,
            GAME_CONFIG.player.dashHitRadius,
            v.x,
            v.y,
            v.radius
          ) &&
          v.sting(player.x, player.y)
        ) {
          player.dashHitShoppers.add(key);
          player.dashHitCount += 1;
          effects.emitDashHit(v.x, v.y);
          camera.shake(8, 0.16);
          this.eventBus.emit(EVENTS.DASH_HIT, { hitCount: player.dashHitCount, x: v.x, y: v.y });
          this.eventBus.emit(EVENTS.VENDOR_STUNG, {
            vendor: v,
            viaDash: true,
            hitCount: player.dashHitCount,
            x: v.x,
            y: v.y
          });
        }
      }

      for (let i = 0; i < catchers.length; i++) {
        const c = catchers[i];
        const key = `c_${c.id}`;
        if (player.dashHitShoppers.has(key) || c.state === CATCHER_STATES.SWIPE) continue;
        if (
          collisionSystem.segmentCircleOverlap(
            player.prevX,
            player.prevY,
            player.x,
            player.y,
            GAME_CONFIG.player.dashHitRadius,
            c.x,
            c.y,
            c.radius
          ) &&
          c.stingReaction(player.x, player.y)
        ) {
          player.dashHitShoppers.add(key);
          player.dashHitCount += 1;
          effects.emitDashHit(c.x, c.y);
          camera.shake(9, 0.18);
          this.eventBus.emit(EVENTS.DASH_HIT, { hitCount: player.dashHitCount, x: c.x, y: c.y });
          this.eventBus.emit(EVENTS.CATCHER_STUNG, {
            catcher: c,
            viaDash: true,
            hitCount: player.dashHitCount,
            x: c.x,
            y: c.y
          });
        }
      }
      return;
    }

    // 2. Automatic contact sting when flying into / hitting a character
    if (
      player.state === BEE_STATES.DASHING ||
      player.state === BEE_STATES.RECOVERING ||
      player.stingCooldownTimer > 0
    ) {
      return;
    }

    for (let i = 0; i < shoppers.length; i++) {
      const s = shoppers[i];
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
        return;
      }
    }

    for (let i = 0; i < vendors.length; i++) {
      const v = vendors[i];
      if (v.stungCooldownTimer > 0) continue;
      if (
        collisionSystem.segmentCircleOverlap(
          player.prevX,
          player.prevY,
          player.x,
          player.y,
          player.radius + 8,
          v.x,
          v.y,
          v.radius
        )
      ) {
        if (player.triggerContactSting(v.x, v.y) && v.sting(player.x, player.y)) {
          effects.emitStingImpact(v.x, v.y);
          camera.shake(7, 0.15);
          this.eventBus.emit(EVENTS.VENDOR_STUNG, {
            vendor: v,
            viaDash: false,
            x: v.x,
            y: v.y
          });
        }
        return;
      }
    }

    for (let i = 0; i < catchers.length; i++) {
      const c = catchers[i];
      if (
        c.stingCooldownTimer > 0 ||
        c.state === CATCHER_STATES.SWIPE ||
        c.state === CATCHER_STATES.WINDUP
      ) {
        continue;
      }
      if (
        collisionSystem.segmentCircleOverlap(
          player.prevX,
          player.prevY,
          player.x,
          player.y,
          player.radius + 8,
          c.x,
          c.y,
          c.radius
        )
      ) {
        if (player.triggerContactSting(c.x, c.y) && c.stingReaction(player.x, c.y)) {
          effects.emitStingImpact(c.x, c.y);
          camera.shake(8, 0.16);
          this.eventBus.emit(EVENTS.CATCHER_STUNG, {
            catcher: c,
            viaDash: false,
            x: c.x,
            y: c.y
          });
        }
        return;
      }
    }
  }
}
