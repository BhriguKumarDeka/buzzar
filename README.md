# Buzzar: A Buzzing Bazaar

A fast-paced 2D top-down Indian bazaar arcade survival game built with **Vite**, **Vanilla JavaScript (ES Modules)**, **HTML5 Canvas 2D**, and the **Web Audio API**.

## Screenshots

| Main Menu | Field Guide |
| :---: | :---: |
| ![Buzzar Main Menu](docs/screenshots/main_menu.png) | ![Buzzar Field Guide](docs/screenshots/field_guide.png) |

| Bazaar Gameplay (Sunset Lighting & Chai Spill) |
| :---: |
| ![Buzzar Gameplay Sunset](docs/screenshots/gameplay_sunset.png) |

## Gameplay & V1.1 Features

Play as a mischievous honeybee causing mayhem in a lively rural Indian bazaar:
- **Bump Shoppers** to automatically sting them, spark chain-reaction panic waves, and trigger bazaar reactions.
- **Sting Dash (`Space` / `Shift`)** in your movement direction to slice through multiple shoppers along your path.
- **Collect Nectar** from blooming brick-bordered garden plots (*kyaris*) around the bazaar to replenish all 3 dash charges.
- **Spill the Chai Tapri** by flying or dashing into it to create a slippery chai puddle that disrupts shoppers and Bee Catchers.
- **Bazaar Threats**:
  - **Bee Catchers**: Swatters & Inspectors patrol the market and telegraph net swipes with red warning rings.
  - **Dadaji**: Slow elderly shopper carrying a rolled newspaper who counter-swats when stung, briefly stunning you.
  - **Phalwala (Fruit Vendor)**: Guards his fruit cart; when shoppers panic out of his radius, he gets agitated and flings mangoes, oranges, and pomegranates if you buzz nearby.
  - **Panic Threshold & Market Hounds**: Filling the **PANIC** meter to `100%` triggers **Hound Hunt** — the camera zooms in (`1.38x`) and two Market Hounds hunt your wing buzz ring. Hover quietly under a green **Banyan Tree Canopy** (`HIDDEN`) to silence your wings and drain Panic cleanly!
- **Power-ups**:
  - **Royal Honey Drop**: Boosts flight speed and grants free unlimited dashes for `5.5s`.
  - **Neem Leaf Charm**: Drops Panic by `35%` and silences wing buzz for `6.5s`.
- **Bazaar Rush (`01:30`)**: Survive `90` seconds to enter high-risk Chaos Mode with denser crowds, faster catchers, up to `12x` Chaos multiplier, and `1.5x` points.
- **Origin Story Slideshow (`STORY`)**: 4-panel pixel-art intro telling how Aarav built the Buzzar Bee to keep real honeybees safe.
- **Field Guide (`GUIDE`)**: Character portraits and breakdowns of every threat, ally, power-up, and prop.
- **Dual Music Tracks**: Switch anytime between **Classic** (procedural sitar/marimba) and **Upbeat** (`bazaar_upbeat.mp3`) in Audio Settings.
- **Day / Night Cycle & Street Lamps**: Smooth `120s` progression through Morning, Sunset, deep Nightfall (`0.78` darkness), and Dawn with 8 iron street lamps that light up road corridors alongside Chai Tapri and Bee glow pools.

For detailed release updates, see [PATCH_NOTES.md](PATCH_NOTES.md).

## Controls

| Key | Action |
| --- | --- |
| `W A S D` / `Arrow Keys` | Fly & bump shoppers to sting |
| `Space` / `Shift` | Directional Sting Dash (3 charges) |
| `Esc` / `P` | Pause / Resume (or close Field Guide) |

Touch joystick and dash controls are automatically enabled on touch-capable screens.

## Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## License

Licensed under the [MIT License](LICENSE).
