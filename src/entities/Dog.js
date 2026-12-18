import { GAME_CONFIG } from '../config/GameConfig.js';

export const DOG_STATES = {
  SEEK_NOISE: 'SEEK_NOISE',
  CHASE: 'CHASE',
  CONFUSED: 'CONFUSED',
  WINDUP: 'WINDUP',
  LUNGE: 'LUNGE',
  COOLDOWN: 'COOLDOWN',
  RETREAT: 'RETREAT'
};

/**
 * Rural Bazaar Hound released when Panic Threshold hits 100%.
 * Hunts by hearing the bee's buzz noise; loses track if bee hides still in trees or flies silently.
 */
export class Dog {
  constructor(id, x, y, variant = 'tan') {
    this.id = id;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = 16;
    this.variant = variant;
    this.angle = Math.random() * Math.PI * 2;

    this.state = DOG_STATES.SEEK_NOISE;
    this.stateTimer = 0;
    this.lungeHitEvaluated = false;

    this.targetX = 960;
    this.targetY = 640;
    this.retreatX = x;
    this.retreatY = y;
    this.animTime = Math.random() * 6;
    this.walkPhase = 0;
    this.barkTimer = 0.35 + Math.random() * 0.9;
    this.doneRetreating = false;
  }

  startRetreat() {
    this.state = DOG_STATES.RETREAT;
    this.stateTimer = 4.0;
  }

  update(dt, player, obstacles, onBark = null) {
    this.animTime += dt;
    this.barkTimer = Math.max(0, this.barkTimer - dt);

    if (this.state === DOG_STATES.RETREAT) {
      this.stateTimer -= dt;
      const dx = this.retreatX - this.x;
      const dy = this.retreatY - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 28 || this.stateTimer <= 0) {
        this.doneRetreating = true;
        return;
      }
      this.steerToward(dx, dy, dist, GAME_CONFIG.panicThreshold.dogChaseSpeed, obstacles, dt);
      return;
    }

    const dxBee = player.x - this.x;
    const dyBee = player.y - this.y;
    const distBee = Math.hypot(dxBee, dyBee);

    // Can the dog hear or closely spot the bee?
    const heardBuzz = !player.isHiddenInTree && distBee <= player.buzzNoiseRadius + 45;
    const closeSight = !player.isHiddenInTree && distBee <= 92;

    if (heardBuzz || closeSight) {
      this.targetX = player.x;
      this.targetY = player.y;
    }

    if (this.state === DOG_STATES.WINDUP) {
      this.stateTimer -= dt;
      this.vx *= Math.exp(-10 * dt);
      this.vy *= Math.exp(-10 * dt);
      this.facePoint(player.x, player.y, dt * 12);
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      if (this.stateTimer <= 0) {
        this.state = DOG_STATES.LUNGE;
        this.stateTimer = 0.18;
        this.lungeHitEvaluated = false;
        this.vx = Math.cos(this.angle) * GAME_CONFIG.panicThreshold.dogLungeSpeed;
        this.vy = Math.sin(this.angle) * GAME_CONFIG.panicThreshold.dogLungeSpeed;
        onBark?.(this);
      }
      return;
    }

    if (this.state === DOG_STATES.LUNGE) {
      this.stateTimer -= dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.walkPhase += dt * 16;
      if (this.stateTimer <= 0) {
        this.state = DOG_STATES.COOLDOWN;
        this.stateTimer = 0.68;
      }
      return;
    }

    if (this.state === DOG_STATES.COOLDOWN) {
      this.stateTimer -= dt;
      this.vx *= Math.exp(-7 * dt);
      this.vy *= Math.exp(-7 * dt);
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      if (this.stateTimer <= 0) {
        this.state = heardBuzz || closeSight ? DOG_STATES.CHASE : DOG_STATES.CONFUSED;
        this.stateTimer = 1.6;
      }
      return;
    }

    if (heardBuzz || closeSight) {
      this.state = DOG_STATES.CHASE;
      if (this.barkTimer <= 0) {
        this.barkTimer = 1.7 + Math.random() * 1.1;
        onBark?.(this);
      }
      if (distBee <= 62 && player.canAct() && !player.isHiddenInTree) {
        this.state = DOG_STATES.WINDUP;
        this.stateTimer = 0.21;
        return;
      }
      this.steerToward(dxBee, dyBee, distBee || 1, GAME_CONFIG.panicThreshold.dogChaseSpeed, obstacles, dt);
      return;
    }

