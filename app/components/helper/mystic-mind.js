import { lasts, mouthAt } from "./voice";
// The mystic's own will. Each act shapes a pose over its lifetime: `k` rises to 1 and falls back to 0, `t` runs from 0 to 1.
// turn, nod, tilt, spin and hat are radians, near and lift are metres, hands are [name in mystic-rig.js, 0 to 1], the rest run from 0 to 1.
// Face: brow (-1 frown, 1 raised), wide (eyes), squint, wink, pucker (lips), open, talk, smirk (below 0 the corners fall), grin (teeth and thrill), sad.
const step = (t, a, b) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
// A spring without bounce: moves v = [value, speed] towards `goal` in about `ms`, starting and stopping softly.
export function damp(v, goal, ms, s) {
  const w = 2000 / ms, x = w * s, fade = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), off = v[0] - goal, push = (v[1] + w * off) * s;
  v[1] = (v[1] - w * push) * fade;
  v[0] = goal + (off + push) * fade;
  return v[0];
}
// Steady speed with a soft start and stop, for walking.
const stride = (t, a = 0.12, b = 0.2) => { const x = Math.min(1, Math.max(0, t)), v = 1 / (1 - (a + b) / 2); return x < a ? (v * x * x) / (2 * a) : x < 1 - b ? v * (x - a / 2) : 1 - (v * (1 - x) ** 2) / (2 * b); };

const acts = {
  greet: { ms: 3400, pose: (k, side, t) => ({ right: ["brim", step(t, 0, 0.22) - step(t, 0.78, 1)], hat: 0.36 * (step(t, 0.24, 0.42) - step(t, 0.6, 0.76)), lift: 0.05 * (step(t, 0.24, 0.42) - step(t, 0.6, 0.76)), brow: 0.7 * k, nod: 0.26 * k, bow: 0.2 * k, smirk: 0.8 * k, talk: step(t, 0.5, 0.56) - step(t, 0.86, 0.94) }) },
  glance: { ms: 3000, pose: (k, side) => ({ brow: 0.5 * k, wide: 0.4 * k, turn: 0.75 * side * k, gaze: [side * k, 0] }) },
  ponder: { ms: 4200, pose: (k, side) => ({ left: ["chin", k], nod: 0.1 * k, tilt: 0.12 * k, turn: 0.22 * side * k, squint: 0.35 * k, brow: -0.7 * k, pucker: 0.4 * k, sad: 0.3 * k }) },
  suspect: { ms: 3400, pose: (k, side) => ({ near: 0.42 * k, bow: 0.3 * k, nod: -0.18 * k, tilt: -0.08 * side * k, squint: 0.3 * k, brow: -k, smirk: k }) },
  lens: { ms: 3000, pose: (k, side, t) => ({ right: ["lens", k], flash: step(t, 0.4, 0.5) - step(t, 0.62, 0.85), brow: 0.8 * k, turn: -0.12 * k, nod: 0.05 * k, smirk: 0.6 * k }) },
  deal: { ms: 4200, pose: (k) => ({ left: ["fan", k], turn: 0.2 * k, nod: 0.12 * k, gaze: [0.7 * k, 0.7 * k], smirk: 0.7 * k, flash: 0.2 * k }) },
  tie: { ms: 3200, pose: (k, side, t) => ({ right: ["tie", k], nod: 0.12 * k, tilt: 0.03 * Math.sin(t * 9) * k, gaze: [0, 0.5 * k], smirk: 0.4 * k }) },
  // Steps back until you see all of him, bows with a hand on his heart, and walks up again.
  bow: { ms: 13000, pose: (k, side, t) => ({ near: -3.2 * (stride(t / 0.36) - stride((t - 0.64) / 0.36)), left: ["heart", step(t, 0.34, 0.41) - step(t, 0.58, 0.66)], bow: 0.75 * (step(t, 0.39, 0.47) - step(t, 0.54, 0.62)), nod: 0.2 * (step(t, 0.39, 0.47) - step(t, 0.54, 0.62)), smirk: 0.6 * k }) },
  // Walks up and down as if working something out.
  stroll: { ms: 17000, pose: (k, side, t) => ({
    near: -2.6 * (stride(t / 0.2) - stride((t - 0.8) / 0.2)),
    x: 0.42 * side * (stride((t - 0.27) / 0.11) - 2 * stride((t - 0.45) / 0.18) + stride((t - 0.68) / 0.09)),
    spin: (Math.PI / 2) * side * (-step(t, 0.19, 0.28) + 2 * step(t, 0.37, 0.46) - 2 * step(t, 0.61, 0.69) + step(t, 0.75, 0.83)),
    left: ["chin", step(t, 0.18, 0.26) - step(t, 0.74, 0.82)], nod: 0.12 * k,
  }) },
  orb: { ms: 5600, pose: (k, side, t) => ({ right: ["palm", step(t, 0, 0.2) - step(t, 0.86, 1)], wide: 0.7 * k, brow: 0.5 * k, orb: step(t, 0.24, 0.42) - step(t, 0.72, 0.8), nod: 0.2 * k, turn: 0.2 * k, gaze: [-0.8 * k, 0.8 * k], smirk: k }) },
  hush: { ms: 3800, pose: (k) => ({ open: 0.16 * k, pucker: k, brow: 0.6 * k, right: ["hush", k], near: 0.28 * k, bow: 0.15 * k, tilt: 0.07 * k, smirk: 0.9 * k }) },
  wave: { ms: 3800, pose: (k, side, t) => ({ brow: 0.8 * k, talk: step(t, 0.3, 0.36) - step(t, 0.62, 0.7), right: ["wave", k], tilt: -0.08 * k, smirk: k, grin: 0.35 * k }) },
  beckon: { ms: 4600, pose: (k, side, t) => ({ brow: 0.6 * k, wink: step(t, 0.52, 0.55) - step(t, 0.58, 0.63), talk: step(t, 0.3, 0.36) - step(t, 0.75, 0.82), left: ["beckon", k], near: 0.12 * k, nod: 0.1 * k, tilt: 0.06 * k, smirk: k }) },
  laugh: { ms: 3200, pose: (k) => ({ laugh: k, grin: 0.8 * k, open: 0.7 * k, nod: -0.16 * k, tilt: 0.05 * k, squint: 0.7 * k, smirk: 1.25 * k }) },
  peek: { ms: 4200, pose: (k, side) => ({ wide: 0.6 * k, brow: 0.9 * k, x: 0.13 * side * k, tilt: 0.24 * side * k, near: 0.25 * k, smirk: 0.8 * k, gaze: [0, 0] }) },
  moon: { ms: 6400, pose: (k, side, t) => ({ sad: 0.8 * (step(t, 0.7, 0.8) - step(t, 0.9, 1)), spin: Math.PI * (step(t, 0, 0.26) + step(t, 0.74, 1)), nod: -0.34 * (step(t, 0.2, 0.36) - step(t, 0.66, 0.8)), turn: 0.25 * side * k }) },
};
const wanders = Object.keys(acts);

