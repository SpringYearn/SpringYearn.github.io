import { crowns, foliage, island, seasons } from "./weather-scene";

import { type Point, type Study, clamp, disk, glow, green, ink, line, mix, muted, paper, polygon, random, ring, tau, teal, ticks, tile } from "./preview-primitives";
import { traceGraph, replay } from "./camera-studies";
import { springStrokes, testBars, tones, warpGrid } from "./lab-graphics";
import { render } from "./material-study";

export type { Sample } from "./preview-primitives";

const { sin, cos, abs, min, max, pow } = Math;

// A bounded circle solver with radius-dependent mass and ordinary restitution.
function dynamics(): Study {
  const floor = 318;
  const bodies = [green, paper, teal].map((color, i) => ({
    x: 162 + 157 * i, y: [102, 231, 145][i], vx: [142, -85, -124][i], vy: i * -64,
    radius: [37, 24, 45][i], trail: [] as Point[], color,
  }));
  let take = 0, elapsed = 0, nextLaunch = 3;
  return (c, s) => {
    if (s.take !== take) {
      take = s.take;
      const body = bodies[take % bodies.length];
      body.x = clamp(s.x, 120, 520); body.y = clamp(s.y, 74, floor - body.radius);
      body.vx = (320 - body.x) * .94; body.vy = -224; body.trail = [];
    }
    const steps = Math.ceil(s.dt * 120);
    for (let step = 0; step < steps; step++) {
      const dt = s.dt / steps;
      for (const b of bodies) {
        b.vy += 660 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.y > floor - b.radius) { b.y = floor - b.radius; b.vy = -abs(b.vy) * .89; }
        if (b.y < 35 + b.radius) { b.y = 35 + b.radius; b.vy = abs(b.vy); }
        if (b.x < 80 + b.radius || b.x > 560 - b.radius) {
          b.x = clamp(b.x, 80 + b.radius, 560 - b.radius); b.vx *= -1;
        }
      }
      for (const [i, a] of bodies.entries()) {
        for (let j = i + 1; j < bodies.length; j++) {
          const b = bodies[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01;
          const depth = a.radius + b.radius - d;
          if (depth <= 0) continue;
          const nx = dx / d, ny = dy / d, ratio = b.radius ** 2 / (b.radius ** 2 + a.radius ** 2);
          const force = -1.9 * min(0, (b.vx - a.vx) * nx + (b.vy - a.vy) * ny);
          a.x -= depth * nx * ratio; a.y -= depth * ny * ratio;
          b.x += depth * nx * (1 - ratio); b.y += depth * ny * (1 - ratio);
          a.vx -= force * nx * ratio; a.vy -= force * ny * ratio;
          b.vx += force * nx * (1 - ratio); b.vy += force * ny * (1 - ratio);
        }
      }
    }
    if (s.dt && s.time > nextLaunch) {
      const b = bodies[Math.floor(nextLaunch) % 3];
      b.vy = -Math.sqrt(max(0, b.y - 86) * 1220);
      b.vx = 120 * Math.sign(320 - b.x || 1);
      nextLaunch += 1.12;
    }
    for (const body of bodies) {
      body.x = clamp(body.x, 80 + body.radius, 560 - body.radius);
      body.y = clamp(body.y, 35 + body.radius, floor - body.radius);
    }
    ticks(c, floor); line(c, [80, floor], [560, floor], paper, 1.5);
    elapsed += s.dt;
    for (const b of bodies) {
      if (elapsed > .029) { b.trail.push([b.x, b.y]); if (b.trail.length > 11) b.trail.shift(); }
      b.trail.forEach(([x, y], i) => {
        c.globalAlpha = .04 + i * .041; ring(c, x, y, b.radius, b.color, 1.5);
      });
      c.globalAlpha = 1; disk(c, b.x, b.y, b.radius, b.color);
    }
    if (elapsed > .029) elapsed = 0;
    if (s.weight > .02) {
      const { radius, color } = bodies[(take + 1) % bodies.length];
      const x=clamp(s.x,120,520), y=clamp(s.y,74,floor-radius);
      c.globalAlpha=s.weight;
      ring(c,x,y,radius,color,2);
      for(let i=1;i<=14;i++){
        const t=i*.06, v=y-224*t+330*t*t;
        if(v>floor-radius || v<35+radius) break;
        disk(c,x+(320-x)*.94*t,v,3-i*.13,color);
      }
    }
  };
}

