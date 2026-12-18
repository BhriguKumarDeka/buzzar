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

    this.panicBox = document.getElementById('hud-panic-box');
    this.panicValueEl = document.getElementById('hud-panic-value');
    this.panicBarEl = document.getElementById('hud-panic-bar');
    this.dayPhaseEl = document.getElementById('hud-day-phase');
    this.rushPillEl = document.getElementById('hud-rush-pill');
    this.buffPillEl = document.getElementById('hud-buff-pill');
    this.buffLabelEl = document.getElementById('hud-buff-label');
    this.buffTimeEl = document.getElementById('hud-buff-time');
    this.toastEl = document.getElementById('hud-toast');
    this.toastTimer = null;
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

  updatePanicMeter(panic, max = 100, huntActive = false, hiddenInTree = false, hideRemaining = 0, exposed = false) {
    const pct = Math.max(0, Math.min(100, (panic / Math.max(1, max)) * 100));
    this.panicBarEl.style.width = `${pct.toFixed(1)}%`;
    this.panicBox.classList.toggle('hunt-active', Boolean(huntActive || exposed));
    this.panicBox.classList.toggle('is-hidden-tree', Boolean(hiddenInTree));

    if (exposed) {
      this.panicValueEl.textContent = 'EXPOSED!';
    } else if (hiddenInTree) {
      this.panicValueEl.textContent = `HIDE ${Math.max(1, Math.ceil(hideRemaining))}s`;
    } else if (huntActive) {
      this.panicValueEl.textContent = 'HUNT!';
    } else {
      this.panicValueEl.textContent = `${Math.round(pct)}%`;
    }
  }

  updateDayPhase(phase = 'Morning') {
    if (!this.dayPhaseEl) return;
    this.dayPhaseEl.textContent = String(phase).toUpperCase();
    this.dayPhaseEl.dataset.phase = String(phase).toLowerCase();
  }

  setRushActive(active) {
    if (this.rushPillEl) {
      this.rushPillEl.classList.toggle('hidden', !active);
    }
  }

  updatePowerUp(buff) {
    if (!this.buffPillEl) return;
    if (!buff) {
      this.buffPillEl.classList.add('hidden');
      this.buffPillEl.dataset.type = '';
      return;
    }
    this.buffPillEl.classList.remove('hidden');
    this.buffPillEl.dataset.type = buff.type;
    this.buffLabelEl.textContent = buff.label;
    this.buffTimeEl.textContent = `${buff.seconds}s`;
  }

  showToast(message, variant = 'info') {
    if (!this.toastEl) return;
    this.toastEl.textContent = message;
    this.toastEl.dataset.variant = variant;
    this.toastEl.classList.remove('hidden');
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastEl.classList.add('hidden');
    }, 2600);
  }
}