export function createMind() {
  let act = null, began = 0, side = 1, left = [], nextAt = 2600, first = true;
  const begin = (name, now) => {
    act = acts[name];
    began = now;
    side = Math.random() < 0.5 ? -1 : 1;
  };
  return {
    begin,
    // Returns the act's pose, starting a new act of his own when he has been still long enough.
    think(now) {
      if (act && now - began > act.ms) {
        act = null;
        nextAt = now + 1800 + Math.random() * 3200;
      }
      if (!act && now > nextAt) {
        if (!left.length) left = wanders.filter((name) => name !== "greet"); // goes through everything before repeating himself
        const choice = first ? "greet" : left.splice(Math.floor(Math.random() * left.length), 1)[0];
        first = false;
        begin(choice, now);
        if (choice === "deal") window.dispatchEvent(new Event("mystic:deal"));
      }
      if (!act) return {};
      const t = (now - began) / act.ms;
      return act.pose(step(t, 0, 0.3) - step(t, 0.7, 1), side, t);
    },
  };
}

// The hero trick, in ms from its start. hero-section/trick.jsx moves everything around him to the same marks.
// The big moments fall on the beat of the score: one step every 975 ms, counted from 2433.
const beat = (n) => 2433 + 975 * n;
export const MARKS = { dark: 1000, walk: 1300, still: 9800, raise: 10700, lunge: beat(16) - 1060, back: beat(22), shout: beat(26) - 520, cards: beat(29) - 150, choose: beat(32), vanish: beat(36), shower: beat(39), end: 42900 };
export const START = -4.1; // how far behind the picture he begins his walk, in metres
export const SPOKEN = { back: 14133, wait: 18778, chuckle: 21933, time: 26915, laugh: 29148, bye: 34358 }; // when each line begins, as in the soundtrack (mouth.json)
const soft = (t, a, b) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * x * (x * (6 * x - 15) + 10); };
const during = (t, a, b, c, d) => soft(t, a, b) - soft(t, c, d); // rises from a to b, falls from c to d

