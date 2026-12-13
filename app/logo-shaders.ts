import { logoStyles } from "./logo-cycle";

// The first pass stores view-space normals and multisampled coverage of the actual GLB.
export const modelVertex = /* glsl */ `
  varying vec3 viewNormal;
  void main() {
    viewNormal = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

export const modelFragment = /* glsl */ `
  varying vec3 viewNormal;
  void main() {
    gl_FragColor = vec4(.5 + .5 * normalize(viewNormal), 1.);
  }
`;

export const screenVertex = /* glsl */ `
  varying vec2 st;
  void main() {
    st = uv;
    gl_Position = vec4(position.xy, 0., 1.);
  }
`;

// Composite premultiplied layers. A broad, feathered front keeps the silhouette
// anchored even when the next style has different coverage, e.g. type or bloom.
export const blendFragment = /* glsl */ `
  varying vec2 st;
  uniform sampler2D fromMap, toMap;
  uniform float progress;
  void main() {
    float t = smoothstep(0., 1., 1.4 * progress - .4 * dot(vec2(st.x, 1.-st.y), vec2(.72, .28)));
    gl_FragColor = mix(texture2D(fromMap, st), texture2D(toMap, st), t);
  }
`;

const styleIds = logoStyles.map((name, i) => `const int FX_${name} = ${i};`).join("\n");

export const styleFragment = /* glsl */ `
  ${styleIds}
  varying vec2 st;
  uniform sampler2D surface, letters, photo;
  uniform vec3 wordLine;
  uniform int style;
  uniform float seconds, dark, hasPhoto;

  // Nominal pixels keep print frequency and lens offsets independent of device DPR.
  const vec2 px = vec2(1. / 240.);
  const vec3 paper = vec3(1., .955, .805);
  const vec3 ink = vec3(.045, .083, .126);
  const vec3 jade = vec3(.65, .96, .74);
  const vec3 coral = vec3(1., .255, .155);
  const vec3 blue = vec3(.08, .28, .88);

  float hash(vec2 p) {
    vec3 v = fract(p.xyx * vec3(.1031, .1030, .0973));
    v += dot(v, v.yzx + 33.33);
    return fract((v.x + v.y) * v.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
               mix(hash(i+vec2(0,1)), hash(i+vec2(1)), f.x), f.y);
  }
  mat2 rot(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
  float cover(vec2 q) { return texture2D(surface, q).a; }
  float around(vec2 q, float r) {
    vec2 v = vec2(r, 0.) * px;
    return .25 * (cover(q+v) + cover(q-v) + cover(q+v.yx) + cover(q-v.yx));
  }
  float rim(vec2 q, float r) { return clamp(3. * (1. - around(q,r)), 0., 1.); }
  vec4 layer(vec3 color, float a) {
    return vec4(clamp(color,0.,1.) * a, a);
  }
  float dots(vec2 p, float size, float radius) {
    return 1.-smoothstep(radius-.085, radius+.085, length(fract(p/size)-.5));
  }
  float bayer2(vec2 p) {
    vec2 b = mod(p, 2.);
    return 2. * abs(b.x - b.y) + b.y;
  }
  float hatch(float coord, float width) {
    return 1. - smoothstep(width-.075, width+.075, abs(fract(coord)-.5));
  }
  vec3 heat(float t) {
    vec3 c = mix(vec3(.035, .07, .94), vec3(.69, .02, 1.), smoothstep(0., .34, t));
    c = mix(c, vec3(1., .045, .09), smoothstep(.3, .59, t));
    c = mix(c, vec3(1., .86, .03), smoothstep(.54, .86, t));
    return mix(c, vec3(1., 1., .88), smoothstep(.8, 1., t));
  }
  vec4 splitInk(vec2 q, vec2 shift, vec3 tint) {
    vec3 channels = vec3(cover(q+shift), cover(q), cover(q-shift));
    float alpha = max(max(channels.r, channels.g), channels.b);
    vec3 lightInk = alpha - channels * (1.-ink);
    return vec4(mix(lightInk, channels*tint, dark), alpha);
  }

  vec4 renderStyle() {
    vec2 q = st, p = st / px, z = st - .5;
    float grain = hash(floor(p*2.)) - .5;
    // Use the same inks and lighting on both parts of the logo. Only the
    // frequency and displacement need to adapt to the thin type strokes.
    float symbol = smoothstep(-.018,.018,dot(wordLine,vec3(z,1.)));
    float detail = mix(.46,1.,symbol);
    float tick = floor(seconds*12.);
    float torn = noise(vec2(p.y*.7,p.x*.4))-.5;
    float cell = 3.6*detail;
    float jump = 0.;

    if (style == FX_fisheye) {
      float r = dot(z,z);
      q = .5 + z * (.57 + 2.95*r);
    } else if (style == FX_pixel) {
      q = (floor(p/cell)+.5)*cell*px;
    } else if (style == FX_glitch) {
      float line = hash(vec2(floor(p.y/5.),tick));
      float strip = hash(vec2(floor(p.y/15.),floor(tick/3.)));
      jump = (step(.81,line)*(line-.9)*116. + step(.86,strip)*6.) * mix(.16,1.,symbol);
      q.x += px.x * jump;
      if (abs(jump)>4.) q = (floor(q/(px*2.5))+.5)*px*2.5;
    } else if (style == FX_vhs) {
      q.x += px.x * (.9*(hash(vec2(floor(p.y),tick))-.5)
                   + 2.2*exp(-.42*abs(p.y-270.*fract(seconds*.28)))) * detail;
    } else if (style == FX_collage) {
      q += (torn + grain*.66)*px*1.45*detail;
    } else if (style == FX_watercolor || style == FX_impasto) {
      q += vec2(noise(p*.19),noise(p*.22+14.)) * px * 2.1*detail - px*1.05*detail;
    }

    vec4 tex = texture2D(surface, q);
    float a = tex.a;
    vec3 n = normalize(tex.rgb/max(.001,a)*2.-1. + vec3(0.,0.,.0001));
    // Two broad studio lights give the large, planar front a tonal range.
    float light = clamp(.47 + dot(n,vec3(-.32,.45,.1)) + (q.y-.5)*.85
                      + .25*sin(q.x*9. + q.y*6. + n.x*2.) - .13*cos(q.y*16.-q.x*3.), .035, .98);
    // Spread the lights across the name instead of leaving it in the lower shadow.
    float typeLight = .56 + .27*sin(q.x*16. + 2.*n.x) + .16*cos(39.*q.y+8.*q.x) + .14*n.y;
    light = mix(clamp(typeLight,.09,.96),light,symbol);
    float side = smoothstep(.36,.91,abs(n.z));
    vec3 c;

    if (style == FX_halftone) {
      float dotInk = dots(rot(.49)*p, 4.35*mix(.62,1.,symbol), mix(.565,.102,light));
      dotInk *= 1.-.19*dark*(1.-symbol);
      c = mix(paper, vec3(.07,.125,.23), dotInk);
      c = mix(c, ink, rim(q,detail)*.76*detail);
    } else if (style == FX_rgb) {
      vec2 offset = vec2(2.9,-.85)*px * detail;
      return splitInk(q,offset, vec3(.82+.18*light,.91,1.));
    } else if (style == FX_cel) {
      c = mix(vec3(.115,.37,.31),vec3(.49,.79,.6),step(.36,light));
      c = mix(c,vec3(.88,1.,.79),step(.74,light));
      c = mix(c,ink,max(rim(q,1.45*detail),1.-side)*detail);
    } else if (style == FX_risograph) {
      vec2 slip = px * vec2(1.75,1.15) * detail;
      float redPlate = cover(q-slip), cyanPlate = cover(q+slip);
      float fiber = noise(p*vec2(.095,1.9))-.5;
      float redInk = clamp(light+grain*.32+fiber*.28+.17,0.,1.);
      float cyanInk = .38+.62*dots(rot(-.34)*p,2.85*mix(.68,1.,symbol),.49-.32*light);
      c = paper * mix(vec3(1.),vec3(1.,.145,.29),redPlate*redInk);
      c *= mix(vec3(1.),vec3(.035,.64,.89),cyanPlate*cyanInk*(1.24-.76*light));
      c += grain*.15 + fiber*.105;
      a = max(a,max(redPlate,cyanPlate));
    } else if (style == FX_glitch) {
      vec4 signal = splitInk(q,vec2(abs(jump)>.2?4.5:1.1,0.)*px*mix(.27,1.,symbol),vec3(.68,1.,.94));
      float block = hash(floor(p/vec2(14.,6.))+tick);
      if (block > .84) signal.rgb = signal.a * (block>.93?vec3(.83,.16,.88):vec3(.07,.9,.94));
      float ghost = cover(q+vec2(jump*.8+3.,0.)*px)*.33*detail*(1.-signal.a);
      return signal + layer(vec3(.68,.28,.98),ghost);
    } else if (style == FX_vhs) {
      float scan = .73 + .23*cos(p.y*2.45);
      float snow = hash(floor(p)+tick*43.)-.5;
      vec4 signal = splitInk(q,vec2(1.65,.2)*px*detail,vec3(.36,1.,.75));
      signal.rgb += (1.-dark)*signal.a*vec3(.025,.31,.26);
      signal.rgb *= scan + snow*.28;
      signal.rgb += signal.a * vec3(.13,.055,.15) * smoothstep(.5,1.,light);
      float bleed = .21*cover(q+px*vec2(3.4,0.)*detail)*(1.-signal.a);
      return signal + layer(vec3(.39,.93,.76),bleed);
    } else if (style == FX_chrome) {
      vec2 r = z + .25*n.xy;
      float wave = sin(12.*r.x+cos(r.y*9.+seconds*1.6))*.84 + sin(7.*r.y-.8*seconds);
      float band = .5+.5*sin(18.*r.y + wave*2.4 + n.y*3.);
      c = mix(vec3(.035,.04,.105),vec3(.9,.94,1.),pow(band,.68));
      c = mix(c,vec3(.78,1.,.035),smoothstep(.64,.68,band)*(1.-smoothstep(.77,.86,band)));
      c += .75*pow(max(0.,1.-abs(2.*band-.34)),12.) + .66*rim(q,1.15*detail);
    } else if (style == FX_glass) {
      vec2 bevel = vec2(cover(q-px*vec2(3,0))-cover(q+px*vec2(3,0)),
                        cover(q-px*vec2(0,3))-cover(q+px*vec2(0,3)));
      vec2 refractUV = z + .06*bevel + .1*n.xy;
      float streak = refractUV.x - .62*refractUV.y + .04*n.x;
      float reflection = .7*exp(-125.*pow(abs(streak+.14),2.)) + .28*exp(-400.*pow(abs(streak-.21),2.));
      float edge = max(rim(q,1.15*detail),1.-side);
      c = mix(vec3(.095,.31,.42),vec3(.62,.88,1.),dark) + grain*.052;
      c += .17*bevel.y + reflection*.39;
      c = mix(c,mix(vec3(.12,.38,.46),vec3(.96,1.,1.),dark),edge);
      a *= min(1.,.32 + .52*edge + .23*length(bevel) + .36*reflection + .26*(1.-symbol));
    } else if (style == FX_grain) {
      float sun = noise(z*4.+n.x)*.38+.54+.45*sin(9.*z.y + 4.*z.x + n.x);
      c = mix(vec3(.31,.26,.98),vec3(.97,.55,.78),smoothstep(.29,.9,sun));
      c = mix(c,vec3(1.,.83,.36),smoothstep(.58,1.,light));
      c = mix(c,vec3(.39,.98,.87),smoothstep(.04,.34,z.x-.74*z.y));
      c += grain*.34;
    } else if (style == FX_pixel) {
      vec2 id = floor(p/cell);
      float threshold = (4.*bayer2(id)+bayer2(floor(id*.5))+.5)/16.;
      float level = floor(light*2.95 + threshold);
      c = level < .5 ? vec3(.17,.13,.42) : level < 1.5 ? vec3(.49,.32,.81) :
          level < 2.5 ? vec3(.94,.48,.65) : vec3(1.,.87,.55);
      a = mix(a,step(.45,a),mix(.65,1.,symbol));
    } else if (style == FX_duotone) {
      vec3 indigo = mix(vec3(.115,.108,.53),vec3(.30,.27,.88),dark*(1.-symbol));
      c = mix(indigo,vec3(1.,.55,.27),smoothstep(.22,.81,light));
    } else if (style == FX_collage) {
      // Three separate cut edges, a cropped still from the artist's own work and tape.
      vec2 shift = vec2(3.,-4.) * px * mix(.32,1.,symbol);
      float sheet = cover(q-shift), shadow = cover(q-shift*1.7);
      vec2 cut = rot(-.43)*z;
      float ripped = step(.025 + torn*.026,cut.y);
      vec3 still = texture2D(photo, vec2(.5)+z*vec2(.70,1.25) + (hash(vec2(floor(seconds*5.),3.))-.5)*.028).rgb;
      c = mix(coral,mix(vec3(.17,.38,.47),still*.82+.12,hasPhoto),ripped);
      c = mix(c,mix(vec3(.81,.7,.47),paper,dark),step(.122+torn*.023,cut.x));
      c *= .91 + .16*light;
      c = mix(ink,paper,sheet)*(1.-a) + c*a;
      float height = max(a,sheet);
      a = max(height,.39*shadow);
      vec2 tape = abs(rot(.28)*(z-vec2(.098,.064)));
      float strip = step(tape.x,.107+.008*torn)*step(tape.y,.033);
      c = mix(c,vec3(1.,.82,.36),strip*.8) + grain*.13;
      a = max(a,strip*.86);
    } else if (style == FX_impasto) {
      vec2 brush = rot(.7+.58*noise(p*.034))*vec2(p-120.);
      // Short dabs with coarse pigment underneath and fine raised bristles.
      vec2 stroke = rot(.68)*p + 3.6*vec2(noise(p*.052), noise(p*.073));
      float paint = noise(stroke*vec2(.066,.24));
      float ridge = noise(stroke*vec2(.1,.89));
      float pigment = floor((light+.48*(paint-.5)+.14*noise(brush*.1))*6.)/6.;
      c = mix(vec3(.11,.18,.42),vec3(.04,.58,.57),smoothstep(.12,.62,pigment));
      c = mix(c,vec3(1.,.71,.235),smoothstep(.49,.96,pigment));
      c += .50*(ridge-.44) + .21*(paint-.45) + .18*max(0.,noise(stroke*vec2(.33,1.6))-.45);
    } else if (style == FX_ascii) {
      vec2 glyphSize = vec2(5.5,7.)*detail;
      vec2 grid = p / glyphSize;
      vec2 tile = (floor(grid)+.5)*glyphSize*px;
      float fill = mix(cover(tile),around(tile,2.*detail),.62);
      float value = floor(clamp(fill*(.50+.45*light+.20*hash(floor(grid))),0.,.999)*12.);
      vec2 glyph = (vec2(value,0.)+fract(grid))/vec2(12.,1.);
      float glyphInk = texture2D(letters,glyph).a;
      c = mix(vec3(.01,.18,.11),vec3(.63,1.,.76),dark);
      float printInk = min(1.,sqrt(glyphInk)*1.17) * step(.12,fill);
      a = mix(a*(.34+.66*printInk),printInk,symbol);
    } else if (style == FX_thermal) {
      c = heat(clamp(light*.78 + .22*noise(p*.047) - rim(q,2.5*detail)*.24*detail,0.,1.));
    } else if (style == FX_bloom) {
      float halo = 0.;
      for (int i=0; i<12; i++) {
        float angle = float(i)*2.39996;
        vec2 v = vec2(cos(angle),sin(angle))*px;
        halo += cover(q+v*(.75+float(i)*.64));
      }
      halo = .68*halo/12. + .21*around(q,2.25) + .11*around(q,10.);
      float glow = smoothstep(0.,.68,halo);
      vec3 core = mix(vec3(.93,.33,.16),vec3(1.,.95,.83),smoothstep(.07,.75,light));
      vec3 ember = mix(vec3(.62,.06,.07),vec3(1.,.57,.19),light);
      c = mix(coral,mix(ember,core,dark),a);
      c += vec3(1.,.45,.27) * glow * (.17 + dark*.36);
      a = max(a, .83*glow*detail);
    } else if (style == FX_isometric) {
      c = mix(vec3(.21,.46,.36),vec3(.86,.98,.71),smoothstep(.36,.77,-n.x)*.82+.18*light);
      c -= .16 * rim(q,1.);
    } else if (style == FX_engraving) {
      float line = hatch((p.y-.5*p.x+2.1*sin(p.x*.086)+torn*.45)/3.45,.42-.32*light);
      float crossLine = hatch((p.y+.8*p.x+.76*sin(p.y*.2))/3.3,max(-.1,.35-.61*light));
      float engraved = max(max(line,crossLine),rim(q,.92*detail)*detail);
      c = mix(paper,ink,engraved*(1.-.23*dark*(1.-symbol)));
    } else if (style == FX_fisheye) {
      float ring = length(z+.065*n.xy);
      c = mix(vec3(.045,.26,.56),vec3(.24,.83,1.),smoothstep(.03,.36,ring));
      c += .49*pow(1.-abs(2.*ring-.64),12.) + .27*light;
      c += .45*rim(q,1.);
      c = mix(vec3(.03,.10,.28)+c*vec3(.38,.44,.58),c,dark);
    } else {
      float pool = .54*noise(p*.036)+.29*noise(p*.1)+.17*noise(p*.42);
      float diffusion = around(q+(pool-.5)*px*5.*detail,1.6*detail);
      float stain = max(0.,1.-abs(pool-.48)*22.);
      c = mix(vec3(.16,.45,.69),vec3(.75,.91,.72),smoothstep(.26,.74,pool));
      c = mix(c,vec3(.98,.55,.52),smoothstep(.69,1.16,light*.59+pool));
      c -= .21*stain + .24*rim(q,1.55*detail) - grain*.076;
      a = max(a*(.74+.24*pool),diffusion*(.48+pool*.4)*detail);
    }

    // Contrast compensation keeps the original hues in both theme palettes.
    c *= mix(vec3(.72),vec3(1.),max(dark,symbol));
    c += (1.-symbol)*dark*.13*(1.-c);
    return layer(c,a);
  }
  void main() { gl_FragColor = renderStyle(); }
`;
