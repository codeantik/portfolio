"use client";

import { LazyMotion } from "framer-motion";
import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

const features = () => import("./motion-features").then((m) => m.default); // arrives after the page itself
let lenis;

// Move straight to a height on the page, whoever is in charge of scrolling.
export function jumpTo(y) {
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
  else window.scrollTo({ top: y, behavior: "instant" });
}

// Scrolling and the 3D layer share one clock, so the moon and cards stay glued to the page.
// It also puts scenes to sleep while they are out of sight (see [data-away] in globals.css).
export default function MotionRoot({ children }) {
  const path = usePathname();

  useEffect(() => {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) lenis = new Lenis({ autoRaf: true, lerp: 0.13 });
    return () => {
      lenis?.destroy();
      lenis = undefined;
    };
  }, []);

  useEffect(() => {
    const watcher = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => target.toggleAttribute("data-away", !isIntersecting)), { rootMargin: "150px" });
    document.querySelectorAll("main section, footer").forEach((el) => watcher.observe(el));
    return () => watcher.disconnect();
  }, [path]);

  return <LazyMotion features={features} strict>{children}</LazyMotion>;
}
