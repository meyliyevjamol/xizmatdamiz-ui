"use client";

/**
 * Tiny generative music engine (Web Audio). Each track is a looped, soft arrangement:
 * a melody voice, a pad and an echo bus. Keeps total volume low — it's background music.
 */
type Voice = "box" | "flute" | "piano" | "pluck";
type Track = { bpm: number; voice: Voice; scale: number[]; root: number; melody: (number | null)[]; chords: number[][]; drum?: boolean };

const TRACKS: Record<string, Track> = {
  // degrees index into `scale`; null = rest. 16 steps per bar, 4 bars.
  nafis: {
    bpm: 76, voice: "box", root: 72, scale: [0, 2, 4, 7, 9, 12, 14, 16],
    melody: [4, null, 2, null, 3, null, 2, 1, 0, null, 1, null, 2, null, null, null, 4, null, 5, null, 4, null, 3, 2, 1, null, 2, null, 0, null, null, null],
    chords: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]],
  },
  bahor: {
    bpm: 84, voice: "flute", root: 69, scale: [0, 2, 3, 5, 7, 8, 10, 12],
    melody: [0, null, 2, 3, 4, null, 3, 2, 3, null, null, null, 2, 1, 0, null, 4, null, 5, 4, 3, null, 2, null, 1, null, 2, 3, 0, null, null, null],
    chords: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -2, 2]],
  },
  kecha: {
    bpm: 66, voice: "piano", root: 64, scale: [0, 2, 4, 5, 7, 9, 11, 12],
    melody: [4, null, null, 3, 2, null, null, null, 3, null, 2, null, 1, null, null, null, 2, null, null, 1, 0, null, null, null, 1, null, 2, null, 0, null, null, null],
    chords: [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 5]],
  },
  sharq: {
    bpm: 92, voice: "pluck", root: 67, scale: [0, 1, 4, 5, 7, 8, 10, 12],
    melody: [0, 1, 2, null, 3, null, 2, 1, 2, null, null, null, 1, 0, null, null, 4, null, 3, 2, 3, null, 2, 1, 0, null, 1, null, 0, null, null, null],
    chords: [[0, 4, 7], [1, 5, 8], [0, 4, 7], [-2, 1, 5]],
    drum: true,
  },
};

const freq = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export type MusicPlayer = { stop: () => void };

export function playMusic(trackId: string, volume = 0.5): MusicPlayer | null {
  const t = TRACKS[trackId];
  const AC = typeof window !== "undefined" ? window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext : undefined;
  if (!t || !AC) return null;
  const ctx = new AC();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.gain.linearRampToValueAtTime(0.22 * volume, ctx.currentTime + 2);
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp).connect(ctx.destination);
  // echo bus
  const delay = ctx.createDelay(1);
  delay.delayTime.value = (60 / t.bpm) * 0.75;
  const fb = ctx.createGain();
  fb.gain.value = 0.32;
  const wet = ctx.createGain();
  wet.gain.value = 0.35;
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 2400;
  delay.connect(fb).connect(lp).connect(delay);
  delay.connect(wet).connect(master);

  const step = 60 / t.bpm / 4;
  const bar = step * 16;

  function note(midi: number, at: number, dur: number, voice: Voice, gain: number) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    o.frequency.value = freq(midi);
    if (voice === "box") { o.type = "triangle"; f.frequency.value = 5000; }
    if (voice === "flute") { o.type = "sine"; f.frequency.value = 3000; }
    if (voice === "piano") { o.type = "triangle"; f.frequency.value = 1800; }
    if (voice === "pluck") { o.type = "sawtooth"; f.frequency.setValueAtTime(3200, at); f.frequency.exponentialRampToValueAtTime(500, at + 0.25); }
    const atk = voice === "flute" ? 0.08 : 0.005;
    const rel = voice === "box" ? 1.4 : voice === "piano" ? 1.8 : voice === "pluck" ? 0.5 : dur;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(gain, at + atk);
    g.gain.exponentialRampToValueAtTime(0.0008, at + atk + rel);
    if (voice === "flute") {
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = 5;
      lg.gain.value = 3;
      lfo.connect(lg).connect(o.frequency);
      lfo.start(at);
      lfo.stop(at + atk + rel + 0.1);
    }
    o.connect(f).connect(g);
    g.connect(master);
    g.connect(delay);
    o.start(at);
    o.stop(at + atk + rel + 0.1);
  }

  function pad(midis: number[], at: number, dur: number) {
    for (const m of midis) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = freq(m);
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(0.05, at + dur * 0.3);
      g.gain.linearRampToValueAtTime(0, at + dur);
      o.connect(g).connect(master);
      o.start(at);
      o.stop(at + dur + 0.05);
    }
  }

  function drum(at: number, low: boolean) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(low ? 110 : 220, at);
    o.frequency.exponentialRampToValueAtTime(low ? 55 : 140, at + 0.15);
    g.gain.setValueAtTime(low ? 0.35 : 0.15, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.25);
    o.connect(g).connect(master);
    o.start(at);
    o.stop(at + 0.3);
  }

  let next = ctx.currentTime + 0.1;
  let barIdx = 0;
  const schedule = () => {
    while (next < ctx.currentTime + 1.5) {
      const b = barIdx % 4;
      const chord = t.chords[b].map((c) => t.root - 12 + c);
      pad(chord, next, bar);
      for (let s = 0; s < 16; s++) {
        const deg = t.melody[(b % 2) * 16 + s];
        const at = next + s * step;
        if (deg !== null && deg !== undefined) note(t.root + t.scale[deg % t.scale.length], at, step * 2, t.voice, t.voice === "pluck" ? 0.12 : 0.16);
        if (t.drum && (s === 0 || s === 6 || s === 8 || s === 11)) drum(at, s === 0 || s === 8);
      }
      next += bar;
      barIdx++;
    }
  };
  schedule();
  const timer = window.setInterval(schedule, 400);
  return {
    stop() {
      window.clearInterval(timer);
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
      window.setTimeout(() => void ctx.close(), 500);
    },
  };
}
