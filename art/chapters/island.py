"""The island for its designers, worked out from a layout: where everything is, how high the ground is, what it is made of.

    python island.py          works the ground out again (about 20 seconds) and writes build/island.npz and build/ground-mesh.npz

Import it from a place:   from island import ground, road_at, lane_at, region, found, LENGTH
Plan coordinates are meters: x east, y north, z up. The map covers -160..160. The layout is ../layout.json, or what the variable LAYOUT names.

    ground(x, y)                 height of the ground
    road_at(s, side=0)           the main road s meters after the start: x, y, height, turn. The turn makes +y point along the road. side > 0 is the driver's right, side < 0 the left
    lane_at('track', s, side)    the same for a side road. lane_length('track')
    near(x, y)                   (s, distance): the closest point of the main road
    region('harbor')             at, rz, w, d, h, climate, ring, pads as in the layout. ring_s('harbor'): where its ring lies on the road
    found('campfire')            at of a discovery
    from_road(x, y)              meters from the edge of the main road, negative on it.   from_shore(x, y): meters from the water, negative in it
    old('shed')                  where a place of the first island stood: at, rz, h
"""
import json, math, os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); BUILD = os.path.join(HERE, 'build'); sys.path.append(os.path.join(HERE, '..'))
LAYOUT = os.environ.get('LAYOUT', os.path.join(HERE, '..', 'layout.json')); SIZE, N = 320., 640
import lay
from lay import blur, mix, noise, smooth, spline

L = lay.expand(json.load(open(LAYOUT)))
_nums = lambda P: [(p[0], p[1], p[2], p[3] if len(p) > 3 else 2.6) for p in P]
road, road_s = spline(_nums(L['road'])); road[:, 2] = blur(road[:, 2], 9); LENGTH = float(road_s[-1])
lanes = {k: spline(_nums(v)) for k, v in L.get('lanes', {}).items()}
for _r, _ in lanes.values(): _r[:, 2] = blur(_r[:, 2], 7)
_kind = [p[4] if len(p) > 4 else 'asphalt' for p in L['road']]; _at = [float(road_s[np.argmin(np.hypot(road[:, 0] - p[0], road[:, 1] - p[1]))]) for p in L['road']]
def road_surface(s): return _kind[max([i for i, v in enumerate(_at) if v <= s + 1e-6] or [0])]
def lane_surface(name): return next((p[4] for p in L['lanes'][name] if len(p) > 4), 'dirt')

def _on(R, s, side):
    i = np.clip(s / .5, 0, len(R) - 1.001); j = int(i); f = i - j; p = R[j] * (1 - f) + R[j + 1] * f; a, b = R[max(j - 2, 0)], R[min(j + 3, len(R) - 1)]; t = math.atan2(b[1] - a[1], b[0] - a[0])
    return float(p[0] + math.sin(t) * side), float(p[1] - math.cos(t) * side), float(p[2]), math.degrees(t) - 90
def road_at(s, side=0): return _on(road, s, side)
def lane_at(name, s, side=0): return _on(lanes[name][0], s, side)
def lane_length(name): return float(lanes[name][1][-1])
def near(x, y): d = np.hypot(road[:, 0] - x, road[:, 1] - y); i = int(np.argmin(d)); return float(road_s[i]), float(d[i])
def region(id): return next(r for r in L['regions'] if r['id'] == id)
def ring_s(id): return near(*region(id)['ring'])[0]
def found(id): return next(f for f in L['discoveries'] if f['id'] == id)['at']
_OLD = json.load(open(os.path.join(HERE, '..', 'old.json')))
def old(name): return _OLD[name]

def build():
    I = lay.Island(LAYOUT); C = I.color(); light = np.clip(.84 + (-I.gx * .6 + I.gy * .5) * .5, .4, 1.3); C = np.where((I.shore > 0)[..., None], C / light[..., None], C); os.makedirs(BUILD, exist_ok=True)
    np.savez(os.path.join(BUILD, 'island.npz'), h=I.h.astype('f4'), shore=I.shore.astype('f4'), edge=np.asarray(I.from_road, 'f4'), color=np.clip(C, 0, 255).astype('u1'))
    import bpy
    q = 2; h = np.maximum(I.h, -2.6); keep = I.shore > -5.5; step = SIZE / N; c = (np.arange(N) + .5) * step - SIZE / 2; X, Y = np.meshgrid(c, c); idx = np.arange(N * N).reshape(N, N); a, b, d, e = idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]; ok = keep[:-1, :-1] & keep[:-1, 1:] & keep[1:, 1:] & keep[1:, :-1]; F = np.stack([a[ok], b[ok], d[ok], e[ok]], 1)
    me = bpy.data.meshes.new('g'); me.from_pydata(np.stack([X.ravel(), Y.ravel(), h.ravel()], 1).tolist(), [], F.tolist()); o = bpy.data.objects.new('g', me); bpy.context.scene.collection.objects.link(o)
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, 90000 / (len(F) * 2)); m.use_collapse_triangulate = True; ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); ev.calc_loop_triangles()
    V = np.empty(len(ev.vertices) * 3, 'f'); ev.vertices.foreach_get('co', V); T = np.empty(len(ev.loop_triangles) * 3, 'i'); ev.loop_triangles.foreach_get('vertices', T); V, T = V.reshape(-1, 3), T.reshape(-1, 3); used, inv = np.unique(T, return_inverse=True)
    np.savez(os.path.join(BUILD, 'ground-mesh.npz'), V=V[used].astype('f4'), T=inv.reshape(-1, 3).astype('i4')); print(f'road {LENGTH:.0f} m, highest {I.h.max():.1f} m, land {(I.shore > 0).mean() * SIZE * SIZE:.0f} m2, mesh {len(T)} triangles')

_grid = {}
def _load():
    if not _grid: _grid.update(np.load(os.path.join(BUILD, 'island.npz')))
    return _grid
def sample(a, x, y):
    """Read a grid at plan points, smoothly."""
    u, v = np.clip((np.asarray(x, float) + SIZE / 2) / SIZE * N - .5, 0, N - 1.001), np.clip((np.asarray(y, float) + SIZE / 2) / SIZE * N - .5, 0, N - 1.001); i, j = u.astype(int), v.astype(int); f, g = u - i, v - j
    return (a[j, i] * (1 - f) + a[j, i + 1] * f) * (1 - g) + (a[j + 1, i] * (1 - f) + a[j + 1, i + 1] * f) * g
def _read(k, x, y): v = sample(_load()[k], x, y); return float(v) if np.ndim(v) == 0 else v
def ground(x, y): return _read('h', x, y)
def from_shore(x, y): return _read('shore', x, y)
def from_road(x, y): return _read('edge', x, y)

if __name__ == '__main__': build()
