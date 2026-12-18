import { GAME_CONFIG, EVENTS } from '../config/GameConfig.js';
import { MARKET_LAYOUT } from '../world/MarketLayout.js';

/**
 * Spawns and resolves collectible bazaar Power-ups:
 * - Royal Honey Drop ('honey'): 5.5s Super Buzz (speed + infinite Dash charges)
 * - Neem Leaf Charm ('neem'): Calms -35% Panic Meter + 6.5s Quiet Wings
 */
export class PowerUpSystem {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.items = [];
    this.spawnTimer = 10.0;
  }

  reset() {
    this.items = [];
    this.spawnTimer = 9.0;
  }

  update(dt, player, collisionSystem, panicMeterSystem, effects) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = GAME_CONFIG.powerUps.spawnInterval;
      if (this.items.length < GAME_CONFIG.powerUps.maxActive) {
        this.spawnRandomPowerUp();
      }
    }

    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i];
      item.pulse += dt * 4;
      if (
        player.canAct() &&
        collisionSystem.segmentCircleOverlap(
          player.prevX,
          player.prevY,
          player.x,
          player.y,
          player.radius,
          item.x,
          item.y,
          26
        )
      ) {
        this.applyPowerUp(item, player, panicMeterSystem, effects);
        this.items.splice(i, 1);
      }
    }
  }

  spawnRandomPowerUp() {
    const spots = MARKET_LAYOUT.powerUpSpawns || [{ x: 960, y: 640 }];
    const spot = spots[Math.floor(Math.random() * spots.length)];
    // Avoid spawning right on top of existing powerup
    for (const existing of this.items) {
      if (Math.hypot(existing.x - spot.x, existing.y - spot.y) < 50) return;
    }
    const type = Math.random() < 0.55 ? 'honey' : 'neem';
    this.items.push({
      type,
      x: spot.x,
      y: spot.y,
      pulse: Math.random() * Math.PI * 2
    });
  }

  applyPowerUp(item, player, panicMeterSystem, effects) {
    if (item.type === 'honey') {
      player.activateHoneyBuff(GAME_CONFIG.powerUps.honeyDuration);
      effects.spawnRing(item.x, item.y, 12, 75, '#ffd54f', 4.5, 0.45);
      effects.spawnBurst(item.x, item.y, 18, ['#ffd54f', '#ffab00', '#ffffff'], 70, 220, 6, 0.5);
      effects.spawnPopup(item.x, item.y - 26, 'ROYAL HONEY! SUPER BUZZ!', '#ffd54f', 1.15, 1.1);
    } else {
      player.activateNeemBuff(GAME_CONFIG.powerUps.neemDuration);
      panicMeterSystem.calmPanic(GAME_CONFIG.powerUps.neemPanicCalm);
      effects.spawnRing(item.x, item.y, 12, 75, '#66bb6a', 4.5, 0.45);
      effects.spawnBurst(item.x, item.y, 18, ['#66bb6a', '#a5d6a7', '#ffffff'], 70, 220, 6, 0.5);
      effects.spawnPopup(item.x, item.y - 26, 'NEEM CALM! QUIET WINGS!', '#81c784', 1.15, 1.1);
    }
    this.eventBus.emit(EVENTS.POWERUP_COLLECTED, {
      type: item.type,
      x: item.x,
      y: item.y,
      points: GAME_CONFIG.scoring.powerupPoints
    });
  }

  render(ctx, camera, assets) {
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      if (!camera.isVisible(item.x, item.y, 60)) continue;
      const bob = Math.sin(item.pulse) * 4;
      const glowCol = item.type === 'honey' ? 'rgba(255, 213, 79, 0.36)' : 'rgba(102, 187, 106, 0.36)';

      ctx.save();
      ctx.fillStyle = glowCol;
      ctx.beginPath();
      ctx.arc(item.x, item.y, 26 + Math.sin(item.pulse * 1.5) * 3, 0, Math.PI * 2);
      ctx.fill();

      const sprite = item.type === 'honey' ? 'powerup_honey' : 'powerup_neem';
      assets.drawSprite(ctx, sprite, item.x, item.y + bob, 44, 44, 0);
      ctx.restore();
    }
  }
}