// Breadth-first fill. The wave stops at the dark islands, including inside the counters.
function floodFill(): Study {
  const rows = ["00001111111","00001112221","01111112221","01100111111","01100111001","01111111001","00000111111"];
  const shades = [green, teal, paper];
  const pitch = 40, x0 = 100, y0 = 60;
  let previous = -1, start = 0, take = 0, full = false;
  const depth = new Int16Array(77);
  return (c, s) => {
    const cycle = Math.floor(s.time / 2.6);
    const col = Math.floor(clamp((s.x - x0) / pitch, 0, 10));
    const row = Math.floor(clamp((s.y - y0) / pitch, 0, 6));
    const seed = s.weight > .4 ? row * 11 + col : [16, 18, 24, 48][cycle % 4];
    if (seed !== previous || take !== s.take) {
      take = s.take;
      full = s.dt === 0;
      start = s.time - .05;
      previous = seed; depth.fill(-1); depth[seed] = 0;
      const queue = [seed];
      for (const cell of queue) {
        const x = cell % 11, y = Math.floor(cell / 11);
        for (const [u, v] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]) {
          const i = v * 11 + u;
          if (rows[v]?.[u] === rows[y][x] && depth[i] === -1) {
            depth[i] = depth[cell] + 1; queue.push(i);
          }
        }
      }
    }
    // A seed selected while paused shows its full region. Replay the wave on resume.
    if (full && s.dt) { full = false; start = s.time - .05; }
    rows.forEach((cells, y) => {
      for (let x = 0; x < 11; x++) {
        const i = y * 11 + x, u = x0 + x * pitch + 2, v = y0 + y * pitch + 2;
        c.fillStyle = ["#313535","#505753","#384846"][Number(cells[x])]; c.fillRect(u, v, 36, 36);
        if (depth[i] < 0) continue;
        const t = full ? 1 : clamp((s.time - start - depth[i] * .072) * 6);
        c.fillStyle = shades[(cycle + s.take) % shades.length];
        c.fillRect(u, v + 36 * (1-t), 36, 36 * t);
      }
    });
    const u = x0 + (seed % 11) * pitch + 20, v = y0 + Math.floor(seed / 11) * pitch + 20;
    polygon(c, [[u-10,v-4],[u+10,v-4],[u,v+9]], ink);
  };
}

function lensDirt(): Study {
  const rng = random();
  let dirt = 1;
  const dust = Array.from({length: 170}, () => [rng()*640, rng()*400, 1 + pow(rng(), 3)*9, rng()]);
  return (c, s) => {
    dirt=mix(dirt,1-s.take%2,s.dt===0 ? 1 : 1-Math.exp(-10*s.dt));
    const a = s.time * .81;
    const x = mix(320 + cos(a)*151, clamp(s.x,72,568), s.weight);
    const y = mix(188 + sin(2*a)*85, clamp(s.y,74,326), s.weight);
    glow(c,x,y,266,"#b9d9957a");
    for (const [u,v,r,w] of dust) {
      c.globalAlpha = dirt * w * pow(clamp(1-Math.hypot(u-x,v-y)/300), 2);
      if (r > 6) ring(c,u,v,r,green,1.8); else disk(c,u,v,r,paper);
    }
    c.globalAlpha = .48*dirt;
    for (let i=0;i<6;i++) {
      const t = [1.78,1.4,.83,.64,.47,.32][i];
      ring(c, mix(x,320,t), mix(y,200,t), [55,16,8,38,72,97][i], i%2?green:teal, i%3?1:4);
    }
    c.globalAlpha = 1; glow(c,x,y,108,"#ffffddad");
    const r = 48 + sin(a)*9 + 34*Math.exp(-s.age*5);
    c.fillStyle = "#ffffef"; c.beginPath(); c.moveTo(x-r,y);
    for (let i=0;i<4;i++) { const t=Math.PI*1.5+i*tau/4; c.quadraticCurveTo(x,y,x+r*cos(t),y+r*sin(t)); }
    c.fill();
  };
}

