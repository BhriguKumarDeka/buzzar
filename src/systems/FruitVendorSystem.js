import { GAME_CONFIG, EVENTS } from '../config/GameConfig.js';
import { FruitVendor } from '../entities/FruitVendor.js';
import { MARKET_LAYOUT } from '../world/MarketLayout.js';

const FRUIT_SPRITES = ['fruit_mango', 'fruit_orange', 'fruit_pomegranate'];

/**
 * Manages Phalwala Fruit Vendors and flying fruit projectiles.
 */
export class FruitVendorSystem {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.vendors = [];
    this.projectiles = [];
    this.splats = [];
  }

  reset() {
    this.vendors = (MARKET_LAYOUT.fruitVendorSpawns || []).map(
      (pos, idx) => new FruitVendor(idx + 1, pos.x, pos.y)
    );
    this.projectiles = [];
    this.splats = [];
  }

  spawnProjectile(vendor, player) {
    const dist = Math.hypot(player.x - vendor.x, player.y - vendor.y);
    const travelTime = Math.min(0.65, dist / GAME_CONFIG.fruitVendor.projectileSpeed);
    const aimX = player.x + player.vx * travelTime * 0.45;
    const aimY = player.y + player.vy * travelTime * 0.45;
    const angle = Math.atan2(aimY - vendor.y, aimX - vendor.x);
    const speed = GAME_CONFIG.fruitVendor.projectileSpeed;

    this.projectiles.push({
      x: vendor.x + Math.cos(angle) * 20,
      y: vendor.y + Math.sin(angle) * 20,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 11,
      spin: 0,
      life: 1.4,
      sprite: FRUIT_SPRITES[Math.floor(Math.random() * FRUIT_SPRITES.length)]
    });
    this.eventBus.emit(EVENTS.FRUIT_THROWN, { x: vendor.x, y: vendor.y });
  }

  update(dt, player, shoppers, market, collisionSystem, effects, camera) {
    for (let i = 0; i < this.vendors.length; i++) {
      this.vendors[i].update(dt, player, shoppers, (v, p) => this.spawnProjectile(v, p));
    }

    for (let i = this.splats.length - 1; i >= 0; i--) {
      this.splats[i].life -= dt;
      if (this.splats[i].life <= 0) this.splats.splice(i, 1);
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.spin += dt * 12;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.life <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Check obstacle impact
      let hitWall =
        p.x < 16 ||
        p.x > market.width - 16 ||
        p.y < 16 ||
        p.y > market.height - 16;

      if (!hitWall) {
        for (let k = 0; k < market.obstacles.length; k++) {
          const obs = market.obstacles[k];
          if (obs.shape === 'circle') {
            if (collisionSystem.circlesOverlap(p.x, p.y, p.radius, obs.x, obs.y, obs.radius)) {
              hitWall = true;
              break;
            }
          } else {
            const cx = Math.max(obs.x, Math.min(p.x, obs.x + obs.w));
            const cy = Math.max(obs.y, Math.min(p.y, obs.y + obs.h));
            if ((p.x - cx) ** 2 + (p.y - cy) ** 2 <= p.radius * p.radius) {
              hitWall = true;
              break;
            }
          }
        }
      }

      if (hitWall) {
        this.splats.push({ x: p.x, y: p.y, life: 2.5, maxLife: 2.5 });
        effects.spawnBurst(p.x, p.y, 7, ['#ff9800', '#ffd54f', '#e53935'], 40, 120, 4, 0.3);
        this.projectiles.splice(i, 1);
        continue;
      }

      // Check player hit (active Sting Dash slices right past fruit projectiles)
      if (
        player.canAct() &&
        !player.isDashingActive() &&
        !player.isHiddenInTree &&
        collisionSystem.circlesOverlap(p.x, p.y, p.radius, player.x, player.y, player.radius)
      ) {
        this.splats.push({ x: player.x, y: player.y, life: 2.5, maxLife: 2.5 });
        effects.spawnBurst(player.x, player.y, 14, ['#ff9800', '#ffeb3b', '#e53935'], 80, 210, 5, 0.4);
        effects.spawnPopup(player.x, player.y - 26, 'FRUIT SPLAT!', '#ff9800', 1.15, 0.9);
        player.stun(GAME_CONFIG.fruitVendor.stunDuration);
        const len = Math.hypot(p.vx, p.vy) || 1;
        player.vx = (p.vx / len) * 230;
        player.vy = (p.vy / len) * 230;
        camera.shake(8, 0.18);
        this.eventBus.emit(EVENTS.FRUIT_HIT_PLAYER, { x: player.x, y: player.y });
        this.projectiles.splice(i, 1);
      }
    }
  }

  renderSplats(ctx, camera, assets) {
    for (let i = 0; i < this.splats.length; i++) {
      const s = this.splats[i];
      if (!camera.isVisible(s.x, s.y, 50)) continue;
      ctx.save();
      ctx.globalAlpha = Math.min(1, s.life) * 0.85;
      assets.drawSprite(ctx, 'fruit_splat', s.x, s.y, 38, 38, 0);
      ctx.restore();
    }
  }

  render(ctx, camera, assets) {
    for (let i = 0; i < this.vendors.length; i++) {
      const v = this.vendors[i];
      if (camera.isVisible(v.x, v.y, 100)) {
        v.render(ctx, assets);
      }
    }
    for (let i = 0; i < this.projectiles.length; i++) {
      const p = this.projectiles[i];
      if (!camera.isVisible(p.x, p.y, 50)) continue;
      ctx.save();
      ctx.fillStyle = 'rgba(20, 14, 8, 0.25)';
      ctx.beginPath();
      ctx.ellipse(p.x + 2, p.y + 8, 9, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      assets.drawSprite(ctx, p.sprite, p.x, p.y, 30, 30, p.spin);
      ctx.restore();
    }
  }
}
