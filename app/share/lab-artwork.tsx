import { springStrokes, testBars, tones, warpGrid } from "./lab-graphics";
import { crowns, foliage, island, seasons } from "./weather-scene";
import { rifleColor, rifleProfile } from "./replay-prop";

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
        <path d="M82 284H558M92 311h58m68 0h58m86 0h58m64 0h58" stroke={blue} strokeWidth="2"/>
        <path d="M143 238l6-26 62-12 51-41h96l79 42 60 14 18 30-13 13H158Z" fill={green}/>
        <path d="M228 201l39-35h33v35Zm81 0v-35h46l62 35Z" fill={ink}/>
        <path d="M148 232l360-6 7 19-13 13H158Z" fill={blue}/>
        {[213,431].map(x=><g key={x}>
          <circle cx={x} cy="249" r="35" fill={ink}/><circle cx={x} cy="249" r="24" stroke={blue} strokeWidth="3"/>
          {series(5).map(i=><path key={i} d={`M${x} 249v-19`} transform={`rotate(${i*72} ${x} 249)`} stroke={paper} strokeWidth="4"/>)}
        </g>)}
        <circle cx="431" cy="249" r="42" stroke={green} strokeWidth="2"/>
        <path d="M378 216v-20h20m66 0h20v20m0 66v20h-20m-66 0h-20v-20M431 249 335 130H177" stroke={paper} strokeWidth="2"/>
        {series(23).map(i=><rect key={i} x={181+i*7} y="0" width="4" height={11+((i*17)%9)*4} transform="translate(0 121) scale(1 -1)" fill={blue}/>)}
      </g>;
    case "LAB-05":
      return <g>
        {series(72).map(i => {
          const angle = i * 2.4;
          const radius = Math.sqrt(i/72);
          return <ellipse key={i} cx={320+Math.round(157*radius*Math.cos(angle))} cy={200+Math.round(113*radius*Math.sin(angle))}
            rx="22" ry="9" fill={i%4===1?blue:green} opacity=".7" transform="rotate(12 320 200)"/>;
        })}
      </g>;
    case "LAB-06":
      return <g>
        <rect x="74" y="55" width="492" height="290" fill={blue}/>
        <circle cx="372" cy="164" r="65" fill="#f4f1cf"/>
        <path d="M74 251 180 157 261 213 315 173 566 297V345H74Z" fill="#65827a"/>
        <path d="M74 285 210 206 300 263 458 143 566 225V345H74Z" fill="#344a46"/>
        <path d="M74 253 245 296 355 266 566 312V345H74Z" fill="#192524"/>
        {[ink,paper].map((fill,k)=><path key={fill} fill={fill} opacity=".58" d={series(190).map(i=>
          `M${78+(i*83+k*9)%235} ${58+(i*i*3+i*71+k*29)%280}h3v3h-3Z`).join("")}/>)}
        <path d="M320 48V352" stroke={paper} strokeWidth="3"/>
        <circle cx="320" cy="200" r="18" fill={paper}/>
        <path d="M306 200l8-7v14Zm28 0-8-7v14Z" fill={ink}/>
      </g>;
    case "LAB-07":
      return <g>
        {[blue,green,paper].map((color,j)=><g key={color}>
          {series(19).map(i=>{
            const dx=[0,-19,44,-32,13,-8,29,0][i-6] || 0;
            return <path key={i} d={`M${240+j*92-i*5+dx} ${86+i*12}h70l-5 12h-70Z`} fill={color}/>;
          })}
        </g>)}
        <path d="M78 200H562" stroke={paper} opacity=".55"/>
      </g>;
    case "LAB-08":
      return <g>
        <path d="M226 200H414" stroke={blue} strokeWidth="3"/>
        <rect x="289" y="169" width="62" height="62" fill={green}/>
        <path d="M305 194H335M305 206H335" stroke={ink} strokeWidth="5"/>
        <path d="M253 191l13 9-13 9Zm117 0 13 9-13 9Z" fill={paper}/>
        {[43,415].map(x=><g key={x} transform={`translate(${x} 133)`}>
          <rect x="-7" y="-7" width="196" height="148" fill="#0e1619"/>
          {testBars.map((color,i)=><g key={i}>
            <rect x={i*26} width="26" height="96" fill={color}/>
            <rect x={i*26} y="96" width="26" height="15" fill={testBars[6-i]}/>
          </g>)}
          <path d="M34 111h49v23H34Z" fill={paper}/>
          <circle cx="116" cy="54" r="16" stroke={ink} strokeWidth="5"/>
          <circle cx="116" cy="54" r="16" stroke={paper} strokeWidth="2"/>
          <path d="M61 150h60" stroke={blue} strokeWidth="3"/>
        </g>)}
      </g>;
    case "LAB-09":
      return <g>
        <rect x="159" y="39" width="322" height="322" stroke={blue} opacity=".4"/>
        <path d="M159 200H481M320 39V361" stroke={blue} opacity=".45" strokeDasharray="4 6"/>
        {springStrokes.map((d,i)=><path key={i} d={d} stroke={i<7?green:"#535c56"} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round"/>)}
        <circle cx="376" cy="334" r="15" stroke={paper} strokeWidth="2"/>
        <circle cx="376" cy="334" r="7" fill={paper}/>
      </g>;
    case "LAB-10":
      return <g>
        <g stroke={blue} strokeWidth="1.5" opacity=".48">
          {series(13).map(i=><path key={i} d={`M${120+i*16.7} ${290+i*6.25}l200 -75 M${120+i*16.7} ${290-i*6.25}l200 75`}/>)}
          <path d="M120 290V110L320 35 520 110V290L320 365Z M320 35V215" />
        </g>
        <defs>
          <radialGradient id="vapor" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#e2edeb" stopOpacity=".76" />
            <stop offset=".45" stopColor="#abd0d4" stopOpacity=".54" />
            <stop offset="1" stopColor="#507d93" stopOpacity="0" />
          </radialGradient>
        </defs>
        {series(80).map(i=>{
          const a=i*2.4, r=Math.sqrt(i/80);
          return <ellipse key={i} cx={320+117*r*Math.cos(a)} cy={156+53*r*Math.sin(a)+42*r+14*Math.cos(a*3)}
            rx={23+i%7*6} ry={26+i%5*7} fill="url(#vapor)"/>;
        })}
        <path d="M120 110 320 185 520 110M320 185V365" stroke={paper} opacity=".7" strokeWidth="1.5"/>
        <path d="M120 110v1M320 35v1M520 110v1M120 290v1M520 290v1M320 185v1M320 365v1" stroke={green} strokeWidth="6" strokeLinecap="square"/>
        {series(21).map(i=><path key={i} d={`M570 ${110+i*9}h${i%5?6:12}`} stroke={blue}/>)}
        <path d="M550 185h36" stroke={green} strokeWidth="3" />
      </g>;
    case "LAB-11": {
      const mesh=warpGrid(246,58,0);
      return <g>
        {series(50).map(i=>{
          const j=Math.floor(i/10), u=(i%10)*8;
          const cell=mesh[j].slice(u,u+9).concat(mesh[j+1].slice(u,u+9).reverse());
          const d="M"+cell.map(([x,y])=>Math.round(x)+" "+Math.round(y)).join("L")+"Z";
          return <path key={i} d={d} fill={tones[j]} opacity={(i+j)%2 ? .74 : 1}/>;
        })}
        <path d="M80 200 246 58M450 342 560 200" stroke={paper} strokeWidth="2"/>
        <path d="M80 200C246 58 450 342 560 200" stroke={ink} strokeWidth="6"/>
        <path d="M80 200C246 58 450 342 560 200" stroke="#edba75" strokeWidth="3"/>
        {[[80,200],[246,58],[450,342],[560,200]].map(([x,y])=><rect key={x} x={x-7} y={y-7} width="14" height="14" fill={ink} stroke={paper} strokeWidth="2"/>)}
        <circle cx="246" cy="58" r="18" stroke="#edba75" strokeWidth="3"/>
      </g>;
    }
    case "LAB-12":
      return <g>
        {[blue,green,paper].map((color,i)=><g key={color} transform={`rotate(${i*60} 320 200)`}>
          {series(5).map(k=><ellipse key={k} cx="320" cy="200" rx={126-k*9} ry={52-k*6} strokeWidth="3" stroke={color}/>)}
        </g>)}
      </g>;
    case "LAB-13":
      return <g>
        <defs>
          <linearGradient id="polished" x1="0" y1="0" x2="0" y2="1">
            {["#213338","#aec6c5","#f9f7dc","#151f23","#56716e","#151e23"].map((color,i)=>
              <stop key={i} offset={["0%","22%","46%","47%","83%","100%"][i]} stopColor={color}/>)}
          </linearGradient>
          <radialGradient id="satin" cx="64%" cy="34%" r="71%">
            <stop offset="0%" stopColor="#ffffdc"/><stop offset="47%" stopColor={green}/><stop offset="100%" stopColor="#42584d"/>
          </radialGradient>
        </defs>
        <ellipse cx="306" cy="295" rx="190" ry="17" fill="#101416"/>
        <circle cx="289" cy="174" r="117" fill="url(#polished)" stroke={blue}/>
        <path d="M181 173Q184 99 249 79" stroke={paper} strokeWidth="5"/>
        <path d="M267 83Q338 80 377 147L350 158Q319 116 273 113Z" fill="#fffdf2"/>
        <ellipse cx="363" cy="208" rx="24" ry="33" transform="rotate(27 363 208)" fill="url(#satin)"/>
        <circle cx="433" cy="248" r="67" fill="url(#satin)" stroke={blue}/>
      </g>;
    case "LAB-14": {
      const paint=([fill,d]:(typeof island)[number],i:number)=>
        <path key={i} d={d} fill={typeof fill==="number" ? seasons[0][fill] : fill}/>;
      return <g>
        {island.map(paint)}
        {crowns.map(([x,y,w,h],i)=><g key={i} transform={`translate(${x} ${y}) scale(${w/100} ${h/100})`}>
          {foliage.map(paint)}
        </g>)}
        {series(46).map(i=>{
          const x=66+i*199%508, y=28+i*61%343;
          return <ellipse key={i} cx={x} cy={y} rx={2+i%4} ry="2" fill={seasons[0][7]}
            transform={`rotate(${i*41} ${x} ${y})`} opacity={i%3 ? .92 : .48}/>;
        })}
      </g>;
    }
    case "LAB-15":
      return <g>
        <rect x="42" y="55" width="218" height="224" fill="#292e2f"/>
        {series(14).map(i=><path key={i} d={`M53 ${68+14*i}h196M${53+i*14} 68v196`} stroke={blue} opacity=".24"/>)}
        <path d="M67 90h21v25H67Zm44 17h32v20h-32Zm76-13h26v27h-26Z" fill={blue}/>
        <path d="M86 148Q151 225 209 141" stroke={paper} strokeDasharray="4 5" strokeWidth="3"/>
        <path d="M204 236 114 188 169 157Z" stroke={green} fill={green} fillOpacity=".25"/>
        <circle cx="143" cy="185" r="8" fill={green}/>
        <path d="M191 234l16-13 11 13-16 13Zm0-2-10-2 12-10Z" fill={paper}/>
        <rect x="273" y="55" width="324" height="224" fill="#36494a" stroke={blue}/>
        <path d="M273 55H597V146H273Z" fill={blue}/>
        <path d="M289 83V69h16m262 0h16v14m0 165v16h-16m-262 0h-16v-16" stroke={paper} strokeWidth="3"/>
        <ellipse cx="430" cy="249" rx="50" ry="7" fill={ink}/>
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M443 129 477 154 510 140M431 181 410 213 377 202" stroke="#81a194" strokeWidth="13"/>
          <path d="M431 181 463 203 442 240" stroke={green} strokeWidth="14"/>
          <path d="M443 129 431 181" stroke={paper} strokeWidth="26"/>
        </g>
        <circle cx="451" cy="99" r="16" fill={green}/>
        <g transform="translate(443 127) rotate(7)">
          <path d={`M${rifleProfile.join("L")}Z`} fill={rifleColor}/>
          <circle cx="68" cy="5" r="5.5" fill="#abc4a5"/>
        </g>
        <path d="M443 129 439 159 476 141" stroke={green} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round"/>
        <circle cx="476" cy="141" r="5.5" fill={paper}/>
        <path d="M80 318H560" stroke={blue} strokeWidth="4"/>
        <path d="M80 318H252M252 300V345" stroke={green} strokeWidth="5"/>
        {series(5).map(i=><circle key={i} cx={80+i*120} cy="318" r="5" fill={paper}/>)}
      </g>;
    case "LAB-16":
      return <g>{series(3).map(i=><g key={i} transform={`translate(74 ${65+i*95})`}>
        <rect width="492" height="80" fill={i===1?"#303a37":"#282c2d"}/>
        <path d="M27 15H52L69 32V65H27Z" fill={i===1?green:blue}/>
        <path d="M52 15V32H69Z" fill="#53665c"/>
        <path d="M34 41H61M34 48H61M34 55H61" stroke={ink} strokeWidth="2"/>
        <path d={`M93 41h${[62,46,73][i]}M229 40H355`} stroke={blue} strokeWidth="3"/>
        {[193,319].map((x,j)=><g key={x}>
          <rect x={x} y="21" width="72" height="38" fill={i%2===j?ink:green}/>
          <path d={`M${x+24} 32l7 15 7-15m4 0`+(j?"h9v7h-9v8h9":"l5-3v18")} stroke={i%2===j?paper:ink} strokeWidth="3"/>
        </g>)}
        <path d="M429 40a15 15 0 1 0 15-15h-14m8-7-8 7 8 7" stroke={i===1?green:blue} strokeWidth="4"/>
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
