# Patch Notes

## V1.1.1 — Guide Redesign, Intro Slideshow Fixes & Stealth Timer

### Improvements & Fixes
- **Tabbed Field Guide & Overflow Fix**: Replaced the cramped scrollable wall with 3 crisp tabbed pages (`HOW TO PLAY`, `THREATS`, `ITEMS & NIGHT`), simplified wording, character sprites, and matched safe wooden frame padding so cards never overlap the frame.
- **Intro Comic Slideshow Fix**: Pre-mounted all 4 story slides (`opacity` toggle) with keyboard key-repeat guards and button blur handling to eliminate frame glitches when pressing **Prev** or mashing **Next**.
- **Anti-Camp Tree Stealth Limit**: Hiding calmly under Banyan Trees is now capped at `4.5s` (`HIDE 4s` countdown on HUD). Staying too long triggers **EXPOSED!** (`4.0s`), locks out tree stealth, and sends the nearest Swatter rushing directly at you (`FOUND YOU!`).
- **Balance & Audio Polish**: Extended the full Day/Night cycle to `210s` (`100s+` Night), set Chai Tapri brew cooldown to `15s`, made Market Hounds faster & lethal on hit with periodic barking, made Phalwala Fruit Vendors and Catchers stingable for points, added a classic alert tune when new Catchers enter, and added a pixel-art bee `favicon.png`.

---

## V1.1 — Bazaar Threats, Origin Story, Night Lamps & Field Guide

### New Features
- **Origin Story Comic Slideshow (`STORY` & First Launch)**: Added an interactive 4-panel pixel-art origin comic introducing Aarav, the Catchers' invasion of the bazaar, and the creation of the remote-controlled **Buzzar Bee**. Plays automatically on first visit and can be replayed anytime via the **STORY** button on the Main Menu.
- **Field Guide (`GUIDE` on Main Menu)**: Added a scrollable timber-and-parchment Field Guide featuring character & prop pixel-art portraits (`Bee`, `Shoppers`, `Dadaji`, `Catchers`, `Phalwala`, `Market Hounds`, `Banyan Tree`, `Chai Tapri`, `Street Lamp`, `Royal Honey`, `Neem Charm`) without overflowing the frame.
- **Secondary Upbeat Music Track (`CLASSIC` / `UPBEAT`)**: Added a Music Track selector in **Audio Settings** (Main Menu & Pause) letting players toggle between the original procedural **Classic Bazaar** loop and the new festive **Upbeat Bazaar** track (`bazaar_upbeat.mp3`).
- **Night Bazaar Street Lamps & Darker Nightfall**: Added 8 iron **Street Lamps** along bazaar crossroads that illuminate automatically at dusk/night, paired with deeper night darkness (`0.78`) outside warm lamp pools for added nighttime tension and difficulty.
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
