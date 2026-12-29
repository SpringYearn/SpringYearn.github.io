import { type Study, type Point, clamp, disk, green, ink, line, mix, muted, paper, polygon, ring, tau, teal, ticks } from "./preview-primitives";
import { rifleColor, rifleProfile } from "./replay-prop";

const {sin, cos} = Math;

// Track a wheel in screen space. The callout samples its real rotation and position.
export const traceGraph: Study = (c,s) => {
  const x=mix(320+78*sin(s.time*.94),clamp(s.x,195,445),s.weight);
  const y=mix(249+6*sin(2*s.time),clamp(s.y,189,294),s.weight);
  const axle=s.take%2 ? -97 : 98;
  const target=x+axle, spin=s.time*4.4+x/29;
  const bg=c.createLinearGradient(0,70,0,y+30);
  bg.addColorStop(0,ink); bg.addColorStop(1,"#36494c");
  c.fillStyle=bg; c.fillRect(0,52,640,y-22);
  for(let i=0;i<20;i++) {
    const u=700-((i*40+s.time*35)%800);
    const h=56+30*cos(23*i)+19*sin(45*i);
    c.fillStyle="#283638";c.fillRect(u,y+29-h,38,h);
  }
  line(c,[0,y+30],[640,y+30],"#9fb9ad80");
  for(let i=0;i<8;i++) {
    const u=640-((i*100+s.time*130)%800);
    line(c,[u,y+55],[u+48,y+55],"#687474",3);
  }
  c.save(); c.translate(x,y);
  c.beginPath();c.ellipse(0,25,168,10,0,0,tau);c.fillStyle="#0e1011";c.fill();
  polygon(c,[[-157,-34],[-104,-43],[-56,-79],[24,-79],[91,-43],[152,-27],[167,-5],[156,11],[-145,11],[-163,-6]],green);
  polygon(c,[[-91,-44],[-51,-73],[-25,-73],[-24,-44]],"#293332");
  polygon(c,[[-17,-73],[21,-73],[78,-44],[-14,-44]],"#293332");
  polygon(c,[[23,-71],[78,-44],[33,-44]],"#69898a");
  polygon(c,[[-160,-14],[155,-22],[167,-5],[156,11],[-145,11]],"#719287");
  polygon(c,[[-63,-8],[56,-17],[28,3],[-55,3]],"#486563");
  line(c,[-157,-25],[-134,-25],"#ef957e",6);
  line(c,[127,-23],[155,-18],paper,6);
  for (const u of [-97,98]){
    disk(c,u,0,32,"#171a1a");ring(c,u,0,23,teal,2);
    for(let i=0;i<5;i++){
      const a=i*tau/5+spin;
      line(c,[u,0],[u+18*cos(a),18*sin(a)],paper,4);
    }
    disk(c,u,0,6,muted);
  }
  c.restore();
  c.save();c.translate(target,y);
  ring(c,0,0,38,green,1.5);
  c.strokeStyle=paper;c.lineWidth=3;
  for(let i=0;i<4;i++){
    c.rotate(tau/4);c.beginPath();c.moveTo(31,-47);c.lineTo(47,-47);c.lineTo(47,-31);c.stroke();
  }
  c.restore();
  // Anchor the graph on the opposite side of the tracked point.
  const sign=axle>0 ? -1 : 1, label=target+sign*82;
  const elbow:Point=[label,y-100];
  line(c,[target,y],elbow,paper,1.25);
  line(c,elbow,[label+sign*135,y-100],paper,1.25);
  disk(c,target,y,4,green); disk(c,...elbow,3,paper);
  for(let i=0;i<24;i++){
    const amp=10+22*(.5+.5*sin(spin-i*.38))*(.8+.2*cos(spin*.6+i));
    const u=label+sign*(i*5.5+6);
    line(c,[u,y-110],[u,y-110-amp],i===0?paper:teal,3.4);
  }
};

// Use one world-space track for the map, the camera cone and the framed shot.
type Vec = [number,number,number];
const track=(t:number):Point=>[4.7*(t-.5),1.05*sin(tau*(t-.18))];

