"""How the rock of the island is made. rock.py says where it stands; way.py and top.py borrow from here too.

Granite on the coast of Finland lies in thick sheets, one on top of the other. The ice rounded their upper edges, and frost
broke them along straight cracks. So a cliff is built here the way it grew: a few beds of rock run through the whole hill,
every bed breaks into long blocks, and the big cracks go through several beds. A block is a convex body with flat sides.
Blender joins all of them into one clean body, the road and the places are cut out of it, and snow or turf settles on top.
"""
import json, os, sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0])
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

    def trim(self, n, p, soft=.3):
        """Gives a block a new flat side, or a new flat top, with a worn edge. What lies on it ends there too."""
        n, p = unit(n), np.asarray(p, float); self.cut(n, p)
        if n[2] > .9: self.top = (n, p); return self
        if n[2] < -.9 or not hasattr(self, 'top'): return self
        up, m = (np.asarray(v, float) for v in self.top); q = np.r_[p[:2], m[2] - (p - m)[:2] @ up[:2] / up[2]]; w = unit(n * .6 + up); self.cut(w, q - n * soft); self.trims = getattr(self, 'trims', []) + [(n, p, w, q - n * soft)]; return self

    def mesh(self):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2 * getattr(self, 'reach', 14)); bmesh.ops.translate(bm, verts=bm.verts, vec=self.middle)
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
    A, B = crowd(bodies), crowd(cuts)
    if not len(A.objects): return np.zeros((0, 3)), []
    first = A.objects[0]; A.objects.unlink(first); SCENE.collection.objects.link(first)
    for operation, c in (('UNION', A), ('DIFFERENCE', B)):
        if len(c.objects): m = first.modifiers.new('j', 'BOOLEAN'); m.operation, m.operand_type, m.collection, m.solver = operation, 'COLLECTION', c, 'MANIFOLD'
    me = first.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); V = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', V); F = [list(p.vertices) for p in me.polygons]
    for c in (A, B):
        for o in list(c.objects): bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.collections.remove(c)
    bpy.data.objects.remove(first, do_unlink=True); return V.reshape(-1, 3).astype(float), F


# ---------- from faces to triangles ----------
def newell(P): Q = np.roll(P, -1, 0); return np.array([((P[:, 1] - Q[:, 1]) * (P[:, 2] + Q[:, 2])).sum(), ((P[:, 2] - Q[:, 2]) * (P[:, 0] + Q[:, 0])).sum(), ((P[:, 0] - Q[:, 0]) * (P[:, 1] + Q[:, 1])).sum()]) / 2      # normal times area

def triangulate(V, F, fine=1.0, keep=None):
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
    V, T, of = np.array(V, float).reshape(-1, 3), np.array(T, int).reshape(-1, 3), np.array(of, int)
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

def strike(bodies, o, d):
    """How far a ray from o along d gets before it meets one of the bodies, or None."""
    o, d, found = np.asarray(o, float), unit(d), []
    for b in bodies:
        near, far = 0., 60.
        for n, p in b.planes:
            f, g = n @ d, n @ (p - o)
            if abs(f) < 1e-9: near = near if g > 0 else 99.
            elif f < 0: near = max(near, g / f)
            else: far = min(far, g / f)
        if near < far: found.append(near)
    return min(found, default=None)

class Heights:
    """How high the finished rock is at a plan point. None where there is none. Without corners and triangles: the rock that rock.py built last."""
    def __init__(self, V=None, T=None):
        import trimesh; from trimesh.ray.ray_pyembree import RayMeshIntersector
        if V is None: V = np.load(os.path.join(BUILD, 'rock.npz'))['static/P'].astype(float); T = np.arange(len(V)).reshape(-1, 3)
        self.mesh = trimesh.Trimesh(V, T, process=False); self.ray = RayMeshIntersector(self.mesh)
    def __call__(self, x, y): p, _, _ = self.ray.intersects_location([[x, y, 60.]], [[0, 0, -1.]], multiple_hits=False); return float(p[0, 2]) if len(p) else None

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


