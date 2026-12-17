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
 * Uses committed wall-tangent steering and displacement-based walk cycle
 * to prevent stuck-in-place full-speed animation glitches.
 */
export class Shopper {
  constructor(id, x, y, archetypeKey = 'regular') {
    this.id = id;
    this.x = x;
    this.y = y;
    this.prevX = x;
    this.prevY = y;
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
    this.actualSpeed = 0;

    // Anti-stuck navigation state
    this.avoidSign = Math.random() < 0.5 ? 1 : -1;
    this.avoidSignTimer = 0;
    this.stuckAccum = 0;
    this.escapeTimer = 0;
    this.escapeDirX = 0;
    this.escapeDirY = 0;

    // Dadaji newspaper swat state
    this.swatState = 'NONE';
    this.swatTimer = 0;
    this.swatCooldown = 0;
    this.swatHitEvaluated = false;
  }

  pickNewWanderTarget(originX = this.x, originY = this.y) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 140 + Math.random() * 240;
    this.wanderTarget.x = Math.max(
      110,
      Math.min(GAME_CONFIG.world.width - 110, originX + Math.cos(angle) * dist)
    );
    this.wanderTarget.y = Math.max(
      110,
      Math.min(GAME_CONFIG.world.height - 110, originY + Math.sin(angle) * dist)
    );
    this.wanderWait = 0.25 + Math.random() * 0.85;
  }

  sting(sourceX, sourceY) {
    this.state = SHOPPER_STATES.STUNG;
    this.stateTimer = GAME_CONFIG.panic.stungDuration;
    this.swatState = 'NONE';
    this.swatTimer = 0;
    this.panicSourceX = sourceX;
    this.panicSourceY = sourceY;
    this.panicChainDepth = 0;
    this.panicPropagated = false;
    this.stuckAccum = 0;
    this.escapeTimer = 0;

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
    this.stuckAccum = 0;
    return true;
  }

  triggerSlip() {
    if (this.slipTimer > 0) return false;
    this.slipTimer = GAME_CONFIG.teaStall.shopperSlipDuration;
    this.swatState = 'NONE';
    this.swatTimer = 0;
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

  /**
   * Called after CollisionSystem resolves obstacles & separation so walkPhase and facing
   * strictly reflect real physical movement, never wall-blocked intended velocity.
   */
  postPhysicsStep(dt) {
    const dx = this.x - this.prevX;
    const dy = this.y - this.prevY;
    const moved = Math.hypot(dx, dy);
    const actualSpeed = moved / Math.max(dt, 0.0001);
    this.actualSpeed = actualSpeed;

    if (this.slipTimer <= 0 && actualSpeed > 12) {
      this.walkPhase += (actualSpeed / 24) * dt;
      const moveAngle = Math.atan2(dy, dx);
      let diff = moveAngle - this.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.angle += diff * Math.min(1, dt * 14);
    }

    // Detect if trying to move fast but pinned against a corner/crowd
    const intendedSpeed = Math.hypot(this.vx, this.vy);
    if (
      this.slipTimer <= 0 &&
      (this.state === SHOPPER_STATES.PANIC || this.state === SHOPPER_STATES.WANDER) &&
      intendedSpeed > 45 &&
      actualSpeed < intendedSpeed * 0.25
    ) {
      this.stuckAccum += dt;
      if (this.stuckAccum >= 0.22) {
        this.stuckAccum = 0;
        this.avoidSign *= -1;
        this.avoidSignTimer = 1.0;

        if (this.state === SHOPPER_STATES.PANIC) {
          // Commit to a clear escape vector toward open plaza/avenue center
          const cx = GAME_CONFIG.world.width / 2;
          const cy = GAME_CONFIG.world.height / 2;
          const toCenterAng = Math.atan2(cy - this.y, cx - this.x);
          const jitter = (Math.random() - 0.5) * 1.1;
          this.escapeDirX = Math.cos(toCenterAng + jitter);
          this.escapeDirY = Math.sin(toCenterAng + jitter);
          this.escapeTimer = 0.75;
        } else {
          this.pickNewWanderTarget(GAME_CONFIG.world.width / 2, GAME_CONFIG.world.height / 2);
        }
      }
    } else {
      this.stuckAccum = Math.max(0, this.stuckAccum - dt * 1.5);
    }
  }

  getSwatHitbox() {
    const reach = this.cfg.swatReach || 30;
    return {
      x: this.x + Math.cos(this.angle) * reach,
      y: this.y + Math.sin(this.angle) * reach,
      radius: this.cfg.swatRange || 54
    };
  }

  update(dt, player, obstacles) {
    this.animTime += dt;
    this.prevX = this.x;
    this.prevY = this.y;

    if (this.repanicCooldown > 0) {
      this.repanicCooldown = Math.max(0, this.repanicCooldown - dt);
    }
    if (this.avoidSignTimer > 0) {
      this.avoidSignTimer = Math.max(0, this.avoidSignTimer - dt);
    }
    if (this.escapeTimer > 0) {
      this.escapeTimer = Math.max(0, this.escapeTimer - dt);
    }
    if (this.swatCooldown > 0) {
      this.swatCooldown = Math.max(0, this.swatCooldown - dt);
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

    // Dadaji newspaper swat sequence
    if (this.cfg.canSwat && this.state !== SHOPPER_STATES.STUNG) {
      if (this.swatState === 'WINDUP') {
        this.swatTimer -= dt;
        this.vx *= Math.exp(-10 * dt);
        this.vy *= Math.exp(-10 * dt);
        const targetAngle = Math.atan2(player.y - this.y, player.x - this.x);
        let diff = targetAngle - this.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.angle += diff * Math.min(1, dt * 10);
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        if (this.swatTimer <= 0) {
          this.swatState = 'STRIKE';
          this.swatTimer = this.cfg.swatDuration;
          this.swatHitEvaluated = false;
        }
        return;
      }
      if (this.swatState === 'STRIKE') {
        this.swatTimer -= dt;
        this.x += Math.cos(this.angle) * 70 * dt;
        this.y += Math.sin(this.angle) * 70 * dt;
        if (this.swatTimer <= 0) {
          this.swatState = 'NONE';
          this.swatCooldown = this.cfg.swatCooldown;
        }
        return;
      }
      if (
        this.swatCooldown <= 0 &&
        player &&
        typeof player.canAct === 'function' &&
        player.canAct()
      ) {
        const distBee = Math.hypot(player.x - this.x, player.y - this.y);
        if (distBee <= this.cfg.swatDetectRadius) {
          this.swatState = 'WINDUP';
          this.swatTimer = this.cfg.swatWindup;
          this.swatHitEvaluated = false;
          return;
        }
      }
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

      if (this.escapeTimer > 0) {
        desiredVx = this.escapeDirX * this.cfg.panicSpeed;
        desiredVy = this.escapeDirY * this.cfg.panicSpeed;
      } else {
        let fleeX = this.x - player.x;
        let fleeY = this.y - player.y;
        const distBee = Math.hypot(fleeX, fleeY) || 1;
        if (distBee > 340) {
          fleeX = this.x - this.panicSourceX;
          fleeY = this.y - this.panicSourceY;
        }
        const len = Math.hypot(fleeX, fleeY) || 1;
        const baseAngle = Math.atan2(fleeY / len, fleeX / len);

        // Keep away from world boundaries cleanly
        const margin = 130;
        let edgePushX = 0;
        let edgePushY = 0;
        if (this.x < margin) edgePushX = 1.2;
        else if (this.x > GAME_CONFIG.world.width - margin) edgePushX = -1.2;
        if (this.y < margin) edgePushY = 1.2;
        else if (this.y > GAME_CONFIG.world.height - margin) edgePushY = -1.2;

        const fx = Math.cos(baseAngle) + edgePushX;
        const fy = Math.sin(baseAngle) + edgePushY;
        const fLen = Math.hypot(fx, fy) || 1;
        desiredVx = (fx / fLen) * this.cfg.panicSpeed;
        desiredVy = (fy / fLen) * this.cfg.panicSpeed;
      }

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
      if (dist < 28) {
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
  }

  /**
   * Consistent wall-tangent obstacle avoidance: locks side choice for 0.9s
   * so shoppers slide smoothly past stalls instead of oscillating.
   */
  computeObstacleAvoidance(vx, vy, obstacles) {
    const speed = Math.hypot(vx, vy);
    if (speed < 1) return { x: vx, y: vy };
    const nx = vx / speed;
    const ny = vy / speed;
    const lookX = this.x + nx * 50;
    const lookY = this.y + ny * 50;
    let outVx = vx;
    let outVy = vy;

    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      if (obs.shape === 'circle') {
        const dx = lookX - obs.x;
        const dy = lookY - obs.y;
        const r = obs.radius + this.radius + 18;
        const dist = Math.hypot(dx, dy);
        if (dist < r && dist > 0.01) {
          const ox = dx / dist;
          const oy = dy / dist;
          const tx = -oy;
          const ty = ox;
          if (this.avoidSignTimer <= 0) {
            this.avoidSign = tx * nx + ty * ny >= 0 ? 1 : -1;
            this.avoidSignTimer = 0.9;
          }
          const strength = ((r - dist) / r) * speed * 1.45;
          outVx += (ox * 0.75 + tx * this.avoidSign * 1.1) * strength;
          outVy += (oy * 0.75 + ty * this.avoidSign * 1.1) * strength;
        }
      } else {
        const closestX = Math.max(obs.x, Math.min(lookX, obs.x + obs.w));
        const closestY = Math.max(obs.y, Math.min(lookY, obs.y + obs.h));
        const dx = lookX - closestX;
        const dy = lookY - closestY;
        const d = Math.hypot(dx, dy);
        const pad = this.radius + 18;
        if (d < pad) {
          const ox = d > 0.01 ? dx / d : (this.x < obs.x + obs.w / 2 ? -1 : 1);
          const oy = d > 0.01 ? dy / d : (this.y < obs.y + obs.h / 2 ? -1 : 1);
          const tx = -oy;
          const ty = ox;
          if (this.avoidSignTimer <= 0) {
            this.avoidSign = tx * nx + ty * ny >= 0 ? 1 : -1;
            this.avoidSignTimer = 0.9;
          }
          const strength = ((pad - d) / pad) * speed * 1.55;
          outVx += (ox * 0.8 + tx * this.avoidSign * 1.15) * strength;
          outVy += (oy * 0.8 + ty * this.avoidSign * 1.15) * strength;
        }
      }
    }

    const outLen = Math.hypot(outVx, outVy) || 1;
    return { x: (outVx / outLen) * speed, y: (outVy / outLen) * speed };
  }

  render(ctx, assets, animator) {
    ctx.save();

    if (this.swatState === 'WINDUP' || this.swatState === 'STRIKE') {
      const hb = this.getSwatHitbox();
      const prog =
        this.swatState === 'WINDUP' ? 1 - this.swatTimer / this.cfg.swatWindup : 1;
      ctx.fillStyle =
        this.swatState === 'STRIKE'
          ? 'rgba(255, 152, 0, 0.36)'
          : `rgba(255, 193, 7, ${0.16 + prog * 0.18})`;
      ctx.beginPath();
      ctx.arc(hb.x, hb.y, hb.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = this.swatState === 'STRIKE' ? '#ffeb3b' : '#ff9800';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(hb.x, hb.y, hb.radius * Math.max(0.25, prog), 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(20, 14, 8, 0.24)';
    ctx.beginPath();
    ctx.ellipse(this.x + 2, this.y + 4, this.radius * 0.95, this.radius * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();

    const spriteKey = animator.getShopperSprite(this);
    const size =
      this.archetypeKey === 'heavy'
        ? 68
        : this.archetypeKey === 'baglady' || this.archetypeKey === 'dadaji'
          ? 64
          : this.archetypeKey === 'sprinter'
            ? 56
            : 58;
    const bounce = this.state === SHOPPER_STATES.PANIC ? Math.sin(this.animTime * 16) * 1.8 : 0;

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

    if (this.swatState === 'WINDUP') {
      this.drawStatusPill(ctx, 'SHOO!', '#ff9800');
    } else if (this.slipTimer > 0) {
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
