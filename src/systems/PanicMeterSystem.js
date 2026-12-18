import { GAME_CONFIG, EVENTS } from '../config/GameConfig.js';
import { BEE_STATES } from '../entities/Bee.js';
import { Dog, DOG_STATES } from '../entities/Dog.js';
import { MARKET_LAYOUT } from '../world/MarketLayout.js';

/**
 * Manages the Bazaar Panic Threshold meter and the Hound Hunt stealth phase.
 * When Panic reaches 100%, Market Dogs hunt the bee by sound/buzz; hiding calmly
 * under Banyan trees or keeping quiet drains Panic quickly to end the hunt.
 */
export class PanicMeterSystem {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.meter = 0;
    this.huntActive = false;
    this.huntTimer = 0;
    this.dogs = [];
    this.nextDogId = 1;
    this.wasHidden = false;
    this.wasExposed = false;

    this.eventBus.on(EVENTS.SHOPPER_STUNG, () => {
      if (!this.huntActive) {
        this.addPanic(GAME_CONFIG.panicThreshold.perSting);
      } else {
        // Creating more chaos during Hound Hunt slightly extends the hunt
        this.addPanic(GAME_CONFIG.panicThreshold.perSting * 0.45);
      }
    });

    this.eventBus.on(EVENTS.SHOPPER_PANICKED, () => {
      if (!this.huntActive) {
        this.addPanic(GAME_CONFIG.panicThreshold.perPanicSpread);
      }
    });

    this.eventBus.on(EVENTS.VENDOR_STUNG, () => {
      this.addPanic(this.huntActive ? 4 : 8);
    });

    this.eventBus.on(EVENTS.CATCHER_STUNG, () => {
      this.addPanic(this.huntActive ? 4 : 9);
    });
  }

  reset() {
    this.meter = 0;
    this.huntActive = false;
    this.huntTimer = 0;
    this.dogs = [];
    this.emitUpdate();
  }

  addPanic(amount) {
    const max = GAME_CONFIG.panicThreshold.max;
    this.meter = Math.min(max, Math.max(0, this.meter + amount));
    if (!this.huntActive && this.meter >= max) {
      this.startHoundHunt();
    }
    this.emitUpdate();
  }

  calmPanic(amount) {
    this.meter = Math.max(0, this.meter - amount);
    if (this.huntActive && this.meter <= 0) {
      this.endHoundHunt(true);
    }
    this.emitUpdate();
  }

  startHoundHunt() {
    this.huntActive = true;
    this.huntTimer = GAME_CONFIG.panicThreshold.huntDuration;
    this.dogs = [];
    const spawns = MARKET_LAYOUT.catcherSpawns;
    for (let i = 0; i < GAME_CONFIG.panicThreshold.dogCount; i++) {
      const pos = spawns[(i + 2) % spawns.length];
      this.dogs.push(new Dog(this.nextDogId++, pos.x, pos.y, i % 2 === 0 ? 'tan' : 'spot'));
    }
    this.eventBus.emit(EVENTS.HOUND_HUNT_STARTED, { dogCount: this.dogs.length });
    this.emitUpdate();
  }

  endHoundHunt(evadedCleanly = true) {
    if (!this.huntActive) return;
    this.huntActive = false;
    this.huntTimer = 0;
    this.meter = 0;
    for (const d of this.dogs) {
      d.startRetreat();
    }
    this.eventBus.emit(EVENTS.HOUND_HUNT_ENDED, { evadedCleanly });
    this.emitUpdate();
  }

  emitUpdate() {
    this.eventBus.emit(EVENTS.PANIC_METER_UPDATED, {
      meter: this.meter,
      max: GAME_CONFIG.panicThreshold.max,
      huntActive: this.huntActive,
      huntTimer: this.huntTimer
    });
  }

  update(dt, player, market, collisionSystem, catcherSystem, effects, camera) {
    const isStealth = player.isHiddenInTree || Math.hypot(player.vx, player.vy) <= GAME_CONFIG.panicThreshold.beeStealthSpeed;
    const isHidden = Boolean(player.isHiddenInTree);
    const isExposed = player.exposedTimer > 0;

    if (this.huntActive) {
      this.huntTimer -= dt;
      // Drain panic faster while hiding quietly in trees or flying softly
      const drainRate = GAME_CONFIG.panicThreshold.passiveDecay *
        (isStealth ? GAME_CONFIG.panicThreshold.stealthDecayMultiplier : 1.15);
      this.meter = Math.max(0, this.meter - drainRate * dt);
      if (this.huntTimer <= 0 || this.meter <= 0) {
        this.endHoundHunt(true);
      } else {
        this.emitUpdate();
      }
    } else if (this.meter > 0) {
      const passive = GAME_CONFIG.panicThreshold.passiveDecay * (isStealth ? 1.5 : 0.75);
      this.meter = Math.max(0, this.meter - passive * dt);
      this.emitUpdate();
    } else if (isHidden || isExposed || isHidden !== this.wasHidden || isExposed !== this.wasExposed) {
      this.emitUpdate();
    }
    this.wasHidden = isHidden;
    this.wasExposed = isExposed;

    for (let i = this.dogs.length - 1; i >= 0; i--) {
      const dog = this.dogs[i];
      dog.update(dt, player, market.obstacles, (d) => {
        this.eventBus.emit(EVENTS.DOG_BARK, { x: d.x, y: d.y });
      });
      collisionSystem.resolveObstacles(dog, market.obstacles);

      if (dog.doneRetreating) {
        this.dogs.splice(i, 1);
        continue;
      }

      if (
        dog.state === DOG_STATES.LUNGE &&
        !dog.lungeHitEvaluated &&
        player.state !== BEE_STATES.CAUGHT &&
        !player.isHiddenInTree
      ) {
        const hitDist = player.radius + dog.radius + 9;
        if (Math.hypot(player.x - dog.x, player.y - dog.y) <= hitDist) {
          dog.lungeHitEvaluated = true;
          player.state = BEE_STATES.CAUGHT;
          effects.spawnRing(dog.x, dog.y, 12, 160, '#ff5252', 4, 0.5);
          this.eventBus.emit(EVENTS.DOG_BARK, { x: dog.x, y: dog.y });
          this.eventBus.emit(EVENTS.PLAYER_CAUGHT, {
            source: 'dog',
            dog,
            x: player.x,
            y: player.y
          });
        }
      }
    }
  }

  render(ctx, camera, assets) {
    for (let i = 0; i < this.dogs.length; i++) {
      const d = this.dogs[i];
      if (camera.isVisible(d.x, d.y, 90)) {
        d.render(ctx, assets);
      }
    }
  }
}
