"use client";

import { useEffect, useRef, useState } from "react";

// Lamplight that follows the pointer behind the page, and a sigil wherever you click or tap.
export default function Lantern() {
  const light = useRef(null);
  const [sigils, setSigils] = useState([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let id = 0;
    const move = (e) => {
      light.current.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    };
    const draw = (e) => {
      const next = { id: ++id, x: e.clientX, y: e.clientY };
      setSigils((list) => [...list.slice(-4), next]);
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", draw);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", draw);
    };
  }, []);

  return (
    <>
      <div ref={light} aria-hidden="true" className="lantern" />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[90] overflow-hidden">
        {sigils.map((s) => (
          <svg key={s.id} viewBox="-50 -50 100 100" className="sigil" style={{ left: s.x, top: s.y }} onAnimationEnd={() => setSigils((list) => list.filter((x) => x.id !== s.id))}>
            <circle r="46" />
            <circle r="34" strokeDasharray="3 5" />
            <path d="M0 -34L29.4 17H-29.4ZM0 34L29.4 -17H-29.4ZM-14 0Q0 -12 14 0Q0 12 -14 0Z" />
            <circle r="3" />
          </svg>
        ))}
      </div>
    </>
  );
}
