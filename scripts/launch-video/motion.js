// Screen-printed inserts. Beat zero is the first kick, 128 BPM.
export const beat = 60 / 128;
const ink = "#1b0e25", cream = "#fff3dc", lime = "#dcfa54", pink = "#ff608b", blue = "#a698ff";
export const hits=[], wipes=[], labels=[];
export function sync(T,said){
  const at=(id,word)=>said(id,word)-.16;
  hits.push(
    [at("honest","facts"),1.55,"My facts.","Borrowed hat.",pink],
    [at("college","2000"),2,"2,000+","coding problems",lime],
    [at("neki","50"),2.05,"50 / 50","Who broke it?",pink],
    [at("owner","half"),1.95,"½ of Phase 2","in four months",lime],
    [at("owner","100"),1.8,"100%","Okay, probably me.",pink],
    [at("agent","rag"),1.9,"RAG","Look it up first.",blue],
    [at("bill","half"),1.6,"−50%","AWS costs",lime],
    [at("defence","every"),2.2,"Check it.","Show the evidence.",pink],
    [at("words","typescript"),1.65,"TypeScript","Python",blue],
    [at("words","react"),1.5,"React","FastAPI",lime],
    [at("words","lang"),1.45,"LangGraph","Postgres",pink],
    [at("words","aws"),1.45,"AWS","Azure",blue],
    [at("me","plan"),.76,"Plan.","01",lime],[at("me","build"),.77,"Build.","02",pink],[at("me","ship"),.76,"Ship.","03",blue]
  );
  for(const id of ["resume","college","neki","agent","tax","defence","anime","claim","words","me","check"]) wipes.push(T[id]+.22);
  labels.push([T.resume+.75,"MY RÉSUMÉ"],[T.college+.5,"COMPUTER SCIENCE"],[T.neki+.48,"NEKI   /   2 DEVELOPERS"],
    [at("owner","data"),"END TO END"],[T.agent+.52,"PRODUCTION AI"],[at("bill","stayed"),"3 YEARS"],
    [T.defence+.47,"TAX   /   FINANCE"],[T.anime+.45,"NimeCue"],[T.claim+.45,"NoCap"]);
  for(const h of hits) {
    const next=hits.find(b=>b[0]>h[0]);
    if(next) h[1]=Math.min(h[1],next[0]-h[0]);
  }
}
export function camera(c,t){
  const whip=wipes.reduce((v,a)=>v+Math.exp(-40*(t-a)**2),0);
  const z=1.035+.018*Math.sin(2.3*t)+.14*whip;
  c.translate(1280+12*Math.sin(t*3),720);c.rotate(.006*Math.sin(2*t)+.054*whip);c.scale(z,z);c.translate(-1280,-720);
}
function transitions(c,t){
  for(const [a,title] of labels){
    const u=t-a;if(u<0||u>2.6)continue;
    c.save();c.translate(100-1600*((1-sat(u/.36))**4+sat((u-2.28)/.32)**3),155+10*Math.sin(5*u));c.rotate(-.045);
    c.font="900 74px Arial";const w=c.measureText(title).width+155;
    c.fillStyle=pink;c.fillRect(16,-68,w,142);c.fillStyle=ink;c.fillRect(0,-86,w,142);
    c.fillStyle=cream;c.fillText(title,108,12);
    c.translate(54,-16);c.rotate(u*3);c.fillStyle=lime;
    for(let i=0;i<4;i++){c.rotate(Math.PI/4);c.fillRect(-35,-7,70,14);}
    c.restore();
  }
  wipes.forEach((a,i)=>{
    if(Math.abs(t-a)>.56)return;
    c.save();c.translate(1280,720);c.scale(i%2?1:-1,1);c.rotate(i%3===0?.38:-.23);
    if(i%3===1){
      // A record spins through the lens, then opens from the centre.
      const progress=sat((t-a+.46)/.92);
      const radius=1540*Math.sin(Math.PI*progress)**3;
      c.rotate(progress*5);
      c.fillStyle=ink;c.beginPath();c.arc(0,0,radius,0,7);c.fill();
      for(let j=1;j<13;j++){
        c.lineWidth=5;c.strokeStyle=j%2?blue:pink;
        c.beginPath();c.arc(0,0,radius*j/13,j*.51,j*.51+4);c.stroke();
      }
      c.fillStyle=lime;c.beginPath();c.arc(0,0,radius*.24,0,7);c.fill();
      c.fillStyle=ink;c.beginPath();c.arc(0,0,radius*.045,0,7);c.fill();
      c.restore();return;
    }
    if(i%3===2){
      // A travelling wave of halftone dots.
      for(let y=-5;y<=5;y++)for(let x=-7;x<=7;x++){
        const k=sat(1-Math.abs(t-a-.016*x-.01*y)*3.4);
        c.fillStyle=[ink,pink,blue,lime][(x+y+16)%4];
        c.beginPath();c.arc(220*x,220*y,240*Math.sin(k*Math.PI/2),0,7);c.fill();
      }
      c.restore();return;
    }
    for(let j=-6;j<=6;j++){
      const p=sat((t-a+.44-.017*Math.abs(j))/.75);
      const x=5100*(p*p*(3-2*p)-.5);
      c.fillStyle=[pink,blue,lime][i%3];c.fillRect(x-920,j*210,1840,213);
      c.fillStyle=ink;c.fillRect(x-710,j*210,1420,212);
      c.fillStyle=cream;c.font="900 150px Arial";c.textAlign="center";c.fillText("→    →    →    →",x+350*(p-.5),j*210+160);
    }
    c.restore();
  });
}
const sat = x => Math.min(1,Math.max(0,x));
export function motion(c,t) {
  const pulse = (1-t/beat%1)**4;
  transitions(c,t);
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
    const count=1-(1-sat(u/.66))**3;
    const display=label==="2,000+"?Math.round(count*2000).toLocaleString("en-US")+"+":label==="−50%"?"−"+Math.round(count*50)+"%":label==="100%"?Math.round(count*100)+"%":label;
    const chars=Array.from(display), widths=chars.map(ch=>c.measureText(ch).width);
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
