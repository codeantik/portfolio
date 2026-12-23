"use client";

import { m, useReducedMotion } from "framer-motion";

const from = {
  up: { y: 64, rotateX: 16 },
  down: { y: -64, rotateX: -16 },
  left: { x: 72, rotateY: -14 },
  right: { x: -72, rotateY: 14 },
  none: {},
};

// Content swings in through depth and settles. Only transform and opacity move, so the browser never re-lays the page.
export default function FadeIn({ children, className, delay = 0, direction = "up", fullWidth = false }) {
  const reduced = useReducedMotion();
  return (
    <m.div
      className={className}
      style={{ transformPerspective: 1100, ...(fullWidth && { width: "100%" }) }}
      initial={reduced ? false : { opacity: 0, ...from[direction] }}
      whileInView={{ opacity: 1, x: 0, y: 0, rotateX: 0, rotateY: 0 }}
      transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay }}
      viewport={{ once: true, margin: "-60px" }}
    >
      {children}
    </m.div>
  );
}
