import { GAME_STATES } from '../core/GameState.js';

const INTRO_SLIDES = [
  {
    img: './assets/story/slide_1.jpg',
    title: '1. Meet Aarav',
    caption:
      'Aarav is a 16-year-old tinkerer, coder, and mischief-maker working late in his lamp-lit workshop beside the neighborhood bazaar.'
  },
  {
    img: './assets/story/slide_2.jpg',
    title: '2. Catchers Invade the Bazaar',
    caption:
      'Burly Bee Catchers marched into the bustling street market with nets and spray canisters, driving real honeybees away from the flower stalls.'
  },
  {
    img: './assets/story/slide_3.jpg',
    title: '3. The Buzzar Bee Prototype',
    caption:
      'Aarav drafted a blueprint and built the Buzzar Bee — a turbo remote-controlled golden bee drone engineered for sweet payback.'
  },
  {
    img: './assets/story/slide_4.jpg',
    title: '4. Ready to Cause Chaos',
    caption:
      'Now Aarav pilots the Buzzar Bee live — stinging shoppers, spilling scalding chai, dodging nets & hounds, and keeping the real bees safe!'
  }
];

/**
 * Manages Main Menu, Intro Comic Slideshow, Field Guide, Pause Modal, and Game Over overlays.
 */
export class Screens {
  constructor() {
    this.menuScreen = document.getElementById('menu-screen');
    this.introScreen = document.getElementById('intro-screen');
    this.guideScreen = document.getElementById('guide-screen');
    this.pauseScreen = document.getElementById('pause-screen');
    this.gameOverScreen = document.getElementById('gameover-screen');

    this.introSlideImgs = Array.from(document.querySelectorAll('#intro-screen .intro-slide-img'));
    this.introSlideTitle = document.getElementById('intro-slide-title');
    this.introSlideCaption = document.getElementById('intro-slide-caption');
    this.introCounter = document.getElementById('intro-slide-counter');
    this.introDots = Array.from(document.querySelectorAll('#intro-dots .intro-dot'));
    this.introPrevBtn = document.getElementById('btn-intro-prev');
    this.introNextBtn = document.getElementById('btn-intro-next');
    this.guideTabBtns = Array.from(document.querySelectorAll('.guide-tab-btn'));
    this.guideTabPanes = Array.from(document.querySelectorAll('.guide-tab-pane'));
    this.introIndex = 0;
    this.lastIntroStepAt = 0;
    this.onIntroComplete = null;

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

  bindActions({ onPlay, onResume, onRestart, onMainMenu, onIntroComplete }) {
    this.onIntroComplete = onIntroComplete || null;
    document.getElementById('btn-play').addEventListener('click', () => onPlay?.());
    document.getElementById('btn-guide')?.addEventListener('click', () => this.openGuide());
    document.getElementById('btn-guide-back')?.addEventListener('click', () => this.closeGuide());
    document.getElementById('btn-story')?.addEventListener('click', () => this.openIntro());

    for (const btn of this.guideTabBtns) {
      btn.addEventListener('click', () => {
        this.setGuideTab(btn.dataset.tab || 'basics');
        btn.blur();
      });
    }

    document.getElementById('btn-intro-skip')?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.closeIntro();
    });
    this.introPrevBtn?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.stepIntro(-1);
    });
    this.introNextBtn?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.stepIntro(1);
    });

    window.addEventListener('keydown', (e) => {
      if (this.isIntroOpen()) {
        if (e.repeat) return;
        if (e.code === 'ArrowRight' || e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          this.stepIntro(1);
        } else if (e.code === 'ArrowLeft') {
          e.preventDefault();
          this.stepIntro(-1);
        } else if (e.code === 'Escape') {
          e.preventDefault();
          this.closeIntro();
        }
        return;
      }
      if (e.code === 'Escape' && this.isGuideOpen()) {
        this.closeGuide();
      }
    });

    document.getElementById('btn-resume').addEventListener('click', () => onResume?.());
    document.getElementById('btn-pause-restart').addEventListener('click', () => onRestart?.());
    document.getElementById('btn-pause-menu').addEventListener('click', () => onMainMenu?.());
    document.getElementById('btn-go-restart').addEventListener('click', () => onRestart?.());
    document.getElementById('btn-go-menu').addEventListener('click', () => onMainMenu?.());
  }

  setGuideTab(tabKey) {
    for (const btn of this.guideTabBtns) {
      btn.classList.toggle('is-active', btn.dataset.tab === tabKey);
    }
    for (const pane of this.guideTabPanes) {
      pane.classList.toggle('is-active', pane.dataset.pane === tabKey);
    }
  }

  isIntroOpen() {
    return Boolean(this.introScreen && !this.introScreen.classList.contains('hidden'));
  }

  isGuideOpen() {
    return Boolean(this.guideScreen && !this.guideScreen.classList.contains('hidden'));
  }

  isSubOverlayOpen() {
    return this.isIntroOpen() || this.isGuideOpen();
  }

  openIntro() {
    this.introIndex = 0;
    this.lastIntroStepAt = 0;
    this.renderIntroSlide();
    this.menuScreen.classList.add('hidden');
    this.guideScreen?.classList.add('hidden');
    this.introScreen?.classList.remove('hidden');
  }

  stepIntro(delta) {
    const now = performance.now();
    if (now - this.lastIntroStepAt < 80) return;
    this.lastIntroStepAt = now;

    const next = this.introIndex + delta;
    if (next < 0) return;
    if (next >= INTRO_SLIDES.length) {
      this.closeIntro();
      return;
    }
    this.introIndex = next;
    this.renderIntroSlide();
  }

  closeIntro() {
    this.introScreen?.classList.add('hidden');
    this.menuScreen.classList.remove('hidden');
    this.onIntroComplete?.();
  }

  renderIntroSlide() {
    const slide = INTRO_SLIDES[this.introIndex];
    if (!slide) return;
    this.introSlideImgs.forEach((img, idx) => {
      img.classList.toggle('is-active', idx === this.introIndex);
    });
    if (this.introSlideTitle) this.introSlideTitle.textContent = slide.title;
    if (this.introSlideCaption) this.introSlideCaption.textContent = slide.caption;
    if (this.introCounter) {
      this.introCounter.textContent = `${this.introIndex + 1} / ${INTRO_SLIDES.length}`;
    }
    this.introDots.forEach((dot, idx) => {
      dot.classList.toggle('active', idx === this.introIndex);
    });
    if (this.introPrevBtn) {
      this.introPrevBtn.disabled = this.introIndex === 0;
    }
    if (this.introNextBtn) {
      this.introNextBtn.textContent =
        this.introIndex === INTRO_SLIDES.length - 1 ? 'TO BAZAAR' : 'NEXT';
    }
  }

  openGuide() {
    this.setGuideTab('basics');
    this.menuScreen.classList.add('hidden');
    this.introScreen?.classList.add('hidden');
    this.guideScreen?.classList.remove('hidden');
  }

  closeGuide() {
    this.guideScreen?.classList.add('hidden');
    this.menuScreen.classList.remove('hidden');
  }

  showState(state) {
    this.menuScreen.classList.toggle('hidden', state !== GAME_STATES.MENU);
    this.introScreen?.classList.add('hidden');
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
