/**
 * Centralized gameplay and tuning configuration for Buzz Chaos V1.0.
 * Keeping numbers here avoids magic constants scattered across systems.
 */

export const EVENTS = {
  STATE_CHANGED: 'STATE_CHANGED',
  SHOPPER_STUNG: 'SHOPPER_STUNG',
  VENDOR_STUNG: 'VENDOR_STUNG',
  CATCHER_STUNG: 'CATCHER_STUNG',
  SHOPPER_PANICKED: 'SHOPPER_PANICKED',
  SHOPPER_SLIPPED: 'SHOPPER_SLIPPED',
  DASH_STARTED: 'DASH_STARTED',
  DASH_HIT: 'DASH_HIT',
  STING_PERFORMED: 'STING_PERFORMED',
  NECTAR_COLLECTED: 'NECTAR_COLLECTED',
  TEA_SPILLED: 'TEA_SPILLED',
  CATCHER_DETECTED_PLAYER: 'CATCHER_DETECTED_PLAYER',
  CATCHER_WINDUP: 'CATCHER_WINDUP',
  CATCHER_SWIPE: 'CATCHER_SWIPE',
  CATCHER_DODGED: 'CATCHER_DODGED',
  CATCHER_SLIPPED: 'CATCHER_SLIPPED',
  CATCHER_SPAWNED: 'CATCHER_SPAWNED',
  PLAYER_STUNNED: 'PLAYER_STUNNED',
  PLAYER_CAUGHT: 'PLAYER_CAUGHT',
  BEE_EXPOSED: 'BEE_EXPOSED',
  DOG_BARK: 'DOG_BARK',
  SCORE_UPDATED: 'SCORE_UPDATED',
  COMBO_UPDATED: 'COMBO_UPDATED',
  COMBO_RESET: 'COMBO_RESET',
  DASH_CHARGES_CHANGED: 'DASH_CHARGES_CHANGED',
  PANIC_METER_UPDATED: 'PANIC_METER_UPDATED',
  HOUND_HUNT_STARTED: 'HOUND_HUNT_STARTED',
  HOUND_HUNT_ENDED: 'HOUND_HUNT_ENDED',
  BAZAAR_RUSH_STARTED: 'BAZAAR_RUSH_STARTED',
  POWERUP_COLLECTED: 'POWERUP_COLLECTED',
  FRUIT_THROWN: 'FRUIT_THROWN',
  FRUIT_HIT_PLAYER: 'FRUIT_HIT_PLAYER',
  DAY_PHASE_CHANGED: 'DAY_PHASE_CHANGED',
  UI_CLICK: 'UI_CLICK'
};

