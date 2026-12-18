# Patch Notes

## V1.1 — Bazaar Threats, Field Guide & Rush Mode

### New Features
- **Field Guide (`GUIDE` on Main Menu)**: Added a dedicated timber-and-parchment Field Guide explaining the core objective, all bazaar threats (Bee Catchers, Dadaji, Phalwala Fruit Cart, Market Hounds), Banyan Tree stealth, power-ups, Bazaar Rush, and the Day/Night cycle.
- **Panic Threshold & Hound Hunt Stealth Mode**:
  - Added a live **PANIC** bar (`0%–100%`) to the top HUD fueled by stinging shoppers and chain-reaction panics.
  - Reaching `100%` triggers **HOUND HUNT**: the camera zooms in (`1.38x`) for tighter tension and catchers unleash two **Market Hounds** (`Dog.js`) that track your wing buzz radius (`dashed ring`).
  - Hover slowly or stop under any green **Banyan Tree Canopy** (`HIDDEN`) to silence wing buzz, drain Panic rapidly, and evade the hounds for a `+250` **HOUNDS EVADED!** bonus. Hound lunges stun you briefly (`0.7s`) and alert nearby catchers.
- **Phalwala Fruit Vendor**:
  - Stationary **Phalwala** vendors now guard fruit carts (`3` bazaar locations). When shoppers panic out of a vendor's watch radius, he becomes agitated (`10s`) and pelts spinning **mangoes, oranges, and pomegranates** when you buzz nearby. Direct hits splat juice and stun (`0.5s`).
- **Bazaar Rush (`01:30` Survival Chaos Mode)**:
  - Surviving **90 seconds** triggers **BAZAAR RUSH**: shopper density climbs to `34`, up to `6` Catchers patrol at `1.12x` speed, max Chaos multiplier expands from `8x` to `12x` with a longer combo window (`4.6s`), and all earned points receive a `1.5x` Rush multiplier.
- **Collectible Power-ups (`PowerUpSystem`)**:
  - **Royal Honey Drop**: Boosts flight speed (`+35%`) and grants free unlimited Sting Dashes for `5.5s`.
  - **Neem Leaf Charm**: Drops Panic by `-35%` immediately and silences wing buzz for `6.5s`.
- **Day / Night Cycle (`DayNightSystem`)**:
  - Smooth `120s` bazaar cycle (**Morning → Sunset → Night → Dawn**) with warm radial lantern cutouts illuminating the Bee, Chai Tapri, and Market Stalls during Sunset and Nightfall.

### Visuals, Audio & Balance
- Added new hand-crafted `64x64` pixel-art spritesheets (upscaled `4x` crisp nearest-neighbor): `dogs.png`, `fruit_vendor.png`, and `v1_1_items.png`.
- Cleaned up `Market.js` ground rendering by removing noisy checkerboard speckling for clearer visual separation between props, crowds, hazards, and projectiles.
- Added Web Audio synthesized sound effects for hound whistles/barks, fruit throws/splats, power-up pickups, and Bazaar Rush fanfare.

---

## V1.0 — Initial Release ("Buzzar: A Buzzing Bazaar")
- Core fixed-timestep HTML5 Canvas 2D arcade survival game in a handcrafted Indian rural marketplace (`2000 x 1400`).
- Auto-sting on shopper contact + directional **Space** Sting Dash (up to 3 charges) + **Kyari** flower beds for full 3-charge refills.
- **Chai Tapri** interactive tea spill puddles that slip rushing shoppers and pursuing catchers.
- NPC cast: Regular shoppers, Sprinters, Heavy shoppers, Lady shoppers with shopping bags, **Dadaji** with newspaper counter-swat, and **Regular / Inspector Catchers** with telegraphed windups.
- Timber-and-parchment pixel-art UI theme, `localStorage` persistence for Best Score / Top Chaos / Runs / Audio settings, and Web Audio procedural soundtrack + SFX.
