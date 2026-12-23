
import SectionHeading from "@/app/components/helper/section-heading";
import { experiences } from "@/utils/data/experience";
import Link from "next/link";
import FadeIn from "../../helper/fade-in";

function Experience() {
  return (
    <section id="experience" className="relative z-50 py-20 lg:py-32">
      <SectionHeading className="lg:text-right">Experience</SectionHeading>
      <div className="grid grid-cols-1 gap-8 lg:gap-16 lg:grid-cols-[2fr_3fr]">
        {/* The 3D cards rest here, see helper/anime-stage.jsx */}
        <div data-rest="1.1" aria-hidden="true" className="h-64 lg:sticky lg:top-24 lg:h-[70vh]" />
        <ol>
          {experiences.map((experience, i) => (
            <li key={experience.id}>
              <FadeIn direction="right">
                <div className="border-t border-paper/25 py-7">
                  <p className={i ? "text-paper/75" : "text-gas"}>{experience.duration}</p>
                  <h3 className="mt-1 text-5xl leading-none lg:text-7xl">{experience.url ? <Link href={experience.url} target="_blank" className="transition-colors hover:text-blood-bright">{experience.company}</Link> : experience.company}</h3>
                  <p className="mt-2 text-2xl font-semibold">{experience.title}</p>
                  <ul className="mt-4 max-w-[40rem] list-disc space-y-2 pl-5 text-paper/90 marker:text-blood-bright">
                    {experience.points.map((point) => <li key={point}>{point}</li>)}
                  </ul>
                </div>
              </FadeIn>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export default Experience;
