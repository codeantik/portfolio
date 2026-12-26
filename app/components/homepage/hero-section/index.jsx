"use client";

import { personalData } from "@/utils/data/personal-data";
import { m, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import Link from "next/link";
import { useRef } from "react";
import { BsGithub, BsLinkedin } from "react-icons/bs";
import { MdDownload } from "react-icons/md";
import { Mist, Moon, Ridge } from "@/app/components/helper/night";
import Secret from "@/app/components/helper/secret";
import HeroCharacter from "./hero-character";
import { InkBirds } from "./ink";

const socials = [
  { href: personalData.github, label: "GitHub", Icon: BsGithub },
  { href: personalData.linkedIn, label: "LinkedIn", Icon: BsLinkedin },
];

// Opening shot: layers of night scenery that drift apart as you scroll away.
function HeroSection() {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const { scrollYProgress: scrolled } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const scrollYProgress = useSpring(scrolled, { stiffness: 120, damping: 28, restDelta: 0.0005 });
  const depth = reduced ? 0 : 1;
  const moonY = useTransform(scrollYProgress, [0, 1], [0, 260 * depth]);
  const farY = useTransform(scrollYProgress, [0, 1], [0, 160 * depth]);
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 90 * depth]);
  const textY = useTransform(scrollYProgress, [0, 1], [0, -80 * depth]);

  return (
    <section ref={ref} data-night="" className="night relative mx-[calc(50%-50vw)] overflow-clip text-paper">
      <m.div data-moon="" style={{ y: moonY, x: "-50%" }} className="absolute left-1/2 top-[1%] w-[104vw] lg:top-[-3%] lg:w-[min(108svh,74vw)]">
        <Moon className="moon-rise w-full" />
      </m.div>
      <InkBirds />
      {/* Clipped here too: the section itself lets its content out during the trick. */}
      <div className="absolute inset-0 overflow-clip"><m.div style={{ y: farY }} className="absolute inset-0"><Ridge far className="h-[38%]" /></m.div></div>
      <Mist className="h-1/2" />

      {/* Composed like a tarot card: he stands in the middle, his name split either side of the hat. */}
      <div className="relative mx-auto flex min-h-[calc(100svh-105px)] flex-col px-6 pb-28 sm:px-12 md:min-h-[calc(100svh-68px)] lg:block lg:max-w-[70rem] lg:pb-0 xl:max-w-[76rem] 2xl:max-w-[92rem]">
        <m.h1 style={{ y: textY }} className="title-slam pointer-events-none relative z-20 order-2 flex gap-[0.22em] text-[min(19vw,34svh)] leading-[0.9] lg:absolute lg:inset-x-12 lg:top-[17%] lg:short:top-[6%] lg:z-0 lg:justify-between lg:gap-0 lg:text-[min(13.6vw,21svh)]">
          {personalData.name.split(" ").map((word) => <span key={word}>{word} </span>)}
        </m.h1>
        <Secret id="cards" act="deal" label="Touch the cards" data-rest="0.62" className="z-20 right-0 top-2 h-40 w-40 lg:bottom-[20%] lg:right-12 lg:top-auto lg:h-[30svh] lg:w-[28svh]" />
        <m.div style={{ y: heroY }} className="stage-figure relative order-1 h-[50svh] min-h-[19rem] lg:absolute lg:inset-x-0 lg:bottom-0 lg:top-6 lg:h-auto">
          <div className="character-in absolute inset-0"><HeroCharacter /></div>
        </m.div>
        <m.div style={{ y: textY }} className="relative z-20 order-3 mt-4 lg:absolute lg:bottom-[29%] lg:short:bottom-[24%] lg:left-12 lg:mt-0 lg:max-w-[19rem]">
          <p className="title-in text-2xl font-semibold leading-tight lg:text-3xl">{personalData.designation}</p>
          <div className="title-in mt-6 flex flex-wrap gap-3">
            <Link href="#contact" className="btn">Contact me</Link>
            <Link target="_blank" href={personalData.resume} className="btn btn-line">Resume <MdDownload size={18} aria-hidden="true" /></Link>
          </div>
          <div className="title-in mt-4 flex gap-2">
            {socials.map(({ href, label, Icon }) => (
              <Link key={label} href={href} target="_blank" aria-label={label} className="grid h-11 w-11 place-items-center transition hover:text-gas"><Icon size={28} /></Link>
            ))}
          </div>
        </m.div>
      </div>

      <Ridge clock className="pointer-events-none z-10 h-[16%] lg:h-[24%] min-h-[18.1vw]" />
      <div aria-hidden="true" className="trick-dark"><i className="trick-lamp left-[2%] text-[#ff9a5c]" /><i className="trick-lamp right-[2%] text-blood-bright" /></div>
      <div aria-hidden="true" className="letterbox top-0" />
      <div aria-hidden="true" className="letterbox bottom-0" />
    </section>
  );
}

export default HeroSection;
