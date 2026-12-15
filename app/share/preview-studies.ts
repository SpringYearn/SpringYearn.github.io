import { crowns, foliage, island, seasons } from "./weather-scene";

// Small, independent demonstrations of the tools' principles. All geometry is in a 640 × 400 space.
export type Sample = {
  time: number; dt: number; x: number; y: number; weight: number; take: number; age: number;
};
type Context = CanvasRenderingContext2D;
type Study = (ctx: Context, sample: Sample) => void;
type Point = [number, number];

const ink = "#202122", muted = "#414444", green = "#c2d497", paper = "#e3e2dd", teal = "#82aaa7";
const tau = Math.PI * 2;
const { sin, cos, abs, min, max, pow } = Math;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (x: number, lo = 0, hi = 1) => max(lo, min(hi, x));
function random(seed = 7) {
  return () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
}
function disk(c: Context, x: number, y: number, r: number, fill: string | CanvasGradient) {
  c.fillStyle = fill;
  c.beginPath(); c.arc(x, y, r, 0, tau); c.fill();
}
function ring(c: Context, x: number, y: number, r: number, stroke: string, width = 1) {
  c.strokeStyle = stroke; c.lineWidth = width;
  c.beginPath(); c.arc(x, y, r, 0, tau); c.stroke();
}
function line(c: Context, a: Point, b: Point, color: string, width = 1) {
  c.strokeStyle = color; c.lineWidth = width;
  c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke();
}
function polygon(c: Context, points: Point[], fill: string | CanvasGradient) {
  c.beginPath(); c.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) c.lineTo(...points[i]);
  c.closePath(); c.fillStyle = fill; c.fill();
}
function glow(c: Context, x: number, y: number, radius: number, rgba: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, rgba); g.addColorStop(1, "transparent");
  disk(c, x, y, radius, g);
}
function tile(width: number, height = width, readback = false) {
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  return canvas.getContext("2d", readback ? { willReadFrequently: true } : undefined)!;
}
function ticks(c: Context, y: number) {
  for (let i = 0; i <= 40; i++) {
    const x = 80 + 12 * i;
    line(c, [x, y], [x, y + (i % 5 ? 4 : 9)], muted);
  }
}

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
    if (s.weight > .02) { c.globalAlpha = s.weight; ring(c, clamp(s.x,120,520), clamp(s.y,74,273), 27, paper); }
  };
}