// When each foot lands during the show, as [ms, steps / 2]: whole numbers are his right foot, halves his left. Between two
// landings the walk runs on a smooth curve through these points. The soundtrack has a step at the same times (STEPS in mix.py).
const LANDINGS = [[MARKS.walk, -0.4], [1605, 0], ...Array.from({ length: 9 }, (_, n) => [beat(n), 0.5 + n / 2]), [beat(8) + 200, 4.55],
  [MARKS.lunge + 150, 4.56], [MARKS.lunge + 950, 5], [MARKS.lunge + 1600, 5.5], [MARKS.lunge + 1800, 5.55],
  [MARKS.back - 1250, 5.56], [beat(21.5), 6], [beat(22.5), 6.5], [25200, 7], [25400, 7.05]];
const slopes = LANDINGS.map(([at, step], i) => {
  const [a, b] = [LANDINGS[i - 1], LANDINGS[i + 1]];
  if (!a || !b) return 0;
  const before = (step - a[1]) / (at - a[0]), after = (b[1] - step) / (b[0] - at);
  return (2 * before * after) / (before + after);
});
export function march(t) {
  const i = LANDINGS.findIndex(([at]) => at > t) - 1;
  if (i === -1) return undefined; // before the walk
  if (i < 0) return LANDINGS.at(-1)[1];
  const [[a, from], [b, to]] = [LANDINGS[i], LANDINGS[i + 1]], long = b - a, x = (t - a) / long, y = 1 - x;
  return from * y * y * (1 + 2 * x) + to * x * x * (3 - 2 * x) + long * x * y * (slopes[i] * y - slopes[i + 1] * x);
}

// Light from the lamps he walks past, [viewer's left, viewer's right]: each one swells and falls away behind him, brighter the closer he is.
export function lampsAt(t) {
  const { walk, still, lunge, back, vanish } = MARKS;
  const close = stride((t - walk) / (still - walk), 0.1, 0.24), calm = 0.55 * soft(t, still - 900, lunge) * (1 - 0.55 * soft(t, lunge, back)) * (1 - soft(t, vanish, vanish + 1500));
  const pass = (...places) => places.reduce((sum, at) => sum + Math.exp(-(((t - walk - at * (still - walk)) / (0.1 * (still - walk))) ** 2)), 0) * (0.35 + 0.95 * close);
  return [pass(0.25, 0.58, 0.88) + calm, pass(0.41, 0.74) + calm];
}

