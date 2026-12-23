"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { jumpTo } from "./motion-root";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
let running = false;

// Resolves once a few frames in a row have been on time, or after half a second.
const settled = () => new Promise((done) => {
  const began = performance.now();
  let last = began, calm = 0;
  const frame = (now) => {
    calm = now - last < 24 ? calm + 1 : 0;
    last = now;
    if (calm >= 4 || now - began > 500) done();
    else requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
});

// The way between chapters leads through an eye: its lids close over the page, `arrive` moves the visitor in the dark,
// the eye opens, looks around and finds them, the chapter's name rises, and the lids part again. Only transform and opacity move.
// With `landing` (the box of a moon already in the scene) a crimson moon rises from (x, y) and flies into place instead.
export async function travel({ x, y, name, arrive, landing }) {
  if (still()) return arrive();
  if (running) return;
  running = true;
  const stage = document.querySelector(".eclipse");
  const [moon, upper, lower, eye, title] = stage.children, iris = eye.querySelector("g g");
  const cover = (Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 2.1) / 200;
  const at = (px, py, scale, opacity = 1) => ({ transform: `translate(${px}px, ${py}px) scale(${scale})`, opacity });
  const go = (el, frames, duration, easing, delay = 0) => el.animate(frames, { duration, easing, delay, fill: "both" });
  const playing = [];
  const run = (...args) => {
    const animation = go(...args);
    playing.push(animation);
    return animation.finished;
  };
  try {
    title.textContent = name ?? "";
    stage.style.visibility = "visible";
    if (landing) {
      await run(moon, [at(x, y, 0), at(x, y, cover)], 460, "cubic-bezier(0.65, 0, 0.25, 1)");
      arrive();
      await wait(80);
      const box = landing();
      const rest = [box.left + box.width / 2, box.top + box.height / 2, box.width / 200];
      await run(moon, [at(x, y, cover), at(...rest)], 1100, "cubic-bezier(0.6, 0, 0.1, 1)");
      await run(moon, [at(...rest), at(...rest, 0)], 450, "ease-out");
      return;
    }
    const shut = "cubic-bezier(0.6, 0, 0.2, 1)", soft = "cubic-bezier(0.16, 1, 0.3, 1)", calm = "cubic-bezier(0.65, 0, 0.35, 1)";
    run(upper, [{ transform: "translateY(-100%)" }, { transform: "none" }], 480, shut);
    await run(lower, [{ transform: "translateY(100%)" }, { transform: "none" }], 480, shut);
    await arrive();
    await settled(); // the new chapter does its loading behind closed lids
    run(eye, [{ transform: "scale(1, 0)", opacity: 1 }, { transform: "none", opacity: 1 }], 620, soft);
    run(iris, [{ transform: "translateX(-24px)" }, { offset: 0.2, transform: "translateX(-24px)", easing: calm }, { offset: 0.6, transform: "translateX(22px)", easing: calm }, { transform: "none" }], 1000, "linear");
    run(title, [{ transform: "translateY(35%)", opacity: 0 }, { transform: "none", opacity: 1 }], 800, soft, 120);
    await wait(980);
    run(title, [{ transform: "none", opacity: 1 }, { transform: "translateY(18%)", opacity: 0 }], 320, calm);
    run(eye, [{ transform: "none", opacity: 1 }, { transform: "scale(1.5)", opacity: 0 }], 460, calm);
    run(upper, [{ transform: "none" }, { transform: "translateY(-100%)" }], 820, calm, 160);
    await run(lower, [{ transform: "none" }, { transform: "translateY(100%)" }], 820, calm, 160);
  } finally {
    stage.style.visibility = "hidden";
    playing.forEach((a) => a.cancel());
    running = false;
  }
}

// Links to a section on this page, or to another page of the site, travel through the eye.
export default function Eclipse() {
  const router = useRouter(), path = usePathname();
  const arrived = useRef(null);
  useEffect(() => arrived.current?.(), [path]);

  useEffect(() => {
    const jump = (e) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target.closest?.("a[href]");
      if (!link || link.target === "_blank" || link.origin !== location.origin || still()) return;
      if (link.pathname !== location.pathname) {
        e.preventDefault();
        travel({
          x: e.clientX, y: e.clientY, name: link.dataset.chapter ?? link.textContent,
          arrive: () => new Promise((done) => {
            arrived.current = done;
            setTimeout(done, 4000); // never keep the eye shut because of a slow connection
            router.push(link.pathname + link.hash);
          }),
        });
        return;
      }
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;
      e.preventDefault(); // the framework's own link handling sees this and leaves the click alone
      travel({
        x: e.clientX || innerWidth / 2,
        y: e.clientY,
        name: target.dataset.chapter ?? target.querySelector("h2")?.textContent,
        arrive() {
          history.pushState(null, "", link.hash);
          jumpTo(target.getBoundingClientRect().top + scrollY - 72); // clears the sticky nav
          target.setAttribute("tabindex", "-1");
          target.focus({ preventScroll: true });
        },
      });
    };
    document.addEventListener("click", jump, true);
    return () => document.removeEventListener("click", jump, true);
  }, [router]);

  return (
    <div aria-hidden="true" className="eclipse">
      <span className="eclipse-disc bg-blood" />
      <span className="eclipse-lid" />
      <span className="eclipse-lid eclipse-lower" />
      <svg className="eclipse-eye" viewBox="-110 -66 220 132">
        <clipPath id="eclipse-almond"><path d="M-100 0C-52-58 52-58 100 0 52 58-52 58-100 0Z" /></clipPath>
        <g clipPath="url(#eclipse-almond)">
          <rect x="-110" y="-66" width="220" height="132" className="fill-paper" />
          <g>
            <circle r="42" className="fill-blood" />
            <circle r="33" fill="none" strokeWidth="1.5" strokeDasharray="2 5" className="stroke-ink" />
            <path d="M0-39Q11 0 0 39-11 0 0-39Z" className="fill-ink" />
            <circle cx="-15" cy="-16" r="5" className="fill-paper" />
          </g>
          <path d="M-100 0C-52-58 52-58 100 0 52-34-52-34-100 0Z" className="fill-ink" opacity="0.35" />
        </g>
      </svg>
      <span className="eclipse-title" />
    </div>
  );
}
