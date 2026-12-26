// A small band in the corner of the room: walking bass, brushes, finger snaps, an electric piano. 104 beats a minute with a swing, F major.
// It keeps out of his way, stops for the jokes, and plays its tune when he is done. Notes are MIDI numbers.
const hz = (n) => 440 * 2 ** ((n - 69) / 12);

export function score(s, T, { said, done, V, FULL, noises }) {
  const B = 60 / 104, BAR = 4 * B, late = 0.64; // the off-beat comes late: that is the swing
  const CHANGES = [[41, [57, 60, 64, 67]], [38, [57, 60, 65, 69]], [43, [58, 62, 65, 69]], [36, [58, 62, 64, 69]], [41, [57, 60, 64, 67]], [45, [55, 60, 64, 67]], [46, [57, 62, 65, 69]], [36, [58, 62, 64, 69]]]; // F Dm Gm C, F Am B flat C
  const WALK = [[0, 4, 7, 9], [0, 3, 7, 10], [0, 3, 7, 5], [0, 4, 7, 10], [0, 4, 7, 5], [0, 3, 7, 3], [0, 4, 7, 4], [0, 2, 4, 7]];
  const TUNE = [[[0, 81], [1.64, 79], [2, 76], [3.64, 77]], [[1, 74], [2, 72], [3, 69]], [[0, 70], [1, 74], [1.64, 77], [3, 76]], [[0.64, 74], [2, 72], [3.64, 76]], [[0, 77], [1, 81], [2.64, 84]], [[0, 83], [1, 79], [2, 76]], [[0, 77], [0.64, 81], [2, 86], [3, 84]], [[0, 82], [1, 79], [2, 76], [3, 72]]];
  const piano = (t, notes, dur, vol) => notes.forEach((n, i) => { const u = t + i * 0.009; s.tone(u, hz(n), { vol, attack: 0.006, decay: dur, send: 0.3 }); s.tone(u, hz(n) * 2, { vol: vol * 0.22, attack: 0.004, decay: dur * 0.45 }); s.tone(u, hz(n) * 6.01, { vol: vol * 0.05, attack: 0.002, decay: 0.09 }); });
  const bell = (t, n, vol = 0.1) => { s.tone(t, hz(n), { vol, attack: 0.004, decay: 1.1, send: 0.5 }); s.tone(t, hz(n) * 4, { vol: vol * 0.22, attack: 0.002, decay: 0.28, send: 0.4 }); };
  const bass = (t, n, vol) => { s.koto(t, hz(n), vol, 0.986); s.tone(t, hz(n), { type: "triangle", vol: vol * 0.75, attack: 0.008, decay: 0.42, cut: 420 }); };
  const brush = (t, vol, dur = 0.16) => s.hiss(t, { vol, attack: dur * 0.45, decay: dur * 0.55, from: 3600, to: 5200, q: 0.5 });

  // The band stops at these moments and comes in again after them.
  const thump = said("defence", "defen"), HUSH = [[said("college", "far") - 0.1, done("college") + 0.35], [said("neki", "fifty") - 0.15, done("neki") + 0.2], [said("owner", "hundred") - 0.25, done("owner") + 0.35], [said("agent", "more") - 0.25, done("agent") + 0.3], [said("defence", "tax") - 0.3, thump + 0.6], [said("claim", "family") - 0.1, done("claim") + 0.4], [V.hat.at - 0.4, T.end]], quiet = (t) => HUSH.some(([a, b]) => t > a && t < b);
  const last = V.hat.at - 0.4;
  for (let bar = 0; bar * BAR < last; bar++) {
    const [root, notes] = CHANGES[bar % 8], from = bar * BAR, full = FULL.some(([a, b]) => from > a && from < b), tune = from > T.me - 0.5 || from < V.hello.at + 0.2;
    for (let q = 0; q < 4; q++) {
      const t = from + q * B; if (t > last || quiet(t)) continue;
      bass(t, root + WALK[bar % 8][q], q ? 0.27 : 0.33); if (q % 2) { s.snap(t, 0.1); brush(t, 0.05, 0.2); } else brush(t, 0.028, 0.3); s.hat(t + B * late * (q % 2), 0.016); if (!full || tune) brush(t + B * late, 0.02, 0.1);
      if (q === 0 && bar % 2 === 0) piano(t, notes, 1.5, 0.045); if (q === 1 && bar % 2) piano(t + B * late, notes, 0.7, 0.042); if (q === 3 && bar % 4 === 2) piano(t + B * late, notes.map((n) => n + 1), 0.25, 0.03);
    }
    if (tune) for (const [q, n] of TUNE[bar % 8]) { const t = from + q * B; if (t < last && !quiet(t)) bell(t, n, 0.075); }
  }
  // A phrase of the tune wherever he takes a breath between two chapters
  for (const id of ["college", "signzy", "neki", "agent", "bill", "tax", "anime", "words", "me"]) { const t = Math.round((V[id].at - 1.05) / B) * B; [[0, 72], [late, 76], [1, 79], [1 + late, 81]].forEach(([q, n], i) => bell(t + q * B, n + (id === "tax" || id === "words" ? -3 : 0), 0.05 + i * 0.006)); }

  // Paper, pencil, marker: whatever happens on the desk is heard
  for (const [what, a, b] of noises) {
    if (what === "scratch") s.scratch(a, b - a, 0.062, 4600, 11); if (what === "swipe") { s.hiss(a, { vol: 0.09, attack: (b - a) * 0.5, decay: (b - a) * 0.6, from: 1900, to: 2700, q: 1.6 }); }
    if (what === "pat") { s.whoosh(a - 0.24, 0.24, 0.035); s.pat(a, 0.32); s.hiss(a, { vol: 0.1, decay: 0.06, from: 2100, q: 0.6 }); if (b < T.end) s.paper(b + 0.05, 0.07); }
  }
  s.paper(T.resume + 0.3, 0.2); s.hiss(T.resume + 0.3, { vol: 0.12, attack: 0.5, decay: 0.45, from: 1500, to: 2600, q: 0.6 }); s.pat(T.resume + 1.15, 0.2);
  { const rip = said("bill", "half"); s.scratch(rip - 0.03, 0.34, 0.2, 2600, 46); s.hiss(rip, { vol: 0.2, attack: 0.05, decay: 0.3, from: 2400, to: 4600, q: 0.7 }); s.paper(rip + 0.35, 0.12); }
  s.chunk(thump, 0.85); s.taiko(thump, 58, 0.5); s.pat(thump, 0.5);
  for (const [id, sent] of [["anime", said("anime", "real") - 0.25], ["claim", said("claim", "against") - 0.1]]) { const from = id === "anime" ? said("anime", "built") + 0.3 : T.claim + 0.35; for (let t = from, i = 0; t < Math.min(from + 1.05, sent - 0.12); t += 0.085, i++) s.key(t, 0.075 + 0.02 * (i % 3)); s.click(sent - 0.06, 0.24); bell(sent + 0.05, 84, 0.05); bell(sent + 0.13, 88, 0.05); }
  for (const [a, b] of FULL) { if (a > 0) s.whoosh(a, 0.8, 0.05); if (b < T.end) s.whoosh(b, 0.8, 0.05); }
  // The room: gas in the lamp, a clock somewhere
  s.hiss(0, { vol: 0.008, attack: 1, decay: T.end, from: 900, q: 0.3 }); for (let t = 0.4, i = 0; t < T.end - 1; t += 1, i++) s.hiss(t, { vol: 0.02, decay: 0.012, from: i % 2 ? 2900 : 3700, q: 6, send: 0.3 });
  // The hat comes off. That is the end of the tune, too
  { const off = V.hat.at + 0.55; s.hiss(off, { vol: 0.07, attack: 0.15, decay: 0.3, from: 1200, to: 700, q: 0.5 }); const t = done("hat") + 0.12; [[0, 72], [0.2, 76], [0.4, 79]].forEach(([d, n]) => bell(t + d, n, 0.09)); s.snap(t + 0.62, 0.2); piano(t + 0.85, [53, 57, 60, 64, 69], 2.4, 0.06); bass(t + 0.85, 29, 0.42); bell(t + 0.85, 84, 0.09); }
}
