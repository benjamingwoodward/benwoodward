// The hat and hair use the original orthographic studies. Each unit is
// .82 mm. The eyes align with the rest of the cast in portrait space.
import * as T from 'three';
import { smooth } from './motion.js';
import { facePlanes } from './face-planes.js';
import { brushwork, oilLight, sitter, eyelids } from './portrait-paint.js';

function headGeometry() {
  const points = [],
    index = [],
    front = [],
    side = [],
    paint = [];
  const vertex = (x, y, z, u, v, a, b, amount, detail) => {
    points.push(x, 334 - y, z);
    front.push(u / 2172, 1 - v / 724);
    side.push(a / 2172, 1 - b / 724);
    paint.push(amount, detail);
  };
  const wrap = (n, m, place) => {
    const start = points.length / 3;
    for (let j = 0; j <= m; j++)
      for (let i = 0; i < n; i++) {
        const a = (2 * Math.PI * i) / n;
        place(Math.sin(a), Math.cos(a), j / m, a, j);
        if (j) {
          const l = start + (j - 1) * n + i,
            r = start + (j - 1) * n + ((i + 1) % n);
          index.push(l, r, l + n, r, r + n, l + n);
        }
      }
  };
  // Keep the eyes on the original line of sight. The crown narrows
  // under the hat, and the chin drops below the scarf as she looks down.
  facePlanes(
    index,
    (x, y, z) => {
      const h = 133 + (y - 111) / 0.9 - 16 * smooth(165, 255, y) + 6 * smooth(62, 1, y);
      vertex((x / 0.9) * (1 - 0.066 * smooth(64, 12, y)), 334 - h, z * (z > 0 ? 1.19 : 1.08), 0, 0, 0, 0, 0, 1);
    },
    { slim: true },
  );
  // Hair behind each ear and over the back of the skull, with individual
  // ridges carried from the temple toward the knot.
  wrap(76, 23, (s, c, v, a) => {
    const edge = 297 - 155 * smooth(0.25, 0.91, c) + 6 * s + 29 * smooth(0.08, -0.57, c) + 5 * Math.sin(a * 8);
    const y = edge * (1 - v) + 95 * v;
    const wave = 3 * Math.cos(17 * a + 3.7 * v) + 1.7 * Math.sin(28 * a - 6 * v);
    const r = 0.92 + 0.08 * Math.sin(v * 3.14) - 0.17 * smooth(258, 326, y);
    const x = (111 + wave) * s * r,
      z = (130 + wave) * c * r - 14;
    const nape = smooth(262, 304, y) * smooth(0.43, 0, c);
    vertex(
      x,
      y,
      z,
      c > 0 ? 326 + x : 1736 - x,
      y,
      1007 - z + 53 * nape,
      y - 10 - 27 * nape,
      1 - smooth(0.22, 0.7, Math.abs(c)),
      0,
    );
  });
  // The brim dips behind the ears. Its profile rolls outward into a
  // ribbed band before the crown folds back toward the pom.
  const hat = [
    [102, 111, 8, 0],
    [117, 126, 7, 2],
    [123, 133, 6, 7],
    [126, 139, 4, 22],
    [128, 142, 3, 42],
    [128, 145, 1, 62],
    [125, 142, -1, 68],
    [117, 136, -4, 72],
    [117, 135, -9, 77],
    [116, 132, -14, 88],
    [109, 117, -22, 104],
    [94, 101, -36, 116],
    [72, 81, -52, 130],
    [46, 50, -62, 139],
    [1, 1, -64, 146],
  ];
  wrap(192, hat.length - 1, (s, c, t, a, j) => {
    const [w, d, dz, h] = hat[j];
    const wav =
      (j < 8 ? 1.62 * Math.cos(48 * a + 0.54 * Math.sin(24 * t)) : 3.2 * Math.cos(14 * a + 4 * t)) +
      1.07 * Math.sin(a * 6 + t);
    const x = (w + wav) * s;
    const z = (d + wav) * c + dz + 4;
    const brim = 189 - 60 * c + 3 * s;
    const y = brim * (1 - t ** 3) + 184 * t ** 3 - h;
    const q = smooth(0.22, 0.93, Math.abs(c));
    const fy = c > 0 ? 119 + 63 * s * s : 256 - 51 * s * s;
    const sy = 110 + 163 * ((139 - z) / 289);
    const above = Math.min(1, h / 69);
    const oy = j <= 7 ? -h : -69 - (h - 69) * 0.92;
    vertex(
      x,
      y,
      z,
      c > 0 ? 327 + x * 0.96 : 1733 - x * 0.96,
      Math.max(24, fy + oy * (c > 0 ? 0.82 : 1.45)),
      1013 - z * 0.95,
      Math.max(64, sy - 68 * above - Math.max(0, h - 69) * 0.61),
      1 - q,
      -1,
    );
  });
  wrap(40, 20, (s, c, v, a) => {
    const t = Math.PI * (v - 0.5),
      r = (1 + 0.057 * Math.sin(9 * a + t * 5)) * Math.cos(t);
    const x = 52 * r * s,
      y = 56 - 49 * Math.sin(t),
      z = 53 * r * c - 87;
    vertex(
      x,
      y,
      z,
      1733 - x * 0.91,
      Math.max(13, y + 5),
      1132 - (z + 87) * 0.89,
      y + 18,
      1 - smooth(0.18, 0.7, Math.abs(c)),
      -1,
    );
  });
  const g = new T.BufferGeometry();
  for (const [key, data, n] of [
    ['position', points, 3],
    ['uv', front, 2],
    ['sideUV', side, 2],
    ['wash', paint, 2],
  ]) {
    g.setAttribute(key, new T.Float32BufferAttribute(data, n));
  }
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

const vertexShader = `
attribute vec2 sideUV;
attribute vec2 wash;
varying vec2 vFront,vSide;
varying vec2 vWash;
varying vec3 vNormal, vPoint;
void main(){
  vFront=uv; vSide=sideUV; vWash=wash;
  vNormal=normal; vPoint=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fragmentShader = `
uniform sampler2D views;
uniform vec3 skin,brow,character;
uniform vec4 expression;
uniform float closed;
uniform bool woven;
${oilLight}
varying vec2 vFront,vSide;
varying vec2 vWash;
varying vec3 vNormal, vPoint;
void main(){
  vec3 n=angledNormal(normalize(vNormal),vPoint,vWash.y>.5?.38:.24);
  vec3 a=texture2D(views,vFront).rgb;
  vec3 b=texture2D(views,vSide).rgb;
  vec3 wool=vWash.y<-.5?vec3(.87,.7,.54):vec3(.35,.17,.11);
  vec3 paint=woven?mix(a,b,vWash.x):wool;
  vec2 p=(vPoint.xy-vec2(0.,133.))*vec2(.9,.9)+vec2(0.,111.);
  float aa=clamp(length(fwidth(p))*.5,.98,3.5);
  if (vWash.y>.5) {
    vec3 face=features(p,skin,brow,expression,character,closed,aa);
    paint=mix(skin,face,smoothstep(28.,83.,vPoint.z));
    // A little warm reflected light beneath the cap.
    paint*=mix(1.,.77,smoothstep(155.,215.,vPoint.y));
    paint*=mix(.72,1.,smoothstep(14.,32.,vPoint.y-.032*abs(p.x)));
  }
  // Break the sunlit silhouette of the knitted cap with snow.
  vec2 woolUV=vec2(111.*atan(vPoint.x,vPoint.z+.001),vPoint.y);
  vec2 fleck=scumble(woolUV,vec2(8.,4.2),length(fwidth(woolUV))*.63);
  float frost=smoothstep(.25,.67,n.y-.11*n.x)*smoothstep(.15,.41,fleck.x);
  if(vWash.y<-.5) paint=mix(paint,vec3(1.,.97,.925),frost*.86);
  vec3 key=normalize(vec3(-.72,.495,.615));
  vec3 pigment=oilFinish(paint,n,vPoint,key);
  // Cool reflected snow in the shadows, warm glints along the chapel side.
  float snow=smoothstep(.1,.87,n.x-.3*n.y);
  pigment+=vec3(.003,.008,.018)*snow;
  pigment+=vec3(.047,.027,.011)*smoothstep(.46,.97,-n.x+.37*n.y)*paint;
  gl_FragColor=vec4(pigment,1.);
}`;

// Panel z selects hair (-2), solid cloth (-1), the full study (0),
// scarf (1), neck (2) or sleeves (3). The last three use the closer study.
// The fabric studies give the wool its fibre and the braid its warm
// highlights. Each moving piece has its own grain and UV coordinates.
function fabrics(actor, views, study) {
  const textile = new T.ShaderMaterial({
    uniforms: { views: { value: views }, study: { value: study } },
    vertexShader: `attribute vec4 tint; attribute vec3 panel;
      varying vec3 vCloth, vN, vPanel, vLocal;
      void main(){
        vCloth=tint.rgb; vN=normal; vPanel=panel; vLocal=position*1000.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `uniform sampler2D views, study;
      varying vec3 vCloth, vN, vPanel, vLocal;
      ${brushwork}
      void main(){
        vec3 n=angledNormal(normalize(vN),vLocal,.35);
        vec2 plane=vec2(vLocal.x+.32*vLocal.z,vLocal.y-.2*vLocal.z);
        float px=length(fwidth(plane))*.68;
        vec2 stroke=scumble(vec2(plane.x+.46*plane.y,plane.y-.46*plane.x),vec2(48.,14.),px);
        if(vPanel.z < -1.5) {
          float backlit=smoothstep(.49,.91,vCloth.r);
          gl_FragColor=vec4(vCloth*vCloth*(.60+backlit*.79+.21*stroke.x)+vec3(.015,.008,.014),1.);
          return;
        }
        vec3 paint=texture2D(views,vPanel.xy).rgb;
        vec3 detail=texture2D(study,vPanel.xy).rgb;
        vec3 oil=mix(paint,detail,step(.5,vPanel.z));
        float t=dot(n,normalize(vec3(.25,.67,-.79)))+.16*stroke.x;
        float key=.52*smoothstep(.0,.12,t)+.48*smoothstep(.52,.67,t);
        float edge=smoothstep(.43,.86,n.y+.13*stroke.x);
        // The shawl has a broken line of reflected light along the rolled edge.
        float shawl=step(.5,vPanel.z)*(1.-step(1.5,vPanel.z));
        float sleeve=step(2.5,vPanel.z);
        float seam=shawl*smoothstep(.57,.76,vCloth.r+.19*stroke.x);
        vec3 base=mix(vCloth,oil,.83-.16*shawl-.21*sleeve);
        base=mix(base,vec3(.93,.62,.29),seam*.52);
        if(vPanel.z<-.5) base=vCloth;
        // The chin casts a warm shadow where the neck meets the hair.
        if(vPanel.z>1.5 && vPanel.z<2.5) base*=vec3(.85,.77,.81)*(.82+.18*smoothstep(-.9,-.1,n.x));
        base*=.71+.30*key+.11*max(0.,n.y)+.135*stroke.x;
        // Light grazing a ridge of cloth catches the tops of the fibres.
        float gold=smoothstep(.07,.91,n.x-.23*n.z+.18*stroke.x)*edge;
        vec3 glow=vec3(.145,.075,.018)*gold+vec3(.024,.039,.069)*edge;
        // A few clustered flecks of snow on the upward facing folds.
        vec2 ridge=vec2(plane.x-.89*plane.y,plane.y+.89*plane.x);
        vec2 ice=scumble(ridge,vec2(8.,5.6),px);
        float crust=smoothstep(.26,.96,n.y+.94*stroke.x);
        float icePaint=smoothstep(.11,.44,ice.x+.08*stroke.y);
        glow+=vec3(.23,.29,.36)*max(shawl,sleeve)*crust*icePaint;
        gl_FragColor=vec4(base*base+vec3(.008,.012,.031)+glow,1.);
      }`,
  });
  function cut(bone, project) {
    const mesh = bone.children.find((item) => item.isMesh);
    const { position, tint } = mesh.geometry.attributes;
    const panel = [];
    for (let i = 0; i < position.count; i++) {
      const [u, v, mode = 0] = project(position.getX(i), position.getY(i), position.getZ(i), tint.getY(i));
      panel.push(u / (mode > 0 ? 1254 : 2172), 1 - v / (mode > 0 ? 1254 : 724), mode);
    }
    mesh.geometry.setAttribute('panel', new T.Float32BufferAttribute(panel, 3));
    mesh.material = textile;
  }
  cut(actor.head, () => [0, 0, -2]);
  cut(actor.wrap, (x, y, z) => {
    const u = 580 + 940 * (z - x);
    return [u, 831 + 0.5 * (u - 524) + 1060 * (0.473 - y), 1];
  });
  cut(actor.braid, (x, y) => [1735 - (x - 0.19 * y) * 620, 290 - y * 742]);
  for (const tail of [actor.scarf, actor.tail]) cut(tail, (_x, y, z) => [1848 + z * 363, 409 - (y + 0.35 * z) * 268]);
  cut(actor.trunk, (x, y, z, g) => {
    if (y > 0.48 || (g > 0.48 && y > 0.4)) return [579 + (z - x) * 1002, 661 + (z - x) * 239 + (0.529 - y) * 578, 2];
    if (g > 0.43 || (y < 0.154 && y > 0.1)) return [0, 0, -1];
    return [1822 + 200 * x + 123 * z, 649 - y * 353];
  });
  for (const { arm } of actor.limbs)
    cut(arm, (x, y, z, g) =>
      y < -0.491 || (g > 0.37 && y < -0.43) ? [0, 0, -1] : [271 + 1310 * (z - x), 994 - 455 * y, 3],
    );
  cut(actor.skirt, (x, y, z) => [1828 + 139 * x + 53 * z, 494 - y * 298]);
  return textile;
}

