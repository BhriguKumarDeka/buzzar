/**
 * Handcrafted static Indian Bazaar marketplace layout (1920x1280).
 * Separates visual bounds from collision bounds and includes small Indian bazaar props.
 */

export const MARKET_LAYOUT = {
  width: 1920,
  height: 1280,
  playerSpawn: { x: 960, y: 760 },

  roads: [
    { x: 160, y: 560, w: 1600, h: 160, style: 'stone' },
    { x: 200, y: 200, w: 1520, h: 120, style: 'dirt' },
    { x: 200, y: 960, w: 1520, h: 120, style: 'dirt' },
    { x: 880, y: 160, w: 160, h: 960, style: 'stone' },
    { x: 240, y: 200, w: 120, h: 880, style: 'dirt' },
    { x: 1560, y: 200, w: 120, h: 880, style: 'dirt' },
    { x: 740, y: 460, w: 440, h: 360, style: 'plaza' }
  ],

  // Indian Bazaar shops: sabzi (fruits/veg), masala (spices/silk), mithai (jalebi/sweets)
  stalls: [
    { id: 'stall_tl_1', variant: 'sabzi', x: 460, y: 370, w: 152, h: 96, angle: 0 },
    { id: 'stall_tl_2', variant: 'masala', x: 460, y: 100, w: 152, h: 92, angle: 0 },
    { id: 'stall_tr_1', variant: 'masala', x: 1310, y: 370, w: 152, h: 96, angle: 0 },
    { id: 'stall_tr_2', variant: 'mithai', x: 1310, y: 100, w: 152, h: 92, angle: 0 },
    { id: 'stall_bl_1', variant: 'mithai', x: 460, y: 800, w: 152, h: 96, angle: 0 },
    { id: 'stall_bl_2', variant: 'sabzi', x: 460, y: 1096, w: 152, h: 92, angle: 0 },
    { id: 'stall_br_1', variant: 'sabzi', x: 1310, y: 800, w: 152, h: 96, angle: 0 },
    { id: 'stall_br_2', variant: 'masala', x: 1310, y: 1096, w: 152, h: 92, angle: 0 }
  ],

  teaStall: {
    x: 960,
    y: 445,
    w: 156,
    h: 100
  },

  // Bori spice sacks & terracotta matka clusters
  crates: [
    { x: 645, y: 405, w: 58, h: 58 },
    { x: 1215, y: 405, w: 58, h: 58 },
    { x: 645, y: 830, w: 58, h: 58 },
    { x: 1215, y: 830, w: 58, h: 58 },
    { x: 165, y: 615, w: 56, h: 56 },
    { x: 1700, y: 615, w: 56, h: 56 }
  ],

  // Small solid Indian market props (thela handcarts & woven charpai benches tucked beside stalls)
  indianProps: [
    { sprite: 'decor_thela', x: 695, y: 125, w: 96, h: 64, solid: true },
    { sprite: 'decor_thela', x: 1125, y: 1135, w: 96, h: 64, solid: true },
    { sprite: 'decor_charpai', x: 350, y: 125, w: 92, h: 52, solid: true },
    { sprite: 'decor_charpai', x: 1470, y: 1135, w: 92, h: 52, solid: true },
    { sprite: 'decor_pyau', x: 770, y: 492, w: 54, h: 54, solid: true },
    { sprite: 'decor_pyau', x: 1150, y: 492, w: 54, h: 54, solid: true }
  ],

  // Non-blocking ground & overhead Indian bazaar accents (dhurrie rugs, rangolis, diyas, marigold torans)
  groundDecals: [
    { sprite: 'decor_dhurrie', x: 460, y: 458, w: 108, h: 62, angle: 0 },
    { sprite: 'decor_dhurrie', x: 1310, y: 458, w: 108, h: 62, angle: 0 },
    { sprite: 'decor_dhurrie', x: 460, y: 888, w: 108, h: 62, angle: 0 },
    { sprite: 'decor_dhurrie', x: 1310, y: 888, w: 108, h: 62, angle: 0 },
    { sprite: 'decor_rangoli', x: 460, y: 640, w: 72, h: 72, angle: 0 },
    { sprite: 'decor_rangoli', x: 1460, y: 640, w: 72, h: 72, angle: 0 },
    { sprite: 'decor_diya', x: 775, y: 790, w: 52, h: 52, angle: 0 },
    { sprite: 'decor_diya', x: 1145, y: 790, w: 52, h: 52, angle: 0 },
    { sprite: 'decor_diya', x: 845, y: 485, w: 46, h: 46, angle: 0 },
    { sprite: 'decor_diya', x: 1075, y: 485, w: 46, h: 46, angle: 0 }
  ],

  // Festive overhead marigold toran buntings spanning bazaar gates
  overheadTorans: [
    { x: 960, y: 205, w: 164, h: 62, angle: 0 },
    { x: 960, y: 1075, w: 164, h: 62, angle: 0 },
    { x: 355, y: 640, w: 156, h: 62, angle: Math.PI / 2 },
    { x: 1565, y: 640, w: 156, h: 62, angle: Math.PI / 2 }
  ],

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

  bushes: [
    { x: 390, y: 505, radius: 22 },
    { x: 1530, y: 505, radius: 22 },
    { x: 390, y: 775, radius: 22 },
    { x: 1530, y: 775, radius: 22 },
    { x: 825, y: 390, radius: 20 },
    { x: 1095, y: 390, radius: 20 }
  ],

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

  catcherSpawns: [
    { x: 260, y: 240 },
    { x: 1660, y: 240 },
    { x: 260, y: 1040 },
    { x: 1660, y: 1040 },
    { x: 960, y: 185 }
  ]
};
