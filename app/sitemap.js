import { projectsData } from "@/utils/data/projects-data";
import { SITE, UPDATED } from "@/utils/site";

// Search engines ignore #section links, so the list is the home page with its pictures, the project pages and the resume.
export default function sitemap() {
  const lastModified = UPDATED;
  return [
    { url: `${SITE}/`, lastModified, images: [`${SITE}/opengraph-image.png`, `${SITE}/art/mystic-still.webp`] },
    ...projectsData.map(({ slug }) => ({ url: `${SITE}/projects/${slug}`, lastModified })),
    { url: `${SITE}/Ankit_Singh_Resume.pdf`, lastModified },
  ];
}
