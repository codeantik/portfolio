"use client";

import { useEffect, useRef } from "react";

const INK = "#150c18", PAPER = "#e4deea", BLOOD = "#b8102c", BRIGHT = "#ff5c6c", GAS = "#cede62", DUSK = "#8d829c";
const font = (size) => `700 ${size.toFixed(1)}px ${getComputedStyle(document.documentElement).getPropertyValue("--font-gotisch")}, serif`;

// Each motif gets a scene { g, w, h, light, near } and returns draw(t, dt, still). `light` is the pointer or a slow wander.

// Loose letters: they drift, shy away from the pointer, and now and then gather into a whisper.
function letters(scene) {
  const { g, w, h } = scene;
  const words = ["write to me", "look closer", "who else is reading?"];
  const pool = "lokcserthgnwaidufmybvpLTWCAS?";
  const big = Math.min(64, w * 0.085), family = font(10).slice(font(10).indexOf("px") + 2);
  const bits = Array.from({ length: w < 768 ? 28 : 60 }, (_, i) => ({ x: Math.random() * w, y: Math.random() * h, vx: 0, vy: 0, a: Math.random() * 6, spin: Math.random() - 0.5, size: 20, char: pool[i % pool.length], drift: 0.6 + Math.random() }));
  let round = -1;
  const gather = (phrase) => {
    g.font = `700 ${big}px${family}`;
    const left = w / 2 - g.measureText(phrase).width / 2;
    const spots = [...phrase].flatMap((char, i) => (char === " " ? [] : [{ char, x: left + g.measureText(phrase.slice(0, i)).width + g.measureText(char).width / 2, y: Math.min(130, w * 0.08 + 50) }]));
    bits.forEach((b, i) => {
      b.goal = spots[i];
      if (spots[i]) b.char = spots[i].char;
    });
  };
  return (t, dt, still) => {
    const now = Math.floor(t / 9), phase = t % 9;
    if (now !== round) gather(words[(round = now) % words.length]);
    const together = still || (phase > 1.2 && phase < 6);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = PAPER;
    for (const b of bits) {
      const pull = together && b.goal;
      if (pull) {
        const k = still ? 1 : 1 - Math.exp(-dt * 3.4);
        b.x += (b.goal.x - b.x) * k;
        b.y += (b.goal.y - b.y) * k;
        b.a = Math.atan2(Math.sin(b.a), Math.cos(b.a)) * (1 - k);
        b.size += (big - b.size) * k;
        b.vx = b.vy = 0;
      } else {
        const dx = b.x - scene.light.x, dy = b.y - scene.light.y, far = Math.hypot(dx, dy) || 1;
        if (scene.near && far < 130) { b.vx += (dx / far) * dt * 420; b.vy += (dy / far) * dt * 420; }
        b.vx += (Math.sin(t * 0.4 + b.drift * 9) * 14 - b.vx) * dt;
        b.vy += (-16 * b.drift - b.vy) * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.a += b.spin * dt;
        b.size += (16 + b.drift * 14 - b.size) * Math.min(1, dt * 2);
        if (b.y < -40) { b.y = h + 40; b.x = Math.random() * w; }
      }
      g.save();
      g.translate(b.x, b.y);
      g.rotate(b.a);
      g.globalAlpha = pull ? 0.95 : 0.26;
      g.font = `700 ${b.size.toFixed(1)}px${family}`;
      g.fillText(b.char, 0, 0);
      g.restore();
    }
  };
}