// Project overlapping elliptical footprints of a knotted point cloud, back to front.
function splats(): Study {
  const rng = random(19);
  const sprites = [teal,green,paper].map(color => {
    const stamp = tile(64);
    const ramp = stamp.createRadialGradient(32,32,0,32,32,32);
    ramp.addColorStop(0, color); ramp.addColorStop(.36,color+"a4"); ramp.addColorStop(1,color+"00");
    stamp.fillStyle=ramp; stamp.fillRect(0,0,64,64);
    return stamp.canvas;
  });
  let raw = 0;
  const points = Array.from({length: 820}, (_,i) => {
    const p = tau*i/820;
    const jitter = () => (rng()+rng()+rng()-1.5)*23;
    return {
      x: 48*(sin(p)+2*sin(2*p))+jitter(), y: 48*(cos(p)-2*cos(2*p))+jitter(), z: -58*sin(3*p)+jitter(),
      u:0,v:0,d:0,w:3+rng()*10,stamp:sprites[Math.floor(i/274)],
    };
  });
  return (c,s) => {
    raw=mix(raw,s.take%2,s.dt===0 ? 1 : 1-Math.exp(-10*s.dt));
    const yaw = s.time*.3 + (s.x-320)*.008*s.weight;
    const pitch = mix(.21*sin(s.time*.7), (s.y-200)*.007,s.weight);
    const cy=cos(yaw), sy=sin(yaw), cp=cos(pitch), sp=sin(pitch);
    for (const p of points) {
      const z=p.x*sy+p.z*cy;
      p.d = p.y*sp+z*cp;
      const k=610/(700-p.d);
      p.u=(p.x*cy-p.z*sy)*k; p.v=(p.y*cp-z*sp)*k;
    }
    points.sort((a,b)=>a.d-b.d);
    c.translate(320,200); c.rotate(-.28);
    for (const p of points) {
      const w=mix(p.w,2.3,raw)*(1+p.d*.0028);
      c.globalAlpha=clamp(.78+p.d*.002);
      c.drawImage(p.stamp,p.u-w,p.v-w*.62,w*2,w*1.24);
    }
  };
}

function denoise(): Study {
  const rng=random(20);
  const noise = tile(440,260);
  const data = noise.createImageData(440,260);
  for (let i=0;i<data.data.length;i+=4) {
    const v=rng()>.5?255:0;
    data.data.set([v,v,v,rng()*165],i);
  }
  noise.putImageData(data,0,0);
  return (c,s) => {
    const x=mix(320+165*sin(s.time*.92+s.take),clamp(s.x,74,566),s.weight);
    const sky=c.createLinearGradient(0,52,0,322);
    sky.addColorStop(0,"#446566"); sky.addColorStop(1,green);
    c.fillStyle=sky;c.fillRect(74,55,492,290);disk(c,372,164,65,"#f4f1cf");
    polygon(c,[[74,251],[180,157],[261,213],[315,173],[566,297],[566,345],[74,345]],"#65827a");
    polygon(c,[[74,285],[210,206],[300,263],[458,143],[566,225],[566,345],[74,345]],"#344a46");
    polygon(c,[[74,253],[245,296],[355,266],[566,312],[566,345],[74,345]],"#192524");
    c.save();
    c.beginPath();
    if (s.take % 2) c.rect(x, 55, 566 - x, 290);
    else c.rect(74, 55, x - 74, 290);
    c.clip(); c.imageSmoothingEnabled=false;
    c.drawImage(noise.canvas,74,55,492,290);
    c.restore();
    line(c,[x,48],[x,352],paper,2);
    disk(c,x,200,15,paper);
    polygon(c,[[x-10,200],[x-4,195],[x-4,205]],ink);
    polygon(c,[[x+10,200],[x+4,195],[x+4,205]],ink);
  };
}

function glitch(): Study {
  const mark=tile(640,400);
  for (let i=0;i<3;i++) {
    const x=150+i*92;
    polygon(mark,[[x,314],[x+95,86],[x+165,86],[x+70,314]],[teal,green,paper][i]);
  }
  return (c,s) => {
    const a=s.time*1.6;
    const cut=mix(200+101*sin(a),clamp(s.y,98,302),s.weight);
    const amount=mix(33,13+70*s.x/640,s.weight)+25*Math.exp(-s.age*3);
    // The disturbed band travels, but the scene never flashes as a whole.
    for (let y=86;y<314;y+=6) {
      const fade=clamp(1-abs(y-cut)/54);
      const dx=amount*fade*sin(Math.floor(y/12)*74+Math.floor(a*6)+s.take*2.35);
      if (fade>0) {
        c.globalAlpha=.62*fade;
        c.drawImage(mark.canvas,0,y,640,6,-dx*.7,y,640,6);
        c.globalAlpha=1;
      }
      c.drawImage(mark.canvas,0,y,640,6,dx,y,640,6);
    }
    line(c,[78,cut],[562,cut],paper+"77");
  };
}

