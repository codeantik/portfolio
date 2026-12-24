import * as sound from "@/app/components/helper/sound";
import { prepareShower } from "./shower";
import { MARKS, lampsAt } from "@/app/components/helper/mystic-mind";

const CARDS = 11;
const eye = <><path className="solid" d="M14 100Q100 26 186 100Q100 174 14 100Z" /><circle className="moon" cx="100" cy="100" r="34" /><circle className="fog" cx="100" cy="100" r="10" /></>;
const star = <><circle cx="100" cy="100" r="88" /><path className="moon" d="M100 14L118 82L186 100L118 118L100 186L82 118L14 100L82 82Z" /></>;

// The pane between him and the visitor. Its pieces are cut along rays and rings around the spot where he pushes,
// so every crack is the edge of a piece that later flies.
const RAYS = 13, RINGS = [0, 7, 17, 31, 50, 78];
const wobble = (n) => { const x = Math.sin(n * 127.1) * 43758.5; return x - Math.floor(x); };
const knot = (ray, ring) => {
  const n = ray % RAYS, a = ((n + (wobble(n + 1) - 0.5) * 0.7) / RAYS) * 6.283 + (wobble(n * 7 + ring * 3) - 0.5) * 0.16, r = RINGS[ring] * (ring === 5 ? 1.15 : 0.82 + 0.36 * wobble(n * 3 + ring * 11));
  return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r];
};
const shards = RINGS.slice(1).flatMap((_, ring) => Array.from({ length: RAYS }, (_, ray) => {
  const [a, b, c, d] = [knot(ray, ring), knot(ray + 1, ring), knot(ray + 1, ring + 1), knot(ray, ring + 1)];
  // Splinters are long and uneven: each piece is split along one of its diagonals.
  const pieces = !ring ? [[[50, 50], c, d]] : wobble(ring * 5 + ray) > 0.5 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]];
  return pieces.map((points, half) => {
    const [x, y] = [0, 1].map((n) => points.reduce((sum, p) => sum + p[n], 0) / 3), away = Math.hypot(x - 50, y - 50) || 1;
    return { d: `M${points.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L")}Z`, ring, x: (x - 50) / away, y: (y - 50) / away, seed: wobble(ring * 31 + ray + half * 57) };
  });
}).flat());
export const Glass = () => (
  <svg aria-hidden="true" viewBox="0 0 100 100" className="trick-glass">
    {shards.map(({ d, seed }) => <path key={d} d={d} style={{ fillOpacity: (0.015 + 0.2 * seed ** 3).toFixed(3) }} />)}
  </svg>
);

// Real 3D: the cards share a space with him, so half of the ring passes behind his back.
export function TrickCards() {
  return Array.from({ length: CARDS }, (_, i) => (
    <span key={i} aria-hidden="true" className="trick-card w-[15%] ml-[-7.5%] mt-[-12%]">
      <span className="trick-face">
        <svg viewBox="0 0 200 200" className="card-art w-3/4">{i ? star : eye}</svg>
        {i === 0 && <span className="font-brush whitespace-nowrap text-[0.8rem] font-bold leading-none">The Visitor</span>}
      </span>
      <span className="trick-face trick-back"><svg viewBox="0 0 200 200" className="card-art w-3/4">{eye}</svg></span>
    </span>
  ));
}

// He tears the words out of midnight: "It's" lands small, then every letter of "time" strikes on its own.
export const Shout = () => (
  <p aria-hidden="true" className="trick-shout font-brush">
    <span className="trick-slash" />
    <span className="trick-word trick-its"><b>{"It’s"}</b></span>
    <span className="trick-word trick-time">{[..."TIME!"].map((letter, i) => <b key={i}>{letter}</b>)}</span>
  </p>
);

const at = (x, y, z, turn, scale = 1, roll = 0) => `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${turn.toFixed(1)}deg) rotateZ(${roll}deg) scale(${scale})`;

