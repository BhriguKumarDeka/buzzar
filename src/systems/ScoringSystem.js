import { GAME_CONFIG, EVENTS } from '../config/GameConfig.js';

const BAZAAR_YELPS = [
  'MY MANGOES!',
  'MY CHAI!!',
  'BZZZ OFF!',
  'ARRE BABA!',
  'MY JALEBIS!',
  'NOT THE FACE!',
  'BACHAAO!',
  'BIG BEE!!'
];

/**
 * Tracks run score, combo multiplier, combo decay timer, and run summary stats.
 */
export class ScoringSystem {
  constructor(eventBus, effects) {
    this.eventBus = eventBus;
    this.effects = effects;
    this.score = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.maxCombo = 1;
    this.rushMode = false;

    this.stats = {
      stings: 0,
      dashHits: 0,
      panicsTriggered: 0,
      teaSpills: 0,
      dodges: 0,
      nectarsCollected: 0,
      survivalSeconds: 0
    };

    this.bindEvents();
  }

  bindEvents() {
    this.eventBus.on(EVENTS.SHOPPER_STUNG, ({ shopper, viaDash, hitCount = 1, x, y }) => {
      this.stats.stings += 1;
      if (viaDash) this.stats.dashHits += 1;

      const base = viaDash ? GAME_CONFIG.scoring.dashHitPoints : GAME_CONFIG.scoring.stingPoints;
      const archetypeBonus = shopper?.cfg?.scoreBonus || 0;
      const multiBonus =
        viaDash && hitCount > 1
          ? (hitCount - 1) * GAME_CONFIG.scoring.multiDashBonusPerTarget
          : 0;

      this.incrementCombo();
      const awarded = this.addPoints(base + archetypeBonus + multiBonus);
      const yelp = BAZAAR_YELPS[Math.floor(Math.random() * BAZAAR_YELPS.length)];
      const label =
        viaDash && hitCount > 1
          ? `${hitCount}x DASH! +${awarded}`
          : `${yelp} +${awarded}`;
      const color = viaDash ? '#ffab40' : '#ffeb3b';
      this.effects.spawnPopup(x, y - 24, label, color, viaDash ? 1.15 : 1.0);
    });

    this.eventBus.on(EVENTS.VENDOR_STUNG, ({ viaDash, hitCount = 1, x, y }) => {
      this.stats.stings += 1;
      if (viaDash) this.stats.dashHits += 1;
      this.incrementCombo();
      const multiBonus =
        viaDash && hitCount > 1
          ? (hitCount - 1) * GAME_CONFIG.scoring.multiDashBonusPerTarget
          : 0;
      const awarded = this.addPoints(GAME_CONFIG.scoring.vendorStingPoints + multiBonus);
      this.effects.spawnPopup(x, y - 28, `MERA AAM! +${awarded}`, '#ffb300', 1.1);
    });

    this.eventBus.on(EVENTS.CATCHER_STUNG, ({ viaDash, hitCount = 1, x, y }) => {
      this.stats.stings += 1;
      if (viaDash) this.stats.dashHits += 1;
      this.incrementCombo();
      const multiBonus =
        viaDash && hitCount > 1
          ? (hitCount - 1) * GAME_CONFIG.scoring.multiDashBonusPerTarget
          : 0;
      const awarded = this.addPoints(GAME_CONFIG.scoring.catcherStingPoints + multiBonus);
      this.effects.spawnPopup(x, y - 30, `CHEEKY STING! +${awarded}`, '#80d8ff', 1.15);
    });

    this.eventBus.on(EVENTS.SHOPPER_PANICKED, ({ x, y }) => {
      this.stats.panicsTriggered += 1;
      const awarded = this.addPoints(GAME_CONFIG.scoring.panicSpreadPoints);
      this.refreshComboTimer();
      this.effects.spawnPopup(x, y - 20, `+${awarded} PANIC`, '#ff7043', 0.85, 0.75);
    });

    this.eventBus.on(EVENTS.TEA_SPILLED, () => {
      this.stats.teaSpills += 1;
      this.incrementCombo();
      this.addPoints(GAME_CONFIG.scoring.teaSpillPoints);
    });

    this.eventBus.on(EVENTS.SHOPPER_SLIPPED, ({ x, y }) => {
      const awarded = this.addPoints(GAME_CONFIG.scoring.slipBonusPoints);
      this.refreshComboTimer();
      this.effects.spawnPopup(x, y - 40, `+${awarded}`, '#ffcc80', 0.9);
    });

    this.eventBus.on(EVENTS.CATCHER_SLIPPED, ({ x, y }) => {
      this.incrementCombo();
      const awarded = this.addPoints(GAME_CONFIG.scoring.slipBonusPoints * 2);
      this.effects.spawnPopup(x, y - 52, `+${awarded} CHAI TRAP!`, '#ffd54f', 1.1);
    });

    this.eventBus.on(EVENTS.CATCHER_DODGED, ({ x, y }) => {
      this.stats.dodges += 1;
      this.incrementCombo();
      const awarded = this.addPoints(GAME_CONFIG.scoring.catcherDodgePoints);
      this.effects.spawnPopup(x, y - 30, `+${awarded} CLOSE DODGE!`, '#80d8ff', 1.05);
    });

    this.eventBus.on(EVENTS.NECTAR_COLLECTED, ({ points = 35, x, y }) => {
      this.stats.nectarsCollected += 1;
      const awarded = this.addPoints(points);
      this.refreshComboTimer();
      this.effects.spawnPopup(x, y - 48, `+${awarded}`, '#ffe082', 0.9, 0.8);
    });

    this.eventBus.on(EVENTS.POWERUP_COLLECTED, ({ points = 80 }) => {
      this.incrementCombo();
      this.addPoints(points);
    });

    this.eventBus.on(EVENTS.HOUND_HUNT_ENDED, ({ evadedCleanly }) => {
      if (evadedCleanly) {
        const awarded = this.addPoints(GAME_CONFIG.scoring.houndEvadeBonus);
        this.effects.spawnPopup(960, 560, `HOUNDS EVADED! +${awarded}`, '#a5d6a7', 1.2, 1.2);
      }
    });

    this.eventBus.on(EVENTS.PLAYER_CAUGHT, () => {
      this.resetCombo();
    });
  }

