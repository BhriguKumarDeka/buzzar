import { MARKET_LAYOUT } from './MarketLayout.js';
import { Flower } from './Flowers.js';
import { TeaStall } from './TeaStall.js';
import { GAME_CONFIG } from '../config/GameConfig.js';
import {
  renderRuralProps,
  renderBushes,
  renderMarketStalls,
  renderTreeTrunks,
  renderTreeCanopies,
  renderStreetLights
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
    this.streetLights = [];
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
    this.streetLights = (MARKET_LAYOUT.streetLights || []).map((l) => ({ ...l }));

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

    for (const lamp of this.streetLights) {
      this.obstacles.push({
        shape: 'circle',
        x: lamp.x,
        y: lamp.y,
        radius: lamp.radius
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
   * Pre-renders a clean, readable rural haat ground with calm grass, distinct dusty
   * earth avenues, subtle wheel ruts, and a clear central chowk ring so actors pop clearly.
   */
  prerenderGround() {
    const ctx = this.groundCanvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    // Clean sunlit rural grass base
    ctx.fillStyle = '#62963e';
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle sparse grass tufts (clean, low visual noise)
    for (let y = 32; y < this.height - 32; y += 48) {
      for (let x = 32; x < this.width - 32; x += 48) {
        const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;
        if (h % 4 === 0) {
          ctx.fillStyle = '#558734';
          ctx.fillRect(x, y, 8, 4);
          ctx.fillRect(x + 2, y - 4, 4, 4);
        } else if (h % 7 === 0) {
          ctx.fillStyle = '#71a84b';
          ctx.fillRect(x, y, 10, 4);
        }
      }
    }

    // Dusty ochre rural dirt tracks
    for (const road of MARKET_LAYOUT.roads) {
      if (road.style === 'mud') {
        ctx.fillStyle = '#caa068';
        ctx.beginPath();
        ctx.roundRect(road.x, road.y, road.w, road.h, 20);
        ctx.fill();

        ctx.strokeStyle = '#9c7242';
        ctx.lineWidth = 5;
        ctx.stroke();
      }
    }

    // Main packed-earth bazaar lanes & central chowk
    for (const road of MARKET_LAYOUT.roads) {
      if (road.style === 'packed_earth' || road.style === 'chowk') {
        ctx.fillStyle = '#d9b47d';
        ctx.beginPath();
        ctx.roundRect(road.x, road.y, road.w, road.h, 22);
        ctx.fill();

        ctx.strokeStyle = '#a47344';
        ctx.lineWidth = 5;
        ctx.stroke();
      }
    }

    // Subtle cart wheel ruts along main avenues
    ctx.fillStyle = 'rgba(130, 86, 44, 0.18)';
    ctx.fillRect(190, 612, 1540, 6);
    ctx.fillRect(190, 664, 1540, 6);
    ctx.fillRect(930, 185, 6, 910);
    ctx.fillRect(984, 185, 6, 910);

    // Light sparse pebbles only along road edges
    for (let i = 0; i < 60; i++) {
      const px = 210 + ((i * 293 + 17) % (this.width - 420));
      const py = 210 + ((i * 197 + 53) % (this.height - 420));
      ctx.fillStyle = i % 2 === 0 ? 'rgba(125, 90, 52, 0.25)' : 'rgba(224, 189, 110, 0.3)';
      ctx.fillRect(px, py, 5, 3);
    }

    // Faded chalk & terracotta central chowk circle
    ctx.save();
    ctx.translate(960, 640);
    ctx.fillStyle = '#b85b3a';
    ctx.beginPath();
    ctx.arc(0, 0, 84, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0c292';
    ctx.beginPath();
    ctx.arc(0, 0, 73, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 245, 220, 0.65)';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, 61, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#c45e36';
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Rough brick & timber perimeter wall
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

  renderStructures(ctx, camera, assets, streetLightsOn = false) {
    renderRuralProps(ctx, this.ruralProps, camera, assets);
    renderBushes(ctx, this.bushes, camera, assets);
    renderMarketStalls(ctx, this.stalls, camera, assets);

    if (camera.isVisible(this.teaStall.centerX, this.teaStall.centerY, 160)) {
      this.teaStall.renderStall(ctx, assets);
    }

    renderStreetLights(ctx, this.streetLights, camera, assets, streetLightsOn);
    renderTreeTrunks(ctx, this.trees, camera);
  }

  renderForegroundCanopies(ctx, camera, assets, player) {
    renderTreeCanopies(ctx, this.trees, camera, assets, player);
  }
}
