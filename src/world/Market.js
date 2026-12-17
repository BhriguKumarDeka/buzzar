import { MARKET_LAYOUT } from './MarketLayout.js';
import { Flower } from './Flowers.js';
import { TeaStall } from './TeaStall.js';
import { GAME_CONFIG } from '../config/GameConfig.js';
import {
  renderRuralProps,
  renderBushes,
  renderMarketStalls,
  renderTreeTrunks,
  renderTreeCanopies
} from './Stalls.js';

/**
 * Manages the chaotic rural Indian Haat marketplace world, pre-rendered dusty earth roads,
 * colliders, Chai Tapri, brick-bordered garden plots, street clutter, and tree canopies.
 */
export class Market {
  constructor() {
    this.width = MARKET_LAYOUT.width;
    this.height = MARKET_LAYOUT.height;
    this.obstacles = [];
    this.stalls = [];
    this.ruralProps = [];
    this.trees = [];
    this.bushes = [];
    this.flowers = [];
    this.teaStall = new TeaStall(MARKET_LAYOUT.teaStall);

    this.groundCanvas = document.createElement('canvas');
    this.groundCanvas.width = this.width;
    this.groundCanvas.height = this.height;
    this.buildStaticGeometry();
    this.prerenderGround();
  }

  buildStaticGeometry() {
    this.obstacles = [];
    this.stalls = MARKET_LAYOUT.stalls.map((s) => ({ ...s }));
    this.ruralProps = MARKET_LAYOUT.ruralProps.map((p) => ({ ...p }));
    this.trees = MARKET_LAYOUT.trees.map((t) => ({ ...t }));
    this.bushes = MARKET_LAYOUT.bushes.map((b) => ({ ...b }));

    for (const s of this.stalls) {
      this.obstacles.push({
        shape: 'box',
        x: s.x - s.w / 2 + 8,
        y: s.y - s.h / 2 + 8,
        w: s.w - 16,
        h: s.h - 16
      });
    }

    const ts = this.teaStall;
    this.obstacles.push({
      shape: 'box',
      x: ts.x + 10,
      y: ts.y + 10,
      w: ts.w - 20,
      h: ts.h - 20
    });

    for (const p of this.ruralProps) {
      if (!p.solid) continue;
      this.obstacles.push({
        shape: 'box',
        x: p.x - p.w / 2 + 6,
        y: p.y - p.h / 2 + 6,
        w: p.w - 12,
        h: p.h - 12
      });
    }

    for (const t of this.trees) {
      this.obstacles.push({
        shape: 'circle',
        x: t.x,
        y: t.y,
        radius: t.trunkRadius
      });
    }

    for (const b of this.bushes) {
      this.obstacles.push({
        shape: 'circle',
        x: b.x,
        y: b.y,
        radius: b.radius
      });
    }

    this.resetDynamicObjects();
  }

  resetDynamicObjects() {
    this.teaStall = new TeaStall(MARKET_LAYOUT.teaStall);
    this.flowers = MARKET_LAYOUT.flowers.map((pos, idx) => {
      const active = idx === 5 || idx === 6 || Math.random() < GAME_CONFIG.nectar.initialActiveRatio;
      return new Flower(pos.x, pos.y, idx, active);
    });
  }

