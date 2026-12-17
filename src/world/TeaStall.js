import { GAME_CONFIG } from '../config/GameConfig.js';

/**
 * Interactive Chai Tapri (Tea Stall) and temporary Chai Puddle hazard.
 */
export class TeaStall {
  constructor(layoutDef) {
    this.centerX = layoutDef.x;
    this.centerY = layoutDef.y;
    this.w = layoutDef.w;
    this.h = layoutDef.h;
    this.x = this.centerX - this.w / 2;
    this.y = this.centerY - this.h / 2;

    this.cooldown = 0;
    this.puddle = null;
    this.shakeTimer = 0;
    this.animTime = 0;
  }

  canTrigger() {
    return this.cooldown <= 0;
  }

  /**
   * Checks expanded perimeter AABB around the Chai Tapri so dashing or stinging
   * from any side (front, sides, or back) reliably spills the tea.
   */
  isWithinTriggerRange(px, py) {
    const pad = GAME_CONFIG.teaStall.triggerPadding;
    return (
      Math.abs(px - this.centerX) <= this.w / 2 + pad &&
      Math.abs(py - this.centerY) <= this.h / 2 + pad
    );
  }

  trigger() {
    if (!this.canTrigger()) return null;
    this.cooldown = GAME_CONFIG.teaStall.cooldown;
    this.shakeTimer = 0.45;
    this.puddle = {
      x: this.centerX,
      y: this.centerY + this.h * 0.9,
      radius: GAME_CONFIG.teaStall.puddleRadius,
      remaining: GAME_CONFIG.teaStall.puddleDuration,
      maxDuration: GAME_CONFIG.teaStall.puddleDuration
    };
    return this.puddle;
  }

  isPointInPuddle(x, y) {
    if (!this.puddle) return false;
    const dx = x - this.puddle.x;
    const dy = y - this.puddle.y;
    return dx * dx + dy * dy <= this.puddle.radius * this.puddle.radius;
  }

  update(dt) {
    this.animTime += dt;
    if (this.cooldown > 0) {
      this.cooldown = Math.max(0, this.cooldown - dt);
    }
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }
    if (this.puddle) {
      this.puddle.remaining -= dt;
      if (this.puddle.remaining <= 0) {
        this.puddle = null;
      }
    }
  }

  renderPuddle(ctx) {
    if (!this.puddle) return;
    const { x, y, radius, remaining, maxDuration } = this.puddle;
    const fade = remaining < 1.0 ? remaining : 1;
    const expand = Math.min(1, (maxDuration - remaining) / 0.25);
    const r = radius * (0.45 + 0.55 * expand);

    ctx.save();
    ctx.globalAlpha = 0.84 * fade;

    // Outer masala chai spill
    ctx.fillStyle = '#9c5a25';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.82, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Creamy milk-tea inner swirl
    ctx.fillStyle = '#cf8c4a';
    ctx.beginPath();
    ctx.ellipse(x - 10, y - 6, r * 0.72, r * 0.58, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Specular sheen & subtle steam ring
    ctx.fillStyle = 'rgba(255, 244, 214, 0.45)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.26, y - r * 0.18, r * 0.22, r * 0.1, -0.35, 0, Math.PI * 2);
    ctx.fill();

    const ripple = (this.animTime * 1.4) % 1;
    ctx.strokeStyle = `rgba(255, 248, 225, ${(1 - ripple) * 0.35})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + 18, y + 10, 8 + ripple * 24, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  renderStall(ctx, assets) {
    const jitterX = this.shakeTimer > 0 ? Math.sin(this.shakeTimer * 48) * 4 : 0;
    const cx = this.centerX + jitterX;
    const cy = this.centerY;

    ctx.save();
    ctx.fillStyle = 'rgba(20, 14, 8, 0.28)';
    ctx.beginPath();
    ctx.roundRect(cx - this.w / 2 + 6, cy - this.h / 2 + 8, this.w, this.h, 14);
    ctx.fill();

    if (this.canTrigger()) {
      const pulse = 0.6 + 0.3 * Math.sin(this.animTime * 5);
      ctx.strokeStyle = `rgba(255, 213, 79, ${pulse})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.roundRect(cx - this.w / 2 - 14, cy - this.h / 2 - 14, this.w + 28, this.h + 28, 20);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const drawn = assets.drawSprite(ctx, 'tea_stall', cx, cy, this.w + 20, this.h + 20, 0);
    if (!drawn) {
      ctx.fillStyle = '#2e7d32';
      ctx.strokeStyle = '#1b3a1e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(cx - this.w / 2, cy - this.h / 2, this.w, this.h, 12);
      ctx.fill();
      ctx.stroke();
    }

    ctx.font = '700 12px "Fredoka", "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    const badgeY = cy + this.h / 2 + 12;
    if (this.canTrigger()) {
      ctx.fillStyle = 'rgba(30, 22, 12, 0.88)';
      ctx.beginPath();
      ctx.roundRect(cx - 46, badgeY - 14, 92, 20, 10);
      ctx.fill();
      ctx.fillStyle = '#ffe082';
      ctx.fillText('CHAI READY!', cx, badgeY);
    } else {
      const secs = Math.ceil(this.cooldown);
      ctx.fillStyle = 'rgba(30, 22, 12, 0.8)';
      ctx.beginPath();
      ctx.roundRect(cx - 36, badgeY - 14, 72, 20, 10);
      ctx.fill();
      ctx.fillStyle = '#cfd8dc';
      ctx.fillText(`BREW ${secs}s`, cx, badgeY);
    }

    ctx.restore();
  }
}
