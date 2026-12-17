import { GAME_CONFIG } from '../config/GameConfig.js';

/**
 * Represents a nectar flower point in the marketplace.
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
  }

  deplete() {
    this.active = false;
    this.cooldownTimer = GAME_CONFIG.nectar.respawnTime;
  }

  update(dt) {
    this.pulsePhase += dt * 3.2;
    if (!this.active) {
      this.cooldownTimer -= dt;
      if (this.cooldownTimer <= 0) {
        this.active = true;
        this.cooldownTimer = 0;
      }
    }
  }

  render(ctx, assets) {
    const bob = this.active ? Math.sin(this.pulsePhase) * 0.08 + 1 : 0.88;
    const size = 56 * bob;

    // Soft ground shadow
    ctx.save();
    ctx.fillStyle = 'rgba(22, 18, 12, 0.22)';
    ctx.beginPath();
    ctx.ellipse(this.x + 2, this.y + 4, 22, 17, 0, 0, Math.PI * 2);
    ctx.fill();

    if (this.active) {
      // Inviting golden nectar aura
      const glow = 0.28 + 0.14 * Math.sin(this.pulsePhase * 1.4);
      ctx.fillStyle = `rgba(255, 224, 72, ${glow})`;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 32, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Cooldown ring indicator
      const progress = 1 - this.cooldownTimer / GAME_CONFIG.nectar.respawnTime;
      ctx.strokeStyle = 'rgba(255, 235, 130, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(
        this.x,
        this.y,
        24,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * Math.max(0, Math.min(1, progress))
      );
      ctx.stroke();
    }

    const spriteName = this.active ? 'flower_active' : 'flower_depleted';
    const drawn = assets.drawSprite(ctx, spriteName, this.x, this.y, size, size, 0);
    if (!drawn) {
      // Crisp fallback vector flower
      ctx.fillStyle = this.active ? '#ff4081' : '#7a846b';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(
          this.x + Math.cos(a) * (this.active ? 11 : 7),
          this.y + Math.sin(a) * (this.active ? 11 : 7),
          this.active ? 8 : 5,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.fillStyle = this.active ? '#ffeb3b' : '#555d47';
      ctx.beginPath();
      ctx.arc(this.x, this.y, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