// This Fuse only tests loading. Feed the exact same moving test frame to both monitors.
function passthrough(): Study {
  const source=tile(184,134);
  const bars=testBars;
  return (c,s)=>{
    const u=mix(.5+.38*sin(s.time*1.2),clamp((s.x-60)/520),s.weight);
    const v=mix(.5+.26*cos(s.time*.8),clamp((s.y-123)/154),s.weight);
    source.fillStyle="#1b262a";source.fillRect(0,0,184,134);
    if(s.take%3===0){
      bars.forEach((color,i)=>{
        source.fillStyle=color;source.fillRect(i*27,0,27,91);
        source.fillStyle=bars[6-i];source.fillRect(i*27,91,27,14);
      });
      source.fillStyle=paper;source.fillRect(34,105,48,29);
      source.fillStyle=teal;source.fillRect(82,105,22,29);
    }else if(s.take%3===1){
      for(let i=0;i<9;i++)for(let j=0;j<7;j++)if((i+j)%2){
        source.fillStyle=teal;source.fillRect(i*21,j*21,21,21);
      }
    }else{
      const ramp=source.createLinearGradient(0,0,175,0);
      ramp.addColorStop(0,muted);ramp.addColorStop(1,paper);
      source.fillStyle=ramp;source.fillRect(0,0,184,134);
      for(let i=1;i<=6;i++)ring(source,92,67,i*10,ink,2);
    }
    const x=22+140*u,y=22+90*v;
    ring(source,x,y,16,ink,6);ring(source,x,y,16,paper,2);disk(source,x,y,4,ink);
    for(const left of [41,415]){
      c.fillStyle="#0e1619";c.fillRect(left-7,126,198,148);
      c.drawImage(source.canvas,left,133);
      line(c,[left+62,282],[left+122,282],muted,3);
    }
    // A lit signal travels through the central node without changing the image.
    line(c,[232,200],[408,200],teal,2);
    disk(c,232+(s.time*105)%176,200,5,green);
    c.fillStyle=green;c.fillRect(289,169,62,62);
    for(const dy of [-6,6])line(c,[305,200+dy],[335,200+dy],ink,4);
    for(const left of [259,368])polygon(c,[[left,193],[left+10,200],[left,207]],paper);
  };
}

// The nine ordered strokes of 春. Only the length of the current stroke is revealed.
function handwriter(): Study {
  const strokes=springStrokes.map(d=>{
    const curve=document.createElementNS("http://www.w3.org/2000/svg","path");
    curve.setAttribute("d",d);
    return {curve,path:new Path2D(d),length:curve.getTotalLength()};
  });
  return (c,s) => {
    const sequence = (s.take ? s.age : s.time) % 7.6;
    const u = mix(min(9, sequence * 1.65), clamp((s.x - 60) / 520, .02) * 9, s.weight);
    c.lineWidth=1;c.strokeStyle=muted;
    c.strokeRect(159,39,322,322);
    c.setLineDash([4,6]);line(c,[159,200],[481,200],muted);line(c,[320,39],[320,361],muted);
    c.setLineDash([]); c.lineCap="round";c.lineJoin="round";
    for (const {path} of strokes) { c.strokeStyle="#3e413c"; c.lineWidth=9; c.stroke(path); }
    strokes.forEach(({curve,path,length},i)=>{
      const t=clamp(u-i);
      if (!t) return;
      c.strokeStyle = s.take % 2 ? paper : green;
      c.lineWidth = s.take % 2 ? 14 : 10;
      c.setLineDash([length * t, length + 3]); c.stroke(path);
      if (t<1) {
        const p=curve.getPointAtLength(t*length);
        disk(c,p.x,p.y,7,paper);c.setLineDash([]);ring(c,p.x,p.y,14,paper);
      }
    });
  };
}

