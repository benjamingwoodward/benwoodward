// Small changes in air and light around individual bends. The island's
// ordinary brushes do the work here too. All positions start on a measured
// point of land, water or masonry so settling, wind and parallax still agree.
import * as T from 'three';
import { makeDabs } from './dabs.js';
import { BRUSH } from '../materials.js';

const lantern = /* glsl */ `
  attribute vec4 aRoot;
  void main(){
    vec3 p=aRoot.xyz;
    float turn=.405*uTime*(1.-uCalm)+.81;
    vec3 way=vec3(cos(turn),-.015,sin(turn));
    vec3 V=normalize(cameraPosition-p);
    float facing=pow(max(0.,dot(way,V)),24.);
    float open=uDark*arrived(p,.64)*smoothstep(188.,120.,distance(p,cameraPosition));
    gl_Position=vec4(2.,2.,2.,1.);
    if(open<.003)return;
    if(gl_InstanceID==0){
      vC=vec3(1.,.67,.24); vC2=vec3(.82,.17,.12);
      widest=490.;
      dab(p,uRight,7.+facing*6.,7.+facing*6.,${BRUSH.soft}.,1.,1.6);
      look(open*(.85+.14*facing),0.,1.,0.);
    } else {
      float i=float(gl_InstanceID-1);
      vec4 r=hash4(vec2(i,17.));
      float far=6.+i*i*.14;
      vec3 d=normalize(way+vec3(.068*(r.x-.5),.042*(r.z-.5),.055*(r.w-.5)));
      widest=125.;
      vC=vec3(1.,.82,.56); vC2=vec3(.64,.49,.71);
      dab(p+d*far,d,11.+1.03*far,1.8+.105*far,${BRUSH.long}.+floor(r.y*4.),1.,.1);
      look(open*.11*(1.-i*.054),0.,.58,.68);
    }
  }
`;

const glow = /* glsl */ `
  attribute vec4 aRoot;
  void main(){
    float i=floor(float(gl_InstanceID)*.5), halo=mod(float(gl_InstanceID),2.);
    vec4 r=hash4(vec2(i,35.2));
    float t=uTime*(1.-uCalm), pulse=.48+.5*sin(r.w*16.+t*(1.17+r.x));
    vec3 p=aRoot.xyz+vec3(.641*sin(.745*t+r.y*163.),.4*sin(.86*t+r.x*3.14),.44*cos(.75*t+r.z*6.28));
    float d=distance(p,cameraPosition), bright=arrived(p,.51)*uDark*smoothstep(32.,13.,d)*smoothstep(.25,.76,pulse);
    bright*=smoothstep(1.4,3.,d);
    gl_Position=vec4(2.,2.,2.,1.);
    if(bright<.01)return;
    vC=mix(vec3(1.,.68,.21),vec3(.78,.98,.48),r.y);
    vC2=vC*vec3(1.,.63,.38);
    float size=(.095+.304*halo)*aRoot.w;
    dab(p,uRight,size,size,${BRUSH.soft}.,1.,.02);
    look(bright*(1.-halo*.8),0.,.79,0.);
  }
`;

const running = /* glsl */ `
 attribute vec4 aRoot,aFall;
 void main(){
    vec4 r=hash4(vec2(float(gl_InstanceID),32.));
    float t=uTime*(1.-uCalm);
    vec3 h=aFall.xyz-aRoot.xyz;
    float width=aRoot.w, phase=fract(r.x+t*(1.7+r.w*.78)/sqrt(max(.31,-h.y)));
    float strength=smoothstep(.0,.21,phase)*smoothstep(1.,.76,phase);
    vec3 p=aRoot.xyz+h*vec3(phase,phase*phase,phase);
    vec3 q=normalize(h*vec3(1.,max(.24,phase*2.),1.));
    vC=vec3(.79,.93,.94); vC2=vec3(.26,.59,.74);
    if(aFall.w<0.){
      p=aFall.xyz+vec3(phase*(r.y-.5),.68*phase*(1.-phase),phase*(r.w-.5));
      dab(p,uRight,width,width,${BRUSH.soft}.,1.,.064);
      look(.32*strength,0.,.87,0.);
    } else {
      dab(p,q,.21+.29*r.y+.32*phase,width,${BRUSH.long}.+floor(r.z*4.),1.,.16);
      look(strength*.7,.63,.22,.12);
    }
 }
`;

// Restrict even the little batches to the district in the camera's view.
function batch(kit, name, vertex, locations, reach, repeat = 1, extra = null) {
  const attribute = (list) => new T.InstancedBufferAttribute(new Float32Array(list.flat()), 4, false, repeat);
  const attributes = { aRoot: attribute(locations) };
  if (extra) attributes.aFall = attribute(extra);
  const mesh = makeDabs(kit, { name, vertex, attributes, order: 12, count: locations.length * repeat });
  mesh.material.forceSinglePass = true;
  const center = new T.Vector3(...locations[locations.length >> 1].slice(0, 3));
  return {
    mesh,
    update(t, camera) {
      mesh.visible = (vertex === running || kit.U.uDark?.value > 0.01) && center.distanceToSquared(camera.position) < reach * reach;
    },
  };
}

export function headland(kit, point) {
  return batch(kit, 'The light on the headland', lantern, [[...point, 1]], 145, 16);
}
export function spray(kit, falls, random) {
  const heads = [],
    feet = [];
  for (const [root, foot, side, span] of falls) {
    for (let i = 0; i < 54; i++) {
      const d = (random() - 0.5) * span;
      const offset = (p) => [p[0] + side[0] * d, p[1] + 0.046, p[2] + side[1] * d];
      const splash = i % 3 === 0;
      heads.push([...offset(root), splash ? 0.42 + 0.82 * random() : 0.034 + 0.085 * random()]);
      feet.push([...offset(foot), splash ? -1 : 1]);
    }
  }
  return batch(kit, 'Foam at the foot of the falls', running, heads, 61, 1, feet);
}
export function fireflies(ctx, kit, s, random) {
  const lights = [];
  for (let i = 0; i < 46; i++) {
    const d = (i % 3 === 0 ? -1 : 1) * (3.47 + random() * 5.83);
    const { x, y, z } = ctx.land(s + (random() - 0.5) * 29, d);
    lights.push([x, y + 0.69 + random() * 1.45, z, 0.76 + 0.55 * random()]);
  }
  return batch(kit, 'Fireflies between the trunks', glow, lights, 59, 2);
}
