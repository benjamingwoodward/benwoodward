// The miniature faces share a closed, faceted bust. The paint sits
// on the sculpt itself so that both profiles read in a moving camera and
// there are no separate cards for eyes, a mouth, spectacles or freckles.
import * as T from 'three';

export function headMesh() {
  // height, breadth, depth, projection of the chin
  const rows = [
    [-1, 0.03, 0.033, 0.519],
    [-0.927, 0.316, 0.411, 0.427],
    [-0.785, 0.542, 0.692, 0.203],
    [-0.55, 0.736, 0.815, 0.123],
    [-0.451, 0.833, 0.865, 0.097],
    [-0.36, 0.878, 0.903, 0.085],
    [-0.298, 0.915, 0.917, 0.074],
    [-0.244, 0.96, 0.924, 0.07],
    [-0.142, 0.967, 0.959, 0.038],
    [-0.053, 0.979, 0.976, 0.022],
    [0.027, 0.987, 0.983, 0.017],
    [0.137, 0.992, 0.995, 0.014],
    [0.243, 0.993, 1.011, 0.011],
    [0.452, 0.957, 0.962, -0.014],
    [0.674, 0.837, 0.864, -0.081],
    [0.899, 0.541, 0.567, -0.087],
    [1, 0.029, 0.029, -0.075],
  ];
  const p = [],
    indices = [],
    n = 20;
  for (const [i, [y, w, d, front]] of rows.entries())
    for (let j = 0; j < n; j++) {
      const a = (j * Math.PI * 2) / n;
      const x = w * Math.sin(a), c = Math.cos(a);
      // The bridge, upper lip and cheek catch the light in profile. The
      // nose shares the surface and UVs of the face, including on phones.
      const dab = (u, v, w, h) => Math.exp(-(((Math.abs(x) - u) / w) ** 2 + ((y - v) / h) ** 2));
      const depth = c > 0
        ? .13 * dab(0, -.285, .18, .093) + .095 * dab(0, -.18, .14, .255) + .038 * dab(0, -.54, .29, .082) +
          .104 * dab(.51, -.204, .312, .17) - .05 * dab(.389, .024, .216, .09) + .046 * dab(.38, .162, .27, .102)
        : 0;
      p.push(x, y, front + d * c + depth);
      if (i) {
        const a = (i - 1) * n + j,
          b = (i - 1) * n + ((j + 1) % n);
        indices.push(a, b, a + n, b, b + n, a + n);
      }
    }
  for (let i = 1; i < n - 1; i++) {
    const j = (rows.length - 1) * n;
    indices.push(0, i + 1, i, j, j + i, j + i + 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export const chinaWash = /* glsl */ `
float dab(vec2 q,vec2 r,float feather) {
  float e=length(q/r);
  return 1.-smoothstep(.88-feather,1.04+feather,e);
}
vec3 portrait(vec3 paint,vec4 face) {
  vec2 q=face.xy;
  float style=floor(-face.w+.5);
  if(face.z<.17)return paint;
  float px=clamp(fine*4.8,.018,.41);
  float young=step(style,3.),grey=step(9.,style);
  float side=sign(q.x);
  float warmth=mod(style,3.);
  // Two transparent washes, cheek to temple and chin to lower lip.
  vec2 r=vec2(abs(q.x),q.y);
  vec2 cheek=r-vec2(.55,-.265+.013*side);
  cheek.y-=.31*cheek.x;
  float rose=1.-smoothstep(.32,1.+px,max(abs(cheek.x+.25*cheek.y)*3.,abs(cheek.y)*6.3));
  vec3 blush=paint*vec3(1.247,.451,.503)+vec3(.096,.015,.009);
  paint=mix(paint,blush,(.366+.154*young)*rose);
  paint*=mix(.79,1.,smoothstep(-.93,-.57,q.y));
  float fade=smoothstep(.19,.616,face.z);
  if(fade<.003)return paint;
  vec3 a=paint;
  vec3 ink=vec3(.037,.011,.022), lip=vec3(.147,.021,.023);
  float eyeY=.052-.043*young+.016*side;
  vec2 e=r-vec2(.389+.024*young,eyeY);
  float lid=1.-smoothstep(.017,.095,abs(fract(.273*uTime+style*.273)-.471));
  // The lid slides over the iris. Its arched edge and the brow still
  // read at street distance, after the catchlight has faded away.
  float width=.143+.018*young, h=(.048+young*.013-.004*warmth)*(1.-lid);
  float curve=clamp(1.38*(1.-abs(e.x)/width),0.,1.);
  e.y-=.09*e.x-.012*lid;
  a*=1.-.23*dab(e-vec2(.012,.037),vec2(.208,.104),.4);
  float eyes=dab(e,vec2(width,h+.006),px)*(1.-lid);
  vec2 pupil=e+vec2(.011*side,-.008);
  float iris=dab(pupil,vec2(.059,.062),px);
  vec3 white=mix(a,vec3(.87,.78,.64),.31);
  a=mix(a,mix(white,ink,iris),eyes);
  float light=dab(pupil-vec2(-side*.018,.019),vec2(.018,.017),px);
  a=mix(a,vec3(1.,.921,.735),light*eyes*(1.-smoothstep(.036,.13,px)));
  a=mix(a,ink,.9*dab(vec2(e.x,e.y-h*curve),vec2(width+.022,.017),px*1.6));
  float brow=.166+.026*warmth-.26*abs(e.x-.035)+.009*side;
  float arch=dab(vec2(e.x,e.y-brow),vec2(.19,.021+.005*warmth),px*1.4);
  a=mix(a,mix(ink,vec3(.151,.079,.051),grey),.79*arch);
  // Mouth curves up into the nearer cheek. A little shadow rests
  // beneath it, painted with a softer edge.
  float smile=.214+.109*warmth+.251*young;
  vec2 m=vec2(q.x+.012,q.y+.488-smile*q.x*q.x-.04*q.x);
  float mouth=dab(m,vec2(.196+.015*young,.016+.003*warmth),px*1.4);
  a=mix(a,blush,.59*dab(m+vec2(0.,.008),vec2(.178,.049),px));
  a=mix(a,lip,.66*mouth);
  a+=vec3(.068,.033,.019)*dab(m+vec2(0.,.032),vec2(.091,.016),px);
  if(style==1.||style==4.||style==8.){
    for(int i=0;i<3;i++){
      vec2 delta=r-vec2(.312+.091*float(i),-.219+.038*mod(float(i),2.)+.011*side);
      a=mix(a,lip,dab(delta,vec2(.018,.017),px)*.493);
    }
  }
  if(style==5.||style==10.||style==11.){
    vec2 center=vec2(.391,.023);
    float glass=length((r-center)/vec2(.278,.233));
    a=mix(a,vec3(.079,.029,.023),1.-smoothstep(.043,.122+.32*px,abs(glass-1.)));
    if(abs(q.x)<.125&&abs(q.y-.083)<.019)a=ink;
    if(r.x>.662&&abs(q.y-.096)<.021)a=ink;
    if(glass<.92)a+=vec3(.019,.02,.032)*(.42+smoothstep(.07,.3,q.y));
  }
  return mix(paint,a,fade);
}
`;