// Bake a soft density field and light it from the upper left. The volume
// can then move and change shape without evaluating noise for every frame.
function vapor(rng: () => number) {
  const size=176, map=tile(size,size,true), grain=tile(size,size,true);
  const seeds=grain.createImageData(size,size);
  for(let i=0;i<seeds.data.length;i+=4) {
    seeds.data[i]=rng()*255;
    seeds.data[i+3]=255;
  }
  grain.putImageData(seeds,0,0);
  // Let the canvas interpolate six scales of noise once, not per pixel per frame.
  let weight=0;
  for(let scale=5, amplitude=1; scale<=size; scale*=2, amplitude*=.58) {
    weight+=amplitude;
    map.globalAlpha=amplitude/weight;
    const offset=Math.floor((size-scale)*rng());
    map.drawImage(grain.canvas,offset,offset,scale,scale,0,0,size,size);
  }
  const pixels=map.getImageData(0,0,size,size);
  const field=new Float32Array(size*size);
  for(let i=0;i<field.length;i++) {
    const x=(i%size)*2/size-1, y=Math.floor(i/size)*2/size-1;
    const r=x*x+y*y;
    const n=(pixels.data[i*4]/255-.5)*1.68;
    field[i]=clamp((.54-r+n)*1.65)*clamp((1-r)*5);
  }
  for(let i=0;i<field.length;i++) {
    const d=field[i];
    if(!d) { pixels.data[i*4+3]=0; continue; }
    const shade=field[i-size*9-5]??0;
    const light=clamp(.47+.68*(d-shade)-.34*shade+.34*(.5-i/field.length));
    pixels.data[i*4]=59+184*light;
    pixels.data[i*4+1]=98+150*light;
    pixels.data[i*4+2]=114+122*light;
    pixels.data[i*4+3]=255*d;
  }
  map.putImageData(pixels,0,0);
  return map.canvas;
}

// A tracked fog volume. Orbit the bounds, lift the cloud or flatten it into mist.
function fog(): Study {
  const rng=random(58), maps=Array.from({length:4},()=>vapor(rng));
  const puffs=Array.from({length:22},(_,i)=>({
    x:(rng()-.5)*206, z:(rng()-.5)*142, size:86+80*rng(),
    phase:tau*rng(), map:maps[i%maps.length],
  })).sort((a,b)=>a.z-b.z);
  let mist=0;
  return (c,s)=>{
    const yaw=mix(.64+.36*sin(s.time*.41),(s.x-320)*.004,s.weight);
    const height=mix(92+14*sin(.72*s.time),clamp(167-s.y*.38,32,154),s.weight);
    mist=mix(mist,s.take%2,s.dt===0 ? 1 : 1-Math.exp(-7*s.dt));
    const ca=cos(yaw), sa=sin(yaw);
    const project=(x:number,z:number,h=0):Point=>[320+x*ca-z*sa,291+(x*sa+z*ca)*.37-h];
    const edge=142, top=181;
    const corners=[[-edge,-edge],[edge,-edge],[edge,edge],[-edge,edge]] as const;
    const floor=corners.map(([x,z])=>project(x,z));
    const roof=corners.map(([x,z])=>project(x,z,top));
    glow(c,320,286-height,220,"#6ea5ab32");
    polygon(c,floor,"#1a272a");
    for(let i=-8;i<=8;i++) {
      const a=edge*i/6;
      const color=i===0?"#a9d2ce67":"#88babb30";
      line(c,project(a,-190),project(a,190),color);
      line(c,project(-190,a),project(190,a),color);
    }
    polygon(c,roof,"#7caea80c");
    for(let i=0;i<4;i++) {
      line(c,roof[i],floor[i],"#9cbcb97d",1.2);
      line(c,roof[i],roof[(i+1)%4],"#a1c5c194",1.2);
      line(c,floor[i],floor[(i+1)%4],"#a1c5c194",1.2);
    }
    // Keep wisps in a stable order as they cross, so their shading never pops.
    for(const {x,z,phase,size,map} of puffs) {
      const time=s.time*.54+phase;
      const px=x+17*sin(time), pz=z+12*cos(time);
      const lift=(1-(x*x+z*z)/9600)*41+16*sin(time*1.3);
      const [cx,cy]=project(px,pz,height+mix(lift-12,4*sin(time),mist));
      const w=size*(1+.09*cos(time));
      const h=w*mix(.9,.26,mist);
      c.drawImage(map,cx-w/2,cy-h/2,w,h);
    }
    // Focus handles on the front edge and a movable height ruler.
    const near=sa>0 ? 2 : 3;
    line(c,roof[near],floor[near],"#d1eee298",1.2);
    for(const [x,y] of [...roof,...floor.filter((_,i)=>i!==(near+2)%4)]) {
      c.fillStyle=green; c.fillRect(x-2.5,y-2.5,5,5);
    }
    for(let i=0;i<=20;i++) line(c,[570,291-i*top/20],[i%5?576:582,291-i*top/20],teal);
    const cy=291-height;
    line(c,[549,cy],[586,cy],green,2);
    polygon(c,[[548,cy],[556,cy-5],[556,cy+5]],green);
  };
}

