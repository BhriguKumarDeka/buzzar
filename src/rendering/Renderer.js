/**
 * Layered HTML5 Canvas 2D renderer following PRD Section 14.5:
 * Ground -> Hazards & Flowers -> Structures -> Characters -> Effects -> Foreground Canopies.
 */
export class Renderer {
  constructor(canvas, camera, assets) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.camera = camera;
    this.assets = assets;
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

    // Clear viewport backdrop
    ctx.fillStyle = '#4e7c31';
    ctx.fillRect(0, 0, this.camera.viewWidth, this.camera.viewHeight);

    const tl = this.camera.getTopLeft();
    ctx.save();
    ctx.translate(-tl.x, -tl.y);

    // Layers 1-3 + 5 (Ground, Roads, Tea Puddle, Nectar Flowers)
    market.renderGroundAndHazards(ctx, this.camera, this.assets);

    // Layer 4 (Stalls, Tea Stall, Crates, Bushes, Tree Trunks)
    market.renderStructures(ctx, this.camera, this.assets);

    // Layer 6 (Characters: Shoppers, Catchers, Player Bee)
    shopperSystem.render(ctx, this.camera, this.assets);
    catcherSystem.render(ctx, this.camera, this.assets);
    player.render(ctx, this.assets);

    // Layer 7 (Particles, Rings, Score Popups)
    effects.render(ctx, this.camera);

    // Layer 8 (Foreground Tree Canopies)
    market.renderForegroundCanopies(ctx, this.camera, this.assets, player);

    ctx.restore();

    // Capture sequence flash overlay
    if (captureFlash > 0) {
      ctx.fillStyle = `rgba(255, 65, 54, ${Math.min(0.45, captureFlash * 0.45)})`;
      ctx.fillRect(0, 0, this.camera.viewWidth, this.camera.viewHeight);
    }

    ctx.restore();
  }
}
