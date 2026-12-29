// Both plumes share one draw. Each wisp expands as it rises, trails
// downwind and disappears before its place at the rim is used again.
import * as T from 'three';
import { MAPPED } from '../look/drawing/rise.js';

const vertexShader = /* glsl */ `${MAPPED}
uniform float uRise, uDrift;
varying vec2 uvw;
varying float seed, density;
void main() {
  vec3 source = instanceMatrix[3].xyz;
  float width = instanceMatrix[0].x;
  seed = instanceMatrix[1].y;
  float age = fract(uDrift * .075 + seed);
  float wind = age * age;
  vec3 center = source + vec3(-16. * wind, 15. * age - 1., -4. * wind);
  center.xz += vec2(sin(23. * seed + age * 5.), cos(27. * seed + age * 3.)) * (.74 + age);
  vec4 eye = viewMatrix * vec4(center, 1.);
  uvw = position.xy * 2.;
  eye.xy += (width * (.65 + .75 * age)) * vec2(uvw.x - .19 * uvw.y, uvw.y * .94);
  float landed = texture2D(uArrival, clamp(source.xz / (MAP * 2.) + .5, .004, .996)).r;
  density = smoothstep(.0,.13,age) * (1. - smoothstep(.32,1.,age));
  density *= smoothstep(.69, .99, landed) * smoothstep(1.6,3.,uRise);
  density *= 1. - smoothstep(83.,124.,length(eye.xyz));
  gl_Position = projectionMatrix * eye;
}`;

const fragmentShader = /* glsl */ `
uniform float uDrift;
uniform vec3 uSun;
varying vec2 uvw;
varying float seed, density;
float grain(vec2 p){
  vec3 t = fract(vec3(p.xyx) * vec3(.1031,.1013,.0973));
  t += dot(t, t.yzx + 33.33);
  return fract((t.x + t.y) * t.z);
}
float noise2d(vec2 p){
  vec2 q = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(grain(q),grain(q+vec2(1.,0.)),f.x),
             mix(grain(q+vec2(0.,1.)),grain(q+1.),f.x),f.y);
}
void main() {
  float r = dot(uvw,uvw);
  if (r > 1. || density < .005) discard;
  vec2 p = uvw * 3.5 + vec2(seed * 31., seed * 19. - .23 * uDrift);
  float billow = noise2d(p) * .54 + noise2d(p * 2.3) * .29 + noise2d(p * 6.1) * .17;
  float soft = 1. - smoothstep(.07,.82, r + .71 * (.52 - billow));
  float sunlit = smoothstep(-.6, .65, uvw.y - .38 * uvw.x + billow - .45);
  vec3 color = mix(vec3(.47,.53,.65),vec3(1.12,1.,.87),sunlit);
  color *= mix(.24, 1., smoothstep(-.12,.29,uSun.y));
  gl_FragColor = vec4(color, .68 * soft * density);
}`;

export function steam(ctx, towers) {
  const wisps = ctx.phone ? 9 : 13;
  const drift = { value: 0 };
  const mat = new T.ShaderMaterial({
    uniforms: { ...ctx.material.uniforms, uDrift: drift },
    transparent: true,
    depthWrite: false,
    vertexShader,
    fragmentShader,
  });
  const cloud = new T.InstancedMesh(new T.PlaneGeometry(), mat, towers.length * wisps);
  const m = new T.Matrix4();
  for (const [i, { rim, radius }] of towers.entries()) {
    for (let j = 0; j < wisps; j++) {
      m.makeScale(radius, (j + 0.15 + 0.42 * i) / wisps, 1).setPosition(rim);
      cloud.setMatrixAt(i * wisps + j, m);
    }
  }
  // Include the downwind edge when the rim itself is below the frame.
  cloud.boundingSphere = new T.Sphere(towers[0].rim.clone(), 43);
  cloud.userData.shadow = false;
  cloud.name = 'Steam above the quay';
  cloud.addEventListener('dispose', () => mat.dispose());
  ctx.group.add(cloud);
  ctx.blocks.push(({ time, elapsed, camera }) => {
    cloud.visible = camera.position.distanceToSquared(towers[0].rim) < 149 ** 2;
    drift.value = ctx.calm ? 0 : ctx.clock?.cinema ? elapsed : time;
  });
}
