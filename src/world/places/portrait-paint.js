import * as T from 'three';

// Paint in the model's own coordinates. The marks stay on the sculpt
// during a head turn, a change of lens or a cut to the opposite side.
export const brushwork = /* glsl */ `
float paintSeed(vec2 p) {
  vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}

// A staggered bed of broad, square-ended strokes. Each stroke carries
// a few separate bristles at its tip. Fade the bristles before the mark.
vec2 scumble(vec2 plane, vec2 size, float px) {
  vec2 p=plane/size;
  float row=floor(p.y);
  p.x+=paintSeed(vec2(row,13.13))+.22*fract(p.y);
  vec2 cell=floor(p);
  vec2 f=fract(p)-.5;
  float v=paintSeed(cell), hair=paintSeed(cell+floor(11.*f.y)*11.);
  float tips=1.-smoothstep(.16,.38,px/size.y);
  float edge=max(abs(f.y)*.94,abs(f.x)+.12*f.y+.12*(hair-.4)*tips);
  float mark=1.-smoothstep(.41-.4*px/size.y,.5,edge);
  float fade=1.-smoothstep(.42,.95,px/size.y);
  return vec2((v-.5)*.95+.21*(hair-.5)*tips,f.y)*mark*fade;
}

vec3 angledNormal(vec3 n,vec3 p,float weight) {
  vec3 flatN=cross(dFdx(p),dFdy(p));
  flatN*=inversesqrt(max(1.e-9,dot(flatN,flatN)));
  return normalize(mix(n,flatN*sign(dot(flatN,n)),weight));
}
`;

