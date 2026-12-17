/**
 * Renders Indian Bazaar shops, spice sacks/matkas, handcarts, dhurrie rugs,
 * festive marigold torans, hibiscus bushes, and banyan trees.
 */

export function renderGroundDecals(ctx, decals, camera, assets) {
  for (let i = 0; i < decals.length; i++) {
    const d = decals[i];
    if (!camera.isVisible(d.x, d.y, 90)) continue;
    assets.drawSprite(ctx, d.sprite, d.x, d.y, d.w, d.h, d.angle || 0);
  }
}

export function renderCrates(ctx, crates, camera, assets) {
  for (let i = 0; i < crates.length; i++) {
    const c = crates[i];
    if (!camera.isVisible(c.x, c.y, 90)) continue;
    ctx.save();
    ctx.fillStyle = 'rgba(28, 16, 8, 0.25)';
    ctx.beginPath();
    ctx.roundRect(c.x - c.w / 2 + 5, c.y - c.h / 2 + 6, c.w, c.h, 10);
    ctx.fill();

    const drawn = assets.drawSprite(ctx, 'crates', c.x, c.y, c.w + 22, c.h + 22, 0);
    if (!drawn) {
      ctx.fillStyle = '#a1683a';
      ctx.strokeStyle = '#5c3818';
      ctx.lineWidth = 3;
      ctx.fillRect(c.x - c.w / 2, c.y - c.h / 2, c.w, c.h);
      ctx.strokeRect(c.x - c.w / 2, c.y - c.h / 2, c.w, c.h);
    }
    ctx.restore();
  }
}

export function renderIndianProps(ctx, props, camera, assets) {
  for (let i = 0; i < props.length; i++) {
    const p = props[i];
    if (!camera.isVisible(p.x, p.y, 90)) continue;
    ctx.save();
    ctx.fillStyle = 'rgba(28, 16, 8, 0.24)';
    ctx.beginPath();
    ctx.roundRect(p.x - p.w / 2 + 4, p.y - p.h / 2 + 6, p.w, p.h, 10);
    ctx.fill();
    assets.drawSprite(ctx, p.sprite, p.x, p.y, p.w + 18, p.h + 18, 0);
    ctx.restore();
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

    const drawn = assets.drawSprite(ctx, 'bush', b.x, b.y, b.radius * 2.6, b.radius * 2.6, 0);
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
    if (!camera.isVisible(s.x, s.y, 140)) continue;
    ctx.save();
    ctx.fillStyle = 'rgba(24, 14, 8, 0.28)';
    ctx.beginPath();
    ctx.roundRect(s.x - s.w / 2 + 6, s.y - s.h / 2 + 8, s.w, s.h, 12);
    ctx.fill();

    const spriteName =
      s.variant === 'masala'
        ? 'stall_masala'
        : s.variant === 'mithai'
          ? 'stall_mithai'
          : 'stall_sabzi';
    const drawn = assets.drawSprite(ctx, spriteName, s.x, s.y, s.w + 26, s.h + 26, s.angle);
    if (!drawn) {
      ctx.fillStyle = s.variant === 'masala' ? '#00897b' : s.variant === 'mithai' ? '#ad1457' : '#d32f2f';
      ctx.strokeStyle = '#3e2723';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(s.x - s.w / 2, s.y - s.h / 2, s.w, s.h, 10);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function renderOverheadTorans(ctx, torans, camera, assets) {
  for (let i = 0; i < torans.length; i++) {
    const t = torans[i];
    if (!camera.isVisible(t.x, t.y, 120)) continue;
    ctx.save();
    ctx.globalAlpha = 0.92;
    assets.drawSprite(ctx, 'decor_toran', t.x, t.y, t.w, t.h, t.angle);
    ctx.restore();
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
