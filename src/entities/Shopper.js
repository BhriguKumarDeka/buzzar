import { GAME_CONFIG } from '../config/GameConfig.js';

export const SHOPPER_STATES = {
  WANDER: 'WANDER',
  STUNG: 'STUNG',
  PANIC: 'PANIC',
  RECOVER: 'RECOVER'
};

/**
 * Marketplace Shopper NPC with state machine:
 * WANDER -> STUNG -> PANIC -> RECOVER -> WANDER
 * Supports three archetypes: regular, sprinter, heavy.
 */
export class Shopper {
  constructor(id, x, y, archetypeKey = 'regular') {
    this.id = id;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.archetypeKey = archetypeKey;
    const cfg = GAME_CONFIG.shoppers.archetypes[archetypeKey] || GAME_CONFIG.shoppers.archetypes.regular;
    this.cfg = cfg;
    this.radius = cfg.radius;
    this.angle = Math.random() * Math.PI * 2;

    this.state = SHOPPER_STATES.WANDER;
    this.stateTimer = 0;
    this.repanicCooldown = 0;
    this.slipTimer = 0;

    this.wanderTarget = { x, y };
    this.pickNewWanderTarget(x, y);

    this.panicSourceX = x;
    this.panicSourceY = y;
    this.panicChainDepth = 0;
    this.panicPropagated = false;

    this.animTime = Math.random() * 10;
  }