def cave(o, turn, wide, high, deep):
    """An opening with a rounded top. o: the middle of its doorstep, turn: the way one looks when coming out."""
    o = np.asarray(o, float); f, s, up = heading(turn), heading(turn + 90), np.array([0, 0, 1.]); P = [(up, o + up * high), (-up, o), (-f, o - f * deep), (f, o + f * 4)]
    for r in (-1, 1): P += [(s * r + f * .10, o + s * r * wide / 2), (s * r + up * .55, o + s * r * wide * .46 + up * high * .66), (s * r * .5 + up, o + s * r * wide * .24 + up * high * .95)]
    return Body(o - f * deep / 2 + up * high / 2, P)


# ---------- beds, cracks and blocks ----------
SHEETS = (3.3, 1.3, 2.5, 1.0, 3.7, 1.7)                # thick and thin sheets of rock in turn
RISE = (.050, -.095)                                   # they climb toward the south-east, up to the summit, and break off there
UP, _beds = unit((-RISE[0], -RISE[1], 1)), np.cumsum([-16.] + [SHEETS[i % len(SHEETS)] for i in range(24)])
def bed(i, x, y): return _beds[i] + RISE[0] * x + RISE[1] * y

def meet(a, b, z):
    """Where two upright cracks cross at height z. A crack is (normal, point)."""
    (n, p), (m, q) = a, b; x = np.linalg.solve(np.array([n[:2], m[:2]]), [n @ p - n[2] * z, m @ q - m[2] * z]); return np.array([x[0], x[1], z])