// Out of the hat, round him one and three quarter times, and either back into the hat or up to the visitor.
function flight(i, w, h) {
  const radius = w * 0.62, hat = -h * 0.44, first = (i / CARDS) * 360;
  const frames = [{ offset: 0, opacity: 0, transform: at(0, hat + h * 0.16, -40, first, 0.5) }, { offset: 0.01, opacity: 1, transform: at(0, hat + h * 0.16, -40, first, 0.5) }, { offset: 0.08, opacity: 1, transform: at(0, hat - h * 0.09, -40, first + 90, 0.8) }];
  for (let s = 0; s <= 20; s++) {
    const angle = first + 90 + s * 31.5, a = (angle * Math.PI) / 180;
    frames.push({ offset: 0.14 + s * 0.02, opacity: 1, transform: at(Math.sin(a) * radius, hat + h * (0.08 + 0.4 * (s / 20)) + Math.sin(a * 2) * h * 0.03, Math.cos(a) * radius, angle, 1, Math.sin(a) * 8) });
  }
  const end = first + 90 + 630;
  if (i) {
    frames.push({ offset: 0.64, opacity: 1, transform: at(0, hat - h * 0.09, -40, end + 200, 0.6) }, { offset: 0.7, opacity: 0, transform: at(0, hat + h * 0.16, -40, end + 260, 0.4) }, { offset: 1, opacity: 0, transform: at(0, hat, 0, end + 260, 0.1) });
  } else {
    const face = Math.ceil(end / 360) * 360 + 360; // ends facing the visitor
    frames.push({ offset: 0.66, opacity: 1, transform: at(0, h * 0.06, w * 0.75, face, 1.5) }, { offset: 0.78, opacity: 1, transform: at(0, h * 0.04, w * 0.8, face, 1.55) }, { offset: 0.86, opacity: 0, transform: at(0, -h * 0.02, w * 1.2, face + 540, 0.1) }, { offset: 1, opacity: 0, transform: at(0, 0, 0, face + 540, 0.1) });
  }
  return frames;
}

