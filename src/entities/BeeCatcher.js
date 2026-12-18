import { GAME_CONFIG, EVENTS } from '../config/GameConfig.js';

export const CATCHER_STATES = {
  PATROL: 'PATROL',
  DETECT: 'DETECT',
  CHASE: 'CHASE',
  WINDUP: 'WINDUP',
  SWIPE: 'SWIPE',
  RECOVERY: 'RECOVERY'
};

/**
 * Bee Catcher Enemy AI with state machine:
 * PATROL -> DETECT -> CHASE (or INTERCEPT) -> WINDUP -> SWIPE -> RECOVERY
 */
export class BeeCatcher {
  constructor(id, x, y, archetypeKey = 'regular', eventBus) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.archetypeKey = archetypeKey;
    const cfg = GAME_CONFIG.catchers.archetypes[archetypeKey] || GAME_CONFIG.catchers.archetypes.regular;
    this.cfg = cfg;
    this.radius = cfg.radius;
    this.angle = Math.random() * Math.PI * 2;
    this.eventBus = eventBus;

    this.state = CATCHER_STATES.PATROL;
    this.stateTimer = 0;
    this.slipTimer = 0;
    this.stingCooldownTimer = 0;
    this.forcedChaseTimer = 0;
    this.swipeHitEvaluated = false;

