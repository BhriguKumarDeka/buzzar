import { EVENTS } from '../config/GameConfig.js';
import { BEE_STATES } from '../entities/Bee.js';

/**
 * Manages interactive environmental objects: Chai Tapri spills & Chai Puddle hazards.
 */
export class EnvironmentSystem {
  constructor(eventBus) {
    this.eventBus = eventBus;
  }

  update(player, market, shoppers, catchers, effects, camera) {
    const teaStall = market.teaStall;

    const canDashTrigger = player.isDashingActive() && !player.dashTriggeredTea;
    const canStingTrigger = player.state === BEE_STATES.STINGING && !player.teaStingApplied;

    if (
      (canDashTrigger || canStingTrigger) &&
      teaStall.canTrigger() &&
      teaStall.isWithinTriggerRange(player.x, player.y)
    ) {
      if (canDashTrigger) {
        player.dashTriggeredTea = true;
      } else {
        player.teaStingApplied = true;
      }
      const puddle = teaStall.trigger();
      if (puddle) {
        effects.emitTeaSplash(puddle.x, puddle.y);
        effects.spawnPopup(puddle.x, puddle.y - 45, 'CHAI SPILL!', '#ffcc80', 1.25, 1.15);
        camera.shake(9, 0.22);
        this.eventBus.emit(EVENTS.TEA_SPILLED, { x: puddle.x, y: puddle.y });
      }
    }

    if (teaStall.puddle) {
      for (let i = 0; i < shoppers.length; i++) {
        const s = shoppers[i];
        if (teaStall.isPointInPuddle(s.x, s.y)) {
          if (s.triggerSlip()) {
            effects.spawnPopup(s.x, s.y - 26, 'ARRE!', '#ffcc80', 0.95, 0.85);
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