class Cliff:
    """A stretch of steep ground, turned into rock. The beds run through all of it, and two sets of upright cracks cut them into blocks. One set looks to the left
    of the way down and one to the right. So a cliff is a row of corners, each with one side in the light and one in the shade, and a crack goes through many beds.
    path: plan points along the middle of the slope, with the way down on the right hand side. gaps: shortest and longest distance between two cracks of each set.
    turn: how far each set looks away from the way down, in degrees. lean: how far faces lean back. ends: how far the rock goes on where the path stops."""
    def __init__(self, path, rng, gaps=((5, 10), (4, 9)), turn=(38, -52), wobble=8, lean=(1, 11), reach=8, ends=1.5):
        p, _ = island.spline(np.array(path, float), .25); t = np.stack([ndimage.gaussian_filter1d(np.gradient(p[:, i]), 5, mode='nearest') for i in (0, 1)], 1); t /= np.linalg.norm(t, axis=1)[:, None]; self.p, self.t, self.n, self.length, self.reach, self.ends = p, t, np.stack([t[:, 1], -t[:, 0]], 1), (len(p) - 1) * .25, reach, ends
        o = np.arange(-reach, reach + .05, .1); mid = len(o) // 2; H = land(p[:, :1] + self.n[:, :1] * o, p[:, 1:] + self.n[:, 1:] * o); self.rim, self.foot = np.zeros(len(p)), np.zeros(len(p))
        for i, h in enumerate(H):                      # walk from the middle of the slope up to where it gets flat, and down
            def walk(step):
                j, flat = mid, 0
                while 0 < j < len(o) - 1 and flat < 5: j += step; flat = flat + 1 if (h[j] - h[min(max(j + step, 0), len(o) - 1)]) * step < .035 else 0
                return j - step * min(flat, 4)
            self.rim[i], self.foot[i] = h[walk(-1)], h[walk(1)]
        self.cracks = []
        for (lo, hi), a in zip(gaps, turn):
            s, C = -rng.uniform(7, 10), []
            while s < self.length + 10:
                i = self.at(s); over = s - np.clip(s, 0, self.length); w = math.degrees(math.atan2(self.n[i, 1], self.n[i, 0])) + a + float(np.clip(rng.normal(), -2, 2)) * wobble; at = np.r_[self.p[i] + self.t[i] * over, (self.rim[i] + self.foot[i]) / 2]
                for k in range(9):                     # where the hill bends, a crack turns until it stays clear of the one before
                    n = heading(w)
                    if not C: break
                    m, q = C[-1]; m = unit(m * (1, 1, 0)); side = 1 if m[:2] @ self.t[i] > 0 else -1; d = np.array([-n[1], n[0], 0]) * (reach + 1)
                    if min((at + d - q) @ m, (at - d - q) @ m, key=lambda v: v * side) * side > 1.5: break
                    before = math.degrees(math.atan2(m[1], m[0])); w = before + ((w - before + 180) % 360 - 180) * .7
                C.append((heading(w, rng.uniform(*lean)), at)); s += rng.uniform(lo, hi)
            self.cracks.append(C)

    def at(self, s): return min(max(int(round(s * 4)), 0), len(self.p) - 1)

    def blocks(self, rng, crest=lambda x, y: 0., fill=.16, gone=.10, over=.06, worn=.8, shift=.36, open_=.5, broken=.3, tall=.35):
        """Fills the slope. crest(x, y): how high rock stands above the rim there, or how far below it if it is negative. fill: how much of a bed the ground must reach before there is rock. gone: share of corners that fell off. over: share that sticks out.
        worn: how far the ice rounded the top. shift: how far one bed stands out over the next. open_: share of cracks that gape. broken: share of corners with a big break. tall: share of blocks that go through two beds."""
        A, B = self.cracks; have, low = {}, {}
        for i in range(len(A) - 1):
            for k in range(len(B) - 1):
                C = np.array([meet(A[a], B[b], A[a][1][2]) for a, b in ((i + 1, k), (i, k), (i, k + 1), (i + 1, k + 1))])[:, :2]; c = C.mean(0); e = np.roll(C, -1, 0) - C; turn = e[:, 0] * np.roll(e, -1, 0)[:, 1] - e[:, 1] * np.roll(e, -1, 0)[:, 0]
                if not ((turn > .5).all() or (turn < -.5).all()): continue
                q = int(np.argmin(np.hypot(*(self.p - c).T))); out, along = (c - self.p[q]) @ self.n[q], (c - self.p[q]) @ self.t[q]
                if abs(out) > self.reach or abs(along) > self.ends: continue
                u, v = (m.ravel()[:, None] for m in np.meshgrid(np.linspace(0, 1, 7), np.linspace(0, 1, 7))); g = land(*((C[0] * (1 - u) + C[1] * u) * (1 - v) + (C[3] * (1 - u) + C[2] * u) * v).T); high, more = np.quantile(g, .92), crest(*c)
                if high - g.min() < 1 and more < .4: continue
                for j in range(1, len(_beds) - 1):
                    z0, z1 = bed(j - 1, *c), bed(j, *c)
                    if z1 < g.min() + .2: continue
                    goal = max(high, self.rim[q] + more) if more > .12 else min(high, self.rim[q] + more) if more < 0 else high; top = min(z1, self.rim[q] + (more if more < 0 else max(more, .12)))
                    if z0 + (.2 if more > .12 else fill) * (z1 - z0) > goal or top - z0 < .5: break
                    if have.get((i, k, j - 1)) and rng.random() < tall: z0 = have.pop((i, k, j - 1))[0]
                    have[i, k, j] = (z0, top, top < z1 - .01)
                low[i, k] = g.min() - .6
        for (i, k, j) in list(have):                   # some corners are missing
            if (i, k, j + 1) not in have and (i, k, j - 1) in have and (i + 1, k, j) not in have and (i, k - 1, j) not in have and rng.random() < gone: del have[i, k, j]
        slip, gape, out = {}, {}, []; pick = lambda d, key, v: d.setdefault(key, v)
        def back(x, y, e=.4):
            """Which way the smooth back of the rock points here. Several blocks share it, so the cracks run through one long curve."""
            g = np.array([crest(x + e, y) - crest(x - e, y), crest(x, y + e) - crest(x, y - e)]) / (2 * e); w = np.hypot(*g); return unit(np.r_[-g * min(1, .42 / (w + 1e-9)), 1])
        for (i, k, j), (z0, z1, cut) in sorted(have.items()):
            m = np.mean([meet(A[a], B[b], z1) for a, b in ((i, k), (i + 1, k), (i, k + 1), (i + 1, k + 1))], 0); crag = (i, k, j + 1) not in have and (i, k, j + 2) not in have; up = unit((back(*m[:2]) if cut else UP) + (rng.normal(0, .035, 3) * (1, 1, 0) if crag else 0)); below = any((i, k, j - n) in have for n in (1, 2)); hang = rng.uniform(.3, .75) if below and rng.random() < over else 0; S = []
            for own, which, sign, cell in ((A, i + 1, 1, (i + 1, k)), (B, k, 1, (i, k - 1)), (A, i, -1, (i - 1, k)), (B, k + 1, -1, (i, k + 1))):
                name = (own is A, which); n, at = own[which]; at = at + n * pick(slip, (name, j), rng.uniform(-shift, shift)); other = have.get((*cell, j)) or have.get((*cell, j + 1)); free = other is None or other[1] < z1 - .5
                S.append(((n * sign, at + n * sign * (hang if free else .02)), free, name))
            P = [s[0] for s in S] + [(up, m), ((0, 0, -1), (*m[:2], z0 - .03 if below else min(low[i, k], z0 - .1)))]; corner = [meet(S[a][0], S[b][0], z1) for a, b in ((0, 1), (1, 2), (2, 3), (3, 0))]; edge = [(corner[q - 1] + corner[q]) / 2 for q in range(4)]; soft = [[] for _ in S]
            for q, ((n, _), free, name) in enumerate(S):
                if not free: continue
                flat = unit(n * (1, 1, 0))
                if crag and worn: soft[q] = [(unit(flat * .30 + up), edge[q] - flat * worn * rng.uniform(.9, 1.5)), (unit(flat * .85 + up), edge[q] - flat * worn * rng.uniform(.30, .5))]
                else: soft[q] = [(unit(flat + up * rng.uniform(.7, 1.3)), edge[q] - flat * rng.uniform(.10, .26))]
                P += soft[q]
                for r, c in (((q + 1) % 4, corner[q]), ((q - 1) % 4, corner[q - 1])):
                    if not S[r][1] and pick(gape, S[r][2], rng.random() < open_): P.append((flat + unit(S[r][0][0] * (1, 1, 0)), c - flat * .18))
            for a, b in ((0, 1), (1, 2), (3, 0)):
                if S[a][1] and S[b][1]:
                    c, d = corner[a], unit(unit(S[a][0][0] * (1, 1, 0)) + unit(S[b][0][0] * (1, 1, 0))); P.append((d + (0, 0, .08), c - d * rng.uniform(.08, .3)))
                    if rng.random() < broken: P.append((d + S[a][0][0] * rng.uniform(-.5, .5) + (0, 0, rng.uniform(.25, 1.1)), c - d * rng.uniform(.6, 1.6) - (0, 0, (z1 - z0) * rng.uniform(0, .4))))
            out.append(Body(m - (0, 0, (z1 - z0) / 2), P, n=unit(self.n[int(np.argmin(np.hypot(*(self.p - m[:2]).T)))].tolist() + [0]), top=(up, m), sides=[(unit(s[0][0] * (1, 1, 0)), e, s[1]) for s, e in zip(S, edge)], soft=soft, bed=j, crag=crag, cell=(i, k)))
        return out


