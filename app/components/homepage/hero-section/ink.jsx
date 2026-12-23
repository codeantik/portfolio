// Original ink decorations: birds and water beads.
const birds = [
  { top: "12%", size: 46, delay: "0s", duration: "11s" },
  { top: "30%", size: 28, delay: "-4s", duration: "14s" },
  { top: "64%", size: 36, delay: "-8s", duration: "12s" },
];

export function InkBirds() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {birds.map((b) => (
        <svg key={b.top} viewBox="0 0 60 30" width={b.size} className="ink-bird absolute" style={{ top: b.top, animationDelay: b.delay, animationDuration: b.duration }}>
          <path className="ink-wing" fill="#08080a" d="M0 4C14 2 24 8 30 18C36 8 46 2 60 4C48 8 40 14 36 24L30 30L24 24C20 14 12 8 0 4Z" />
        </svg>
      ))}
    </div>
  );
}

// Water beads rising through the fog.
export function Droplets() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {[8, 19, 31, 68, 79, 90, 14, 85].map((left, i) => (
        <span key={left} className="droplet" style={{ left: `${left}%`, width: 8 + (i % 3) * 6, animationDelay: `${i * -0.7}s`, animationDuration: `${4 + (i % 4)}s` }} />
      ))}
    </div>
  );
}

