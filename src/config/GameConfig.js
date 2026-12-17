/**
 * Centralized gameplay and tuning configuration for Buzz Chaos V1.0.
 * Keeping numbers here avoids magic constants scattered across systems.
 */

export const EVENTS = {
  STATE_CHANGED: 'STATE_CHANGED',
  SHOPPER_STUNG: 'SHOPPER_STUNG',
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
  PLAYER_STUNNED: 'PLAYER_STUNNED',
  PLAYER_CAUGHT: 'PLAYER_CAUGHT',
  SCORE_UPDATED: 'SCORE_UPDATED',
  COMBO_UPDATED: 'COMBO_UPDATED',
  COMBO_RESET: 'COMBO_RESET',
  DASH_CHARGES_CHANGED: 'DASH_CHARGES_CHANGED',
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
    maxSpeed: 310,
    acceleration: 2100,
    friction: 1500,
    stingCooldown: 0.34,
    stingDuration: 0.16,
    stingRadius: 56,
    stingForwardOffset: 24,
    maxDashCharges: 3,
    dashWindupDuration: 0.06,
    dashActiveDuration: 0.20,
    dashHitboxStart: 0.02,
    dashHitboxEnd: 0.18,
    dashRecoveryDuration: 0.12,
    dashSpeed: 880,
    dashHitRadius: 34,
    stunDuration: 0.65
  },

  nectar: {
    collectRadius: 34,
    flowerRadius: 24,
    respawnTime: 10.5,
    initialActiveRatio: 0.85
  },

  panic: {
    detectionRadius: 155,
    propagationDelay: 0.16,
    stungDuration: 0.42,
    maxPanicDuration: 4.5,
    recoverDuration: 1.4,
    maxChainDepth: 6,
    repanicCooldown: 2.2
  },

  shoppers: {
    targetCount: 22,
    radius: 17,
    separationRadius: 42,
    archetypes: {
      regular: {
        label: 'Regular',
        speed: 88,
        panicSpeed: 195,
        acceleration: 540,
        radius: 16,
        panicResistance: 1.0,
        scoreBonus: 0,
        weight: 0.55
      },
      sprinter: {
        label: 'Sprinter',
        speed: 122,
        panicSpeed: 265,
        acceleration: 760,
        radius: 15,
        panicResistance: 0.85,
        scoreBonus: 40,
        weight: 0.25
      },
      heavy: {
        label: 'Heavy',
        speed: 60,
        panicSpeed: 138,
        acceleration: 310,
        radius: 21,
        panicResistance: 1.25,
        scoreBonus: 25,
        weight: 0.20
      }
    }
  },

  catchers: {
    initialCount: 2,
    maxCount: 5,
    escalationInterval: 28,
    separationRadius: 56,
    archetypes: {
      regular: {
        label: 'Regular Catcher',
        patrolSpeed: 96,
        chaseSpeed: 212,
        detectRadius: 270,
        loseInterestRadius: 420,
        attackRange: 62,
        windupDuration: 0.44,
        swipeDuration: 0.15,
        recoveryDuration: 0.88,
        netRadius: 54,
        netReach: 34,
        radius: 20
      },
      advanced: {
        label: 'Interceptor Catcher',
        patrolSpeed: 112,
        chaseSpeed: 238,
        detectRadius: 340,
        loseInterestRadius: 490,
        attackRange: 68,
        windupDuration: 0.36,
        swipeDuration: 0.14,
        recoveryDuration: 0.72,
        netRadius: 58,
        netReach: 38,
        radius: 20,
        predictionFactor: 0.48
      }
    }
  },

  teaStall: {
    triggerRadius: 74,
    cooldown: 11.0,
    puddleRadius: 128,
    puddleDuration: 6.5,
    shopperSlipDuration: 1.35,
    catcherSlipDuration: 1.85
  },

  scoring: {
    stingPoints: 100,
    dashHitPoints: 140,
    multiDashBonusPerTarget: 85,
    panicSpreadPoints: 45,
    teaSpillPoints: 120,
    slipBonusPoints: 65,
    catcherDodgePoints: 90,
    comboWindow: 3.4,
    maxComboMultiplier: 8,
    comboStep: 0.5
  }
};