def boulder(x, y, r, rng, flat=.75, sink=.25, sides=11, z=None):
    """A loose rock: a rough ball with flat sides, sunk into the ground a little."""
    z = land(x, y) if z is None else z; m = np.array([x, y, z + r * flat * (1 - 2 * sink)]); k = np.array([rng.uniform(.8, 1.25), rng.uniform(.75, 1.1), flat]) * r; turn = rng.uniform(0, 6.28); c, s = math.cos(turn), math.sin(turn); spin = lambda v: np.array([v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]]); P = []
    for i in range(sides + 3):
        h = 1 - 2 * (i + .5) / (sides + 3); a = i * 2.39996 + rng.uniform(-.45, .45); w = math.sqrt(1 - h * h); u = np.array([w * math.cos(a), w * math.sin(a), h]); P.append((spin(u / k), m + spin(u * k) * rng.uniform(.82, 1.)))
    return Body(m, P, r=r, at=m, n=np.array([c, s, 0]), top=((0, 0, 1), m + (0, 0, k[2] * .95)), loose=True)

def whaleback(x, y, long, wide, high, rng, turn=-38., z=None, lee=.55, sides=5, lifts=(.28, .75, 1.5)):
    """Rock that the ice slid over: a long smooth back. It came from the north-west, so the south-east end broke off steeply. turn: compass angle of the way the ice went.
    lifts: how far its rings of faces look up, from the lowest ring to the highest. No corner of its outline is sharp."""
    z = float(land(x, y)) if z is None else z; egg = dict(x=x, y=y, long=long, wide=wide, high=high, turn=turn, z=z, lee=lee); o = np.array([x, y, z]); d, s, up = heading(turn), heading(turn + 90), np.array([0, 0, 1.]); P = [(-up, o - up * 1.2)]; r = np.array([long / 1.5, wide / 2, high])
    for ring, lift in enumerate(lifts):                # flat faces around half an egg: gentle toward the ice, steep behind
        m = sides if ring else sides + 3
        for i in range(m):
            a = (i + rng.uniform(-.3, .3) + lift) / m * 6.283; c = math.cos(a); g = unit(d * c * (1 if c > 0 else .55) + s * math.sin(a) * .95 + up * lift * rng.uniform(.85, 1.15)); w = np.array([g @ d, g @ s, g @ up]); q = r * (lee if c > 0 else 1, 1, 1); p = q * q * w / math.sqrt((q * q * w * w).sum()); P.append((g, o + d * p[0] + s * p[1] + up * p[2]))
    P.append((up + d * rng.uniform(-.08, .02) + s * rng.uniform(-.08, .08), o + up * high * .97)); return Body(o + up * high * .3, P, top=((0, 0, 1), o + up * high * .95), n=d, reach=max(14, long), egg=egg)


