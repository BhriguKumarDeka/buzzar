import { GAME_CONFIG } from '../config/GameConfig.js';

export const VENDOR_STATES = {
  IDLE: 'IDLE',
  AGITATED: 'AGITATED',
  WINDUP: 'WINDUP',
  THROW: 'THROW'
};

/**
 * Rural Fruit Vendor (Phalwala). When shoppers panic away from his cart radius,
 * he gets agitated and hurls mangoes, oranges, and pomegranates at the bee!
 */
export class FruitVendor {
  constructor(id, x, y) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.radius = 18;
    this.angle = Math.PI / 2;

    this.state = VENDOR_STATES.IDLE;
    this.agitatedTimer = 0;
    this.windupTimer = 0;
    this.throwAnimTimer = 0;
    this.cooldownTimer = 0;
    this.stungCooldownTimer = 0;
    this.animTime = Math.random() * 6;
  }

  sting(beeX, beeY) {
    if (this.stungCooldownTimer > 0) return false;
    this.stungCooldownTimer = 1.05;
    this.angle = Math.atan2(beeY - this.y, beeX - this.x);
    this.agitate();
    if (this.state === VENDOR_STATES.IDLE || this.state === VENDOR_STATES.AGITATED) {
      this.state = VENDOR_STATES.WINDUP;
      this.windupTimer = GAME_CONFIG.fruitVendor.windupDuration * 0.85;
      this.cooldownTimer = 0;
    }
    return true;
  }

  agitate() {
    this.agitatedTimer = GAME_CONFIG.fruitVendor.agitatedDuration;
    if (this.state === VENDOR_STATES.IDLE) {
      this.state = VENDOR_STATES.AGITATED;
    }
  }

  update(dt, player, shoppers, onThrowProjectile) {
    this.animTime += dt;

    if (this.stungCooldownTimer > 0) {
      this.stungCooldownTimer = Math.max(0, this.stungCooldownTimer - dt);
    }
    if (this.cooldownTimer > 0) {
      this.cooldownTimer = Math.max(0, this.cooldownTimer - dt);
    }

    // Detect if shoppers within vendor radius are panicking/fleeing away
    const rSq = GAME_CONFIG.fruitVendor.customerPanicRadius ** 2;
    for (let i = 0; i < shoppers.length; i++) {
      const s = shoppers[i];
      if (s.state !== 'PANIC' && s.state !== 'STUNG') continue;
      const dx = s.x - this.x;
      const dy = s.y - this.y;
      if (dx * dx + dy * dy <= rSq) {
        this.agitate();
        break;
      }
    }

    if (this.agitatedTimer > 0) {
      this.agitatedTimer = Math.max(0, this.agitatedTimer - dt);
      if (this.agitatedTimer <= 0 && this.state === VENDOR_STATES.AGITATED) {
        this.state = VENDOR_STATES.IDLE;
      }
    }

    if (this.state === VENDOR_STATES.THROW) {
      this.throwAnimTimer -= dt;
      if (this.throwAnimTimer <= 0) {
        this.state = this.agitatedTimer > 0 ? VENDOR_STATES.AGITATED : VENDOR_STATES.IDLE;
      }
      return;
    }

    if (this.state === VENDOR_STATES.WINDUP) {
      this.windupTimer -= dt;
      this.facePoint(player.x, player.y, dt * 14);
      if (this.windupTimer <= 0) {
        this.state = VENDOR_STATES.THROW;
        this.throwAnimTimer = 0.2;
        this.cooldownTimer = GAME_CONFIG.fruitVendor.cooldown;
        onThrowProjectile?.(this, player);
      }
      return;
    }

    if (this.state === VENDOR_STATES.AGITATED) {
      const distBee = Math.hypot(player.x - this.x, player.y - this.y);
      this.facePoint(player.x, player.y, dt * 6);
      if (
        distBee <= GAME_CONFIG.fruitVendor.throwRange &&
        this.cooldownTimer <= 0 &&
        player.canAct() &&
        !player.isHiddenInTree
      ) {
        this.state = VENDOR_STATES.WINDUP;
        this.windupTimer = GAME_CONFIG.fruitVendor.windupDuration;
      }
    }
  }

  facePoint(tx, ty, factor) {
    const target = Math.atan2(ty - this.y, tx - this.x);
    let diff = target - this.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.angle += diff * Math.min(1, factor);
  }

  render(ctx, assets) {
    ctx.save();

    if (this.agitatedTimer > 0) {
      ctx.strokeStyle = 'rgba(255, 112, 67, 0.35)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(this.x, this.y, GAME_CONFIG.fruitVendor.throwRange, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.fillStyle = 'rgba(20, 14, 8, 0.26)';
    ctx.beginPath();
    ctx.ellipse(this.x + 2, this.y + 4, 18, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    let sprite = 'vendor_idle';
    if (this.state === VENDOR_STATES.WINDUP) sprite = 'vendor_windup';
    else if (this.state === VENDOR_STATES.THROW) sprite = 'vendor_throw';
    else if (this.state === VENDOR_STATES.AGITATED) {
      sprite = Math.floor(this.animTime * 8) % 2 === 0 ? 'vendor_angry' : 'vendor_idle';
    }

    assets.drawSprite(ctx, sprite, this.x, this.y, 62, 62, this.angle);

    if (this.state === VENDOR_STATES.WINDUP) {
      this.drawTag(ctx, 'OYE BEE!', '#ff9800');
    } else if (this.state === VENDOR_STATES.AGITATED) {
      this.drawTag(ctx, 'HEY!!', '#ff7043');
    }

    ctx.restore();
  }

  drawTag(ctx, text, color) {
    ctx.font = '900 13px "Fredoka", "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#1e120a';
    ctx.strokeText(text, this.x, this.y - 26);
    ctx.fillStyle = color;
    ctx.fillText(text, this.x, this.y - 26);
  }
}
