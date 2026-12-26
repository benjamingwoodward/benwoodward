"""Makes the car lighter without anybody seeing it.

defender.py draws every panel far finer than a picture can show, and half of it never shows at all. From that, `lighten` makes the
car that the browser gets, with a third of the triangles. It looks at the car from many thousand places around it, and then:

  ease    takes corners out one by one, always the one that nobody would miss most, until the next one would show
  cover   throws away what no camera sees. Of all that is dark behind the panels, only the few triangles stay that keep every gap dark
  widen   gives narrow strips back some of their hidden sides: the painter darkens a face by how narrow it is
"""
import heapq, math, time
import numpy as np, trimesh
from scipy.sparse import coo_matrix, csr_matrix, diags
from scipy.sparse.csgraph import connected_components
from scipy.sparse.linalg import spsolve
from scipy.spatial import cKDTree
from trimesh.ray.ray_pyembree import RayMeshIntersector
import bake
from kit import MATERIALS

PANEL, SHELL, LINING, CORE = range(4)                   # what a triangle belongs to: the car itself, or one of the dark layers inside
CORNERS = ('fr', 'fl', 'rr', 'rl')                       # the wheels
DARK = (.00182, .00182, .00243)                          # the color of what lies in the dark
SEEN = .004                                              # what shows less than this only stays if it hides something
LINES = 250000                                           # lines of sight at a time


def unit(v): return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def across(T): return np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])
def groups(n, a, b): return connected_components(coo_matrix((np.ones(len(a)), (a, b)), (n, n)), False)[1]
def numbered(rows): return np.unique(rows.astype(np.int64), axis=0, return_index=True, return_inverse=True)[1:]


# ---------- the car, and whoever looks at it ----------
class Mesh(dict):
    """All triangles in one list. P, N, C, sky: place, normal, color and baked light of the three corners. The rest is one number per triangle."""
    __getattr__ = dict.__getitem__
    def only(self, some): return Mesh({k: v[some] for k, v in self.items()})
    def plus(self, more): return Mesh({k: np.concatenate([v, more[k]]) for k, v in self.items()})
    def but(self, **new): return Mesh({**self, **new})

class Pose:
    """The car at one moment. T: its triangles in the world, of: which triangle of the mesh each of them is, for there are four wheels."""
    def __init__(self, T, of):
        self.T, self.of, self.n = T, of, unit(across(T)); self.rays = RayMeshIntersector(trimesh.Trimesh(T.reshape(-1, 3), np.arange(len(T) * 3).reshape(-1, 3), process=False))

    def free(self, p, d): return ~self.rays.intersects_any(p, d)

    def follow(self, p, d, meet, steps=24):
        """Follows lines of sight into the car. meet(lines, triangles, front, places) hears what they meet next, and says which of them go on behind it."""
        q, live = p.copy(), np.arange(len(p))
        for _ in range(steps):
            hit = self.rays.intersects_first(q[live], d[live]); live, hit = live[hit >= 0], hit[hit >= 0]
            if not len(live): return
            steep = (self.n[hit] * d[live]).sum(1); far = ((self.T[hit, 0] - q[live]) * self.n[hit]).sum(1) / np.where(np.abs(steep) < 1e-9, 1e-9, steep)
            q[live] += d[live] * (np.maximum(far, 0) + 3e-5)[:, None]; live = live[meet(live, hit, steep < 0, q[live])]

