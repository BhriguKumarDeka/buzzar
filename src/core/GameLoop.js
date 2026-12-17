/**
 * Fixed-timestep game loop with accumulator for deterministic simulation across refresh rates.
 */
export class GameLoop {
  constructor(updateFn, renderFn, fixedStep = 1 / 60) {
    this.updateFn = updateFn;
    this.renderFn = renderFn;
    this.fixedStep = fixedStep;
    this.accumulator = 0;
    this.lastTimestamp = 0;
    this.rafId = null;
    this.running = false;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.accumulator = 0;
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame((ts) => this.tick(ts));
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  tick(timestamp) {
    if (!this.running) return;

    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    // Clamp frame delta to avoid spiral of death after tab backgrounding
    const dt = Math.min(Math.max(rawDt, 0), 0.1);
    this.accumulator += dt;

    let steps = 0;
    const maxStepsPerFrame = 5;
    while (this.accumulator >= this.fixedStep && steps < maxStepsPerFrame) {
      this.updateFn(this.fixedStep);
      this.accumulator -= this.fixedStep;
      steps++;
    }

    const alpha = this.accumulator / this.fixedStep;
    this.renderFn(alpha, dt);

    this.rafId = requestAnimationFrame((ts) => this.tick(ts));
  }
}
