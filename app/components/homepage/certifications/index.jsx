
import Drift from "@/app/components/helper/drift";
import SectionHeading from "@/app/components/helper/section-heading";
import { certifications } from "@/utils/data/certifications";
import Link from "next/link";
import FadeIn from "@/app/components/helper/fade-in";

function Certifications() {
  return (
    <section id="certifications" className="relative z-50 pb-28 pt-12 lg:pb-40">
      <Drift motif="threads" className="inset-y-0 left-[calc(50%-50vw)] -z-10 h-full w-screen" />
      <SectionHeading>Certifications</SectionHeading>
      <ul>
        {certifications.map((cert) => (
          <li key={cert.id}>
            <FadeIn direction="up">
              <Link href={cert.credentialUrl} target="_blank" rel="noopener noreferrer" className="group grid gap-2 border-t border-paper/25 py-7 lg:grid-cols-[1fr_auto] lg:items-baseline lg:gap-12">
                <h3 className="text-3xl leading-tight transition-colors group-hover:text-blood-bright lg:text-5xl">{cert.title}</h3>
                <p>{cert.issuer}, {cert.date}. <span className="underline underline-offset-4 group-hover:text-gas">View credential</span></p>
              </Link>
            </FadeIn>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default Certifications;
