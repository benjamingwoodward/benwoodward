// Reads the files that art/bake.py and art/ground.py wrote and turns them into three.js geometry.
import * as T from 'three';

/** Fetch a gzipped file and unzip it in the browser. */
export async function unpack(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} answered ${r.status}`);
  return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
const json = url => fetch(url).then(r => { if (!r.ok) throw new Error(`${url} answered ${r.status}`); return r.json(); });
const unzig = v => (v >>> 1) ^ -(v & 1);              // small negative numbers were stored as small odd ones

/**
 * Corners are stored column by column as differences, which squeezes well. Per corner afterwards:
 *   position 3 floats in the node's own space
 *   normal   3 signed bytes (+1 unused)
 *   tint     color (sRGB), alpha: material number / 255
 *   sky      how much open sky it sees, tinted by what stands around it; alpha: gloss
 *   lamp     light from lamps and windows, stored as the square root (1 means 6); alpha: glow
 */
export function geometry(u8, n) {
  const { nv, ni, lo, span, off } = n, P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), C = new Uint8Array(nv * 4), S = new Uint8Array(nv * 4), L = new Uint8Array(nv * 4), I = new (nv > 65535 ? Uint32Array : Uint16Array)(ni);
  for (let c = 0; c < 3; c++) for (let i = 0, v = 0, a = off + c * nv, b = a + nv * 3; i < nv; i++) { v = (v + unzig(u8[a + i] | u8[b + i] << 8)) & 65535; P[i * 3 + c] = lo[c] + v / 65535 * span[c]; }
  // gloss, glow, normal xyz, material, color rgb, -, sky rgb, -, lamp rgb, -
  const to = [[S, 3], [L, 3], [N, 0], [N, 1], [N, 2], [C, 3], [C, 0], [C, 1], [C, 2], null, [S, 0], [S, 1], [S, 2], null, [L, 0], [L, 1], [L, 2], null], o = off + nv * 6;
  to.forEach((t, c) => { if (t) for (let i = 0, v = 0, a = o + c * nv; i < nv; i++) { v = (v + u8[a + i]) & 255; t[0][i * 4 + t[1]] = v; } });
  for (let i = 0, v = 0, a = off + nv * 24; i < ni; i++) { v += unzig(u8[a + i] | u8[a + ni + i] << 8 | u8[a + ni * 2 + i] << 16); I[i] = v; }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 4, true)); g.setAttribute('tint', new T.BufferAttribute(C, 4, true)); g.setAttribute('sky', new T.BufferAttribute(S, 4, true)); g.setAttribute('lamp', new T.BufferAttribute(L, 4, true)); g.setIndex(new T.BufferAttribute(I, 1));
  g.boundingBox = new T.Box3(new T.Vector3(...lo), new T.Vector3(lo[0] + span[0], lo[1] + span[1], lo[2] + span[2])); g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere());
  g.userData.far = n.far;                              // the first `far` corners are the big shapes; the rest is small detail
  return g;
}

/** One place: its pieces (nodes) and what the game knows about it (windows, lamps, panels, solids, spots, floors). */
export async function loadPlace(base, name) {
  const [head, u8] = await Promise.all([json(`${base}/models/${name}.json`), unpack(`${base}/models/${name}.bin`)]), nodes = {};
  for (const [id, n] of Object.entries(head.nodes)) nodes[id] = { ...n, geometry: n.nv ? geometry(u8, n) : null };
  return { ...head, name, nodes };
}

/** The ground: a mesh to draw, and a height for any point to drive on. */
export async function loadGround(base) {
  const [info, m, hz] = await Promise.all([json(`${base}/island.json`), unpack(`${base}/ground.bin`), unpack(`${base}/height.bin`)]);
  const { n, size, verts, tris, box: [lo, hi] } = info, q = new Uint16Array(m.buffer, 0, verts * 4), P = new Float32Array(verts * 3), at = (i, k) => lo[k] + q[i * 4 + k] / 65535 * (hi[k] - lo[k]);
  for (let i = 0; i < verts; i++) { P[i * 3] = at(i, 0); P[i * 3 + 1] = at(i, 2); P[i * 3 + 2] = -at(i, 1); }
  const d = new Uint16Array(hz.buffer), H = new Float32Array(n * n);
  for (let j = 0, i = 0; j < n; j++) for (let k = 0, v = 0; k < n; k++, i++) { v = (v + d[i]) & 65535; H[i] = info.hlo + v / 65535 * (info.hhi - info.hlo); }
  /** Height of the ground at browser coordinates. */
  const height = (x, z) => {
    const u = Math.min(Math.max((x + size / 2) / size * n - .5, 0), n - 1.001), v = Math.min(Math.max((size / 2 - z) / size * n - .5, 0), n - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * n + i;
    return (H[k] * (1 - f) + H[k + 1] * f) * (1 - g) + (H[k + n] * (1 - f) + H[k + n + 1] * f) * g;
  };
  const N = new Float32Array(verts * 3), e = size / n; for (let i = 0; i < verts; i++) { const x = P[i * 3], z = P[i * 3 + 2], a = height(x - e, z) - height(x + e, z), b = height(x, z - e) - height(x, z + e), l = Math.hypot(a, 2 * e, b); N[i * 3] = a / l; N[i * 3 + 1] = 2 * e / l; N[i * 3 + 2] = b / l; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setIndex(new T.BufferAttribute(new Uint32Array(m.buffer, verts * 8, tris * 3), 1)); g.computeBoundingSphere();
  return { info, geometry: g, heights: H, height };
}

/** A picture used as data: no color conversion. `info.size` meters of the island map to 0..1, north up. */
export const picture = (url, o = {}) => new T.TextureLoader().loadAsync(url).then(t => { t.colorSpace = T.NoColorSpace; t.generateMipmaps = o.mips ?? true; t.minFilter = t.generateMipmaps ? T.LinearMipmapLinearFilter : T.LinearFilter; t.anisotropy = o.aniso ?? 4; if (o.repeat) t.wrapS = t.wrapT = T.RepeatWrapping; return t; });