  setRushMode(enabled) {
    this.rushMode = enabled;
  }

  reset() {
    this.score = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.maxCombo = 1;
    this.rushMode = false;
    this.stats = {
      stings: 0,
      dashHits: 0,
      panicsTriggered: 0,
      teaSpills: 0,
      dodges: 0,
      nectarsCollected: 0,
      survivalSeconds: 0
    };
    this.eventBus.emit(EVENTS.SCORE_UPDATED, { score: 0, combo: 1, comboRatio: 0 });
  }

  incrementCombo() {
    const maxCap = this.rushMode
      ? GAME_CONFIG.scoring.rushMaxComboMultiplier
      : GAME_CONFIG.scoring.maxComboMultiplier;
    const step = this.rushMode ? GAME_CONFIG.scoring.comboStep * 1.5 : GAME_CONFIG.scoring.comboStep;
    this.combo = Math.min(
      maxCap,
      Number((this.combo + step).toFixed(1))
    );
    if (this.combo > this.maxCombo) {
      this.maxCombo = this.combo;
    }
    this.refreshComboTimer();
  }

  refreshComboTimer() {
    const win = this.rushMode ? GAME_CONFIG.scoring.rushComboWindow : GAME_CONFIG.scoring.comboWindow;
    this.comboTimer = win;
    this.eventBus.emit(EVENTS.COMBO_UPDATED, {
      combo: this.combo,
      comboRatio: 1
    });
  }

  resetCombo() {
    if (this.combo !== 1 || this.comboTimer > 0) {
      this.combo = 1;
      this.comboTimer = 0;
      this.eventBus.emit(EVENTS.COMBO_RESET, { combo: 1, comboRatio: 0 });
    }
  }

  addPoints(rawPoints) {
    const rushMult = this.rushMode ? GAME_CONFIG.scoring.rushScoreMultiplier : 1;
    const awarded = Math.round(rawPoints * this.combo * rushMult);
    this.score += awarded;
    const win = this.rushMode ? GAME_CONFIG.scoring.rushComboWindow : GAME_CONFIG.scoring.comboWindow;
    this.eventBus.emit(EVENTS.SCORE_UPDATED, {
      score: this.score,
      combo: this.combo,
      comboRatio: this.comboTimer / win
    });
    return awarded;
  }

  update(dt) {
    this.stats.survivalSeconds += dt;
    const win = this.rushMode ? GAME_CONFIG.scoring.rushComboWindow : GAME_CONFIG.scoring.comboWindow;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.resetCombo();
      } else {
        this.eventBus.emit(EVENTS.COMBO_UPDATED, {
          combo: this.combo,
          comboRatio: this.comboTimer / win
        });
      }
    }
  }
}
