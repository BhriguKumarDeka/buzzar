import { GAME_CONFIG } from '../config/GameConfig.js';

/**
 * Represents a rural brick-bordered Garden Plot (Kyari) nectar bed in the bazaar.
 */
export class Flower {
  constructor(x, y, index, initiallyActive = true) {
    this.x = x;
    this.y = y;
    this.index = index;
    this.radius = GAME_CONFIG.nectar.flowerRadius;
    this.collectRadius = GAME_CONFIG.nectar.collectRadius;
    this.active = initiallyActive;
    this.cooldownTimer = initiallyActive ? 0 : Math.random() * GAME_CONFIG.nectar.respawnTime;
    this.pulsePhase = Math.random() * Math.PI * 2;
    this.variant = index % 2 === 0 ? 'a' : 'b';
  }

  deplete() {
    this.active = false;
    this.cooldownTimer = GAME_CONFIG.nectar.respawnTime;
  }

  update(dt) {
    this.pulsePhase += dt * 3.0;
    if (!this.active) {
      this.cooldownTimer -= dt;
      if (this.cooldownTimer <= 0) {
        this.active = true;
        this.cooldownTimer = 0;
      }
    }
  }

  render(ctx, assets) {
    ctx.save();

    // Soft earthy shadow under brick garden bed
    ctx.fillStyle = 'rgba(22, 14, 8, 0.24)';
    ctx.fillRect(this.x - 42, this.y - 28, 86, 62);

    const spriteName = this.active
      ? `plot_active_${this.variant}`
      : `plot_depleted_${this.variant}`;

    const drawn = assets.drawSprite(ctx, spriteName, this.x, this.y, 92, 92, 0);
    if (!drawn) {
      ctx.fillStyle = '#8b3e24';
      ctx.fillRect(this.x - 40, this.y - 28, 80, 56);
      ctx.fillStyle = '#4e342e';
      ctx.fillRect(this.x - 34, this.y - 22, 68, 44);
    }

    if (this.active) {
      // Subtle golden pollen shimmer over blooming garden bed
      const glow = 0.2 + 0.14 * Math.sin(this.pulsePhase * 1.5);
      ctx.strokeStyle = `rgba(255, 224, 96, ${glow + 0.25})`;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(this.x - 42, this.y - 31, 84, 62);
    } else {
      // Regrowth progress bar along bottom edge of depleted soil bed
      const progress = Math.max(0, Math.min(1, 1 - this.cooldownTimer / GAME_CONFIG.nectar.respawnTime));
      ctx.fillStyle = 'rgba(24, 14, 8, 0.72)';
      ctx.fillRect(this.x - 26, this.y + 24, 52, 6);
      ctx.fillStyle = '#aed581';
      ctx.fillRect(this.x - 25, this.y + 25, Math.round(50 * progress), 4);
    }

    ctx.restore();
  }
}
