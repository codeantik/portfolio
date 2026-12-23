import { certifications } from "@/utils/data/certifications";
import { experiences } from "@/utils/data/experience";
import { personalData as me } from "@/utils/data/personal-data";
import { projectsData } from "@/utils/data/projects-data";
import { skillGroups } from "@/utils/data/skills";
import { SITE } from "@/utils/site";

export const dynamic = "force-static";

// The whole portfolio as plain text, for AI assistants and crawlers that do not run the page.
export function GET() {
  const text = `# ${me.name}

> ${me.designation}. ${me.quote} ${me.summary}

- [Portfolio](${SITE}/)
- [Resume](${SITE}${me.resume})
- [GitHub](${me.github})
- [LinkedIn](${me.linkedIn})

## Experience

${experiences.map(({ title, company, duration, points }) => `### ${title}, ${company} (${duration})\n\n${points.map((point) => `- ${point}`).join("\n")}`).join("\n\n")}

## Projects

${projectsData.map(({ name, slug, description, demo, tools }) => `- [${name}](${SITE}/projects/${slug}): ${description} Built with ${tools.join(", ")}. Live at ${demo}`).join("\n")}

## Skills

${skillGroups.map(({ title, skills }) => `- ${title}: ${skills.join(", ")}`).join("\n")}

## Certifications

${certifications.map(({ title, issuer, credentialUrl }) => `- [${title}](${credentialUrl}), ${issuer}`).join("\n")}
`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
