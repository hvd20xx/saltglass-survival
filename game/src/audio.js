// Procedural WebAudio API sound synthesizer with mute toggle and zero external audio files.
// Satisfies bounty requirements: procedural WebAudio sound (no files) and sound toggle.

(function initSaltglassAudio(global) {
  const SG = (global.SG = global.SG || {});

  let audioCtx = null;
  let muted = false;

  function ensureAudioContext() {
    if (muted) return null;
    if (!audioCtx) {
      const Ctx = global.AudioContext || global.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freqStart, freqEnd, duration, type, gainPeak) {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak || 0.14, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playGatherSound(kind) {
    if (kind === 'salt_crust' || kind === 'silica_spire') {
      playTone(540, 220, 0.11, 'triangle', 0.14);
    } else if (kind === 'brine_pool') {
      playTone(320, 480, 0.12, 'sine', 0.12);
    } else {
      playTone(210, 95, 0.10, 'square', 0.10);
    }
  }

  function playPickupSound() {
    playTone(520, 880, 0.09, 'sine', 0.11);
  }

  function playCombatHit() {
    playTone(170, 58, 0.14, 'sawtooth', 0.16);
  }

  function playArcZap() {
    playTone(960, 310, 0.13, 'sawtooth', 0.11);
  }

  function playBuildSound() {
    playTone(180, 360, 0.16, 'triangle', 0.15);
  }

  function playCraftSound() {
    playTone(440, 660, 0.16, 'sine', 0.14);
  }

  function playPlayerHurt() {
    playTone(140, 65, 0.22, 'sawtooth', 0.18);
  }

  function toggleSoundMute() {
    muted = !muted;
    return muted;
  }

  function isSoundMuted() {
    return muted;
  }

  SG.AUDIO = {
    playGatherSound,
    playPickupSound,
    playCombatHit,
    playArcZap,
    playBuildSound,
    playCraftSound,
    playPlayerHurt,
    toggleSoundMute,
    isSoundMuted,
  };
})(window);
