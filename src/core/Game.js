import { EVENTS } from '../config/GameConfig.js';
import { EventBus } from '../core/EventBus.js';
import { GAME_STATES } from '../core/GameState.js';
import { GameLoop } from '../core/GameLoop.js';
import { InputManager } from '../input/InputManager.js';
import { AudioManager } from '../audio/AudioManager.js';
import { Storage } from '../storage/Storage.js';
import { Market } from '../world/Market.js';
import { MARKET_LAYOUT } from '../world/MarketLayout.js';
import { Bee, BEE_STATES } from '../entities/Bee.js';
import { CollisionSystem } from '../systems/CollisionSystem.js';
import { StingSystem } from '../systems/StingSystem.js';
import { PanicSystem } from '../systems/PanicSystem.js';
import { CatcherAISystem } from '../systems/CatcherAISystem.js';
import { NectarSystem } from '../systems/NectarSystem.js';
import { EnvironmentSystem } from '../systems/EnvironmentSystem.js';
import { ShopperSystem } from '../systems/ShopperSystem.js';
import { ScoringSystem } from '../systems/ScoringSystem.js';
import { Camera } from '../rendering/Camera.js';
import { EffectsSystem } from '../rendering/Effects.js';
import { AssetLoader } from '../rendering/AssetLoader.js';
import { SpriteAnimator } from '../rendering/SpriteAnimator.js';
import { Renderer } from '../rendering/Renderer.js';

/**
 * Top-level game orchestrator wiring systems, game states, impact flashes,
 * caught zoom animation, audio feedback, and UI hooks.
 */
export class Game {
  constructor(canvas, ui) {
    this.canvas = canvas;
    this.ui = ui;

    this.eventBus = new EventBus();
    this.storage = new Storage();
    this.input = new InputManager();
    this.audio = new AudioManager(this.storage);
    this.assets = new AssetLoader();
    this.animator = new SpriteAnimator();

    this.market = new Market();
    this.camera = new Camera(this.market.width, this.market.height);
    this.renderer = new Renderer(canvas, this.camera, this.assets, this.animator);
    this.effects = new EffectsSystem();
    this.collision = new CollisionSystem(this.market.width, this.market.height);

    this.player = new Bee(
      MARKET_LAYOUT.playerSpawn.x,
      MARKET_LAYOUT.playerSpawn.y,
      this.eventBus
    );
    this.shopperSystem = new ShopperSystem();
    this.stingSystem = new StingSystem(this.eventBus);
    this.panicSystem = new PanicSystem(this.eventBus);
    this.catcherSystem = new CatcherAISystem(this.eventBus);
    this.nectarSystem = new NectarSystem(this.eventBus);
    this.environmentSystem = new EnvironmentSystem(this.eventBus);
    this.scoring = new ScoringSystem(this.eventBus, this.effects);

    this.state = GAME_STATES.MENU;
    this.captureTimer = 0;
    this.captureDuration = 1.45;
    this.hitStopTimer = 0;
    this.dashTrailAccum = 0;
    this.lastTimerShown = -1;
    this.menuPanTime = 0;

    this.loop = new GameLoop(
      (dt) => this.update(dt),
      () => this.render()
    );

    this.bindAudioAndImpactEvents();
    this.bindUIEvents();
    this.handleResize = () => this.renderer.resize();
    window.addEventListener('resize', this.handleResize);
  }

  async init() {
    this.renderer.resize();
    await this.assets.load('./assets/manifest.json');
    this.resetWorldForDemo();
    this.ui.syncSettings(this.audio.getSettings());
    this.syncBestRecords();
    this.ui.showScreen(GAME_STATES.MENU);
    this.bindMenuKeyboardShortcut();
    this.loop.start();
  }

  syncBestRecords() {
    this.ui.updateBestScore(
      this.storage.getBestScore(),
      this.storage.data.highestCombo || 1,
      this.storage.data.totalRuns || 0
    );
  }

