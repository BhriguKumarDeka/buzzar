/**
 * localStorage persistence for best score, audio settings, and basic stats.
 */
const STORAGE_KEY = 'buzz_chaos_v1_save';

const DEFAULT_DATA = {
  bestScore: 0,
  totalRuns: 0,
  highestCombo: 1,
  hasSeenIntro: false,
  audio: {
    masterVolume: 0.7,
    sfxEnabled: true,
    musicEnabled: true,
    musicTrack: 'classic'
  }
};

export class Storage {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_DATA);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(DEFAULT_DATA),
        ...parsed,
        audio: {
          ...DEFAULT_DATA.audio,
          ...(parsed.audio || {})
        }
      };
    } catch {
      return structuredClone(DEFAULT_DATA);
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }

  getBestScore() {
    return this.data.bestScore || 0;
  }

  updateRunRecord(score, maxCombo) {
    this.data.totalRuns += 1;
    let isNewBest = false;
    if (score > this.data.bestScore) {
      this.data.bestScore = score;
      isNewBest = true;
    }
    if (maxCombo > this.data.highestCombo) {
      this.data.highestCombo = maxCombo;
    }
    this.save();
    return isNewBest;
  }

  getAudioSettings() {
    return { ...this.data.audio };
  }

  hasSeenIntro() {
    return Boolean(this.data.hasSeenIntro);
  }

  markIntroSeen() {
    this.data.hasSeenIntro = true;
    this.save();
  }

  setAudioSettings(partial) {
    this.data.audio = {
      ...this.data.audio,
      ...partial
    };
    this.save();
  }
}