// Draw a source checker through a cubic displacement field. The five tones
// follow the same path with different weights, so switching ranges changes the image.
function curveDrag(): Study {
  let dark=0;
  return (c,s)=>{
    dark=mix(dark,s.take%2,s.dt===0 ? 1 : 1-Math.exp(-9*s.dt));
    const x=mix(222+99*sin(s.time*.75),clamp(s.x,96,516),s.weight);
    const y=mix(126+94*sin(s.time*.9+3),clamp(s.y,44,356),s.weight);
    const end=400-y;
    const mesh=warpGrid(x,y,dark);
    c.save();c.setLineDash([4,6]);c.strokeStyle="#788a86";c.strokeRect(80,110,480,180);c.restore();
    for(let i=0;i<10;i++)for(let j=0;j<5;j++){
      const u=i*8;
      const cell=mesh[j].slice(u,u+9).concat(mesh[j+1].slice(u,u+9).reverse());
      polygon(c,cell,tones[j]);
      if((i+j)%2)polygon(c,cell,"#121b2950");
    }
    const controls:Point[]=[[80,200],[x,y],[450,end],[560,200]];
    line(c,controls[0],controls[1],paper,1.5);line(c,controls[2],controls[3],paper,1.5);
    c.beginPath();c.moveTo(80,200);c.bezierCurveTo(x,y,450,end,560,200);
    c.strokeStyle=ink;c.lineWidth=5;c.stroke();c.strokeStyle="#edba75";c.lineWidth=2.5;c.stroke();
    for(const [u,v] of controls) {
      c.fillStyle=ink;c.fillRect(u-6,v-6,12,12);c.strokeStyle=paper;c.lineWidth=2;c.strokeRect(u-6,v-6,12,12);
    }
    ring(c,x,y,16,"#edba75",2.5);
    tones.forEach((color,i)=>{
      c.fillStyle=color;c.fillRect(265+23*i,345,19,12);
      c.strokeStyle=teal;c.lineWidth=1;c.strokeRect(265+23*i,345,19,12);
    });
    const u=274+92*(1-dark);
    polygon(c,[[u-5,370],[u+5,370],[u,363]],paper);
  };
}

const chroma: Study = (c,s) => {
  const t=s.time*.98+s.take;
  const shift=mix(6+5*sin(t),s.x*.055,s.weight);
  const amplitude=mix(23,clamp(s.y/7,3,43),s.weight);
  c.translate(320,200);c.rotate(t*.14);c.globalCompositeOperation="lighter";
  ["#a83939","#53a94f","#376fa6"].forEach((color,j)=>{
    c.beginPath();
    for (let k=0;k<7;k++) {
      for(let i=0;i<=128;i++) {
        const a=i*tau/128;
        const r=65+k*10+amplitude*sin(a*3+t+k*.18+j*.15)+8*cos(a*5-t);
        const x=r*cos(a)*1.18+shift*(j-1),y=r*sin(a)*.93;
        if(i===0)c.moveTo(x,y);else c.lineTo(x,y);
      }
      c.closePath();
    }
    c.strokeStyle=color; c.lineWidth=2.7; c.stroke();
  });
};

