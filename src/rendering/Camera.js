/**
 * Smooth follow camera with world boundary clamping and screen shake.
 */
export class Camera {
  constructor(worldWidth, worldHeight) {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.x = worldWidth / 2;
    this.y = worldHeight / 2;
    this.viewWidth = 1280;
    this.viewHeight = 720;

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
    const halfW = this.viewWidth / 2;
    const halfH = this.viewHeight / 2;

    if (this.viewWidth >= this.worldWidth) {
      this.x = this.worldWidth / 2;
    } else {
      this.x = Math.max(halfW, Math.min(this.worldWidth - halfW, this.x));
    }

    if (this.viewHeight >= this.worldHeight) {
      this.y = this.worldHeight / 2;
    } else {
      this.y = Math.max(halfH, Math.min(this.worldHeight - halfH, this.y));
    }
  }

  getTopLeft() {
    return {
      x: this.x - this.viewWidth / 2 + this.offsetX,
      y: this.y - this.viewHeight / 2 + this.offsetY
    };
  }

  isVisible(wx, wy, margin = 120) {
    const topLeft = this.getTopLeft();
    return (
      wx >= topLeft.x - margin &&
      wx <= topLeft.x + this.viewWidth + margin &&
      wy >= topLeft.y - margin &&
      wy <= topLeft.y + this.viewHeight + margin
    );
  }
}