export const oilLight = /* glsl */ `
${brushwork}
vec3 oilFinish(vec3 colour,vec3 N,vec3 pos,vec3 key) {
  // Cross the direction of the underpainting with a second, drier brush.
  // Unwrap the brush around the head to keep its width at the temple.
  vec2 q=vec2(96.*atan(pos.x,pos.z+.001),pos.y);
  float px=length(fwidth(q))*.65;
  vec2 broad=scumble(vec2(q.x+.47*q.y,q.y-.47*q.x),vec2(34.,11.),px);
  vec2 dry=scumble(vec2(.67*q.x-q.y,.67*q.y+q.x),vec2(15.,3.9),px);
  // At street distance let the finer grain fall away first. Otherwise
  // a highlight and its shadow can merge into a crease under the eye.
  float detail=1.-smoothstep(1.44,4.6,px);
  float stroke=(.58+.42*detail)*broad.x+.5*detail*dry.x;
  float incidence=dot(N,key)+.115*stroke;
  float feather=.042+min(.205,px*.031);
  float shade=smoothstep(-.19-feather,-.15+feather,incidence);
  float turn=smoothstep(.23-feather,.27+feather,incidence);
  float light=smoothstep(.61-feather,.64+feather,incidence);
  vec3 tint=mix(vec3(.643,.539,.602),vec3(.82,.711,.716),shade);
  tint=mix(tint,vec3(.93,.819,.78),turn);
  tint=mix(tint,vec3(1.076,1.02,.91),light);
  vec3 paint=colour*(tint+.136*stroke)+vec3(.026,.036,.07)*(1.-turn);
  paint+=vec3(.067,.026,-.078)*broad.x*(.52+.48*detail);
  // Warm rim of the sun on one side, a little sky on the other.
  float rim=dot(N,normalize(vec3(-.84,.48,.17)))+.052*stroke;
  paint+=vec3(.21,.114,.043)*(.32+.68*colour)*smoothstep(.82,.95,rim);
  paint+=vec3(.026,.054,.079)*smoothstep(.74,.99,N.x-.15*N.y+.16*stroke);
  return pow(max(paint,vec3(.0)),vec3(2.15))+vec3(.003,.005,.012);
}

// Single pulled stroke with a bevel and a split tip. Radii are measured
// across the mark in millimetres. The first point is the loaded end.
float pull(vec2 p,vec2 a,vec2 b,float start,float end,float aa) {
  vec2 d=b-a;
  float len=length(d);
  vec2 axis=d/len;
  vec2 v=vec2(dot(p-a,axis),dot(p-a,vec2(-axis.y,axis.x)));
  float r=mix(start,end,clamp(v.x/len,0.,1.));
  float bristle=fract(floor(v.y*.76)*.618034+.37)-.5;
  float edge=max(abs(v.y)-r,max(-v.x-.34*v.y,v.x-len+.57*v.y));
  edge+=bristle*min(3.1,r*.48)*(1.-smoothstep(.67,1.96,aa));
  return 1.-smoothstep(-aa,aa,edge);
}
float lineInk(float y,float radius,float aa) {
  return 1.-smoothstep(max(0.,radius-aa),radius+aa,abs(y));
}

vec3 features(vec2 p,vec3 base,vec3 brow,vec4 expression,vec3 character,float closed,float aa) {
  float gaze=expression.x, lift=expression.y, smile=expression.z, youth=expression.w;
  float beard=character.x, freckles=character.y, winter=character.z;
  float s=sign(p.x);
  vec2 q=vec2(abs(p.x),p.y);
  vec3 ink=vec3(.17,.081,.121);
  vec3 plum=base*vec3(.61,.39,.48)+vec3(.027,.019,.062);
  vec3 rose=base*vec3(1.095,.54,.54)+vec3(.026,.016,.023);
  vec3 honey=base*vec3(1.19,1.18,.96)+vec3(.075,.063,.046);
  vec3 sky=base*vec3(.65,.71,.99)+vec3(.04,.082,.113);
  vec3 c=base;
  float left=1.-step(0.,p.x);
  float clear=1.-smoothstep(1.35,3.4,aa);

  // Broken planes under the hair and over the brow. Leave the middle
  // of the forehead as a single quiet shape.
  c=mix(c,plum,.44*smoothstep(148.,168.,p.y+.29*q.x));
  c=mix(c,sky,.21*pull(p,vec2(32.,158.),vec2(83.,135.),12.,22.,aa));
  c=mix(c,honey,.33*pull(p,vec2(-42.,146.),vec2(5.,158.),11.,1.,aa+2.));
  c=mix(c,honey,.58*pull(p,vec2(-47.,146.),vec2(-17.,153.),2.5,.6,aa));
  c=mix(c,honey,.34*pull(p,vec2(-18.,149.),vec2(19.,143.),5.,1.,aa));
  c=mix(c,plum,.34*pull(q,vec2(9.,119.),vec2(63.,117.),12.,6.,aa));
  c=mix(c,plum,.33*pull(q,vec2(56.,126.),vec2(82.,104.),10.,3.,aa));

  // Rose on the high cheek, cold air under the jaw. The long shapes
  // overlap, with a short streak of Naples yellow at the turning edge.
  c=mix(c,plum,.18*pull(q,vec2(74.,74.),vec2(27.,29.),13.,4.,aa+1.));
  c=mix(c,sky,.27*pull(p,vec2(76.,79.),vec2(51.,24.),11.,6.,aa));
  c=mix(c,sky,.215*pull(p,vec2(52.,25.),vec2(19.,6.),6.,2.,aa));
  float blush=(.69+.31*clear)*(.51+.42*winter);
  c=mix(c,rose,.46*blush*pull(q,vec2(37.,85.),vec2(70.,87.+6.*s),12.,10.,aa+8.));
  c=mix(c,rose,.33*blush*pull(q,vec2(53.,81.),vec2(73.,92.+3.*s),6.,2.,aa));
  c=mix(c,rose,.27*blush*pull(q,vec2(31.,80.-3.*s),vec2(52.,89.),1.5,4.,aa));
  c=mix(c,honey,(.32+.21*left)*pull(q,vec2(34.,93.),vec2(64.,100.),4.,2.,aa));
  c=mix(c,honey,.52*clear*pull(q,vec2(52.,93.),vec2(67.,97.),1.4,.4,aa));
  c=mix(c,rose,.23*blush*pull(p,vec2(44.,75.),vec2(61.,81.),2.,1.,aa));
  c=mix(c,honey,.41*pull(p,vec2(-23.,24.),vec2(6.,19.),5.,2.,aa));
  c=mix(c,honey,.72*pull(p,vec2(-61.,89.),vec2(-49.,68.),2.4,5.,aa));
  c=mix(c,sky,.42*pull(p,vec2(37.,28.),vec2(66.,57.),4.,1.,aa));
  c=mix(c,sky,.34*pull(p,vec2(49.,41.),vec2(67.,68.),5.,1.,aa));
  c=mix(c,rose,.37*pull(p,vec2(38.,67.),vec2(54.,78.),1.8,4.,aa));
  c=mix(c,honey,.46*pull(p,vec2(-30.,47.),vec2(-43.,64.),1.5,5.,aa));
  float jaw=1.-smoothstep(22.,31.,p.y-max(.08*q.x,1.33*q.x-40.));
  c=mix(c,brow,.96*beard*jaw);
  c=mix(c,brow,.85*beard*pull(q,vec2(0.,55.),vec2(31.,45.),4.,1.,aa));

  // The sunlit bridge meets a violet half-tone. Hint at the underside
  // with one angled dab on either side.
  c=mix(c,base,.24*youth);
  vec3 cheeks=c;
  c=mix(c,plum,.18*pull(p,vec2(10.,114.),vec2(16.,80.),3.,8.,aa));
  c=mix(c,honey,.58*pull(p,vec2(-3.,113.),vec2(-5.,83.),2.,4.,aa));
  c=mix(c,rose,.39*pull(p,vec2(-12.,77.),vec2(12.,76.),4.,6.,aa));
  c=mix(c,honey,.89*pull(p,vec2(-12.,81.),vec2(1.,83.),3.,1.5,aa));
  c=mix(c,honey,.57*pull(p,vec2(-9.,88.),vec2(-4.,99.),2.,1.2,aa));
  c=mix(c,plum,.39*pull(q,vec2(0.,70.),vec2(15.,73.),3.,2.,aa));
  c=mix(c,ink,.55*pull(q,vec2(5.,71.),vec2(12.,73.),1.5,1.,aa));
  c=mix(c,cheeks,.36*youth);
  if(freckles>.5) {
    float flecks=pull(q,vec2(34.,86.+s),vec2(37.,87.+s),1.3,.8,aa)
      +pull(q,vec2(46.,89.-s),vec2(50.,90.-s),1.5,.8,aa)
      +pull(q,vec2(43.,81.+s),vec2(46.,82.+s),1.2,.4,aa);
    c=mix(c,plum,clear*.68*flecks);
  }

  // Let the smile change the corners and the lift of the lower lip.
  float m=p.x/(24.+4.*smile), u=abs(m);
  float seam=43.+winter*2.+smile*(max(.34*u,1.58*u-.72)*9.+m)-.84*u;
  float taper=1.-smoothstep(.72,1.04,u);
  float cupid=min(4.8+u*7.,9.1-9.3*u);
  float lower=seam-7.*min(1.,(1.-u)*1.46);
  float lips=smoothstep(lower-aa,lower+aa,p.y)*(1.-smoothstep(seam+cupid-aa,seam+cupid+aa,p.y));
  c=mix(c,mix(rose,plum,.56*step(seam,p.y)),lips*taper*(.57+.28*winter-.31*youth));
  c=mix(c,ink,.84*lineInk(p.y-seam,1.13,aa)*taper);
  c=mix(c,honey,.61*pull(p,vec2(-9.,39.),vec2(5.,40.),1.35,.47,aa));
  c=mix(c,plum,(.34-.23*youth)*pull(p,vec2(-11.,34.),vec2(9.,32.),1.6,2.3,aa));

  // A cut, tapered lid instead of an arc. Preserve the moving eye line,
  // the iris and the pin of light as the lid closes over them.
  vec2 e=q-vec2(36.+1.4*youth,111.+.52*s);
  float x=e.x/(16.8+1.85*youth);
  float span=1.-smoothstep(.94,1.15,abs(x));
  float low=(-4.55-youth)*max(0.,min(1.,1.44*(1.-abs(x))))+1.72*x;
  float peak=max(0.,min(1.+.12*x,min(1.22*(1.-x),1.46*(x+1.))));
  float high=mix((6.78+youth)*peak+1.76*x,low,closed);
  float eye=span*(1.-closed)*smoothstep(low-aa,low+aa,e.y)*(1.-smoothstep(high-aa,high+aa,e.y));
  vec2 iris=e-vec2(s*gaze*8.5-.68,1.+lift*3.8);
  vec3 ivory=mix(c,vec3(1.,.905,.794),.52);
  float dark=1.-smoothstep(5.78+youth-aa,6.31+youth+aa,length(iris));
  c=mix(c,mix(ivory,mix(ink,brow,.18),dark),eye);
  c=mix(c,ink,.91*span*lineInk(e.y-high,max(.1,1.14+.67*x+.32*peak),aa));
  c=mix(c,ink,.84*pull(e,vec2(13.,4.-4.*closed),vec2(20.,2.6-1.2*closed),1.57,.33,aa));
  c=mix(c,vec3(1.,.93,.72),eye*(1.-smoothstep(1.2-aa,1.8+aa,length(iris-vec2(-s*2.2,1.64)))));
  vec2 turn=vec2(4.,22.+1.92*youth+.76*s*smile);
  float arch=max(pull(e,vec2(-21.,19.+1.6*youth+3.4*smile),turn,1.28,2.7,aa),
                 pull(e,turn-vec2(2.,0.),vec2(23.,15.8),2.47,.27,aa));
  c=mix(c,brow,(.89-.16*youth)*arch);
  return c;
}
`;

