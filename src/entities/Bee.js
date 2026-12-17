import { GAME_CONFIG, EVENTS } from '../config/GameConfig.js';

export const BEE_STATES = {
  IDLE: 'IDLE',
  FLYING: 'FLYING',
  STINGING: 'STINGING',
  DASHING: 'DASHING',
  RECOVERING: 'RECOVERING',
  STUNNED: 'STUNNED',
  CAUGHT: 'CAUGHT'
};

export const DASH_PHASES = {
  NONE: 'NONE',
  WINDUP: 'WINDUP',
  ACTIVE: 'ACTIVE',
  RECOVERY: 'RECOVERY'
};

/**
 * Player-controlled Bee entity with state machine, directional sting, and 3-phase Sting Dash.
 */
export class Bee {
  constructor(x, y, eventBus) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = GAME_CONFIG.player.radius;
    this.angle = 0;
    this.eventBus = eventBus;

    this.state = BEE_STATES.IDLE;
    this.dashPhase = DASH_PHASES.NONE;
    this.dashCharges = GAME_CONFIG.player.maxDashCharges;

    this.stingCooldownTimer = 0;
    this.stingTimer = 0;
    this.stingHitApplied = false;

    this.dashTimer = 0;
    this.dashDirX = 1;
    this.dashDirY = 0;
    this.dashHitShoppers = new Set();
    this.dashHitCount = 0;
    this.dashTriggeredTea = false;

