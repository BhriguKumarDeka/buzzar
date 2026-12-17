import { MARKET_LAYOUT } from './MarketLayout.js';
import { Flower } from './Flowers.js';
import { TeaStall } from './TeaStall.js';
import { GAME_CONFIG } from '../config/GameConfig.js';
import {
  renderGroundDecals,
  renderCrates,
  renderIndianProps,
  renderBushes,
  renderMarketStalls,
  renderOverheadTorans,
  renderTreeTrunks,
  renderTreeCanopies
} from './Stalls.js';

/**
 * Manages the static Indian Bazaar marketplace world, pre-rendered sandstone ground & rangoli,
 * colliders, interactive Chai Tapri, nectar flowers, small Indian props, and tree canopies.
 */
export class Market {
  constructor() {
    this.width = MARKET_LAYOUT.width;
    this.height = MARKET_LAYOUT.height;
    this.obstacles = [];
    this.stalls = [];
    this.crates = [];
    this.indianProps = [];
    this.groundDecals = [];
    this.overheadTorans = [];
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
    this.crates = MARKET_LAYOUT.crates.map((c) => ({ ...c }));
    this.indianProps = MARKET_LAYOUT.indianProps.map((p) => ({ ...p }));
    this.groundDecals = MARKET_LAYOUT.groundDecals.map((d) => ({ ...d }));
    this.overheadTorans = MARKET_LAYOUT.overheadTorans.map((t) => ({ ...t }));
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

    for (const c of this.crates) {
      this.obstacles.push({
        shape: 'box',
        x: c.x - c.w / 2 + 4,
        y: c.y - c.h / 2 + 4,
        w: c.w - 8,
        h: c.h - 8
      });
    }

    for (const p of this.indianProps) {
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

  prerenderGround() {
    const ctx = this.groundCanvas.getContext('2d');

    ctx.fillStyle = '#6da644';
    ctx.fillRect(0, 0, this.width, this.height);

    for (let y = 0; y < this.height; y += 64) {
      for (let x = 0; x < this.width; x += 64) {
        if (((x / 64 + y / 64) | 0) % 2 === 0) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
          ctx.fillRect(x, y, 64, 64);
        }
        ctx.fillStyle = 'rgba(42, 86, 24, 0.22)';
        const gx = x + ((x * 13 + y * 7) % 44) + 10;
        const gy = y + ((x * 5 + y * 19) % 44) + 10;
        ctx.fillRect(gx, gy, 3, 7);
        ctx.fillRect(gx + 5, gy + 2, 3, 5);
      }
    }

    for (const road of MARKET_LAYOUT.roads) {
      if (road.style === 'dirt') {
        ctx.fillStyle = '#dfb577';
        ctx.beginPath();
        ctx.roundRect(road.x, road.y, road.w, road.h, 24);
        ctx.fill();

        ctx.strokeStyle = '#bc8b4e';
        ctx.lineWidth = 4;
        ctx.stroke();
      }
    }

    for (const road of MARKET_LAYOUT.roads) {
      if (road.style === 'stone' || road.style === 'plaza') {
        ctx.fillStyle = '#e7d4b5';
        ctx.beginPath();
        ctx.roundRect(road.x, road.y, road.w, road.h, 22);
        ctx.fill();

        ctx.strokeStyle = '#b97b49';
        ctx.lineWidth = 6;
        ctx.stroke();

        ctx.strokeStyle = 'rgba(158, 108, 64, 0.2)';
        ctx.lineWidth = 2;
        const step = 48;
        for (let sx = road.x + step; sx < road.x + road.w; sx += step) {
          ctx.beginPath();
          ctx.moveTo(sx, road.y + 8);
          ctx.lineTo(sx, road.y + road.h - 8);
          ctx.stroke();
        }
        for (let sy = road.y + step; sy < road.y + road.h; sy += step) {
          ctx.beginPath();
          ctx.moveTo(road.x + 8, sy);
          ctx.lineTo(road.x + road.w - 8, sy);
          ctx.stroke();
        }
      }
    }

    this.drawCentralRangoli(ctx, 960, 640);

    const petalColors = ['#ff9800', '#ffca28', '#e91e63'];
    for (let i = 0; i < 65; i++) {
      const px = 220 + ((i * 271) % (this.width - 440));
      const py = 210 + ((i * 193) % (this.height - 420));
      ctx.fillStyle = petalColors[i % petalColors.length];
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.ellipse(px, py, 3.5, 2, (i * 0.7) % Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.strokeStyle = '#7c3f26';
    ctx.lineWidth = 12;
    ctx.strokeRect(8, 8, this.width - 16, this.height - 16);
    ctx.strokeStyle = '#d4844a';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, this.width - 16, this.height - 16);
  }

  drawCentralRangoli(ctx, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = 0.72;

    ctx.fillStyle = '#d86c36';
    ctx.beginPath();
    ctx.arc(0, 0, 96, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f7ebd2';
    ctx.beginPath();
    ctx.arc(0, 0, 86, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 12; i++) {
      ctx.save();
      ctx.rotate((i / 12) * Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? '#e91e63' : '#ff9800';
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.quadraticCurveTo(18, -58, 0, -82);
      ctx.quadraticCurveTo(-18, -58, 0, -34);
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = '#00897b';
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffca28';
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff8e1';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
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

    renderGroundDecals(ctx, this.groundDecals, camera, assets);
    this.teaStall.renderPuddle(ctx);

    for (let i = 0; i < this.flowers.length; i++) {
      const f = this.flowers[i];
      if (camera.isVisible(f.x, f.y, 70)) {
        f.render(ctx, assets);
      }
    }
  }

  renderStructures(ctx, camera, assets) {
    renderCrates(ctx, this.crates, camera, assets);
    renderIndianProps(ctx, this.indianProps, camera, assets);
    renderBushes(ctx, this.bushes, camera, assets);
    renderMarketStalls(ctx, this.stalls, camera, assets);

    if (camera.isVisible(this.teaStall.centerX, this.teaStall.centerY, 160)) {
      this.teaStall.renderStall(ctx, assets);
    }

    renderTreeTrunks(ctx, this.trees, camera);
  }

  renderForegroundCanopies(ctx, camera, assets, player) {
    renderOverheadTorans(ctx, this.overheadTorans, camera, assets);
    renderTreeCanopies(ctx, this.trees, camera, assets, player);
  }
}
