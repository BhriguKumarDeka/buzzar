import { GAME_CONFIG } from '../config/GameConfig.js';

/**
 * Interactive Tea Stall and temporary Tea Puddle hazard.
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
  }

  canTrigger() {
    return this.cooldown <= 0;
  }

  isWithinTriggerRange(px, py) {
    const triggerY = this.centerY + 18;
    const dx = px - this.centerX;
    const dy = py - triggerY;
    return dx * dx + dy * dy <= GAME_CONFIG.teaStall.triggerRadius ** 2;
  }

  trigger() {
    if (!this.canTrigger()) return null;
    this.cooldown = GAME_CONFIG.teaStall.cooldown;
    this.shakeTimer = 0.45;
    this.puddle = {
      x: this.centerX,
      y: this.centerY + this.h * 0.88,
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
    ctx.globalAlpha = 0.8 * fade;

    // Outer warm tea spill
    ctx.fillStyle = '#9c5a25';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.82, 0.12, 0, Math.PI * 2);
    ctx.fill();

    // Inner glossy amber highlight
    ctx.fillStyle = '#c8803c';
    ctx.beginPath();
    ctx.ellipse(x - 10, y - 6, r * 0.72, r * 0.58, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Specular tea sheen
    ctx.fillStyle = 'rgba(255, 240, 200, 0.45)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.28, y - r * 0.2, r * 0.22, r * 0.1, -0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  renderStall(ctx, assets) {
    const jitterX = this.shakeTimer > 0 ? Math.sin(this.shakeTimer * 48) * 4 : 0;
    const cx = this.centerX + jitterX;
    const cy = this.centerY;

    ctx.save();
    // Drop shadow
    ctx.fillStyle = 'rgba(20, 14, 8, 0.28)';
    ctx.beginPath();
    ctx.roundRect(cx - this.w / 2 + 6, cy - this.h / 2 + 8, this.w, this.h, 14);
    ctx.fill();

    // Ready indicator ring when tea stall can be spilled
    if (this.canTrigger()) {
      ctx.strokeStyle = 'rgba(255, 213, 79, 0.75)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy + 18, GAME_CONFIG.teaStall.triggerRadius - 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const drawn = assets.drawSprite(ctx, 'tea_stall', cx, cy, this.w + 16, this.h + 16, 0);
    if (!drawn) {
      ctx.fillStyle = '#2e7d32';
      ctx.strokeStyle = '#1b3a1e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(cx - this.w / 2, cy - this.h / 2, this.w, this.h, 12);
      ctx.fill();
      ctx.stroke();
    }

    // Cooldown or Ready badge tucked cleanly on the front awning edge
    ctx.font = '700 12px "Fredoka", "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    const badgeY = cy + this.h / 2 + 12;
    if (this.canTrigger()) {
      ctx.fillStyle = 'rgba(30, 22, 12, 0.86)';
      ctx.beginPath();
      ctx.roundRect(cx - 42, badgeY - 14, 84, 20, 10);
      ctx.fill();
      ctx.fillStyle = '#ffe082';
      ctx.fillText('TEA READY!', cx, badgeY);
    } else {
      const secs = Math.ceil(this.cooldown);
      ctx.fillStyle = 'rgba(30, 22, 12, 0.78)';
      ctx.beginPath();
      ctx.roundRect(cx - 34, badgeY - 14, 68, 20, 10);
      ctx.fill();
      ctx.fillStyle = '#cfd8dc';
      ctx.fillText(`BREW ${secs}s`, cx, badgeY);
    }

    ctx.restore();
  }
}