    this.patrolTarget = { x, y };
    this.pickPatrolTarget(x, y);
    this.animTime = Math.random() * 10;
    this.walkPhase = Math.random() * 2;
    this.dodgeAwarded = false;
    this.playerEnteredThreatZone = false;
  }

  pickPatrolTarget(originX = this.x, originY = this.y) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 160 + Math.random() * 240;
    this.patrolTarget.x = Math.max(
      110,
      Math.min(GAME_CONFIG.world.width - 110, originX + Math.cos(angle) * dist)
    );
    this.patrolTarget.y = Math.max(
      110,
      Math.min(GAME_CONFIG.world.height - 110, originY + Math.sin(angle) * dist)
    );
  }

  triggerSlip() {
    if (this.slipTimer > 0) return false;
    this.slipTimer = GAME_CONFIG.teaStall.catcherSlipDuration;
    this.state = CATCHER_STATES.RECOVERY;
    this.stateTimer = GAME_CONFIG.teaStall.catcherSlipDuration;
    const spin = Math.random() * Math.PI * 2;
    this.vx = Math.cos(spin) * 165;
    this.vy = Math.sin(spin) * 165;
    return true;
  }

  rushTarget(tx, ty, duration = 4.5) {
    this.forcedChaseTimer = duration;
    this.patrolTarget.x = tx;
    this.patrolTarget.y = ty;
    if (this.state !== CATCHER_STATES.SWIPE && this.state !== CATCHER_STATES.WINDUP) {
      this.state = CATCHER_STATES.CHASE;
      this.slipTimer = 0;
      this.stateTimer = 0;
    }
  }

  stingReaction(beeX, beeY) {
    if (this.stingCooldownTimer > 0 || this.state === CATCHER_STATES.SWIPE) return false;
    this.stingCooldownTimer = 1.35;
    this.angle = Math.atan2(beeY - this.y, beeX - this.x);
    if (this.slipTimer <= 0) {
      this.state = CATCHER_STATES.CHASE;
      this.stateTimer = 0;
    }
    return true;
  }

  getNetHitbox() {
    return {
      x: this.x + Math.cos(this.angle) * this.cfg.netReach,
      y: this.y + Math.sin(this.angle) * this.cfg.netReach,
      radius: this.cfg.netRadius
    };
  }

  update(dt, player, obstacles) {
    this.animTime += dt;
    if (this.stingCooldownTimer > 0) {
      this.stingCooldownTimer = Math.max(0, this.stingCooldownTimer - dt);
    }
    if (this.forcedChaseTimer > 0) {
      this.forcedChaseTimer = Math.max(0, this.forcedChaseTimer - dt);
    }

    if (this.slipTimer > 0) {
      this.slipTimer = Math.max(0, this.slipTimer - dt);
      this.vx *= Math.exp(-3.5 * dt);
      this.vy *= Math.exp(-3.5 * dt);
      this.angle += dt * 9;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      if (this.slipTimer <= 0) {
        this.state = CATCHER_STATES.PATROL;
        this.pickPatrolTarget();
      }
      return;
    }

    const dxToPlayer = player.x - this.x;
    const dyToPlayer = player.y - this.y;
    const distToPlayer = Math.hypot(dxToPlayer, dyToPlayer);
    const playerTargetable = player.state !== 'CAUGHT';

    if (this.state === CATCHER_STATES.PATROL) {
      if (playerTargetable && distToPlayer <= this.cfg.detectRadius) {
        this.state = CATCHER_STATES.DETECT;
        this.stateTimer = 0.25;
        this.vx *= 0.3;
        this.vy *= 0.3;
        this.eventBus.emit(EVENTS.CATCHER_DETECTED_PLAYER, { x: this.x, y: this.y });
        return;
      }

      const pdx = this.patrolTarget.x - this.x;
      const pdy = this.patrolTarget.y - this.y;
      const pdist = Math.hypot(pdx, pdy);
      if (pdist < 32) {
        this.pickPatrolTarget();
      } else {
        this.steerToward(pdx, pdy, pdist, this.cfg.patrolSpeed, obstacles, dt);
      }
    } else if (this.state === CATCHER_STATES.DETECT) {
      this.stateTimer -= dt;
      this.facePoint(player.x, player.y, dt * 14);
      if (this.stateTimer <= 0) {
        this.state = CATCHER_STATES.CHASE;
      }
    } else if (this.state === CATCHER_STATES.CHASE) {
      if (!playerTargetable || (distToPlayer > this.cfg.loseInterestRadius && this.forcedChaseTimer <= 0)) {
        this.state = CATCHER_STATES.PATROL;
        this.pickPatrolTarget();
        return;
      }

      if (distToPlayer <= this.cfg.attackRange) {
        this.state = CATCHER_STATES.WINDUP;
        this.stateTimer = this.cfg.windupDuration;
        this.swipeHitEvaluated = false;
        this.dodgeAwarded = false;
        this.playerEnteredThreatZone = true;
        this.facePoint(player.x, player.y, 1);
        this.eventBus.emit(EVENTS.CATCHER_WINDUP, { x: this.x, y: this.y });
        return;
      }

      let targetX = player.x;
      let targetY = player.y;
      if (this.archetypeKey === 'advanced') {
        const lead = Math.min(0.65, distToPlayer / 450) * this.cfg.predictionFactor;
        targetX += player.vx * lead;
        targetY += player.vy * lead;
      }

      const tdx = targetX - this.x;
      const tdy = targetY - this.y;
      const tdist = Math.hypot(tdx, tdy) || 1;
      const speedMult = this.forcedChaseTimer > 0 ? 1.18 : 1;
      this.steerToward(tdx, tdy, tdist, this.cfg.chaseSpeed * speedMult, obstacles, dt);
    } else if (this.state === CATCHER_STATES.WINDUP) {
      this.stateTimer -= dt;
      this.vx *= Math.exp(-10 * dt);
      this.vy *= Math.exp(-10 * dt);
      if (this.stateTimer > this.cfg.windupDuration * 0.35) {
        this.facePoint(player.x, player.y, dt * 8);
      }
      this.x += this.vx * dt;
      this.y += this.vy * dt;

      if (this.stateTimer <= 0) {
        this.state = CATCHER_STATES.SWIPE;
        this.stateTimer = this.cfg.swipeDuration;
        this.vx = Math.cos(this.angle) * 235;
        this.vy = Math.sin(this.angle) * 235;
        this.eventBus.emit(EVENTS.CATCHER_SWIPE, { x: this.x, y: this.y });
      }
    } else if (this.state === CATCHER_STATES.SWIPE) {
      this.stateTimer -= dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.vx *= Math.exp(-5 * dt);
      this.vy *= Math.exp(-5 * dt);

      if (this.stateTimer <= 0) {
        if (!this.swipeHitEvaluated && this.playerEnteredThreatZone && !this.dodgeAwarded) {
          const hb = this.getNetHitbox();
          if (Math.hypot(player.x - hb.x, player.y - hb.y) < hb.radius + 95) {
            this.dodgeAwarded = true;
            this.eventBus.emit(EVENTS.CATCHER_DODGED, { x: player.x, y: player.y });
          }
        }
        this.state = CATCHER_STATES.RECOVERY;
        this.stateTimer = this.cfg.recoveryDuration;
      }
    } else if (this.state === CATCHER_STATES.RECOVERY) {
      this.stateTimer -= dt;
      this.vx *= Math.exp(-8 * dt);
      this.vy *= Math.exp(-8 * dt);
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      if (this.stateTimer <= 0) {
        this.state = distToPlayer <= this.cfg.loseInterestRadius && playerTargetable
          ? CATCHER_STATES.CHASE
          : CATCHER_STATES.PATROL;
      }
    }
  }

  steerToward(dx, dy, dist, speed, obstacles, dt) {
    let desiredVx = (dx / dist) * speed;
    let desiredVy = (dy / dist) * speed;
    const nx = dx / dist;
    const ny = dy / dist;

    const lookX = this.x + nx * 52;
    const lookY = this.y + ny * 52;
    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      if (obs.shape === 'circle') {
        const odx = lookX - obs.x;
        const ody = lookY - obs.y;
        const r = obs.radius + this.radius + 18;
        const odist = Math.hypot(odx, ody);
        if (odist < r && odist > 0.01) {
          const ox = odx / odist;
          const oy = ody / odist;
          const tx = -oy;
          const ty = ox;
          const sign = tx * nx + ty * ny >= 0 ? 1 : -1;
          const push = ((r - odist) / r) * speed * 1.4;
          desiredVx += (ox * 0.8 + tx * sign * 0.8) * push;
          desiredVy += (oy * 0.8 + ty * sign * 0.8) * push;
        }
      } else {
        const closestX = Math.max(obs.x, Math.min(lookX, obs.x + obs.w));
        const closestY = Math.max(obs.y, Math.min(lookY, obs.y + obs.h));
        const odx = lookX - closestX;
        const ody = lookY - closestY;
        const odist = Math.hypot(odx, ody);
        const pad = this.radius + 18;
        if (odist < pad) {
          const ox = odist > 0.01 ? odx / odist : (this.x < obs.x + obs.w / 2 ? -1 : 1);
          const oy = odist > 0.01 ? ody / odist : (this.y < obs.y + obs.h / 2 ? -1 : 1);
          const tx = -oy;
          const ty = ox;
          const sign = tx * nx + ty * ny >= 0 ? 1 : -1;
          const push = ((pad - odist) / pad) * speed * 1.5;
          desiredVx += (ox * 0.8 + tx * sign * 0.9) * push;
          desiredVy += (oy * 0.8 + ty * sign * 0.9) * push;
        }
      }
    }

    const dLen = Math.hypot(desiredVx, desiredVy) || 1;
    desiredVx = (desiredVx / dLen) * speed;
    desiredVy = (desiredVy / dLen) * speed;

    const lerp = 1 - Math.exp(-7 * dt);
    this.vx += (desiredVx - this.vx) * lerp;
    this.vy += (desiredVy - this.vy) * lerp;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    const moveSpeed = Math.hypot(this.vx, this.vy);
    if (moveSpeed > 8) {
      this.walkPhase += (moveSpeed / 34) * dt;
      this.facePoint(this.x + this.vx, this.y + this.vy, dt * 11);
    }
  }

  facePoint(tx, ty, factor) {
    const targetAngle = Math.atan2(ty - this.y, tx - this.x);
    let diff = targetAngle - this.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.angle += diff * Math.min(1, factor);
  }

  render(ctx, assets, animator) {
    ctx.save();

    if (this.state === CATCHER_STATES.WINDUP || this.state === CATCHER_STATES.SWIPE) {
      const hb = this.getNetHitbox();
      const progress =
        this.state === CATCHER_STATES.WINDUP
          ? 1 - this.stateTimer / this.cfg.windupDuration
          : 1;

      ctx.fillStyle =
        this.state === CATCHER_STATES.SWIPE
          ? 'rgba(255, 61, 0, 0.36)'
          : `rgba(255, 82, 82, ${0.14 + progress * 0.2})`;
      ctx.beginPath();
      ctx.arc(hb.x, hb.y, hb.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = this.state === CATCHER_STATES.SWIPE ? '#ffeb3b' : '#ff5252';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(hb.x, hb.y, hb.radius * Math.max(0.2, progress), 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(20, 14, 8, 0.28)';
    ctx.beginPath();
    ctx.ellipse(this.x + 3, this.y + 5, this.radius, this.radius * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();

    const spriteKey = animator.getCatcherSprite(this);
    const size = 76;
    const drawn = assets.drawSprite(ctx, spriteKey, this.x, this.y, size, size, this.angle);
    if (!drawn) {
      ctx.fillStyle = this.archetypeKey === 'advanced' ? '#b71c1c' : '#6d4c41';
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.slipTimer > 0) {
      this.drawTag(ctx, 'SLIPPED!', '#ffca28');
    } else if (this.state === CATCHER_STATES.DETECT) {
      this.drawTag(ctx, '!', '#ffeb3b');
    } else if (this.state === CATCHER_STATES.WINDUP) {
      this.drawTag(ctx, 'NET!', '#ff5252');
    } else if (this.state === CATCHER_STATES.RECOVERY) {
      this.drawTag(ctx, '...', '#cfd8dc');
    }

    ctx.restore();
  }

  drawTag(ctx, text, color) {
    ctx.font = '900 15px "Fredoka", "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#1b140e';
    ctx.strokeText(text, this.x, this.y - this.radius - 18);
    ctx.fillStyle = color;
    ctx.fillText(text, this.x, this.y - this.radius - 18);
  }
}
