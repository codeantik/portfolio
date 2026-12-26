// Word cues shared by the actor, the moving portrait and the diagrams.
export function direct(said) {
  const cues = [
    ["college","computer","chin",2.2],["college","real","chin",2.8],
    ["neki","broke","heart",2],["owner","data","greet",4.3],
    ["agent","looks","lens",2.6],["bill","stayed","heart",2.7],
    ["defence","confident","chin",2.1],["anime","picks","greet",2],
    ["claim","against","lens",2],["claim","family","heart",1.9],
    ["me","stay","heart",2],["check","check","lens",1.35]
  ].map(([id,word,pose,length])=>({start:said(id,word)-.46,pose,length}));
  const sat=x=>Math.min(1,Math.max(0,x));
  function action(t){
    const cue=cues.find(({start,length})=>t>=start&&t<start+length);
    if(!cue)return {};
    const u=(t-cue.start)/cue.length, k=Math.sin(Math.PI*sat(Math.min(u,1-u)*2.5)/2)**2;
    const {pose}=cue;
    return {k,pose,hand:["lens","greet"].includes(pose)?"right":"left",u};
  }
  const panels=[
    [said("owner","data")-.22,4.45,["DATA","API","UI","TEST"]],
    [said("agent","looks")+.32,2.25,["QUERY","RETRIEVE","ANSWER"]],
    [said("bill","stayed"),2.55,["YEAR 1","YEAR 2","YEAR 3"]]
  ];
  function draw(c,t){
    for(const [a,d,items] of panels){
      const p=(t-a)/d;if(p<=0||p>=1)continue;
      c.save();c.translate(120,1100+650*(1-sat(Math.min(p,1-p)*7))**3);
      c.fillStyle="#190f26";c.beginPath();c.roundRect(0,-145,1570,290,58);c.fill();
      const dx=1520/items.length;
      c.translate(25+dx/2,0);
      c.lineWidth=10;c.strokeStyle="#655576";c.lineCap="round";
      const path=(x)=>{c.beginPath();c.moveTo(0,0);c.lineTo(x,0);c.stroke();};
      path(dx*(items.length-1));
      const x=sat((p-.12)*1.6)*dx*(items.length-1);
      c.strokeStyle="#dcfa54";path(x);
      items.forEach((label,i)=>{
        const k=sat((x-i*dx+100)/100);
        c.save();c.translate(i*dx,-22*Math.sin(k*Math.PI));
        c.fillStyle=k===1?"#dcfa54":"#a698ff";c.beginPath();c.roundRect(-dx*.38,-70,dx*.76,140,28);c.fill();
        c.font="900 56px Arial";c.textAlign="center";c.fillStyle="#190f26";c.fillText(label,0,19);
        c.restore();
      });
      c.restore();
    }
  }
  return {action,draw};
}
