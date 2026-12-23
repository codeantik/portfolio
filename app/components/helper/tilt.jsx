"use client";

import { m, useMotionValue, useReducedMotion, useSpring } from "framer-motion";

// 3D tilt towards the pointer. Touch and reduced-motion users get a still card.
export default function Tilt({ children, className, max = 10 }) {
  const reduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(x, { stiffness: 160, damping: 18 });
  const rotateY = useSpring(y, { stiffness: 160, damping: 18 });

  const move = (e) => {
    if (reduced || e.pointerType === "touch") return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--gx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--gy", `${e.clientY - r.top}px`);
    x.set(-((e.clientY - r.top) / r.height - 0.5) * max);
    y.set(((e.clientX - r.left) / r.width - 0.5) * max);
  };
  const leave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <m.div
      className={`tilt ${className ?? ""}`}
      onPointerMove={move}
      onPointerLeave={leave}
      style={{ rotateX, rotateY, transformPerspective: 900, transformStyle: "preserve-3d" }}
    >
      {children}
    </m.div>
  );
}
