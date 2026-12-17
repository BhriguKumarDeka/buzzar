import { GAME_CONFIG, EVENTS } from '../config/GameConfig.js';
import { BEE_STATES } from '../entities/Bee.js';

/**
 * Handles nectar collection from active marketplace flowers to restore all 3 dash charges.
 */
export class NectarSystem {
  constructor(eventBus) {
    this.eventBus = eventBus;
  }

  update(player, flowers, collisionSystem, effects) {
    if (player.state === BEE_STATES.CAUGHT) return;

    for (let i = 0; i < flowers.length; i++) {
      const f = flowers[i];
      if (!f.active) continue;

      if (
        collisionSystem.circlesOverlap(
          player.x,
          player.y,
          player.radius,
          f.x,
          f.y,
          GAME_CONFIG.nectar.collectRadius
        )
      ) {
        // Always allow pickup if missing charges or give small sparkle if full?
        // PRD: "Nectar collection restores all three dash charges."
        // Only consume flower if player is below max charges so flowers aren't wasted accidentally!
        if (player.dashCharges < GAME_CONFIG.player.maxDashCharges) {
          f.deplete();
          player.refillNectar();
          effects.emitNectarCollect(f.x, f.y);
          effects.spawnPopup(f.x, f.y - 26, 'DASH RECHARGED!', '#69f0ae', 1.05, 1.0);
          this.eventBus.emit(EVENTS.NECTAR_COLLECTED, {
            x: f.x,
            y: f.y,
            charges: player.dashCharges
          });
        }
      }
    }
  }
}
