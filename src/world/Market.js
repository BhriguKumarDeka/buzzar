import { MARKET_LAYOUT } from './MarketLayout.js';
import { Flower } from './Flowers.js';
import { TeaStall } from './TeaStall.js';
import { GAME_CONFIG } from '../config/GameConfig.js';

/**
 * Manages the static marketplace world, pre-rendered ground layer, colliders,
 * interactive tea stall, nectar flowers, and foreground tree canopies.
 */
export class Market {
  constructor() {
    this.width = MARKET_LAYOUT.width;
    this.height = MARKET_LAYOUT.height;
    this.obstacles = [];
    this.stalls = [];
    this.crates = [];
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
    this.trees = MARKET_LAYOUT.trees.map((t) => ({ ...t }));
    this.bushes = MARKET_LAYOUT.bushes.map((b) => ({ ...b }));

    // Stalls solid AABBs (inset slightly for fair top-down canopy overhang)
    for (const s of this.stalls) {
      this.obstacles.push({
        shape: 'box',
        x: s.x - s.w / 2 + 8,
        y: s.y - s.h / 2 + 8,
        w: s.w - 16,
        h: s.h - 16
      });
    }

    // Tea stall solid AABB
    const ts = this.teaStall;
    this.obstacles.push({
      shape: 'box',
      x: ts.x + 10,
      y: ts.y + 10,
      w: ts.w - 20,
      h: ts.h - 20
    });

    // Crates AABBs
    for (const c of this.crates) {
      this.obstacles.push({
        shape: 'box',
        x: c.x - c.w / 2 + 4,
        y: c.y - c.h / 2 + 4,
        w: c.w - 8,
        h: c.h - 8
      });
    }

    // Tree trunks (smaller than canopy!)
    for (const t of this.trees) {
      this.obstacles.push({
        shape: 'circle',
        x: t.x,
        y: t.y,
        radius: t.trunkRadius
      });
    }

    // Bushes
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
   * Pre-renders the ground grass, cobblestone plazas, dirt paths, and border hedges
   * onto an offscreen canvas so each frame only does a single fast drawImage.
   */
  prerenderGround() {
    const ctx = this.groundCanvas.getContext('2d');

    // Warm sunlit grass base
    ctx.fillStyle = '#73ab4b';
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle grass tile checkerboard + tuft speckles
    for (let y = 0; y < this.height; y += 64) {
      for (let x = 0; x < this.width; x += 64) {
        if (((x / 64 + y / 64) | 0) % 2 === 0) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
          ctx.fillRect(x, y, 64, 64);
        }
        // Decorative grass blades
        ctx.fillStyle = 'rgba(48, 92, 28, 0.22)';
        const gx = x + ((x * 13 + y * 7) % 44) + 10;
        const gy = y + ((x * 5 + y * 19) % 44) + 10;
        ctx.fillRect(gx, gy, 3, 7);
        ctx.fillRect(gx + 5, gy + 2, 3, 5);
      }
    }

    // Roads and central plaza
    for (const road of MARKET_LAYOUT.roads) {
      if (road.style === 'dirt') {
        ctx.fillStyle = '#d9b57e';
        ctx.beginPath();
        ctx.roundRect(road.x, road.y, road.w, road.h, 24);
        ctx.fill();

        ctx.strokeStyle = '#b98f56';
        ctx.lineWidth = 4;
        ctx.stroke();
      }
    }

    for (const road of MARKET_LAYOUT.roads) {
      if (road.style === 'stone' || road.style === 'plaza') {
        ctx.fillStyle = '#d7cfc2';
        ctx.beginPath();
        ctx.roundRect(road.x, road.y, road.w, road.h, 22);
        ctx.fill();

        ctx.strokeStyle = '#a89f91';
        ctx.lineWidth = 5;
        ctx.stroke();

        // Cobblestone grid joints
        ctx.strokeStyle = 'rgba(130, 120, 106, 0.22)';
        ctx.lineWidth = 2;
        const step = 44;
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

    // Central plaza decorative mosaic ring
    ctx.save();
    ctx.translate(960, 640);
    ctx.strokeStyle = 'rgba(196, 134, 62, 0.45)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0, 0, 92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 224, 130, 0.4)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Wooden fence border around the marketplace
    ctx.strokeStyle = '#6d4c2f';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, this.width - 16, this.height - 16);
    ctx.strokeStyle = '#9c6e44';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, this.width - 16, this.height - 16);
  }

  update(dt) {
    this.teaStall.update(dt);
    for (let i = 0; i < this.flowers.length; i++) {
      this.flowers[i].update(dt);
    }
  }

