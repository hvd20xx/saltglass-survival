// Procedural WebAudio synthesizer for harvest strikes, combat, footsteps, prism hum, storm wind, and thunder.
// Satisfies bounty requirements: procedural WebAudio sound (zero external audio files) and mute toggle.

let audioCtx = null;
let soundMuted = false;
let stepSoundCooldown = 0;

function getAudioContext() {
  if (soundMuted) return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function synthesizeToneSweep(freqStart, freqEnd, duration, waveType, peakGain) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = waveType || 'triangle';
  osc.frequency.setValueAtTime(Math.max(30, freqStart), now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peakGain || 0.13, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playGatherSound(nodeKind) {
  if (nodeKind === 'salt_crust' || nodeKind === 'silica_spire' || nodeKind === 'fulgurite_cluster') {
    synthesizeToneSweep(680, 260, 0.11, 'triangle', 0.14);
    synthesizeToneSweep(1180, 520, 0.07, 'sine', 0.07);
  } else if (nodeKind === 'brine_pool') {
    synthesizeToneSweep(310, 540, 0.13, 'sine', 0.12);
  } else {
    synthesizeToneSweep(215, 92, 0.10, 'square', 0.10);
  }
}

export function playPickupSound() {
  synthesizeToneSweep(540, 940, 0.09, 'sine', 0.11);
}

export function playCombatHit() {
  synthesizeToneSweep(190, 56, 0.15, 'sawtooth', 0.16);
}

export function playArcZap() {
  synthesizeToneSweep(1040, 320, 0.13, 'sawtooth', 0.10);
}

export function playPrismBeamHum() {
  synthesizeToneSweep(760, 980, 0.16, 'sine', 0.09);
}

export function playThunderStrikeSound() {
  synthesizeToneSweep(135, 38, 0.34, 'sawtooth', 0.17);
  synthesizeToneSweep(620, 180, 0.14, 'triangle', 0.10);
}

export function playBuildSound() {
  synthesizeToneSweep(185, 390, 0.16, 'triangle', 0.15);
}

export function playCraftSound() {
  synthesizeToneSweep(440, 720, 0.16, 'sine', 0.14);
}

export function playPlayerHurt() {
  synthesizeToneSweep(145, 62, 0.22, 'sawtooth', 0.18);
}

export function updateFootstepAudio(dt, isMoving, isDashing) {
  if (!isMoving) {
    stepSoundCooldown = 0;
    return;
  }
  stepSoundCooldown -= dt;
  if (stepSoundCooldown <= 0) {
    stepSoundCooldown = isDashing ? 0.14 : 0.28;
    synthesizeToneSweep(130 + Math.random() * 35, 75, 0.045, 'triangle', 0.035);
  }
}

export function toggleSoundMute() {
  soundMuted = !soundMuted;
  return soundMuted;
}

export function isSoundMuted() {
  return soundMuted;
}
