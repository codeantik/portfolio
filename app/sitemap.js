import { projectsData } from "@/utils/data/projects-data";
import { SITE } from "@/utils/site";

// Search engines ignore #section links, so the list is the home page with its pictures, the project pages and the resume.
export default function sitemap() {
  const lastModified = new Date();
  return [
    { url: `${SITE}/`, lastModified, changeFrequency: "monthly", priority: 1, images: [`${SITE}/opengraph-image.png`, `${SITE}/art/mystic-still.webp`] },
    ...projectsData.map(({ slug }) => ({ url: `${SITE}/projects/${slug}`, lastModified, changeFrequency: "monthly", priority: 0.8 })),
    { url: `${SITE}/Ankit_Singh_Resume.pdf`, lastModified, changeFrequency: "monthly", priority: 0.7 },
  ];
}