// Breadth-first fill. The wave stops at the dark islands, including inside the counters.
function floodFill(): Study {
  const rows = ["00001111111","00001112221","01111112221","01100111111","01100111001","01111111001","00000111111"];
  const shades = [green, teal, paper];
  const pitch = 40, x0 = 100, y0 = 60;
  let previous = -1, start = 0;
  const depth = new Int16Array(77);
  return (c, s) => {
    const cycle = Math.floor(s.time / 2.6);
    const col = Math.floor(clamp((s.x - x0) / pitch, 0, 10));
    const row = Math.floor(clamp((s.y - y0) / pitch, 0, 6));
    const seed = s.weight > .4 ? row * 11 + col : [16, 18, 24, 48][cycle % 4];
    if (seed !== previous) {
      start = s.time - (s.dt === 0 ? .32 : .05);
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
    rows.forEach((cells, y) => {
      for (let x = 0; x < 11; x++) {
        const i = y * 11 + x, u = x0 + x * pitch + 2, v = y0 + y * pitch + 2;
        c.fillStyle = ["#313535","#505753","#384846"][Number(cells[x])]; c.fillRect(u, v, 36, 36);
        if (depth[i] < 0) continue;
        const t = clamp((s.time - start - depth[i] * .072) * 6);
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
  const dust = Array.from({length: 170}, () => [rng()*640, rng()*400, 1 + pow(rng(), 3)*9, rng()]);
  return (c, s) => {
    const a = s.time * .81 + s.take;
    const x = mix(320 + cos(a)*151, clamp(s.x,72,568), s.weight);
    const y = mix(188 + sin(2*a)*85, clamp(s.y,74,326), s.weight);
    glow(c,x,y,266,"#b9d9957a");
    for (const [u,v,r,w] of dust) {
      c.globalAlpha = w * pow(clamp(1-Math.hypot(u-x,v-y)/300), 2);
      if (r > 6) ring(c,u,v,r,green,1.8); else disk(c,u,v,r,paper);
    }
    c.globalAlpha = .48;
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

const traceGraph: Study = (c,s) => {
  const t = s.time * .83 + s.take;
  const x = mix(320 + sin(t)*171,clamp(s.x,96,544),s.weight);
  const y = mix(169 + sin(2*t)*78,clamp(s.y,88,226),s.weight);
  for (let u=80;u<=560;u+=24) for(let v=68;v<275;v+=24) { c.fillStyle="#565a55"; c.fillRect(u,v,1.6,1.6); }
  ticks(c,333);
  line(c,[x,48],[x,333],muted); line(c,[64,y],[576,y],muted);
  c.beginPath(); c.moveTo(80,300);
  for(let i=0;i<=240;i++) {
    const u = 80 + i*2;
    c.lineTo(u, 313 - ((u < x) ? 16*sin(t*3-u*.047) + 8*sin(t-u*.1) : 0));
  }
  c.strokeStyle=teal; c.lineWidth=1.75; c.stroke();
  disk(c,x,313,4,paper);
  c.translate(x,y); c.strokeStyle=paper; c.lineWidth=2;
  for(let i=0;i<4;i++) {
    c.rotate(tau/4); c.beginPath(); c.moveTo(24,-40); c.lineTo(40,-40); c.lineTo(40,-24); c.stroke();
  }
  ring(c,0,0,24,green); c.rotate(t*.31);
  polygon(c,[[-13,13],[0,-13],[13,13]],green);
};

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
  const points = Array.from({length: 820}, (_,i) => {
    const p = tau*i/820;
    const jitter = () => (rng()+rng()+rng()-1.5)*23;
    return {
      x: 48*(sin(p)+2*sin(2*p))+jitter(), y: 48*(cos(p)-2*cos(2*p))+jitter(), z: -58*sin(3*p)+jitter(),
      u:0,v:0,d:0,w:3+rng()*10,stamp:sprites[Math.floor(i/274)],
    };
  });
  return (c,s) => {
    const yaw = s.time*.3 + (s.x-320)*.008*s.weight + s.take*.7;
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
      const w=p.w*(1+p.d*.0028);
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
    const amount=22+36*s.weight+48*Math.exp(-s.age*3);
    // The disturbed band travels, but the scene never flashes as a whole.
    for (let y=86;y<314;y+=6) {
      const fade=clamp(1-abs(y-cut)/54);
      const dx=amount*fade*sin(Math.floor(y/12)*74+Math.floor(a*6));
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

const passthrough: Study = (c,s) => {
  const y=mix(200,clamp(s.y,115,285),s.weight);
  const head=mix((s.time*.22)%1,s.x/640,s.weight);
  const x=mix(320,clamp(s.x,220,420),s.weight*.5);
  line(c,[76,y],[564,y],muted,2);
  for (const u of [76,564]) {ring(c,u,y,7,paper,1.5); disk(c,u,y,3,green);}
  const signal=clamp(1-abs(head-.5)*5);
  c.fillStyle=ink;c.fillRect(x-66,y-64,132,128);
  c.strokeStyle=signal>.25?paper:teal;c.lineWidth=2;c.strokeRect(x-66,y-64,132,128);
  line(c,[x-66,y],[x+66,y],green,1.5);
  for(let i=0;i<3;i++) {
    const u=76+488*((head+i/3)%1);
    const r=12+4*signal;
    if(s.take%2)disk(c,u,y,r,green);
    else polygon(c,[[u,y-r],[u+r,y],[u,y+r],[u-r,y]],green);
  }
  for (const u of [x-66,x+66]) {c.fillStyle=paper; c.fillRect(u-4,y-4,8,8);}
};

// The nine ordered strokes of 春. Only the length of the current stroke is revealed.
function handwriter(): Study {
  const strokes=[
    "M235 101 Q325 100 412 91", "M249 142 Q330 139 398 134", "M196 187 Q308 182 445 172",
    "M330 59 Q304 210 166 270", "M348 178 Q407 249 481 255",
    "M261 225 Q263 267 262 337", "M261 225 L382 219 Q382 277 376 334",
    "M263 276 L378 272", "M263 329 L376 325",
  ].map(d=>{
    const curve=document.createElementNS("http://www.w3.org/2000/svg","path");
    curve.setAttribute("d",d);
    return {curve,path:new Path2D(d),length:curve.getTotalLength()};
  });
  return (c,s) => {
    const sequence = (s.take ? s.age : s.time) % 7.6;
    const u = mix(min(9, sequence * 1.65), clamp((s.x - 60) / 520) * 9, s.weight);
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

const curveDrag: Study = (c,s) => {
  const cx=mix(255+105*sin(s.time*.77+s.take),clamp(s.x,90,550),s.weight);
  const cy=mix(178+132*cos(s.time*.98+1+s.take),clamp(s.y,32,368),s.weight);
  const endX=640-cx, endY=400-cy;
  const curves=new Path2D();
  for(let i=-8;i<=8;i++) {
    const y = 200 + i * 13, spread = i * (s.take % 2 ? -10 : 9);
    curves.moveTo(90,y);curves.bezierCurveTo(cx,cy+spread,endX,endY+spread,550,y);
  }
  c.strokeStyle=green;c.lineWidth=1.65;c.stroke(curves);
  line(c,[90,200],[cx,cy],paper);line(c,[550,200],[endX,endY],paper);
  for(const [x,y] of [[90,200],[550,200],[cx,cy],[endX,endY]]) {
    c.fillStyle=ink;c.fillRect(x-6,y-6,12,12);c.strokeStyle=paper;c.lineWidth=2;c.strokeRect(x-6,y-6,12,12);
  }
  ring(c,cx,cy,16,paper,1.2);
};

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

// Orthographic turntable. Project the lit faces, their floor reflection and cast shadow.
const render: Study = (c,s) => {
  const angle=.16+s.time*.18+(s.x-320)*.008*s.weight+s.take*.7;
  const light=mix(-.76+sin(s.time*.6)*.3,(s.y/200-1)*1.35,s.weight);
  const tx=cos(light),tz=sin(light), base=259;
  const project=(x:number,y:number,z:number): Point=>[320+x,base-y*.9-z*.415];
  const rim=Array.from({length:4},(_,i):Point=>[110*cos(angle+i*tau/4),110*sin(angle+i*tau/4)]);
  glow(c,320+tx*68,122,252,"#c5d7c92e");
  for (let i=0;i<12;i++) {
    const f=.6+i*.011;
    polygon(c,rim.map(([x,z])=>project(x-tx*f*145,0,z-tz*f*145)),"#0b0e1018");
  }
  const faces: {shape:Point[]; shade:string}[]=[];
  for (let i=0; i<4; i++) {
    const [x,z]=rim[i], [u,v]=rim[(i+1)%4];
    if (z+v>=0) continue;
    const intensity=clamp(((x+u)*tx+(z+v)*tz)/156);
    const shade=`rgb(${82+110*intensity} ${103+107*intensity} ${99+55*intensity})`;
    faces.push({shade,shape:[project(x,0,z),project(u,0,v),project(u,154,v),project(x,154,z)]});
    c.globalAlpha=.27;
    polygon(c,[project(x,0,z),project(u,0,v),project(u,-154,v),project(x,-154,z)],shade);
    c.globalAlpha=1;
  }
  const fade=c.createLinearGradient(0,266,0,388);
  fade.addColorStop(0,"#20212200");fade.addColorStop(1,ink);
  c.fillStyle=fade;c.fillRect(0,266,640,134);
  for(const f of faces)polygon(c,f.shape,f.shade);
  polygon(c,rim.map(([x,z])=>project(x,154,z)),paper);
  line(c,[76,356],[564,356],muted);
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

// Scrub a replay. The camera frustum follows a point on the recorded motion path.
const replay: Study = (c,s) => {
  const t=mix(.5-.5*cos(s.time*.85),clamp((s.x-80)/480),s.weight);
  const arc=mix(80,clamp(200-s.y,-92,105),s.weight)*(s.take%2 ? -1 : 1);
  const at=(v:number):Point=>[80+480*v,171+arc*sin(tau*v)];
  for(let i=0;i<13;i++) line(c,[80+i*40,67],[80+i*40,274],muted);
  for(let i=0;i<6;i++) line(c,[80,70+i*40],[560,70+i*40],muted);
  for(let i=0;i<96;i++) line(c,at(i/96),at((i+1)/96),i/96<t ? green : teal,2);
  for(let i=0;i<5;i++) disk(c,...at(i/4),4,paper);
  const [x,y]=at(t), eye:Point=[320+115*cos(tau*t),294];
  polygon(c,[eye,[x-40,y-22],[x+40,y-22]],"#c2d49733");
  line(c,eye,[x,y],green);
  ring(c,x,y,15,paper,2);disk(c,x,y,6,green);
  c.fillStyle=paper; c.fillRect(eye[0]-10,288,20,12);
  for(let i=0;i<=60;i++) line(c,[80+i*8,336],[80+i*8,i%5?341:348],i/60<t?green:muted,2);
  line(c,[80+t*480,320],[80+t*480,355],paper,3);
};

// Inspect the files in a row and preview toggling a version.
const manager: Study = (c,s) => {
  const scan = (s.time*.35+s.take*.25)%1;
  const selected = Math.floor(mix(scan,clamp((s.y-71)/260,0,.999),s.weight)*4);
  for(let i=0;i<4;i++) {
    const y=98+i*66, active=i===selected;
    const amount=active ? mix((scan*4)%1,clamp((s.x-164)/286),s.weight) : 1;
    c.fillStyle=active?"#333d3a":"#282b2b";c.fillRect(94,y-25,452,52);
    polygon(c,[[112,y-11],[139,y-11],[146,y-4],[160,y-4],[160,y+14],[112,y+14]],active?green:teal);
    for(let j=0;j<15;j++){
      c.fillStyle=j/15<amount ? active?green:teal : muted;
      c.fillRect(187+j*18,y-7,13,14);
    }
    if(active) line(c,[187+amount*265,y-16],[187+amount*265,y+16],paper,1.5);
    const toggle = !active || amount>.55;
    line(c,[487,y],[516,y],muted,16);
    disk(c,toggle?516:487,y,10,toggle?green:paper);
  }
};

// Change the skyline with the pointer. Each floor and its windows remain distinct.
const city: Study = (c,s) => {
  const focus=mix(320+208*sin(s.time*.62),s.x,s.weight);
  const rise=mix(7,clamp((360-s.y)/24,1,12),s.weight);
  const rng=random(81+s.take);
  for(let i=0;i<9;i++) {
    const x=86+i*58;
    const h=3+Math.floor(rng()*5)+rise*Math.exp(-(((x-focus)/95)**2));
    const top=324-h*13;
    polygon(c,[[x-27,324],[x-27,top],[x+9,top+11],[x+9,335]],teal);
    polygon(c,[[x+9,335],[x+9,top+11],[x+27,top+3],[x+27,327]],muted);
    polygon(c,[[x-27,top],[x-9,top-8],[x+27,top+3],[x+9,top+11]],paper);
    for(let j=0;j<19;j++) for(let k=0;k<3;k++) {
      const lit=rng()>.62;
      if(j+1>h)continue;
      const y=315-j*13+3*k;
      line(c,[x-23+10*k,y],[x-17+10*k,y+2],lit?green:ink,6);
    }
  }
};

export function createStudy(id: string): Study | undefined {
  const factory: Record<string, () => Study> = {
    "LAB-01": dynamics, "LAB-02": floodFill, "LAB-03": lensDirt, "LAB-04": () => traceGraph,
    "LAB-05": splats, "LAB-06": denoise, "LAB-07": glitch, "LAB-08": () => passthrough,
    "LAB-09": handwriter, "LAB-10": fog, "LAB-11": () => curveDrag, "LAB-12": () => chroma,
    "LAB-13": () => render, "LAB-14": atmosphere, "LAB-15": () => replay,
    "LAB-16": () => manager, "LAB-17": () => city,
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
