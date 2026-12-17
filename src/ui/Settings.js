/**
 * Synchronizes audio settings controls across Main Menu and Pause screens.
 */
export class Settings {
  constructor() {
    this.volumeInputs = [
      document.getElementById('menu-volume'),
      document.getElementById('pause-volume')
    ];
    this.sfxInputs = [
      document.getElementById('menu-sfx'),
      document.getElementById('pause-sfx')
    ];
    this.musicInputs = [
      document.getElementById('menu-music'),
      document.getElementById('pause-music')
    ];
  }

  onChange(handler) {
    for (const el of this.volumeInputs) {
      el.addEventListener('input', (e) => {
        handler?.({ masterVolume: parseFloat(e.target.value) });
      });
    }
    for (const el of this.sfxInputs) {
      el.addEventListener('change', (e) => {
        handler?.({ sfxEnabled: e.target.checked });
      });
    }
    for (const el of this.musicInputs) {
      el.addEventListener('change', (e) => {
        handler?.({ musicEnabled: e.target.checked });
      });
    }
  }

  sync(settings) {
    for (const el of this.volumeInputs) el.value = String(settings.masterVolume);
    for (const el of this.sfxInputs) el.checked = Boolean(settings.sfxEnabled);
    for (const el of this.musicInputs) el.checked = Boolean(settings.musicEnabled);
  }
}