  /**
   * Pre-renders an earthy, pixel-textured rural village haat ground with mud wheel ruts,
   * patchy trampled grass, scattered gravel, hay wisps, and a weathered chalk-ochre chowk.
   */
  prerenderGround() {
    const ctx = this.groundCanvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    // Wild patchy rural grass base
    ctx.fillStyle = '#5e8f3b';
    ctx.fillRect(0, 0, this.width, this.height);

    // Pixelated soil/grass mottling
    for (let y = 0; y < this.height; y += 16) {
      for (let x = 0; x < this.width; x += 16) {
        const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;
        if (h % 5 === 0) {
          ctx.fillStyle = '#4e7c30';
          ctx.fillRect(x, y, 16, 16);
        } else if (h % 7 === 0) {
          ctx.fillStyle = '#739e48';
          ctx.fillRect(x, y, 12, 12);
        } else if (h % 13 === 0) {
          // Bare worn dirt patch in the grass
          ctx.fillStyle = '#9c7d4e';
          ctx.fillRect(x, y, 14, 10);
        }
      }
    }

    // Dusty ochre rural dirt tracks
    for (const road of MARKET_LAYOUT.roads) {
      if (road.style === 'mud') {
        ctx.fillStyle = '#c4965a';
        ctx.beginPath();
        ctx.roundRect(road.x, road.y, road.w, road.h, 20);
        ctx.fill();

        ctx.strokeStyle = '#916738';
        ctx.lineWidth = 6;
        ctx.stroke();
      }
    }

    // Main packed-earth bazaar lanes & central chowk
    for (const road of MARKET_LAYOUT.roads) {
      if (road.style === 'packed_earth' || road.style === 'chowk') {
        ctx.fillStyle = '#d4aa70';
        ctx.beginPath();
        ctx.roundRect(road.x, road.y, road.w, road.h, 22);
        ctx.fill();

        ctx.strokeStyle = '#9e6b3b';
        ctx.lineWidth = 6;
        ctx.stroke();
      }
    }

    // Cart wheel ruts along the main avenues
    ctx.fillStyle = 'rgba(130, 86, 44, 0.28)';
    ctx.fillRect(190, 610, 1540, 8);
    ctx.fillRect(190, 662, 1540, 8);
    ctx.fillRect(928, 185, 8, 910);
    ctx.fillRect(984, 185, 8, 910);

    // Subtle dusty pebbles, straw wisps, and worn brick tiles across the ground
    for (let i = 0; i < 320; i++) {
      const px = 60 + ((i * 293 + 17) % (this.width - 120));
      const py = 60 + ((i * 197 + 53) % (this.height - 120));
      if (i % 3 === 0) {
        ctx.fillStyle = '#7d5a34';
        ctx.fillRect(px, py, 6, 4);
      } else if (i % 3 === 1) {
        ctx.fillStyle = '#e0bd6e';
        ctx.fillRect(px, py, 10, 3);
      } else {
        ctx.fillStyle = '#a86240';
        ctx.fillRect(px, py, 8, 6);
      }
    }

    // Faded chalk & terracotta central chowk circle (rural market gathering ring)
    ctx.save();
    ctx.translate(960, 640);
    ctx.fillStyle = '#b55636';
    ctx.beginPath();
    ctx.arc(0, 0, 86, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dfbe8c';
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 245, 220, 0.65)';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#c45e36';
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Rough brick & bamboo perimeter fence
    ctx.strokeStyle = '#5e341c';
    ctx.lineWidth = 14;
    ctx.strokeRect(8, 8, this.width - 16, this.height - 16);
    ctx.strokeStyle = '#a85132';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, this.width - 16, this.height - 16);
  }

  update(dt) {
    this.teaStall.update(dt);
    for (let i = 0; i < this.flowers.length; i++) {
      this.flowers[i].update(dt);
    }
  }

  renderGroundAndHazards(ctx, camera, assets) {
    const b = camera.getVisibleBounds(4);
    const sx = Math.max(0, Math.floor(b.left));
    const sy = Math.max(0, Math.floor(b.top));
    const ex = Math.min(this.width, Math.ceil(b.right));
    const ey = Math.min(this.height, Math.ceil(b.bottom));
    const sw = ex - sx;
    const sh = ey - sy;

    if (sw > 0 && sh > 0) {
      ctx.drawImage(this.groundCanvas, sx, sy, sw, sh, sx, sy, sw, sh);
    }

    this.teaStall.renderPuddle(ctx);

    for (let i = 0; i < this.flowers.length; i++) {
      const f = this.flowers[i];
      if (camera.isVisible(f.x, f.y, 90)) {
        f.render(ctx, assets);
      }
    }
  }

  renderStructures(ctx, camera, assets) {
    renderRuralProps(ctx, this.ruralProps, camera, assets);
    renderBushes(ctx, this.bushes, camera, assets);
    renderMarketStalls(ctx, this.stalls, camera, assets);

    if (camera.isVisible(this.teaStall.centerX, this.teaStall.centerY, 160)) {
      this.teaStall.renderStall(ctx, assets);
    }

    renderTreeTrunks(ctx, this.trees, camera);
  }

  renderForegroundCanopies(ctx, camera, assets, player) {
    renderTreeCanopies(ctx, this.trees, camera, assets, player);
  }
}
