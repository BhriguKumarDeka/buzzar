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
    if (t >= 0.25 && t < 0.4) phase = 'Sunset';
    else if (t >= 0.4 && t < 0.88) phase = 'Night';
    else if (t >= 0.88) phase = 'Dawn';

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

    // Morning / Midday (0.0 -> 0.25): bright sunlit
    if (t < 0.25) {
      return { phase: this.currentPhase, darkness: 0, tintRgb: '255, 220, 140', warmGlow: 0, streetLightsOn: false };
    }
    // Sunset (0.25 -> 0.40): warm golden-orange dusk deepening into twilight
    if (t < 0.4) {
      const k = Math.sin(((t - 0.25) / 0.15) * Math.PI);
      const nightRamp = Math.max(0, (t - 0.32) / 0.08) * 0.48;
      return {
        phase: this.currentPhase,
        darkness: Math.min(0.68, k * 0.24 + nightRamp),
        tintRgb: t > 0.35 ? '28, 20, 58' : '195, 86, 36',
        warmGlow: 0.45 + nightRamp,
        streetLightsOn: t >= 0.33
      };
    }
    // Lantern Night (0.40 -> 0.88): extended deep indigo night where street lights matter
    if (t < 0.88) {
      return {
        phase: this.currentPhase,
        darkness: 0.78,
        tintRgb: '10, 16, 44',
        warmGlow: 1.0,
        streetLightsOn: true
      };
    }
    // Dawn (0.88 -> 1.0): cool night fading smoothly back to morning
    const f = 1 - (t - 0.88) / 0.12;
    return {
      phase: this.currentPhase,
      darkness: 0.78 * f,
      tintRgb: '42, 34, 74',
      warmGlow: f,
      streetLightsOn: f > 0.35
    };
  }
}
