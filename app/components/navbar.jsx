"use client";

import { personalData } from "@/utils/data/personal-data";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const links = ["About", "Experience", "Skills", "Projects", "Education", "Certifications", "Contact"];
const idOf = (label) => label.toLowerCase();

function Navbar() {
  const menu = useRef(null);
  const [current, setCurrent] = useState(null);
  const path = usePathname();
  const close = () => menu.current.close();

  // Underline the chapter in the middle of the screen.
  useEffect(() => {
    const watcher = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
      setCurrent((now) => (isIntersecting ? target.id : now === target.id ? null : now));
    }), { rootMargin: "-45% 0px -54% 0px" });
    links.map((label) => document.getElementById(idOf(label))).forEach((section) => section && watcher.observe(section));
    return () => {
      watcher.disconnect();
      setCurrent(null);
    };
  }, [path]);

  return (
    <nav aria-label="Main" className="sticky top-0 z-[60] mx-[calc(50%-50vw)] bg-ink px-[calc(50vw-50%)] text-paper">
      <div className="flex h-[4.25rem] items-center justify-between">
        <Link href="/" className="font-brush text-4xl font-bold">codeantik</Link>
        <ul className="hidden md:flex">
          {links.map((label) => (
            <li key={label}>
              <Link href={`/#${idOf(label)}`} aria-current={current === idOf(label) ? "location" : undefined} className="nav-link block py-2 text-lg transition-colors hover:text-gas md:px-2 lg:px-4">{label}</Link>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => menu.current.showModal()} aria-haspopup="dialog" className="-mr-2 flex h-12 items-center gap-3 px-2 text-lg font-semibold md:hidden">
          Menu
          <svg aria-hidden="true" viewBox="0 0 40 24" className="w-8 fill-paper"><path d="M2 12Q20 -5 38 12Q20 29 2 12Z" /><circle cx="20" cy="12" r="6" className="fill-blood" /></svg>
        </button>
      </div>

      <dialog ref={menu} aria-label="Menu" data-lenis-prevent="" className="menu">
        <div className="flex min-h-full flex-col px-6 pb-8 sm:px-12">
          <div className="flex h-[4.25rem] shrink-0 items-center justify-between">
            <span className="font-brush text-4xl font-bold">codeantik</span>
            <button type="button" onClick={close} className="-mr-2 h-12 px-2 text-lg font-semibold">Close</button>
          </div>
          <ul className="my-auto py-4">
            {links.map((label, i) => (
              <li key={label} style={{ "--i": i }}>
                <Link href={`/#${idOf(label)}`} onClick={close} aria-current={current === idOf(label) ? "location" : undefined} className="block py-1.5 font-brush text-[min(13vw,8.4svh)] font-bold leading-none aria-[current]:text-blood-bright">{label}</Link>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3">
            <Link href={personalData.resume} target="_blank" className="btn">Resume</Link>
            <Link href={`mailto:${personalData.email}`} className="btn btn-line">Email me</Link>
          </div>
        </div>
      </dialog>
    </nav>
  );
}

export default Navbar;
