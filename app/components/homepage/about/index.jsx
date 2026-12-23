
import { personalData } from "@/utils/data/personal-data";
import FadeIn from "@/app/components/helper/fade-in";
import Character from "@/app/components/helper/character";

function AboutSection() {
  return (
    <section id="about" className="fog-band relative">
      <FadeIn direction="up">
        <h2 className="max-w-5xl text-6xl leading-[0.9] sm:text-7xl lg:text-9xl">{personalData.quote}</h2>
        <p className="mt-8 max-w-[40rem] text-2xl">{personalData.summary}</p>
      </FadeIn>

      <div className="mt-16 grid grid-cols-1 gap-14 lg:mt-24 lg:grid-cols-[22rem_1fr] lg:gap-24">
        <div>
          <FadeIn direction="left">
            <figure className="tarot -rotate-2 overflow-hidden">
              <div className="relative overflow-hidden bg-ink pt-6">
                <span aria-hidden="true" className="absolute left-1/2 top-[8%] aspect-square w-[92%] -translate-x-1/2 rounded-full bg-blood" />
                <Character className="relative w-full" />
              </div>
              <figcaption className="py-3 text-center font-brush text-4xl font-bold">The Builder</figcaption>
            </figure>
          </FadeIn>
          <dl className="mt-12">
            {personalData.sheet.map(([label, value]) => (
              <div key={label} className="grid grid-cols-[7.5rem_1fr] gap-3 border-t border-ink/30 py-3 leading-snug">
                <dt className="text-blood">{label}</dt>
                <dd className="font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <ol className="flex flex-col gap-16 lg:gap-24">
          {personalData.story.map((part, i) => (
            <li key={part.arc} className={["", "lg:pl-20", "lg:pl-40"][i]}>
              <FadeIn direction="right">
                <h3 className="text-5xl leading-[0.95] lg:text-7xl"><span className="block text-3xl text-blood lg:text-4xl">{part.arc}</span>{part.title}</h3>
                <p className="mt-4 max-w-[34rem] text-xl lg:text-2xl">{part.text}</p>
              </FadeIn>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export default AboutSection;
