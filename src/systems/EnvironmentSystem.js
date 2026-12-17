import { EVENTS } from '../config/GameConfig.js';
import { BEE_STATES } from '../entities/Bee.js';

/**
 * Manages interactive environmental objects: Tea Stall spills & Tea Puddle hazards.
 */
export class EnvironmentSystem {
  constructor(eventBus) {
    this.eventBus = eventBus;
  }

  update(player, market, shoppers, catchers, effects, camera) {
    const teaStall = market.teaStall;

    // Trigger Tea Stall when dashing through or stinging near it
    const canInteract =
      player.isDashingActive() ||
      (player.state === BEE_STATES.STINGING && !player.stingHitApplied);

    if (
      canInteract &&
      teaStall.canTrigger() &&
      !player.dashTriggeredTea &&
      teaStall.isWithinTriggerRange(player.x, player.y)
    ) {
      if (player.isDashingActive()) {
        player.dashTriggeredTea = true;
      } else {
        player.stingHitApplied = true;
      }
      const puddle = teaStall.trigger();
      if (puddle) {
        effects.emitTeaSplash(puddle.x, puddle.y);
        effects.spawnPopup(puddle.x, puddle.y - 45, 'TEA SPILL!', '#ffcc80', 1.25, 1.15);
        camera.shake(9, 0.22);
        this.eventBus.emit(EVENTS.TEA_SPILLED, { x: puddle.x, y: puddle.y });
      }
    }

    // Apply tea puddle slip hazard to shoppers & catchers
    if (teaStall.puddle) {
      for (let i = 0; i < shoppers.length; i++) {
        const s = shoppers[i];
        if (teaStall.isPointInPuddle(s.x, s.y)) {
          if (s.triggerSlip()) {
            effects.spawnPopup(s.x, s.y - 26, 'WHOOPS!', '#ffcc80', 0.9, 0.8);
            this.eventBus.emit(EVENTS.SHOPPER_SLIPPED, { x: s.x, y: s.y });
          }
        }
      }

      for (let i = 0; i < catchers.length; i++) {
        const c = catchers[i];
        if (teaStall.isPointInPuddle(c.x, c.y)) {
          if (c.triggerSlip()) {
            effects.spawnPopup(c.x, c.y - 34, 'SLIPPED!', '#ffd54f', 1.1, 1.0);
            this.eventBus.emit(EVENTS.CATCHER_SLIPPED, { x: c.x, y: c.y });
          }
        }
      }
    }
  }
}
