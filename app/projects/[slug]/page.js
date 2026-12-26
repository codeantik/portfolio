import Link from "next/link";
import { notFound } from "next/navigation";
import FadeIn from "@/app/components/helper/fade-in";
import { Mist, Moon, Ridge } from "@/app/components/helper/night";
import SectionHeading from "@/app/components/helper/section-heading";
import { art, numerals } from "@/app/components/homepage/projects/project-art";
import { projectStories } from "@/utils/data/project-stories";
import { projectsData } from "@/utils/data/projects-data";
import { SITE } from "@/utils/site";

export const dynamicParams = false;
export const generateStaticParams = () => projectsData.map(({ slug }) => ({ slug }));

const find = (slug) => {
  const at = projectsData.findIndex((project) => project.slug === slug);
  return { at, project: projectsData[at], story: projectStories[slug] };
};

export async function generateMetadata({ params }) {
  const { project, story } = find((await params).slug);
  if (!story) return {};
  const url = `/projects/${project.slug}`;
  const shared = { title: `${project.name} by Ankit Singh`, description: story.summary, images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "Ankit Singh, Lead Full Stack AI Engineer" }] };
  return {
    title: `${project.name}: ${story.kind}`,
    description: story.summary,
    alternates: { canonical: url },
    openGraph: { type: "article", siteName: "codeantik", locale: "en_US", url, ...shared },
    twitter: { card: "summary_large_image", ...shared },
  };
}

function Rows({ rows, numbered }) {
  const List = numbered ? "ol" : "ul";
  return (
    <List>
      {rows.map(([title, text], i) => (
        <li key={title}>
          <FadeIn>
            <div className="grid gap-x-10 gap-y-2 border-t border-current/25 py-7 lg:grid-cols-[2fr_3fr]">
              <h3 className="flex gap-4 text-4xl leading-none lg:text-5xl">{numbered && <span aria-hidden="true" className="text-blood">{numerals[i]}</span>}{title}</h3>
              <p className="max-w-[42rem] text-xl leading-snug">{text}</p>
            </div>
          </FadeIn>
        </li>
      ))}
    </List>
  );
}

export default async function ProjectPage({ params }) {
  const { at, project, story } = find((await params).slug);
  if (!story) notFound();
  const { name, slug, tools, demo, code } = project;
  const next = projectsData[(at + 1) % projectsData.length];
  const url = `${SITE}/projects/${slug}`;
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebApplication", "@id": `${url}#app`, name, description: story.summary, url: demo, mainEntityOfPage: url, operatingSystem: "Any", keywords: tools.join(", "), ...(code && { sameAs: code }), author: { "@type": "Person", "@id": `${SITE}/#ankit`, name: "Ankit Singh", url: SITE } },
      { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Ankit Singh", item: SITE }, { "@type": "ListItem", position: 2, name, item: url }] },
    ],
  };

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }} />
      <section data-night="" className="night relative mx-[calc(50%-50vw)] overflow-clip px-[calc(50vw-50%)] text-paper">
        <div data-moon="" className="absolute left-1/2 top-[6%] w-[92vw] -translate-x-1/2 lg:left-auto lg:right-[4%] lg:w-[min(80svh,46vw)] lg:translate-x-0"><Moon className="moon-rise w-full" /></div>
        <Mist className="h-1/2" />
        <div className="relative z-10 grid min-h-[calc(100svh-68px)] items-center gap-10 pb-[24vw] pt-12 lg:grid-cols-[3fr_2fr] lg:pb-56">
          <div className="max-lg:order-2">
            <Link href="/#projects" className="title-in inline-block py-2 underline underline-offset-4 hover:text-gas">All projects</Link>
            <h1 className="title-slam mt-2 text-[min(17vw,7.5rem)] leading-[0.85] [text-shadow:0_2px_18px_#000]"><span>{name}</span></h1>
            <p className="title-in mt-6 max-w-[36rem] text-xl leading-snug [text-shadow:0_1px_10px_#000] lg:text-2xl">{story.summary}</p>
            <div className="title-in mt-8 flex flex-wrap gap-3">
              <Link href={demo} target="_blank" className="btn">Open live demo</Link>
              {code && <Link href={code} target="_blank" className="btn btn-line">View code</Link>}
            </div>
          </div>
          <div className="character-in tarot mx-auto w-44 p-5 sm:w-56 lg:w-80 lg:rotate-3 lg:p-9">
            <p aria-hidden="true" className="text-center font-brush text-4xl font-bold">{numerals[at]}</p>
            <svg aria-hidden="true" viewBox="0 0 200 200" className="card-art mt-3 w-full">{art[name]}</svg>
          </div>
        </div>
        <Ridge className="pointer-events-none h-[16%] min-h-[14vw]" />
      </section>

      <section className="relative z-10 py-20 lg:py-32">
        <SectionHeading>Why it exists</SectionHeading>
        <FadeIn><p className="max-w-[52rem] text-2xl leading-snug lg:text-3xl">{story.purpose}</p></FadeIn>
        <p className="mt-10 max-w-[52rem] text-lg text-paper/80">Built with {tools.join(", ")}</p>
      </section>

      <section className="fog-band">
        <SectionHeading>How it works</SectionHeading>
        <Rows rows={story.steps} numbered />
      </section>

      <section className="relative z-10 py-20 lg:py-32">
        <SectionHeading>Key decisions</SectionHeading>
        <Rows rows={story.decisions} />
      </section>

      <section className="pb-28 lg:pb-40">
        <Link href={`/projects/${next.slug}`} data-chapter={next.name} className="group block border-t border-paper/25 pt-8">
          <span className="text-lg">Next project</span>
          <span className="mt-1 block font-brush text-[13vw] font-bold leading-[0.9] transition-colors group-hover:text-blood-bright lg:text-8xl">{next.name}</span>
        </Link>
      </section>
    </article>
  );
}
