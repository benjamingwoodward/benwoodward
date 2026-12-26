"""Turns the island's shape into what the browser needs: a light mesh, a height map for driving, and maps of color and material.

    python ground.py          after island.py
"""
import gzip, json, os
import numpy as np
from island import BUILD, HERE, N, SIZE, noise, sample
import island

WEB = os.environ.get('WEB') or os.path.join(HERE, 'build', 'world')
TRIANGLES = 130000                                     # was 52000 for a quarter of the land
LOW, TOP = -4.5, None                                  # the heights that the map can hold. TOP was 20, now it follows the highest point

def mesh():
    """A triangle mesh with corners where the ground bends, few where it is flat."""
    import bpy
    G = island._load(); h = G['h'].astype(float); h = np.maximum(h, -2.6); step = SIZE / N; c = (np.arange(N) + .5) * step - SIZE / 2; X, Y = np.meshgrid(c, c); keep = G['shore'] > -5.5
    idx = np.arange(N * N).reshape(N, N); a, b, d, e = idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]; ok = keep[:-1, :-1] & keep[:-1, 1:] & keep[1:, 1:] & keep[1:, :-1]; F = np.stack([a[ok], b[ok], d[ok], e[ok]], 1)
    me = bpy.data.meshes.new('g'); me.from_pydata(np.stack([X.ravel(), Y.ravel(), h.ravel()], 1).tolist(), [], F.tolist()); o = bpy.data.objects.new('g', me); bpy.context.scene.collection.objects.link(o)
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = TRIANGLES / (len(F) * 2); m.use_collapse_triangulate = True; ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); ev.calc_loop_triangles()
    V = np.empty(len(ev.vertices) * 3, 'f'); ev.vertices.foreach_get('co', V); T = np.empty(len(ev.loop_triangles) * 3, 'i'); ev.loop_triangles.foreach_get('vertices', T); V, T = V.reshape(-1, 3), T.reshape(-1, 3); used, inv = np.unique(T, return_inverse=True); return V[used], inv.reshape(-1, 3)

def _blur(a, r):
    from scipy import ndimage; return ndimage.gaussian_filter(a, r)

def write(name, arrays):
    with open(os.path.join(WEB, name), 'wb') as f: f.write(gzip.compress(b''.join(a.tobytes() for a in arrays), 9, mtime=0))      # without the time, so that the same ground gives the same file
    return os.path.getsize(os.path.join(WEB, name))

