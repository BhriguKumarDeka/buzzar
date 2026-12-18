/**
 * Synchronizes audio settings controls across Main Menu and Pause screens
 * using custom styled toggle chips (no native browser blue checkboxes).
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
    this.trackButtons = Array.from(document.querySelectorAll('.track-choice-btn'));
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
    for (const btn of this.trackButtons) {
      btn.addEventListener('click', () => {
        const track = btn.dataset.track === 'upbeat' ? 'upbeat' : 'classic';
        handler?.({ musicTrack: track });
      });
    }
  }

  sync(settings) {
    for (const el of this.volumeInputs) el.value = String(settings.masterVolume);
    for (const el of this.sfxInputs) {
      el.checked = Boolean(settings.sfxEnabled);
      this.syncChipUI(el, settings.sfxEnabled);
    }
    for (const el of this.musicInputs) {
      el.checked = Boolean(settings.musicEnabled);
      this.syncChipUI(el, settings.musicEnabled);
    }
    const activeTrack = settings.musicTrack === 'upbeat' ? 'upbeat' : 'classic';
    for (const btn of this.trackButtons) {
      btn.classList.toggle('is-active', btn.dataset.track === activeTrack);
    }
  }

  syncChipUI(inputEl, isOn) {
    const chip = inputEl.closest('.toggle-chip');
    if (!chip) return;
    chip.classList.toggle('is-on', Boolean(isOn));
    const badge = chip.querySelector('.toggle-state');
    if (badge) {
      badge.textContent = isOn ? 'ON' : 'OFF';
    }
  }
}