def backs(line, rng, long=(9, 15), wide=(6, 8.5), rise=(.2, 1.1), out=(.7, 2.), deep=None, step=.60, turn=(2, 14), lee=.75, gap=.9):
    """Smooth backs of rock along an edge, each one leaning on the next, so that the outline follows the edge and has no sharp corner.
    line: plan points half a meter apart, with the way down on the right hand side. long, wide: their size. rise: how high they stand above the land behind them. out: how far they reach over the edge.
    deep: how far down they go from there, or None for down into the water. step: distance between two of them, as a share of their length. turn: how far each one turns away from the edge,
    toward the way the ice went, in degrees. gap: how far they stay away from the road."""
    s, bodies, ice, last = 0., [], heading(-38)[:2], len(line) - 1
    while s <= last / 2:
        L, W = rng.uniform(*long), rng.uniform(*wide); at = lambda u: line[min(max(int(round((s + u) * 2)), 0), last)]; d = unit(at(L * .4) - at(-L * .4)); p = (at(-L * .25) + at(0) + at(L * .25)) / 3; down = np.array([d[1], -d[0]])
        rim = max(float(land(*(p - down * u))) for u in (1.5, 3, 4.5)); c = p + down * (rng.uniform(*out) - W / 2)
        for _ in range(12):                            # room for the road
            if island.from_road(*(c - down * W * .47)) > gap: break
            c = c + down * .3; W -= .12
        d = d if d @ ice > 0 else -d; side = 1 if d[0] * ice[1] - d[1] * ice[0] > 0 else -1; base = -.5 if deep is None else rim - deep
        b = whaleback(*c, L, W, rim - base + rng.uniform(*rise), rng, math.degrees(math.atan2(d[1], d[0])) + side * rng.uniform(*turn), base, lee, 6, (.5, 1.05, 2.3)); b.down = down; bodies.append(b); s += L * step * rng.uniform(.85, 1.2)
    return bodies