// Keep the colours in the same sRGB space as the brushes on the clothes.
export function sitter({ skin, hair, expression, gaze = 0, child = false, beard = false, freckles = false }) {
  const pigment = (hex) => new T.Color(hex).convertLinearToSRGB();
  const smile = { smile: 0.71, delighted: 1.08, wistful: 0.13, intent: 0, thoughtful: 0.16 }[expression] ?? 0.32;
  const brow = pigment(hair).lerp(pigment('#35202a'), 0.52);
  return {
    skin: { value: pigment(skin) },
    brow: { value: brow },
    expression: { value: new T.Vector4(gaze, 0, smile, child ? 1 : 0) },
    character: { value: new T.Vector3(beard ? 1 : 0, freckles ? 1 : 0, child ? 0.55 : 0.22) },
    closed: { value: 0 },
  };
}

// Blink on the film clock so a paused or replayed frame is identical.
export function eyelids({ closed }, phase) {
  const period = 3.8 + phase * 1.69;
  return (time) => {
    const t = time + period * phase;
    const local = t - Math.floor(t / period) * period;
    const amount = T.MathUtils.clamp(Math.min(local / 0.072, (0.186 - local) / 0.097), 0, 1);
    closed.value = amount * amount * (3 - 2 * amount);
  };
}