// Runs the whole trick on `root` and returns a function that stops it. `onEnd` gets called once he is gone.
export function playTrick(root, began, onEnd) {
  const section = root.closest("section"), figure = root.querySelector(".figure-3d"), dark = section.querySelector(".trick-dark");
  const { dark: lit, walk, still, raise, lunge, back, shout, cards, vanish, end } = MARKS;
  const share = (t) => t / end;
  const running = [], timers = [];
  const run = (el, frames, options) => running.push(el.animate(frames, { fill: "both", ...options }));
  const clear = () => ["trick", "lit"].forEach((name) => delete section.dataset[name]);

  section.dataset.trick = "";
  // He steps in front of the page while it is pitch dark, so nobody sees the switch.
  timers.push(setTimeout(() => (section.dataset.lit = ""), lit));
  const through = (el, duration, stops, options) => run(el, stops.map(([t, frame]) => ({ offset: t / duration, easing: "cubic-bezier(0.45, 0, 0.25, 1)", ...frame })), { duration, ...options });
  through(dark, end, [[0, { opacity: 0 }], [lit - 50, { opacity: 0.97 }], [walk, { opacity: 0.97 }], [still, { opacity: 0.9 }], [raise, { opacity: 0.9 }], [raise + 2700, { opacity: 0.74 }], [lunge - 1200, { opacity: 0.74 }], [lunge, { opacity: 0.94 }], [lunge + 1500, { opacity: 0.72 }], [back, { opacity: 0.64 }], [shout - 60, { opacity: 0.84 }], [shout + 160, { opacity: 0.5 }], [cards, { opacity: 0.66 }], [vanish, { opacity: 0.72 }], [MARKS.shower, { opacity: 0.86 }], [MARKS.shower + 500, { opacity: 0.45 }], [end, { opacity: 0.35 }]]);
  through(root.querySelector(".canvas-lead"), end, [[0, { opacity: 1 }], [350, { opacity: 1 }], [lit - 50, { opacity: 0 }], [walk + 100, { opacity: 0 }], [walk + 1700, { opacity: 1 }], [end, { opacity: 1 }]]);
  dark.querySelectorAll(".trick-lamp").forEach((lamp, i) => run(lamp, Array.from({ length: 61 }, (_, n) => {
    const light = lampsAt((n / 60) * end)[i];
    return { opacity: Math.min(1, light), transform: `scale(${(0.6 + 0.5 * light).toFixed(3)})` };
  }), { duration: end }));
  // Out of the screen and back in one breath: the picture grows as he leans towards the visitor.
  const room = Math.max(0.8, Math.min(1, innerWidth / (figure.clientWidth * 1.9))); // keeps his hands on a phone screen
  through(figure, back, [[0, { transform: "scale(1)" }], [lunge, { transform: "scale(1)" }], [lunge + 1400, { transform: `scale(${1.06 * room}) translateY(1%)`, easing: "ease-in-out" }], [back - 1300, { transform: `scale(${1.1 * room}) translateY(1.5%)` }], [back, { transform: "scale(1)" }]]);
  // The glass gives way in three blows, from the middle outwards, and bursts at the visitor on the last.
  const hits = [lunge + 260, lunge + 620, lunge + 1000];
  root.querySelectorAll(".trick-glass path").forEach((piece, i) => {
    const { ring, x, y, seed } = shards[i], cracked = hits[Math.min(2, Math.floor(ring / 2))] + ring * 18 + seed * 50, burst = hits[2] + 60 + ring * 26 + seed * 60, fly = 1100 + seed * 700, far = 24 + 34 * seed + ring * 7;
    run(piece, [{ opacity: 0 }, { opacity: 1 }], { delay: cracked, duration: 40 });
    running.push(piece.animate([
      { opacity: 1, transform: "none", easing: "cubic-bezier(0.1, 0.6, 0.4, 1)" },
      { offset: 0.55, opacity: 0.95, transform: `translate(${(x * far).toFixed(1)}px, ${(y * far - 4).toFixed(1)}px) rotate(${((seed - 0.5) * 200).toFixed(0)}deg) scale(${(1.1 + seed).toFixed(2)}, ${(0.5 + seed * 0.7).toFixed(2)})`, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)" },
      { opacity: 0, transform: `translate(${(x * far * 1.5).toFixed(1)}px, ${(y * far * 1.3 + 46).toFixed(1)}px) rotate(${((seed - 0.5) * 420).toFixed(0)}deg) scale(${(1.2 + seed).toFixed(2)}, 0.15)` },
    ], { delay: burst, duration: fly, fill: "forwards" }));
  });
  const { clientWidth: w, clientHeight: h } = figure;
  root.querySelectorAll(".trick-card").forEach((card, i) => run(card, flight(i, w, h), { duration: vanish + 300 - cards, delay: cards + (i ? i * 45 : 0) }));
  root.querySelectorAll(".trick-smoke").forEach((puff, i) => run(puff, [
    { opacity: 0, transform: "scale(0.3)" }, { offset: 0.35, opacity: 0.3 }, { opacity: 0, transform: `translate(${(i - 2) * 46}%, ${-50 - (i % 2) * 45}%) scale(2.1)` },
  ], { duration: 3600, delay: vanish + 1500 + i * 320, easing: "ease-out" }));

  // The words: a slash of ink opens, "It's" drops in, and TIME strikes letter by letter, each with its own blow.
  const words = root.querySelector(".trick-shout"), letters = [...words.querySelectorAll("b")];
  run(words.querySelector(".trick-slash"), [{ transform: "scaleX(0)", easing: "cubic-bezier(0.1, 0.8, 0.2, 1)" }, { offset: 0.14, transform: "scaleX(1)" }, { offset: 0.86, transform: "scaleX(1)", easing: "cubic-bezier(0.7, 0, 0.9, 0.4)" }, { transform: "scaleX(0)" }], { delay: shout - 60, duration: 2800 });
  letters.forEach((letter, i) => run(letter, [
    { opacity: 0, transform: `translate(${i % 2 ? 30 : -30}%, ${i ? -120 : -60}%) rotate(${i % 2 ? 24 : -24}deg) scale(2.6)`, easing: "cubic-bezier(0.5, 0, 0.9, 0.5)" },
    { offset: 0.075, opacity: 1, transform: "translate(0, 4%) scale(1.12, 0.86)", easing: "cubic-bezier(0.2, 0.8, 0.3, 1)" },
    { offset: 0.14, opacity: 1, transform: "none", easing: "linear" },
    { offset: 0.84, opacity: 1, transform: "scale(1.04)", easing: "cubic-bezier(0.6, 0, 0.9, 0.5)" },
    { opacity: 0, transform: `translate(${(i - 2.5) * 45}%, ${i % 2 ? -70 : 60}%) rotate(${(i - 2.5) * 14}deg) scale(0.7)` },
  ], { duration: 2250 + (i ? 0 : 450), delay: shout + (i ? 500 + i * 55 : -230) - 150 }));
  // The picture takes the blow.
  running.push(root.animate([{ transform: "none" }, { offset: 0.12, transform: "translate(-0.9%, 0.7%) rotate(-0.5deg)" }, { offset: 0.3, transform: "translate(0.7%, -0.5%) rotate(0.35deg)" }, { offset: 0.55, transform: "translate(-0.35%, 0.2%)" }, { transform: "none" }], { delay: shout + 555, duration: 560, easing: "ease-out" }));
  run(root.querySelector(".trick-ring"), [{ opacity: 0.9, transform: "scale(0.1)" }, { opacity: 0, transform: "scale(1)" }], { duration: 1300, delay: shout + 540, easing: "cubic-bezier(0.1, 0.7, 0.3, 1)", fill: "none" });

  const confetti = prepareShower(section);
  const cue = (time, play) => timers.push(setTimeout(play, time));
  sound.play(began);
  cue(MARKS.shower, () => {
    const box = figure.getBoundingClientRect(), stage = section.getBoundingClientRect();
    confetti.start(box.left - stage.left + box.width / 2, box.top - stage.top + box.height * 0.35);
  });

  let over = false;
  const finish = (done) => {
    if (over) return;
    over = true;
    timers.forEach(clearTimeout);
    clear();
    if (done !== true) {
      sound.stop();
      confetti.stop();
    }
    const opacity = getComputedStyle(dark).opacity;
    running.forEach((a) => a.cancel());
    dark.animate([{ opacity }, { opacity: 0 }], { duration: 1500, easing: "ease-in-out" });
    onEnd();
  };
  timers.push(setTimeout(() => finish(true), end));
  return finish;
}
