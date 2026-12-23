import Link from "next/link";
import Drift from "./helper/drift";
import { Mist, Moon, Ridge } from "./helper/night";
import Secret from "./helper/secret";
import Walker from "./helper/walker";

// Closing shot, staged like ending credits: he walks home while the city slides past.
function Footer() {
  return (
    <footer data-night="" className="night relative overflow-hidden text-paper">
      <div className="relative mx-auto flex min-h-[92svh] flex-col items-center justify-start pt-[30svh] px-6 text-center">
        <div data-moon="" className="absolute left-1/2 top-[12%] w-[70vw] max-w-[380px] -translate-x-1/2"><Moon className="w-full" /></div>
        <div data-rest="0.5" data-nudge="0.001,-0.12" aria-hidden="true" className="absolute left-1/2 top-[2%] h-[240px] w-[min(80vw,520px)] -translate-x-1/2" />
        <p className="relative font-brush text-6xl [text-shadow:0_2px_18px_#000] lg:text-8xl">Until the fog returns</p>
      </div>
      <div aria-hidden="true" className="street street-far">{[0, 1].map((i) => <div key={i} className="relative"><Ridge far className="h-full" /></div>)}</div>
      <Mist className="h-1/2" />
      <div aria-hidden="true" className="street street-near">
        {[0, 1].map((i) => (
          <svg key={i} viewBox="0 0 1440 360" preserveAspectRatio="none" fill="#0d0710">
            {[250, 970].map((x) => (
              <g key={x}><path d={`M${x} 360V60h7V360ZM${x - 14} 60h35l-6-34h-23Z`} /><path className="lamp" fill="rgb(var(--gas))" d={`M${x - 8} 56h23l-4-26h-15Z`} /></g>
            ))}
          </svg>
        ))}
      </div>
      <Drift motif="moths" className="inset-x-0 top-0 h-[90%] w-full" />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[9%] bg-[#0d0710]" />
      <Walker className="absolute bottom-[8.6%] left-1/2 h-[34%] -translate-x-1/2" />
      <Secret id="walker" label="Call out to the walker" className="bottom-[8.6%] left-1/2 h-[34%] w-32 -translate-x-1/2" />
      <p className="absolute inset-x-0 bottom-3 text-center text-base max-md:pl-6 max-md:pr-24 max-md:text-left max-md:leading-snug">
        Seven things in this portfolio answer when touched. © <Link target="_blank" href="https://www.linkedin.com/in/codeantik/" className="inline-block py-2 underline">codeantik</Link>
      </p>
    </footer>
  );
}

export default Footer;
