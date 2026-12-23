"use client";

import SectionHeading from "@/app/components/helper/section-heading";
import { softSkills } from "@/utils/data/soft-skills";
import { m, useReducedMotion } from "framer-motion";
import { useRef, useState } from "react";

const count = softSkills.length;
const shadowAt = (i) => `${-16 - (i / (count - 1)) * 88}%`; // new moon to full moon
const glide = { duration: 0.9, ease: [0.16, 1, 0.3, 1] };

// Five phases of one moon, each a claim with its proof. It turns by itself; tap a phase or swipe to choose.
export default function SoftSkills() {
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const reduced = useReducedMotion();
  const touchedAt = useRef(null);
  const choose = (i) => {
    setAuto(false);
    setActive((i + count) % count);
  };
  const swipe = (e) => {
    const from = touchedAt.current, to = e.changedTouches[0];
    touchedAt.current = null;
    if (!from) return;
    const dx = to.clientX - from.x;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(to.clientY - from.y) * 1.5) choose(active - Math.sign(dx));
  };

  return (
    <section id="soft-skills" className="phases relative z-50 py-20 lg:py-32">
      <SectionHeading>Beyond the Code</SectionHeading>
      <div
        className="grid gap-8 md:grid-cols-[1.1fr_1fr] md:items-center lg:gap-16"
        onTouchStart={(e) => (touchedAt.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
        onTouchEnd={swipe}
      >
        <div aria-hidden="true" className="phase-glow mx-auto w-[min(38svh,68vw)] md:order-2 md:w-[min(62svh,38vw,34rem)]">
          <m.div initial={false} animate={{ rotate: active * 7 - 14 }} transition={glide} className="phase-moon">
            <span className="absolute left-[16%] top-[18%] h-[20%] w-[26%] rounded-full bg-ink/15" />
            <span className="absolute left-[60%] top-[60%] h-[24%] w-[22%] rounded-full bg-ink/15" />
            <span className="absolute left-[26%] top-[70%] h-[11%] w-[15%] rounded-full bg-ink/15" />
            <m.span initial={false} animate={{ x: shadowAt(active) }} transition={{ ...glide, duration: 1.4 }} className="absolute inset-[-2%] rounded-full bg-ink/90" />
            {softSkills.map((skill, i) => (
              <m.span key={skill.id} initial={false} animate={{ opacity: i === active ? 1 : 0, scale: i === active ? 1 : 0.86 }} transition={{ ...glide, delay: i === active ? 0.18 : 0, duration: i === active ? 0.9 : 0.25 }} className="absolute inset-0 grid place-items-center px-[12%] text-center font-brush text-[min(9svh,11vw)] font-bold leading-[0.9] md:text-[min(11svh,5.4vw)]">{skill.proof}</m.span>
            ))}
          </m.div>
        </div>
        <div>
          {/* All five share one cell, so the page never jumps when they change. */}
          <ul className="grid">
            {softSkills.map((skill, i) => (
              <m.li
                key={skill.id}
                aria-hidden={i !== active}
                initial={false}
                animate={{ opacity: i === active ? 1 : 0, y: i === active ? 0 : i < active ? -36 : 36, rotateX: i === active ? 0 : i < active ? 20 : -20 }}
                transition={{ ...glide, delay: i === active ? 0.18 : 0, duration: i === active ? 0.9 : 0.25 }}
                style={{ transformPerspective: 900 }}
                className="col-start-1 row-start-1 origin-bottom-left"
              >
                <h3 className="text-[13vw] leading-[0.9] sm:text-7xl md:text-6xl lg:text-8xl">{skill.title}</h3>
                <p className="mt-4 max-w-[32rem] text-xl lg:mt-6 lg:text-2xl">{skill.description}</p>
              </m.li>
            ))}
          </ul>
          <div role="group" aria-label="Choose a phase" className="mt-8 flex gap-2 lg:mt-12">
            {softSkills.map((skill, i) => (
              <button key={skill.id} type="button" aria-label={skill.title} aria-pressed={i === active} onClick={() => choose(i)} className="relative grid h-14 w-14 place-items-center">
                <svg aria-hidden="true" viewBox="0 0 40 40" className={`w-9 transition-transform duration-500 ${i === active ? "scale-125" : ""}`}>
                  <clipPath id={`phase-${i}`}><circle cx="20" cy="20" r="17" /></clipPath>
                  <circle cx="20" cy="20" r="17" className="fill-blood" />
                  <circle cx={20 - 6 - (i / (count - 1)) * 30} cy="20" r="17.5" clipPath={`url(#phase-${i})`} className="fill-ink" />
                  <circle cx="20" cy="20" r="18" fill="none" strokeWidth="1.5" className={i === active ? "stroke-gas" : "stroke-paper/60"} />
                </svg>
                {auto && !reduced && i === active && <span className="phase-timer" onAnimationEnd={() => setActive((i + 1) % count)} />}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