_shore = island.spline(island.COAST, .5, True)[0]
def shoreline(*towns):
    """The shore between plan points, the short way around, half a meter from point to point and with the water on the right hand side."""
    n = len(_shore); i, j = (int(np.argmin(np.hypot(*(_shore - p).T))) for p in towns); go = 1 if (j - i) % n < n / 2 else -1; P = _shore[(i + go * np.arange((go * (j - i)) % n + 1)) % n]
    m = len(P) // 2; d = P[min(m + 2, len(P) - 1)] - P[max(m - 2, 0)]; right = P[m] + unit([d[1], -d[0]]) * 3; return P if island.from_shore(*right) < 0 else P[::-1]

def in_front(bodies, rng, chance=.75):
    """What broke off the backs along the shore and lies in the water before them: a low ledge, and a few stones that the waves made round."""
    out = []
    for b in bodies:
        if rng.random() > chance: continue
        e, d = b.egg, heading(b.egg['turn'])[:2]; c = np.array([e['x'], e['y']]) + b.down * e['wide'] * .5 + d * e['long'] * rng.choice((-.42, .42)) * rng.uniform(.6, 1.1); r = rng.uniform(.9, 1.7)
        if island.from_shore(*(c + b.down * .5)) > .5: continue
        out.append(whaleback(*c, r * rng.uniform(2.6, 3.6), r * 2, r * .8, rng, e['turn'] + rng.normal() * 9, -.25))
        for _ in range(int(rng.integers(1, 4))): q = c + b.down * rng.uniform(.2, 2.2) + d * rng.normal() * 2.6; out.append(boulder(*q, r * rng.uniform(.24, .5), rng, .8, .2, 8, -.12))
    return out


# ---------- room for what others built ----------
class Neighbors:
    """Points on everything that already stands on the island, so that no rock grows into it."""
    def __init__(self, skip=('rock', 'way', 'top', 'isles', 'test', 'animals', 'props', 'defender', 'ground-mesh', 'island')):
        from glob import glob; P = []
        for f in sorted(glob(os.path.join(BUILD, '*.npz'))):
            name = os.path.basename(f)[:-4]
            if name in skip or not os.path.exists(f[:-3] + 'json') or json.load(open(f[:-3] + 'json')).get('alone'): continue
            T = np.load(f)['static/P'].reshape(-1, 3, 3)
            for _ in range(4):                         # cut long triangles until points lie closer than half a meter
                e = np.linalg.norm(T - np.roll(T, -1, 1), axis=2); big = e.max(1) > .5
                if not big.any(): break
                B, i = T[big], e[big].argmax(1); r = np.arange(len(B)); a, b, c = B[r, i], B[r, (i + 1) % 3], B[r, (i + 2) % 3]; m = (a + b) / 2; P.append(T[~big].mean(1)); T = np.concatenate([np.stack([a, m, c], 1), np.stack([m, b, c], 1)])
            P += [T.mean(1), T.reshape(-1, 3)]
        P = np.concatenate(P) if P else np.zeros((1, 3)); P = np.unique(np.round(P[P[:, 2] > land(np.clip(P[:, 0], -79, 79), np.clip(P[:, 1], -79, 79)) + .12], 1), axis=0); self.P, self.tree = P, cKDTree(P)

    def near(self, x, y, r):
        """The points closer than r to a point of the plan, at any height."""
        if not hasattr(self, 'flat'): self.flat = cKDTree(self.P[:, :2])
        return self.flat.query_ball_point((x, y), r)

    def make_room(self, bodies, gap=.10):
        """Cuts every body back until nothing else stands in it, on the side where it loses least. Drops it if hardly anything is left."""
        out = []
        for b in bodies:
            C = b.corners()
            if not len(C): continue
            m, r = C.mean(0), np.linalg.norm(C - C.mean(0), axis=1).max(); Q = self.P[self.tree.query_ball_point(m, r + gap)]
            for n, p in b.planes: Q = Q[(Q - p) @ n < gap]
            if len(Q):
                side = np.cross(b.n, (0, 0, 1)); best = max(((n, (Q @ n).min() - gap - (C @ n).min(), np.ptp(C @ n), (Q @ n).min() - gap) for n in map(unit, (b.n, -b.n, side, -side, (0, 0, 1.), (0, 0, -1.)))), key=lambda v: v[1] / v[2] * (.8 if v[0][2] > .5 else 1))
                if best[1] < .6: continue
                b.trim(best[0], np.r_[m[:2], 0] + best[0] * (best[3] - best[0] @ np.r_[m[:2], 0]))
            out.append(b)
        return out


