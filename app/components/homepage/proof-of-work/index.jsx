
import Link from "next/link";
import { BsArrowUpRight } from "react-icons/bs";
import FadeIn from "../../helper/fade-in";

const lifecycle = ["Data models and backend APIs", "Frontend", "LangGraph agent and RAG search", "Infrastructure and monitoring"];

function ProofOfWork() {
  return (
    <section id="proof-of-work" className="moon-band relative z-50">
      <FadeIn direction="left">
        <h2 className="max-w-5xl text-7xl leading-[0.85] sm:text-8xl lg:text-[10rem]">Three years building Neki</h2>
      </FadeIn>
      <div className="mt-12 grid gap-12 lg:grid-cols-2 lg:gap-24">
        <FadeIn direction="up">
          <p className="max-w-[34rem] text-xl lg:text-2xl">
            I architected Neki and, mostly as sole owner, took it from planning to deployment. Then I launched Neki Explore
            on top of it: a social platform with real-time feeds and automated moderation.
          </p>
          <Link href="https://my.neki.io/explore" target="_blank" rel="noopener noreferrer" className="btn mt-8">
            Open Neki Explore <BsArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </FadeIn>
        <ol aria-label="What I owned">
          {lifecycle.map((step, i) => (
            <li key={step}>
              <FadeIn direction="right" delay={i * 0.08}>
                <p className="border-t border-paper/50 py-3 font-brush text-3xl font-bold lg:text-4xl">{step}</p>
              </FadeIn>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export default ProofOfWork;