// Every value is a sum of slow curves that overlap, so one gesture grows out of the last and nothing cuts.
export function trickPose(t) {
  const { dark, walk, still, raise, lunge, back, shout, cards, choose, vanish, end } = MARKS;
  if (t < dark) return { shade: soft(t, 250, 900), nod: 0.14 * soft(t, 100, 800), smirk: 1, steady: 1 };
  // He walks with his head bowed and his face in the shadow of the hat. Once he stands still he takes the brim, lifts his
  // head slowly into the light and opens his eyes; only then does he speak.
  const bowed = 1 - soft(t, raise, raise + 2900), veil = 1 - soft(t, raise + 200, raise + 2800), awake = soft(t, raise + 1750, raise + 2650);
  const close = during(t, lunge, lunge + 1200, back - 1200, back + 100); // leaning out of the screen
  const creep = soft(t, lunge + 1200, back - 1200) * close;
  const held = during(t, back - 300, back + 900, shout + 1800, shout + 2700); // the watch
  const yell = during(t, shout + 340, shout + 640, shout + 1500, shout + 2300), gather = during(t, shout - 1000, shout - 250, shout - 150, shout + 100);
  const chuckle = during(t, SPOKEN.chuckle - 350, SPOKEN.chuckle + 100, SPOKEN.chuckle + 1700, SPOKEN.chuckle + 2600);
  const joy = during(t, shout + 1800, shout + 2250, cards - 300, cards + 300); // he laughs at your face
  const wonder = during(t, cards - 100, cards + 700, choose - 900, choose - 200), farewell = soft(t, choose + 900, vanish - 600);
  const snap = during(t, choose - 45, choose + 35, choose + 600, choose + 1000), sly = during(t, choose - 700, choose - 200, choose + 700, choose + 1400);
  const raised = during(t, cards - 250, cards + 550, cards + 1200, cards + 2000);
  const deals = during(t, cards + 1900, cards + 2700, choose + 300, choose + 1000);
  const bows = during(t, vanish + 700, vanish + 1700, vanish + 2200, vanish + 3000);
  const x = Math.min(1, Math.max(0, (t - vanish - 400) / (end - vanish - 1700))), gone = x * x * (3 - 2 * x) * 0.6 + x * 0.4;
  const right = t < SPOKEN.back - 250 ? ["brim", soft(t, raise - 700, raise + 900)]
    : t < lunge - 700 ? ["greet", 1] // the hand leaves the hat and opens towards you with his words
    : t < back + 600 ? ["reach", 1 - soft(t, back - 1300, back - 200)]
    : t < shout + 1650 ? ["claim", soft(t, shout - 700, shout + 250)] // it rises with the held breath and closes on the word
    : t < cards + 2050 ? ["brim", 1]
    : t < choose + 900 ? ["snap", 1] : ["brim", 1];
  const left = t < back - 400 ? ["reach", during(t, lunge + 500, lunge + 1300, back - 1500, back - 500)]
    : t < cards + 1400 ? ["watch", held]
    : t < vanish - 1900 ? ["fan", deals] : ["heart", soft(t, vanish - 1600, vanish - 500)];
  const watching = Math.sin((t - cards - 900) / 560);
  const [lampL, lampR] = lampsAt(t);
  // His lines, with lips read from the recordings (voice.js).
  const says = Object.keys(SPOKEN).map((name) => mouthAt(name, t - SPOKEN[name])), most = (key) => Math.max(...says.map((s) => s[key]));
  const spoken = most("open"), shouting = mouthAt("time", t - SPOKEN.time).open;
  const talks = ["back", "wait", "time", "bye"].reduce((sum, name) => sum + during(t, SPOKEN[name] - 300, SPOKEN[name], SPOKEN[name] + lasts(name) - 100, SPOKEN[name] + lasts(name) + 450), 0); // a smile gives way to the words
  const amused = Math.max(mouthAt("chuckle", t - SPOKEN.chuckle).open, mouthAt("laugh", t - SPOKEN.laugh).open);
  const claims = during(t, SPOKEN.time + 250, SPOKEN.time + 700, SPOKEN.time + 1500, SPOKEN.time + 2100), yours = SPOKEN.wait + 0.62 * lasts("wait"); // "for you"
  // How his body plays the lines: he starts back at the sight of you, leans in on "for you", and shakes his head at the parting.
  const sees = during(t, SPOKEN.back - 100, SPOKEN.back + 250, SPOKEN.back + 0.35 * lasts("back"), SPOKEN.back + 0.8 * lasts("back")), claimsYou = during(t, yours - 200, yours + 350, yours + 900, yours + 1900);
  const parting = during(t, SPOKEN.bye - 200, SPOKEN.bye + 500, SPOKEN.bye + lasts("bye"), SPOKEN.bye + lasts("bye") + 900);
  const greets = during(t, SPOKEN.back - 200, SPOKEN.back + 700, SPOKEN.back + 1900, SPOKEN.back + 3000), breathes = during(t, SPOKEN.back - 1000, SPOKEN.back - 250, SPOKEN.back - 150, SPOKEN.back + 500);
  return {
    lampL, lampR, spoken, veil, rounded: most("round"), stretch: most("wide"), press: most("press"), bite: most("bite"), march: march(t), full: 1 - soft(t, walk + 0.45 * (still - walk), still + 300),
    steady: 1 - 0.6 * soft(t, back, back + 900), // his face stays square to the visitor, whatever the pointer does
    near: START * (1 - stride((t - walk) / (still - walk), 0.1, 0.24)) + 0.44 * close + 0.1 * creep + 0.2 * yell - 0.05 * gather - 0.05 * sees + 0.07 * claimsYou,
    shade: 1 - 0.85 * soft(t, walk + 300, still - 500) + 0.6 * during(t, lunge - 1300, lunge, lunge, lunge + 1100) - 0.15 * soft(t, lunge, lunge + 1100),
    nod: 0.66 * bowed - 0.05 * greets - 0.06 * sees + 0.03 * claimsYou + 0.05 * parting - 0.13 * close + 0.2 * during(t, back + 300, back + 1200, shout - 500, shout - 50) - 0.2 * yell + 0.1 * during(t, choose, choose + 700, vanish - 900, vanish) + 0.14 * bows,
    tilt: 0.05 * greets + 0.13 * during(t, lunge + 1200, lunge + 2300, back - 1200, back - 200) + 0.07 * held * (1 - yell) - 0.06 * deals,
    bow: 0.09 * bowed + 0.05 * greets + 0.24 * close + 0.22 * yell + 0.26 * bows,
    turn: 0.14 * deals * watching * (1 - parting) + 0.09 * parting * Math.sin((t - SPOKEN.bye) / 330),
    gaze: [0.9 * deals * watching * (1 - sly) + 0.35 * held * (1 - yell) + 0.8 * wonder * (1 - deals) * Math.sin((t - cards) / 430), 0.9 * during(t, back + 500, back + 1200, shout - 600, shout - 200) - 0.7 * wonder * (1 - deals) + 0.5 * farewell - 0.45 * during(t, raise + 1500, raise + 2100, raise + 2300, raise + 3200)],
    right, left, clutch: during(t, yours, yours + 450, yours + 900, yours + 1700) + claims, // his fingers close on what he wants
    shake: amused * 2 - 1,
    watch: held, lid: during(t, back + 800, back + 1350, shout + 1600, shout + 2050), hour: soft(t, back + 900, shout - 380), ring: yell,
    lift: 0.19 * raised,
    hat: 0.3 * raised + 0.2 * soft(t, vanish + 600, vanish + 1600) + 0.08 * Math.sin(gone * 11) * soft(gone, 0.5, 0.75),
    // What he feels: cold on the walk, thrilled in your face, uneasy over the clock, wild at midnight, amused, awed by his own cards, and sorry to go.
    smirk: -0.3 + 0.75 * soft(t, raise + 2300, raise + 3500) + 0.55 * soft(t, lunge + 500, lunge + 1500) * (1 - 0.65 * talks) - 0.9 * during(t, back + 400, back + 1300, shout - 100, shout + 150) - 0.15 * gather - 0.35 * farewell - 0.55 * parting,
    grin: during(t, lunge + 500, lunge + 1300, back - 1500, back - 400) * (1 - 0.9 * talks) + 0.8 * chuckle + 1.1 * yell * (1 - 0.55 * talks) + joy + 0.7 * sly * (1 - parting),
    sad: 0.55 * during(t, back + 900, back + 1700, shout - 900, shout - 400) + 0.9 * farewell,
    inhale: gather + 0.4 * wonder + 0.55 * breathes, laugh: 0.8 * joy + 0.55 * chuckle, snap,
    brow: 0.7 * sees - 0.7 * claimsYou - 0.9 * (1 - soft(t, raise + 2100, raise + 3100)) + 0.35 * greets + 0.9 * during(t, lunge + 900, lunge + 1700, back - 1200, back) - gather + yell + 0.5 * joy + 0.9 * wonder - 0.5 * sly,
    wide: 0.7 * sees + during(t, lunge + 100, lunge + 900, lunge + 1700, lunge + 2700) + 1.2 * yell + 0.7 * wonder,
    squint: 0.45 * claimsYou + 0.5 * chuckle + 0.6 * joy,
    wink: during(t, back - 1650, back - 1450, back - 1320, back - 1050),
    close: Math.max(1 - awake, soft(t, vanish + 900, vanish + 1900)),
    open: 0.12 * joy + 0.22 * wonder + 0.3 * gather + shouting,
    flash: 0.06 + 0.7 * during(t, raise + 1100, raise + 1900, raise + 2300, raise + 3600) + 0.6 * during(t, lunge - 1200, lunge, back - 1300, back) + 0.6 * yell + 0.5 * snap + 0.6 * soft(t, vanish - 300, vanish + 900),
    gone, drop: 0.35 * soft(gone, 0.6, 1),
    quick: t < walk, // he takes his place while the stage is black
  };
}
