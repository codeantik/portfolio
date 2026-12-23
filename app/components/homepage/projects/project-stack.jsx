"use client";

import { m, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import Tilt from "@/app/components/helper/tilt";
import ProjectCard from "./project-card";

const FEATURED = 6;

// A tarot spread: a deck to swipe through on phones, a grid on wider screens. Each card turns over as it comes in.
export default function ProjectStack({ projects }) {
  const [all, setAll] = useState(false);
  const reduced = useReducedMotion();
  const rest = projects.slice(FEATURED);

  return (
    <>
      <div className="deck grid gap-8 max-md:-mx-6 max-md:snap-x max-md:snap-mandatory max-md:auto-cols-[84%] max-md:grid-flow-col max-md:gap-4 max-md:overflow-x-auto max-md:px-6 max-md:py-4 sm:max-md:-mx-12 sm:max-md:auto-cols-[60%] sm:max-md:px-12 lg:grid-cols-2">
        {projects.slice(0, FEATURED).map((project, i) => {
          const card = <ProjectCard project={project} number={i + 1} />;
          return (
            // The wrapper is what gets observed: a card turned edge-on has no width to detect.
            <m.div key={project.id} className="snap-center" initial={reduced ? false : "back"} whileInView="face" viewport={{ once: true, amount: 0.15 }}>
              <m.div
                className="h-full"
                variants={{ back: { rotateY: 90, y: 60 }, face: { rotateY: 0, y: 0 } }}
                transition={{ type: "spring", stiffness: 140, damping: 16, delay: (i % 2) * 0.12 }}
                style={{ transformPerspective: 1200 }}
              >
                <Tilt className="h-full" max={9}>
                  <Link href={`/projects/${project.slug}`} data-chapter={project.name} className="block h-full transform-3d">{card}</Link>
                </Tilt>
              </m.div>
            </m.div>
          );
        })}
      </div>

      {all && (
        <ul id="more-projects" className="mt-16">
          {rest.map((project) => {
            const href = project.demo || project.code;
            return (
              <li key={project.id} className="grid gap-2 border-t border-paper/25 py-6 lg:grid-cols-[22rem_1fr_auto] lg:gap-10">
                <h3 className="text-4xl leading-none">{project.name}</h3>
                <div>
                  <p className="max-w-[40rem] leading-snug">{project.description}</p>
                  <p className="mt-2 text-base text-paper/75">{project.tools.join(", ")}</p>
                </div>
                {href && <Link href={href} target="_blank" aria-label={`${project.demo ? "Open live demo of" : "View code of"} ${project.name}`} className="w-fit underline underline-offset-4 hover:text-gas">{project.demo ? "Live demo" : "View code"}</Link>}
              </li>
            );
          })}
        </ul>
      )}

      {rest.length > 0 && <button type="button" onClick={() => setAll((value) => !value)} aria-expanded={all} className="btn btn-line mt-12">
        {all ? "Show fewer projects" : `Show ${rest.length} more projects`}
      </button>}
    </>
  );
}