// Wind moves the canopy and carries petals, rain, leaves or snow. Keep the
// particle phases independent of the pointer so a gust never resets a shower.
function atmosphere(): Study {
  const rng=random(114);
  const prepare=(paths:typeof island)=>paths.map(([fill,d])=>({fill,path:new Path2D(d)}));
  const land=prepare(island), leaves=prepare(foliage);
  const drops=Array.from({length:176},()=>({
    x:rng()*640, y:rng()*400, phase:rng()*tau, scale:.36+.72*rng(),
  }));
  const colors=seasons.map(row=>row.map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))));
  const weights=[1,0,0,0];
  let drift=0, fall=0;
  return (c,s)=>{
    const current=s.take%seasons.length;
    // Blend from the scene actually on screen, even after rapid taps.
    const ease=s.dt===0 ? 1 : 1-Math.exp(-8*s.dt);
    weights.forEach((v,i)=>{
      const target=Number(i===current);
      weights[i]=abs(target-v)<.001 ? target : mix(v,target,ease);
    });
    const palette=weights[current]===1 ? seasons[current] : colors[current].map((rgb,k)=>
      "rgb("+rgb.map((_,i)=>Math.round(weights.reduce((sum,w,j)=>sum+w*colors[j][k][i],0))).join(",")+")");
    const wind=mix(34+24*sin(s.time*.85),clamp((s.x-320)*.55,-155,155),s.weight);
    const intensity=mix(.72,clamp(1.12-s.y*.0024,.22,1),s.weight);
    drift+=s.dt*wind;
    fall+=s.dt*(.6+.65*intensity);
    function paint(paths:typeof land) {
      for(const {fill,path} of paths) {
        c.fillStyle=typeof fill==="number"?palette[fill]:fill;
        c.fill(path);
      }
    }
    function weather(mode:number,fade:number,front:boolean) {
      if(fade<=0) return;
      const speed=[43,355,66,72][mode];
      const count=[101,176,84,164][mode]*intensity;
      c.save();
      for(let i=0;i<count;i++) {
        const d=drops[i], near=d.scale>.76;
        if(front!==near) continue;
        const phase=s.time*1.76+d.phase;
        const u=d.x+drift*d.scale+(mode===1?0:sin(phase)*12);
        const x=u-640*Math.floor(u/640), y=(d.y+fall*speed*d.scale)%400;
        const opacity=fade*clamp(count-i)*clamp(min(x,640-x,y,400-y)/52);
        c.globalAlpha=opacity*(near ? .97 : .51);
        if(mode===1) {
          line(c,[x,y],[x-wind*d.scale*.068,y-24*d.scale],"#b8dce5a8",d.scale*1.6);
        } else if(mode===3) {
          disk(c,x,y,2.8*d.scale,paper);
        } else {
          const r=(mode===0?5.3:7.1)*d.scale;
          c.fillStyle=mode===0?(i%3?"#ffd5d2":"#fa9fac"):(i%2?"#ffd078":"#ed894c");
          c.beginPath();
          c.ellipse(x,y,r,r*(.16+.48*abs(sin(phase))),phase+cos(d.phase+s.time),0,tau);
          c.fill();
        }
      }
      c.restore();
    }
    c.globalAlpha=.125;
    glow(c,308,190,218,palette[7]);
    c.globalAlpha=1;
    weights.forEach((w,i)=>weather(i,w,false));
    c.save();
    c.translate(320,350); c.scale(1,.15);
    glow(c,0,0,202,"#0c1215bd"); c.restore();
    paint(land);
    // Tiny ripples only appear on the exposed surface of the pond.
    for(let i=0;i<7;i++){
      const t=(s.time*.78+i*.43)%1, x=352+16*(i%4), y=269+i*5;
      c.strokeStyle="#e1fff3";c.lineWidth=1.3;
      c.globalAlpha=(1-t)*mix(.42,.88,weights[1]);
      c.beginPath(); c.ellipse(x,y,2+13*t,1+4*t,0,0,tau); c.stroke();
    }
    c.globalAlpha=1;
    crowns.forEach(([x,y,w,h],i)=>{
      const sway=(wind*.06+2.2*sin(s.time*1.8+i*.54))*w/57;
      c.save(); c.translate(x+sway,y+.12*sway);
      c.rotate(.004*sway); c.scale(w/100,h/100); paint(leaves); c.restore();
    });
    weights.forEach((w,i)=>weather(i,w,true));
  };
}

