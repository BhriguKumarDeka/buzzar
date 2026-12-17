import { GAME_CONFIG } from '../config/GameConfig.js';

export const SHOPPER_STATES = {
  WANDER: 'WANDER',
  STUNG: 'STUNG',
  PANIC: 'PANIC',
  RECOVER: 'RECOVER'
};

/**
 * Indian Bazaar Shopper NPC with state machine:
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
    this.walkPhase = Math.random() * 4;
  }

  pickNewWanderTarget(originX = this.x, originY = this.y) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 140 + Math.random() * 240;
    this.wanderTarget.x = Math.max(
      90,
      Math.min(GAME_CONFIG.world.width - 90, originX + Math.cos(angle) * dist)
    );
    this.wanderTarget.y = Math.max(
      90,
      Math.min(GAME_CONFIG.world.height - 90, originY + Math.sin(angle) * dist)
    );
    this.wanderWait = 0.25 + Math.random() * 0.9;
  }

  sting(sourceX, sourceY) {
    this.state = SHOPPER_STATES.STUNG;
    this.stateTimer = GAME_CONFIG.panic.stungDuration;
    this.panicSourceX = sourceX;
    this.panicSourceY = sourceY;
    this.panicChainDepth = 0;
    this.panicPropagated = false;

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
    this.vx = Math.cos(spin) * 195;
    this.vy = Math.sin(spin) * 195;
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
      let fleeX = this.x - player.x;
      let fleeY = this.y - player.y;
      const distBee = Math.hypot(fleeX, fleeY) || 1;
      if (distBee > 340) {
        fleeX = this.x - this.panicSourceX;
        fleeY = this.y - this.panicSourceY;
      }
      const len = Math.hypot(fleeX, fleeY) || 1;
      const wobble = Math.sin(this.animTime * 8 + this.id) * 0.28;
      let dirAngle = Math.atan2(fleeY / len, fleeX / len) + wobble;

      // Keep away from world boundary corners when panicking
      const margin = 120;
      let edgePushX = 0;
      let edgePushY = 0;
      if (this.x < margin) edgePushX = 1;
      else if (this.x > GAME_CONFIG.world.width - margin) edgePushX = -1;
      if (this.y < margin) edgePushY = 1;
      else if (this.y > GAME_CONFIG.world.height - margin) edgePushY = -1;

      let fx = Math.cos(dirAngle) + edgePushX * 0.9;
      let fy = Math.sin(dirAngle) + edgePushY * 0.9;
      const fLen = Math.hypot(fx, fy) || 1;
      desiredVx = (fx / fLen) * this.cfg.panicSpeed;
      desiredVy = (fy / fLen) * this.cfg.panicSpeed;

      if (this.stateTimer <= 0) {
        this.state = SHOPPER_STATES.RECOVER;
        this.stateTimer = GAME_CONFIG.panic.recoverDuration;
      }
    } else if (this.state === SHOPPER_STATES.RECOVER) {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = SHOPPER_STATES.WANDER;
        this.repanicCooldown = GAME_CONFIG.panic.repanicCooldown;
        this.pickNewWanderTarget();
      }
    } else {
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

    if (this.state !== SHOPPER_STATES.STUNG && (desiredVx !== 0 || desiredVy !== 0)) {
      const steered = this.computeObstacleAvoidance(desiredVx, desiredVy, obstacles);
      const accelLerp = 1 - Math.exp(-(this.cfg.acceleration / 110) * dt * 2.6);
      this.vx += (steered.x - this.vx) * accelLerp;
      this.vy += (steered.y - this.vy) * accelLerp;
    } else if (this.state === SHOPPER_STATES.RECOVER) {
      this.vx *= Math.exp(-8 * dt);
      this.vy *= Math.exp(-8 * dt);
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    const speed = Math.hypot(this.vx, this.vy);
    if (speed > 8) {
      // Advance animation walk cycle proportionally to actual speed
      this.walkPhase += (speed / 24) * dt;
      const targetAngle = Math.atan2(this.vy, this.vx);
      let diff = targetAngle - this.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.angle += diff * Math.min(1, dt * 12);
    }
  }

  /**
   * Steers around obstacles using outward repulsion plus tangential wall sliding
   * so fleeing shoppers glide around stalls cleanly.
   */
  computeObstacleAvoidance(vx, vy, obstacles) {
    const speed = Math.hypot(vx, vy);
    if (speed < 1) return { x: vx, y: vy };
    const nx = vx / speed;
    const ny = vy / speed;
    const lookX = this.x + nx * 48;
    const lookY = this.y + ny * 48;
    let outVx = vx;
    let outVy = vy;

    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      let cx, cy, r;
      if (obs.shape === 'circle') {
        cx = obs.x;
        cy = obs.y;
        r = obs.radius + this.radius + 16;
      } else {
        const closestX = Math.max(obs.x, Math.min(lookX, obs.x + obs.w));
        const closestY = Math.max(obs.y, Math.min(lookY, obs.y + obs.h));
        const dx = lookX - closestX;
        const dy = lookY - closestY;
        const d = Math.hypot(dx, dy);
        const pad = this.radius + 16;
        if (d < pad) {
          const ox = d > 0.01 ? dx / d : (this.x < obs.x + obs.w / 2 ? -1 : 1);
          const oy = d > 0.01 ? dy / d : (this.y < obs.y + obs.h / 2 ? -1 : 1);
          // Tangential slide direction aligned with intended velocity
          const tx = -oy;
          const ty = ox;
          const sign = tx * nx + ty * ny >= 0 ? 1 : -1;
          const strength = ((pad - d) / pad) * speed * 1.45;
          outVx += (ox * 0.8 + tx * sign * 0.9) * strength;
          outVy += (oy * 0.8 + ty * sign * 0.9) * strength;
        }
        continue;
      }

      const dx = lookX - cx;
      const dy = lookY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist < r && dist > 0.01) {
        const ox = dx / dist;
        const oy = dy / dist;
        const tx = -oy;
        const ty = ox;
        const sign = tx * nx + ty * ny >= 0 ? 1 : -1;
        const strength = ((r - dist) / r) * speed * 1.35;
        outVx += (ox * 0.75 + tx * sign * 0.85) * strength;
        outVy += (oy * 0.75 + ty * sign * 0.85) * strength;
      }
    }

    const outLen = Math.hypot(outVx, outVy) || 1;
    return { x: (outVx / outLen) * speed, y: (outVy / outLen) * speed };
  }

  render(ctx, assets, animator) {
    ctx.save();

    ctx.fillStyle = 'rgba(20, 14, 8, 0.24)';
    ctx.beginPath();
    ctx.ellipse(this.x + 2, this.y + 4, this.radius * 0.95, this.radius * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();

    const spriteKey = animator.getShopperSprite(this);
    const size = this.archetypeKey === 'heavy' ? 68 : this.archetypeKey === 'sprinter' ? 56 : 58;
    const bounce = this.state === SHOPPER_STATES.PANIC ? Math.sin(this.animTime * 20) * 2.2 : 0;

    const drawn = assets.drawSprite(ctx, spriteKey, this.x, this.y + bounce, size, size, this.angle);
    if (!drawn) {
      ctx.fillStyle =
        this.archetypeKey === 'sprinter'
          ? '#ff7043'
          : this.archetypeKey === 'heavy'
            ? '#8d2449'
            : '#c2185b';
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fill();
    }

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
