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
    """How high the finished rock is at a plan point. None where there is none."""
    def __init__(self, V, T):
        import trimesh; from trimesh.ray.ray_pyembree import RayMeshIntersector; self.mesh = trimesh.Trimesh(V, T, process=False); self.ray = RayMeshIntersector(self.mesh)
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
RISE = (.045, -.060)                                   # they climb toward the south-east, up to the summit, and break off there
UP, _beds = unit((-RISE[0], -RISE[1], 1)), np.cumsum([-16.] + [SHEETS[i % len(SHEETS)] for i in range(24)])
def bed(i, x, y): return _beds[i] + RISE[0] * x + RISE[1] * y

def meet(a, b, z):
    """Where two upright cracks cross at height z. A crack is (normal, point)."""
    (n, p), (m, q) = a, b; x = np.linalg.solve(np.array([n[:2], m[:2]]), [n @ p - n[2] * z, m @ q - m[2] * z]); return np.array([x[0], x[1], z])

class Cliff:
    """A stretch of steep ground, turned into rock. The beds run through all of it, and two sets of upright cracks cut them into blocks. One set looks to the left
    of the way down and one to the right. So a cliff is a row of corners, each with one side in the light and one in the shade, and a crack goes through many beds.
    path: plan points along the middle of the slope, with the way down on the right hand side. gaps: shortest and longest distance between two cracks of each set.
    turn: how far each set looks away from the way down, in degrees. lean: how far all faces lean back."""
    def __init__(self, path, rng, gaps=((5, 10), (4, 9)), turn=(38, -52), wobble=5, lean=5, reach=8):
        p, _ = island.spline(np.array(path, float), .25); t = np.stack([ndimage.gaussian_filter1d(np.gradient(p[:, i]), 5, mode='nearest') for i in (0, 1)], 1); t /= np.linalg.norm(t, axis=1)[:, None]; self.p, self.t, self.n, self.length, self.reach = p, t, np.stack([t[:, 1], -t[:, 0]], 1), (len(p) - 1) * .25, reach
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
                i = self.at(s); w = math.degrees(math.atan2(self.n[i, 1], self.n[i, 0])); C.append((heading(w + a + float(np.clip(rng.normal(), -2, 2)) * wobble, lean), np.r_[self.p[i] + self.t[i] * (s - np.clip(s, 0, self.length)), (self.rim[i] + self.foot[i]) / 2])); s += rng.uniform(lo, hi)
            self.cracks.append(C)

    def at(self, s): return min(max(int(round(s * 4)), 0), len(self.p) - 1)

    def blocks(self, rng, crest=lambda x, y: 0., fill=.35, gone=.10, over=.12, worn=.7, shift=.26, open_=.55, broken=.35):
        """Fills the slope. crest(x, y): how high rock stands above the rim there. fill: how much of a bed the ground must reach before there is rock. gone: share of corners that fell off. over: share that sticks out.
        worn: how far the ice rounded the top. shift: how far one bed stands out over the next. open_: share of cracks that gape. broken: share of corners with a big break."""
        A, B = self.cracks; have, low = {}, {}
        for i in range(len(A) - 1):
            for k in range(len(B) - 1):
                C = np.array([meet(A[a], B[b], A[a][1][2]) for a, b in ((i + 1, k), (i, k), (i, k + 1), (i + 1, k + 1))])[:, :2]; c = C.mean(0); e = np.roll(C, -1, 0) - C; turn = e[:, 0] * np.roll(e, -1, 0)[:, 1] - e[:, 1] * np.roll(e, -1, 0)[:, 0]
                if not ((turn > .5).all() or (turn < -.5).all()): continue
                q = int(np.argmin(np.hypot(*(self.p - c).T))); out, along = (c - self.p[q]) @ self.n[q], (c - self.p[q]) @ self.t[q]
                if abs(out) > self.reach or abs(along) > 1.5: continue
                u, v = (m.ravel()[:, None] for m in np.meshgrid(np.linspace(0, 1, 7), np.linspace(0, 1, 7))); g = land(*((C[0] * (1 - u) + C[1] * u) * (1 - v) + (C[3] * (1 - u) + C[2] * u) * v).T); high, more = np.quantile(g, .92), crest(*c)
                if high - g.min() < 1 and more < .4: continue
                for j in range(1, len(_beds) - 1):
                    z0, z1 = bed(j - 1, *c), bed(j, *c)
                    if z1 < g.min() + .2: continue
                    goal = max(high, self.rim[q] + more) if more > .12 else high; top = min(z1, self.rim[q] + max(more, .12))
                    if z0 + (.2 if more > .12 else fill) * (z1 - z0) > goal or top - z0 < .5: break
                    have[i, k, j] = (z0, top, top < z1 - .01)
                low[i, k] = g.min() - .6
        for (i, k, j) in list(have):                   # some corners are missing
            if (i, k, j + 1) not in have and (i, k, j - 1) in have and (i + 1, k, j) not in have and (i, k - 1, j) not in have and rng.random() < gone: del have[i, k, j]
        slip, gape, part, out = {}, {}, {}, []; pick = lambda d, key, v: d.setdefault(key, v)
        for (i, k, j), (z0, z1, cut) in sorted(have.items()):
            m = np.mean([meet(A[a], B[b], z1) for a, b in ((i, k), (i + 1, k), (i, k + 1), (i + 1, k + 1))], 0); up = np.array([0, 0, 1.]) if cut else UP; crag = (i, k, j + 1) not in have; hang = rng.uniform(.3, .75) if (i, k, j - 1) in have and rng.random() < over else 0; S = []
            for own, which, sign, cell in ((A, i + 1, 1, (i + 1, k)), (B, k, 1, (i, k - 1)), (A, i, -1, (i - 1, k)), (B, k + 1, -1, (i, k + 1))):
                name = (own is A, which); n, at = own[which]; at = at + n * pick(slip, (name, j), rng.uniform(-shift, shift)); other = have.get((*cell, j)); free = other is None or other[1] < z1 - .5
                S.append(((n * sign, at + n * sign * (hang if free else .02)), free, name))
            P = [s[0] for s in S] + [(up, m), ((0, 0, -1), (*m[:2], z0 - .03 if (i, k, j - 1) in have else min(low[i, k], z0 - .1)))]; corner = [meet(S[a][0], S[b][0], z1) for a, b in ((0, 1), (1, 2), (2, 3), (3, 0))]; rims = [(corner[3] + corner[0]) / 2, (corner[0] + corner[1]) / 2, (corner[1] + corner[2]) / 2, (corner[2] + corner[3]) / 2]
            for q, ((n, _), free, name) in enumerate(S):
                if not free: continue
                flat = unit(n * (1, 1, 0))
                if crag or pick(part, j, rng.random() < .7): P.append((flat + up * rng.uniform(.7, 1.3), rims[q] - flat * rng.uniform(.10, .26)))
                if crag and worn: P += [(flat * .34 + up, rims[q] - flat * worn * rng.uniform(.8, 1.4)), (flat * .85 + up, rims[q] - flat * worn * rng.uniform(.3, .5))]
                for r, c in (((q + 1) % 4, corner[(q, (q + 1) % 4) in ((0, 1),) and 0 or (1 if q == 1 else 2 if q == 2 else 3)]), ((q - 1) % 4, corner[{0: 3, 1: 0, 2: 1, 3: 2}[q]])):
                    if not S[r][1] and pick(gape, S[r][2], rng.random() < open_): P.append((flat + unit(S[r][0][0] * (1, 1, 0)), c - flat * .16))
            for a, b, c in ((0, 1, 0), (1, 2, 1), (3, 0, 3)):
                if S[a][1] and S[b][1]:
                    d = unit(unit(S[a][0][0] * (1, 1, 0)) + unit(S[b][0][0] * (1, 1, 0))); P.append((d + (0, 0, .08), corner[c] - d * rng.uniform(.06, .22)))
                    if rng.random() < broken: P.append((d + S[a][0][0] * rng.uniform(-.5, .5) + (0, 0, rng.uniform(.25, 1.1)), corner[c] - d * rng.uniform(.5, 1.3) - (0, 0, (z1 - z0) * rng.uniform(0, .4))))
            out.append(Body(m - (0, 0, (z1 - z0) / 2), P, n=unit(self.n[int(np.argmin(np.hypot(*(self.p - m[:2]).T)))].tolist() + [0]), top=(up, m), sides=[(unit(s[0][0] * (1, 1, 0)), r, s[1]) for s, r in zip(S, rims)], bed=j, crag=crag))
        return out