// Version selection is confined to these sample rows. No plug-in is touched.
function manager(): Study {
  const files=[".fuse",".lua",".drfx"];
  const restored=[false,false,false], position=[0,0,0];
  let take=0;
  return (c,s)=>{
    const selected=clamp(Math.floor((s.y-56)/96),0,2);
    if(s.take!==take){
      take=s.take;
      restored[selected]=!restored[selected];
    }
    const focus=s.weight>.1 ? selected : Math.floor(s.time*.53)%3;
    files.forEach((ext,i)=>{
      const y=106+i*95, over=focus===i, old=restored[i];
      const k=position[i]=mix(position[i],Number(old),s.dt===0 ? 1 : 1-Math.exp(-11*s.dt));
      c.fillStyle=over?"#303a37":"#282c2d";c.fillRect(74,y-40,492,80);
      if(over){c.fillStyle=green;c.fillRect(74,y-40,4,80);}
      polygon(c,[[101,y-25],[126,y-25],[143,y-8],[143,y+25],[101,y+25]],over?green:teal);
      polygon(c,[[126,y-25],[126,y-8],[143,y-8]],"#53665c");
      for(const h of [1,8,15])line(c,[108,y+h],[135,y+h],ink,2);
      c.font="600 21px monospace";c.textAlign="left";c.fillStyle=paper;c.fillText(ext,161,y+7);
      line(c,[278,y],[453,y],teal,2);
      const active=429-126*k;
      for(const u of [303,429]){c.fillStyle=ink;c.fillRect(u-36,y-19,72,38);}
      c.fillStyle=green;c.fillRect(active-36,y-19,72,38);
      c.textAlign="center";
      for(let j=0;j<2;j++){
        const u=303+126*j;
        c.fillStyle=abs(u-active)<35 ? ink : paper;c.fillText("v"+(j+1),u,y+7);
      }
      // Undo points back to the saved copy. Once restored it points forward.
      c.save();c.translate(518,y);if(old)c.scale(-1,1);
      c.strokeStyle=over?green:teal;c.lineWidth=3;
      c.beginPath();c.arc(0,1,15,-Math.PI/2,Math.PI*.94);c.stroke();
      line(c,[-12,-14],[1,-14],c.strokeStyle,3);
      polygon(c,[[-15,-14],[-5,-22],[-5,-6]],c.strokeStyle);
      c.restore();
      if(over){
        const u=mix(96+445*((s.time*.53)%1),clamp(s.x,96,541),s.weight);
        line(c,[96,y+32],[u,y+32],green,2);
      }
    });
  };
}

// Change the skyline with the pointer. Each floor and its windows remain distinct.
const city: Study = (c,s) => {
  const focus=mix(320+208*sin(s.time*.62),s.x,s.weight);
  const rise=mix(7,clamp((360-s.y)/24,1,12),s.weight);
  const rng=random(81+997*s.take);
  for(let i=0;i<9;i++) {
    const x=86+i*58;
    const h=3+Math.floor(rng()*5)+rise*Math.exp(-(((x-focus)/95)**2));
    const top=324-h*13;
    polygon(c,[[x-27,324],[x-27,top],[x+9,top+11],[x+9,335]],teal);
    polygon(c,[[x+9,335],[x+9,top+11],[x+27,top+3],[x+27,327]],muted);
    polygon(c,[[x-27,top],[x-9,top-8],[x+27,top+3],[x+9,top+11]],paper);
    const style=(i+s.take)%3;
    if(style===0){
      line(c,[x,top],[x,top-21],paper,2);disk(c,x,top-21,2.5,green);
    }else if(style===1){
      polygon(c,[[x-13,top-1],[x-13,top-13],[x+3,top-8],[x+3,top+4]],green);
      polygon(c,[[x+3,top+4],[x+3,top-8],[x+12,top-12],[x+12,top]],muted);
      polygon(c,[[x-13,top-13],[x-5,top-17],[x+12,top-12],[x+3,top-8]],paper);
    }
    for(let j=0;j<19;j++) for(let k=0;k<3;k++) {
      const lit=rng()>.62;
      if(j+1>h)continue;
      const y=315-j*13+3*k;
      line(c,[x-23+10*k,y],[x-(style===2?13:17)+10*k,y+2],lit?green:ink,style===2?4:6);
    }
  }
};

export function createStudy(id: string): Study | undefined {
  const factory: Record<string, () => Study> = {
    "LAB-01": dynamics, "LAB-02": floodFill, "LAB-03": lensDirt, "LAB-04": () => traceGraph,
    "LAB-05": splats, "LAB-06": denoise, "LAB-07": glitch, "LAB-08": passthrough,
    "LAB-09": handwriter, "LAB-10": fog, "LAB-11": curveDrag, "LAB-12": () => chroma,
    "LAB-13": render, "LAB-14": atmosphere, "LAB-15": replay,
    "LAB-16": manager, "LAB-17": () => city,
  };
  const study = factory[id]?.();
  if (!study) return;
  return (c,s) => {
    c.fillStyle = ink; c.fillRect(0,0,640,400);
    c.save();
    study(c,s);
    c.restore();
    for (const [x,y] of [[32,32],[608,32],[32,368]]) {
      line(c,[x-7,y],[x+7,y],"#e3e2dd80",1.3);
      line(c,[x,y-7],[x,y+7],"#e3e2dd80",1.3);
    }
  };
}
