import { GAME_CONFIG, EVENTS } from '../config/GameConfig.js';

/**
 * Tracks continuous Day -> Sunset -> Lantern Night -> Dawn cycle.
 */
export class DayNightSystem {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.time = 0;
    this.currentPhase = 'Morning';
  }

  reset() {
    this.time = 0;
    this.currentPhase = 'Morning';
    this.eventBus.emit(EVENTS.DAY_PHASE_CHANGED, { phase: this.currentPhase, progress: 0 });
  }

  update(dt) {
    this.time += dt;
    const cycle = GAME_CONFIG.dayNight.cycleSeconds;
    const t = (this.time % cycle) / cycle;

    let phase = 'Morning';
    if (t >= 0.35 && t < 0.55) phase = 'Sunset';
    else if (t >= 0.55 && t < 0.85) phase = 'Night';
    else if (t >= 0.85) phase = 'Dawn';

    if (phase !== this.currentPhase) {
      this.currentPhase = phase;
      this.eventBus.emit(EVENTS.DAY_PHASE_CHANGED, { phase, progress: t });
    }
  }

  /**
   * Returns ambient tint color & darkness alpha for Renderer lighting pass.
   */
  getLightingState() {
    const cycle = GAME_CONFIG.dayNight.cycleSeconds;
    const t = (this.time % cycle) / cycle;

    // Morning / Midday (0.0 -> 0.35): bright sunlit
    if (t < 0.35) {
      return { phase: this.currentPhase, darkness: 0, tintRgb: '255, 220, 140', warmGlow: 0 };
    }
    // Sunset (0.35 -> 0.55): warm golden-orange dusk
    if (t < 0.55) {
      const k = Math.sin(((t - 0.35) / 0.2) * Math.PI);
      const nightRamp = Math.max(0, (t - 0.45) / 0.1) * 0.26;
      return {
        phase: this.currentPhase,
        darkness: Math.min(0.45, k * 0.22 + nightRamp),
        tintRgb: t > 0.48 ? '45, 28, 72' : '195, 86, 36',
        warmGlow: 0.45 + nightRamp
      };
    }
    // Lantern Night (0.55 -> 0.85): deep indigo night with bright lantern light pools
    if (t < 0.85) {
      return {
        phase: this.currentPhase,
        darkness: 0.52,
        tintRgb: '16, 24, 58',
        warmGlow: 1.0
      };
    }
    // Dawn (0.85 -> 1.0): cool night fading smoothly back to morning
    const f = 1 - (t - 0.85) / 0.15;
    return {
      phase: this.currentPhase,
      darkness: 0.52 * f,
      tintRgb: '48, 38, 78',
      warmGlow: f
    };
  }
}
