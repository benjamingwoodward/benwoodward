// A cold ground behind the portrait. Blur only the far bank, then add
// translucent glazes of reflected snow light and fine airborne flurries.
// Their offsets are a function of her stride, so a pause or seek is exact.
export const winterGround = /* glsl */ `
uniform sampler2D uPicture;
uniform vec2 uStep;
uniform float uWalk;
varying vec2 vUv;
float randomCell(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float flakes(vec2 uv, float cells, float radius, float drift, float fall) {
  vec2 at = uv*cells + vec2(uWalk*drift,uWalk*fall);
  at.x+=.135*sin(at.y*.8+uWalk);
  vec2 cell=floor(at), local=fract(at)-.5;
  vec2 pos=vec2(randomCell(cell),randomCell(cell+19.7))-.5;
  vec2 p=local-.59*pos;
  float r=radius*(1.-.65*pos.x);
  return smoothstep(.23,.48,pos.y)*(1.-smoothstep(0.,r,length(vec2(p.x+.46*p.y,p.y*.87))));
}
void main(){
  vec3 c=texture2D(uPicture,vUv).rgb*.18;
  for(int i=1;i<6;i++){
    vec2 o=vec2(0.,uStep.y*float(i)*1.51);
    c+=(texture2D(uPicture,vUv+o).rgb+texture2D(uPicture,vUv-o).rgb)*exp(-.10*float(i*i))*.18;
  }
  vec2 uv=(vUv-.5)*vec2(uStep.x,1.);
  float glow=exp(-dot(uv+vec2(.52,-.13),uv+vec2(.52,-.13))*2.4);
  c=c*.8+vec3(.046,.080,.166)*(.94+vUv.y*.16);
  c+=vec3(.142,.119,.086)*glow;
  c+=vec3(.84,.91,1.)*(.24*flakes(uv,8.,.135,.18,.41)
    +.29*flakes(uv,23.,.064,.41,1.5)+.11*flakes(uv,43.,.082,.65,1.83));
  gl_FragColor=vec4(c,1.);
}`;

// Staggered strokes of two widths follow the local value contour. Keep
// the small, high-contrast edges of eyes, nostrils and brims legible.
// Midtones can take a wider palette knife. Bristles stay on the canvas.
export const impasto = /* glsl */ `
float valueOf(vec2 p) {
  return dot(texture2D(uPicture,p).rgb,vec3(.25,.62,.13));
}
float fleck(vec2 q) {
  vec3 p=fract(q.xyx*vec3(.1041,.1030,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
vec3 strokes(vec2 at,vec3 original) {
  vec2 pixel=1./uSize;
  float scale=clamp(uSize.y/620.,.85,2.);
  vec2 d=pixel*scale*2.;
  vec2 slope=vec2(valueOf(at+vec2(d.x,0.))-valueOf(at-vec2(d.x,0.)),
                  valueOf(at+vec2(0.,d.y))-valueOf(at-vec2(0.,d.y)));
  float strong=smoothstep(.012,.15,length(slope));
  vec2 paper=at*uSize/scale;
  float grain=.66+.37*sin(paper.y*.035+paper.x*.045)+.21*sin(paper.x*.073);
  vec2 dir=vec2(cos(grain),sin(grain));
  vec2 edge=normalize(vec2(slope.y,-slope.x)+.00001);
  if(dot(dir,edge)<0.)edge=-edge;
  dir=normalize(mix(dir,edge,strong));
  vec2 across=vec2(-dir.y,dir.x);
  vec3 result=original;
  vec2 swath=vec2(.84*paper.x+.54*paper.y,.84*paper.y-.54*paper.x);
  swath += 2.8*sin(paper.yx*.054+sin(paper.xy*.048))+.84*cos(paper.yx*.203);
  float relief=0.;
  for (int i=0;i<2;i++) {
    float layer=float(i);
    vec2 span=mix(vec2(22.,7.),vec2(9.,2.6),layer);
    vec2 q=mix(swath,swath.yx,layer)/span+vec2(7.6,9.7)*layer;
    q.x+=fleck(vec2(floor(q.y),.71));
    vec2 id=floor(q), f=fract(q)-.5;
    float seed=fleck(id);
    float paint=1.-smoothstep(.29,.52,max(abs(f.x+.22*f.y),abs(f.y)*1.07));
    float hair=fleck(id+53.*floor(f.y*span.y*1.42));
    vec2 tap=(f.x*span.x*dir+f.y*span.y*across)*(.92-.53*strong);
    vec3 color=shown(at-pixel*scale*tap);
    float diff=length(original-color);
    result=mix(result,color,paint*(.8-.38*strong)*(1.-smoothstep(.095,.38,diff)));
    relief+=paint*((seed-.5)*.084+(hair-.5)*.053)+f.y*paint*.053;
  }
  return clamp(result+relief*(.51+.33*result),0.,1.);
}`;
