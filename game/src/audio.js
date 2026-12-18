// audio.js — tiny WebAudio synth: footsteps you can locate, a pebble tick,
// the sluice crank ratchet, an alarm swell. No audio files, no network.

let ctx = null;
function ensure() {
  if (!ctx && typeof AudioContext !== "undefined") ctx = new AudioContext();
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, seconds, type, gain, slideTo) {
  const ac = ensure();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + seconds);
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + seconds);
  osc.connect(amp).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + seconds);
}

export const sound = {
  step: (gravel) => tone(gravel ? 190 : 120, 0.07, "triangle", gravel ? 0.05 : 0.02),
  pebble: () => tone(880, 0.12, "sine", 0.06, 520),
  pearl: () => tone(1320, 0.18, "sine", 0.05, 1760),
  crank: () => tone(240, 0.09, "square", 0.025, 180),
  gate: () => tone(90, 0.7, "sawtooth", 0.05, 55),
  alarm: () => tone(620, 0.4, "sawtooth", 0.04, 930),
  caught: () => tone(392, 0.8, "sawtooth", 0.06, 98),
  win: () => { tone(659, 0.25, "sine", 0.05); setTimeout(() => tone(988, 0.4, "sine", 0.05), 140); },
};
