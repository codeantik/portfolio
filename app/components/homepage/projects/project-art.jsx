// Original card art for the featured projects, in the order they appear in projects-data.js.
const rays = (count, from, to) => Array.from({ length: count }, (_, i) => {
  const a = (i / count) * Math.PI * 2;
  const at = (r) => `${(100 + Math.cos(a) * r).toFixed(1)} ${(100 + Math.sin(a) * r).toFixed(1)}`;
  return `M${at(from)}L${at(i % 2 ? to : to - 12)}`;
}).join("");

export const art = {
  // an eye that watches, with a play mark for a pupil
  NimeCue: <><path d={rays(36, 66, 96)} /><path className="solid" d="M22 100Q100 30 178 100Q100 170 22 100Z" /><circle className="moon" cx="100" cy="100" r="33" /><path className="fog" d="M91 83L119 100L91 117Z" /></>,
  // the hat comes off: nothing hidden
  NoCap: <><circle className="moon" cx="100" cy="126" r="46" /><path d={rays(28, 54, 74)} transform="translate(0 26)" /><path className="solid" d="M34 70Q100 88 166 70L164 60Q148 66 138 66L142 14Q100 4 58 14L62 66Q50 66 36 60Z" /></>,
  // a lantern over an open book
  "AI Research Copilot": <><path d={rays(24, 60, 88)} /><path className="solid" d="M72 52L100 26L128 52V118H72Z" /><path className="moon" d="M100 58Q122 88 100 108Q78 88 100 58Z" /><path className="solid" d="M100 146Q62 124 18 138V178Q62 164 100 184Q138 164 182 178V138Q138 124 100 146Z" /><path className="light" d="M100 148V182" /></>,
  // a table that answers
  TableTalk: <><path className="solid" d="M22 24H178V136H92L58 172V136H22Z" /><path className="light" d="M22 60H178M22 98H178M74 24V136M126 24V136" /><path className="moon" d="M76 62H124V96H76Z" /></>,
  // one voice carried outwards
  "AI Social Content Agent": <><path d="M100 100L38 44M100 100L164 38M100 100L178 122M100 100L118 180M100 100L30 146" /><circle className="moon" cx="100" cy="100" r="34" /><path className="solid" d="M20 44a18 18 0 1 0 36 0a18 18 0 1 0-36 0M150 38a14 14 0 1 0 28 0a14 14 0 1 0-28 0M160 122a18 18 0 1 0 36 0a18 18 0 1 0-36 0M106 180a12 12 0 1 0 24 0a12 12 0 1 0-24 0M10 146a20 20 0 1 0 40 0a20 20 0 1 0-40 0" /></>,
  // the prize at the end of the climb
  "Challenge Rewards Engine": <><path d={rays(28, 62, 84)} transform="translate(0 -30)" /><circle className="moon" cx="100" cy="70" r="48" /><path className="fog" d="M100 34L110 58L136 60L116 77L122 102L100 88L78 102L84 77L64 60L90 58Z" /><path className="solid" d="M16 196V172H56V154H76V136H124V154H144V172H184V196Z" /></>,
};
export const numerals = ["I", "II", "III", "IV", "V", "VI"];
