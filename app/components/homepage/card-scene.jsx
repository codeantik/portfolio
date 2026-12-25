"use client";

import { animate, m, useInView, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { Cloth, Mist, Moon, Ridge } from "@/app/components/helper/night";

const coat = [
  "M176 168C160 220 150 290 138 372L190 384L236 380C290 392 330 372 384 392C350 350 320 300 262 262C246 220 240 190 232 168Z",
  "M176 168C160 220 152 290 146 376L192 386L240 384C286 372 340 400 398 356C346 344 310 300 260 256C246 220 240 190 232 168Z",
  "M176 168C160 220 148 290 134 368L190 382L234 382C280 400 322 392 370 420C348 364 318 312 264 268C246 220 240 190 232 168Z",
];
// The mystic, seen from behind against the moon.
function Mystic() {
  return (
    <svg aria-hidden="true" viewBox="0 0 480 500" className="absolute bottom-[9%] left-1/2 h-[62%] -translate-x-1/2 overflow-visible">
      <path fill="#08080a" d="M168 360L160 494H194L206 392L222 494H256L240 360Z" />
      <Cloth frames={coat} duration={3} fill="#08080a" />
      <path fill="#08080a" d="M178 160Q204 142 232 160L252 178Q266 214 262 258L250 284L238 280L240 220L172 216L150 262L124 296L112 288L132 246Q142 196 156 178Z" />
      <path fill="#08080a" d="M184 160L182 138Q204 148 226 138L226 160Z" />
      <path fill="#08080a" d="M156 92Q204 106 252 88L250 82Q240 84 232 84L240 8Q204 0 170 12L178 88Q166 88 156 86Z" />
      <path fill="#08080a" d="M178 116Q170 92 184 80Q180 70 192 72Q200 60 210 70Q224 62 226 76Q240 80 232 96Q240 108 230 118Q230 138 204 146Q180 138 178 116Z" />
      <path fill="#08080a" d="M182 88H226V136H182ZM112 284Q104 296 110 306Q120 312 126 298Z" />
    </svg>
  );
}

function Shot({ scale, className, style }) {
  return (
    <m.div className={`night absolute inset-0 overflow-hidden ${className}`} style={style}>
      <m.div className="absolute inset-0 will-change-transform" style={{ scale }}>
        <Moon className="absolute left-1/2 top-[8%] h-[72%] -translate-x-1/2" />
        <Ridge far className="h-[34%]" />
        <Mist className="h-1/2" />
        <Mystic />
        <Ridge className="h-[22%]" />
      </m.div>
    </m.div>
  );
}

const soft = { ease: (t) => 1 - (1 - t) ** 3 };

// A short film that starts when it comes into view: the cards storm past, a flash, and the night parts onto the next chapter.
// helper/anime-stage.jsx reads `progress` from the element to fly the 3D cards.
export default function CardScene() {
  const ref = useRef(null);
  const hydrated = useSyncExternalStore(() => () => {}, () => true, () => false);
  const reduced = useReducedMotion() && hydrated; // the server cannot know, so the first render must match the film it sent
  const seen = useInView(ref, { once: true, amount: 0.55 });
  const p = useMotionValue(0);
  const scale = useTransform(p, [0, 0.56], [1, 1.35]);
  const before = useTransform(p, [0, 0.08, 0.36, 0.44], [0, 1, 1, 0]);
  const flash = useTransform(p, [0.5, 0.55, 0.68], [0, 1, 0]);
  const left = useTransform(p, [0.55, 0.92], ["0%", "-52%"], soft);
  const right = useTransform(p, [0.55, 0.92], ["0%", "52%"], soft);
  const after = useTransform(p, [0.6, 0.76], [0, 1]);

  useEffect(() => {
    if (!seen || reduced) return;
    const film = animate(p, 1, { duration: 5.4, ease: "linear", onUpdate: (value) => { if (ref.current) ref.current.progress = value; } });
    return () => film.stop();
  }, [seen, reduced, p]);

  if (reduced) return <div className="relative mx-[calc(50%-50vw)] h-[70svh]"><Shot scale={1} className="" /></div>;

  return (
    <section ref={ref} data-storm="" aria-label="Interlude" className="relative z-50 mx-[calc(50%-50vw)] h-[100svh] overflow-hidden bg-ink">
      <div className="absolute inset-0 text-paper">
        <div aria-hidden="true" className="speed-lines absolute -inset-[30%] text-paper/10" />
        <m.p style={{ opacity: after }} className="absolute inset-0 grid place-content-center px-6 text-center font-brush text-5xl font-bold lg:text-8xl">
          <span aria-hidden="true" className="sfx mb-4 text-8xl lg:text-[14rem]">Fate</span>
          Now, the work.
        </m.p>
      </div>
      <Shot scale={scale} className="[clip-path:inset(0_50%_0_0)]" style={{ x: left }} />
      <Shot scale={scale} className="[clip-path:inset(0_0_0_50%)]" style={{ x: right }} />
      <m.p style={{ opacity: before }} className="absolute inset-x-0 top-[16%] px-6 text-center font-brush text-5xl font-bold text-paper [text-shadow:0_2px_18px_#000] lg:text-8xl">The cards are drawn.</m.p>
      <m.div aria-hidden="true" style={{ opacity: flash }} className="pointer-events-none absolute inset-0 bg-blood-bright mix-blend-screen" />
    </section>
  );
}
