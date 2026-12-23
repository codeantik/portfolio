// The show has one soundtrack, public/sound/show.m4a: his voice, his steps, the effects and the score, mixed beforehand
// (~/Personal/portfolio-art/voice/mix.py). It is started at the point the animation has reached, so the two cannot drift.
// Sound is always on. Most browsers hold it back until the first click, tap or key; it then joins in at the right moment.
let context, out, file, track, shoes, show = null;
const listeners = new Set();
const tell = () => listeners.forEach((listener) => listener());

export const isOn = () => context?.state === "running";
export const subscribe = (listener) => (listeners.add(listener), () => listeners.delete(listener));

function build() {
  context = new AudioContext();
  context.onstatechange = () => {
    if (isOn()) join();
    else leave(0);
    tell();
  };
  out = context.createGain();
  out.gain.value = 0.9;
  out.connect(context.destination);
}
export function wake() {
  try {
    if (!context) build();
    if (context.state === "suspended" && !document.hidden) context.resume();
  } catch {} // no sound here: the show goes on without it
}
export function listen() {
  const rest = () => context && (document.hidden ? context.suspend() : context.resume());
  const touches = ["pointerdown", "pointerup", "touchend", "keydown"];
  wake();
  touches.forEach((touch) => window.addEventListener(touch, wake, { passive: true }));
  document.addEventListener("visibilitychange", rest);
  return () => {
    touches.forEach((touch) => window.removeEventListener(touch, wake));
    document.removeEventListener("visibilitychange", rest);
  };
}

const get = (name) => fetch(`/sound/${name}.m4a`).then((answer) => (answer.ok ? answer.arrayBuffer() : Promise.reject(answer.status)));
export async function load() {
  wake();
  if (!shoes) get("steps").then((data) => context.decodeAudioData(data)).then((sound) => (shoes ??= sound), () => {}); // quiet strolls are fine
  try {
    file ??= get("show");
    track ??= await context.decodeAudioData((await file).slice(0));
    join();
  } catch {
    file = undefined; // tried again at the next show
  }
}
function join() {
  if (!show || show.source || !track || !isOn()) return;
  const late = Math.min(0.4, context.outputLatency || context.baseLatency || 0), at = (performance.now() - show.began) / 1000 + late;
  if (at >= track.duration) return;
  show.source = context.createBufferSource();
  show.level = context.createGain();
  show.source.buffer = track;
  show.level.gain.setValueAtTime(0, context.currentTime);
  show.level.gain.linearRampToValueAtTime(1, context.currentTime + 0.03);
  show.source.connect(show.level).connect(out);
  show.source.start(0, at);
}
function leave(fade) {
  if (!show?.source) return;
  show.level.gain.setTargetAtTime(0, context.currentTime, fade / 4 + 0.001);
  show.source.stop(context.currentTime + fade);
  show.source = null;
}
export function play() {
  leave(0);
  show = { began: performance.now() };
  load();
}
export function stop() {
  leave(0.4);
  show = null;
}

// His strolls outside the show: recorded shoes on stone, left and right in turn, one every half second of steps.m4a.
// Louder the nearer he is.
let walked = 0;
export function step(pace, near, side) {
  if (!isOn() || !shoes) return;
  const source = context.createBufferSource(), gain = context.createGain(), place = context.createStereoPanner(), right = side > 0 ? 1 : 0;
  source.buffer = shoes;
  source.playbackRate.value = 0.97 + Math.random() * 0.06;
  gain.gain.value = 0.7 * (0.4 + 0.6 * Math.min(1, Math.max(0, 1 + near / 3.6)) ** 1.5) * (0.5 + 0.5 * pace);
  place.pan.value = right ? 0.18 : -0.18;
  source.connect(gain).connect(place).connect(out);
  source.start(0, (walked++ % 3) + right * 0.5, 0.45);
}
