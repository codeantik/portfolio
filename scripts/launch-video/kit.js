// Sound for the launch film: loads the narration and renders the score, offline and deterministic.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** The narration in voice.json, decoded: [{ id, at, text, words, buffer, seconds }]. `room` is how much hall a line gets, 0–1. */
export async function loadVoice() {
  const [{ lines }, words] = await Promise.all(["voice.json", "words.json"].map(async (f) => (await fetch(f)).json())), ctx = new OfflineAudioContext(1, 1, 48000);
  return Promise.all(lines.map(async (l) => { const buffer = await ctx.decodeAudioData(await (await fetch(`voice/${l.id}.wav`)).arrayBuffer()); return { ...l, words: words[l.id], buffer, seconds: buffer.duration }; }));
}

/** Offline synth. `write(s)` schedules the score under the voice; returns a 16-bit stereo WAV as base64. */
export async function renderScore({ seconds, voice, gain }, write) {
  const rate = 48000, ctx = new OfflineAudioContext(2, seconds * rate, rate);
  const node = (type, props = {}, ...to) => { const n = ctx[`create${type}`](); for (const [k, v] of Object.entries(props)) { if (n[k] instanceof AudioParam) n[k].value = v; else n[k] = v; } for (const d of to) n.connect(d); return n; };
  const drive = (amount) => { const c = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1; c[i] = Math.tanh(x * amount) / Math.tanh(amount); } return c; };
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;

  // voice ───────┐
  // drums ─ glue ─┴─ limiter ─ out.  `bed` (everything but the voice) dips under speech; `pump` (bass, chords) dips under the kick.
  const out = node("Gain", {}, ctx.destination); out.gain.setValueAtTime(1, seconds - 0.9); out.gain.linearRampToValueAtTime(0, seconds - 0.02);
  const limiter = node("DynamicsCompressor", { threshold: -4, knee: 0, ratio: 20, attack: 0.001, release: 0.08 }, out);
  const level = node("Gain", { gain }, limiter), glue = node("DynamicsCompressor", { threshold: -16, knee: 8, ratio: 3, attack: 0.012, release: 0.14 }, level);
  const bed = node("Gain", {}, glue), pump = node("Gain", {}, bed), drums = node("WaveShaper", { curve: drive(1.7), oversample: "2x" }, bed);
  const ir = ctx.createBuffer(2, rate * 2.8, rate); for (const c of [0, 1]) ir.getChannelData(c).forEach((_, i, d) => { d[i] = rnd() * (1 - i / d.length) ** 3.5; });
  const wet = node("Gain", { gain: 0.2 }, bed), verb = node("Convolver", { buffer: ir }, wet);
  const noise = ctx.createBuffer(1, rate * 3, rate); noise.getChannelData(0).forEach((_, i, d) => { d[i] = rnd(); });

  const env = (t, peak, attack, decay, bus, send = 0) => {
    const g = node("Gain", { gain: 0 }, bus); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    if (send) g.connect(node("Gain", { gain: send }, verb));
    return g;
  };
  const osc = (t, end, type, freq, dest, detune = 0) => { const o = node("Oscillator", { type, frequency: freq, detune }, dest); o.start(t); o.stop(end + 0.05); return o; };
  const strings = new Map(); // Karplus-Strong plucks, cached per pitch and brightness.
  const string = (freq, ring) => {
    const key = `${freq}|${ring}`; if (strings.has(key)) return strings.get(key);
    const b = ctx.createBuffer(1, rate * 1.6, rate), d = b.getChannelData(0), p = Math.round(rate / freq);
    for (let i = 0; i < d.length; i++) d[i] = i < p ? rnd() * 0.9 : (d[i - p] * 0.5 + d[Math.max(i - p - 1, 0)] * 0.5) * ring;
    strings.set(key, b); return b;
  };
  const s = {
    tone(t, freq, { type = "sine", vol = 0.2, attack = 0.005, decay = 0.4, to, send = 0, cut, bus = bed } = {}) {
      const g = env(t, vol, attack, decay, bus, send), o = osc(t, t + attack + decay, type, freq, cut ? node("BiquadFilter", { frequency: cut }, g) : g);
      if (to) { o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + attack + decay); }
    },
    hiss(t, { vol = 0.2, attack = 0.002, decay = 0.1, from = 6000, to = from, q = 0.8, type = "bandpass", send = 0, bus = bed } = {}) {
      const f = node("BiquadFilter", { type, Q: q }, env(t, vol, attack, decay, bus, send)); f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + attack + decay);
      const n = node("BufferSource", { buffer: noise, loop: true }, f); n.start(t, (t * 0.37) % 2); n.stop(t + attack + decay + 0.05);
    },
    kick(t, vol = 0.9) {
      const g = env(t, vol, 0.002, 0.3, drums), o = osc(t, t + 0.32, "sine", 190, g); o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(58, t + 0.05); o.frequency.exponentialRampToValueAtTime(44, t + 0.3);
      s.hiss(t, { vol: vol * 0.25, decay: 0.012, from: 3500, bus: drums });
      pump.gain.setTargetAtTime(0.3, t, 0.004); pump.gain.setTargetAtTime(1, t + 0.05, 0.06);
    },
    snare(t, vol = 0.5) { s.tone(t, 215, { type: "triangle", to: 150, vol: vol * 0.7, decay: 0.09, bus: drums }); s.hiss(t, { vol: vol * 0.9, decay: 0.15, from: 2200, q: 0.5, bus: drums, send: 0.35 }); s.hiss(t, { vol: vol * 0.35, decay: 0.07, from: 7000, type: "highpass", bus: drums }); },
    clap(t, vol = 0.35) { for (const d of [0, 0.011, 0.023]) s.hiss(t + d, { vol, decay: d ? 0.03 : 0.02, from: 1500, q: 1.4, bus: drums }); s.hiss(t + 0.034, { vol, decay: 0.13, from: 1500, q: 1.1, bus: drums, send: 0.4 }); },
    snap(t, vol = 0.3) { s.hiss(t, { vol, decay: 0.035, from: 2700, q: 4, send: 0.5 }); s.tone(t, 1900, { to: 900, vol: vol * 0.3, decay: 0.02 }); },
    hat(t, vol = 0.08, open = false) { s.hiss(t, { vol, decay: open ? 0.22 : 0.035, from: 8500, type: "highpass" }); },
    taiko(t, freq = 74, vol = 0.8) { const g = env(t, vol, 0.003, 0.55, drums, 0.5), o = osc(t, t + 0.6, "sine", freq * 1.9, g); o.frequency.setValueAtTime(freq * 1.9, t); o.frequency.exponentialRampToValueAtTime(freq, t + 0.07); s.hiss(t, { vol: vol * 0.3, decay: 0.06, from: 420, q: 0.7, bus: drums, send: 0.4 }); },
    sub(t, freq, decay = 0.8, vol = 0.6, from = freq * 1.5) { const sh = node("WaveShaper", { curve: drive(2.4) }, env(t, vol, 0.004, decay, pump)), o = osc(t, t + decay, "sine", from, sh); o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(freq, t + 0.06); },
    /** Wah clavinet chop. */
    clav(t, freqs, dur = 0.09, vol = 0.07, wah = 1800) { const f = node("BiquadFilter", { type: "bandpass", Q: 2.6 }, env(t, vol * 2.4, 0.002, dur, pump, 0.12)); f.frequency.setValueAtTime(wah * 0.45, t); f.frequency.exponentialRampToValueAtTime(wah, t + dur * 0.5); for (const x of freqs) { osc(t, t + dur, "square", x, f, 5); osc(t, t + dur, "sawtooth", x * 2, f, -5); } },
    brass(t, freqs, dur = 0.3, vol = 0.09) {
      const f = node("BiquadFilter", { type: "lowpass", Q: 1.5 }, env(t, vol, 0.014, dur, pump, 0.5)); f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(5200, t + 0.045); f.frequency.exponentialRampToValueAtTime(900, t + dur);
      for (const x of freqs) for (const d of [-11, 0, 12]) { const o = osc(t, t + dur, "sawtooth", x, f, d); o.frequency.setValueAtTime(x * 0.94, t); o.frequency.exponentialRampToValueAtTime(x, t + 0.04); }
    },
    /** Koto or muted guitar, depending on how long it rings. */
    koto(t, freq, vol = 0.3, ring = 0.996, pan = 0) { const p = node("StereoPanner", { pan }, bed, node("Gain", { gain: 0.5 }, verb)), g = node("Gain", {}, p); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5); const n = node("BufferSource", { buffer: string(freq, ring) }, g); n.detune.setValueAtTime(70, t); n.detune.linearRampToValueAtTime(0, t + 0.05); n.start(t); },
    pad(t, freqs, dur, vol = 0.03, cut = 1100) { const f = node("BiquadFilter", { frequency: cut }, env(t, vol, dur * 0.3, dur * 0.8, pump, 0.6)); for (const x of freqs) for (const d of [-9, 8]) osc(t, t + dur * 1.1, "sawtooth", x, f, d); },
    riser(t, dur, vol = 0.2) { s.hiss(t, { vol, attack: dur * 0.94, decay: dur * 0.06, from: 300, to: 8000, q: 1.4, send: 0.4 }); s.tone(t, 90, { type: "sawtooth", vol: vol * 0.45, attack: dur * 0.94, decay: dur * 0.06, to: 720, cut: 2400 }); },
    whoosh(t, dur = 0.5, vol = 0.2) { s.hiss(t, { vol, attack: dur * 0.65, decay: dur * 0.35, from: 400, to: 5200, q: 1.2, send: 0.5 }); },
    boom(t, vol = 1) { s.tone(t, 130, { to: 29, vol, decay: 1.1, bus: drums }); s.hiss(t, { vol: vol * 0.5, decay: 0.5, from: 1200, to: 120, bus: drums, send: 0.7 }); s.hiss(t, { vol: vol * 0.16, decay: 1.2, from: 5000, type: "highpass", send: 0.6 }); },
    /** Short bowed strings for a driving pulse. */
    bow(t, freq, vol = 0.09, dur = 0.13) { const f = node("BiquadFilter", { type: "lowpass", Q: 1.2 }, env(t, vol, 0.012, dur, pump, 0.3)); f.frequency.setValueAtTime(3400, t); f.frequency.exponentialRampToValueAtTime(700, t + dur); for (const d of [-8, 7]) osc(t, t + dur, "sawtooth", freq, f, d); s.hiss(t, { vol: vol * 0.25, decay: 0.02, from: 3800 }); },
    /** The trailer horn: a low, growling brass wall. */
    braam(t, freq, dur = 1.6, vol = 0.2) { const f = node("BiquadFilter", { type: "lowpass", Q: 2 }, node("WaveShaper", { curve: drive(2.6) }, env(t, vol, 0.05, dur, drums, 0.8))); f.frequency.setValueAtTime(180, t); f.frequency.exponentialRampToValueAtTime(1900, t + 0.22); f.frequency.exponentialRampToValueAtTime(150, t + dur); for (const m of [1, 1.5, 2, 2.003]) for (const d of [-9, 9]) osc(t, t + dur, "sawtooth", freq * m, f, d); s.sub(t, freq / 2, dur * 0.9, vol * 2, freq); },
    // Things you can hear being made: paper, keys, clockwork.
    /** Wordless choir: saws through three vowel resonances, with a slow vibrato. */
    choir(t, freqs, dur, vol = 0.05, rise = 0.3) { const g = env(t, vol, dur * rise, dur * (1 - rise), bed, 0.9); for (const [f, q, k] of [[640, 5, 1], [1080, 7, 0.6], [2700, 8, 0.28]]) { const b = node("BiquadFilter", { type: "bandpass", frequency: f, Q: q }, node("Gain", { gain: k * 3 }, g)); for (const x of freqs) for (const d of [-12, 3, 11]) { const o = osc(t, t + dur, "sawtooth", x, b, d), v = node("Gain", { gain: x * 0.006 }, o.frequency); osc(t, t + dur, "sine", 4.6 + d * 0.05, v); } } },
    scratch(t, dur, vol = 0.05, from = 4200, rate = 9) { for (let i = 0, u = t; u < t + dur; i++) { const d = (0.7 + Math.abs(rnd()) * 0.6) / rate; s.hiss(u, { vol: vol * (0.6 + Math.abs(rnd()) * 0.7), attack: d * 0.4, decay: d * 0.6, from: from * (i % 2 ? 1 : 0.78), to: from * (i % 2 ? 0.8 : 1.05), q: 1.1 }); u += d; } },
    paper(t, vol = 0.2) { s.hiss(t, { vol, attack: 0.09, decay: 0.12, from: 900, to: 3800, q: 0.7 }); s.hiss(t + 0.19, { vol: vol * 1.3, decay: 0.05, from: 700, q: 0.6, send: 0.2 }); s.tone(t + 0.19, 130, { to: 70, vol: vol * 1.2, decay: 0.07 }); },
    pat(t, vol = 0.3) { s.hiss(t, { vol, attack: 0.001, decay: 0.05, from: 1300, q: 0.7, send: 0.15 }); s.tone(t, 180, { to: 90, vol, attack: 0.001, decay: 0.06 }); },
    key(t, vol = 0.12) { s.hiss(t, { vol, attack: 0.001, decay: 0.018, from: 2300 + Math.abs(rnd()) * 1500, q: 2.2 }); s.tone(t, 260 + rnd() * 40, { to: 170, vol: vol * 0.7, attack: 0.001, decay: 0.025 }); },
    click(t, vol = 0.4) { s.hiss(t, { vol, attack: 0.001, decay: 0.012, from: 3000, q: 1.6, send: 0.1 }); s.hiss(t + 0.07, { vol: vol * 0.6, attack: 0.001, decay: 0.01, from: 4200, q: 1.6 }); },
    chunk(t, vol = 0.6) { s.hiss(t, { vol: vol * 0.6, attack: 0.001, decay: 0.04, from: 1100, q: 1.2, bus: drums, send: 0.2 }); s.tone(t, 170, { type: "square", to: 62, vol: vol * 0.5, attack: 0.001, decay: 0.09, cut: 700, bus: drums }); s.hiss(t + 0.055, { vol: vol * 0.45, attack: 0.001, decay: 0.03, from: 2600, q: 2, bus: drums }); },
    ratchet(t, n, step = 0.022, vol = 0.12) { for (let i = 0; i < n; i++) s.hiss(t + i * step, { vol, attack: 0.001, decay: 0.009, from: 3400 + (i % 3) * 500, q: 3 }); },
    squeak(t, dur, vol = 0.03) { s.tone(t, 1750, { type: "triangle", to: 2500, vol, attack: dur * 0.3, decay: dur * 0.7, send: 0.15 }); s.hiss(t, { vol: vol * 2.4, attack: dur * 0.3, decay: dur * 0.7, from: 3200, to: 4200, q: 1.5 }); },
    heart(t, vol = 0.7) { s.tone(t, 74, { to: 40, vol, attack: 0.006, decay: 0.2, bus: drums }); s.tone(t + 0.19, 66, { to: 38, vol: vol * 0.7, attack: 0.006, decay: 0.24, bus: drums }); },
  };
  write(s);

  // Voice: each line is one whole take, only cleaned, levelled and placed in a room. Nothing repeats or chops it.
  const vox = node("Gain", { gain: 0.62 }, level), squash = node("DynamicsCompressor", { threshold: -24, knee: 10, ratio: 3, attack: 0.008, release: 0.18 }, node("Gain", { gain: 1.5 }, vox));
  const mic = node("BiquadFilter", { type: "highpass", frequency: 75 }, node("BiquadFilter", { type: "peaking", frequency: 260, Q: 0.9, gain: -1.5 }, node("BiquadFilter", { type: "peaking", frequency: 3600, Q: 0.7, gain: 3 }, squash)));
  const hall = node("Convolver", { buffer: ir }, node("Gain", { gain: 0.9 }, vox));
  for (const l of voice) {
    const n = node("BufferSource", { buffer: l.buffer }, node("Gain", { gain: l.gain ?? 1 }, mic)); n.start(l.at); n.connect(node("Gain", { gain: 0.05 + 0.3 * (l.room ?? 0.12) }, hall));
    bed.gain.setTargetAtTime(0.42, l.at - 0.08, 0.04); bed.gain.setTargetAtTime(1, l.at + l.seconds - 0.05, 0.14);
  }
  const buf = await ctx.startRendering(), l = buf.getChannelData(0), r = buf.getChannelData(1), v = new DataView(new ArrayBuffer(44 + l.length * 4));
  const str = (o, x) => [...x].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF"); v.setUint32(4, 36 + l.length * 4, true); str(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); str(36, "data"); v.setUint32(40, l.length * 4, true);
  for (let i = 0; i < l.length; i++) { v.setInt16(44 + i * 4, clamp(l[i], -1, 1) * 32767, true); v.setInt16(46 + i * 4, clamp(r[i], -1, 1) * 32767, true); }
  let bin = ""; const u8 = new Uint8Array(v.buffer); for (let i = 0; i < u8.length; i += 32768) bin += String.fromCharCode(...u8.subarray(i, i + 32768));
  return btoa(bin);
}
