// All lettering uses one small alpha sheet. Each panel remains in the
// building's draw call and takes its light and rain from the same shader.
import * as T from 'three';
import { chinaWash } from './porcelain.js';

const columns = 4,
  rows = 18,
  cellWidth = 256,
  cellHeight = 32,
  cells = columns * rows,
  markRows = 5;

export function signPainter() {
  const sheet = typeof document === 'undefined' ? null : document.createElement('canvas');
  if (sheet) {
    sheet.width = columns * cellWidth;
    sheet.height = rows * cellHeight;
  }
  const pen = sheet?.getContext('2d'),
    texture = new T.CanvasTexture(sheet),
    index = new Map();
  texture.anisotropy = 2;
  texture.flipY = false;
  let next = 0;
  function letter(text, serif = true) {
    const mark = text instanceof URL;
    const key = mark ? text.href : (serif ? '+' : '-') + text;
    if (index.has(key)) return index.get(key);
    // Fill down each column. A logo uses five contiguous rows for a
    // 256 × 160 mask. IDs above the normal range tell the shader its size.
    const span = mark ? markRows : 1;
    if (next % rows + span > rows) next += rows - next % rows;
    if (next + span > cells) throw new Error('Too many street signs');
    const cell = next + (mark ? cells : 0);
    const u = Math.floor(next / rows) * cellWidth, v = next % rows * cellHeight;
    next += span;
    index.set(key, cell);
    if (!pen) return cell;
    if (mark) {
      const image = new Image();
      image.onload = () => {
        pen.drawImage(image, u + 4, v + 3, cellWidth - 8, span * cellHeight - 6);
        texture.needsUpdate = true;
      };
      image.src = text.href;
      return cell;
    }
    pen.font = serif ? 'bold 31px Georgia, serif' : 'bold 31px Arial, sans-serif';
    pen.fillStyle = '#fff';
    pen.textBaseline = 'alphabetic';
    const gap = serif ? 2.4 : 1.1;
    const chars = [...text];
    const width = chars.reduce((a, c) => a + pen.measureText(c).width, 0) + (chars.length - 1) * gap;
    pen.save();
    pen.translate(u + 4, v + 27);
    pen.scale((cellWidth - 8) / width, 1);
    let x = 0;
    for (const c of chars) {
      pen.fillText(c, x, 0);
      x += gap + pen.measureText(c).width;
    }
    pen.restore();
    return cell;
  }
  return { texture, letter };
}

const applyFinish = /*glsl*/ `${chinaWash}
varying vec4 vFace;
varying vec3 vPanel;
varying float vCoverage;
uniform sampler2D uSignSheet;
float fleck(vec2 tile){
  vec3 f=fract(vec3(tile.xyx)*vec3(.1031,.1030,.0973));
  f+=dot(f,f.yzx+33.33);
  return fract((f.x+f.y)*f.z);
}
// Distances are metres in the local tangent plane. A narrow highlight at
// the edge of the woodwork and a wash of dark colour under its projection.
float finish(){
  vec2 p=vFace.xy, d=vFace.zw-abs(p);
  float near=1.-smoothstep(.012,.085,fine);
  float edge=min(d.x,d.y);
  float wash=1.+.125*near*(1.-smoothstep(.001,.017,edge));
  int m=int(vMat+.5);
  if (m==2||m==4||m==5||m==12){
    bool vertical=m==2;
    vec2 q=vertical?p.yx:p;
    vec2 pitch=m==4?vec2(.341,.151):m==5?vec2(.637,.314):m==12?vec2(.239,.172):vec2(10.,.162);
    q/=pitch;
    if(!vertical)q.x+=.5*mod(floor(q.y),2.);
    float tint=fleck(floor(q));
    vec2 line=abs(fract(q)-.5);
    float flank=vertical?line.y:max(line.x,line.y);
    float mortar=smoothstep(.416,.491,flank);
    float lower=1.-smoothstep(.015,.124,fract(q.y));
    float shaded=(m==4?.81:.90)+tint*(m==4?.34:.192);
    wash*=mix(1.,shaded*(1.-lower*.194)+mortar*(m==4?.19:.07),near*.85);
    wash*=.805+.195*smoothstep(.004,.339,edge);
  }
  if (m==15)wash*=.84+.16*smoothstep(.02,.29,edge);
  return wash;
}
`;
const mask = /*glsl*/ `
  // Stable screen-space coverage, with the same depth and paint as the
  // rest of the island. No alpha sorting of shop windows or roof planes.
  if(vCoverage<1.){
    float threshold=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
    if(vCoverage<=threshold)discard;
  }
  if(vPanel.z>0.){
    float slot=floor(vPanel.z-.5);
    vec2 st=vec2(vPanel.x+.5,.5-vPanel.y);
    if(slot>=${cells}.){slot-=${cells}.;st.y*=${markRows}.;}
    vec2 tile=vec2(floor(slot/${rows}.),mod(slot,${rows}.));
    if(texture2D(uSignSheet,(st+tile)/vec2(${columns}.,${rows}.)).a<.37)discard;
  }
`;
export function streetSurface(shader) {
  // Keep all of the island's lighting, fog, painted strokes and unrolling
  // paper. Only the base pigment and the sign mask differ on a shop.
  return shader
    .replace('vec3 painted(', applyFinish + '\nvec3 painted(')
    .replace(
      'vec3 M = normalize(N + X * (k.id.x',
      `
      // A quieter wash on faces. Preserve the underlying portrait when the
      // oil strokes turn across the jaw, and borrow a little warm bounce.
      if(vFace.w<0.){
        a=portrait(mix(a,toLinear(vTint),.63),vFace);
        loose*=.34;
      }else a*=finish();
      vec3 M = normalize(N + X * (k.id.x`,
    )
    .replace('if (vGloss > .3', 'if(vFace.w<0.)c+=a*vec3(.077,.064,.042); if (vGloss > .3')
    .replace('fine = length(fwidth(vP));', 'fine = length(fwidth(vP));' + mask);
}

// One quad per light, in a single pass for the island. Limit broad flares
// to the short distance where we can also see the lamp that caused them.
export function gaslights(lamps, uniforms) {
  const glow = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uRise;
      varying vec2 coord;
      varying float amount;
      void main() {
        vec4 p=modelViewMatrix*instanceMatrix[3];
        float radius=instanceMatrix[0].x;
        amount=smoothstep(2.2,3.7,uRise)*(1.-smoothstep(21.,65.,length(p.xyz)));
        coord=position.xy*2.;
        p.xy+=coord*radius;
        p.z+=min(.24,radius*.34);
        gl_Position=projectionMatrix*p;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uLamp;
      varying vec2 coord;
      varying float amount;
      void main() {
        float r=dot(coord,coord);
        float g=(.61*exp(-22.*r)+.207*exp(-4.56*r))*amount*min(1.,uLamp);
        gl_FragColor=vec4(1.,.612,.192,g);
      }
    `,
  });
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(), glow, lamps.length);
  const m = new T.Matrix4();
  for (const [i, { at, r }] of lamps.entries()) mesh.setMatrixAt(i, m.makeScale(r, r, r).setPosition(at));
  mesh.userData.shadow = false;
  mesh.name = 'Lights in the street';
  mesh.addEventListener('dispose', () => glow.dispose());
  return mesh;
}