class Studio:
    """Where the parts of the car stand, and people who look at it."""
    def __init__(self, k):
        self.names = [n for n, u in k.nodes.items() if u.P]; self.rest = [np.array(k.rest(k.nodes[n])) for n in self.names]; self.wheel = self.names.index('wheel')
        spot = {q['id']: q['at'] for q in k.meta['spots']}; self.hubs = [np.array(spot['wheel_' + c]) for c in CORNERS]; self.chance = np.random.default_rng(1)

    def pose(self, m, still=False):
        """The car with its wheels turned and steered in any way it can."""
        spin, steer = (np.zeros(4), 0.) if still else (self.chance.uniform(0, math.tau, 4), self.chance.uniform(-.45, .45) * (self.chance.random() < .5)); T, of = [], []
        for i, M in enumerate(self.rest):
            t = np.flatnonzero(m.node == i); P = m.P[t].reshape(-1, 3).astype(float); of += [t] * (4 if i == self.wheel else 1)
            if i != self.wheel: T.append(P @ M[:3, :3].T + M[:3, 3]); continue
            for name, hub, a in zip(CORNERS, self.hubs, spin):          # the outside of a wheel looks outward, and only the front ones steer
                s, b = (1 if name[1] == 'r' else -1), (-steer if name[0] == 'f' else 0); c, e, u, v = math.cos(a), math.sin(a), math.cos(b), math.sin(b)
                T.append(P @ np.array([[1, 0, 0], [0, c, e], [0, -e, c]]) * [s, s, 1] @ np.array([[u, v, 0], [-v, u, 0], [0, 0, 1]]) + hub)
        return Pose(np.concatenate(T).reshape(-1, 3, 3), np.concatenate(of))

    def eyes(self, n):
        """Where cameras are: behind the car, in front of it, and now and then anywhere else."""
        q = self.chance; pick, any_ = q.random(n), q.uniform(0, math.tau, n); turn = np.where(pick < .35, q.normal(math.pi, .5, n), np.where(pick < .7, q.normal(0, .6, n), any_)); away = q.uniform(3, 12, n)
        return np.stack([away * np.sin(turn), away * np.cos(turn), np.where(q.random(n) < .6, q.uniform(.5, 4, n), q.uniform(.5, 12, n))], 1)

    def anywhere(self, T): return (T * self.chance.dirichlet((1, 1, 1), len(T))[:, :, None]).sum(1)          # a point on each of the triangles T
    def dark(self, m): return (m.C.max((1, 2)) < .004) & (m.gloss == 0) & (m.node != self.wheel)

    def shown(self, m, poses, looks):
        """How much of every triangle the cameras see: 1 is all of it, straight from the front, and always."""
        seen, wheel = np.zeros(len(m.P)), m.node == self.wheel
        for _ in range(poses):
            car = self.pose(m)
            for _ in range(looks):
                p = self.anywhere(car.T) + car.n * .0006; d = unit(self.eyes(len(p)) - p); c = (car.n * d).sum(1); up = np.flatnonzero(c > .02); up = up[car.free(p[up], d[up])]; np.add.at(seen, car.of[up], c[up])
        return seen / (poses * looks * np.where(wheel, 4, 1))

    def largest(self, m, some, views=300, focus=1100):
        """The most pixels that each of `some` triangles ever has in one picture."""
        car = self.pose(m, still=True); size = np.linalg.norm(across(car.T), axis=1) / 2; mid = car.T.mean(1); most = np.zeros(len(m.P)); mine = np.flatnonzero(some[car.of])
        for eye in np.concatenate([self.eyes(views), [[-2, -5.4, 1.55], [5.9, -.1, 1.35], [-5.9, -.1, 1.35], [2.4, 4.9, 1.2], [0, -8.8, 3.6], [0, 7.5, 3.6]]]):
            far = np.linalg.norm(eye - mid[mine], axis=1); c = (car.n[mine] * (eye - mid[mine])).sum(1) / far; t, far, c = mine[c > .01], far[c > .01], c[c > .01]; free = np.zeros(len(t))
            for _ in range(4): p = self.anywhere(car.T[t]) + car.n[t] * .0006; free += car.free(p, unit(eye - p)) / 4
            np.maximum.at(most, car.of[t], free * size[t] * c * (focus / far) ** 2)
        return most

    def hiders(self, m, mine, reach=99., poses=6, looks=150):
        """Which of the dark triangles `mine` lie in front of something that has to be seen, no farther behind them than `reach`. Without a limit also which of them stick out against the sky."""
        others = np.flatnonzero(~mine); dark = self.dark(m)[others]; T = m.P[mine].astype(float); n = unit(across(T)); bad = np.zeros(len(T), bool)
        for _ in range(poses):
            car = self.pose(m.only(others))
            for _ in range(looks):
                p = self.anywhere(T); d = unit(self.eyes(len(p)) - p); up = np.flatnonzero((n * d).sum(1) > .03); up = up[car.free(p[up] + n[up] * .0002, d[up])]; start = p[up]; wrong = np.full(len(up), reach > 9)
                def meet(line, t, front, at): near = np.linalg.norm(at - start[line], axis=1) < reach; wrong[line] = front & near & ~dark[car.of[t]]; return ~front & near
                car.follow(start - n[up] * .0004, -d[up], meet, 12); bad[up[wrong]] = True
        return bad


