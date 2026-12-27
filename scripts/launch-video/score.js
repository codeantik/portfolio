import { beat as B, hits, wipes } from "./motion.js";
const hz = (n) => 440 * 2 ** ((n - 69) / 12);

export function score(s, T, { said, done, V, FULL, noises }) {
  const piano = (t, notes, dur, vol) => notes.forEach((n, i) => { const u = t + i * 0.009; s.tone(u, hz(n), { vol, attack: 0.006, decay: dur, send: 0.3 }); s.tone(u, hz(n) * 2, { vol: vol * 0.22, attack: 0.004, decay: dur * 0.45 }); s.tone(u, hz(n) * 6.01, { vol: vol * 0.05, attack: 0.002, decay: 0.09 }); });
  const bell = (t, n, vol = 0.1) => { s.tone(t, hz(n), { vol, attack: 0.004, decay: 1.1, send: 0.5 }); s.tone(t, hz(n) * 4, { vol: vol * 0.22, attack: 0.002, decay: 0.28, send: 0.4 }); };
  const bass = (t, n, vol) => { s.koto(t, hz(n), vol, 0.986); s.tone(t, hz(n), { type: "triangle", vol: vol * 0.75, attack: 0.008, decay: 0.42, cut: 420 }); };
  // The band stops at these moments and comes in again after them.
  const thump = said("defence", "defen"), HUSH = [[said("college", "far") - 0.1, done("college") + 0.35], [said("neki", "fifty") - 0.15, done("neki") + 0.2], [said("owner", "hundred") - 0.25, done("owner") + 0.35], [said("agent", "more") - 0.25, done("agent") + 0.3], [said("defence", "tax") - 0.3, thump + 0.6], [said("claim", "family") - 0.1, done("claim") + 0.4], [V.hat.at - 0.4, T.end]], quiet = (t) => HUSH.some(([a, b]) => t > a && t < b);
  const last = V.hat.at - 0.4;
  // Two-step drums, a floating minor ninth pad and a delayed glass synth.
  const changes=[[37,52,56,59,63],[33,52,56,59,61],[40,51,56,59,66],[35,54,57,61,63]];
  for(let bar=0;bar*4*B<last;bar++){
    const [root,...chord]=changes[Math.floor(bar/2)%4];
    const start=bar*4*B;
    const sparse=start<T.resume || (start>T.tax && start<T.anime) || start>T.check;
    if(bar%2===0&&!quiet(start)) s.pad(start,chord.map(hz),7.6*B,.025,1450);
    for(let i=0;i<16;i++){
      const t=start+B*i/4+(i%2?.022:0);
      if(t>=last||quiet(t))continue;
      if((sparse?[0]:bar%2?[0,7,10]:[0,6,11]).includes(i)){
        s.kick(t,sparse?.18:.32);
        const f=hz(root+(i===7?7:0));
        s.sub(t,f,i===0?.68:.36,.185,f*1.1);
        s.tone(t,f*2,{vol:.09,type:"triangle",attack:.018,decay:.32,cut:470});
      }
      if(!sparse){
        if(i===4||i===12){s.snap(t,.15);s.snare(t,.082);}
        if([2,5,8,10,13,15].includes(i))s.hat(t,i%2?.016:.037,i===10);
        if(i===3||i===14)s.hiss(t,{from:1800,to:550,decay:.045,vol:.05,q:4});
      }
      const seq=bar%2?[[2,2],[5,1],[10,0]]:[[0,0],[3,2],[7,3],[13,1]];
      for(const [step,j] of seq)if(step===i&&(!sparse||j%2===0)){
        const f=hz(chord[j]+(bar%8===7?12:0));
        for(const [delay,vol] of [[0,.066],[.75,.021],[1.5,.009]]){
          const at=t+delay*B;
          s.tone(at,f,{attack:.012,decay:.45,vol,send:.42});
          s.tone(at,f*3.01,{attack:.004,decay:.095,vol:vol*.29,send:.22});
        }
      }
    }
  }
  for(const [t] of hits){ s.whoosh(t-.12,.25,.047); s.snap(t+.22,.13); }
  for(const t of wipes) s.whoosh(t-.32,.55,.065);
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
  { const off = V.hat.at + 0.55; s.hiss(off, { vol: 0.07, attack: 0.15, decay: 0.3, from: 1200, to: 700, q: 0.5 }); const t = done("hat") + 0.12; [[0, 68], [0.2, 71], [0.4, 75]].forEach(([d, n]) => bell(t + d, n, 0.09)); s.snap(t + 0.62, 0.2); piano(t + 0.85, [52, 56, 59, 63], 2.4, 0.06); bass(t + 0.85, 37, 0.42); bell(t + 0.85, 80, 0.09); }
}
