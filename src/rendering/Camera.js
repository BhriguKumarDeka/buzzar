/**
 * Smooth follow camera with world boundary clamping, screen shake, and dynamic zoom.
 */
export class Camera {
  constructor(worldWidth, worldHeight) {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.x = worldWidth / 2;
    this.y = worldHeight / 2;
    this.viewWidth = 1280;
    this.viewHeight = 720;

    this.zoom = 1;
    this.targetZoom = 1;

    this.shakeTime = 0;
    this.shakeDuration = 0;
    this.shakeIntensity = 0;
    this.offsetX = 0;
    this.offsetY = 0;
  }

  setViewport(width, height) {
    this.viewWidth = width;
    this.viewHeight = height;
    this.clampPosition();
  }

  setZoom(targetZoom) {
    this.targetZoom = Math.max(0.75, Math.min(2.6, targetZoom));
  }

  snapZoom(zoomValue) {
    this.zoom = Math.max(0.75, Math.min(2.6, zoomValue));
    this.targetZoom = this.zoom;
    this.clampPosition();
  }

  snapTo(targetX, targetY) {
    this.x = targetX;
    this.y = targetY;
    this.clampPosition();
  }

  shake(intensity = 8, duration = 0.18) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeDuration = Math.max(this.shakeDuration, duration);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  update(dt, targetX, targetY) {
    const zoomLerp = 1 - Math.exp(-6.5 * dt);
    this.zoom += (this.targetZoom - this.zoom) * zoomLerp;

    const lerp = 1 - Math.exp(-8.5 * dt);
    this.x += (targetX - this.x) * lerp;
    this.y += (targetY - this.y) * lerp;
    this.clampPosition();

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const decay = this.shakeDuration > 0 ? this.shakeTime / this.shakeDuration : 0;
      const mag = this.shakeIntensity * decay;
      this.offsetX = (Math.random() * 2 - 1) * mag;
      this.offsetY = (Math.random() * 2 - 1) * mag;
      if (this.shakeTime === 0) {
        this.shakeIntensity = 0;
        this.shakeDuration = 0;
        this.offsetX = 0;
        this.offsetY = 0;
      }
    } else {
      this.offsetX = 0;
      this.offsetY = 0;
    }
  }

  clampPosition() {
    const halfW = this.viewWidth / (2 * this.zoom);
    const halfH = this.viewHeight / (2 * this.zoom);

    if (halfW * 2 >= this.worldWidth) {
      this.x = this.worldWidth / 2;
    } else {
      this.x = Math.max(halfW, Math.min(this.worldWidth - halfW, this.x));
    }

    if (halfH * 2 >= this.worldHeight) {
      this.y = this.worldHeight / 2;
    } else {
      this.y = Math.max(halfH, Math.min(this.worldHeight - halfH, this.y));
    }
  }

  getTopLeft() {
    return {
      x: this.x - this.viewWidth / (2 * this.zoom) + this.offsetX,
      y: this.y - this.viewHeight / (2 * this.zoom) + this.offsetY
    };
  }

  worldToScreen(wx, wy) {
    return {
      x: (wx - this.x) * this.zoom + this.viewWidth / 2 + this.offsetX,
      y: (wy - this.y) * this.zoom + this.viewHeight / 2 + this.offsetY
    };
  }

  getVisibleBounds(margin = 140) {
    const halfW = this.viewWidth / (2 * this.zoom);
    const halfH = this.viewHeight / (2 * this.zoom);
    return {
      left: this.x - halfW - margin,
      right: this.x + halfW + margin,
      top: this.y - halfH - margin,
      bottom: this.y + halfH + margin
    };
  }

  isVisible(wx, wy, margin = 140) {
    const b = this.getVisibleBounds(margin);
    return wx >= b.left && wx <= b.right && wy >= b.top && wy <= b.bottom;
  }
}