export function winterPortrait(actor) {
  const { head } = actor;
  const portrait = sitter({ skin: '#dc9677', hair: '#693628', expression: 'thoughtful', gaze: -0.36 });
  portrait.expression.value.y = 0.26;
  portrait.character.value.z = 1;
  const woven = { value: false };
  const loader = new T.TextureLoader();
  const bust = new T.Mesh(
    headGeometry(),
    new T.ShaderMaterial({
      uniforms: { ...portrait, views: { value: null }, woven },
      vertexShader,
      fragmentShader,
    }),
  );
  bust.name = 'Chapel lane • portrait';
  bust.rotation.y = Math.PI;
  bust.scale.setScalar(0.00082);
  bust.position.z = 0.015;
  bust.userData.moves = true;
  head.add(bust);
  let textile,
    disposed = false;
  const ready = () => {
    // The face and its expression are present from the very first frame.
    // The swatches only add the knit pattern and the colours of the coat.
    if (disposed) return;
    woven.value = !!views.image;
    if (!textile && woven.value && study.image) textile = fabrics(actor, views, study);
  };
  const views = loader.load(new URL('./winter.webp', import.meta.url).href, ready);
  const study = loader.load(new URL('./face.webp', import.meta.url).href, ready);
  bust.material.uniforms.views.value = views;
  actor.root.addEventListener('dispose', () => {
    disposed = true;
    bust.material.dispose();
    textile?.dispose();
    bust.geometry.dispose();
    views.dispose();
    study.dispose();
  });
  const blink = eyelids(portrait, 101 / 241);
  return (time, lift) => {
    blink(time);
    portrait.expression.value.y = -0.21 + 0.58 * lift;
    portrait.expression.value.z = 0.12 + 0.32 * lift;
  };
}
