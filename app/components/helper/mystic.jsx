"use client";

import * as sound from "./sound";
import { useEffect, useRef, useState } from "react";
import { createMind, damp, trickPose } from "./mystic-mind";

const STILL = "/art/mystic-still.webp"; // a photo of the 3D figure, shown until it is ready
const BLINK = 300;
const clamp = (v, a = -1, b = 1) => Math.min(b, Math.max(a, v));
const TURN = Math.PI * 2;

// The 3D mystic: follows the pointer, does things of his own accord, and can be turned round by dragging.
// `lead` is the one in the opening, who performs the trick and has room around him to reach out of his frame.
const TICS = [
  { ms: 520, brow: 0.55 }, { ms: 700, brow: -0.35, nod: 0.02 }, { ms: 900, smirk: 0.3 }, { ms: 650, pucker: 0.5, nod: 0.03 },
  { ms: 1300, tilt: 0.05 }, { ms: 1500, inhale: 0.28 }, { ms: 900, fidget: 1 }, { ms: 1100, fidget: 1, brow: 0.2 }, { ms: 620, nod: 0.05 },
];

export default function Mystic({ alt, lead = false }) {
  const canvasRef = useRef(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = canvasRef.current, box = canvas.parentElement;
    const mind = createMind();
    let ticAt = 0, tic = { from: 0, ms: 1, side: 1 };
    const pose = { time: 0, breath: 0, blink: 0, shade: 0, gone: 0, veil: 0, stress: 0, clutch: 0, shake: 0, stretch: 0, press: 0, bite: 0, spin: 0, near: 0, x: 0, orb: 0, laugh: 0, bow: 0, body: 0, turn: 0, nod: 0, tilt: 0, hat: 0, lift: 0, drop: 0, smirk: 0, open: 0, brow: 0, wide: 0, wink: 0, pucker: 0, sad: 0, grin: 0, inhale: 0, fidget: 0, snap: 0, lampL: 0, lampR: 0, watch: 0, lid: 0, hour: 0, ring: 0, flash: 0, swing: 0, gaze: [0, 0], right: ["rest", 0], left: ["rest", 0] };
    const springs = {};
    let rig, stopped = false, seen = false, request = 0, last = 0;
    let trickAt = null, look = [0, 0], pointerAt = -Infinity, blinkAt = 1500, blinkFrom = -BLINK;
    let dart = [0, 0], dartAt = 0;
    let held = null, spun = 0, speed = 0, letGoAt = 0;

    const tick = (now) => {
      request = requestAnimationFrame(tick);
      const passed = Math.min(now - last, 60);
      last = now;
      const dt = (time) => 1 - Math.exp(-passed / time);
      if (now - pointerAt > 3500) look = [0, 0];
      if (now > blinkAt) {
        blinkFrom = now;
        blinkAt = now + (Math.random() < 0.2 ? 320 : 2200 + Math.random() * 3200);
      }
      const want = (trickAt !== null && trickPose(now - trickAt)) || (held ? {} : mind.think(now));
      const to = (key, goal, time) => (pose[key] = damp((springs[key] ??= [pose[key], 0]), goal, time * 1.7, passed / 1000));
      const fast = want.quick;
      pose.placing = fast;

      // Dragged round: he keeps turning when let go, then finds his way back to face you.
      if (!held) {
        spun += speed * passed;
        speed *= Math.exp(-passed / 420);
        if (now - letGoAt > 900) spun += (Math.round(spun / TURN) * TURN - spun) * dt(520);
      }
      pose.swing += (clamp(speed * 260) - pose.swing) * dt(140);
      pose.spin = spun + (want.spin ?? 0);
      pose.time = now / 1000;
      pose.breath = Math.sin(now / 900);
      pose.blink = Math.max(pose.blink * Math.exp(-passed / 60), Math.min(1, Math.sin(Math.PI * clamp((now - blinkFrom) / BLINK, 0, 1) ** 0.7) * 1.25), (want.squint ?? 0) * 0.55, want.close ?? 0);
      if (now > dartAt) { // eyes never rest on one point
        dart = [Math.random() * 0.24 - 0.12, Math.random() * 0.2 - 0.1];
        dartAt = now + 500 + Math.random() * 1600;
      }
      // Small things nobody asks him to do: a brow, a corner of the mouth, a swallow, a shoulder, a finger.
      if (now > ticAt) {
        const kind = TICS[Math.floor(Math.random() * TICS.length)];
        tic = { ...kind, from: now, side: Math.random() < 0.5 ? -1 : 1 };
        ticAt = now + kind.ms + 700 + Math.random() * 2200;
      }
      const small = Math.sin(Math.PI * clamp((now - tic.from) / tic.ms, 0, 1)) ** 2 * (want.gone ? 0 : 1), add = (key) => (tic[key] ?? 0) * small;
      // Speech moves the whole head a little, not only the lips.
      const spoken = want.spoken ?? 0;
      const away = Math.max(0, Math.cos(pose.spin)); // no neck-breaking looks over the shoulder
      const heed = 1 - (want.steady ?? 0); // how much of him follows the pointer
      pose.gaze.forEach((v, i) => (pose.gaze[i] = damp((springs[`gaze${i}`] ??= [0, 0]), clamp(look[i] * heed + dart[i] + (want.gaze?.[i] ?? 0)), 130, passed / 1000)));
      to("turn", (look[0] * 0.5 * away + Math.sin(now / 2300) * 0.03) * heed + (want.turn ?? 0), 260);
      to("nod", look[1] * 0.24 * away * heed + (want.nod ?? 0) + add("nod") + spoken * 0.075 + Math.sin(now / 1700) * 0.014, trickAt !== null ? 190 : 260);
      to("tilt", (want.tilt ?? 0) + add("tilt") * tic.side + spoken * 0.02 - look[0] * 0.03 * heed, 300);
      to("body", look[0] * 0.24 * away * heed + (want.turn ?? 0) * 0.4 + Math.sin(now / 3100) * 0.03 * heed, 560);
      to("near", want.near ?? 0, fast ? 45 : 180);
      to("x", want.x ?? 0, 180);
      to("bow", want.bow ?? 0, 260);
      to("shade", want.shade ?? 0, fast ? 45 : 160);
      for (const key of ["hat", "lift"]) to(key, want[key] ?? 0, 140);
      to("brow", (want.brow ?? 0) + add("brow") + spoken * 0.35 + 0.16 * Math.sin(now / 1900) * Math.sin(now / 730), 150);
      to("wide", want.wide ?? 0, 130);
      to("sad", want.sad ?? 0, 260);
      to("grin", want.grin ?? 0, 130);
      to("inhale", (want.inhale ?? 0) + add("inhale"), 150);
      to("wink", want.wink ?? 0, 40);
      to("fidget", add("fidget"), 90);
      to("pucker", (want.pucker ?? 0) + add("pucker") + (want.rounded ?? 0) * 0.8 + (want.talk ?? 0) * (0.5 + 0.5 * Math.sin(now / 190)), trickAt !== null ? 24 : 55);
      // Talking: syllables of uneven length and size.
      for (const key of ["stretch", "press", "bite"]) to(key, want[key] ?? 0, 24);
      const syllable = Math.max(0, 0.45 + 0.55 * Math.sin(now / 84) * Math.sin(now / 230 + 1) + 0.25 * Math.sin(now / 131));
      to("open", (want.open ?? 0) * (want.laugh && !want.spoken ? 0.75 + 0.25 * Math.sin(now / 42) : 1) + (want.talk ?? 0) * syllable * 0.5 + spoken * 1.1, trickAt !== null ? 22 : 70);
      to("stress", spoken, 110); // his hands and chest feel the weight of a word
      to("clutch", want.clutch ?? 0, 120);
      pose.shake = want.shake ?? Math.sin((now / 1000) * 24); // a laugh shakes him in its own rhythm
      for (const key of ["flash", "orb", "laugh", "veil", "lampL", "lampR"]) to(key, want[key] ?? 0, 110);
      to("smirk", add("smirk") + (trickAt !== null ? want.smirk : Math.max(want.smirk ?? 0, now - pointerAt < 3500 ? 0.9 : 0.6)), 200); // always a smile, warmer when someone is there
      for (const key of ["watch", "lid", "hour", "ring", "snap"]) pose[key] = want[key] ?? 0; // already smooth
      pose.drop = want.drop ?? 0;
      pose.march = want.march;
      pose.full = want.full ?? 0;
      pose.gone = want.gone ?? Math.max(0, pose.gone - passed / 2000); // he comes back the way he went
      pose.right = want.right ?? ["rest", 0];
      pose.left = want.left ?? ["rest", 0];
      rig.draw(pose, passed / 1000);
    };

    const run = () => {
      cancelAnimationFrame(request);
      request = rig && seen ? requestAnimationFrame(tick) : 0;
    };
    let retry, tries = 0;
    const start = async () => {
      try {
        const { createRig } = await import("./mystic-rig");
        const made = await createRig(canvas, lead ? 0.12 : 0);
        if (stopped) return made.dispose();
        rig = made;
        if (lead) made.onStep = (pace, near, side) => !pose.placing && trickAt === null && sound.step(pace, near, side);
        rig.draw(pose, 1);
        setLive(true);
        run();
        if (lead) window.dispatchEvent(new Event("mystic:ready"));
      } catch (error) {
        if (!stopped && ++tries < 4) return void (retry = setTimeout(start, tries * 2000)); // a dropped download
        console.warn("The 3D figure could not start, so the still picture stays.", error);
      }
    };
    let asked = false;
    const watcher = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (seen && !asked) {
        asked = true;
        if (document.readyState === "complete") start();
        else window.addEventListener("load", start, { once: true });
      }
      run();
    }, { rootMargin: "120px" });
    watcher.observe(box);

    const follow = (e) => {
      if (held) {
        const moved = e.clientX - held.x, passed = Math.max(8, e.timeStamp - held.at);
        const angle = (moved / box.clientWidth) * 3.6;
        spun += angle;
        speed = speed * 0.6 + (angle / passed) * 0.4;
        held = { x: e.clientX, at: e.timeStamp };
        return;
      }
      if (!seen || e.pointerType === "touch") return;
      const r = box.getBoundingClientRect();
      look = [clamp((e.clientX - r.left - r.width / 2) / (innerWidth * 0.4)), clamp((e.clientY - r.top - r.height * 0.4) / (innerHeight * 0.5))];
      pointerAt = performance.now();
    };
    const grab = (e) => {
      if (trickAt === null && e.button === 0) held = { x: e.clientX, at: e.timeStamp };
    };
    const drop = () => {
      if (!held) return;
      held = null;
      letGoAt = performance.now();
    };
    const obey = (e) => seen && mind.begin(e.detail, performance.now());
    const perform = (e) => {
      trickAt = e.detail === "start" ? performance.now() : null; // anything else brings him back
      if (trickAt !== null) spun = speed = 0;
      else { // he gathers from the embers where he belongs, wherever he was
        pose.gone = 1;
        for (const key of ["near", "x"]) [pose[key], springs[key]] = [0, [0, 0]];
      }
    };
    const lost = () => {
      setLive(false);
      if (lead) window.dispatchEvent(new Event("mystic:lost"));
    };
    box.addEventListener("pointerdown", grab);
    window.addEventListener("pointermove", follow, { passive: true });
    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", drop);
    window.addEventListener("mystic:act", obey);
    if (lead) window.addEventListener("mystic:trick", perform);
    canvas.addEventListener("webglcontextlost", lost);
    return () => {
      stopped = true;
      clearTimeout(retry);
      cancelAnimationFrame(request);
      watcher.disconnect();
      window.removeEventListener("load", start);
      box.removeEventListener("pointerdown", grab);
      window.removeEventListener("pointermove", follow);
      window.removeEventListener("pointerup", drop);
      window.removeEventListener("pointercancel", drop);
      window.removeEventListener("mystic:act", obey);
      window.removeEventListener("mystic:trick", perform);
      canvas.removeEventListener("webglcontextlost", lost);
      rig?.dispose();
    };
  }, [lead]);

  return (
    <>
      {/* One small file that must appear at once, so it skips next/image. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={STILL} alt={alt} draggable={false} className={`absolute inset-0 h-full w-full object-contain object-bottom ${live ? "opacity-0" : ""} ${lead ? "portrait-fade" : ""}`} />
      <canvas ref={canvasRef} aria-hidden="true" className={`pointer-events-none absolute max-w-none ${lead ? "canvas-lead portrait-fade -left-1/2 bottom-0 h-[112%] w-[200%]" : "inset-0 h-full w-full"} ${live ? "" : "invisible"}`} />
    </>
  );
}
