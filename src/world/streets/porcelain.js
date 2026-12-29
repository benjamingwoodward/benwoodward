// The miniature faces share a closed, softly faceted bust. The paint sits
// on the sculpt itself so that both profiles read in a moving camera and
// there are no separate cards for eyes, a mouth, spectacles or freckles.
import * as T from 'three';

export function headMesh() {
  // height, breadth, depth, projection of the chin
  const rows = [
    [-1, 0.03, 0.033, 0.322],
    [-0.9, 0.397, 0.448, 0.275],
    [-0.673, 0.721, 0.739, 0.162],
    [-0.335, 0.926, 0.908, 0.098],
    [0.027, 0.987, 0.983, 0.017],
    [0.39, 0.985, 0.972, -0.038],
    [0.674, 0.837, 0.864, -0.081],
    [0.899, 0.541, 0.567, -0.087],
    [1, 0.029, 0.029, -0.075],
  ];
  const p = [],
    indices = [],
    n = 14;
  for (const [i, [y, w, d, front]] of rows.entries())
    for (let j = 0; j < n; j++) {
      const a = (j * Math.PI * 2) / n;
      p.push(w * Math.sin(a), y, front + d * Math.cos(a));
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
  float rose=1.-smoothstep(.08,1.,length((r-vec2(.565,-.257))*vec2(2.48,4.21)));
  vec3 blush=paint*vec3(1.247,.451,.503)+vec3(.096,.015,.009);
  paint=mix(paint,blush,(.511+.193*young)*rose);
  paint*=mix(.79,1.,smoothstep(-.93,-.57,q.y));
  float fade=smoothstep(.19,.616,face.z);
  if(fade<.003)return paint;
  vec3 a=paint;
  vec3 ink=vec3(.037,.011,.022), lip=vec3(.147,.021,.023);
  float eyeY=.052-.043*young+.016*side;
  vec2 e=r-vec2(.389+.024*young,eyeY);
  float lid=1.-smoothstep(.017,.095,abs(fract(.273*uTime+style*.273)-.471));
  float h=(.111+young*.022-.009*warmth)*(1.-.876*lid);
  float eyes=dab(e,vec2(.081+young*.014,h),px*1.7);
  a=mix(a,ink,eyes);
  // A wine brown iris and a dot of reflected sky. The lids move over
  // these together, without changing the size of a head in silhouette.
  a=mix(a,vec3(.18,.061,.017),eyes*.69*smoothstep(.031,.106,-e.y));
  float light=dab(e-vec2(-side*.021,.043),vec2(.024,.029),px);
  a=mix(a,vec3(1.,.921,.735),light*(1.-lid)*(1.-smoothstep(.044,.16,px)));
  float brow=.235+.037*warmth-1.077*e.x*e.x-.095*e.x+.019*side;
  float arch=dab(vec2(e.x,e.y-brow),vec2(.153,.024+.007*warmth),px*1.63);
  a=mix(a,mix(ink,vec3(.151,.079,.051),grey),.91*arch);
  // Mouth curves up into the nearer cheek. A little shadow rests
  // beneath it, painted with a softer edge.
  float smile=.59+.181*warmth+.523*young;
  vec2 m=vec2(q.x+.012,q.y+.454-smile*q.x*q.x-.071*q.x);
  float mouth=dab(m,vec2(.217+.027*young,.029+.005*warmth),px*1.4);
  a=mix(a,a*vec3(.9,.62,.64),.54*dab(m+vec2(0.,.067),vec2(.121,.045),px));
  a=mix(a,lip,mouth);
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
