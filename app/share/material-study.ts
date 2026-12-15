import { type Context, type Study, disk, glow, green, ink, line, mix, ring, tau, teal } from "./preview-primitives";

function ellipse(c:Context,x:number,y:number,w:number,h:number,fill:string|CanvasGradient) {
  c.fillStyle=fill;
  c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fill();
}

function mesh(c:Context,x:number,y:number,r:number) {
  c.save();
  disk(c,x,y,r,ink);ring(c,x,y,r,green,2);
  c.translate(x,y);c.rotate(-.27);
  for(let i=-4;i<=4;i++){
    const a=i*Math.PI/10;
    line(c,[-r*Math.cos(a),r*Math.sin(a)],[r*Math.cos(a),r*Math.sin(a)],teal);
    if(i>=0){
      c.beginPath();c.ellipse(0,0,Math.max(.5,r*Math.sin(a)),r,0,0,tau);
      c.strokeStyle=teal;c.stroke();
    }
  }
  c.restore();
}

// The light rig drives the highlights, cast shadows and reflected companion.
export function render(): Study {
  let wire=0;
  return (c,s)=>{
    wire=mix(wire,s.take%2,s.dt===0?1:1-Math.exp(-9*s.dt));
    const lx=mix(Math.sin(s.time*.77)*.76,(s.x-320)/320,s.weight);
    const ly=mix(-.64+.24*Math.cos(s.time*.78),(s.y-255)/328,s.weight);
    const key=320+lx*238;
    const sky=c.createLinearGradient(0,80,0,400);
    sky.addColorStop(0,ink);sky.addColorStop(.42,"#414f50");sky.addColorStop(1,"#17191b");
    c.fillStyle=sky;c.fillRect(0,0,640,400);
    glow(c,key,150+ly*140,281,"#95c1b361");
    for(const [x,y,r] of [[289,290,117],[433,315,67]]){
      c.save();c.translate(x-lx*r*.56,y);c.scale(1,.22);
      glow(c,0,0,r*1.7,"#02090b");c.restore();
      ellipse(c,x,y,r*.58,r*.065,"#0c171abc");
    }

    function satin(x:number,y:number,r:number) {
      const surface=c.createRadialGradient(x+lx*r*.65,y+ly*r*.68,0,x,y,r);
      surface.addColorStop(0,"#f6ffe0");surface.addColorStop(.38,green);
      surface.addColorStop(.78,"#789361");surface.addColorStop(.95,"#405349");
      surface.addColorStop(1,"#7a9a7d");
      disk(c,x,y,r,surface);
    }
    function chrome() {
      c.save();c.translate(289,174);
      const horizon=ly*20;
      const metal=c.createLinearGradient(0,-117,0,117);
      metal.addColorStop(0,"#6a8c91");metal.addColorStop(.28,"#c5dedb");
      metal.addColorStop(.5+horizon/234,"#f5f5df");metal.addColorStop(.513+horizon/234,"#151a1d");
      metal.addColorStop(.69,"#2d3f43");metal.addColorStop(.9,"#88a9a5");
      metal.addColorStop(1,"#263132");
      disk(c,0,0,117,metal);c.clip();
      const rim=c.createRadialGradient(lx*33,-25,31,0,0,118);
      rim.addColorStop(0,"#17232600");rim.addColorStop(.68,"#17232636");rim.addColorStop(.96,"#0b1317cf");
      rim.addColorStop(1,"#c4e1cf");
      disk(c,0,0,118,rim);
      c.save();c.rotate(lx*.9);
      const y=-58+ly*30;
      c.beginPath();c.moveTo(-67,y+10);c.quadraticCurveTo(-6,y-33,58,y+4);
      c.lineTo(43,y+32);c.quadraticCurveTo(-3,y+8,-47,y+31);
      c.closePath();c.fillStyle="#fffff6ef";c.fill();
      c.beginPath();c.arc(0,0,103,2.57,3.76);c.strokeStyle="#ecfff4af";c.lineWidth=5;c.stroke();
      c.restore();
      glow(c,lx*66,ly*75,40,"#fffef7bc");
      // Reflection of the smaller sphere on the right side of the metal.
      c.save();c.translate(75,31);c.rotate(.47);c.scale(.72,1);
      ellipse(c,0,34,37,8,"#111815ba");satin(0,0,34);c.restore();
      c.restore();
    }
    c.save();c.globalAlpha=.23;
    c.translate(0,488);c.scale(1,-.68);chrome();c.restore();
    c.save();c.globalAlpha=.21;
    c.translate(0,521);c.scale(1,-.67);satin(433,248,67);c.restore();
    const fade=c.createLinearGradient(0,300,0,395);
    fade.addColorStop(0,"#181b1d00");fade.addColorStop(1,"#181b1d");
    c.fillStyle=fade;c.fillRect(0,300,640,100);
    chrome();satin(433,248,67);

    if(wire>.001){
      const edge=wire*660-10;
      c.save();c.beginPath();c.rect(0,0,edge,400);c.clip();
      c.fillStyle=ink;c.fillRect(0,0,640,400);
      for(let i=0;i<=14;i++)line(c,[320+(i-7)*24,222],[320+(i-7)*106,400],"#3c4949");
      for(let i=0;i<9;i++)line(c,[0,222+i*i*3],[640,222+i*i*3],"#3c4949");
      mesh(c,289,174,117);mesh(c,433,248,67);
      const x=key,y=96+ly*78;
      line(c,[x,y],[289,174],green+"66",1.5);
      disk(c,x,y,5,green);ring(c,x,y,12,green,1.5);
      c.restore();line(c,[edge,0],[edge,400],green,2);
    }
  };
}
