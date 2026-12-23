// What is left of him: small things from his world, thrown up and drifting down. One canvas, gone when the last piece has landed.
const COLORS = { paper: "#ece6f2", ink: "#160d1a", blood: "#d8323f", amber: "#ffb256", gas: "#cfe36a" };
const eye = (c, r) => { c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, -r * 1.05, r, 0); c.quadraticCurveTo(0, r * 1.05, -r, 0); c.closePath(); };
const dot = (c, r) => { c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); };
const SHAPES = {
  card(c) {
    c.fillStyle = COLORS.paper; c.beginPath(); c.roundRect(-15, -24, 30, 48, 3); c.fill();
    c.strokeStyle = COLORS.blood; c.lineWidth = 1.6; c.strokeRect(-11.5, -20.5, 23, 41);
    c.fillStyle = COLORS.ink; eye(c, 8.5); c.fill(); c.fillStyle = COLORS.blood; dot(c, 3);
  },
  star(c) { c.fillStyle = COLORS.amber; c.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 4.5 : 17, a = (i * Math.PI) / 4; c.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } c.fill(); },
  moon(c) { c.fillStyle = COLORS.blood; c.beginPath(); c.arc(0, 0, 14, 0.6, 5.68); c.quadraticCurveTo(-7, 0, 11.6, 7.9); c.fill(); },
  eye(c) { c.fillStyle = COLORS.paper; eye(c, 15); c.fill(); c.fillStyle = COLORS.blood; dot(c, 5.6); c.fillStyle = COLORS.ink; dot(c, 2.4); },
  moth(c) { c.fillStyle = COLORS.gas; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, -2); c.quadraticCurveTo(s * 18, -18, s * 17, -1); c.quadraticCurveTo(s * 10, 5, s * 10, 13); c.quadraticCurveTo(s * 3, 10, 0, 4); c.fill(); } },
  numeral(c, i) { c.fillStyle = COLORS.paper; c.font = "700 21px Georgia, serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(["XII", "V", "IX", "I", "X"][i % 5], 0, 0); },
  ember(c) { const g = c.createRadialGradient(0, 0, 0, 0, 0, 12); g.addColorStop(0, "#fff0c8"); g.addColorStop(0.3, COLORS.amber); g.addColorStop(1, "rgba(255,110,30,0)"); c.fillStyle = g; dot(c, 12); },
};
const MIX = ["card", "ember", "star", "card", "moon", "ember", "eye", "numeral", "card", "ember", "moth", "star"];

// Prepares the pieces and returns `start(x, y)`, so nothing heavy happens at the moment they fly.
export function prepareShower(section) {
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d"), dpr = Math.min(devicePixelRatio, 2);
  const w = section.clientWidth, h = section.clientHeight;
  canvas.className = "trick-shower";
  canvas.setAttribute("aria-hidden", "true");
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  section.append(canvas);
  const sprites = {};
  const sprite = (name, i) => (sprites[name + (name === "numeral" ? i % 5 : "")] ??= (() => {
    const o = document.createElement("canvas");
    o.width = o.height = 128;
    const s = o.getContext("2d");
    s.setTransform(2, 0, 0, 2, 64, 64);
    SHAPES[name](s, i);
    return o;
  })());
  // Half burst out of him, half follow from above, so the whole stage fills.
  const count = Math.round(Math.min(190, 70 + w / 10)), power = Math.min(w, 1500);
  const pieces = Array.from({ length: count }, (_, i) => {
    const name = MIX[i % MIX.length], burst = i % 2 === 0, a = -Math.PI / 2 + (Math.random() - 0.5) * 2.5, v = power * (0.45 + Math.random() * 0.75);
    return { image: sprite(name, i), name, burst, x: Math.random() * w, y: -40 - Math.random() * h * 0.7, vx: burst ? Math.cos(a) * v : 0, vy: burst ? Math.sin(a) * v * 0.9 : 40, wait: burst ? Math.random() * 0.16 : 0.5, size: 0.55 + Math.random() * 0.75, turn: Math.random() * 6, spin: (Math.random() - 0.5) * 5, flip: Math.random() * 6, tumble: 2 + Math.random() * 4, fall: 70 + Math.random() * 90, sway: 20 + Math.random() * 45 };
  });
  for (const image of Object.values(sprites)) c.drawImage(image, 0, 0); // uploads them now
  c.clearRect(0, 0, canvas.width, canvas.height);
  let last, age = 0, request;
  const stop = () => { cancelAnimationFrame(request); canvas.remove(); };
  const draw = (now) => {
    const s = Math.min(0.04, (now - last) / 1000);
    last = now;
    age += s;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    let left = 0;
    for (const p of pieces) {
      if (age < p.wait) { left++; continue; }
      const slow = Math.exp(-2.1 * s);
      p.vx *= slow;
      p.vy = p.fall + (p.vy - p.fall) * slow;
      p.x += (p.vx + Math.sin(age * 1.7 + p.flip) * p.sway) * s;
      p.y += p.vy * s * (p.name === "ember" ? 0.55 : 1);
      p.turn += p.spin * s * 0.5;
      p.flip += p.tumble * s;
      const alpha = Math.min(1, Math.max(0, 9.5 - age) / 1.8) * (p.name === "ember" ? 0.6 + 0.4 * Math.sin(age * 9 + p.sway) : 1);
      if (p.y > h + 40 || alpha <= 0) continue;
      left++;
      const cos = Math.cos(p.turn) * p.size, sin = Math.sin(p.turn) * p.size, flat = p.name === "ember" ? 1 : Math.cos(p.flip);
      c.globalAlpha = alpha;
      c.setTransform(cos * flat * dpr, sin * flat * dpr, -sin * dpr, cos * dpr, p.x * dpr, p.y * dpr);
      c.drawImage(p.image, -32, -32, 64, 64);
    }
    if (left) request = requestAnimationFrame(draw);
    else stop();
  };
  const start = (x, y) => {
    for (const p of pieces) if (p.burst) Object.assign(p, { x, y });
    last = performance.now();
    request = requestAnimationFrame(draw);
  };
  return { start, stop };
}
