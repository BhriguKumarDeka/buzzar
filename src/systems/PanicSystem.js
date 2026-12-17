import { GAME_CONFIG, EVENTS } from '../config/GameConfig.js';
import { SHOPPER_STATES } from '../entities/Shopper.js';

/**
 * Handles chain-reaction panic propagation between shoppers with propagation delay
 * and max chain depth protection to avoid infinite chain loops.
 */
export class PanicSystem {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.pendingSpreads = [];
  }

  reset() {
    this.pendingSpreads = [];
  }

  update(dt, shoppers, effects) {
    // Schedule panic spread from newly panicked/stung shoppers
    const baseDetect = GAME_CONFIG.panic.detectionRadius;

    for (let i = 0; i < shoppers.length; i++) {
      const src = shoppers[i];
      if (
        (src.state === SHOPPER_STATES.STUNG || src.state === SHOPPER_STATES.PANIC) &&
        !src.panicPropagated &&
        src.panicChainDepth < GAME_CONFIG.panic.maxChainDepth
      ) {
        src.panicPropagated = true;
        const detectRadius = baseDetect + (src.cfg.panicWaveBonus || 0);
        const detectSq = detectRadius * detectRadius;
        for (let j = 0; j < shoppers.length; j++) {
          if (i === j) continue;
          const target = shoppers[j];
          if (target.state !== SHOPPER_STATES.WANDER || target.repanicCooldown > 0) continue;

          const dx = target.x - src.x;
          const dy = target.y - src.y;
          if (dx * dx + dy * dy <= detectSq) {
            this.pendingSpreads.push({
              target,
              sourceX: src.x,
              sourceY: src.y,
              chainDepth: src.panicChainDepth + 1,
              delay: GAME_CONFIG.panic.propagationDelay
            });
          }
        }
      }
    }

    // Process delayed chain reactions
    for (let i = this.pendingSpreads.length - 1; i >= 0; i--) {
      const item = this.pendingSpreads[i];
      item.delay -= dt;
      if (item.delay <= 0) {
        this.pendingSpreads.splice(i, 1);
        const triggered = item.target.triggerPanicFromNeighbor(
          item.sourceX,
          item.sourceY,
          item.chainDepth
        );
        if (triggered) {
          effects.spawnRing(item.target.x, item.target.y, 12, 42, '#ff7043', 2.5, 0.25);
          this.eventBus.emit(EVENTS.SHOPPER_PANICKED, {
            shopper: item.target,
            chainDepth: item.chainDepth,
            x: item.target.x,
            y: item.target.y
          });
        }
      }
    }
  }
}
