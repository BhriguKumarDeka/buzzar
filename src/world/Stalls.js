/**
 * Renders 6 distinct rural Indian Haat shops, chaotic street clutter
 * (fallen bicycles, bricks, matkas, bori sacks, thelas, charpais), bushes, and banyan trees.
 */

const SHOP_SPRITES = {
  tambu: 'shop_tambu',
  fruit: 'shop_fruit',
  pottery: 'shop_pottery',
  spice: 'shop_spice',
  cloth: 'shop_cloth',
  mithai: 'shop_mithai'
};

export function renderRuralProps(ctx, props, camera, assets) {
  for (let i = 0; i < props.length; i++) {
    const p = props[i];
    if (!camera.isVisible(p.x, p.y, 100)) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.angle) ctx.rotate(p.angle);
    ctx.fillStyle = 'rgba(24, 14, 8, 0.22)';
    ctx.beginPath();
    ctx.roundRect(-p.w / 2 + 4, -p.h / 2 + 5, p.w, p.h, 8);
    ctx.fill();
    ctx.restore();

    const drawSize = Math.max(p.w, p.h) + 18;
    assets.drawSprite(ctx, p.sprite, p.x, p.y, drawSize, drawSize, p.angle || 0);
  }
}

export function renderBushes(ctx, bushes, camera, assets) {
  for (let i = 0; i < bushes.length; i++) {
    const b = bushes[i];
    if (!camera.isVisible(b.x, b.y, 75)) continue;
    ctx.save();
    ctx.fillStyle = 'rgba(24, 14, 8, 0.22)';
    ctx.beginPath();
    ctx.arc(b.x + 4, b.y + 5, b.radius + 4, 0, Math.PI * 2);
    ctx.fill();

    const drawn = assets.drawSprite(ctx, 'bush', b.x, b.y, b.radius * 2.7, b.radius * 2.7, 0);
    if (!drawn) {
      ctx.fillStyle = '#2e7d32';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function renderMarketStalls(ctx, stalls, camera, assets) {
  for (let i = 0; i < stalls.length; i++) {
    const s = stalls[i];
    if (!camera.isVisible(s.x, s.y, 150)) continue;
    ctx.save();
    ctx.translate(s.x, s.y);
    if (s.angle) ctx.rotate(s.angle);
    ctx.fillStyle = 'rgba(24, 14, 8, 0.28)';
    ctx.beginPath();
    ctx.roundRect(-s.w / 2 + 6, -s.h / 2 + 8, s.w, s.h, 10);
    ctx.fill();
    ctx.restore();

    const spriteName = SHOP_SPRITES[s.variant] || 'shop_tambu';
    const drawn = assets.drawSprite(ctx, spriteName, s.x, s.y, s.w + 26, s.w + 26, s.angle || 0);
    if (!drawn) {
      ctx.fillStyle = '#8d582c';
      ctx.fillRect(s.x - s.w / 2, s.y - s.h / 2, s.w, s.h);
    }
  }
}

export function renderTreeTrunks(ctx, trees, camera) {
  for (let i = 0; i < trees.length; i++) {
    const t = trees[i];
    if (!camera.isVisible(t.x, t.y, t.canopyRadius + 30)) continue;
    ctx.save();
    ctx.fillStyle = 'rgba(20, 14, 8, 0.24)';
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

export function renderTreeCanopies(ctx, trees, camera, assets, player) {
  for (let i = 0; i < trees.length; i++) {
    const t = trees[i];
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

export function renderStreetLights(ctx, streetLights, camera, assets, streetLightsOn = false) {
  const sprite = streetLightsOn ? 'street_lamp_on' : 'street_lamp_off';
  for (let i = 0; i < streetLights.length; i++) {
    const lamp = streetLights[i];
    if (!camera.isVisible(lamp.x, lamp.y, 70)) continue;
    ctx.save();
    ctx.fillStyle = 'rgba(20, 14, 8, 0.25)';
    ctx.beginPath();
    ctx.ellipse(lamp.x + 5, lamp.y + 6, 12, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    assets.drawSprite(ctx, sprite, lamp.x, lamp.y - 6, 52, 52, 0);
    ctx.restore();
  }
}
