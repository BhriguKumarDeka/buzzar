function speedFallback(entity) {
  return typeof entity.actualSpeed === 'number'
    ? entity.actualSpeed
    : Math.hypot(entity.vx, entity.vy);
}

/**
 * Central sprite animation helper mapping entity states & speeds to multi-frame sprite keys.
 */
export class SpriteAnimator {
  constructor() {
    this.walkCycles = {
      shopper: ['walk_1', 'walk_2', 'walk_3', 'walk_4'],
      panic: ['panic_1', 'panic_2'],
      catcher: ['walk_1', 'walk_2']
    };
  }

  getBeeSprite(bee) {
    if (bee.state === 'CAUGHT') return 'bee_caught';
    if (bee.state === 'STUNNED') return 'bee_stunned';
    if (bee.state === 'DASHING' && bee.dashPhase === 'ACTIVE') return 'bee_dash';
    if (bee.state === 'STINGING') return 'bee_sting';
    if (bee.state === 'FLYING') {
      return Math.floor(bee.animTime * 18) % 2 === 0 ? 'bee_fly_1' : 'bee_fly_2';
    }
    return Math.floor(bee.animTime * 9) % 2 === 0 ? 'bee_idle_1' : 'bee_idle_2';
  }

  getShopperSprite(shopper) {
    const prefix = `shopper_${shopper.archetypeKey}`;
    if (shopper.swatState === 'WINDUP') return `${prefix}_swat_windup`;
    if (shopper.swatState === 'STRIKE') return `${prefix}_swat_strike`;
    if (shopper.slipTimer > 0) return `${prefix}_slip`;
    if (shopper.state === 'STUNG') return `${prefix}_stung`;
    if (shopper.state === 'PANIC') {
      const idx = Math.floor(shopper.walkPhase * 1.45) % 2;
      return `${prefix}_${this.walkCycles.panic[idx]}`;
    }
    if (shopper.state === 'RECOVER') {
      return `${prefix}_walk_2`;
    }
    if (speedFallback(shopper) > 10) {
      const idx = Math.floor(shopper.walkPhase) % 4;
      return `${prefix}_${this.walkCycles.shopper[idx]}`;
    }
    return `${prefix}_walk_2`;
  }

  getCatcherSprite(catcher) {
    const prefix = `catcher_${catcher.archetypeKey}`;
    if (catcher.state === 'WINDUP') return `${prefix}_windup`;
    if (catcher.state === 'SWIPE') return `${prefix}_swipe`;
    const speed = Math.hypot(catcher.vx, catcher.vy);
    if (speed > 8) {
      const idx = Math.floor(catcher.walkPhase) % 2;
      return `${prefix}_${this.walkCycles.catcher[idx]}`;
    }
    return `${prefix}_walk_1`;
  }
}