export function replay(): Study {
  let close=0;
  return (c,s)=>{
    close=mix(close,s.take%2,s.dt===0?1:1-Math.exp(-9*s.dt));
    const t=mix(.5-.5*cos(s.time*.75),clamp((s.x-80)/480),s.weight);
    const [px,pz]=track(t), gait=12*Math.PI*t;
    const angle=mix(.33*sin(s.time*.72),clamp((s.y-200)/157,-.9,.9),s.weight)
      +mix(.48,-.94,close);
    const ca=cos(angle),sa=sin(angle);
    const distance=mix(4.7,3.45,close);
    const eye:Point=[px+sa*distance,pz+ca*distance];
    const map=(x:number,z:number):Point=>[151+x*14,166+z*14];
    c.fillStyle="#292e2f"; c.fillRect(42,55,218,224);
    for(let k=-7;k<=7;k++){
      line(c,map(-7,k),map(7,k),muted);line(c,map(k,-7),map(k,7),muted);
    }
    // Simple architectural set, with a clear lane through the centre.
    const blocks=[[ -4.9,-3.7,1.3,2.8],[-2.6,-4,1.5,1.65],[0,-3.6,1.1,2.95],
      [2.3,-4,1,2.3],[4.7,-3.6,1.6,3.8],[5.3,-1.2,.8,2.7],[-5.4,-1,.8,3.2]];
    for(const [x,z,w] of blocks){
      c.fillStyle=teal;c.fillRect(...map(x-w/2,z-w/2),14*w,14*w);
    }
    const cone=(side:number)=>map(px+side*ca*1.55,pz-side*sa*1.55);
    const camera=map(...eye);
    polygon(c,[camera,cone(-1),cone(1)],green+"3b");
    for(const side of [-1,1])line(c,camera,cone(side),green,1.2);
    for(let i=0;i<36;i++)disk(c,...map(...track(i/35)),1.5,paper);
    disk(c,...map(px,pz),6,green); ring(c,...map(px,pz),10,green);
    c.save();c.translate(...camera);c.rotate(-angle);
    c.fillStyle=paper;c.fillRect(-9,-4,18,11);c.fillRect(-5,-9,10,4);
    c.restore();

    // Perspective projection of the same set, through the moving camera.
    const lens=323;
    const project=([x,y,z]:Vec):Point=>{
      const dx=x-eye[0], dz=z-eye[1], d=Math.max(.15,-dx*sa-dz*ca);
      return [438+lens*(dx*ca-dz*sa)/d,141+lens*((1.17-y)/d)];
    };
    c.save();
    c.beginPath();c.rect(273,55,324,224);c.clip();
    const sky=c.createLinearGradient(0,55,0,279);
    sky.addColorStop(0,"#7a9694");sky.addColorStop(.38,"#dce2c9");sky.addColorStop(.39,"#667776");sky.addColorStop(1,"#293638");
    c.fillStyle=sky;c.fillRect(273,55,324,224);
    // Clip the floor grid to the camera's near plane before projection.
    const grid=(a:Vec,b:Vec)=>{
      const depth=([x,,z]:Vec)=>(eye[0]-x)*sa+(eye[1]-z)*ca;
      const u=depth(a),v=depth(b);
      if(u<1&&v<1)return;
      if(u<1||v<1){
        const t=(1-u)/(v-u),cut:Vec=[mix(a[0],b[0],t),0,mix(a[2],b[2],t)];
        if(u<1)a=cut;else b=cut;
      }
      line(c,project(a),project(b),"#dcead22a");
    };
    for(let i=-14;i<=14;i++){
      grid([i,0,-14],[i,0,14]);grid([-14,0,i],[14,0,i]);
    }
    for(const [x,z,w,h] of blocks.sort((a,b)=>(b[0]-a[0])*sa+(b[1]-a[1])*ca)) {
      if((x-eye[0])*sa+(z-eye[1])*ca>-w) continue;
      const face=(u:number,v:number):Vec=>[x+u*w/2,0,z+v*w/2];
      const rim=[face(-1,-1),face(1,-1),face(1,1),face(-1,1)];
      for(let i=0;i<4;i++){
        const [a,,b]=rim[i],[d,,e]=rim[(i+1)%4];
        if((eye[0]-a)*(e-b)-(eye[1]-b)*(d-a)<0)continue;
        polygon(c,[project([a,0,b]),project([d,0,e]),project([d,h,e]),project([a,h,b])],i%2?"#405356":"#577270");
        line(c,project([a,h,b]),project([d,h,e]),"#cedab9",2);
      }
    }
    // The shoulder, both grips and the prop share the same moving frame.
    const joint=(x:number,y:number,z:number)=>project([px+x,y,pz+z]);
    const hip=.87+.045*cos(gait*2);
    const [fx,fy]=joint(0,0,0);
    c.beginPath();c.ellipse(fx,fy,46,7,0,0,tau);c.fillStyle="#152322a6";c.fill();
    c.lineCap="round";
    const thick=44/distance;
    for(const side of [-1,1]){
      const swing=sin(gait)*side, lift=Math.max(0,-cos(gait)*side);
      const knee=joint(.16+.23*swing,.49+.1*lift,side*.105);
      const color=side===1?green:"#658477";
      line(c,joint(0,hip,side*.095),knee,color,thick*1.24);
      line(c,knee,joint(.45*swing-.13*lift,.075+.32*lift,side*.11),color,thick);
    }
    const pitch=.105+.036*sin(gait*2+.45);
    const dx=cos(pitch)/100,dy=sin(pitch)/100;
    const shoulder=.105+.018*sin(gait);
    const gun=([u,v]:Point,z=0)=>joint(shoulder+dx*u-dy*v,hip+.51-dy*u-dx*v,.115+z);
    const frontGrip=gun([68,5]), rearGrip=gun([34,10],.035);
    const farElbow=joint(.41,hip+.25+.018*cos(gait),-.16);
    const nearElbow=joint(.045,hip+.215+.014*sin(gait),.265);
    line(c,joint(.1,hip+.48,-.15),farElbow,"#658477",thick*.87);
    line(c,farElbow,frontGrip,"#8aa99a",thick*.76);
    line(c,joint(0,hip,0),joint(.1,hip+.49,0),paper,thick*2.13);
    disk(c,...joint(.135,hip+.82,0),thick*1.12,green);

    // Extrude the profile so it retains a visible end face when the camera
    // passes the barrel or looks over the runner's shoulder.
    const half=ca*distance>.115 ? .043 : -.043;
    const front=rifleProfile.map(p=>gun(p,half));
    const back=rifleProfile.map(p=>gun(p,-half));
    polygon(c,back,rifleColor);
    for(let i=0;i<front.length;i++){
      const j=(i+1)%front.length;
      polygon(c,[front[i],front[j],back[j],back[i]],"#465957");
    }
    polygon(c,front,rifleColor);
    disk(c,...frontGrip,thick*.43,"#abc4a5");
    line(c,joint(.09,hip+.49,.16),nearElbow,green,thick*.94);
    line(c,nearElbow,rearGrip,green,thick*.78);
    disk(c,...rearGrip,thick*.46,paper);
    c.restore();
    c.strokeStyle="#adc8bd8c";c.lineWidth=1.3;c.strokeRect(273,55,324,224);
    for(const [x,y,u,v] of [[286,68,1,1],[584,68,-1,1],[286,266,1,-1],[584,266,-1,-1]]){
      line(c,[x+u*15,y],[x,y],paper,2);line(c,[x,y],[x,y+v*15],paper,2);
    }
    ticks(c,326);
    line(c,[80,318],[560,318],muted,4);line(c,[80,318],[80+480*t,318],green,4);
    for(const i of [0,1,2,3,4])disk(c,80+i*120,318,4,paper);
    const head=80+480*t;
    line(c,[head,303],[head,348],paper,3);
    polygon(c,[[head-7,298],[head+7,298],[head,310]],green);
  };
}