  renderGroundAndHazards(ctx, camera, assets) {
    const tl = camera.getTopLeft();
    const sx = Math.max(0, Math.floor(tl.x));
    const sy = Math.max(0, Math.floor(tl.y));
    const sw = Math.min(this.width - sx, Math.ceil(camera.viewWidth) + 2);
    const sh = Math.min(this.height - sy, Math.ceil(camera.viewHeight) + 2);

    if (sw > 0 && sh > 0) {
      ctx.drawImage(this.groundCanvas, sx, sy, sw, sh, sx, sy, sw, sh);
    }

    // Tea puddle sits on the ground layer beneath characters
    this.teaStall.renderPuddle(ctx);

    // Flowers on ground
    for (let i = 0; i < this.flowers.length; i++) {
      const f = this.flowers[i];
      if (camera.isVisible(f.x, f.y, 70)) {
        f.render(ctx, assets);
      }
    }
  }

  renderStructures(ctx, camera, assets) {
    // Crates
    for (const c of this.crates) {
      if (!camera.isVisible(c.x, c.y, 80)) continue;
      ctx.save();
      ctx.fillStyle = 'rgba(20, 14, 8, 0.25)';
      ctx.fillRect(c.x - c.w / 2 + 5, c.y - c.h / 2 + 6, c.w, c.h);
      const drawn = assets.drawSprite(ctx, 'crates', c.x, c.y, c.w + 14, c.h + 14, 0);
      if (!drawn) {
        ctx.fillStyle = '#a1683a';
        ctx.strokeStyle = '#5c3818';
        ctx.lineWidth = 3;
        ctx.fillRect(c.x - c.w / 2, c.y - c.h / 2, c.w, c.h);
        ctx.strokeRect(c.x - c.w / 2, c.y - c.h / 2, c.w, c.h);
      }
      ctx.restore();
    }

    // Bushes
    for (const b of this.bushes) {
      if (!camera.isVisible(b.x, b.y, 70)) continue;
      ctx.save();
      ctx.fillStyle = 'rgba(20, 14, 8, 0.22)';
      ctx.beginPath();
      ctx.arc(b.x + 4, b.y + 5, b.radius + 4, 0, Math.PI * 2);
      ctx.fill();
      const drawn = assets.drawSprite(ctx, 'bush', b.x, b.y, b.radius * 2.5, b.radius * 2.5, 0);
      if (!drawn) {
        ctx.fillStyle = '#388e3c';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Market stalls
    for (const s of this.stalls) {
      if (!camera.isVisible(s.x, s.y, 130)) continue;
      ctx.save();
      ctx.fillStyle = 'rgba(20, 14, 8, 0.28)';
      ctx.beginPath();
      ctx.roundRect(s.x - s.w / 2 + 6, s.y - s.h / 2 + 8, s.w, s.h, 12);
      ctx.fill();
      const spriteName = s.variant === 'red' ? 'stall_red' : 'stall_teal';
      const drawn = assets.drawSprite(ctx, spriteName, s.x, s.y, s.w + 16, s.h + 16, s.angle);
      if (!drawn) {
        ctx.fillStyle = s.variant === 'red' ? '#d32f2f' : '#00897b';
        ctx.strokeStyle = '#3e2723';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(s.x - s.w / 2, s.y - s.h / 2, s.w, s.h, 10);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Tea stall
    if (camera.isVisible(this.teaStall.centerX, this.teaStall.centerY, 160)) {
      this.teaStall.renderStall(ctx, assets);
    }

    // Tree trunks (ground-level trunk ring before characters)
    for (const t of this.trees) {
      if (!camera.isVisible(t.x, t.y, t.canopyRadius + 30)) continue;
      ctx.save();
      ctx.fillStyle = 'rgba(18, 16, 10, 0.25)';
      ctx.beginPath();
      ctx.ellipse(t.x + 12, t.y + 14, t.canopyRadius * 0.9, t.canopyRadius * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#5d4037';
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.trunkRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /**
   * Renders tree canopies above characters; fades slightly if player flies underneath.
   */
  renderForegroundCanopies(ctx, camera, assets, player) {
    for (const t of this.trees) {
      if (!camera.isVisible(t.x, t.y, t.canopyRadius + 30)) continue;
      const dist = Math.hypot(player.x - t.x, player.y - t.y);
      const underCanopy = dist < t.canopyRadius + 16;

      ctx.save();
      ctx.globalAlpha = underCanopy ? 0.45 : 0.95;
      const size = t.canopyRadius * 2.25;
      const drawn = assets.drawSprite(ctx, 'tree', t.x, t.y, size, size, 0);
      if (!drawn) {
        ctx.fillStyle = '#2e7d32';
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.canopyRadius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