export const GAME_CONFIG = {
  world: {
    width: 1920,
    height: 1280,
    tileSize: 64
  },

  player: {
    radius: 16,
    maxSpeed: 315,
    acceleration: 2200,
    friction: 1550,
    stingCooldown: 0.32,
    stingDuration: 0.16,
    stingRadius: 58,
    stingForwardOffset: 24,
    maxDashCharges: 3,
    dashWindupDuration: 0.055,
    dashActiveDuration: 0.20,
    dashHitboxStart: 0.005,
    dashHitboxEnd: 0.195,
    dashRecoveryDuration: 0.11,
    dashSpeed: 880,
    dashHitRadius: 36,
    stunDuration: 0.65
  },

  nectar: {
    collectRadius: 42,
    flowerRadius: 26,
    respawnTime: 9.5,
    initialActiveRatio: 0.85,
    bonusPoints: 35
  },

  panic: {
    detectionRadius: 160,
    propagationDelay: 0.15,
    stungDuration: 0.42,
    maxPanicDuration: 4.5,
    recoverDuration: 1.35,
    maxChainDepth: 6,
    repanicCooldown: 2.0
  },

  shoppers: {
    targetCount: 22,
    radius: 17,
    separationRadius: 44,
    archetypes: {
      regular: {
        label: 'Bazaar Shopper',
        speed: 92,
        panicSpeed: 200,
        acceleration: 560,
        radius: 16,
        panicResistance: 1.0,
        scoreBonus: 0
      },
      sprinter: {
        label: 'Chotu Runner',
        speed: 128,
        panicSpeed: 270,
        acceleration: 780,
        radius: 15,
        panicResistance: 0.85,
        scoreBonus: 45
      },
      heavy: {
        label: 'Halwai Merchant',
        speed: 64,
        panicSpeed: 142,
        acceleration: 330,
        radius: 21,
        panicResistance: 1.25,
        scoreBonus: 30
      },
      dadaji: {
        label: 'Dadaji',
        speed: 52,
        panicSpeed: 108,
        acceleration: 280,
        radius: 19,
        panicResistance: 1.35,
        scoreBonus: 65,
        canSwat: true,
        swatDetectRadius: 112,
        swatRange: 54,
        swatReach: 30,
        swatWindup: 0.44,
        swatDuration: 0.14,
        swatCooldown: 2.3
      },
      baglady: {
        label: 'Bag Shopper',
        speed: 74,
        panicSpeed: 162,
        acceleration: 440,
        radius: 19,
        panicResistance: 0.9,
        scoreBonus: 55,
        panicWaveBonus: 45
      }
    }
  },

  catchers: {
    initialCount: 2,
    maxCount: 5,
    escalationInterval: 28,
    separationRadius: 58,
    archetypes: {
      regular: {
        label: 'Municipal Catcher',
        patrolSpeed: 98,
        chaseSpeed: 214,
        detectRadius: 275,
        loseInterestRadius: 430,
        attackRange: 62,
        windupDuration: 0.45,
        swipeDuration: 0.15,
        recoveryDuration: 0.88,
        netRadius: 52,
        netReach: 34,
        radius: 20
      },
      advanced: {
        label: 'Inspector Catcher',
        patrolSpeed: 114,
        chaseSpeed: 240,
        detectRadius: 345,
        loseInterestRadius: 490,
        attackRange: 68,
        windupDuration: 0.37,
        swipeDuration: 0.14,
        recoveryDuration: 0.72,
        netRadius: 56,
        netReach: 38,
        radius: 20,
        predictionFactor: 0.48
      }
    }
  },

  teaStall: {
    triggerPadding: 44,
    cooldown: 15.0,
    puddleRadius: 132,
    puddleDuration: 6.5,
    shopperSlipDuration: 1.35,
    catcherSlipDuration: 1.85
  },

  scoring: {
    stingPoints: 100,
    dashHitPoints: 140,
    vendorStingPoints: 160,
    catcherStingPoints: 190,
    multiDashBonusPerTarget: 85,
    panicSpreadPoints: 45,
    teaSpillPoints: 120,
    slipBonusPoints: 65,
    catcherDodgePoints: 90,
    houndEvadeBonus: 250,
    powerupPoints: 80,
    comboWindow: 3.5,
    rushComboWindow: 4.6,
    maxComboMultiplier: 8,
    rushMaxComboMultiplier: 12,
    comboStep: 0.5,
    rushScoreMultiplier: 1.5
  },

  panicThreshold: {
    max: 100,
    perSting: 11,
    perPanicSpread: 4.5,
    passiveDecay: 1.8,
    stealthDecayMultiplier: 3.0,
    huntDuration: 18.0,
    huntZoom: 1.38,
    beeStealthSpeed: 75,
    maxHiddenTime: 4.5,
    exposedDuration: 4.0,
    dogCount: 2,
    dogWalkSpeed: 155,
    dogChaseSpeed: 325,
    dogLungeSpeed: 440
  },

  fruitVendor: {
    customerPanicRadius: 230,
    agitatedDuration: 10.0,
    throwRange: 265,
    windupDuration: 0.42,
    cooldown: 2.1,
    projectileSpeed: 340,
    stunDuration: 0.5
  },

  bazaarRush: {
    triggerSeconds: 90,
    shopperTargetCount: 34,
    maxCatchers: 6,
    catcherSpeedMultiplier: 1.12
  },

  powerUps: {
    spawnInterval: 20.0,
    maxActive: 2,
    honeyDuration: 5.5,
    neemDuration: 6.5,
    neemPanicCalm: 35
  },

  dayNight: {
    cycleSeconds: 210
  }
};
