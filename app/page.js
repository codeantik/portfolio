import { personalData } from "@/utils/data/personal-data";
import { certifications } from "@/utils/data/certifications";
import { experiences } from "@/utils/data/experience";
import { projectsData } from "@/utils/data/projects-data";
import { skillGroups } from "@/utils/data/skills";
import { SITE, UPDATED } from "@/utils/site";
import AboutSection from "./components/homepage/about";
import Certifications from "./components/homepage/certifications";
import ContactSection from "./components/homepage/contact";
import Education from "./components/homepage/education";
import Experience from "./components/homepage/experience";
import Film from "./components/homepage/film";
import HeroSection from "./components/homepage/hero-section";
import Projects from "./components/homepage/projects";
import Learning from "./components/homepage/learning";
import ProofOfWork from "./components/homepage/proof-of-work";
import Skills from "./components/homepage/skills";
import SoftSkills from "./components/homepage/soft-skills";
import CardScene from "./components/homepage/card-scene";

// Tells search engines who this page is about and what he has built.
const me = `${SITE}/#ankit`;
const graph = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": `${SITE}/#site`, url: SITE, name: personalData.devUsername, alternateName: personalData.name, inLanguage: "en", publisher: { "@id": me } },
    { "@type": "ProfilePage", "@id": `${SITE}/#page`, url: SITE, name: `${personalData.name} | ${personalData.designation}`, isPartOf: { "@id": `${SITE}/#site` }, dateModified: UPDATED, primaryImageOfPage: `${SITE}/opengraph-image.png`, mainEntity: { "@id": me } },
    {
      "@type": "Person",
      "@id": me,
      name: personalData.name,
      alternateName: personalData.devUsername,
      jobTitle: personalData.designation,
      description: personalData.summary,
      url: SITE,
      image: `${SITE}/icon-512.png`,
      sameAs: [personalData.github, personalData.linkedIn],
      worksFor: { "@type": "Organization", name: experiences[0].company, url: experiences[0].url },
      alumniOf: { "@type": "CollegeOrUniversity", name: "Lovely Professional University" },
      hasCredential: certifications.map(({ title, issuer, credentialUrl }) => ({ "@type": "EducationalOccupationalCredential", name: title, url: credentialUrl, recognizedBy: { "@type": "Organization", name: issuer } })),
      knowsAbout: skillGroups.flatMap(({ skills }) => skills),
    },
    {
      "@type": "ItemList",
      name: "Projects",
      itemListElement: projectsData.map(({ name, slug }, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name,
        url: `${SITE}/projects/${slug}`,
      })),
    },
  ],
};

export default function Home() {
  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }} />
      <HeroSection />
      <Film />
      <AboutSection />
      <SoftSkills />
      <Experience />
      <ProofOfWork />
      <Skills />
      <Learning />
      <CardScene />
      <Projects />
      <Education />
      <Certifications />
      <ContactSection />
    </div>
  )
}