def stand_back(bodies, line, rng, margin=.7, loose=.7, tall=5):
    """Blocks that reach into a road get a flat side of their own there. So beside the road stand the sides of blocks, and not one long smooth cut."""
    out, tree = [], cKDTree(line[:, :2]); way = np.gradient(line[:, :2], axis=0); way /= np.linalg.norm(way, axis=1)[:, None]
    for b in bodies:
        C = b.corners()
        if not len(C): continue
        m = C.mean(0); t = np.linspace(0, 1, 6)[:, None, None]; Q = (C[None, :, :2] * (1 - t) + m[:2] * t).reshape(-1, 2); d, i = tree.query(Q); j = int(np.argmin(d - line[i, 3])); r = line[i[j]]; back = margin + rng.uniform(0, loose)
        if (d - line[i, 3]).min() < back and C[:, 2].max() > r[2] - .2 and C[:, 2].min() < r[2] + tall:
            right = np.array([way[i[j], 1], -way[i[j], 0]]); side = 1 if (m[:2] - r[:2]) @ right > 0 else -1; n = np.r_[-right * side, 0]; p = np.r_[r[:2] + right * side * (r[3] + back), m[2]]
            if ((C - p) @ n).min() > -1.4: continue         # hardly anything would be left
            b.trim(n, p)
        out.append(b)
    return out


def follow(bodies, rng):
    """Where a block had to give way to a house or a road, the ones above it step back too. Nothing hangs in the air like a balcony."""
    low = {}
    for b in sorted((b for b in bodies if hasattr(b, 'cell')), key=lambda b: b.bed):
        own = [(n, p) for n, p, _, _ in getattr(b, 'trims', [])]
        for n, p in low.get(b.cell, []):
            p = p - n * rng.uniform(-.25, .6); C = b.corners()
            if len(C) and ((C - p) @ n).max() > .05 and ((C - p) @ n).min() < -1: b.trim(n, p); own.append((n, p))
        low[b.cell] = own
    return bodies


def blunt(bodies, rng, least=104, wide=(1.0, 2.3)):
    """The ice left no sharp corners. Every corner of a block that stands free and is sharper than `least` degrees gets a side of its own. wide: how wide that side is."""
    from scipy.spatial import ConvexHull; near = cKDTree(np.array([b.middle[:2] for b in bodies]).reshape(-1, 2)) if bodies else None
    for b in bodies:
        if not hasattr(b, 'cell') and not getattr(b, 'trims', None): continue
        for _ in range(5):
            C = b.corners()
            if len(C) < 4: break
            H = C[ConvexHull(C[:, :2]).vertices][:, :2]; H = H[np.hypot(*(H - np.roll(H, 1, 0)).T) > .22]; worst = None
            if len(H) < 3: break
            for i in range(len(H)):
                p, a, c = H[i], H[i - 1] - H[i], H[(i + 1) % len(H)] - H[i]; la, lc = np.linalg.norm(a), np.linalg.norm(c); angle = math.degrees(math.acos(np.clip(a @ c / la / lc, -1, 1)))
                if angle > least or worst and worst[0] < angle: continue
                d = -unit(a / la + c / lc); q = np.r_[p + d * .2, C[:, 2].max() - .4]; hidden = any(o is not b and all((q - t) @ n < 0 for n, t in o.planes) for o in (bodies[j] for j in near.query_ball_point(p, 14)))
                if not hidden: worst = (angle, p, d, min(rng.uniform(*wide), .45 * min(la, lc)))
            if worst is None: break
            angle, p, d, L = worst; b.trim(np.r_[d, .05], np.r_[p - d * L / 2 / math.tan(math.radians(angle / 2)), C[:, 2].mean()])
    return bodies