# ---------- faces, as the painter sees them ----------
def corner_keys(m):
    """The number of every corner. Two triangles share one if they agree in all that the browser gets: then their light goes on without a break."""
    each = lambda v: np.repeat(v, 3)[:, None]; return numbered(np.concatenate([each(m.node), np.round(m.P.reshape(-1, 3) * 2e4), np.round(m.N.reshape(-1, 3) * 127), np.round(bake.srgb(m.C.reshape(-1, 3)) * 255), np.round(each(m.gloss) * 255), np.round(each(m.glow) * 255), each(m.mat)], 1))[1].reshape(-1, 3)

def faces(m):
    """Which smooth face every triangle belongs to."""
    F = corner_keys(m); return np.unique(groups(F.max() + 1, F[:, :2].ravel(), F[:, 1:].ravel())[F[:, 0]], return_inverse=True)[1].ravel()

def widths(m, face, some=slice(None)):
    """How wide the painter takes each face for: its area through the diagonal of its box. some: only these triangles count."""
    k = face.max() + 1; T, f = m.P[some].astype(float), face[some]; lo, hi = np.full((k, 3), 1e9), np.full((k, 3), -1e9); np.minimum.at(lo, f, T.min(1)); np.maximum.at(hi, f, T.max(1))
    area = np.bincount(f, np.linalg.norm(across(T), axis=1) / 2, k); return area / np.maximum(np.linalg.norm(hi - lo, axis=1), 1e-9), area, lo, hi

