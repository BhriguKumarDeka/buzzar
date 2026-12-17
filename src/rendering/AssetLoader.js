/**
 * Loads and caches sprite sheets and manifest definitions.
 */
export class AssetLoader {
  constructor() {
    this.images = new Map();
    this.sprites = {};
    this.loaded = false;
  }

  async load(manifestUrl = './assets/manifest.json') {
    try {
      const res = await fetch(manifestUrl);
      if (!res.ok) throw new Error(`Failed to fetch manifest: ${res.status}`);
      const manifest = await res.json();
      this.sprites = manifest.sprites || {};

      const entries = Object.entries(manifest.sheets || {});
      await Promise.all(
        entries.map(([key, url]) => this.loadImage(key, url))
      );
      this.loaded = true;
    } catch (err) {
      console.warn('AssetLoader fallback mode:', err);
      this.loaded = false;
    }
  }

  loadImage(key, url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        this.images.set(key, img);
        resolve(img);
      };
      img.onerror = () => {
        console.warn(`Failed to load sheet ${url}`);
        resolve(null);
      };
      img.src = url;
    });
  }

  drawSprite(ctx, spriteName, x, y, width, height, angle = 0) {
    if (!this.loaded) return false;
    const def = this.sprites[spriteName];
    if (!def) return false;
    const img = this.images.get(def.sheet);
    if (!img) return false;

    ctx.save();
    ctx.translate(x, y);
    if (angle !== 0) {
      ctx.rotate(angle);
    }
    ctx.drawImage(
      img,
      def.x,
      def.y,
      def.w,
      def.h,
      -width / 2,
      -height / 2,
      width,
      height
    );
    ctx.restore();
    return true;
  }
}