    this.stunTimer = 0;
    this.animTime = 0;
    this.invulnFlash = 0;
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = 0;
    this.state = BEE_STATES.IDLE;
    this.dashPhase = DASH_PHASES.NONE;
    this.dashCharges = GAME_CONFIG.player.maxDashCharges;
    this.stingCooldownTimer = 0;
    this.stingTimer = 0;
    this.stingHitApplied = false;
    this.dashTimer = 0;
    this.dashHitShoppers.clear();
    this.dashHitCount = 0;
    this.dashTriggeredTea = false;
    this.stunTimer = 0;
    this.animTime = 0;
    this.invulnFlash = 0;
    this.eventBus.emit(EVENTS.DASH_CHARGES_CHANGED, { charges: this.dashCharges });
  }

  canAct() {
    return this.state !== BEE_STATES.STUNNED && this.state !== BEE_STATES.CAUGHT;
  }

  isDashingActive() {
    return this.state === BEE_STATES.DASHING && this.dashPhase === DASH_PHASES.ACTIVE;
  }

  isDashHitboxActive() {
    if (!this.isDashingActive()) return false;
    const elapsed = GAME_CONFIG.player.dashActiveDuration - this.dashTimer;
    return (
      elapsed >= GAME_CONFIG.player.dashHitboxStart &&
      elapsed <= GAME_CONFIG.player.dashHitboxEnd
    );
  }

  refillNectar() {
    const prev = this.dashCharges;
    this.dashCharges = GAME_CONFIG.player.maxDashCharges;
    this.eventBus.emit(EVENTS.DASH_CHARGES_CHANGED, {
      charges: this.dashCharges,
      refilled: true,
      gained: this.dashCharges - prev
    });
  }

  tryStartSting() {
    if (!this.canAct()) return false;
    if (this.state === BEE_STATES.DASHING || this.state === BEE_STATES.RECOVERING) return false;
    if (this.stingCooldownTimer > 0) return false;

    this.state = BEE_STATES.STINGING;
    this.stingTimer = GAME_CONFIG.player.stingDuration;
    this.stingCooldownTimer = GAME_CONFIG.player.stingCooldown;
    this.stingHitApplied = false;
    this.eventBus.emit(EVENTS.STING_PERFORMED, { x: this.x, y: this.y, angle: this.angle });
    return true;
  }

  tryStartDash(dirX, dirY) {
    if (!this.canAct()) return false;
    if (this.state === BEE_STATES.DASHING || this.state === BEE_STATES.RECOVERING) return false;
    if (this.dashCharges <= 0) return false;

    const len = Math.hypot(dirX, dirY) || 1;
    this.dashDirX = dirX / len;
    this.dashDirY = dirY / len;
    this.angle = Math.atan2(this.dashDirY, this.dashDirX);

    this.dashCharges -= 1;
    this.state = BEE_STATES.DASHING;
    this.dashPhase = DASH_PHASES.WINDUP;
    this.dashTimer = GAME_CONFIG.player.dashWindupDuration;
    this.dashHitShoppers.clear();
    this.dashHitCount = 0;
    this.dashTriggeredTea = false;

    this.eventBus.emit(EVENTS.DASH_CHARGES_CHANGED, { charges: this.dashCharges });
    this.eventBus.emit(EVENTS.DASH_STARTED, {
      x: this.x,
      y: this.y,
      dirX: this.dashDirX,
      dirY: this.dashDirY
    });
    return true;
  }

  stun(duration = GAME_CONFIG.player.stunDuration) {
    if (this.state === BEE_STATES.CAUGHT) return;
    this.state = BEE_STATES.STUNNED;
    this.dashPhase = DASH_PHASES.NONE;
    this.stunTimer = duration;
    this.vx *= 0.25;
    this.vy *= 0.25;
    this.eventBus.emit(EVENTS.PLAYER_STUNNED, { x: this.x, y: this.y });
  }

  catchBee() {
    if (this.state === BEE_STATES.CAUGHT) return;
    this.state = BEE_STATES.CAUGHT;
    this.dashPhase = DASH_PHASES.NONE;
    this.vx = 0;
    this.vy = 0;
    this.eventBus.emit(EVENTS.PLAYER_CAUGHT, { x: this.x, y: this.y });
  }

  update(dt, inputMgr) {
    this.animTime += dt;
    if (this.stingCooldownTimer > 0) {
      this.stingCooldownTimer = Math.max(0, this.stingCooldownTimer - dt);
    }

    const move = inputMgr.getMovementVector();
    const facing = inputMgr.getFacingDirection();

    if (this.state === BEE_STATES.CAUGHT) {
      return;
    }

    if (this.state === BEE_STATES.STUNNED) {
      this.stunTimer -= dt;
      this.vx *= Math.exp(-6 * dt);
      this.vy *= Math.exp(-6 * dt);
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      if (this.stunTimer <= 0) {
        this.state = BEE_STATES.IDLE;
      }
      return;
    }

    // Check action inputs (Sting & Dash)
    if (inputMgr.consumeDash()) {
      const dx = move.active ? move.x : facing.x;
      const dy = move.active ? move.y : facing.y;
      this.tryStartDash(dx, dy);
    } else if (inputMgr.consumeSting()) {
      this.tryStartSting();
    }

    // Handle 3-phase Sting Dash
    if (this.state === BEE_STATES.DASHING) {
      this.dashTimer -= dt;
      if (this.dashPhase === DASH_PHASES.WINDUP) {
        // Slight pull-back anticipation
        this.vx = -this.dashDirX * 85;
        this.vy = -this.dashDirY * 85;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        if (this.dashTimer <= 0) {
          this.dashPhase = DASH_PHASES.ACTIVE;
          this.dashTimer = GAME_CONFIG.player.dashActiveDuration;
        }
      } else if (this.dashPhase === DASH_PHASES.ACTIVE) {
        this.vx = this.dashDirX * GAME_CONFIG.player.dashSpeed;
        this.vy = this.dashDirY * GAME_CONFIG.player.dashSpeed;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        if (this.dashTimer <= 0) {
          this.dashPhase = DASH_PHASES.RECOVERY;
          this.state = BEE_STATES.RECOVERING;
          this.dashTimer = GAME_CONFIG.player.dashRecoveryDuration;
          this.vx *= 0.35;
          this.vy *= 0.35;
        }
      }
      return;
    }

    if (this.state === BEE_STATES.RECOVERING) {
      this.dashTimer -= dt;
      this.vx *= Math.exp(-9 * dt);
      this.vy *= Math.exp(-9 * dt);
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      if (this.dashTimer <= 0) {
        this.dashPhase = DASH_PHASES.NONE;
        this.state = move.active ? BEE_STATES.FLYING : BEE_STATES.IDLE;
      }
      return;
    }

    // Normal flight movement (also active during stinging lunge)
    const maxSpeed = GAME_CONFIG.player.maxSpeed;
    const accel = GAME_CONFIG.player.acceleration;
    const friction = GAME_CONFIG.player.friction;

    if (move.active) {
      this.vx += move.x * accel * dt;
      this.vy += move.y * accel * dt;
      const speed = Math.hypot(this.vx, this.vy);
      if (speed > maxSpeed) {
        this.vx = (this.vx / speed) * maxSpeed;
        this.vy = (this.vy / speed) * maxSpeed;
      }
      // Smooth facing rotation
      const targetAngle = Math.atan2(move.y, move.x);
      let diff = targetAngle - this.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.angle += diff * Math.min(1, dt * 18);
    } else {
      const speed = Math.hypot(this.vx, this.vy);
      if (speed > 0) {
        const drop = friction * dt;
        const newSpeed = Math.max(0, speed - drop);
        const scale = newSpeed / speed;
        this.vx *= scale;
        this.vy *= scale;
      }
    }

    if (this.state === BEE_STATES.STINGING) {
      this.stingTimer -= dt;
      if (this.stingTimer <= 0) {
        this.state = move.active ? BEE_STATES.FLYING : BEE_STATES.IDLE;
      }
    } else {
      const speed = Math.hypot(this.vx, this.vy);
      this.state = speed > 18 ? BEE_STATES.FLYING : BEE_STATES.IDLE;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  getStingHitbox() {
    const offset = GAME_CONFIG.player.stingForwardOffset;
    return {
      x: this.x + Math.cos(this.angle) * offset,
      y: this.y + Math.sin(this.angle) * offset,
      radius: GAME_CONFIG.player.stingRadius
    };
  }

  getSpeedRatio() {
    return Math.min(1, Math.hypot(this.vx, this.vy) / GAME_CONFIG.player.maxSpeed);
  }

  render(ctx, assets) {
    ctx.save();

    // Hover shadow below bee (offset increases when flying vs caught)
    const hoverOffset = this.state === BEE_STATES.CAUGHT ? 3 : 12 + Math.sin(this.animTime * 9) * 2;
    ctx.fillStyle = 'rgba(18, 14, 8, 0.28)';
    ctx.beginPath();
    ctx.ellipse(this.x + 3, this.y + hoverOffset, 15, 11, this.angle, 0, Math.PI * 2);
    ctx.fill();

    // Sting attack flash cone
    if (this.state === BEE_STATES.STINGING) {
      const hb = this.getStingHitbox();
      ctx.fillStyle = 'rgba(255, 235, 59, 0.25)';
      ctx.beginPath();
      ctx.arc(hb.x, hb.y, hb.radius * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dash windup / active glow
    if (this.state === BEE_STATES.DASHING) {
      ctx.fillStyle =
        this.dashPhase === DASH_PHASES.WINDUP
          ? 'rgba(255, 255, 255, 0.45)'
          : 'rgba(255, 193, 7, 0.35)';
      ctx.beginPath();
      ctx.arc(this.x, this.y, 26, 0, Math.PI * 2);
      ctx.fill();
    }

    let spriteKey = 'bee_idle_1';
    if (this.state === BEE_STATES.CAUGHT) {
      spriteKey = 'bee_caught';
    } else if (this.state === BEE_STATES.STUNNED) {
      spriteKey = 'bee_stunned';
    } else if (this.state === BEE_STATES.DASHING && this.dashPhase === DASH_PHASES.ACTIVE) {
      spriteKey = 'bee_dash';
    } else if (this.state === BEE_STATES.STINGING) {
      spriteKey = 'bee_sting';
    } else if (this.state === BEE_STATES.FLYING) {
      spriteKey = Math.floor(this.animTime * 18) % 2 === 0 ? 'bee_fly_1' : 'bee_fly_2';
    } else {
      spriteKey = Math.floor(this.animTime * 10) % 2 === 0 ? 'bee_idle_1' : 'bee_idle_2';
    }

    const bobY = this.state === BEE_STATES.CAUGHT ? 0 : Math.sin(this.animTime * 11) * 1.8;
    const scale = this.state === BEE_STATES.DASHING && this.dashPhase === DASH_PHASES.WINDUP ? 0.88 : 1;
    const spriteSize = 58 * scale;

    const drawn = assets.drawSprite(
      ctx,
      spriteKey,
      this.x,
      this.y + bobY,
      spriteSize,
      spriteSize,
      this.angle
    );

    if (!drawn) {
      ctx.translate(this.x, this.y + bobY);
      ctx.rotate(this.angle);
      ctx.fillStyle = '#ffca28';
      ctx.strokeStyle = '#261c12';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }
}