if __name__ == '__main__':
    from PIL import Image
    os.makedirs(WEB, exist_ok=True); V, T = mesh(); np.savez(os.path.join(BUILD, 'ground-mesh.npz'), V=V.astype('f4'), T=T.astype('i4')); lo, hi = V.min(0), V.max(0); q = np.round((V - lo) / (hi - lo) * 65535).astype('<u2')
    a = write('ground.bin', [np.pad(q, ((0, 0), (0, 1))).astype('<u2'), T.astype('<u4')]); G = island._load(); h = G['h']; TOP = float(np.ceil(h.max() + 1)); hq = np.round((np.clip(h, LOW, TOP) - LOW) / (TOP - LOW) * 65535).astype('<u2'); d = hq.astype(np.int32); d[:, 1:] -= hq[:, :-1].astype(np.int32); b = write('height.bin', [(d & 0xffff).astype('<u2')])   # stored as differences: packs smaller
    # material weights, four per image, at twice the grid
    M = N * 2; c = (np.arange(M) + .5) / M * SIZE - SIZE / 2; X, Y = np.meshgrid(c, c); W = np.stack([sample(w, X, Y) for w in G['W']]); W = np.clip(W, 0, 1); W /= W.sum(0) + 1e-6
    # what the ground is made of: red, green, blue = rock, dirt, asphalt in one picture and cobble, snow, sand in the other. What is left is grass.
    for name, k in (('mix-a', [7, 2, 3]), ('mix-b', [4, 5, 6])): Image.fromarray(np.round(np.moveaxis(W[k], 0, -1) * 255).astype('u1')[::-1]).save(os.path.join(WEB, f'ground-{name}.webp'), quality=88, method=6)
    # broad color: warm and cool patches, darker damp edges, paler ridges. Detail comes from the browser.
    shares = [sample(v, X, Y) for v in G['climate']]; hh = sample(h, X, Y); n1, n2, n3 = noise(X, Y, 11, 31), noise(X, Y, 3.1, 32), noise(X, Y, 28, 33); ridge = np.clip(hh - _blur(hh, 14), -1, 1)
    lin = lambda s: np.array([((int(s[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (1, 3, 5)]); C = lambda a_, b_, t: lin(a_) + (lin(b_) - lin(a_)) * t[..., None]
    t = np.clip(.5 + n1 * .42 + n2 * .16, 0, 1); col = sum(s_[..., None] * C(*island.CLIMATES[k]['color'], t) for k, s_ in zip(island.KINDS, shares)); col *= (1 + n3 * .10 + ridge * .22)[..., None]
    s = np.clip(col, 0, 1); s = np.where(s <= .0031308, s * 12.92, 1.055 * s ** (1 / 2.4) - .055); Image.fromarray(np.round(s * 255).astype('u1')[::-1]).save(os.path.join(WEB, 'ground-color.webp'), quality=84, method=6)
    shore = np.clip(sample(G['shore'], *np.meshgrid(np.linspace(-SIZE / 2, SIZE / 2, N), np.linspace(-SIZE / 2, SIZE / 2, N))) / 48 + .75, 0, 1); Image.fromarray(np.round(shore * 255).astype('u1')[::-1]).convert('RGB').save(os.path.join(WEB, 'shore.webp'), quality=92, method=6)
    line = lambda R: [[round(float(v), 3) for v in (r[0], -r[1], r[2], r[3])] for r in R]
    data = dict(size=SIZE, n=N, lo=[float(lo[0]), float(lo[2]), float(-hi[1])], hi=[float(hi[0]), float(hi[2]), float(-lo[1])], box=[lo.tolist(), hi.tolist()], verts=len(V), tris=len(T), hlo=LOW, hhi=TOP, length=island.LENGTH, road=line(island.road), surface=[[float(s_), k] for s_, k in zip(island._at, [r[4] for r in island.ROAD])],
                lanes={k: dict(line=line(v[0]), kind=island.LANES[k][0][4]) for k, v in island.lanes.items()}, stream=line(island.stream), coast=[[round(float(x), 2), round(float(-y), 2)] for x, y in island.spline(island.COAST, 1.0, True)[0]], places={k: dict(at=[p['at'][0], -p['at'][1]], turn=p['rz'], w=p['w'], d=p['d'], h=p['h'], season=p['season']) for k, p in island.PLACES.items()},
                regions=[dict(id=r['id'], at=[r['at'][0], -r['at'][1]], h=r['h'], climate=r.get('climate'), season=island.CLIMATES[r.get('climate', 'spring')]['season'], ring=round(island.near(*r['ring'])[0], 1)) for r in island.REGIONS], lakes=[dict(id=w['id'], at=[w['at'][0], -w['at'][1]], rx=w['rx'], ry=w['ry'], turn=w.get('rz', 0), h=w['h'], frozen=bool(w.get('frozen'))) for w in island.LAKES],
                discoveries=[dict(id=d['id'], at=[d['at'][0], -d['at'][1]]) for d in island.L.get('discoveries', [])], start=[island.L['start'][0], -island.L['start'][1]], summit=[island.L['summit'][0], -island.L['summit'][1]], opening=island.L.get('opening'))
    data['stamp'] = island.STAMP
    json.dump(data, open(os.path.join(WEB, 'island.json'), 'w'), separators=(',', ':')); print(f'ground mesh {len(T)} triangles, {a // 1024} KB; heights {b // 1024} KB;', ', '.join(f'{f} {os.path.getsize(os.path.join(WEB, f)) // 1024} KB' for f in ('ground-mix-a.webp', 'ground-mix-b.webp', 'ground-color.webp', 'shore.webp', 'island.json')))
