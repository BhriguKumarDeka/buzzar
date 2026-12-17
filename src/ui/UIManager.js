import { GAME_STATES } from '../core/GameState.js';

/**
 * Manages DOM screens (Main Menu, HUD, Pause, Game Over), audio controls, and touch input.
 */
export class UIManager {
  constructor() {
    this.hud = document.getElementById('hud');
    this.menuScreen = document.getElementById('menu-screen');
    this.pauseScreen = document.getElementById('pause-screen');
    this.gameOverScreen = document.getElementById('gameover-screen');

    this.hudScore = document.getElementById('hud-score');
    this.hudCombo = document.getElementById('hud-combo');
    this.hudComboBox = document.getElementById('hud-combo-box');
    this.hudComboBar = document.getElementById('hud-combo-bar');
    this.hudBest = document.getElementById('hud-best');
    this.dashPanel = document.getElementById('dash-panel');
    this.dashPips = Array.from(document.querySelectorAll('.dash-pip'));
    this.nectarHint = document.getElementById('nectar-hint');

    this.menuBestScore = document.getElementById('menu-best-score');
    this.goFinalScore = document.getElementById('go-final-score');
    this.goBestScore = document.getElementById('go-best-score');
    this.newBestBadge = document.getElementById('new-best-badge');

    this.statStings = document.getElementById('stat-stings');
    this.statDashHits = document.getElementById('stat-dash-hits');
    this.statPanics = document.getElementById('stat-panics');
    this.statMaxCombo = document.getElementById('stat-max-combo');
    this.statTea = document.getElementById('stat-tea');
    this.statTime = document.getElementById('stat-time');

    this.volumeInputs = [
      document.getElementById('menu-volume'),
      document.getElementById('pause-volume')
    ];
    this.sfxInputs = [
      document.getElementById('menu-sfx'),
      document.getElementById('pause-sfx')
    ];
    this.musicInputs = [
      document.getElementById('menu-music'),
      document.getElementById('pause-music')
    ];

    this.callbacks = {};
  }

  bindCallbacks(callbacks) {
    this.callbacks = callbacks;

    document.getElementById('btn-play').addEventListener('click', () => callbacks.onPlay?.());
    document.getElementById('btn-pause').addEventListener('click', () => callbacks.onPauseBtn?.());
    document.getElementById('btn-resume').addEventListener('click', () => callbacks.onResume?.());
    document.getElementById('btn-pause-restart').addEventListener('click', () => callbacks.onRestart?.());
    document.getElementById('btn-pause-menu').addEventListener('click', () => callbacks.onMainMenu?.());
    document.getElementById('btn-go-restart').addEventListener('click', () => callbacks.onRestart?.());
    document.getElementById('btn-go-menu').addEventListener('click', () => callbacks.onMainMenu?.());

    for (const el of this.volumeInputs) {
      el.addEventListener('input', (e) => {
        callbacks.onSettingsChange?.({ masterVolume: parseFloat(e.target.value) });
      });
    }
    for (const el of this.sfxInputs) {
      el.addEventListener('change', (e) => {
        callbacks.onSettingsChange?.({ sfxEnabled: e.target.checked });
      });
    }
    for (const el of this.musicInputs) {
      el.addEventListener('change', (e) => {
        callbacks.onSettingsChange?.({ musicEnabled: e.target.checked });
      });
    }
  }

  bindTouchControls(inputMgr) {
    const touchRoot = document.getElementById('touch-controls');
    const isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches;
    if (isCoarsePointer || 'ontouchstart' in window) {
      if (window.innerWidth <= 1024) {
        touchRoot.classList.remove('hidden');
      }
    }

    const joystick = document.getElementById('touch-joystick');
    const knob = document.getElementById('touch-knob');
    let activeTouchId = null;

    const updateStick = (clientX, clientY) => {
      const rect = joystick.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = rect.width * 0.36;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      inputMgr.setVirtualMove(dx / maxR, dy / maxR);
    };

    const resetStick = () => {
      activeTouchId = null;
      knob.style.transform = 'translate(-50%, -50%)';
      inputMgr.setVirtualMove(0, 0);
    };

    joystick.addEventListener('touchstart', (e) => {
      e.preventDefault();
      touchRoot.classList.remove('hidden');
      const t = e.changedTouches[0];
      activeTouchId = t.identifier;
      updateStick(t.clientX, t.clientY);
    });

    joystick.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === activeTouchId) {
          updateStick(t.clientX, t.clientY);
        }
      }
    });

    joystick.addEventListener('touchend', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === activeTouchId) resetStick();
      }
    });
    joystick.addEventListener('touchcancel', resetStick);

    document.getElementById('touch-sting').addEventListener('touchstart', (e) => {
      e.preventDefault();
      inputMgr.triggerVirtualSting();
    });

    document.getElementById('touch-dash').addEventListener('touchstart', (e) => {
      e.preventDefault();
      inputMgr.triggerVirtualDash();
    });
  }

  syncSettings(settings) {
    for (const el of this.volumeInputs) el.value = String(settings.masterVolume);
    for (const el of this.sfxInputs) el.checked = Boolean(settings.sfxEnabled);
    for (const el of this.musicInputs) el.checked = Boolean(settings.musicEnabled);
  }

  showScreen(state) {
    this.menuScreen.classList.toggle('hidden', state !== GAME_STATES.MENU);
    this.pauseScreen.classList.toggle('hidden', state !== GAME_STATES.PAUSED);
    this.gameOverScreen.classList.toggle('hidden', state !== GAME_STATES.GAME_OVER);
    this.hud.classList.toggle(
      'hidden',
      state !== GAME_STATES.PLAYING && state !== GAME_STATES.PAUSED && state !== GAME_STATES.CAPTURING
    );
  }

  updateBestScore(bestScore) {
    const formatted = bestScore.toLocaleString();
    this.hudBest.textContent = formatted;
    this.menuBestScore.textContent = formatted;
  }

  updateScore(score, combo, comboRatio) {
    this.hudScore.textContent = score.toLocaleString();
    this.updateCombo(combo, comboRatio);
  }

  updateCombo(combo, comboRatio) {
    this.hudCombo.textContent = `${combo}x`;
    this.hudComboBar.style.width = `${Math.max(0, Math.min(100, comboRatio * 100))}%`;
    this.hudComboBox.classList.toggle('active-combo', combo > 1);
  }

  updateDashCharges(charges, refilled = false) {
    this.dashPips.forEach((pip, idx) => {
      pip.classList.toggle('active', idx < charges);
    });
    this.nectarHint.textContent = charges === 0 ? 'FIND A FLOWER!' : '';

    if (refilled) {
      this.dashPanel.classList.remove('refill-flash');
      // Force reflow so animation restarts cleanly
      void this.dashPanel.offsetWidth;
      this.dashPanel.classList.add('refill-flash');
    }
  }

  showGameOver({ score, bestScore, isNewBest, maxCombo, stats }) {
    this.showScreen(GAME_STATES.GAME_OVER);
    this.goFinalScore.textContent = score.toLocaleString();
    this.goBestScore.textContent = bestScore.toLocaleString();
    this.newBestBadge.classList.toggle('hidden', !isNewBest);

    this.statStings.textContent = String(stats.stings);
    this.statDashHits.textContent = String(stats.dashHits);
    this.statPanics.textContent = String(stats.panicsTriggered);
    this.statMaxCombo.textContent = `${maxCombo}x`;
    this.statTea.textContent = String(stats.teaSpills);
    this.statTime.textContent = `${Math.round(stats.survivalSeconds)}s`;
  }
}
