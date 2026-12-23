"use client";

import { m, useReducedMotion } from "framer-motion";

const letter = {
  hidden: { opacity: 0, y: "0.45em", rotateX: -95 },
  show: { opacity: 1, y: 0, rotateX: 0, transition: { duration: 1, ease: [0.16, 1, 0.3, 1] } },
};

// A chapter title: its letters stand up one after another, like cards on a table.
export default function SectionHeading({ children, className = "" }) {
  const reduced = useReducedMotion();
  return (
    <m.h2
      aria-label={children}
      className={`mb-12 text-[15vw] leading-[0.9] sm:text-8xl lg:mb-16 lg:text-[10rem] ${className}`}
      initial={reduced ? false : "hidden"}
      whileInView="show"
      transition={{ staggerChildren: 0.035 }}
      viewport={{ once: true, margin: "-60px" }}
    >
      {children.split(" ").flatMap((word, i) => [
        i > 0 && " ",
        <span key={word} aria-hidden="true" className="inline-block whitespace-nowrap">
          {[...word].map((char, j) => <m.span key={j} variants={letter} style={{ transformPerspective: 700 }} className="inline-block origin-bottom">{char}</m.span>)}
        </span>,
      ])}
    </m.h2>
  );
}