    // Lost the bee's buzz — head to last heard spot then sniff confused
    const tdx = this.targetX - this.x;
    const tdy = this.targetY - this.y;
    const tdist = Math.hypot(tdx, tdy);
    if (tdist > 36 && this.state === DOG_STATES.SEEK_NOISE) {
      this.steerToward(tdx, tdy, tdist, GAME_CONFIG.panicThreshold.dogWalkSpeed, obstacles, dt);
    } else {
      if (this.state !== DOG_STATES.CONFUSED) {
        this.state = DOG_STATES.CONFUSED;
        this.stateTimer = 1.8;
      }
      this.stateTimer -= dt;
      this.vx *= Math.exp(-6 * dt);
      this.vy *= Math.exp(-6 * dt);
      this.angle += Math.sin(this.animTime * 4 + this.id) * 1.4 * dt;
      if (this.stateTimer <= 0) {
        // Wander to another bazaar lane listening for noise
        this.state = DOG_STATES.SEEK_NOISE;
        this.targetX = 300 + Math.random() * (GAME_CONFIG.world.width - 600);
        this.targetY = 260 + Math.random() * (GAME_CONFIG.world.height - 520);
      }
    }
  }

  steerToward(dx, dy, dist, speed, obstacles, dt) {
    let desiredVx = (dx / dist) * speed;
    let desiredVy = (dy / dist) * speed;
    const nx = dx / dist;
    const ny = dy / dist;
    const lookX = this.x + nx * 44;
    const lookY = this.y + ny * 44;

    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      if (obs.shape === 'circle') {
        const odx = lookX - obs.x;
        const ody = lookY - obs.y;
        const r = obs.radius + this.radius + 14;
        const od = Math.hypot(odx, ody);
        if (od < r && od > 0.01) {
          const ox = odx / od;
          const oy = ody / od;
          const tx = -oy;
          const ty = ox;
          const sign = tx * nx + ty * ny >= 0 ? 1 : -1;
          const push = ((r - od) / r) * speed * 1.35;
          desiredVx += (ox * 0.7 + tx * sign * 0.9) * push;
          desiredVy += (oy * 0.7 + ty * sign * 0.9) * push;
        }
      } else {
        const cx = Math.max(obs.x, Math.min(lookX, obs.x + obs.w));
        const cy = Math.max(obs.y, Math.min(lookY, obs.y + obs.h));
        const odx = lookX - cx;
        const ody = lookY - cy;
        const od = Math.hypot(odx, ody);
        const pad = this.radius + 14;
        if (od < pad) {
          const ox = od > 0.01 ? odx / od : (this.x < obs.x + obs.w / 2 ? -1 : 1);
          const oy = od > 0.01 ? ody / od : (this.y < obs.y + obs.h / 2 ? -1 : 1);
          const tx = -oy;
          const ty = ox;
          const sign = tx * nx + ty * ny >= 0 ? 1 : -1;
          const push = ((pad - od) / pad) * speed * 1.4;
          desiredVx += (ox * 0.7 + tx * sign * 0.95) * push;
          desiredVy += (oy * 0.7 + ty * sign * 0.95) * push;
        }
      }
    }

    const len = Math.hypot(desiredVx, desiredVy) || 1;
    desiredVx = (desiredVx / len) * speed;
    desiredVy = (desiredVy / len) * speed;

    const lerp = 1 - Math.exp(-8 * dt);
    this.vx += (desiredVx - this.vx) * lerp;
    this.vy += (desiredVy - this.vy) * lerp;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    const sp = Math.hypot(this.vx, this.vy);
    if (sp > 10) {
      this.walkPhase += (sp / 26) * dt;
      this.facePoint(this.x + this.vx, this.y + this.vy, dt * 13);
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

    if (this.state === DOG_STATES.WINDUP) {
      ctx.strokeStyle = 'rgba(255, 82, 82, 0.8)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(this.x + Math.cos(this.angle) * 24, this.y + Math.sin(this.angle) * 24, 34, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(20, 12, 6, 0.25)';
    ctx.beginPath();
    ctx.ellipse(this.x + 2, this.y + 4, 17, 11, this.angle, 0, Math.PI * 2);
    ctx.fill();

    const prefix = `dog_${this.variant}`;
    let sprite = `${prefix}_run_1`;
    if (this.state === DOG_STATES.CONFUSED) sprite = `${prefix}_sniff`;
    else if (this.state === DOG_STATES.WINDUP || this.state === DOG_STATES.LUNGE) sprite = `${prefix}_lunge`;
    else sprite = Math.floor(this.walkPhase) % 2 === 0 ? `${prefix}_run_1` : `${prefix}_run_2`;

    const drawn = assets.drawSprite(ctx, sprite, this.x, this.y, 62, 62, this.angle);
    if (!drawn) {
      ctx.fillStyle = '#a1683a';
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.state === DOG_STATES.CONFUSED) {
      this.drawTag(ctx, '?', '#ffe082');
    } else if (this.state === DOG_STATES.WINDUP) {
      this.drawTag(ctx, 'GRRR!', '#ff5252');
    } else if (this.state === DOG_STATES.CHASE) {
      this.drawTag(ctx, 'WOOF!', '#ff7043');
    }

    ctx.restore();
  }

  drawTag(ctx, text, color) {
    ctx.font = '900 13px "Fredoka", "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#1e120a';
    ctx.strokeText(text, this.x, this.y - 24);
    ctx.fillStyle = color;
    ctx.fillText(text, this.x, this.y - 24);
  }
}
