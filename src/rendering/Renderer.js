/**
 * Layered HTML5 Canvas 2D renderer with dynamic camera zoom,
 * impact screen flashes, and capture zoom spotlight.
 */
export class Renderer {
  constructor(canvas, camera, assets, animator) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.camera = camera;
    this.assets = assets;
    this.animator = animator;
    this.dpr = 1;

    this.impactFlash = {
      color: '255, 213, 79',
      alpha: 0,
      decay: 3.5
    };
  }

  triggerImpactFlash(rgbColor = '255, 213, 79', alpha = 0.35, decay = 3.2) {
    if (alpha >= this.impactFlash.alpha) {
      this.impactFlash.color = rgbColor;
      this.impactFlash.alpha = alpha;
      this.impactFlash.decay = decay;
    }
  }

  update(dt) {
    if (this.impactFlash.alpha > 0) {
      this.impactFlash.alpha = Math.max(0, this.impactFlash.alpha - this.impactFlash.decay * dt);
    }
  }

  resize() {
    const rect = this.canvas.parentElement
      ? this.canvas.parentElement.getBoundingClientRect()
      : { width: window.innerWidth, height: window.innerHeight };
    const width = Math.max(320, Math.floor(rect.width));
    const height = Math.max(240, Math.floor(rect.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.floor(width * this.dpr);
    this.canvas.height = Math.floor(height * this.dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;

    this.camera.setViewport(width, height);
  }

  render({ market, shopperSystem, catcherSystem, player, effects, captureProgress = 0 }) {
    const ctx = this.ctx;
    const vw = this.camera.viewWidth;
    const vh = this.camera.viewHeight;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = '#4e7c31';
    ctx.fillRect(0, 0, vw, vh);

    // Camera transform supporting smooth zoom and screen shake
    ctx.save();
    ctx.translate(vw / 2 + this.camera.offsetX, vh / 2 + this.camera.offsetY);
    ctx.scale(this.camera.zoom, this.camera.zoom);
    ctx.translate(-this.camera.x, -this.camera.y);

    market.renderGroundAndHazards(ctx, this.camera, this.assets);
    market.renderStructures(ctx, this.camera, this.assets);

    shopperSystem.render(ctx, this.camera, this.assets, this.animator);
    catcherSystem.render(ctx, this.camera, this.assets, this.animator);
    player.render(ctx, this.assets, this.animator);

    effects.render(ctx, this.camera);
    market.renderForegroundCanopies(ctx, this.camera, this.assets, player);

    ctx.restore();

    // Screen-space impact edge flash vignette (dash multi-hit, chai spill, nectar, catcher windup)
    if (this.impactFlash.alpha > 0.01) {
      const grad = ctx.createRadialGradient(
        vw / 2,
        vh / 2,
        Math.min(vw, vh) * 0.24,
        vw / 2,
        vh / 2,
        Math.max(vw, vh) * 0.72
      );
      grad.addColorStop(0, `rgba(${this.impactFlash.color}, 0)`);
      grad.addColorStop(1, `rgba(${this.impactFlash.color}, ${this.impactFlash.alpha})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, vw, vh);
    }

    // Caught zoom spotlight vignette + dramatic red pulse
    if (captureProgress > 0) {
      const darkAlpha = Math.min(0.68, captureProgress * 0.72);
      const spotGrad = ctx.createRadialGradient(
        vw / 2,
        vh / 2,
        55,
        vw / 2,
        vh / 2,
        Math.max(vw, vh) * 0.52
      );
      spotGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      spotGrad.addColorStop(0.55, `rgba(26, 10, 6, ${darkAlpha * 0.65})`);
      spotGrad.addColorStop(1, `rgba(18, 6, 4, ${darkAlpha})`);
      ctx.fillStyle = spotGrad;
      ctx.fillRect(0, 0, vw, vh);
    }

    ctx.restore();
  }
}
