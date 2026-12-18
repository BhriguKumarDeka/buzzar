import { GAME_STATES } from '../core/GameState.js';
import { HUD } from './HUD.js';
import { Screens } from './Screens.js';
import { Settings } from './Settings.js';
import { TouchControls } from './TouchControls.js';

/**
 * Facade coordinating HUD, Overlay Screens, Audio Settings, and Touch Controls.
 */
export class UIManager {
  constructor() {
    this.hud = new HUD();
    this.screens = new Screens();
    this.settings = new Settings();
    this.touchControls = new TouchControls();
  }

  bindCallbacks(callbacks) {
    this.screens.bindActions(callbacks);
    this.hud.onPauseClick(() => callbacks.onPauseBtn?.());
    this.settings.onChange(callbacks.onSettingsChange);
  }

  bindTouchControls(inputMgr) {
    this.touchControls.bind(inputMgr);
  }

  syncSettings(settings) {
    this.settings.sync(settings);
  }

  showScreen(state) {
    this.screens.showState(state);
    this.hud.setVisible(
      state === GAME_STATES.PLAYING ||
        state === GAME_STATES.PAUSED ||
        state === GAME_STATES.CAPTURING
    );
  }

  openIntro() {
    this.screens.openIntro();
  }

  isMenuSubOverlayOpen() {
    return this.screens.isSubOverlayOpen();
  }

  updateBestScore(bestScore, highestCombo = 1, totalRuns = 0) {
    this.hud.updateBestScore(bestScore);
    this.screens.updateBestScore(bestScore, highestCombo, totalRuns);
  }

  updateScore(score, combo, comboRatio) {
    this.hud.updateScore(score, combo, comboRatio);
  }

  updateTimer(seconds) {
    this.hud.updateTimer(seconds);
  }

  updateCombo(combo, comboRatio) {
    this.hud.updateCombo(combo, comboRatio);
  }

  updateDashCharges(charges, refilled = false) {
    this.hud.updateDashCharges(charges, refilled);
  }

  updatePanicMeter(panic, max, huntActive, hiddenInTree, hideRemaining = 0, exposed = false) {
    this.hud.updatePanicMeter(panic, max, huntActive, hiddenInTree, hideRemaining, exposed);
  }

  updateDayPhase(phase) {
    this.hud.updateDayPhase(phase);
  }

  setRushActive(active) {
    this.hud.setRushActive(active);
  }

  updatePowerUp(buff) {
    this.hud.updatePowerUp(buff);
  }

  showToast(message, variant = 'info') {
    this.hud.showToast(message, variant);
  }

  showGameOver(summary) {
    this.hud.setVisible(false);
    this.screens.showGameOver(summary);
  }
}
