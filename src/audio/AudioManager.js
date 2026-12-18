/**
 * Web Audio API synthesizer for all gameplay SFX, subtle bee buzz, and optional market music.
 */
export class AudioManager {
  constructor(storage) {
    this.storage = storage;
    this.settings = storage.getAudioSettings();
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.noiseBuffer = null;

    this.buzzOsc = null;
    this.buzzGain = null;
    this.musicTimer = null;
    this.musicStep = 0;
    this.upbeatEl = null;
    this.upbeatSource = null;
    this.isPlayingMusic = false;
    this.musicPaused = false;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();

      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this.createNoiseBuffer(0.6);
      this.initBuzzNode();
      this.applySettings();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  createNoiseBuffer(seconds) {
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  initBuzzNode() {
    this.buzzOsc = this.ctx.createOscillator();
    this.buzzOsc.type = 'sawtooth';
    this.buzzOsc.frequency.value = 165;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 2.2;

    this.buzzGain = this.ctx.createGain();
    this.buzzGain.gain.value = 0;

    this.buzzOsc.connect(filter);
    filter.connect(this.buzzGain);
    this.buzzGain.connect(this.sfxGain);
    this.buzzOsc.start();
  }

  applySettings() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.settings.masterVolume, now, 0.02);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxEnabled ? 1 : 0, now, 0.02);
    this.musicGain.gain.setTargetAtTime(
      this.settings.musicEnabled && !this.musicPaused ? 0.24 : 0,
      now,
      0.04
    );
  }

  updateSettings(partial) {
    const prevTrack = this.settings.musicTrack || 'classic';
    this.settings = { ...this.settings, ...partial };
    this.storage.setAudioSettings(this.settings);
    this.applySettings();

    const nextTrack = this.settings.musicTrack || 'classic';
    if (this.isPlayingMusic && nextTrack !== prevTrack) {
      this.restartActiveTrack();
    }
  }

  getSettings() {
    return { ...this.settings };
  }

  setMusicPaused(paused) {
    this.musicPaused = paused;
    this.applySettings();
    if (this.upbeatEl) {
      if (paused || !this.isPlayingMusic || (this.settings.musicTrack || 'classic') !== 'upbeat') {
        this.upbeatEl.pause();
      } else if (this.settings.musicEnabled) {
        this.upbeatEl.play().catch(() => {});
      }
    }
  }

  initUpbeatTrack() {
    if (this.upbeatEl) return;
    const el = new Audio('./assets/audio/bazaar_upbeat.mp3');
    el.loop = true;
    el.preload = 'auto';
    el.crossOrigin = 'anonymous';
    try {
      this.upbeatSource = this.ctx.createMediaElementSource(el);
      this.upbeatSource.connect(this.musicGain);
    } catch {
      // Fallback if Web Audio element routing fails
      el.volume = Math.max(0, Math.min(1, (this.settings.masterVolume || 0.7) * 0.45));
    }
    this.upbeatEl = el;
  }

  restartActiveTrack() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.upbeatEl) {
      this.upbeatEl.pause();
    }
    this.isPlayingMusic = false;
    this.startMusic();
  }

  setBuzzLevel(speedRatio, active) {
    if (!this.ctx || !this.buzzGain) return;
    const now = this.ctx.currentTime;
    const targetGain = active && this.settings.sfxEnabled ? 0.015 + speedRatio * 0.022 : 0;
    const targetFreq = 148 + speedRatio * 68;
    this.buzzGain.gain.setTargetAtTime(targetGain, now, 0.05);
    this.buzzOsc.frequency.setTargetAtTime(targetFreq, now, 0.05);
  }

  startMusic() {
    if (!this.unlock()) return;
    this.setMusicPaused(false);
    if (this.isPlayingMusic) return;
    this.isPlayingMusic = true;

    const track = this.settings.musicTrack || 'classic';
    if (track === 'upbeat') {
      this.initUpbeatTrack();
      if (this.upbeatEl && this.settings.musicEnabled && !this.musicPaused) {
        this.upbeatEl.currentTime = 0;
        this.upbeatEl.play().catch(() => {});
      }
      return;
    }

    // Playful Indian pentatonic / raga-inspired sitar-marimba groove
    const melody = [523.25, 587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33];
    const bass = [130.81, 130.81, 196.0, 130.81, 174.61, 174.61, 196.0, 130.81];

    const playBeat = () => {
      if (!this.isPlayingMusic || !this.ctx || this.musicPaused) return;
      if (this.settings.musicEnabled && this.ctx.state === 'running') {
        const now = this.ctx.currentTime;
        const idx = this.musicStep % melody.length;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(melody[idx], now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.11, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(gain);
        gain.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.24);

        if (this.musicStep % 2 === 0) {
          const bOsc = this.ctx.createOscillator();
          const bGain = this.ctx.createGain();
          bOsc.type = 'sine';
          bOsc.frequency.setValueAtTime(bass[idx], now);
          bGain.gain.setValueAtTime(0.001, now);
          bGain.gain.linearRampToValueAtTime(0.16, now + 0.015);
          bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
          bOsc.connect(bGain);
          bGain.connect(this.musicGain);
          bOsc.start(now);
          bOsc.stop(now + 0.36);
        }
      }
      this.musicStep += 1;
    };

    this.musicTimer = setInterval(playBeat, 230);
  }

  stopMusic() {
    this.isPlayingMusic = false;
    this.musicPaused = false;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.upbeatEl) {
      this.upbeatEl.pause();
      this.upbeatEl.currentTime = 0;
    }
  }

  playTone(freqStart, freqEnd, duration, type = 'sine', volume = 0.22, delay = 0) {
    if (!this.unlock() || !this.settings.sfxEnabled) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playNoiseBurst(duration, filterFreq, volume = 0.2, filterType = 'bandpass') {
    if (!this.unlock() || !this.settings.sfxEnabled || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  playSting(hit = false, combo = 1) {
    const base = Math.min(1100, 460 + combo * 52);
    this.playTone(base, base * 1.6, 0.1, 'triangle', 0.2);
    if (hit) {
      this.playTone(base * 1.15, base * 1.9, 0.12, 'square', 0.12, 0.02);
    }
  }

  playDash() {
    this.playNoiseBurst(0.18, 1200, 0.24, 'bandpass');
    this.playTone(340, 820, 0.14, 'sawtooth', 0.14);
  }

  playDashHit(comboCount = 1) {
    const pitchBoost = Math.min(comboCount, 10) * 45;
    this.playTone(460 + pitchBoost, 960 + pitchBoost, 0.14, 'triangle', 0.26);
    this.playTone(690 + pitchBoost, 1180 + pitchBoost, 0.12, 'sine', 0.18, 0.03);
  }

  playShopperReaction() {
    const base = 480 + Math.random() * 140;
    this.playTone(base, base * 1.45, 0.11, 'sine', 0.16);
  }

  playShopperPanic() {
    const base = 620 + Math.random() * 180;
    this.playTone(base, base * 0.78, 0.14, 'triangle', 0.12);
  }

  playNectarCollect() {
    this.playTone(587.33, 587.33, 0.1, 'sine', 0.2, 0);
    this.playTone(739.99, 739.99, 0.1, 'sine', 0.2, 0.055);
    this.playTone(880.0, 1174.66, 0.18, 'sine', 0.24, 0.11);
  }

  playCatcherDetect() {
    this.playTone(440, 587, 0.09, 'square', 0.11, 0);
    this.playTone(587, 740, 0.11, 'square', 0.11, 0.08);
  }

  playNetSwipe() {
    this.playNoiseBurst(0.16, 680, 0.28, 'lowpass');
    this.playTone(260, 120, 0.14, 'sawtooth', 0.14);
  }

  playTeaSpill() {
    this.playNoiseBurst(0.28, 1600, 0.26, 'bandpass');
    this.playTone(980, 460, 0.18, 'sine', 0.18);
    this.playTone(1320, 720, 0.14, 'triangle', 0.14, 0.04);
  }

  playStun() {
    this.playTone(300, 140, 0.25, 'sawtooth', 0.22);
    this.playTone(220, 110, 0.25, 'square', 0.14, 0.05);
  }

  playCaught() {
    this.setBuzzLevel(0, false);
    this.playTone(440, 220, 0.24, 'sawtooth', 0.24, 0);
    this.playTone(330, 130, 0.34, 'sawtooth', 0.24, 0.16);
  }

  playDogBark() {
    this.playTone(215, 120, 0.11, 'sawtooth', 0.25, 0);
    this.playNoiseBurst(0.08, 920, 0.19, 'bandpass');
    this.playTone(275, 140, 0.1, 'sawtooth', 0.22, 0.11);
  }

  playNewCatcherTune() {
    // Classic playful warning sting when a fresh netter enters the bazaar
    this.playTone(329.63, 329.63, 0.1, 'triangle', 0.2, 0);
    this.playTone(392.0, 392.0, 0.1, 'triangle', 0.2, 0.09);
    this.playTone(466.16, 466.16, 0.11, 'sawtooth', 0.16, 0.18);
    this.playTone(659.25, 622.25, 0.24, 'triangle', 0.22, 0.28);
  }

  playHoundWhistle() {
    this.playTone(1180, 1520, 0.14, 'sine', 0.18, 0);
    this.playTone(1520, 1280, 0.18, 'triangle', 0.16, 0.11);
  }

  playFruitThrow() {
    this.playNoiseBurst(0.11, 1450, 0.16, 'bandpass');
    this.playTone(540, 290, 0.11, 'sine', 0.14);
  }

  playFruitSplat() {
    this.playNoiseBurst(0.18, 720, 0.25, 'lowpass');
    this.playTone(210, 95, 0.16, 'triangle', 0.2);
  }

  playPowerUp() {
    this.playTone(523.25, 659.25, 0.1, 'sine', 0.2, 0);
    this.playTone(659.25, 783.99, 0.1, 'sine', 0.2, 0.06);
    this.playTone(783.99, 1046.5, 0.2, 'triangle', 0.24, 0.12);
  }

  playRushFanfare() {
    this.playTone(440, 440, 0.11, 'triangle', 0.22, 0);
    this.playTone(554.37, 554.37, 0.11, 'triangle', 0.22, 0.08);
    this.playTone(659.25, 880, 0.28, 'sawtooth', 0.18, 0.16);
  }

  playUiClick() {
    this.playTone(640, 860, 0.06, 'sine', 0.14);
  }
}
