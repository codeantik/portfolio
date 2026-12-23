import Drift from "@/app/components/helper/drift";
import SectionHeading from "@/app/components/helper/section-heading";
import { personalData } from "@/utils/data/personal-data";
import Link from "next/link";
import FadeIn from "@/app/components/helper/fade-in";
import ContactForm from "./contact-form";

const ways = [
  { label: "Email", href: `mailto:${personalData.email}`, text: personalData.email },
  { label: "LinkedIn", href: personalData.linkedIn, text: "in/codeantik" },
  { label: "GitHub", href: personalData.github, text: "codeantik" },
];

function ContactSection() {
  return (
    <section id="contact" data-chapter="Contact" className="moon-band relative">
      <Drift motif="letters" className="inset-0 h-full w-full rounded-[inherit]" />
      <div className="relative grid grid-cols-1 gap-14 lg:grid-cols-[2fr_3fr] lg:gap-20">
        <div className="min-w-0">
          <SectionHeading className="mb-8! lg:text-9xl!">Send a letter</SectionHeading>
          <p className="max-w-[28rem] text-xl lg:text-2xl">Have something that has to work? Tell me what it is, and what happens if it fails. I am also open to roles that fit what I do.</p>
          <dl className="mt-10">
            {ways.map(({ label, href, text }) => (
              <div key={label} className="border-t border-paper/50 pb-1 pt-3">
                <dt>{label}</dt>
                <dd><Link href={href} target={href.startsWith("http") ? "_blank" : undefined} className="block break-all py-2.5 text-[min(5vw,1.5rem)] font-semibold hover:text-gas">{text}</Link></dd>
              </div>
            ))}
          </dl>
        </div>
        <FadeIn direction="up" fullWidth>
          <ContactForm />
        </FadeIn>
      </div>
    </section>
  );
}

export default ContactSection;
