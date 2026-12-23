// Side-on silhouette with a drawn walk cycle: four key poses, blended.
function Leg({ late = false }) {
  return (
    <g className={`walk-thigh ${late ? "walk-late" : ""}`}>
      <path d="M86 196H114L110 276H92Z" />
      <g className={`walk-shin ${late ? "walk-late" : ""}`}>
        <path d="M91 266H111L108 336Q126 340 132 350H93Z" />
      </g>
    </g>
  );
}

export default function Walker({ className = "" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 352" fill="#04080a" className={`overflow-visible ${className}`}>
      <Leg late />
      <g className="walk-body">
        <path className="walk-tail" d="M78 108Q60 160 50 214Q38 262 14 286Q58 290 92 270L112 268Q124 200 120 112Z" />
        <path d="M80 100Q100 88 120 102Q130 150 122 208L112 262H84Q74 180 80 100Z" />
        <path d="M84 106L79 74L86 60H118V84L120 82L116 106Z" />
        <path d="M86 60Q84 44 100 42H118Q124 52 122 60L129 70L122 73Q124 84 116 88Q106 94 92 88Q84 78 86 60Z" />
        <path d="M84 72Q76 84 80 92L94 86L92 50L84 50Z" />
        <path d="M70 46Q100 54 136 44L134 39Q126 42 122 41L126 -8Q104 -14 84 -7L86 41Q78 42 71 40Z" />
        <circle cx="117" cy="62" r="4.5" fill="#e2aa48" className="walk-lens" />
      </g>
      <Leg />
      <g className="walk-arm">
        <path d="M92 108Q104 100 114 110L118 160L134 192L124 200L102 168Z" />
        <circle cx="130" cy="198" r="8" />
        <path d="M126 192L134 194L146 338H142Z" />
      </g>
    </svg>
  );
}