  bindMenuKeyboardShortcut() {
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'Enter') return;
      if (this.state === GAME_STATES.MENU || this.state === GAME_STATES.GAME_OVER) {
        e.preventDefault();
        this.audio.unlock();
        this.audio.playUiClick();
        this.startNewRun();
      }
    });
  }

  resetWorldForDemo() {
    this.market.resetDynamicObjects();
    this.shopperSystem.reset();
    this.catcherSystem.reset();
    this.panicSystem.reset();
    this.nectarSystem.reset();
    this.effects.reset();
    this.player.reset(MARKET_LAYOUT.playerSpawn.x, MARKET_LAYOUT.playerSpawn.y);
    this.camera.snapZoom(1);
    this.camera.snapTo(this.player.x, this.player.y);
  }

  bindAudioAndImpactEvents() {
    this.eventBus.on(EVENTS.STING_PERFORMED, () => this.audio.playSting(false));
    this.eventBus.on(EVENTS.SHOPPER_STUNG, ({ viaDash }) => {
      if (!viaDash) {
        this.audio.playSting(true, this.scoring.combo);
        this.renderer.triggerImpactFlash('255, 235, 59', 0.16, 4.2);
      }
      this.audio.playShopperReaction();
    });
    this.eventBus.on(EVENTS.DASH_STARTED, () => this.audio.playDash());
    this.eventBus.on(EVENTS.DASH_HIT, ({ hitCount }) => {
      this.audio.playDashHit(hitCount);
      if (hitCount >= 2) {
        this.hitStopTimer = 0.04;
        this.renderer.triggerImpactFlash('255, 193, 7', 0.3, 3.5);
      } else {
        this.renderer.triggerImpactFlash('255, 213, 79', 0.18, 4.0);
      }
    });
    this.eventBus.on(EVENTS.SHOPPER_PANICKED, () => this.audio.playShopperPanic());
    this.eventBus.on(EVENTS.NECTAR_COLLECTED, () => {
      this.audio.playNectarCollect();
      this.renderer.triggerImpactFlash('105, 240, 174', 0.25, 3.2);
    });
    this.eventBus.on(EVENTS.CATCHER_DETECTED_PLAYER, () => this.audio.playCatcherDetect());
    this.eventBus.on(EVENTS.CATCHER_WINDUP, () => {
      this.renderer.triggerImpactFlash('255, 82, 82', 0.22, 3.8);
    });
    this.eventBus.on(EVENTS.CATCHER_SWIPE, () => this.audio.playNetSwipe());
    this.eventBus.on(EVENTS.TEA_SPILLED, () => {
      this.audio.playTeaSpill();
      this.hitStopTimer = 0.045;
      this.renderer.triggerImpactFlash('255, 167, 38', 0.32, 3.0);
    });
    this.eventBus.on(EVENTS.PLAYER_STUNNED, () => {
      this.audio.playStun();
      this.renderer.triggerImpactFlash('255, 82, 82', 0.32, 2.8);
    });
    this.eventBus.on(EVENTS.PLAYER_CAUGHT, () => this.onPlayerCaught());
  }

  bindUIEvents() {
    this.eventBus.on(EVENTS.SCORE_UPDATED, (data) => {
      this.ui.updateScore(data.score, data.combo, data.comboRatio);
    });
    this.eventBus.on(EVENTS.COMBO_UPDATED, (data) => {
      this.ui.updateCombo(data.combo, data.comboRatio);
    });
    this.eventBus.on(EVENTS.COMBO_RESET, () => {
      this.ui.updateCombo(1, 0);
    });
    this.eventBus.on(EVENTS.DASH_CHARGES_CHANGED, ({ charges, refilled }) => {
      this.ui.updateDashCharges(charges, refilled);
    });

    this.ui.bindCallbacks({
      onPlay: () => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.startNewRun();
      },
      onResume: () => {
        this.audio.playUiClick();
        this.resumeGame();
      },
      onRestart: () => {
        this.audio.playUiClick();
        this.startNewRun();
      },
      onMainMenu: () => {
        this.audio.playUiClick();
        this.returnToMenu();
      },
      onPauseBtn: () => {
        this.audio.playUiClick();
        if (this.state === GAME_STATES.PLAYING) this.pauseGame();
        else if (this.state === GAME_STATES.PAUSED) this.resumeGame();
      },
      onSettingsChange: (partial) => {
        this.audio.updateSettings(partial);
        this.ui.syncSettings(this.audio.getSettings());
      }
    });
  }

  startNewRun() {
    this.input.clearActionQueues();
    this.market.resetDynamicObjects();
    this.shopperSystem.reset();
    this.catcherSystem.reset();
    this.panicSystem.reset();
    this.nectarSystem.reset();
    this.effects.reset();
    this.scoring.reset();
    this.player.reset(MARKET_LAYOUT.playerSpawn.x, MARKET_LAYOUT.playerSpawn.y);
    this.camera.snapZoom(1);
    this.camera.snapTo(this.player.x, this.player.y);

    this.captureTimer = 0;
    this.hitStopTimer = 0;
    this.lastTimerShown = 0;
    this.state = GAME_STATES.PLAYING;
    this.audio.startMusic();
    this.ui.showScreen(GAME_STATES.PLAYING);
    this.syncBestRecords();
    this.ui.updateDashCharges(this.player.dashCharges, false);
    this.ui.updateTimer(0);
  }

  pauseGame() {
    if (this.state !== GAME_STATES.PLAYING) return;
    this.state = GAME_STATES.PAUSED;
    this.audio.setBuzzLevel(0, false);
    this.audio.setMusicPaused(true);
    this.ui.showScreen(GAME_STATES.PAUSED);
  }

  resumeGame() {
    if (this.state !== GAME_STATES.PAUSED) return;
    this.input.clearActionQueues();
    this.state = GAME_STATES.PLAYING;
    this.audio.setMusicPaused(false);
    this.ui.showScreen(GAME_STATES.PLAYING);
  }

  returnToMenu() {
    this.state = GAME_STATES.MENU;
    this.audio.setBuzzLevel(0, false);
    this.audio.stopMusic();
    this.resetWorldForDemo();
    this.syncBestRecords();
    this.ui.showScreen(GAME_STATES.MENU);
  }

  onPlayerCaught() {
    if (this.state === GAME_STATES.CAPTURING || this.state === GAME_STATES.GAME_OVER) return;
    this.state = GAME_STATES.CAPTURING;
    this.captureTimer = this.captureDuration;
    this.hitStopTimer = 0.14;
    this.camera.setZoom(2.15);
    this.audio.playCaught();
    this.audio.setMusicPaused(true);
    this.camera.shake(15, 0.45);
    this.renderer.triggerImpactFlash('255, 65, 54', 0.45, 1.6);
    this.effects.spawnRing(this.player.x, this.player.y, 12, 96, '#ff5252', 5, 0.55);
    this.effects.spawnBurst(
      this.player.x,
      this.player.y,
      28,
      ['#ff5252', '#ffd54f', '#ffffff'],
      80,
      290,
      7,
      0.7
    );
    this.effects.spawnPopup(this.player.x, this.player.y - 34, 'NETTED!', '#ff5252', 1.45, 1.3);
  }

  finishCaptureSequence() {
    this.state = GAME_STATES.GAME_OVER;
    this.audio.setBuzzLevel(0, false);
    const finalScore = this.scoring.score;
    const isNewBest = this.storage.updateRunRecord(finalScore, this.scoring.maxCombo);
    const bestScore = this.storage.getBestScore();
    this.syncBestRecords();
    this.ui.showGameOver({
      score: finalScore,
      bestScore,
      isNewBest,
      maxCombo: this.scoring.maxCombo,
      stats: this.scoring.stats
    });
  }

  update(dt) {
    this.input.update(dt);
    this.renderer.update(dt);

    if (this.input.consumePause()) {
      if (this.state === GAME_STATES.PLAYING) {
        this.pauseGame();
        return;
      } else if (this.state === GAME_STATES.PAUSED) {
        this.resumeGame();
        return;
      }
    }

    if (this.state === GAME_STATES.MENU) {
      this.menuPanTime += dt;
      this.market.update(dt);
      this.shopperSystem.update(dt, { x: -9999, y: -9999 }, this.market, this.collision);
      this.effects.update(dt);
      const panX = MARKET_LAYOUT.width / 2 + Math.cos(this.menuPanTime * 0.22) * 260;
      const panY = MARKET_LAYOUT.height / 2 + Math.sin(this.menuPanTime * 0.17) * 140;
      this.camera.update(dt, panX, panY);
      return;
    }

    if (this.state === GAME_STATES.PAUSED || this.state === GAME_STATES.GAME_OVER) {
      return;
    }

    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      this.camera.update(dt, this.player.x, this.player.y);
      this.effects.update(dt * 0.35);
      return;
    }

    if (this.state === GAME_STATES.CAPTURING) {
      this.captureTimer -= dt;
      // Dramatic slow-motion world drift while camera zooms onto netted bee
      this.effects.update(dt);
      this.camera.update(dt, this.player.x, this.player.y);
      if (this.captureTimer <= 0) {
        this.finishCaptureSequence();
      }
      return;
    }

    this.player.update(dt, this.input);
    const hitWall = this.collision.resolveObstacles(this.player, this.market.obstacles);
    if (hitWall && this.player.isDashingActive()) {
      this.player.vx *= 0.25;
      this.player.vy *= 0.25;
    }

    if (this.player.isDashingActive()) {
      this.dashTrailAccum += dt;
      if (this.dashTrailAccum >= 0.025) {
        this.dashTrailAccum = 0;
        this.effects.emitDashTrail(this.player.x, this.player.y, this.player.angle);
      }
    }

    this.audio.setBuzzLevel(this.player.getSpeedRatio(), this.player.state !== BEE_STATES.CAUGHT);

    this.market.update(dt);
    this.shopperSystem.update(dt, this.player, this.market, this.collision, this.effects, this.camera);
    this.stingSystem.update(
      this.player,
      this.shopperSystem.shoppers,
      this.collision,
      this.effects,
      this.camera
    );
    this.panicSystem.update(dt, this.shopperSystem.shoppers, this.effects);
    this.nectarSystem.update(dt, this.player, this.market.flowers, this.collision, this.effects);
    this.environmentSystem.update(
      this.player,
      this.market,
      this.shopperSystem.shoppers,
      this.catcherSystem.catchers,
      this.effects,
      this.camera
    );
    this.catcherSystem.update(dt, this.player, this.market, this.collision, this.effects);

    this.scoring.update(dt);
    const wholeSeconds = Math.floor(this.scoring.stats.survivalSeconds);
    if (wholeSeconds !== this.lastTimerShown) {
      this.lastTimerShown = wholeSeconds;
      this.ui.updateTimer(wholeSeconds);
    }

    this.effects.update(dt);
    this.camera.update(dt, this.player.x, this.player.y);
  }

  render() {
    const captureProgress =
      this.state === GAME_STATES.CAPTURING
        ? 1 - Math.max(0, this.captureTimer / this.captureDuration)
        : 0;
    this.renderer.render({
      market: this.market,
      shopperSystem: this.shopperSystem,
      catcherSystem: this.catcherSystem,
      player: this.player,
      effects: this.effects,
      captureProgress
    });
  }
}
