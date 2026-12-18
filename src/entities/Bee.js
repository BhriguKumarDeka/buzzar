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
 * Player-controlled Bee entity with state machine, contact sting recoil,
 * 3-phase Sting Dash, tree stealth, buzz noise radius, and power-up buffs.
 */
export class Bee {
  constructor(x, y, eventBus) {
    this.x = x;
    this.y = y;
    this.prevX = x;
    this.prevY = y;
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

    this.dashTimer = 0;
    this.dashDirX = 1;
    this.dashDirY = 0;
    this.dashHitShoppers = new Set();
    this.dashHitCount = 0;
    this.dashTriggeredTea = false;

    this.stunTimer = 0;
    this.animTime = 0;

    // V1.1 Stealth, Buzz Noise & Power-up buffs
    this.isHiddenInTree = false;
    this.hiddenTime = 0;
    this.exposedTimer = 0;
    this.buzzNoiseRadius = 0;
    this.honeyBuffTimer = 0;
    this.neemBuffTimer = 0;
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.prevX = x;
    this.prevY = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = 0;
    this.state = BEE_STATES.IDLE;
    this.dashPhase = DASH_PHASES.NONE;
    this.dashCharges = GAME_CONFIG.player.maxDashCharges;
    this.stingCooldownTimer = 0;
    this.stingTimer = 0;
    this.dashTimer = 0;
    this.dashHitShoppers.clear();
    this.dashHitCount = 0;
    this.dashTriggeredTea = false;
    this.stunTimer = 0;
    this.animTime = 0;
    this.isHiddenInTree = false;
    this.hiddenTime = 0;
    this.exposedTimer = 0;
    this.buzzNoiseRadius = 0;
    this.honeyBuffTimer = 0;
    this.neemBuffTimer = 0;
    this.eventBus.emit(EVENTS.DASH_CHARGES_CHANGED, { charges: this.dashCharges });
  }

  activateHoneyBuff(duration) {
    this.honeyBuffTimer = duration;
    this.refillNectar();
  }

  activateNeemBuff(duration) {
    this.neemBuffTimer = duration;
  }

  canAct() {
    return this.state !== BEE_STATES.STUNNED && this.state !== BEE_STATES.CAUGHT;
  }