def boulder(x, y, r, rng, flat=.75, sink=.25, sides=11, z=None):
    """A loose rock: a rough ball with flat sides, sunk into the ground a little."""
    z = land(x, y) if z is None else z; m = np.array([x, y, z + r * flat * (1 - 2 * sink)]); k = np.array([rng.uniform(.8, 1.25), rng.uniform(.75, 1.1), flat]) * r; turn = rng.uniform(0, 6.28); c, s = math.cos(turn), math.sin(turn); spin = lambda v: np.array([v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]]); P = []
    for i in range(sides + 3):
        h = 1 - 2 * (i + .5) / (sides + 3); a = i * 2.39996 + rng.uniform(-.45, .45); w = math.sqrt(1 - h * h); u = np.array([w * math.cos(a), w * math.sin(a), h]); P.append((spin(u / k), m + spin(u * k) * rng.uniform(.82, 1.)))
    return Body(m, P, r=r, at=m, n=np.array([c, s, 0]), top=((0, 0, 1), m + (0, 0, k[2] * .95)), loose=True)

def whaleback(x, y, long, wide, high, rng, turn=-38., z=None, lee=.55, sides=5):
    """Rock that the ice slid over: a long smooth back. It came from the north-west, so the south-east end broke off steeply. turn: compass angle of the way the ice went."""
    z = float(land(x, y)) if z is None else z; o = np.array([x, y, z]); d, s, up = heading(turn), heading(turn + 90), np.array([0, 0, 1.]); P = [(-up, o - up * 1.2)]; r = np.array([long / 1.5, wide / 2, high])
    for lift in (.28, .75, 1.5):                       # flat faces around half an egg: gentle toward the ice, steep behind
        m = sides if lift > .3 else sides + 3
        for i in range(m):
            a = (i + rng.uniform(-.3, .3) + lift) / m * 6.283; c = math.cos(a); g = unit(d * c * (1 if c > 0 else .55) + s * math.sin(a) * .95 + up * lift * rng.uniform(.85, 1.15)); w = np.array([g @ d, g @ s, g @ up]); q = r * (lee if c > 0 else 1, 1, 1); p = q * q * w / math.sqrt((q * q * w * w).sum()); P.append((g, o + d * p[0] + s * p[1] + up * p[2]))
    P.append((up + d * rng.uniform(-.08, .02) + s * rng.uniform(-.08, .08), o + up * high * .97)); return Body(o + up * high * .3, P, top=((0, 0, 1), o + up * high * .95), n=d, reach=max(14, long))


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
                b.cut(best[0], best[0] * best[3])
            out.append(b)
        return out


