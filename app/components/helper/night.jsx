"use client";

import { m, useReducedMotion } from "framer-motion";
import { touch } from "./secret";

// Original night scenery shared by the opening, the card scene and the footer.
export function Moon({ className = "" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 400 400" className={`moon ${className}`}>
      <defs>
        <radialGradient id="moon-fill" cx="42%" cy="38%">
          <stop offset="0" stopColor="#f0344e" />
          <stop offset="0.6" stopColor="#b8102c" />
          <stop offset="1" stopColor="#7a0a20" />
        </radialGradient>
      </defs>
      <circle cx="200" cy="200" r="196" fill="url(#moon-fill)" />
      <path fill="#5c0a1c" opacity="0.4" d="M96 92Q150 60 196 96Q214 132 168 146Q120 168 92 140ZM232 196Q296 168 318 214Q330 268 276 282Q226 276 222 238ZM118 252Q156 236 176 268Q170 308 130 300Q104 280 118 252ZM262 86Q290 78 300 104Q290 126 266 116Z" />
    </svg>
  );
}

// Gaslit rooftops: [x, width, height, roof].
const blocks = [[0, 90, 96, 26], [90, 60, 132, 0], [150, 110, 84, 34], [260, 70, 118, 22], [330, 120, 70, 0], [450, 80, 60, 24], [530, 130, 44, 0], [660, 110, 40, 18], [770, 120, 50, 0], [890, 90, 62, 26], [980, 110, 74, 0], [1090, 70, 110, 30], [1160, 100, 88, 0], [1260, 80, 128, 28], [1340, 100, 100, 0]];
const farCity = "M0 260V150H50V120H96V150H150V96L176 60L202 96V140H280V108H330V140H420V84H434V40L446 10L458 40V84H472V140H560V112H620V136H700V100L726 70L752 100V136H850V104H910V130H980V74H994V96H1040V130H1120V90L1150 52L1180 90V126H1270V98H1330V130H1440V260Z";

function City({ clock }) {
  return (
    <g>
      <g fill="#0d0710">
        {blocks.map(([x, wide, tall, roof]) => (
          <path key={x} d={`M${x} 260V${230 - tall}L${x + wide / 2} ${230 - tall - roof}L${x + wide} ${230 - tall}V260ZM${x + wide * 0.7} ${230 - tall}v-26h12v26Z`} />
        ))}
        <path d="M196 260V60H190V52H200L223 6L246 52H256V60H250V260Z" />
        <path d="M384 252V150M1052 252V150" stroke="#0d0710" strokeWidth="5" />
      </g>
      <g fill="rgb(var(--gas))">
        <circle cx="223" cy="82" r="17" />
        {blocks.flatMap(([x, wide, tall], i) => [0.22, 0.52].map((at, j) => (i + j) % 3 ? <rect key={`${x}-${j}`} x={x + wide * at} y={244 - tall + ((i * 7 + j * 11) % 20)} width="9" height="14" opacity="0.85" /> : null))}
        {[384, 1052].map((x) => (
          <g key={x} className="lamp"><circle cx={x} cy="142" r="30" opacity="0.2" /><circle cx={x} cy="142" r="9" /></g>
        ))}
      </g>
      <path className="clock-hands" d="M223 82V70M223 82L231 86" stroke="#0d0710" strokeWidth="3" />
      {clock && (
        <circle
          cx="223" cy="82" r="26" fill="transparent" role="button" tabIndex="0" aria-label="Touch the clock" className="pointer-events-auto cursor-pointer"
          onClick={(e) => touch("clock", e.currentTarget)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" && e.key !== " ") return;
            e.preventDefault();
            touch("clock", e.currentTarget);
          }}
        />
      )}
    </g>
  );
}

// Rooftops. `far` is paler and lower, like mist between the layers.
export function Ridge({ far = false, clock = false, className = "" }) {
  return (
    <svg aria-hidden={clock ? undefined : "true"} viewBox="0 0 1440 260" preserveAspectRatio="xMidYMax slice" className={`absolute inset-x-0 bottom-0 w-full ${className}`}>
      {far ? (
        <>
        <path style={{ fill: "var(--far)" }} d={farCity} />
        </>
      ) : (
        <>
        <City clock={clock} />
        </>
      )}
    </svg>
  );
}

// Waves for cloth in the wind: same path structure in every frame, so they blend smoothly.
export function Cloth({ frames, duration = 2.6, ...props }) {
  const reduced = useReducedMotion();
  return (
    <m.path
      initial={false}
      animate={{ d: reduced ? frames[0] : [...frames, frames[0]] }}
      transition={reduced ? undefined : { duration, repeat: Infinity, ease: "easeInOut" }}
      d={frames[0]}
      {...props}
    />
  );
}

export function Mist({ className = "" }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 bottom-0 overflow-hidden [mask-image:linear-gradient(transparent,#000_35%_65%,transparent)] ${className}`}>
      <div className="mist" />
      <div className="mist mist-slow" />
    </div>
  );
}
