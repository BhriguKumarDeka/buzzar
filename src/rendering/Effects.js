/**
 * Object-pooled particle, ring, and floating text popup system.
 * Pre-allocates arrays to prevent GC spikes during intense chaos sequences.
 */
const MAX_PARTICLES = 260;
const MAX_POPUPS = 40;
const MAX_RINGS = 32;

export class EffectsSystem {
  constructor() {
    this.particles = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 4,
      endSize: 0,
      color: '#ffffff',
      alpha: 1,
      drag: 4,
      gravity: 0
    }));

    this.popups = Array.from({ length: MAX_POPUPS }, () => ({
      active: false,
      x: 0,
      y: 0,
      vy: -55,
      text: '',
      color: '#ffe047',
      scale: 1,
      life: 0,
      maxLife: 0.9
    }));

    this.rings = Array.from({ length: MAX_RINGS }, () => ({
      active: false,
      x: 0,
      y: 0,
      startRadius: 10,
      endRadius: 60,
      color: '#ffffff',
      lineWidth: 3,
      life: 0,
      maxLife: 0.35
    }));
  }

  reset() {
    for (const p of this.particles) p.active = false;
    for (const pop of this.popups) pop.active = false;
    for (const r of this.rings) r.active = false;
  }

  spawnParticle(opts) {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.x = opts.x;
        p.y = opts.y;
        p.vx = opts.vx || 0;
        p.vy = opts.vy || 0;
        p.life = opts.life || 0.45;
        p.maxLife = p.life;
        p.size = opts.size || 5;
        p.endSize = opts.endSize ?? 0;
        p.color = opts.color || '#ffd54f';
        p.alpha = opts.alpha ?? 1;
        p.drag = opts.drag ?? 4.5;
        return;
      }
    }
  }

  spawnBurst(x, y, count, colorPalette, speedMin = 60, speedMax = 210, size = 5, life = 0.4) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = speedMin + Math.random() * (speedMax - speedMin);
      const color = colorPalette[i % colorPalette.length];
      this.spawnParticle({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: size * (0.75 + Math.random() * 0.55),
        endSize: 0.5,
        life: life * (0.75 + Math.random() * 0.5),
        color,
        drag: 5
      });
    }
  }

  spawnRing(x, y, startRadius, endRadius, color = '#ffe066', lineWidth = 4, life = 0.32) {
    for (let i = 0; i < MAX_RINGS; i++) {
      const r = this.rings[i];
      if (!r.active) {
        r.active = true;
        r.x = x;
        r.y = y;
        r.startRadius = startRadius;
        r.endRadius = endRadius;
        r.color = color;
        r.lineWidth = lineWidth;
        r.life = life;
        r.maxLife = life;
        return;
      }
    }
  }

  spawnPopup(x, y, text, color = '#ffe066', scale = 1, life = 0.95) {
    for (let i = 0; i < MAX_POPUPS; i++) {
      const pop = this.popups[i];
      if (!pop.active) {
        pop.active = true;
        pop.x = x;
        pop.y = y;
        pop.vy = -58;
        pop.text = text;
        pop.color = color;
        pop.scale = scale;
        pop.life = life;
        pop.maxLife = life;
        return;
      }
    }
  }

  emitStingImpact(x, y) {
    this.spawnRing(x, y, 10, 52, '#ffeb3b', 4, 0.25);
    this.spawnBurst(x, y, 12, ['#ffeb3b', '#ff9800', '#ffffff'], 90, 260, 6, 0.34);
  }

  emitDashTrail(x, y, angle) {
    const backX = x - Math.cos(angle) * 14;
    const backY = y - Math.sin(angle) * 14;
    this.spawnBurst(backX, backY, 2, ['#ffe082', '#fff59d', '#ffca28'], 20, 75, 5, 0.22);
  }

  emitDashHit(x, y) {
    this.spawnRing(x, y, 14, 72, '#ff6d00', 5, 0.3);
    this.spawnBurst(x, y, 16, ['#ff9100', '#ffea00', '#ff3d00', '#ffffff'], 110, 320, 7, 0.42);
  }

  emitNectarCollect(x, y) {
    this.spawnRing(x, y, 10, 68, '#ff80ab', 4, 0.42);
    this.spawnBurst(x, y, 18, ['#ffd54f', '#ff80ab', '#69f0ae', '#ffffff'], 70, 230, 6, 0.55);
  }

  emitTeaSplash(x, y) {
    this.spawnRing(x, y, 22, 132, '#c88a4b', 6, 0.45);
    this.spawnBurst(x, y, 26, ['#c88a4b', '#e0a96d', '#8d5524', '#fff8e1'], 90, 280, 7, 0.52);
  }

  emitDust(x, y) {
    this.spawnBurst(x, y, 3, ['#d7ccc8', '#bcaaa4'], 15, 55, 5, 0.35);
  }

  update(dt) {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      const damp = Math.exp(-p.drag * dt);
      p.vx *= damp;
      p.vy *= damp;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = 0; i < MAX_RINGS; i++) {
      const r = this.rings[i];
      if (!r.active) continue;
      r.life -= dt;
      if (r.life <= 0) {
        r.active = false;
      }
    }

    for (let i = 0; i < MAX_POPUPS; i++) {
      const pop = this.popups[i];
      if (!pop.active) continue;
      pop.life -= dt;
      if (pop.life <= 0) {
        pop.active = false;
        continue;
      }
      pop.y += pop.vy * dt;
      pop.vy *= Math.exp(-2.4 * dt);
    }
  }

  render(ctx, camera) {
    for (let i = 0; i < MAX_RINGS; i++) {
      const r = this.rings[i];
      if (!r.active || !camera.isVisible(r.x, r.y, r.endRadius + 20)) continue;
      const t = 1 - r.life / r.maxLife;
      const radius = r.startRadius + (r.endRadius - r.startRadius) * t;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = Math.max(1, r.lineWidth * (1 - t * 0.6));
      ctx.beginPath();
      ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active || !camera.isVisible(p.x, p.y, 40)) continue;
      const ratio = p.life / p.maxLife;
      const radius = p.endSize + (p.size - p.endSize) * ratio;
      ctx.save();
      ctx.globalAlpha = p.alpha * ratio;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.5, radius), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (let i = 0; i < MAX_POPUPS; i++) {
      const pop = this.popups[i];
      if (!pop.active || !camera.isVisible(pop.x, pop.y, 120)) continue;
      const ratio = pop.life / pop.maxLife;
      const alpha = ratio < 0.25 ? ratio / 0.25 : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${Math.round(18 * pop.scale)}px "Fredoka", "Trebuchet MS", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(26, 20, 14, 0.9)';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }
}
