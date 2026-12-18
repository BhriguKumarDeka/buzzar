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

    // Cached offscreen buffer for Day/Night lantern cutouts (no per-frame allocation)
    this.lightCanvas = document.createElement('canvas');
    this.lightCtx = this.lightCanvas.getContext('2d');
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

  render({
    market,
    shopperSystem,
    catcherSystem,
    fruitVendorSystem = null,
    panicMeterSystem = null,
    powerUpSystem = null,
    lightingState = null,
    player,
    effects,
    captureProgress = 0
  }) {
    const ctx = this.ctx;
    const vw = this.camera.viewWidth;
    const vh = this.camera.viewHeight;
    const houndHuntActive = Boolean(panicMeterSystem?.huntActive);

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
    if (fruitVendorSystem) {
      fruitVendorSystem.renderSplats(ctx, this.camera, this.assets);
    }
    market.renderStructures(
      ctx,
      this.camera,
      this.assets,
      Boolean(lightingState && lightingState.streetLightsOn)
    );

    if (powerUpSystem) {
      powerUpSystem.render(ctx, this.camera, this.assets);
    }
    shopperSystem.render(ctx, this.camera, this.assets, this.animator);
    if (fruitVendorSystem) {
      fruitVendorSystem.render(ctx, this.camera, this.assets);
    }
    catcherSystem.render(ctx, this.camera, this.assets, this.animator);
    if (panicMeterSystem) {
      panicMeterSystem.render(ctx, this.camera, this.assets);
    }
    player.render(ctx, this.assets, this.animator, houndHuntActive);

    effects.render(ctx, this.camera);
    market.renderForegroundCanopies(ctx, this.camera, this.assets, player);

    ctx.restore();

    // Day / Night ambient tint with warm lantern cutouts around bee, chai tapri, and stalls
    if (lightingState && lightingState.darkness > 0.015) {
      this.renderDayNightOverlay(ctx, vw, vh, market, player, lightingState);
    }

    // Hound Hunt crimson tunnel-vision vignette when zoomed in
    if (houndHuntActive && captureProgress <= 0) {
      const huntGrad = ctx.createRadialGradient(
        vw / 2,
        vh / 2,
        Math.min(vw, vh) * 0.25,
        vw / 2,
        vh / 2,
        Math.max(vw, vh) * 0.72
      );
      huntGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      huntGrad.addColorStop(1, player.isHiddenInTree ? 'rgba(34, 84, 36, 0.24)' : 'rgba(145, 24, 18, 0.34)');
      ctx.fillStyle = huntGrad;
      ctx.fillRect(0, 0, vw, vh);
    }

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

  renderDayNightOverlay(ctx, vw, vh, market, player, lightingState) {
    const lCanvas = this.lightCanvas;
    if (lCanvas.width !== vw || lCanvas.height !== vh) {
      lCanvas.width = vw;
      lCanvas.height = vh;
    }

    const lctx = this.lightCtx;
    lctx.save();
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, vw, vh);
    lctx.fillStyle = `rgba(${lightingState.tintRgb}, ${lightingState.darkness})`;
    lctx.fillRect(0, 0, vw, vh);

    // Cut warm lantern light pools out of the twilight/night layer
    lctx.globalCompositeOperation = 'destination-out';
    const cutLight = (worldX, worldY, radiusWorld, strength = 0.85) => {
      const s = this.camera.worldToScreen(worldX, worldY);
      const r = radiusWorld * this.camera.zoom;
      if (s.x + r < 0 || s.x - r > vw || s.y + r < 0 || s.y - r > vh) return;
      const g = lctx.createRadialGradient(s.x, s.y, r * 0.12, s.x, s.y, r);
      g.addColorStop(0, `rgba(0, 0, 0, ${strength})`);
      g.addColorStop(0.55, `rgba(0, 0, 0, ${strength * 0.48})`);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(s.x, s.y, r, 0, Math.PI * 2);
      lctx.fill();
    };

    cutLight(player.x, player.y, 152, 0.9);
    if (market.teaStall) {
      cutLight(market.teaStall.centerX, market.teaStall.centerY, 175, 0.86);
    }
    if (lightingState.streetLightsOn) {
      for (const lamp of market.streetLights || []) {
        cutLight(lamp.x, lamp.y - 12, 168, 0.93);
      }
    }
    for (const stall of market.stalls || []) {
      cutLight(stall.x, stall.y, 130, 0.65);
    }
    lctx.restore();

    ctx.drawImage(lCanvas, 0, 0);

    // Soft warm amber lantern glow around Bee, Chai Tapri, and lit street lamps at dusk/night
    if (lightingState.warmGlow > 0.05) {
      ctx.save();
      const drawWarmBloom = (worldX, worldY, radiusWorld, alpha) => {
        const s = this.camera.worldToScreen(worldX, worldY);
        const r = radiusWorld * this.camera.zoom;
        const g = ctx.createRadialGradient(s.x, s.y, 6, s.x, s.y, r);
        g.addColorStop(0, `rgba(255, 196, 88, ${alpha})`);
        g.addColorStop(1, 'rgba(255, 160, 50, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
        ctx.fill();
      };
      drawWarmBloom(player.x, player.y, 105, 0.14 * lightingState.warmGlow);
      if (market.teaStall) {
        drawWarmBloom(
          market.teaStall.centerX,
          market.teaStall.centerY,
          140,
          0.22 * lightingState.warmGlow
        );
      }
      if (lightingState.streetLightsOn) {
        for (const lamp of market.streetLights || []) {
          if (this.camera.isVisible(lamp.x, lamp.y, 180)) {
            drawWarmBloom(lamp.x, lamp.y - 14, 150, 0.26 * lightingState.warmGlow);
          }
        }
      }
      ctx.restore();
    }
  }
}
