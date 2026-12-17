/**
 * Handcrafted static marketplace layout for Buzz Chaos V1.0 (1920x1280).
 * Separates visual bounds from collision bounds (e.g. tree trunks vs canopies).
 */

export const MARKET_LAYOUT = {
  width: 1920,
  height: 1280,
  playerSpawn: { x: 960, y: 760 },

  // Dirt/cobblestone road rects rendered onto the static ground layer
  roads: [
    // Main horizontal grand avenue
    { x: 160, y: 560, w: 1600, h: 160, style: 'stone' },
    // Upper horizontal lane
    { x: 200, y: 200, w: 1520, h: 120, style: 'dirt' },
    // Lower horizontal lane
    { x: 200, y: 960, w: 1520, h: 120, style: 'dirt' },
    // Main vertical avenue
    { x: 880, y: 160, w: 160, h: 960, style: 'stone' },
    // Left vertical lane
    { x: 240, y: 200, w: 120, h: 880, style: 'dirt' },
    // Right vertical lane
    { x: 1560, y: 200, w: 120, h: 880, style: 'dirt' },
    // Central plaza square
    { x: 740, y: 460, w: 440, h: 360, style: 'plaza' }
  ],

  // Market stalls: visual bounds + slightly tighter solid collision box
  stalls: [
    // Top-left quadrant
    { id: 'stall_tl_1', variant: 'red', x: 460, y: 370, w: 150, h: 96, angle: 0 },
    { id: 'stall_tl_2', variant: 'teal', x: 460, y: 100, w: 150, h: 92, angle: 0 },
    // Top-right quadrant
    { id: 'stall_tr_1', variant: 'teal', x: 1310, y: 370, w: 150, h: 96, angle: 0 },
    { id: 'stall_tr_2', variant: 'red', x: 1310, y: 100, w: 150, h: 92, angle: 0 },
    // Bottom-left quadrant
    { id: 'stall_bl_1', variant: 'teal', x: 460, y: 800, w: 150, h: 96, angle: 0 },
    { id: 'stall_bl_2', variant: 'red', x: 460, y: 1096, w: 150, h: 92, angle: 0 },
    // Bottom-right quadrant
    { id: 'stall_br_1', variant: 'red', x: 1310, y: 800, w: 150, h: 96, angle: 0 },
    { id: 'stall_br_2', variant: 'teal', x: 1310, y: 1096, w: 150, h: 92, angle: 0 }
  ],

  // Interactive Tea Stall placed prominently near the central plaza edge
  teaStall: {
    x: 960,
    y: 445,
    w: 156,
    h: 100
  },

  // Wooden crates & barrels clusters
  crates: [
    { x: 645, y: 405, w: 58, h: 58 },
    { x: 1215, y: 405, w: 58, h: 58 },
    { x: 645, y: 830, w: 58, h: 58 },
    { x: 1215, y: 830, w: 58, h: 58 },
    { x: 165, y: 615, w: 56, h: 56 },
    { x: 1700, y: 615, w: 56, h: 56 }
  ],

  // Trees: trunkRadius is solid collider, canopyRadius is visual foreground canopy
  trees: [
    { x: 110, y: 115, trunkRadius: 20, canopyRadius: 62 },
    { x: 1810, y: 115, trunkRadius: 20, canopyRadius: 62 },
    { x: 110, y: 1165, trunkRadius: 20, canopyRadius: 62 },
    { x: 1810, y: 1165, trunkRadius: 20, canopyRadius: 62 },
    { x: 750, y: 120, trunkRadius: 18, canopyRadius: 54 },
    { x: 1170, y: 120, trunkRadius: 18, canopyRadius: 54 },
    { x: 750, y: 1160, trunkRadius: 18, canopyRadius: 54 },
    { x: 1170, y: 1160, trunkRadius: 18, canopyRadius: 54 },
    { x: 115, y: 430, trunkRadius: 17, canopyRadius: 50 },
    { x: 1805, y: 430, trunkRadius: 17, canopyRadius: 50 },
    { x: 115, y: 850, trunkRadius: 17, canopyRadius: 50 },
    { x: 1805, y: 850, trunkRadius: 17, canopyRadius: 50 }
  ],

  // Decorative bushes (small solid collider)
  bushes: [
    { x: 390, y: 505, radius: 22 },
    { x: 1530, y: 505, radius: 22 },
    { x: 390, y: 775, radius: 22 },
    { x: 1530, y: 775, radius: 22 },
    { x: 825, y: 390, radius: 20 },
    { x: 1095, y: 390, radius: 20 }
  ],

  // 12 Flower / Nectar locations spread across the market
  flowers: [
    { x: 300, y: 260 },
    { x: 640, y: 260 },
    { x: 1280, y: 260 },
    { x: 1620, y: 260 },
    { x: 265, y: 640 },
    { x: 755, y: 640 },
    { x: 1165, y: 640 },
    { x: 1655, y: 640 },
    { x: 300, y: 1020 },
    { x: 640, y: 1020 },
    { x: 1280, y: 1020 },
    { x: 1620, y: 1020 }
  ],

  // Predefined valid shopper spawn points along pathways & stalls
  shopperSpawns: [
    { x: 300, y: 390 }, { x: 540, y: 260 }, { x: 760, y: 260 },
    { x: 960, y: 260 }, { x: 1160, y: 260 }, { x: 1400, y: 260 },
    { x: 1620, y: 400 }, { x: 300, y: 640 }, { x: 520, y: 640 },
    { x: 720, y: 540 }, { x: 1200, y: 540 }, { x: 1400, y: 640 },
    { x: 1620, y: 640 }, { x: 300, y: 890 }, { x: 540, y: 1020 },
    { x: 760, y: 1020 }, { x: 960, y: 1020 }, { x: 1160, y: 1020 },
    { x: 1400, y: 1020 }, { x: 1620, y: 880 }, { x: 840, y: 690 },
    { x: 1080, y: 690 }, { x: 560, y: 530 }, { x: 1360, y: 530 }
  ],

  // Catcher spawn points kept comfortably away from player starting position (960, 760)
  catcherSpawns: [
    { x: 260, y: 240 },
    { x: 1660, y: 240 },
    { x: 260, y: 1040 },
    { x: 1660, y: 1040 },
    { x: 960, y: 185 }
  ]
};