  canInitiateAction() {
    return (
      this.canAct() &&
      this.state !== BEE_STATES.DASHING &&
      this.state !== BEE_STATES.RECOVERING
    );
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

  triggerContactSting(targetX, targetY) {
    if (!this.canAct()) return false;
    if (this.stingCooldownTimer > 0) return false;

    this.state = BEE_STATES.STINGING;
    this.stingTimer = GAME_CONFIG.player.stingDuration;
    this.stingCooldownTimer = GAME_CONFIG.player.stingCooldown;

    const dx = this.x - targetX;
    const dy = this.y - targetY;
    const dist = Math.hypot(dx, dy) || 1;
    this.vx = (dx / dist) * 215;
    this.vy = (dy / dist) * 215;
    this.angle = Math.atan2(targetY - this.y, targetX - this.x);
    return true;
  }

  tryStartDash(dirX, dirY) {
    if (!this.canInitiateAction()) return false;
    const freeDash = this.honeyBuffTimer > 0;
    if (!freeDash && this.dashCharges <= 0) return false;

    const len = Math.hypot(dirX, dirY) || 1;
    this.dashDirX = dirX / len;
    this.dashDirY = dirY / len;
    this.angle = Math.atan2(this.dashDirY, this.dashDirX);

    if (!freeDash) {
      this.dashCharges -= 1;
      this.eventBus.emit(EVENTS.DASH_CHARGES_CHANGED, { charges: this.dashCharges });
    }
    this.state = BEE_STATES.DASHING;
    this.dashPhase = DASH_PHASES.WINDUP;
    this.dashTimer = GAME_CONFIG.player.dashWindupDuration;
    this.dashHitShoppers.clear();
    this.dashHitCount = 0;
    this.dashTriggeredTea = false;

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

  updateStealthAndNoise(trees, dt = 0) {
    if (this.exposedTimer > 0) {
      this.exposedTimer = Math.max(0, this.exposedTimer - dt);
    }

    const speed = Math.hypot(this.vx, this.vy);
    let underCanopy = false;
    for (let i = 0; i < trees.length; i++) {
      const t = trees[i];
      if (Math.hypot(this.x - t.x, this.y - t.y) < t.canopyRadius + 8) {
        underCanopy = true;
        break;
      }
    }

    const wantsToHide =
      underCanopy &&
      this.state !== BEE_STATES.DASHING &&
      this.state !== BEE_STATES.CAUGHT &&
      speed <= GAME_CONFIG.panicThreshold.beeStealthSpeed;

    if (wantsToHide && this.exposedTimer <= 0) {
      this.isHiddenInTree = true;
      this.hiddenTime += dt;
      if (this.hiddenTime >= GAME_CONFIG.panicThreshold.maxHiddenTime) {
        this.hiddenTime = 0;
        this.exposedTimer = GAME_CONFIG.panicThreshold.exposedDuration;
        this.isHiddenInTree = false;
        this.eventBus.emit(EVENTS.BEE_EXPOSED, { x: this.x, y: this.y });
      }
    } else {
      this.isHiddenInTree = false;
      this.hiddenTime = Math.max(0, this.hiddenTime - dt * 1.15);
    }

    if (this.isHiddenInTree) {
      this.buzzNoiseRadius = 0;
    } else if (this.exposedTimer > 0) {
      this.buzzNoiseRadius = 290;
    } else if (this.isDashingActive()) {
      this.buzzNoiseRadius = 380;
    } else {
      const baseNoise = 55 + speed * 0.72;
      this.buzzNoiseRadius = this.neemBuffTimer > 0 ? baseNoise * 0.45 : baseNoise;
    }
  }

  update(dt, inputMgr) {
    this.animTime += dt;
    this.prevX = this.x;
    this.prevY = this.y;

    if (this.stingCooldownTimer > 0) {
      this.stingCooldownTimer = Math.max(0, this.stingCooldownTimer - dt);
    }
    if (this.honeyBuffTimer > 0) {
      this.honeyBuffTimer = Math.max(0, this.honeyBuffTimer - dt);
    }
    if (this.neemBuffTimer > 0) {
      this.neemBuffTimer = Math.max(0, this.neemBuffTimer - dt);
    }

    if (this.state === BEE_STATES.CAUGHT) {
      return;
    }

    const move = inputMgr.getMovementVector();
    const facing = inputMgr.getFacingDirection();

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

    if (
      this.canInitiateAction() &&
      inputMgr.hasBufferedDash() &&
      (this.dashCharges > 0 || this.honeyBuffTimer > 0)
    ) {
      const dx = move.active ? move.x : facing.x;
      const dy = move.active ? move.y : facing.y;
      if (this.tryStartDash(dx, dy)) {
        inputMgr.consumeDash();
      }
    }

    if (this.state === BEE_STATES.DASHING) {
      this.dashTimer -= dt;
      if (this.dashPhase === DASH_PHASES.WINDUP) {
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

    const speedMult = this.honeyBuffTimer > 0 ? 1.35 : 1.0;
    const maxSpeed = GAME_CONFIG.player.maxSpeed * speedMult;
    const accel = GAME_CONFIG.player.acceleration * speedMult;
    const friction = GAME_CONFIG.player.friction;

    if (move.active) {
      this.vx += move.x * accel * dt;
      this.vy += move.y * accel * dt;
      const speed = Math.hypot(this.vx, this.vy);
      if (speed > maxSpeed) {
        this.vx = (this.vx / speed) * maxSpeed;
        this.vy = (this.vy / speed) * maxSpeed;
      }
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

  getSpeedRatio() {
    return Math.min(1, Math.hypot(this.vx, this.vy) / GAME_CONFIG.player.maxSpeed);
  }

  render(ctx, assets, animator, showNoiseRing = false) {
    ctx.save();

    if (showNoiseRing && this.buzzNoiseRadius > 10) {
      ctx.strokeStyle =
        this.neemBuffTimer > 0
          ? 'rgba(129, 199, 132, 0.32)'
          : 'rgba(255, 224, 130, 0.25)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.buzzNoiseRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const hoverOffset = this.state === BEE_STATES.CAUGHT ? 3 : 12 + Math.sin(this.animTime * 9) * 2;
    ctx.fillStyle = 'rgba(20, 14, 8, 0.28)';
    ctx.beginPath();
    ctx.ellipse(this.x + 3, this.y + hoverOffset, 15, 11, this.angle, 0, Math.PI * 2);
    ctx.fill();

    if (this.honeyBuffTimer > 0) {
      ctx.fillStyle = 'rgba(255, 213, 79, 0.34)';
      ctx.beginPath();
      ctx.arc(this.x, this.y, 28 + Math.sin(this.animTime * 14) * 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.exposedTimer > 0) {
      ctx.strokeStyle = 'rgba(255, 65, 54, 0.85)';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(this.x, this.y, 27 + Math.sin(this.animTime * 16) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (this.neemBuffTimer > 0) {
      ctx.strokeStyle = 'rgba(129, 199, 132, 0.65)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 24, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (this.state === BEE_STATES.DASHING) {
      ctx.fillStyle =
        this.dashPhase === DASH_PHASES.WINDUP
          ? 'rgba(255, 255, 255, 0.45)'
          : 'rgba(255, 193, 7, 0.35)';
      ctx.beginPath();
      ctx.arc(this.x, this.y, 26, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.isHiddenInTree) {
      ctx.globalAlpha = 0.52;
    }

    const spriteKey = animator.getBeeSprite(this);
    const bobY = this.state === BEE_STATES.CAUGHT ? 0 : Math.sin(this.animTime * 11) * 1.8;
    const scale = this.state === BEE_STATES.DASHING && this.dashPhase === DASH_PHASES.WINDUP ? 0.88 : 1;
    const spriteSize = 58 * scale;

    assets.drawSprite(ctx, spriteKey, this.x, this.y + bobY, spriteSize, spriteSize, this.angle);

    if (this.isHiddenInTree) {
      ctx.globalAlpha = 1;
      ctx.font = '900 12px "Fredoka", "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#1e120a';
      ctx.strokeText('HIDDEN', this.x, this.y - 24);
      ctx.fillStyle = '#a5d6a7';
      ctx.fillText('HIDDEN', this.x, this.y - 24);
    }

    ctx.restore();
  }
}
