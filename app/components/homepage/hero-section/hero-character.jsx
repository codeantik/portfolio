"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import * as sound from "@/app/components/helper/sound";
import { breathe } from "@/app/components/helper/breathe";
import Character from "@/app/components/helper/character";
import Secret from "@/app/components/helper/secret";
import { Droplets } from "./ink";
import { Glass, Shout, TrickCards, playTrick } from "./trick";

const SEEN = "trick-seen";
const tell = (detail) => window.dispatchEvent(new CustomEvent("mystic:trick", { detail }));

// He comes out of the screen, does one trick and is gone. It plays by itself once per visit, and again on request.
export default function HeroCharacter() {
  const root = useRef(null);
  const stop = useRef(null);
  const [ready, setReady] = useState(false); // no trick without the 3D figure
  const [act, setAct] = useState("here"); // here, performing or gone

  const playing = useSyncExternalStore(sound.subscribe, sound.isOn, () => true); // browsers hold sound back until the first click
  useEffect(() => sound.listen(), []);

  const perform = useCallback(() => {
    if (stop.current) return;
    setAct("performing");
    const began = performance.now();
    tell("start");
    stop.current = playTrick(root.current, began, () => {
      stop.current = null;
      setAct("gone");
    });
  }, []);
  const bringBack = () => {
    stop.current?.();
    tell("return");
    setAct("here");
  };

  useEffect(() => {
    let timer;
    const lost = () => setReady(false);
    const arrive = () => {
      setReady(true);
      breathe().then(sound.load);
      timer = setTimeout(() => {
        try {
          if (sessionStorage.getItem(SEEN)) return;
          sessionStorage.setItem(SEEN, "1");
        } catch {} // storage blocked: it simply plays again next time
        if (scrollY < innerHeight * 0.15 && !document.hidden && !document.querySelector("dialog[open]")) perform();
      }, 2200);
    };
    window.addEventListener("mystic:ready", arrive);
    window.addEventListener("mystic:lost", lost);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("mystic:ready", arrive);
      window.removeEventListener("mystic:lost", lost);
      stop.current?.();
    };
  }, [perform]);

  return (
    <div className="relative flex h-full items-end justify-center">
      <link rel="preload" as="fetch" href="/art/mystic.bin" crossOrigin="anonymous" fetchPriority="low" media="(prefers-reduced-motion: no-preference)" />
      <div ref={root} className={`aura figure-stage relative h-full w-full ${act === "performing" ? "revealed" : ""}`}>
        <Glass />
        <Character lead className={`figure-3d absolute inset-y-0 left-1/2 -translate-x-1/2 ${act === "here" ? "" : "pointer-events-none"}`}>
          {act === "here" && (
            <>
              <Secret id="hat" act="greet" label="Touch the hat" className="left-[31%] top-[5%] h-[27%] w-[38%]" />
              <Secret id="lens" act="lens" label="Touch the monocle" className="left-[34%] top-[36%] h-[12%] min-h-[44px] w-[16%] min-w-[44px] rounded-full" />
              <Secret id="brooch" act="suspect" label="Touch the brooch" className="left-[43%] top-[65%] h-[11%] min-h-[44px] w-[14%] min-w-[44px] rounded-full" />
            </>
          )}
          <TrickCards />
          {[0, 1, 2, 3, 4].map((i) => <span key={i} aria-hidden="true" className="trick-smoke" />)}
        </Character>
        <i aria-hidden="true" className="trick-ring" />
        <Shout />
        <Droplets />
      </div>
      {ready && <div className={`z-10 flex gap-2 motion-reduce:hidden lg:absolute lg:bottom-[53%] lg:right-12 ${act === "performing" ? "absolute -bottom-[37svh] right-0" : "absolute bottom-4 right-0"}`}>
        {act === "performing" && !playing && <p className="absolute bottom-full right-0 mb-2 whitespace-nowrap text-paper">{"Click anywhere to hear him"}</p>}
        <button type="button" onClick={act === "here" ? perform : bringBack} className="btn btn-dark">
          {{ here: "Show me a trick", performing: "Skip", gone: "Bring him back" }[act]}
        </button>
      </div>}
    </div>
  );
}
