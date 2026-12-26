import { beat as B, hits } from "./motion.js";
const hz = (n) => 440 * 2 ** ((n - 69) / 12);

export function score(s, T, { said, done, V, FULL, noises }) {
  const piano = (t, notes, dur, vol) => notes.forEach((n, i) => { const u = t + i * 0.009; s.tone(u, hz(n), { vol, attack: 0.006, decay: dur, send: 0.3 }); s.tone(u, hz(n) * 2, { vol: vol * 0.22, attack: 0.004, decay: dur * 0.45 }); s.tone(u, hz(n) * 6.01, { vol: vol * 0.05, attack: 0.002, decay: 0.09 }); });
  const bell = (t, n, vol = 0.1) => { s.tone(t, hz(n), { vol, attack: 0.004, decay: 1.1, send: 0.5 }); s.tone(t, hz(n) * 4, { vol: vol * 0.22, attack: 0.002, decay: 0.28, send: 0.4 }); };
  const bass = (t, n, vol) => { s.koto(t, hz(n), vol, 0.986); s.tone(t, hz(n), { type: "triangle", vol: vol * 0.75, attack: 0.008, decay: 0.42, cut: 420 }); };
  // The band stops at these moments and comes in again after them.
  const thump = said("defence", "defen"), HUSH = [[said("college", "far") - 0.1, done("college") + 0.35], [said("neki", "fifty") - 0.15, done("neki") + 0.2], [said("owner", "hundred") - 0.25, done("owner") + 0.35], [said("agent", "more") - 0.25, done("agent") + 0.3], [said("defence", "tax") - 0.3, thump + 0.6], [said("claim", "family") - 0.1, done("claim") + 0.4], [V.hat.at - 0.4, T.end]], quiet = (t) => HUSH.some(([a, b]) => t > a && t < b);
  const last = V.hat.at - 0.4;
  // Sixteenth-note pocket, octave pickups and clipped dominant ninths.
  const chords=[[38,53,57,60,64],[43,53,59,62,69],[34,53,57,62,65],[33,55,61,64,71]];
  for(let bar=0;bar*4*B<last;bar++){
    const [root,...notes]=chords[[0,0,1,1,0,2,1,3][bar%8]];
    const thin=bar%8===6 || bar===0 || bar===31;
    for(let i=0;i<16;i++){
      const t=(bar*4+i/4)*B+(i%2)*.014;
      if(t>=last||quiet(t)) continue;
      if((thin?[0,10]:bar%2?[0,3,7,10,14]:[0,6,8,11]).includes(i)) s.kick(t,.34);
      if(i===4||i===12){ s.snare(t,.14); s.clap(t+.012,.065); }
      if(!thin && (i%2===0||i===7||i===15)) s.hat(t,i%4===2?.045:.019,i===14);
      const line=bar%2?{0:0,3:12,6:7,7:10,10:0,14:12,15:7}:{0:0,3:7,6:12,8:0,11:10,13:7};
      if(i in line && (!thin||i%2===0)){
        const f=hz(root+line[i]), dur=i===0?.47:.21;
        s.sub(t,f,dur,.19,f*1.04);
        s.tone(t,f*2,{type:"triangle",attack:.003,vol:.14,decay:dur*.7,cut:850});
        s.koto(t,f*2,.105,.955);
      }
      if(!thin && [2,5,9,14].includes(i)) s.clav(t,notes.map(hz),i===9?.18:.085,.042,i===5?950:1950);
      if(i===0 && bar%2===0) piano(t,notes,1.35,.038);
      if(bar%4===3 && [6,10,13].includes(i)) s.brass(t,notes.slice(1).map(n=>hz(n+(i===10?2:0))),.16,.033);
    }
  }
  for(const [t] of hits){ s.whoosh(t-.12,.25,.047); s.snap(t+.22,.13); }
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
