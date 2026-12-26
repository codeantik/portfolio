// Screen-printed inserts. Beat zero is the first kick, 112 BPM.
export const beat = 60 / 112;
const ink = "#1b0e25", cream = "#fff3dc", lime = "#dcfa54", pink = "#ff608b", blue = "#a698ff";
export const hits = [
  [8.6,1.7,"My facts.","Borrowed hat.",pink],
  [17.7,2.2,"2,000+","coding problems",lime],
  [26.9,2.3,"−30%","average deployment time",blue],
  [36.3,2.3,"50 / 50","Who broke it?",pink],
  [40,2,"½ of Phase 2","in four months",lime],
  [48,2.6,"100%","Okay, probably me.",pink],
  [54.3,2.5,"RAG","Look it up first.",blue],
  [60.6,2,"−50%","AWS costs",lime],
  [76,2.2,"Check it.","Show the evidence.",pink],
  [93.9,1.9,"TypeScript","Python",blue],
  [95.8,1.8,"React","FastAPI",lime],
  [97.6,1.9,"LangGraph","Postgres",pink],
  [99.5,1.9,"AWS","Azure",blue],
  [103.35,1,"Plan.","01",lime],[104.35,.9,"Build.","02",pink],[105.25,.85,"Ship.","03",blue]
];
const sat = x => Math.min(1,Math.max(0,x));
export function motion(c,t) {
  const pulse = (1-t/beat%1)**4;
  for (const [start,len,label,sub,color] of hits) {
    const u=t-start;
    if(u<0||u>=len) continue;
    const p=u/len, sign=color===pink?-1:1;
    const open=Math.min(1-(1-sat(u/.28))**3,1-(1-sat((len-u)/.24))**3);
    c.save(); c.translate(1280,720);
    // Circular iris with independently rotating spokes and offset ink shadows.
    c.beginPath(); c.arc(0,0,1510*open,0,7); c.clip();
    c.fillStyle=color; c.fillRect(-1300,-740,2600,1480);
    c.save(); c.rotate(sign*u*.23); c.fillStyle=cream; c.globalAlpha=.26;
    for(let j=0;j<24;j++){
      c.rotate(Math.PI/12); c.beginPath(); c.moveTo(0,0); c.lineTo(1600,0); c.lineTo(1600,170); c.fill();
    }
    c.restore();
    c.rotate(sign*(p-.5)*.17);
    const r=(.94+.06*p+.04*pulse)*open;
    c.scale(r,r);
    for(let j=0;j<12;j++){
      const a=j*2.4, x=Math.cos(a)*1110,y=Math.sin(a)*570;
      c.save(); c.translate(x,y+45*Math.sin(u*6+j)); c.rotate(a+u*sign);
      c.fillStyle=j%2?ink:cream;
      for(let k=0;k<4;k++){c.rotate(Math.PI/4);c.fillRect(-73,-10,146,20);}
      c.restore();
    }
    c.font='900 430px "Arial Black", sans-serif'; c.textAlign="center";
    const chars=Array.from(label), widths=chars.map(ch=>c.measureText(ch).width);
    const total=widths.reduce((a,b)=>a+b,0), scale=Math.min(1.3,2020/total);
    let x=-total/2;
    chars.forEach((ch,i)=>{
      const d=sat((u-.012*i)/.27), bounce=1+2.7*(d-1)**3+1.7*(d-1)**2;
      c.save(); c.translate((x+widths[i]/2)*scale,50+450*(1-bounce)+15*Math.sin(i+u*7));
      c.scale(scale,scale*bounce); c.rotate(.03*Math.sin(i+u*5));
      c.fillStyle=cream;c.fillText(ch,13,21);c.fillStyle=ink;c.fillText(ch,0,0);
      c.restore(); x+=widths[i];
    });
    c.translate(2600*(1-sat((u-.1)/.28))**3,315); c.rotate(-.06*sign);
    c.font='700 120px Kalam, sans-serif';
    const w=c.measureText(sub).width+150;
    c.fillStyle=ink;c.fillRect(-w/2,-112,w,205); c.fillStyle=cream;c.fillText(sub,0,39);
    c.restore();
  }
}