def as_seen(m, studio, ways=1600):
    """How wide every face is without those parts of it that nobody sees from anywhere, one number per triangle."""
    face = faces(m); seen = m.node != 0; T, n = m.P.astype(float), unit(across(m.P)); car = Pose(T[(m.node == 0) & (m.kind == PANEL)], None); i = np.arange(ways); z = 1 - 1.4 * (i + .5) / ways; r = np.sqrt(1 - z * z); D = np.stack([r * np.cos(i * 2.39996), r * np.sin(i * 2.39996), z], 1)[studio.chance.permutation(ways)]
    for d in np.split(D, ways // 40):
        t = np.flatnonzero(~seen & (m.kind == PANEL)); a, b = np.nonzero((n[t] @ d.T > .04) & (T[t].mean(1)[:, 2:] + d[:, 2] * 2 > .1)); p = studio.anywhere(T[t[a]]) + n[t[a]] * .0006; seen[t[a[car.free(p, d[b])]]] = True
    return widths(m, face, seen)[0][face]


# ---------- fewer corners ----------
def nearest(q, T):
    """The way from each of the points q to each of the triangles T, and the weights of the place there."""
    a, b, c = T[:, 0], T[:, 1], T[:, 2]; ab, ac, bc = b - a, c - a, c - b; aq = q[:, None] - a; d1, d2 = np.einsum('mki,ki->mk', aq, ab), np.einsum('mki,ki->mk', aq, ac)
    g11, g22, g12 = (ab * ab).sum(1), (ac * ac).sum(1), (ab * ac).sum(1); det = g11 * g22 - g12 * g12 + 1e-24; v, w = (g22 * d1 - g12 * d2) / det, (g11 * d2 - g12 * d1) / det; W = np.stack([1 - v - w, v, w], -1); out = W.min(-1) < 0
    if out.any():          # beside the triangle: the closest place on one of its three sides
        s, t, r = np.clip(d1 / (g11 + 1e-24), 0, 1), np.clip(d2 / (g22 + 1e-24), 0, 1), np.clip(np.einsum('mki,ki->mk', aq - ab, bc) / ((bc * bc).sum(1) + 1e-24), 0, 1); o = np.zeros_like(s)
        E = np.stack([np.stack([1 - s, s, o], -1), np.stack([1 - t, o, t], -1), np.stack([o, 1 - r, r], -1)], 2); D = E[..., 1:2] * ab[:, None] + E[..., 2:3] * ac[:, None] - aq[:, :, None]
        W[out] = np.take_along_axis(E, (D * D).sum(-1).argmin(-1)[..., None, None], 2)[:, :, 0][out]
    return W[..., 1:2] * ab + W[..., 2:3] * ac - aq, W

class Ease:
    """Takes corners out of a surface one by one, always the one that nobody would miss most, until the next one would show.

    Every corner of the old surface stays on duty as a witness, and so do points all over its larger triangles: after each step the new
    surface has to pass them closely enough, face the same way there, and have the same color and light. Lines where two surfaces meet, and
    open borders, only get shorter along themselves."""
    def __init__(self, P, N, A, room, edge, dense=.03):
        """P, N: places and normals of all corners. A: what else each of them carries, and what has to agree for a surface to go on behind an edge.
        room: how far off the new surface may be at every corner: (distance, turn of the light, color, baked light). edge: how far off a line may be."""
        near, at = numbered(np.round(P * 1e6)); at = at.ravel(); pairs = cKDTree(P[near]).query_pairs(4e-5, output_type='ndarray'); at = groups(len(near), pairs[:, 0], pairs[:, 1])[at]          # places
        first, w = numbered(np.concatenate([at[:, None], np.round(N * 2000), np.round(A * 1e4)], 1)); w = w.ravel(); F = w.reshape(-1, 3); self.first, self.at = first, at[first]          # corners: each belongs to one place and to one surface
        self.P = np.zeros((at.max() + 1, 3)); self.P[at] = P; self.N, self.A = N[first].astype(float), A[first].astype(float); p = self.at[F]; self.alive = (p[:, 0] != p[:, 1]) & (p[:, 1] != p[:, 2]) & (p[:, 0] != p[:, 2])
        self.F = F.tolist(); self.face = groups(len(first), F[:, :2].ravel(), F[:, 1:].ravel()); self.room = np.full((len(first), 4), 1e9); np.minimum.at(self.room, w, room); self.slack = np.full(len(self.P), 1e9); np.minimum.at(self.slack, at, edge)
        self.witnesses(F, dense); self.star, self.ring = [set() for _ in self.P], [set() for _ in self.P]          # the triangles and the neighbors of every place
        for t in np.flatnonzero(self.alive).tolist():
            q = p[t].tolist()
            for i in range(3): self.star[q[i]].add(t); self.ring[q[i]].update((q[i - 1], q[i - 2]))
        self.line, self.ways = {}, [set() for _ in self.P]          # the lines: which places each piece of them stands for, and where they lead from every place
        for a in range(len(self.P)):
            for b in self.ring[a]:
                if a < b and self.sharp(a, b): self.ways[a].add(b); self.ways[b].add(a); self.line[a, b] = []

    def witnesses(self, F, dense):
        """All corners, and points between them wherever a triangle is large. own: those that each triangle has to pass."""
        live = np.flatnonzero(self.alive); T = self.P[self.at[F[live]]]; long = np.linalg.norm(T - T[:, [1, 2, 0]], axis=2).max(1); cut = np.clip(np.ceil(long / dense), 1, 14).astype(int); W, O = [np.zeros((0, 3))], [np.zeros(0, int)]
        for m in range(2, 15): i, j = np.meshgrid(np.arange(m + 1), np.arange(m + 1), indexing='ij'); b = np.stack([i, j, m - i - j], -1).reshape(-1, 3); b = b[(b[:, 2] >= 0) & (b.max(1) < m)] / m; t = live[cut == m]; W.append(np.tile(b, (len(t), 1))); O.append(np.repeat(t, len(b)))
        W, O = np.concatenate(W), np.concatenate(O); mix = lambda V, o: (V[F[o]] * W[:, :, None]).sum(1); one = numbered(np.concatenate([mix(self.P[self.at], O) * 5e3, self.face[F[O, :1]]], 1).round())[0]; W, O = W[one], O[one]; G = F[O]          # those on a common edge only once
        self.wP, self.wN, self.wA = (np.concatenate([V, mix(V, O)]) for V in (self.P[self.at], self.N, self.A)); self.wN = unit(self.wN); self.wface = np.concatenate([self.face, self.face[G[:, 0]]]); self.wroom = np.concatenate([self.room, self.room[G].min(1)])
        self.own = [[] for _ in F]; seen = set()
        for t in live.tolist(): mine = [x for x in self.F[t] if x not in seen]; seen.update(mine); self.own[t] += mine
        for x, t in enumerate(O.tolist()): self.own[t].append(len(self.first) + x)

    def sharp(self, a, b):
        """Is this edge a border, or do two surfaces meet here?"""
        t = self.star[a] & self.star[b]
        if len(t) != 2: return True
        x, y = ({self.at[w]: w for w in self.F[i]} for i in t); return x[a] != y[a] or x[b] != y[b]

    def cost(self, u, v):
        """What it costs to pull the corner at place u into the one at v. 1 is as much as may show. None: impossible."""
        at, F = self.at, self.F; around = self.star[u]; gone = around & self.star[v]; sides, to = set(), {}
        for t in gone:
            f = F[t]; a = [at[f[0]], at[f[1]], at[f[2]]]; i, j = a.index(u), a.index(v); sides.add(a[3 - i - j])
            if to.setdefault(f[i], f[j]) != f[j]: return None
        stay = [t for t in around if t not in gone]
        if not stay or len(sides) != len(gone) or self.ring[u] & self.ring[v] != sides: return None
        new = [[to.get(w) if at[w] == u else w for w in F[t]] for t in stay]
        if any(None in g for g in new): return None
        new = np.array(new); T, O = self.P[at[new]], self.P[at[np.array([F[t] for t in stay])]]; n, o = across(T), across(O); size, was = np.sqrt((n * n).sum(1)), np.sqrt((o * o).sum(1))
        if (size < 1e-9).any() or ((n * o).sum(1) < .15 * size * was).any(): return None          # turned over
        own = [x for t in around for x in self.own[t]]; worst, who = 0., None
        if own:
            own = np.array(own); D, W = nearest(self.wP[own], T); far = np.sqrt((D * D).sum(-1)); far = np.where(self.wface[own][:, None] == self.face[new[:, 0]], far, 1e3); who = far.argmin(1); i = np.arange(len(own)); W, D, far = W[i, who][:, None], D[i, who], far[i, who]; g, r = new[who], self.wroom[own]
            light = unit((W @ self.N[g])[:, 0]) - self.wN[own]; other = np.abs((W @ self.A[g])[:, 0] - self.wA[own]); swell = (D * self.wN[own]).sum(1) > 0          # a panel must not swell, for then it hides what lies on it
            worst = max((far / np.where(swell, np.minimum(r[:, 0], .003), r[:, 0])).max(), (np.sqrt((light * light).sum(1)) / r[:, 1]).max(), (other[:, :3].max(1) / r[:, 2]).max(), (other[:, 3] / r[:, 3]).max())
        if v in self.ways[u]: p = next(x for x in self.ways[u] if x != v); mid = self.line[min(u, p), max(u, p)] + [u] + self.line[min(u, v), max(u, v)]; q, a = self.P[mid], self.P[p]; e = self.P[v] - a; s = np.clip((q - a) @ e / (e @ e + 1e-24), 0, 1); worst = max(worst, (np.linalg.norm(a + s[:, None] * e - q, axis=1) / self.slack[mid]).max())
        long = np.sqrt((((T - T[:, [1, 2, 0]]) ** 2).sum(-1)).max(1)); thin = (long * long / size).max(); return worst + .02 * min(thin, 40) / 40 + 1e-3 * long.max(), v, stay, new.tolist(), own, who, gone          # short and round triangles are the better ones

    def best(self, u):
        lines = self.ways[u]; found = [self.cost(u, v) for v in (list(self.ring[u]) if not lines else lines if len(lines) == 2 else ())]; return min((c for c in found if c), key=lambda c: c[0], default=None)

    def pull(self, u, v, stay, new, own, who, gone):
        """Does it, and says whose neighborhood has changed."""
        at = self.at; near = self.ring[u] | self.ring[v]
        if v in self.ways[u]: p = next(x for x in self.ways[u] if x != v); mid = self.line.pop((min(u, p), max(u, p))) + [u] + self.line.pop((min(u, v), max(u, v))); self.line[min(p, v), max(p, v)] = mid; self.ways[p] = self.ways[p] - {u} | {v}; self.ways[v] = self.ways[v] - {u} | {p}; self.ways[u] = set()
        for t in gone: self.alive[t] = False; self.own[t] = []; [self.star[at[w]].discard(t) for w in self.F[t]]
        for t, f in zip(stay, new): self.F[t] = f; self.star[v].add(t); self.own[t] = []
        if who is not None: [self.own[stay[i]].append(x) for x, i in zip(own.tolist(), who.tolist())]
        self.star[u] = set()
        for x in near: self.ring[x] = {at[w] for t in self.star[x] for w in self.F[t]} - {x}
        self.ring[u] = set(); near.discard(u); return near

    def run(self):
        n = len(self.P); stamp, plan, idle, dead = [0] * n, [None] * n, [False] * n, [False] * n; heap = [(0., u, -1) for u in range(n) if self.star[u]]; heapq.heapify(heap)
        while heap:
            price, u, s = heapq.heappop(heap)
            if dead[u]: continue
            if s != stamp[u]:          # something has changed around it, or nobody has asked yet
                plan[u] = self.best(u)
                if plan[u] and plan[u][0] <= 1: heapq.heappush(heap, (plan[u][0], u, stamp[u]))
                else: idle[u] = True
                continue
            dead[u] = True
            for x in self.pull(u, *plan[u][1:]):
                stamp[x] += 1
                if idle[x]: idle[x] = False; heapq.heappush(heap, (price, x, -1))

    def settle(self, firm=.5, far=.8):
        """Turns the normals that are left a little, so that the light on the old corners between them is off as little as possible."""
        x, W, G = [], [], []
        for t in np.flatnonzero(self.alive).tolist():
            if self.own[t]: x += self.own[t]; W.append(nearest(self.wP[self.own[t]], self.P[self.at[self.F[t]]][None])[1][:, 0]); G += [self.F[t]] * len(self.own[t])
        live, G = np.unique(G, return_inverse=True); W = np.concatenate(W); B = csr_matrix((W.ravel(), (np.repeat(np.arange(len(x)), 3), G.ravel())), (len(x), len(live))); m = B @ self.N[live]; want = self.wN[x] * np.linalg.norm(m, axis=1)[:, None]
        M = (B.T @ B + diags(np.full(len(live), firm))).tocsc(); D = np.stack([spsolve(M, B.T @ (want - m)[:, i]) for i in range(3)], 1); D *= np.minimum(1, self.room[live, 1] * far / (np.linalg.norm(D, axis=1) + 1e-12))[:, None]; self.N[live] = unit(self.N[live] + D)

def allowance(m, bend=.010):
    """How far off the light car may be at every corner: (distance, turn of the light, color, baked light), and how far off its lines may be. Gloss black shows
    every bend. What lies in the dark shows nothing, and what is hardly ever seen may be off by more."""
    is_ = lambda *names: np.isin(m.mat, [MATERIALS[n] for n in names]); black = (m.C.max((1, 2)) < .01) & (m.gloss == 0); T = m.P.astype(float); high = np.linalg.norm(across(T), axis=1) / np.linalg.norm(T - T[:, [1, 2, 0]], axis=2).max(1); free = np.interp(np.log10(m.seen + 1e-6), [-4, -3, -2, -1.3], [5, 3, 1.4, 1])
    room = np.tile([.0022, .15, .02, .09], (len(m.P), 1)); room[is_('carpaint', 'metal')] = (.0022, bend, .02, .06); room[is_('glass') | (is_('plain') & (m.gloss > .3))] = (.0022, bend * 2.7, .02, .09); room[is_('led')] = (.0022, .3, .02, 9)
    room[black & is_('metal')] = (.0022, 9, .02, 9); room[black & is_('plain')] = (.005, 9, .02, 9); room[:, 1] *= np.clip(.03 / (high + 1e-9), 1, 5); room *= free[:, None]; edge = np.where(black & is_('plain'), .005, .0015) * free          # on a narrow strip nobody can tell where light falls
    ring = is_('led') & (m.glow > .9); room[ring] = (.0008, .3, .02, 9); edge[ring] = .0006; loose = m.kind >= LINING; room[loose] = (.009, 9, 9, 99); edge[loose] = .012; return np.repeat(room, 3, 0), np.repeat(edge, 3)

def eased(m, studio):
    """The car with only as many corners as its shape needs. What is dark is eased on its own, because behind it is more dark."""
    dark, out = studio.dark(m), []
    for i in range(len(studio.names)):
        for some in ((m.node == i) & ~dark, (m.node == i) & dark):
            if not some.any(): continue
            a = m.only(some); each = lambda v: np.repeat(v, 3)[:, None]; A = np.concatenate([a.C.reshape(-1, 3), a.sky.mean(2).reshape(-1, 1), each(a.gloss), each(a.glow), each(a.mat)], 1); E = Ease(a.P.reshape(-1, 3).astype(float), a.N.reshape(-1, 3), A, *allowance(a)); E.run()
            if not dark[some][0]: E.settle()
            t = np.flatnonzero(E.alive); F = np.array([E.F[q] for q in t]); old = E.first[F]; out.append(a.only(t).but(P=E.P[E.at[F]], N=E.N[F], C=a.C.reshape(-1, 3)[old], sky=a.sky.reshape(-1, 3)[old]))
        print(f'  {studio.names[i]}: {(m.node == i).sum()} -> {sum(len(q.P) for q in out if q.node[0] == i)}', flush=True)
    return Mesh({k: np.concatenate([q[k] for q in out]) for k in m})


# ---------- only what is seen ----------
def cover(m, studio, rounds=10, batches=24, least=2.5):
    """Throws away what no camera sees. Whoever looks through a gap between two panels has to see something dark, and for that it does not matter what. So lines of sight are followed through
    the car, and as few dark triangles as possible stay, until none of the lines gets through any more. A triangle seen from behind can stop a line too: with a dark back. Then new lines have a look."""
    many = len(m.P); dark = studio.dark(m); m['seen'] = studio.shown(m, 6, 200); solid = ~dark & ((m.seen >= SEEN) | (studio.largest(m, ~dark & (m.seen < 4 * SEEN)) >= 2.5)); wheel = m.node == studio.wheel; price = np.tile(np.where(wheel, 4, 1), 2); stay = np.zeros(2 * many, bool)          # number i + many is the dark back of triangle i
    def look(car, p, d):
        """The lines of sight that nothing stops yet, how much each of them matters, and what it meets."""
        n = len(p); shut, need, met, body = (np.zeros(n, bool) for _ in range(4)); L, G = [], []
        def meet(line, t, front, at):
            f = car.of[t]; end = front & solid[f]; stop = np.where(front, stay[f], stay[f + many]) & ~end; go = ~end & ~stop; met[line[end]] = True; shut[line[stop]] = True; need[line[go & front & dark[f]]] = True; body[line[go & ~wheel[f]]] = True; L.append(line[go]); G.append(np.where(front, f, f + many)[go]); return go
        car.follow(p, d, meet); L, G = np.concatenate(L), np.concatenate(G); open_ = np.zeros(n, bool); open_[L] = True; open_ &= ~shut & (need | ~met); return open_, np.where(met, .15, np.where(body, 1., .5)), L, G          # what shows through a gap may be something inside of the car, or the sky
    for r in range(rounds):
        rows, tris, weight, k = [], [], [], 0
        for b in range(batches):
            if b % 6 == 0: car = studio.pose(m)
            q = studio.chance; p = studio.eyes(LINES); d = unit(np.stack([q.uniform(-1.1, 1.1, LINES), q.uniform(-2.35, 2.05, LINES), q.uniform(.02, 1.95, LINES)], 1) - p); open_, w, L, G = look(car, p, d); ok = open_[L]; number = np.cumsum(open_) - 1 + k; rows.append(number[L[ok]]); tris.append(G[ok]); weight.append(w[open_]); k += open_.sum()
        rows, tris, weight = np.concatenate(rows), np.concatenate(tris), np.concatenate(weight); B = csr_matrix((np.ones(len(rows)), (tris, rows)), (2 * many, k)); B.data[:] = 1; C = B.tocsc(); gain = B @ weight; todo = np.ones(k, bool); new = 0
        while True:
            i = int(np.argmax(gain / price)); line = B.indices[B.indptr[i]:B.indptr[i + 1]]; line = line[todo[line]]
            if gain[i] < least * price[i]: break
            stay[i] = True; todo[line] = False; new += 1; a, b = C.indptr[line], C.indptr[line + 1]; np.subtract.at(gain, np.concatenate([C.indices[s:e] for s, e in zip(a, b)]), np.repeat(weight[line], b - a)); gain[i] = 0
        print(f'  round {r + 1}: {weight.sum() / batches / LINES * 1e6:.0f} of a million lines get through, {new} more triangles, {(weight * todo).sum() / batches / LINES * 1e6:.0f} are left', [int(((np.abs(weight - q) < .01) & todo).sum() / batches / LINES * 1e6) for q in (1, .5, .15)], flush=True)
    return solid | stay[:many], stay[many:]

def widen(m, kept):
    """A strip that has lost its hidden sides is narrower than it was. As many of them stay as it takes to give it back its width."""
    kept, more = kept.copy(), 0; F, face = corner_keys(m), faces(m); shows = kept & (m.seen >= SEEN) & (m.C.max((1, 2)) >= .004) & (m.glow < .02) & (m.mat != MATERIALS['sign']); area = np.linalg.norm(across(m.P.astype(float)), axis=1) / 2
    for f in np.unique(face[shows]):
        t = np.flatnonzero(face == f); mine, rest = t[kept[t]], t[~kept[t]]; want = min(np.median(m.wide[mine]), .0905); a, box = area[mine].sum(), m.P[mine].reshape(-1, 3); lo, hi = box.min(0), box.max(0); at = set(F[mine].ravel().tolist())
        while len(rest) and a / np.linalg.norm(hi - lo) < want - .001:
            near = [x for x in rest.tolist() if at & set(F[x].tolist())]
            if not near: break
            new = [(a + area[x]) / np.linalg.norm(np.maximum(hi, m.P[x].max(0)) - np.minimum(lo, m.P[x].min(0))) for x in near]; i = int(np.argmin(np.abs(np.array(new) - want))); x = near[i]
            if new[i] < a / np.linalg.norm(hi - lo) + 1e-5: break
            kept[x] = True; a += area[x]; lo, hi = np.minimum(lo, m.P[x].min(0)), np.maximum(hi, m.P[x].max(0)); at |= set(F[x].tolist()); rest = rest[rest != x]; more += 1
    print(f'  {more} hidden sides stay'); return kept


def lighten(k, *layers):
    """k: the finished car. layers: what draws the coarse skin, the lining and the walls inside of it, all of them dark. Whoever looks through a gap shall see those, and never the other side of the car."""
    start = time.time(); say = lambda *a: print(f'{time.time() - start:4.0f} s ', *a, flush=True); static = k.nodes['static']; count = lambda: sum(len(P) for P in static.P) // 3; ends = [count()]
    for layer in layers: layer(k); ends.append(count())
    studio, parts = Studio(k), []
    for i, name in enumerate(studio.names):
        a = {q: np.concatenate(getattr(k.nodes[name], q)) for q in ('P', 'N', 'C', 'gloss', 'glow', 'mat')}; n = len(a['P']) // 3; kind = np.repeat(np.arange(len(ends)), np.diff([0] + ends)) if i == 0 else np.zeros(n, int)
        parts.append({**{q: a[q].reshape(-1, 3, 3) for q in ('P', 'N', 'C')}, **{q: a[q][::3] for q in ('gloss', 'glow', 'mat')}, 'node': np.full(n, i), 'kind': kind})
    m = Mesh({q: np.concatenate([p[q] for p in parts]) for q in parts[0]}); before = (m.kind == PANEL).sum()
    def put():
        """Back into the kit."""
        for i, name in enumerate(studio.names):
            u, a = k.nodes[name], m.only(m.node == i); u.small = [np.zeros(len(a.P) * 3, bool)]; [setattr(u, q, [a[q].reshape(-1, 3).astype('f')]) for q in ('P', 'N', 'C')]; [setattr(u, q, [np.repeat(a[q], 3).astype(t)]) for q, t in (('gloss', 'f'), ('glow', 'f'), ('mat', 'u1'))]
        k.save()
    def neighbors(bad, step): at = numbered(np.round(m.P.reshape(-1, 3) / step))[1].reshape(-1, 3); touched = np.zeros(at.max() + 1, bool); touched[at[bad]] = True; return touched[at]          # which corners are also corners of the bad ones
    dark = m.kind >= LINING; bad = np.zeros(len(m.P), bool); bad[dark] = studio.hiders(m, dark); bad |= (m.kind == LINING) & neighbors(bad, 1e-4).any(1); m = m.only(~bad); say(f'{bad.sum()} triangles of the lining would hide something')
    put(); bake.start(96, k.name); M = np.array(studio.rest)[np.repeat(m.node, 3)]; m['sky'] = bake.light((M[:, :3, :3] @ m.P.reshape(-1, 3, 1))[..., 0] + M[:, :3, 3], unit((m.N.reshape(-1, 1, 3) @ np.linalg.inv(M[:, :3, :3]))[:, 0]))[0].reshape(-1, 3, 3)
    m['seen'] = studio.shown(m, 10, 24); m['wide'] = as_seen(m, studio); say('seen'); m = eased(m, studio); say('eased')
    for _ in range(8):          # the lining was made for the panels as they were: where it lies in front of a simpler one now, it moves inward
        dark = np.isin(m.kind, (SHELL, LINING)); bad = np.zeros(len(m.P), bool); bad[dark] = studio.hiders(m, dark, .03, 1)
        if not bad.any(): break
        m['P'] = m.P - m.N * (neighbors(bad, 1e-5) & dark[:, None])[..., None] * .003
    say('lining in place'); front, back = cover(m, studio); front = widen(m, front); b = m.only(back)
    m = m.only(front).plus(b.but(P=b.P[:, ::-1], N=-b.N[:, ::-1], C=np.tile(DARK, (len(b.P), 3, 1)), gloss=b.gloss * 0, glow=b.glow * 0, mat=b.mat * 0 + MATERIALS['plain'])); put(); say(f'{before} triangles before, {len(m.P)} now, {len(m.P) + 3 * (m.node == studio.wheel).sum()} with all four wheels')
