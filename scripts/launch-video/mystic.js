// The site's own mystic, acting for a camera. He is posed by springs that follow a fixed clock, frame by frame.
import { createRig } from "/app/components/helper/mystic-rig.js";
import { damp } from "/app/components/helper/mystic-mind.js";
import { FPS, clamp, rand, reseed, smooth, span } from "./stage.js";

const REST = { breath: 0, blink: 0, shade: 0, gone: 0, veil: 0, stress: 0, clutch: 0, shake: 0, stretch: 0, press: 0, bite: 0, spin: 0, near: 0, x: 0, orb: 0, laugh: 0, bow: 0, body: 0, turn: 0, nod: 0, tilt: 0, hat: 0, lift: 0, drop: 0, smirk: 0, open: 0, brow: 0, wide: 0, wink: 0, pucker: 0, sad: 0, grin: 0, inhale: 0, fidget: 0, snap: 0, lampL: 0, lampR: 0, watch: 0, lid: 0, hour: 0, ring: 0, flash: 0, swing: 0 };
const EASE = { near: 180, x: 180, shade: 160, veil: 110, hat: 140, lift: 140, brow: 150, wide: 130, sad: 260, grin: 130, inhale: 150, wink: 40, pucker: 24, stretch: 24, press: 24, bite: 24, open: 22, clutch: 120, flash: 110, orb: 110, laugh: 110, lampL: 110, lampR: 110, smirk: 200, bow: 260 };

/** Lips from the voice itself: how loud it is where vowels live opens them, hiss closes the teeth. 60 values a second. */
export function lips(buffer) {
  const x = buffer.getChannelData(0), rate = buffer.sampleRate, hop = Math.round(rate / 60), n = Math.ceil(x.length / hop), open = [], bite = []; let low = 0, before = 0;
  for (let i = 0; i < n; i++) { let a = 0, b = 0; for (let j = i * hop; j < Math.min(x.length, (i + 1) * hop); j++) { low += (x[j] - low) * 0.22; a += low * low; b += (x[j] - before) ** 2; before = x[j]; } open.push(Math.sqrt(a / hop)); bite.push(Math.sqrt(b / hop)); }
  const top = [...open].sort((p, q) => p - q)[Math.floor(n * 0.93)] || 1, hiss = [...bite].sort((p, q) => p - q)[Math.floor(n * 0.95)] || 1;
  const blur = (v) => v.map((_, i) => (v[i - 1] ?? 0) * 0.25 + v[i] * 0.5 + (v[i + 1] ?? 0) * 0.25);
  return { open: blur(open.map((v) => clamp((v / top - 0.1) * 1.05) ** 0.8)), bite: blur(open.map((v, i) => clamp(bite[i] / hiss * 1.2 - v / top * 1.5) * 0.8)) };
}

/** `box` is where his portrait (0.87 m of him, hat to chest) sits on a canvas of w by h; the rest of the canvas shows more of him. */
export async function castMystic({ w, h, box: [bx, by, bw, bh] }, speech) {
  const frame = Object.assign(document.createElement("div"), { style: `position:absolute;left:-9999px;top:0;width:${bw}px;height:${bh}px` }), canvas = Object.assign(document.createElement("canvas"), { style: `position:absolute;left:${-bx}px;top:${-by}px;width:${w}px;height:${h}px` });
  frame.append(canvas); document.body.append(frame); reseed(23);
  const rig = await createRig(canvas, 0); let at = null, pose, springs;
  const step = (t, act, s) => {
    const want = act(t), to = (key, goal, ms) => (pose[key] = damp((springs[key] ??= [pose[key], 0]), goal, ms * 1.7, s)), ms = t * 1000, still = 1 - (want.steady ?? 0);
    let spoken = 0, bite = 0; for (const { at: from, mouth } of speech) { const i = Math.round((t + 0.062 - from) * 60); if (i >= 0 && i < mouth.open.length) { spoken = mouth.open[i]; bite = mouth.bite[i]; } } if (want.mute) spoken = bite = 0;
    const beat = Math.floor(t / 2.7), blink = beat * 2.7 + rand(beat, 40) * 2, dart = Math.floor(t / 1.3);
    pose.time = t; pose.breath = Math.sin(ms / 900); pose.blink = Math.max(Math.min(1, Math.sin(Math.PI * clamp((t - blink) / 0.3) ** 0.7) * 1.25), (want.squint ?? 0) * 0.55, want.close ?? 0);
    pose.gaze = pose.gaze.map((v, i) => damp((springs[`gaze${i}`] ??= [v, 0]), clamp((rand(dart, 50 + i) - 0.5) * 0.2 + (want.gaze?.[i] ?? 0), -1, 1), 130, s));
    to("turn", (want.turn ?? 0) + Math.sin(ms / 2300) * 0.03 * still, 260); to("nod", (want.nod ?? 0) + spoken * 0.075 + Math.sin(ms / 1700) * 0.014, 190); to("tilt", (want.tilt ?? 0) + spoken * 0.02, 300); to("body", (want.body ?? 0) + (want.turn ?? 0) * 0.4 + Math.sin(ms / 3100) * 0.03 * still, 560);
    for (const [key, time] of Object.entries(EASE)) to(key, (want[key] ?? 0) + (key === "open" ? spoken * 1.05 : key === "bite" ? bite : key === "brow" ? spoken * 0.35 + 0.16 * Math.sin(ms / 1900) * Math.sin(ms / 730) : 0), time);
    to("stress", spoken, 110); pose.shake = Math.sin(t * 24); for (const key of ["watch", "lid", "hour", "ring", "snap", "drop", "gone", "spin"]) pose[key] = want[key] ?? 0; pose.march = want.march; pose.full = 0;
    pose.right = want.right ?? ["rest", 0]; pose.left = want.left ?? ["rest", 0]; rig.draw(pose, s);
  };
  // One long performance: from any moment, five seconds of run-up bring the springs to where they would have been.
  return (t, act) => {
    const goal = Math.round(t * FPS);
    if (at === null || goal < at || goal - at > 5 * FPS) { at = Math.max(0, goal - 5 * FPS); pose = { ...REST, gaze: [0, 0] }; for (let i = 0; i < 6; i++) { springs = {}; step(at / FPS, act, 1); } } // a second at a time, the springs forget
    else if (goal === at) return canvas;
    while (at < goal) step(++at / FPS, act, 1 / FPS);
    return canvas;
  };
}
/** 0 to 1 and back: up over `a` seconds from `from`, down over `b` seconds ending at `to`. */
export const during = (t, from, to, a = 0.6, b = 0.6) => smooth(span(t, from, a)) - smooth(span(t, to - b, b));
