"use client";

import { m, useMotionValueEvent, useScroll, useTransform } from "framer-motion";
import { useState } from "react";
import { travel } from "./eclipse";
import { jumpTo } from "./motion-root";
import { touch } from "./secret";

// A pocket moon. It fills as you read, an eye opens in it when you come near, and it carries you back to the first night.
export default function ScrollToTop() {
  const { scrollY, scrollYProgress } = useScroll();
  const [shown, setShown] = useState(false);
  const shadow = useTransform(scrollYProgress, [0, 0.97], ["0%", "-104%"]);
  const dial = useTransform(scrollYProgress, [0, 1], [0, 360]);
  useMotionValueEvent(scrollY, "change", (y) => setShown(y > innerHeight * 0.6));

  const rise = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    touch("moon", e.currentTarget);
    travel({
      x: box.left + box.width / 2,
      y: box.top + box.height / 2,
      arrive: () => jumpTo(0),
      landing: () => document.querySelector("[data-moon]")?.getBoundingClientRect(),
    });
  };

  return (
    <button type="button" aria-label="Back to top" onClick={rise} className={`pocket-moon ${shown ? "" : "pocket-moon-set"}`}>
      <m.svg aria-hidden="true" viewBox="-50 -50 100 100" style={{ rotate: dial }} className="absolute inset-0">
        {Array.from({ length: 12 }, (_, i) => <path key={i} d={i % 3 ? "M0 -47V-43" : "M0 -48V-40"} transform={`rotate(${i * 30})`} />)}
      </m.svg>
      <span className="pocket-moon-disc">
        <m.span style={{ x: shadow }} className="absolute inset-[-2%] rounded-full bg-ink" />
        <svg aria-hidden="true" viewBox="0 0 40 40" className="pocket-moon-eye"><path d="M4 20Q20 6 36 20Q20 34 4 20Z" /><circle cx="20" cy="20" r="5.5" /></svg>
      </span>
    </button>
  );
}
