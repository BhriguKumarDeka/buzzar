/**
 * Layered HTML5 Canvas 2D renderer following PRD Section 14.5:
 * Ground -> Hazards & Flowers -> Structures -> Characters -> Effects -> Foreground Canopies.
 */
export class Renderer {
  constructor(canvas, camera, assets, animator) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.camera = camera;
    this.assets = assets;
    this.animator = animator;
    this.dpr = 1;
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

  render({ market, shopperSystem, catcherSystem, player, effects, captureFlash }) {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    ctx.fillStyle = '#4e7c31';
    ctx.fillRect(0, 0, this.camera.viewWidth, this.camera.viewHeight);

    const tl = this.camera.getTopLeft();
    ctx.save();
    ctx.translate(-tl.x, -tl.y);

    market.renderGroundAndHazards(ctx, this.camera, this.assets);
    market.renderStructures(ctx, this.camera, this.assets);

    shopperSystem.render(ctx, this.camera, this.assets, this.animator);
    catcherSystem.render(ctx, this.camera, this.assets, this.animator);
    player.render(ctx, this.assets, this.animator);

    effects.render(ctx, this.camera);
    market.renderForegroundCanopies(ctx, this.camera, this.assets, player);

    ctx.restore();

    if (captureFlash > 0) {
      ctx.fillStyle = `rgba(255, 65, 54, ${Math.min(0.45, captureFlash * 0.45)})`;
      ctx.fillRect(0, 0, this.camera.viewWidth, this.camera.viewHeight);
    }

    ctx.restore();
  }
}
