import { GAME_CONFIG, EVENTS } from '../config/GameConfig.js';
import { BEE_STATES } from '../entities/Bee.js';

/**
 * Handles nectar collection from active marketplace flowers to restore all 3 dash charges.
 * Uses swept-segment checks so fast dashes never miss a flower.
 */
export class NectarSystem {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.fullHintCooldown = 0;
  }

  reset() {
    this.fullHintCooldown = 0;
  }

  update(dt, player, flowers, collisionSystem, effects) {
    if (this.fullHintCooldown > 0) {
      this.fullHintCooldown = Math.max(0, this.fullHintCooldown - dt);
    }

    if (player.state === BEE_STATES.CAUGHT) return;

    for (let i = 0; i < flowers.length; i++) {
      const f = flowers[i];
      if (!f.active) continue;

      const touched = collisionSystem.segmentCircleOverlap(
        player.prevX,
        player.prevY,
        player.x,
        player.y,
        player.radius,
        f.x,
        f.y,
        GAME_CONFIG.nectar.collectRadius
      );

      if (!touched) continue;

      if (player.dashCharges < GAME_CONFIG.player.maxDashCharges) {
        f.deplete();
        player.refillNectar();
        effects.emitNectarCollect(f.x, f.y);
        effects.spawnPopup(f.x, f.y - 28, 'DASH RECHARGED!', '#69f0ae', 1.1, 1.05);
        this.eventBus.emit(EVENTS.NECTAR_COLLECTED, {
          x: f.x,
          y: f.y,
          charges: player.dashCharges,
          points: GAME_CONFIG.nectar.bonusPoints
        });
      } else if (this.fullHintCooldown <= 0) {
        this.fullHintCooldown = 2.0;
        effects.spawnBurst(f.x, f.y, 6, ['#ffe082', '#ff80ab'], 35, 95, 4, 0.32);
        effects.spawnPopup(f.x, f.y - 26, 'DASH FULL (3/3)', '#ffe082', 0.9, 0.85);
      }
    }
  }
}
