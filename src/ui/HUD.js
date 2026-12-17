/**
 * Gameplay HUD controller (score, combo multiplier & timer bar, dash pips, nectar hint).
 */
export class HUD {
  constructor() {
    this.root = document.getElementById('hud');
    this.scoreEl = document.getElementById('hud-score');
    this.timerEl = document.getElementById('hud-timer');
    this.comboEl = document.getElementById('hud-combo');
    this.comboBox = document.getElementById('hud-combo-box');
    this.comboBar = document.getElementById('hud-combo-bar');
    this.bestEl = document.getElementById('hud-best');
    this.dashPanel = document.getElementById('dash-panel');
    this.dashPips = Array.from(document.querySelectorAll('.dash-pip'));
    this.nectarHint = document.getElementById('nectar-hint');
    this.pauseBtn = document.getElementById('btn-pause');
  }

  setVisible(visible) {
    this.root.classList.toggle('hidden', !visible);
  }

  onPauseClick(handler) {
    this.pauseBtn.addEventListener('click', handler);
  }

  updateBestScore(bestScore) {
    this.bestEl.textContent = bestScore.toLocaleString();
  }

  updateTimer(seconds) {
    const whole = Math.max(0, Math.floor(seconds));
    const mins = Math.floor(whole / 60);
    const secs = whole % 60;
    this.timerEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  updateScore(score, combo, comboRatio) {
    this.scoreEl.textContent = score.toLocaleString();
    this.updateCombo(combo, comboRatio);
  }

  updateCombo(combo, comboRatio) {
    this.comboEl.textContent = `${combo}x`;
    this.comboBar.style.width = `${Math.max(0, Math.min(100, comboRatio * 100))}%`;
    this.comboBox.classList.toggle('active-combo', combo > 1);
  }

  updateDashCharges(charges, refilled = false) {
    this.dashPips.forEach((pip, idx) => {
      pip.classList.toggle('active', idx < charges);
    });
    this.nectarHint.textContent = charges === 0 ? 'FIND A FLOWER!' : '';

    if (refilled) {
      this.dashPanel.classList.remove('refill-flash');
      void this.dashPanel.offsetWidth;
      this.dashPanel.classList.add('refill-flash');
    }
  }
}
