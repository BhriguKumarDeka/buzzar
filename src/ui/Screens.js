import { GAME_STATES } from '../core/GameState.js';

/**
 * Manages Main Menu, Pause Modal, and Game Over Run Summary overlays.
 */
export class Screens {
  constructor() {
    this.menuScreen = document.getElementById('menu-screen');
    this.guideScreen = document.getElementById('guide-screen');
    this.pauseScreen = document.getElementById('pause-screen');
    this.gameOverScreen = document.getElementById('gameover-screen');

    this.menuBestScore = document.getElementById('menu-best-score');
    this.menuBestCombo = document.getElementById('menu-best-combo');
    this.menuTotalRuns = document.getElementById('menu-total-runs');
    this.goFinalScore = document.getElementById('go-final-score');
    this.goBestScore = document.getElementById('go-best-score');
    this.newBestBadge = document.getElementById('new-best-badge');

    this.statStings = document.getElementById('stat-stings');
    this.statDashHits = document.getElementById('stat-dash-hits');
    this.statPanics = document.getElementById('stat-panics');
    this.statMaxCombo = document.getElementById('stat-max-combo');
    this.statTea = document.getElementById('stat-tea');
    this.statTime = document.getElementById('stat-time');
  }

  bindActions({ onPlay, onResume, onRestart, onMainMenu }) {
    document.getElementById('btn-play').addEventListener('click', () => onPlay?.());
    document.getElementById('btn-guide')?.addEventListener('click', () => this.openGuide());
    document.getElementById('btn-guide-back')?.addEventListener('click', () => this.closeGuide());
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && this.guideScreen && !this.guideScreen.classList.contains('hidden')) {
        this.closeGuide();
      }
    });
    document.getElementById('btn-resume').addEventListener('click', () => onResume?.());
    document.getElementById('btn-pause-restart').addEventListener('click', () => onRestart?.());
    document.getElementById('btn-pause-menu').addEventListener('click', () => onMainMenu?.());
    document.getElementById('btn-go-restart').addEventListener('click', () => onRestart?.());
    document.getElementById('btn-go-menu').addEventListener('click', () => onMainMenu?.());
  }

  openGuide() {
    this.menuScreen.classList.add('hidden');
    this.guideScreen?.classList.remove('hidden');
  }

  closeGuide() {
    this.guideScreen?.classList.add('hidden');
    this.menuScreen.classList.remove('hidden');
  }

  showState(state) {
    this.menuScreen.classList.toggle('hidden', state !== GAME_STATES.MENU);
    this.guideScreen?.classList.add('hidden');
    this.pauseScreen.classList.toggle('hidden', state !== GAME_STATES.PAUSED);
    this.gameOverScreen.classList.toggle('hidden', state !== GAME_STATES.GAME_OVER);
  }

  updateBestScore(bestScore, highestCombo = 1, totalRuns = 0) {
    this.menuBestScore.textContent = bestScore.toLocaleString();
    if (this.menuBestCombo) this.menuBestCombo.textContent = `${highestCombo}x`;
    if (this.menuTotalRuns) this.menuTotalRuns.textContent = String(totalRuns);
  }

  showGameOver({ score, bestScore, isNewBest, maxCombo, stats }) {
    this.showState(GAME_STATES.GAME_OVER);
    this.goFinalScore.textContent = score.toLocaleString();
    this.goBestScore.textContent = bestScore.toLocaleString();
    this.newBestBadge.classList.toggle('hidden', !isNewBest);

    this.statStings.textContent = String(stats.stings);
    this.statDashHits.textContent = String(stats.dashHits);
    this.statPanics.textContent = String(stats.panicsTriggered);
    this.statMaxCombo.textContent = `${maxCombo}x`;
    this.statTea.textContent = String(stats.teaSpills);
    const whole = Math.max(0, Math.round(stats.survivalSeconds));
    const mins = Math.floor(whole / 60);
    const secs = whole % 60;
    this.statTime.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
}
