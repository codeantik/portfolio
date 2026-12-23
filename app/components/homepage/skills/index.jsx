import SectionHeading from "@/app/components/helper/section-heading";
import { skillGroups } from "@/utils/data/skills";
import FadeIn from "@/app/components/helper/fade-in";

function Skills() {
  return (
    <section id="skills" className="fog-band relative z-50">
      <SectionHeading>Skills</SectionHeading>
      <dl>
        {skillGroups.map((group) => (
          <FadeIn key={group.title} direction="up" fullWidth>
            <div className="grid gap-2 border-t border-ink/30 py-6 lg:grid-cols-[20rem_1fr] lg:items-baseline lg:gap-12">
              <dt className="text-xl">{group.title}</dt>
              <dd className="flex flex-wrap gap-x-[0.9em] gap-y-1 text-2xl leading-tight lg:text-4xl">
                {group.skills.map((skill) => <span key={skill}>{skill}</span>)}
              </dd>
            </div>
          </FadeIn>
        ))}
      </dl>
    </section>
  );
}

export default Skills;