// Threads of fate: run the pointer across one and it sounds. Cards hang from a few of them.
function threads(scene) {
  const { g, w, h } = scene;
  const ends = [[-0.02, 0.12, 1.02, 0.46], [-0.02, 0.42, 1.02, 0.08], [0.39, -0.03, 0.72, 1.03], [-0.02, 0.6, 1.02, 0.2], [0.58, 1.03, 1.02, 0.26], [0.5, -0.03, 1.02, 0.92], [0.88, -0.03, 0.6, 1.03], [-0.02, 0.86, 1.02, 0.66]];
  const lines = ends.slice(0, w < 768 ? 5 : 8).map(([x1, y1, x2, y2], i) => {
    const l = { x1: x1 * w, y1: y1 * h, x2: x2 * w, y2: y2 * h, amp: 0, at: 0.5, plucked: -9, auto: 0.5 + i * 0.9, side: 0 };
    return { ...l, long: Math.hypot(l.x2 - l.x1, l.y2 - l.y1) };
  });
  const hung = w < 768 ? [[1, 0.86, "eye"]] : [[1, 0.8, "eye"], [0, 0.66, "moon"], [5, 0.72, "key"]];
  const pluck = (l, at, t, amp) => Object.assign(l, { at: Math.min(0.92, Math.max(0.08, at)), plucked: t, amp });
  const point = (l, s, t) => {
    const age = t - l.plucked, shape = s < l.at ? s / l.at : (1 - s) / (1 - l.at);
    const off = l.amp * Math.exp(-age * 1.5) * Math.cos(age * 26) * Math.sin((shape * Math.PI) / 2) + Math.sin(t * 0.7 + l.long) * 3 * Math.sin(s * Math.PI);
    return [l.x1 + (l.x2 - l.x1) * s - ((l.y2 - l.y1) / l.long) * off, l.y1 + (l.y2 - l.y1) * s + ((l.x2 - l.x1) / l.long) * off];
  };
  const signs = {
    eye() {
      g.fillStyle = INK; g.beginPath(); g.moveTo(-17, 0); g.quadraticCurveTo(0, -20, 17, 0); g.quadraticCurveTo(0, 20, -17, 0); g.fill();
      g.fillStyle = BLOOD; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill();
    },
    moon() {
      g.fillStyle = BLOOD; g.beginPath(); g.arc(0, 0, 14, 0, 7); g.fill();
      g.fillStyle = PAPER; g.beginPath(); g.arc(6, -3, 11.5, 0, 7); g.fill();
    },
    key() {
      g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.arc(0, -13, 8, 0, 7); g.moveTo(0, -5); g.lineTo(0, 22); g.lineTo(8, 22); g.moveTo(0, 13); g.lineTo(7, 13); g.stroke();
    },
  };
  return (t, dt, still) => {
    g.lineCap = "round";
    for (const l of lines) {
      const dx = l.x2 - l.x1, dy = l.y2 - l.y1, p = scene.light;
      const side = Math.sign((p.x - l.x1) * dy - (p.y - l.y1) * dx), s = ((p.x - l.x1) * dx + (p.y - l.y1) * dy) / l.long ** 2;
      if (scene.near && l.side && side !== l.side && s > 0 && s < 1) pluck(l, s, t, 20);
      l.side = side;
      if (!still && t > l.auto) { l.auto = t + 6 + Math.random() * 8; pluck(l, 0.2 + Math.random() * 0.6, t, 11); }
      g.beginPath();
      for (let i = 0; i <= 48; i++) g.lineTo(...point(l, i / 48, t));
      g.strokeStyle = BLOOD; g.lineWidth = 1.6; g.globalAlpha = 0.7; g.stroke();
      const age = t - l.plucked;
      if (age < 1.6) for (const way of [-1, 1]) {
        const at = l.at + way * age * 0.55;
        if (at < 0 || at > 1) continue;
        g.globalAlpha = 1 - age / 1.6; g.fillStyle = GAS; g.beginPath(); g.arc(...point(l, at, t), 3.5, 0, 7); g.fill();
      }
    }
    g.globalAlpha = 1;
    for (const [n, s, sign] of hung) {
      const l = lines[n], age = t - l.plucked;
      g.save();
      g.translate(...point(l, s, t));
      g.rotate(Math.sin(t * 1.1 + n) * 0.06 + l.amp * 0.02 * Math.exp(-age) * Math.sin(age * 6));
      g.strokeStyle = DUSK; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 24); g.stroke();
      g.fillStyle = PAPER; g.fillRect(-27, 24, 54, 82);
      g.strokeStyle = BLOOD; g.lineWidth = 1.6; g.strokeRect(-22.5, 28.5, 45, 73);
      g.translate(0, 65);
      signs[sign]();
      g.restore();
    }
  };
}

