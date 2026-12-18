/**
 * Handcrafted chaotic rural Indian Haat Bazaar layout (1920x1280).
 * Features 6 distinct rural shop types, organic crooked angles, fallen bicycles,
 * brick piles, spilled matkas, bori sacks, charpais, and brick-bordered garden plots (kyaris).
 */

export const MARKET_LAYOUT = {
  width: 1920,
  height: 1280,
  playerSpawn: { x: 960, y: 760 },

  roads: [
    { x: 150, y: 555, w: 1620, h: 170, style: 'packed_earth' },
    { x: 190, y: 195, w: 1540, h: 130, style: 'mud' },
    { x: 190, y: 955, w: 1540, h: 130, style: 'mud' },
    { x: 875, y: 155, w: 170, h: 970, style: 'packed_earth' },
    { x: 230, y: 195, w: 130, h: 890, style: 'mud' },
    { x: 1560, y: 195, w: 130, h: 890, style: 'mud' },
    { x: 735, y: 460, w: 450, h: 360, style: 'chowk' }
  ],

  // 6 distinct rural shop styles with organic crooked bazaar angles
  stalls: [
    { id: 'stall_tl_1', variant: 'tambu', x: 465, y: 375, w: 156, h: 108, angle: -0.05 },
    { id: 'stall_tl_2', variant: 'fruit', x: 470, y: 105, w: 154, h: 104, angle: 0.04 },
    { id: 'stall_tr_1', variant: 'pottery', x: 1310, y: 375, w: 156, h: 108, angle: 0.06 },
    { id: 'stall_tr_2', variant: 'spice', x: 1305, y: 105, w: 154, h: 104, angle: -0.04 },
    { id: 'stall_bl_1', variant: 'cloth', x: 465, y: 805, w: 156, h: 108, angle: 0.05 },
    { id: 'stall_bl_2', variant: 'mithai', x: 470, y: 1095, w: 154, h: 104, angle: -0.05 },
    { id: 'stall_br_1', variant: 'fruit', x: 1315, y: 800, w: 156, h: 108, angle: -0.06 },
    { id: 'stall_br_2', variant: 'tambu', x: 1310, y: 1095, w: 154, h: 104, angle: 0.04 }
  ],

  teaStall: {
    x: 960,
    y: 445,
    w: 160,
    h: 108
  },

  // Chaotic rural market clutter (fallen bicycles, brick piles, spilled matkas, bori sacks, thelas, charpais, hay)
  ruralProps: [
    // Fallen bicycles sprawled along market edges & corners
    { sprite: 'prop_bicycle', x: 690, y: 745, w: 74, h: 52, angle: 0.35, solid: true },
    { sprite: 'prop_bicycle', x: 1215, y: 495, w: 74, h: 52, angle: -0.42, solid: true },
    { sprite: 'prop_bicycle', x: 355, y: 525, w: 74, h: 52, angle: 0.18, solid: true },

    // Red clay brick piles & masonry clutter
    { sprite: 'prop_bricks', x: 765, y: 395, w: 64, h: 54, angle: 0.1, solid: true },
    { sprite: 'prop_bricks', x: 1175, y: 845, w: 64, h: 54, angle: -0.25, solid: true },
    { sprite: 'prop_bricks', x: 170, y: 635, w: 64, h: 54, angle: 0.4, solid: true },

    // Spilled & upright earthen matka water pot clusters
    { sprite: 'prop_matkas', x: 785, y: 515, w: 58, h: 56, angle: -0.15, solid: true },
    { sprite: 'prop_matkas', x: 1135, y: 515, w: 58, h: 56, angle: 0.25, solid: true },
    { sprite: 'prop_matkas', x: 1730, y: 565, w: 58, h: 56, angle: 0.1, solid: true },

    // Bori grain sacks & hay/crate clutter
    { sprite: 'prop_bori', x: 635, y: 405, w: 64, h: 56, angle: 0.2, solid: true },
    { sprite: 'prop_bori', x: 1215, y: 395, w: 64, h: 56, angle: -0.15, solid: true },
    { sprite: 'prop_hay_crate', x: 640, y: 830, w: 60, h: 54, angle: 0.15, solid: true },
    { sprite: 'prop_hay_crate', x: 1470, y: 410, w: 60, h: 54, angle: -0.3, solid: true },

    // Wooden pushcarts (thelas) & weathered charpai cots
    { sprite: 'prop_thela', x: 695, y: 125, w: 96, h: 64, angle: -0.08, solid: true },
    { sprite: 'prop_thela', x: 1075, y: 1125, w: 96, h: 64, angle: 0.06, solid: true },
    { sprite: 'prop_charpai', x: 345, y: 125, w: 90, h: 52, angle: 0.05, solid: true },
    { sprite: 'prop_charpai', x: 1475, y: 1140, w: 90, h: 52, angle: -0.07, solid: true }
  ],

  trees: [
    { x: 110, y: 115, trunkRadius: 20, canopyRadius: 64 },
    { x: 1810, y: 115, trunkRadius: 20, canopyRadius: 64 },
    { x: 110, y: 1165, trunkRadius: 20, canopyRadius: 64 },
    { x: 1810, y: 1165, trunkRadius: 20, canopyRadius: 64 },
    { x: 750, y: 115, trunkRadius: 18, canopyRadius: 56 },
    { x: 1170, y: 115, trunkRadius: 18, canopyRadius: 56 },
    { x: 750, y: 1165, trunkRadius: 18, canopyRadius: 56 },
    { x: 1170, y: 1165, trunkRadius: 18, canopyRadius: 56 },
    { x: 115, y: 430, trunkRadius: 17, canopyRadius: 52 },
    { x: 1805, y: 430, trunkRadius: 17, canopyRadius: 52 },
    { x: 115, y: 850, trunkRadius: 17, canopyRadius: 52 },
    { x: 1805, y: 850, trunkRadius: 17, canopyRadius: 52 }
  ],

  bushes: [
    { x: 390, y: 785, radius: 22 },
    { x: 1530, y: 505, radius: 22 },
    { x: 1530, y: 775, radius: 22 },
    { x: 1095, y: 385, radius: 20 }
  ],

  // Rural Garden Plots (Kyari flower beds) nestled into earthy/grassy market borders & planters
  flowers: [
    { x: 295, y: 335 },
    { x: 645, y: 325 },
    { x: 1275, y: 295 },
    { x: 1625, y: 335 },
    { x: 265, y: 640 },
    { x: 765, y: 640 },
    { x: 1155, y: 640 },
    { x: 1620, y: 640 },
    { x: 295, y: 945 },
    { x: 645, y: 955 },
    { x: 1275, y: 955 },
    { x: 1625, y: 945 }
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
  ],

  // Phalwala Fruit Vendors stationed cleanly alongside fruit sheds and thela pushcarts
  fruitVendorSpawns: [
    { x: 545, y: 185 },
    { x: 1418, y: 805 },
    { x: 695, y: 182 }
  ],

  // Bazaar iron street lamps that automatically illuminate at dusk & night
  streetLights: [
    { x: 405, y: 545, radius: 10 },
    { x: 405, y: 735, radius: 10 },
    { x: 715, y: 455, radius: 10 },
    { x: 1175, y: 450, radius: 10 },
    { x: 720, y: 835, radius: 10 },
    { x: 1195, y: 745, radius: 10 },
    { x: 1545, y: 550, radius: 10 },
    { x: 1545, y: 732, radius: 10 }
  ],

  // Power-up spawn intersections
  powerUpSpawns: [
    { x: 960, y: 640 },
    { x: 540, y: 640 },
    { x: 1380, y: 640 },
    { x: 960, y: 310 },
    { x: 960, y: 970 }
  ]
};
