"use client";

import SectionHeading from "@/app/components/helper/section-heading";
import { learningData } from "@/utils/data/skills";
import { useState } from "react";

const art = {
  orbit: <><circle cx="100" cy="100" r="78" /><circle cx="100" cy="100" r="50" strokeDasharray="6 7" /><circle className="moon" cx="100" cy="100" r="24" /><path className="solid" d="M86 22a14 14 0 1 0 28 0a14 14 0 1 0-28 0M154 139a14 14 0 1 0 28 0a14 14 0 1 0-28 0M18 139a14 14 0 1 0 28 0a14 14 0 1 0-28 0" /></>,
  eye: <><path d="M100 8V44M100 156V192M34 26L58 58M166 26L142 58M34 174L58 142M166 174L142 142" /><path className="solid" d="M14 100Q100 26 186 100Q100 174 14 100Z" /><circle className="moon" cx="100" cy="100" r="32" /><circle className="fog" cx="100" cy="100" r="9" /></>,
  flame: <><circle cx="100" cy="104" r="86" /><path className="solid" d="M100 14Q170 86 148 136Q132 172 100 172Q68 172 52 136Q42 108 70 82Q74 104 86 104Q104 74 100 14Z" /><path className="moon" d="M102 92Q132 126 118 148Q110 160 100 160Q84 158 80 142Q80 122 102 92Z" /></>,
  key: <><circle className="moon" cx="100" cy="58" r="44" /><path className="solid" fillRule="evenodd" d="M100 18a40 40 0 0 1 12 78V148H138V164H112V174H132V190H88V96a40 40 0 0 1 12-78ZM100 38a20 20 0 1 0 0 40a20 20 0 1 0 0-40Z" /></>,
};

// Cards I haven't finished reading: face down until you turn them.
function Card({ item, turned, onTurn }) {
  return (
    <button type="button" onClick={onTurn} aria-pressed={turned} className="flip group block w-full text-left">
      <span className="flip-inner" data-turned={turned}>
        <span aria-hidden={turned} className="flip-face tarot tarot-back">
          <svg aria-hidden="true" viewBox="0 0 200 200" className="card-art w-2/3">{art[item.art]}</svg>
          <span className="mt-6 text-center font-brush text-4xl font-bold leading-none">{item.topic}</span>
        </span>
        <span aria-hidden={!turned} className="flip-face flip-front tarot">
          <span className="font-brush text-3xl font-bold leading-none text-blood">{item.topic}</span>
          <span className="mt-6 text-2xl font-semibold leading-tight">{item.question}</span>
        </span>
      </span>
    </button>
  );
}

export default function Learning() {
  const [turned, setTurned] = useState([]);
  const toggle = (topic) => setTurned((list) => (list.includes(topic) ? list.filter((t) => t !== topic) : [...list, topic]));

  return (
    <section id="learning" className="relative z-50 py-20 lg:py-32">
      <SectionHeading className="mb-6!">Currently learning</SectionHeading>
      <p className="mb-14 max-w-[34rem] text-xl lg:text-2xl">Four cards, still face down. Turn one over to see the question I am working on.</p>
      <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-8">
        {learningData.map((item, i) => (
          <li key={item.topic} className={["lg:-rotate-2 lg:translate-y-6", "lg:-rotate-1", "lg:rotate-1", "lg:rotate-2 lg:translate-y-6"][i]}>
            <Card item={item} turned={turned.includes(item.topic)} onTurn={() => toggle(item.topic)} />
          </li>
        ))}
      </ul>
    </section>
  );
}
