"use client";

import { finale, secrets } from "@/utils/data/secrets";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const KEY = "secrets-found";
const total = Object.keys(secrets).length;

// Keeps count of what the visitor has touched, whispers what it meant, and turns over an eighth card at the end.
export default function Secrets() {
  const [whisper, setWhisper] = useState(null);
  const dialog = useRef(null);

  useEffect(() => {
    let found = [];
    let timer;
    let finaleDue = false; // survives another touch before the whisper ends
    try {
      found = JSON.parse(localStorage.getItem(KEY)).filter((id) => id in secrets);
    } catch {} // nothing saved, or storage is blocked: start from none
    const hear = ({ detail: id }) => {
      if (!found.includes(id)) {
        found.push(id);
        finaleDue = found.length === total;
        try {
          localStorage.setItem(KEY, JSON.stringify(found));
        } catch {}
      }
      clearTimeout(timer);
      setWhisper({ text: secrets[id], count: found.length, key: performance.now() });
      timer = setTimeout(() => {
        setWhisper(null);
        if (finaleDue && !dialog.current?.open) dialog.current?.showModal();
        finaleDue = false;
      }, 4600);
    };
    window.addEventListener("secret", hear);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("secret", hear);
    };
  }, []);

  return (
    <>
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-6 z-[80] flex justify-center">
        {whisper && (
          <p key={whisper.key} className="whisper max-w-[34rem] bg-ink px-6 py-4 text-center text-xl leading-snug text-paper">
            {whisper.text}
            <span className="mt-2 flex items-center justify-center gap-2 text-base text-gas">
              {Object.keys(secrets).map((id, i) => <span key={id} aria-hidden="true" className={`h-2.5 w-2.5 rounded-full border border-gas ${i < whisper.count ? "bg-gas" : ""}`} />)}
              <span className="ml-1">{whisper.count} of {total} secrets</span>
            </span>
          </p>
        )}
      </div>
      <dialog ref={dialog} aria-labelledby="finale-title" className="finale tarot m-auto w-[min(22rem,88vw)] p-8 text-center">
        <svg aria-hidden="true" viewBox="0 0 200 200" className="card-art mx-auto w-44">
          <circle className="moon" cx="100" cy="100" r="74" />
          <path className="solid" d="M26 100Q100 40 174 100Q100 160 26 100Z" />
          <circle className="fog" cx="100" cy="100" r="22" />
          <circle className="solid" cx="100" cy="100" r="9" />
        </svg>
        <h2 id="finale-title" className="mt-4 text-5xl leading-none">{finale.title}</h2>
        <p className="mt-4 leading-snug">{finale.text}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/#contact" onClick={() => dialog.current.close()} className="btn btn-dark">Write to me</Link>
          <button type="button" onClick={() => dialog.current.close()} className="btn btn-line">Close</button>
        </div>
      </dialog>
    </>
  );
}
