"use client";

import FadeIn from "@/app/components/helper/fade-in";
import SectionHeading from "@/app/components/helper/section-heading";
import { stop } from "@/app/components/helper/sound";
import { useEffect, useState } from "react";
import { BsPlayFill } from "react-icons/bs";

// Browsers keep these files for a week: raise the number with every new film, or old captions run under it.
const file = (name) => `/film/${name}?v=2`, FILE = file("launch.mp4");

// HEVC is far sharper at the same size, in a light file for phones. Browsers that cannot play it get H.264.
const pickFile = () => document.createElement("video").canPlayType('video/mp4; codecs="hvc1.1.6.L150.B0"') !== "probably" ? FILE : window.innerWidth < 768 ? file("launch-small.mp4") : file("launch-hd.mp4");

// He walks through his resume: a poster until it is pressed, so nobody downloads the video unasked. Source: scripts/launch-video.
function Film() {
  const [src, setSrc] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => () => { if (src.startsWith("blob:")) URL.revokeObjectURL(src); }, [src]);

  // Played from memory: the host answers byte-range requests with the whole file, which Apple refuses for video on iOS.
  const play = async () => {
    stop(); // his show at the top of the page may still be talking
    setLoading(true);
    try {
      const response = await fetch(pickFile());
      if (!response.ok) throw new Error(`film: ${response.status}`);
      setSrc(URL.createObjectURL(await response.blob()));
    } catch {
      setSrc(FILE); // let the browser try, and show its own error if it cannot
    }
  };

  return (
    <section id="film" data-chapter="The film" className="relative py-28 lg:py-40">
      <SectionHeading>Give me two minutes</SectionHeading>
      <FadeIn>
        <div className="tarot relative overflow-hidden">
          {src ? (
            <video src={src} onError={() => src !== FILE && setSrc(FILE)} poster={file("launch-poster.jpg")} controls autoPlay playsInline aria-label="Ankit Singh walks through his resume" aria-describedby="film-text" className="block aspect-video w-full bg-ink">
              <track kind="captions" src={file("launch.vtt")} srcLang="en" label="English" />
            </video>
          ) : (
            <button type="button" onClick={play} disabled={loading} aria-describedby="film-text" className="group block w-full cursor-pointer text-left disabled:cursor-wait">
              {/* eslint-disable-next-line @next/next/no-img-element -- one still, already sized for the web */}
              <img src={file("launch-poster.jpg")} alt="" width="1600" height="900" loading="lazy" className="block aspect-video w-full object-cover" />
              <span className="btn group-hover:bg-gas max-md:w-full max-md:justify-center md:absolute md:bottom-8 md:left-8">
                <BsPlayFill size={24} aria-hidden="true" />{loading ? "Loading" : "Play the film"}<span aria-hidden="true" className="tabular-nums opacity-70">1:58</span>
              </span>
            </button>
          )}
        </div>
      </FadeIn>
      <p id="film-text" className="sr-only">Animated film with an AI voice, music and captions. I introduce myself, played by the magician of this site in his top hat, and lay my resume on a desk. A red pencil marks the lines as I talk: over 2,000 coding problems; 30% less deployment time as an intern at Signzy; half of Phase 2 in four months as one of two developers at Neki, then the whole platform; a production LangGraph agent and a RAG knowledge base; AWS costs cut by 50% in three years there. Notes on the page carry the jokes, such as a pie chart called “Who broke it?” that ends up all me. At Innowhyte I lead development of an AI tax and finance platform, where every answer has to be one you can check. On a tablet, NimeCue picks anime from its catalog, and NoCap marks “The Great Wall of China is visible from space” as unsupported and drafts a polite reply for the family group chat. I plan it, build it, ship it, and stay to keep it running. Then I give the hat back.</p>
    </section>
  );
}

export default Film;
