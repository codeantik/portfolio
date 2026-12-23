
import { art, numerals } from "./project-art";

function ProjectCard({ project, number }) {
  return (
    <article className="tarot glare h-full p-6 transform-3d sm:p-8 lg:grid lg:grid-cols-[2fr_3fr] lg:items-center lg:gap-8">
      <div className="transform-3d">
        <p aria-hidden="true" className="text-center font-brush text-4xl font-bold">{numerals[number - 1]}</p>
        <svg aria-hidden="true" viewBox="0 0 200 200" className="card-art lift lift-high mx-auto my-3 w-full max-w-[150px] sm:max-w-[220px]">{art[project.name]}</svg>
      </div>
      <div className="transform-3d">
        <h3 className="lift lift-low text-5xl leading-[0.9]">{project.name}</h3>
        {project.role && <p className="mt-2 font-semibold text-blood">{project.role}</p>}
        <p className="mt-4 leading-snug">{project.description}</p>
        <p className="mt-4 text-base leading-snug text-ink/80">{project.tools.join(", ")}</p>
        <p className="mt-5 font-semibold underline decoration-blood decoration-2 underline-offset-4">See how it works</p>
      </div>
    </article>
  );
}

export default ProjectCard;
