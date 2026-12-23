import { projectsData } from '@/utils/data/projects-data';
import SectionHeading from '@/app/components/helper/section-heading';
import ProjectStack from './project-stack';

const Projects = () => {
  return (
    <section id="projects" className="relative z-50 py-20 lg:py-32">
      <SectionHeading>Projects</SectionHeading>
      <p className="-mt-6 mb-4 text-lg md:hidden">Swipe through the deck. Tap a card to open the project.</p>
      <ProjectStack projects={projectsData} />
    </section>
  );
};

export default Projects;