// Moths with eyes on their wings, circling whatever light there is.
function moths(scene) {
  const { g, w, h } = scene;
  const reach = Math.min(1, w / 900);
  const all = Array.from({ length: w < 768 ? 10 : 22 }, (_, i) => ({ x: Math.random() * w, y: Math.random() * h, vx: 0, vy: 0, a: 0, size: (8 + (i % 5) * 4) * (0.6 + reach * 0.4), orbit: (70 + Math.random() * 230) * reach, way: i % 2 ? 1 : -1, beat: Math.random() * 6, mood: Math.random() * 9 }));
  return (t, dt, still) => {
    const { x, y } = scene.light, glow = g.createRadialGradient(x, y, 0, x, y, 260 * reach);
    glow.addColorStop(0, "rgb(228 222 234 / 0.26)");
    glow.addColorStop(1, "rgb(228 222 234 / 0)");
    g.fillStyle = glow;
    g.fillRect(0, 0, w, h);
    for (const m of all) {
      for (let n = still ? 120 : 1; n--; ) {
        const step = still ? 0.03 : dt, dx = x - m.x, dy = y - m.y, far = Math.hypot(dx, dy) || 1;
        const pull = Math.max(-1, Math.min(1, (far - m.orbit * (1 + 0.4 * Math.sin(t * 0.6 + m.mood))) / 90));
        m.vx += (((dx / far) * pull - (dy / far) * m.way * 0.8) * 150 + Math.sin(t * 5.3 + m.mood * 7) * 70 - m.vx) * step * 2.4;
        m.vy += (((dy / far) * pull + (dx / far) * m.way * 0.8) * 150 + Math.cos(t * 6.1 + m.mood * 5) * 70 - m.vy) * step * 2.4;
        m.x += m.vx * step;
        m.y += m.vy * step;
      }
      const heading = Math.atan2(m.vy, m.vx) + Math.PI / 2, s = m.size;
      m.a += Math.atan2(Math.sin(heading - m.a), Math.cos(heading - m.a)) * (still ? 1 : Math.min(1, dt * 5));
      m.beat += dt * (13 + 60 / s);
      g.save();
      g.translate(m.x, m.y);
      g.rotate(m.a);
      g.globalAlpha = 0.5 + Math.max(0, 1 - Math.hypot(x - m.x, y - m.y) / 340) * 0.5;
      for (const side of [-1, 1]) {
        g.save();
        g.scale(side * (0.35 + 0.65 * Math.abs(Math.cos(m.beat))), 1);
        g.fillStyle = DUSK; g.beginPath(); g.moveTo(0, s * 0.1); g.quadraticCurveTo(s * 1.1, s * 0.2, s * 0.95, s * 1.15); g.quadraticCurveTo(s * 0.3, s * 1.2, 0, s * 0.5); g.fill();
        g.fillStyle = PAPER; g.beginPath(); g.moveTo(0, -s * 0.35); g.quadraticCurveTo(s * 0.9, -s * 1.35, s * 1.75, -s * 0.85); g.quadraticCurveTo(s * 1.5, s * 0.25, 0, s * 0.35); g.fill();
        g.fillStyle = INK; g.beginPath(); g.arc(s * 0.95, -s * 0.42, s * 0.27, 0, 7); g.fill();
        g.fillStyle = BRIGHT; g.beginPath(); g.arc(s * 0.95, -s * 0.42, s * 0.14, 0, 7); g.fill();
        g.restore();
      }
      g.fillStyle = "#4a3a52"; g.beginPath(); g.ellipse(0, s * 0.1, s * 0.15, s * 0.62, 0, 0, 7); g.fill();
      g.restore();
    }
  };
}

const motifs = { letters, threads, moths };

// Something alive behind a section. It only runs while on screen, and holds one still picture with reduced motion.
// The fourth motif, the watchers, lives in the 3D layer (anime-stage.jsx).
export default function Drift({ motif, className = "" }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current, still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scene = { g: canvas.getContext("2d"), light: { x: 0, y: 0 } };
    let draw, pointer, frame, last, time = 0, seen = false;
    const paint = (dt) => {
      const { g, w, h, light } = scene, box = pointer && canvas.getBoundingClientRect();
      const x = pointer && pointer.x - box.left, y = pointer && pointer.y - box.top;
      scene.near = Boolean(pointer) && x > 0 && x < w && y > 0 && y < h;
      const goal = scene.near ? { x, y } : { x: w * (0.5 + 0.22 * Math.sin(time * 0.5)), y: h * (0.34 + 0.12 * Math.sin(time * 0.83)) };
      const k = still ? 1 : 1 - Math.exp(-dt * 6);
      light.x += (goal.x - light.x) * k;
      light.y += (goal.y - light.y) * k;
      g.clearRect(0, 0, w, h);
      draw(time, dt, still);
    };
    const tick = (now) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      paint((time += dt) && dt);
    };
    const play = () => {
      cancelAnimationFrame(frame);
      if (!draw || !seen) return;
      if (still) return paint(0.016);
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const size = async () => {
      await document.fonts.ready;
      if (!seen) return; // built when it is about to come into view
      const w = canvas.clientWidth, h = canvas.clientHeight, ratio = Math.min(devicePixelRatio, 1.5);
      if (!w || (w === scene.w && h === scene.h)) return;
      canvas.width = w * ratio;
      canvas.height = h * ratio;
      scene.g.setTransform(ratio, 0, 0, ratio, 0, 0);
      Object.assign(scene, { w, h, light: { x: w / 2, y: h / 3 } });
      draw = motifs[motif](scene);
      play();
    };
    const look = (e) => (pointer = e.pointerType === "touch" ? null : { x: e.clientX, y: e.clientY });
    const resized = new ResizeObserver(size);
    const watcher = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      play();
      size();
    }, { rootMargin: "150px" });
    resized.observe(canvas);
    watcher.observe(canvas);
    window.addEventListener("pointermove", look, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
      watcher.disconnect();
      window.removeEventListener("pointermove", look);
    };
  }, [motif]);

  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none absolute ${className}`} />;
}