# ---------- what lies on it ----------
def rims(b):
    """The edges around the top of a loose body, like the `sides` of a block."""
    from scipy.spatial import ConvexHull; C = b.corners(); up, crown = (np.asarray(v, float) for v in b.top)
    if not len(C): return []
    on = C[(C - crown) @ up > -.5]
    if len(on) < 3 or np.ptp(on[:, 0]) + np.ptp(on[:, 1]) < .8: return []
    H = on[ConvexHull(on[:, :2] + np.random.default_rng(1).normal(size=(len(on), 2)) * 1e-4).vertices]; return [(np.array([d[1], -d[0], 0]) / np.hypot(d[0], d[1]), (p + q) / 2, True) for p, q in zip(H, np.roll(H, -1, 0)) for d in [q - p] if np.hypot(d[0], d[1]) > .05]

def blanket(b, thick=.22, lip=.08):
    """Snow or turf on top of one block. Where the rock goes on it goes on too, and at an edge it is round and hangs over a little."""
    up, crown = (np.asarray(v, float) for v in b.top); sides = getattr(b, 'sides', None) or rims(b)
    if len(sides) < 3: return None
    P = [(-up, crown - up * .5), (up, crown + up * thick)]
    for n, q, free in sides: e = q + n * lip; P += [(n + (0, 0, .2), e), (n + (0, 0, 1.), e + (0, 0, thick * .45)), (n * .36 + (0, 0, 1), e - n * .26 + (0, 0, thick * .92))] if free else [(n, q + n * .3)]
    return Body(crown, P, n=b.n)
