
import SectionHeading from "@/app/components/helper/section-heading";
import { educations } from "@/utils/data/educations";
import FadeIn from "../../helper/fade-in";

function Education() {
  return (
    <section id="education" className="relative z-50 py-20 lg:py-32">
      <SectionHeading>Education</SectionHeading>
      <div className="grid grid-cols-1 gap-8 lg:gap-16 lg:grid-cols-[3fr_2fr]">
        {/* The 3D cards rest here, see helper/anime-stage.jsx */}
        <div data-rest="-0.8" aria-hidden="true" className="h-64 lg:sticky lg:top-24 lg:h-[70vh] lg:order-2" />
        <ol>
          {educations.map((education, i) => (
            <li key={education.id}>
              <FadeIn direction="left">
                <div className="border-t border-paper/25 py-7">
                  <p className={i ? "text-paper/75" : "text-gas"}>{education.duration}</p>
                  <h3 className="mt-1 text-4xl leading-none lg:text-6xl">{education.title}</h3>
                  <p className="mt-2 text-xl">{education.institution}</p>
                </div>
              </FadeIn>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export default Education;
