"""How the rock of the island is made. rock.py says where it stands; way.py and top.py borrow from here too.

Granite on the coast of Finland lies in thick sheets, one on top of the other. The ice rounded their upper edges, and frost
broke them along straight cracks. So a cliff is built here the way it grew: a few beds of rock run through the whole hill,
every bed breaks into long blocks, and the big cracks go through several beds. A block is a convex body with flat sides.
Blender joins all of them into one clean body, the road and the places are cut out of it, and snow or turf settles on top.
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0])
from parts import *
import island
from island import PLACES, SIZE, sample, smooth
from mathutils.geometry import delaunay_2d_cdt
from scipy import ndimage
from scipy.spatial import cKDTree

STEP = SIZE / island.N                                 # the island's own grid
AXIS = (np.arange(island.N) + .5) * STEP - SIZE / 2
X, Y = np.meshgrid(AXIS, AXIS)
G = island._load(); LAND = G['h'].astype(float); SPRING, SUMMER, AUTUMN, WINTER = G['season']
_gy, _gx = np.gradient(ndimage.gaussian_filter(LAND, 1.2), STEP); STEEP = np.hypot(_gx, _gy)
def land(x, y): return sample(LAND, x, y)
def unit(v): v = np.asarray(v, float); return v / (np.linalg.norm(v) + 1e-12)
def heading(a, lean=0): a, l = math.radians(a), math.radians(lean); return np.array([math.cos(a) * math.cos(l), math.sin(a) * math.cos(l), math.sin(l)])      # compass angle (0 east, 90 north) and how far it points up


# ---------- convex bodies ----------
class Body:
    """What is left of space after cutting along planes. A plane is (outward normal, a point on it)."""
    def __init__(self, middle, planes, **facts):
        self.middle, self.planes = np.asarray(middle, float), [(unit(n), np.asarray(p, float)) for n, p in planes]; self.__dict__.update(facts)

    def cut(self, n, p): self.planes.append((unit(n), np.asarray(p, float))); return self

    def mesh(self, reach=14):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2 * reach); bmesh.ops.translate(bm, verts=bm.verts, vec=self.middle)
        for n, p in self.planes:
            r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=p, plane_no=n, clear_outer=True, dist=1e-5); rim = [e for e in r['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]
            if rim: bmesh.ops.contextual_create(bm, geom=rim)
        if len(bm.faces) < 4: bm.free(); return None
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.004); bmesh.ops.dissolve_degenerate(bm, dist=.004, edges=bm.edges); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if len(bm.faces) < 4 or any(not e.is_manifold for e in bm.edges): bm.free(); return None
        me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); return me

    def corners(self):
        me = self.mesh()
        if me is None: return np.zeros((0, 3))
        V = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', V); bpy.data.meshes.remove(me); return V.reshape(-1, 3).astype(float)


def join(bodies, cuts=()):
    """All bodies as one, without the parts inside each other, minus the cuts. Returns corners and faces (lists of corner numbers)."""
    def crowd(items):
        c = bpy.data.collections.new('c')
        for b in items:
            me = b.mesh() if isinstance(b, Body) else b
            if me: c.objects.link(bpy.data.objects.new('b', me))
        return c
    A, B = crowd(bodies), crowd(cuts); first = A.objects[0]; A.objects.unlink(first); SCENE.collection.objects.link(first)
    for operation, c in (('UNION', A), ('DIFFERENCE', B)):
        if len(c.objects): m = first.modifiers.new('j', 'BOOLEAN'); m.operation, m.operand_type, m.collection, m.solver = operation, 'COLLECTION', c, 'MANIFOLD'
    me = first.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); V = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', V); F = [list(p.vertices) for p in me.polygons]
    for c in (A, B):
        for o in list(c.objects): bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.collections.remove(c)
    bpy.data.objects.remove(first, do_unlink=True); return V.reshape(-1, 3).astype(float), F


# ---------- from faces to triangles ----------
def newell(P): Q = np.roll(P, -1, 0); return np.array([((P[:, 1] - Q[:, 1]) * (P[:, 2] + Q[:, 2])).sum(), ((P[:, 2] - Q[:, 2]) * (P[:, 0] + Q[:, 0])).sum(), ((P[:, 0] - Q[:, 0]) * (P[:, 1] + Q[:, 1])).sum()]) / 2      # normal times area

def triangulate(V, F, fine=1.2, keep=None):
    """Cuts every face into triangles of about `fine` meters, because light is stored at the corners. keep(P) says which points can be seen: triangles without one are left out.
    Returns corners, triangles, and for every triangle the number of its face."""
    V = list(map(tuple, V)); parts, T, of = {}, [], []
    def side(a, b):
        """The points between two corners. Neighbors share them, so there are no gaps."""
        k = (min(a, b), max(a, b))
        if k not in parts:
            p, q = np.array(V[k[0]]), np.array(V[k[1]]); n = max(1, round(np.linalg.norm(q - p) / fine)); parts[k] = list(range(len(V), len(V) + n - 1)); V.extend(tuple(p + (q - p) * i / n) for i in range(1, n))
        return parts[k] if a < b else parts[k][::-1]
    for f, loop in enumerate(F):
        P = np.array([V[i] for i in loop]); N = newell(P); area = np.linalg.norm(N)
        if area < 4e-4 or keep is not None and not keep(np.vstack([P, P.mean(0), P * .5 + P.mean(0) * .5])).any() and area < 30: continue
        n = N / area; ring = [j for a, b in zip(loop, loop[1:] + loop[:1]) for j in [a] + side(a, b)]; u = unit(np.cross([0, 0, 1.], n) if abs(n[2]) < .95 else [1, 0, 0.]); u = unit(u - n * (u @ n)); w = np.cross(n, u); R = np.array([V[i] for i in ring]); o = R[0]; flat = np.stack([(R - o) @ u, (R - o) @ w], 1); inner = np.zeros((0, 2))
        if area > fine * fine * 1.2:                   # points inside a large face, like a honeycomb
            lo, hi = flat.min(0), flat.max(0); g = [(x + (j % 2) * fine / 2, y) for j, y in enumerate(np.arange(lo[1] + fine * .45, hi[1], fine * .87)) for x in np.arange(lo[0] + fine * .3, hi[0], fine)]
            if g:
                g = np.array(g); a, b = flat, np.roll(flat, -1, 0); d = b - a; t = np.clip(((g[:, None] - a) * d).sum(-1) / ((d * d).sum(-1) + 1e-12), 0, 1); far = np.hypot(*np.moveaxis(g[:, None] - a - t[..., None] * d, -1, 0)).min(1); up = (a[:, 1] > g[:, None, 1]) != (b[:, 1] > g[:, None, 1]); cross = up & (g[:, None, 0] < d[:, 0] * (g[:, None, 1] - a[:, 1]) / np.where(np.abs(d[:, 1]) < 1e-12, 1e-12, d[:, 1]) + a[:, 0]); inner = g[(far > fine * .42) & (cross.sum(1) % 2 == 1)]
        first = len(V); V.extend(tuple(o + u * x + w * y) for x, y in inner); number = ring + list(range(first, len(V)))
        pts, _, tris, source, _, _ = delaunay_2d_cdt([Vector(p) for p in np.vstack([flat, inner])], [], [list(range(len(ring)))], 1, 1e-6)
        for t in tris:
            if any(not source[i] for i in t): continue
            t = [number[source[i][0]] for i in t]; a, b, c = (np.array(V[i]) for i in t); q = np.cross(b - a, c - a)
            if np.linalg.norm(q) < 1e-6: continue
            T.append(t if q @ n > 0 else t[::-1]); of.append(f)
    V, T, of = np.array(V), np.array(T, int).reshape(-1, 3), np.array(of, int)
    if keep is not None and len(T): c = V[T]; ok = keep(c.reshape(-1, 3)).reshape(-1, 3).any(1) | keep(c.mean(1)); T, of = T[ok], of[ok]
    return V, T, of

def smooth_normals(V, T, crisp=36):
    """One normal per corner. Triangles that meet at less than `crisp` degrees are smoothed together, sharper edges stay edges."""
    n = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); size = np.linalg.norm(n, axis=1) + 1e-12; one = n / size[:, None]; corner = T.ravel(); face = np.repeat(np.arange(len(T)), 3); order = np.argsort(corner, kind='stable')
    start = np.r_[0, np.flatnonzero(np.diff(corner[order])) + 1]; count = np.diff(np.r_[start, len(corner)]); out = np.zeros((len(corner), 3)); limit = math.cos(math.radians(crisp))
    for m in np.unique(count):                         # all corners shared by m triangles at once
        i = order[start[count == m][:, None] + np.arange(m)]; f = face[i]; same = np.einsum('aik,ajk->aij', one[f], one[f]) > limit; out[i] = np.einsum('aij,ajk->aik', same * size[f][:, None, :], one[f])
    return out / (np.linalg.norm(out, axis=1)[:, None] + 1e-12)

def lay(k, P, N, C, m='stone', gloss=0., glow=0.):
    """Triangles straight into the kit, in island coordinates. P, N, C: one row per corner."""
    u = k.cur; full = lambda v, t='f': np.full(len(P), v, t)
    for name, v in zip(('P', 'N', 'C', 'gloss', 'glow', 'mat', 'small'), (P.astype('f'), N.astype('f'), np.clip(C, 0, 1).astype('f'), full(gloss), full(glow), full(MATERIALS[m], 'u1'), full(k.is_small, '?'))): getattr(u, name).append(v)

def in_sight(P): return P[:, 2] > np.maximum(land(P[:, 0], P[:, 1]) - .12, -.9)       # not under the ground, not deep under water


# ---------- where rock may not be ----------
def corridor(line, margin, every=5, top=30, below=.3):
    """The open space above a road, as bodies to cut away. line: rows of x, y, z, half width, half a meter apart."""
    out = []
    for i in range(0, len(line) - 1, every):
        a, b = line[i], line[min(i + every, len(line) - 1)]; d = unit(b[:2] - a[:2]); s = np.array([d[1], -d[0]]); m = (a + b) / 2; w = max(a[3], b[3]) + margin; z = min(a[2], b[2]) - below; at = np.r_[m[:2], z + 1]
        out.append(Body(at, [(np.r_[s, 0], np.r_[m[:2] + s * w, z]), (np.r_[-s, 0], np.r_[m[:2] - s * w, z]), (np.r_[d, 0], np.r_[b[:2] + d * .5, z]), (np.r_[-d, 0], np.r_[a[:2] - d * .5, z]), ((0, 0, -1), at - (0, 0, 1)), ((0, 0, 1), at + (0, 0, top))]))
    return out

def room(x0, x1, y0, y1, z0, z1, rz=0, at=(0, 0)):
    """A box that belongs to somebody else."""
    t = math.radians(rz); u, v = np.array([math.cos(t), math.sin(t), 0]), np.array([-math.sin(t), math.cos(t), 0]); o = np.array([at[0], at[1], 0.]); p = lambda x, y, z: o + u * x + v * y + (0, 0, z)
    return Body(p((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), [(u, p(x1, y0, z0)), (-u, p(x0, y0, z0)), (v, p(x0, y1, z0)), (-v, p(x0, y0, z0)), ((0, 0, 1), p(x0, y0, z1)), ((0, 0, -1), p(x0, y0, z0))])

def place_room(name, grow=.05, top=30, below=.25): p = PLACES[name]; w, d = p['w'] / 2 + grow, p['d'] / 2 + grow; return room(-w, w, -d, d, p['h'] - below, p['h'] + top, p['rz'], p['at'])


# ---------- blocks ----------
def block(front, n, z0, z1, depth, left, right, rng, lean=5., tilt=(0, 0), edge=.28, wear=0., slice_=0.):
    """One block of a bed. front: its two lower corners in plan, seen from outside from left to right; n: which way it faces. left, right: the cracks beside it, as (normal, point).
    tilt: how the bed rises toward x and y. edge: how much of its rims broke off. wear: how much the ice rounded its top. slice_: how much is missing at one end of its face."""
    a, b = (np.r_[p, z0] for p in front); m = (a + b) / 2; n3 = np.r_[n, 0.]; face = unit(np.r_[n * math.cos(math.radians(lean)), math.sin(math.radians(lean))]); top = unit((-tilt[0], -tilt[1], 1)); q = m + (0, 0, z1 - z0); wide = np.linalg.norm(b - a); along = unit(b - a)
    P = [(face, m), (-n3, m - n3 * depth), (top, q), ((0, 0, -1), m - (0, 0, .5)), left, right]; rim = m + (0, 0, z1 - z0) - n3 * (z1 - z0) * math.tan(math.radians(lean))      # middle of the upper front edge
    P.append((unit(face * rng.uniform(.8, 1.15) + top), rim - face * edge * rng.uniform(.5, 1.1)))
    if wear: P.append((unit(face * .42 + top), rim - n3 * wear * rng.uniform(.8, 1.3) - top * wear * .12)); P.append((unit(-n3 * .5 + top), q - n3 * depth * .42))
    for s, p in ((-1, a), (1, b)): P.append((unit(n3 * rng.uniform(.7, 1.3) + along * s + (0, 0, rng.uniform(-.05, .25))), p - along * s * edge * rng.uniform(.2, 1.) + (0, 0, z1 - z0) * np.array(1.) * 0)); P.append((unit(along * s + top * rng.uniform(.9, 1.5)), rim + along * s * wide / 2 - along * s * edge * rng.uniform(.3, .9)))
    if slice_: s = rng.choice([-1, 1]); y = math.radians(rng.uniform(13, 24)) * s; t = unit(np.r_[n * math.cos(y) + along[:2] * math.sin(y), math.tan(math.radians(lean + rng.uniform(-3, 7)))]); P.append((t, m + along * s * wide * rng.uniform(-.12, .16)))
    return Body(m + (0, 0, (z1 - z0) / 2) - n3 * depth / 2, P, front=(a, b), n=n3, z1=z1, top=(top, q), depth=depth, wide=wide)