  pickNewWanderTarget(originX = this.x, originY = this.y) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 120 + Math.random() * 220;
    this.wanderTarget.x = Math.max(
      90,
      Math.min(GAME_CONFIG.world.width - 90, originX + Math.cos(angle) * dist)
    );
    this.wanderTarget.y = Math.max(
      90,
      Math.min(GAME_CONFIG.world.height - 90, originY + Math.sin(angle) * dist)
    );
    this.wanderWait = 0.3 + Math.random() * 1.1;
  }

  sting(sourceX, sourceY) {
    this.state = SHOPPER_STATES.STUNG;
    this.stateTimer = GAME_CONFIG.panic.stungDuration;
    this.panicSourceX = sourceX;
    this.panicSourceY = sourceY;
    this.panicChainDepth = 0;
    this.panicPropagated = false;

    // Knockback impulse away from sting
    const dx = this.x - sourceX;
    const dy = this.y - sourceY;
    const len = Math.hypot(dx, dy) || 1;
    this.vx = (dx / len) * 240;
    this.vy = (dy / len) * 240;
  }

  triggerPanicFromNeighbor(sourceX, sourceY, chainDepth) {
    if (
      this.state === SHOPPER_STATES.PANIC ||
      this.state === SHOPPER_STATES.STUNG ||
      this.repanicCooldown > 0
    ) {
      return false;
    }
    this.state = SHOPPER_STATES.PANIC;
    this.stateTimer = GAME_CONFIG.panic.maxPanicDuration / this.cfg.panicResistance;
    this.panicSourceX = sourceX;
    this.panicSourceY = sourceY;
    this.panicChainDepth = chainDepth;
    this.panicPropagated = false;
    return true;
  }

  triggerSlip() {
    if (this.slipTimer > 0) return false;
    this.slipTimer = GAME_CONFIG.teaStall.shopperSlipDuration;
    const spin = Math.random() * Math.PI * 2;
    this.vx = Math.cos(spin) * 190;
    this.vy = Math.sin(spin) * 190;
    if (this.state === SHOPPER_STATES.WANDER) {
      this.state = SHOPPER_STATES.PANIC;
      this.stateTimer = 2.4;
      this.panicChainDepth = 0;
      this.panicPropagated = true;
    }
    return true;
  }

  update(dt, player, obstacles) {
    this.animTime += dt;
    if (this.repanicCooldown > 0) {
      this.repanicCooldown = Math.max(0, this.repanicCooldown - dt);
    }

    if (this.slipTimer > 0) {
      this.slipTimer = Math.max(0, this.slipTimer - dt);
      this.vx *= Math.exp(-3.2 * dt);
      this.vy *= Math.exp(-3.2 * dt);
      this.angle += dt * 11;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      return;
    }

    let desiredVx = 0;
    let desiredVy = 0;

    if (this.state === SHOPPER_STATES.STUNG) {
      this.stateTimer -= dt;
      this.vx *= Math.exp(-6 * dt);
      this.vy *= Math.exp(-6 * dt);
      if (this.stateTimer <= 0) {
        this.state = SHOPPER_STATES.PANIC;
        this.stateTimer = GAME_CONFIG.panic.maxPanicDuration / this.cfg.panicResistance;
      }
    } else if (this.state === SHOPPER_STATES.PANIC) {
      this.stateTimer -= dt;
      // Flee away from both the bee and original panic source
      let fleeX = this.x - player.x;
      let fleeY = this.y - player.y;
      const distBee = Math.hypot(fleeX, fleeY) || 1;
      if (distBee > 320) {
        fleeX = this.x - this.panicSourceX;
        fleeY = this.y - this.panicSourceY;
      }
      const len = Math.hypot(fleeX, fleeY) || 1;
      // Add slight zig-zag wobble so panicked crowds look lively
      const wobble = Math.sin(this.animTime * 9 + this.id) * 0.35;
      const dirAngle = Math.atan2(fleeY / len, fleeX / len) + wobble;
      desiredVx = Math.cos(dirAngle) * this.cfg.panicSpeed;
      desiredVy = Math.sin(dirAngle) * this.cfg.panicSpeed;

      if (this.stateTimer <= 0) {
        this.state = SHOPPER_STATES.RECOVER;
        this.stateTimer = GAME_CONFIG.panic.recoverDuration;
      }
    } else if (this.state === SHOPPER_STATES.RECOVER) {
      this.stateTimer -= dt;
      desiredVx = 0;
      desiredVy = 0;
      if (this.stateTimer <= 0) {
        this.state = SHOPPER_STATES.WANDER;
        this.repanicCooldown = GAME_CONFIG.panic.repanicCooldown;
        this.pickNewWanderTarget();
      }
    } else {
      // WANDER state
      const dx = this.wanderTarget.x - this.x;
      const dy = this.wanderTarget.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 26) {
        this.wanderWait -= dt;
        if (this.wanderWait <= 0) {
          this.pickNewWanderTarget();
        }
      } else {
        desiredVx = (dx / dist) * this.cfg.speed;
        desiredVy = (dy / dist) * this.cfg.speed;
      }
    }

    // Simple obstacle steering avoidance ahead
    if (this.state !== SHOPPER_STATES.STUNG && (desiredVx !== 0 || desiredVy !== 0)) {
      const steer = this.computeObstacleAvoidance(desiredVx, desiredVy, obstacles);
      desiredVx += steer.x;
      desiredVy += steer.y;

      const accelLerp = 1 - Math.exp(-(this.cfg.acceleration / 120) * dt * 2.5);
      this.vx += (desiredVx - this.vx) * accelLerp;
      this.vy += (desiredVy - this.vy) * accelLerp;
    } else if (this.state === SHOPPER_STATES.RECOVER) {
      this.vx *= Math.exp(-8 * dt);
      this.vy *= Math.exp(-8 * dt);
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    const speed = Math.hypot(this.vx, this.vy);
    if (speed > 10) {
      const targetAngle = Math.atan2(this.vy, this.vx);
      let diff = targetAngle - this.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.angle += diff * Math.min(1, dt * 12);
    }
  }

  computeObstacleAvoidance(vx, vy, obstacles) {
    const speed = Math.hypot(vx, vy);
    if (speed < 1) return { x: 0, y: 0 };
    const lookX = this.x + (vx / speed) * 44;
    const lookY = this.y + (vy / speed) * 44;
    let pushX = 0;
    let pushY = 0;

    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      let cx, cy, r;
      if (obs.shape === 'circle') {
        cx = obs.x;
        cy = obs.y;
        r = obs.radius + this.radius + 14;
      } else {
        cx = obs.x + obs.w / 2;
        cy = obs.y + obs.h / 2;
        r = Math.max(obs.w, obs.h) * 0.55 + this.radius + 10;
      }
      const dx = lookX - cx;
      const dy = lookY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist < r && dist > 0.01) {
        const strength = ((r - dist) / r) * speed * 1.4;
        pushX += (dx / dist) * strength;
        pushY += (dy / dist) * strength;
      }
    }
    return { x: pushX, y: pushY };
  }

  render(ctx, assets) {
    ctx.save();

    // Shadow
    ctx.fillStyle = 'rgba(20, 14, 8, 0.24)';
    ctx.beginPath();
    ctx.ellipse(this.x + 2, this.y + 4, this.radius * 0.95, this.radius * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();

    // State sprite selection
    const prefix = `shopper_${this.archetypeKey}`;
    let pose = 'walk_1';
    if (this.state === SHOPPER_STATES.STUNG) {
      pose = 'stung';
    } else if (this.state === SHOPPER_STATES.PANIC) {
      pose = Math.floor(this.animTime * 12) % 2 === 0 ? 'panic' : 'walk_2';
    } else if (Math.hypot(this.vx, this.vy) > 12) {
      pose = Math.floor(this.animTime * 7) % 2 === 0 ? 'walk_1' : 'walk_2';
    }

    const size = this.archetypeKey === 'heavy' ? 68 : this.archetypeKey === 'sprinter' ? 56 : 58;
    const bounce = this.state === SHOPPER_STATES.PANIC ? Math.sin(this.animTime * 22) * 2.5 : 0;

    const drawn = assets.drawSprite(ctx, `${prefix}_${pose}`, this.x, this.y + bounce, size, size, this.angle);
    if (!drawn) {
      ctx.fillStyle =
        this.archetypeKey === 'sprinter'
          ? '#00bfa5'
          : this.archetypeKey === 'heavy'
            ? '#8e24aa'
            : '#1e88e5';
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Panic / Stung / Slip overhead badge
    if (this.slipTimer > 0) {
      this.drawStatusPill(ctx, 'SLIP!', '#ffb300');
    } else if (this.state === SHOPPER_STATES.STUNG) {
      this.drawStatusPill(ctx, 'OUCH!', '#ff5252');
    } else if (this.state === SHOPPER_STATES.PANIC) {
      this.drawStatusPill(ctx, '!!', '#ff7043');
    }

    ctx.restore();
  }

  drawStatusPill(ctx, text, color) {
    ctx.font = '900 13px "Fredoka", "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#1b140e';
    ctx.strokeText(text, this.x, this.y - this.radius - 14);
    ctx.fillStyle = color;
    ctx.fillText(text, this.x, this.y - this.radius - 14);
  }
}