# ---------- what lies on it ----------
def rims(b):
    """The edges around the top of a loose body, like the `sides` of a block."""
    from scipy.spatial import ConvexHull; C = b.corners(); up, crown = (np.asarray(v, float) for v in b.top)
    if not len(C) or getattr(b, 'r', 9) < .5: return []
    on = C[(C - crown) @ up > -.5]
    if len(on) < 3 or np.ptp(on[:, 0]) + np.ptp(on[:, 1]) < .8: return []
    H = on[ConvexHull(on[:, :2] + np.random.default_rng(1).normal(size=(len(on), 2)) * 1e-4).vertices]; return [(np.array([d[1], -d[0], 0]) / np.hypot(d[0], d[1]), (p + q) / 2, True) for p, q in zip(H, np.roll(H, -1, 0)) for d in [q - p] if np.hypot(d[0], d[1]) > .05]

def blanket(b, thick=.22, lip=.03):
    """Snow on top of one block. Where the rock goes on it goes on too. Toward a free edge it gets thinner and thinner, so that it never lies there like a lid."""
    up, crown = (np.asarray(v, float) for v in b.top); sides, soft = getattr(b, 'sides', None) or rims(b), getattr(b, 'soft', None)
    if len(sides) < 3: return None
    P = [(-up, crown - up * (.62 if soft else .4)), (up, crown + up * thick)]
    for i, (n, q, free) in enumerate(sides):
        e = q + n * lip
        if not free: P.append((n, q + n * .3))
        else:
            a = q - n * .06; a = a + (0, 0, min([0.] + [p[2] - a[2] - (a - p)[:2] @ w[:2] / w[2] for w, p in (soft[i] if soft else ())])); P += [(n + (0, 0, .15), e), (n * .52 + (0, 0, 1), a + (0, 0, .035))]
    for n, p, w, q in getattr(b, 'trims', []): P += [(n, p + n * lip), (w, q + w * thick * .2)]
    return Body(crown, P, n=b.n)

def cap(b, rng, share, thick=.10, toward=(0, 0)):
    """Snow or moss on a smooth back: a second, flatter back that comes out of the first one near its top. So it ends in a thin edge where the rock gets steep.
    share: how much of the rock it covers. toward: how far it lies off the middle, in meters."""
    e = b.egg; d = heading(e['turn'])[:2]; f = rng.uniform(.95, 1.05); x, y = np.array([e['x'], e['y']]) - d * e['long'] * .03 + toward
    return whaleback(x, y, e['long'] * share * f, e['wide'] * share / f, e['high'] + thick, rng, e['turn'] + rng.normal() * 4, e['z'], e['lee'] ** .7, 6, (.5, 1.1, 2.4))

def meadow(b, rng, thick=.15):
    """Grass and moss on a ledge. It starts at the next step of the rock, and it ends well before the edge, which stays bare."""
    up, crown = (np.asarray(v, float) for v in b.top); sides = getattr(b, 'sides', None) or rims(b)
    if len(sides) < 3: return None
    P = [(-up, crown - up * .4), (up, crown + up * thick)]; a = rng.uniform(0, 6.28)
    for n, q, free in sides:
        if free: e = q - n * rng.uniform(.25, .85); P += [(n + up * .5, e), (n * .28 + up, e + up * thick * .45)]
        else: P.append((n, q + n * .3))
    for n, p, _, _ in getattr(b, 'trims', []): P += [(n + up * .5, p - n * rng.uniform(.3, .8))]
    w = np.array([math.cos(a), math.sin(a), 0]); P.append((w + up * .4, crown + w * rng.uniform(.5, 2.2))); return Body(crown, P, n=b.n)
