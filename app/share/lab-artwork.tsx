// The web page and its unfurl use the same deterministic, vector-only artwork.
const green = "#c2d497";
const paper = "#e3e2dd";
const ink = "#202122";
const blue = "#82aaa7";
const series = (count: number) => Array.from({ length: count }, (_, i) => i);

function motif(id: string) {
  switch (id) {
    case "LAB-01":
      return <g>
        <path d="M104 295H536M116 129Q234 -18 329 268Q381 76 518 187" stroke={paper} strokeDasharray="3 9" strokeWidth="2" />
        {series(10).map(i => {
          const t = i / 9;
          return <circle key={i} cx={116 + 236*t - 23*t*t} cy={129 - 294*t + 433*t*t} r="26"
            opacity={.14 + .086 * i} stroke={green} strokeWidth="2" fill={i === 9 ? green : ink}/>;
        })}
        <circle cx="438" cy="154" r="26" fill={paper} />
      </g>;
    case "LAB-02":
      return <g transform="rotate(-12 320 200)">
        {series(25).map(i => <rect key={i} x={203 + 48*(i%5)} y={83 + 48*Math.floor(i/5)} width="42" height="42"
          fill={[3,4,7,8,9,13,19,20].includes(i) ? blue : green} opacity={[3,4,7,8,9,13,19,20].includes(i) ? .32 : .96}/>)}
        <path d="M245 166h64l-32 53Z" fill={ink}/>
      </g>;
    case "LAB-03":
      return <g>
        {series(9).map(i => <circle key={i} cx={314 + i*6} cy={205 - i*4} r={36+i*13} stroke={green} opacity={.94-i*.086} strokeWidth={i===0?6:2}/>)}
        {series(24).map(i => <circle key={i} cx={110+(i*137)%420} cy={64+(i*71)%264} r={1+(i*17)%6} fill={paper} opacity={.24+(i%5)*.16}/>)}
        <path d="M308 93Q308 199 201 205Q308 210 308 317Q314 210 421 205Q314 199 308 93" fill={paper}/>
      </g>;
    case "LAB-04":
      return <g>
        {series(8).map(i => <path key={i} d="M105 258H179L226 150 271 236 343 84 404 219 451 146H534" transform={`translate(0 ${i*9})`} stroke={green} strokeWidth="3" opacity={1-i*.11}/>)}
        <circle cx="343" cy="84" r="10" fill={paper}/>
      </g>;
    case "LAB-05":
    case "LAB-10":
      return <g>
        {series(72).map(i => {
          const cloud = id === "LAB-10";
          const angle = i * 2.4;
          const radius = Math.sqrt(i/72);
          return <ellipse key={i} cx={320+Math.round(157*radius*Math.cos(angle))} cy={200+Math.round(113*radius*Math.sin(angle))}
            rx={cloud?54:22} ry={cloud?27:9} fill={i%4===1?blue:green} opacity={cloud ? .13 : .7} transform={`rotate(${cloud?-24:12} 320 200)`}/>;
        })}
      </g>;
    case "LAB-06":
      return <g>
        {series(5).map(i => <g key={i}>
          {series(5).map(j => <path key={j} d={`M160 ${96+i*52}L320 ${96+j*52}L480 ${96+i*52}`} stroke={green} strokeWidth="1.5" opacity=".55" />)}
          {[160,320,480].map(x=><circle key={x} cx={x} cy={96+i*52} r="10" fill={x===320?paper:green}/>)}
        </g>)}
      </g>;
    case "LAB-07":
    case "LAB-08":
      return <g>
        {series(17).map(i => {
          const wide = id === "LAB-07";
          const w = wide ? 208 : Math.round(Math.sqrt(81 - (i-8)**2)*25);
          const x = 320 - w/2 + ((i*47)%21-10) * (wide?6:3);
          return <rect key={i} x={x} y={76+i*15} width={w} height={wide?13:10} fill={i%5?green:paper}/>;
        })}
      </g>;
    case "LAB-09":
      return <g>
        <path d="M97 253C266 246 335 36 269 83C218 119 175 379 308 258S458 39 398 117C355 172 307 346 446 224L530 151" stroke={green} strokeLinecap="round" strokeWidth="8"/>
        <path d="M446 224 530 151" stroke={paper} strokeDasharray="5 5" strokeWidth="2"/>
        <rect x="521" y="142" width="18" height="18" fill={paper}/>
      </g>;
    case "LAB-11":
      return <g>
        {series(13).map(i=><path key={i} d={`M95 ${118+i*14}C236 ${16+i*12} 301 ${488-i*24} 545 ${112+i*12}`} stroke={green} strokeWidth="2.5"/>)}
        <circle cx="350" cy="270" r="8" fill={paper}/>
      </g>;
    case "LAB-12":
      return <g>
        {[blue,green,paper].map((color,i)=><g key={color} transform={`rotate(${i*60} 320 200)`}>
          {series(5).map(k=><ellipse key={k} cx="320" cy="200" rx={126-k*9} ry={52-k*6} strokeWidth="3" stroke={color}/>)}
        </g>)}
      </g>;
    case "LAB-13":
      return <g strokeLinejoin="round">
        <path d="M320 53 454 125 320 197 186 125Z" fill={paper}/>
        <path d="M186 131 317 202V350L186 278Z" fill={green}/>
        <path d="M323 202 454 131V278L323 350Z" fill={blue}/>
        {series(8).map(i=><path key={i} d={`M323 ${214+i*18}l131 -71`} stroke={ink} strokeWidth="6"/>)}
      </g>;
    case "LAB-14":
      return <g>
        <circle cx="365" cy="152" r="66" fill={green}/>
        <path d="M68 251 202 119 306 229 414 169 572 251V296H68Z" fill={blue}/>
        <path d="M68 283Q187 184 299 251T572 221V307H68Z" fill={ink}/>
        {series(6).map(i=><path key={i} d={`M${77+i*9} ${266+i*12}q90 -24 203 0t${282-i*16} -16`} stroke={paper} opacity={.9-i*.13} strokeWidth="4"/>)}
      </g>;
    case "LAB-15":
      return <g>
        <path d="M80 170Q200 4 320 170T560 170" stroke={blue} strokeWidth="4"/>
        <path d="M384 285 155 87H245Z" fill={green} opacity=".2"/>
        <circle cx="200" cy="87" r="19" stroke={paper} strokeWidth="3"/>
        <circle cx="200" cy="87" r="7" fill={green}/>
        <path d="M373 278h22v14h-22Z" fill={paper}/>
        {series(49).map(i=><path key={i} d={`M${80+i*10} 328v${i%4?8:16}`} stroke={i<13?green:blue} strokeWidth="3"/>)}
        <path d="M200 312v42" stroke={paper} strokeWidth="4"/>
      </g>;
    case "LAB-16":
      return <g>{series(4).map(i=><g key={i} transform={`translate(108 ${84+i*66})`}>
        <path d="M0 0h26l8 8h14v22H0Z" fill={i===1?green:blue}/>
        {series(15).map(j=><rect key={j} x={77+j*18} y="8" width="13" height="14" fill={i===1&&j<9?green:blue} opacity={i===1&&j>=9 ? .3 : 1}/>)}
        <circle cx={i===1?386:414} cy="15" r="11" fill={i===1?paper:green}/>
      </g>)}</g>;
    case "LAB-17":
      return <g>{[5,8,11,7,15,12,6,9,5].map((h,i)=><g key={i} transform={`translate(${87+i*58} 320)`}>
        <path d={`M-26 0v-${h*15}l36 11V11Z`} fill={blue}/>
        <path d={`M-26 -${h*15}l17 -8 36 11 -17 8Z`} fill={paper}/>
        {series(h).map(k=><path key={k} d={`M-21 -${10+k*15}l26 8`} stroke={(k+i)%3?ink:green} strokeWidth="7"/>)}
      </g>)}</g>;
    default:
      return <g>{series(7).map(i=><rect key={i} x={149+i*51} y="92" width="36" height="216" fill={green} opacity={.25+i*.12}/>)}</g>;
  }
}

export function LabArtwork({ id }: { id: string }) {
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" width="640" height="400" fill="none" aria-hidden="true">
    <rect width="640" height="400" fill={ink}/>
    <path d="M24 32h16M32 24v16M600 32h16M608 24v16M24 368h16M32 360v16M600 368h16M608 360v16" stroke={paper} opacity=".52"/>
    {motif(id)}
  </svg>;
}
