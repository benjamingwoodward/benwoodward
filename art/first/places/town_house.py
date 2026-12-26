"""Timber houses of the old town: the parts they are made of, and one house function with many options.

A house is drawn with its front wall along x at y = 0, facing -y, and goes back along +y. z = 0 is the ground
floor. The stone footing under it reaches down to whatever slope the house stands on.

Everything here is made to be painted. The painter lays brush strokes along every face, so a wall is one surface
whose pieces share their corners, a trim is one long strip, and faces that nobody can see are left out.
"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from parts import *
from island import ground

STEP = .85                                             # walls have a corner at least this often, so that lamplight can fade across them


# ---------- color ----------
def rgb(color):
    """A palette color as linear light. Multiply it to make it darker or lighter."""
    return lin(color) if isinstance(color, str) else np.asarray(color, float)

def blend(a, b, t): return rgb(a) * (1 - t) + rgb(b) * t

HONEY, EMBER = '#ff9a30', '#ee6c1a'                     # for things that shine. Mixed deeper than they should look, because strong light bleaches paint

def smooth(a, b, x): t = min(max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t)


# ---------- many faces at once ----------
PHI = (1 + 5 ** .5) / 2                                # a ball from twenty faces, for snowballs and loaves. ROUND has eighty, for bulbs
BALL = np.array([(-1, PHI, 0), (1, PHI, 0), (-1, -PHI, 0), (1, -PHI, 0), (0, -1, PHI), (0, 1, PHI), (0, -1, -PHI), (0, 1, -PHI), (PHI, 0, -1), (PHI, 0, 1), (-PHI, 0, -1), (-PHI, 0, 1)]) / math.hypot(1, PHI)
BALL_FACES = np.array([(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)])
ROUND = np.array([q for a, b, c in BALL[BALL_FACES] for q in ((a, a + b, a + c), (b, b + c, a + b), (c, a + c, b + c), (a + b, b + c, a + c))]); ROUND = (ROUND / np.linalg.norm(ROUND, axis=2)[..., None]).reshape(-1, 3)

def emit(k, P, N, C, m='wood', gloss=0, glow=0):
    """Hand finished corners to the kit, moved to where we are drawing."""
    if not len(P): return
    W = np.array(k.stack[-1]); P = np.asarray(P, float) @ W[:3, :3].T + W[:3, 3]
    N = np.asarray(N, float) @ np.linalg.inv(W[:3, :3]); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9
    full = lambda v, t='f': np.full(len(P), v, t)
    for key, v in (('P', P.astype('f')), ('N', N.astype('f')), ('C', np.clip(C, 0, 1).astype('f')), ('gloss', full(gloss)), ('glow', full(glow)),
                   ('mat', full(MATERIALS[m], 'u1')), ('small', full(k.is_small, '?'))): getattr(k.cur, key).append(v)

def turned(u, v, out):
    """Does the corner order that spans u and v face toward `out`?"""
    return (u[1] * v[2] - u[2] * v[1]) * out[0] + (u[2] * v[0] - u[0] * v[2]) * out[1] + (u[0] * v[1] - u[1] * v[0]) * out[2] >= 0

class Faces:
    """Collects plain faces that share a material. `out` says roughly which way a face looks, so nobody has to think about winding."""
    def __init__(self): self.P, self.C, self.bulbs = [], [], []

    def tri(self, a, b, c, col, out):
        if not turned([b[i] - a[i] for i in (0, 1, 2)], [c[i] - a[i] for i in (0, 1, 2)], out): b, c = c, b
        self.P += (a, b, c); self.C += [col] * 3

    def quad(self, a, b, c, d, col, out):
        if not turned([c[i] - a[i] for i in (0, 1, 2)], [d[i] - b[i] for i in (0, 1, 2)], out): b, d = d, b
        self.P += (a, b, c, a, c, d); self.C += [col] * 6

    def board(self, x0, x1, z0, z1, y, col, back=0., sides='long', cut=1.1):
        """A board on a wall that faces -y: its front at y, its edges reaching to `back`.
        sides: 'long' (the two long edges), 'all', 'none', or some of the letters l r b t (left, right, bottom, top)."""
        w, h = x1 - x0, z1 - z0; lies = w >= h; sides = dict(long='bt' if lies else 'lr', all='lrbt', none='').get(sides, sides)
        n = max(1, round((w if lies else h) / cut))
        for i in range(n):
            a, b = i / n, (i + 1) / n
            X, Z = ((x0 + w * a, x0 + w * b), (z0, z1)) if lies else ((x0, x1), (z0 + h * a, z0 + h * b))
            self.quad((X[0], y, Z[0]), (X[1], y, Z[0]), (X[1], y, Z[1]), (X[0], y, Z[1]), col, (0, -1, 0))
        for x, s in ((x0, 'l'), (x1, 'r')):
            if s in sides: self.quad((x, y, z0), (x, y, z1), (x, back, z1), (x, back, z0), col, (-1 if s == 'l' else 1, 0, 0))
        for z, s in ((z0, 'b'), (z1, 't')):
            if s in sides: self.quad((x0, y, z), (x1, y, z), (x1, back, z), (x0, back, z), col, (0, 0, -1 if s == 'b' else 1))

    def block(self, x0, x1, y0, y1, z0, z1, col, sides='flrt'):
        """A box, only with the sides that show: front, back (k), left, right, top, bottom."""
        X, Y, Z = (x0, x1), (y0, y1), (z0, z1)
        for s, axis, i, out in (('f', 1, 0, (0, -1, 0)), ('k', 1, 1, (0, 1, 0)), ('l', 0, 0, (-1, 0, 0)), ('r', 0, 1, (1, 0, 0)), ('t', 2, 1, (0, 0, 1)), ('b', 2, 0, (0, 0, -1))):
            if s not in sides: continue
            u, v = [a for a in (0, 1, 2) if a != axis]; corner = []
            for p, q in ((0, 0), (1, 0), (1, 1), (0, 1)): c = [0, 0, 0]; c[axis], c[u], c[v] = (X, Y, Z)[axis][i], (X, Y, Z)[u][p], (X, Y, Z)[v][q]; corner.append(tuple(c))
            self.quad(*corner, col, out)

    def cutout(self, outline, y0, y1, col, edge=True):
        """A flat shape sawn from a board: (x, z) points around a middle that sees them all."""
        cx, cz = (sum(p[i] for p in outline) / len(outline) for i in (0, 1)); s = -1 if y1 < y0 else 1
        for (x0, z0), (x1, z1) in zip(outline, outline[1:] + outline[:1]):
            self.tri((cx, y1, cz), (x0, y1, z0), (x1, y1, z1), col, (0, s, 0))
            if edge: self.quad((x0, y0, z0), (x1, y0, z1), (x1, y1, z1), (x0, y1, z0), col, ((x0 + x1) / 2 - cx, 0, (z0 + z1) / 2 - cz))

    def bulb(self, x, y, z, r=.06, col=HONEY):
        """A small round light. Nothing shades it, so its outline has to be round."""
        self.bulbs.append((ROUND * r + (x, y, z), rgb(col)))

    def draw(self, k, m='wood', gloss=0, glow=0):
        for P, c in self.bulbs: emit(k, P, ROUND, np.tile(c, (len(P), 1)), m, gloss, glow)
        if not self.P: return
        t = np.array(self.P, float).reshape(-1, 3, 3); N = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); L = np.linalg.norm(N, axis=1); ok = L > 1e-9
        emit(k, t[ok].reshape(-1, 3), np.repeat(N[ok] / L[ok][:, None], 3, 0), np.array(self.C, float).reshape(-1, 3, 3)[ok].reshape(-1, 3), m, gloss, glow)

def sheet(k, G, col='snow', m='snow', out=(0, 0, 1), gloss=0, glow=0, loop=False):
    """A soft surface through rows of points, shaded smoothly. loop: the last point of each row is the first one again."""
    G = np.asarray(G, float); a, b, c, d = G[:-1, :-1], G[1:, :-1], G[1:, 1:], G[:-1, 1:]; f = np.cross(c - a, d - b); N = np.zeros_like(G)
    for i, j in ((0, 0), (1, 0), (1, 1), (0, 1)): N[i:i + f.shape[0], j:j + f.shape[1]] += f
    if loop: N[:, 0] = N[:, -1] = N[:, 0] + N[:, -1]
    if (f.reshape(-1, 3).sum(0) @ np.asarray(out, float)) < 0: N, G = -N[:, ::-1], G[:, ::-1]
    n, w = G.shape[:2]; i = (np.arange(n - 1)[:, None] * w + np.arange(w - 1)).ravel(); P, N = G.reshape(-1, 3), N.reshape(-1, 3)
    T = np.concatenate([np.stack([i, i + w, i + w + 1], 1), np.stack([i, i + w + 1, i + 1], 1)]); t = P[T]
    T = T[np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1) > 1e-7].ravel(); emit(k, P[T], N[T], np.tile(rgb(col), (len(T), 1)), m, gloss, glow)


def hinged(k, name, x, y, z, rz=0):
    """A piece that can move by itself, drawn around the point it hangs from. The kit wants to know that point in the plan, not in the house."""
    d = k.direction(1, 0); return k.node(name, k.point(x, y, z), (0, 0, math.degrees(math.atan2(d[1], d[0])) + rz))


# ---------- old houses are never straight ----------
@contextmanager
def settled(k, lean=0, tilt=0, sag=0, w=4., d=4., h=5., seed=0):
    """Bends everything drawn inside, windows and lamps too, and puts moving pieces where their house has gone. lean: meters sideways per meter of height. tilt: how far
    the floors slope along the front. sag: how deep the middle of the house has sunk."""
    u, M, start = k.cur, np.array(k.stack[-1]), len(k.cur.P); back = np.linalg.inv(M); q = random.Random(seed); a, b, c = (q.uniform(0, 6.28) for _ in range(3))
    first, old = {key: len(k.meta[key]) for key in ('windows', 'lamps', 'panels', 'spots')}, set(k.nodes)
    def bend(P):
        x, y, z = P.T; up = np.clip(z / 1.1, 0, 1); up = up * up * (3 - 2 * up); high = np.clip(z / h, 0, 1.5)
        soft = .014 * np.sin(1.9 * x + .8 * z + a) + .010 * np.sin(1.1 * y - 1.3 * z + b)
        sunk = sag * (1 - (2 * x / w) ** 2) * (.45 + .55 * high) + sag * .5 * (1 - (2 * y / d - 1) ** 2) * high
        return np.stack([x + lean * np.maximum(z, 0) + up * .012 * np.sin(1.5 * z + c), y + up * soft * .6, z + up * (tilt * x - sunk + soft)], 1)
    yield
    move = lambda P: bend(P @ back[:3, :3].T + back[:3, 3]) @ M[:3, :3].T + M[:3, 3]
    for i in range(start, len(u.P)): u.P[i] = move(u.P[i].astype(float)).astype('f')
    for key, n in first.items():
        for e in k.meta[key][n:]:
            at = np.array(e['at'], float)
            for r in ('r', 'u'):                        # directions of windows and panels. The r of a lamp is a number: how far it reaches
                if isinstance(e.get(r), list): v = np.array(e[r], float) * .2; v = move((at + v)[None])[0] - move((at - v)[None])[0]; e[r] = [round(float(t), 4) for t in v / np.linalg.norm(v)]
            if 'n' in e: v = np.cross(e['r'], e['u']); e['n'] = [round(float(t), 4) for t in v / np.linalg.norm(v)]
            e['at'] = [round(float(t), 3) for t in move(at[None])[0]]
    for name in k.nodes.keys() - old:
        n = k.nodes[name]; R = np.array(k.rest(n)); at = R[:3, 3]; a, x, z = move(np.stack([at, at + R[:3, 0] * .3, at + R[:3, 2] * .3])); x, z = (x - a) / np.linalg.norm(x - a), z - a; y = np.cross(z, x); y /= np.linalg.norm(y)
        n.at, n.rot = tuple(float(t) for t in a), tuple(math.degrees(t) for t in Matrix(np.stack([x, y, np.cross(x, y)], 1).tolist()).to_euler())


# ---------- walls ----------
class Outline:
    """The shape of a wall seen from the front: straight sides up to the eaves, then whatever the roof does."""
    def __init__(self, points): self.points = points; self.x, self.z = np.array(points, float).T; self.peak = int(np.argmax(self.z)); self.height = float(self.z.max()); self.width = float(self.x.max() - self.x.min())
    def top(self, x): return float(np.interp(x, self.x, self.z))
    def span(self, z):
        z, i = min(z, self.height - 1e-6), self.peak; return float(np.interp(z, self.z[:i + 1], self.x[:i + 1])), float(np.interp(z, self.z[i:][::-1], self.x[i:][::-1]))

def outline(w, h, pitch=0, kind='gable'):
    """Wall shapes: flat top, a pointed gable, or the bent gable of a mansard roof."""
    if not pitch: return Outline([(-w / 2, h), (w / 2, h)])
    if kind == 'mansard': a, b = w * .17, w * .17 * math.tan(math.radians(68)); return Outline([(-w / 2, h), (-w / 2 + a, h + b), (0, h + b + (w / 2 - a) * math.tan(math.radians(pitch))), (w / 2 - a, h + b), (w / 2, h)])
    return Outline([(-w / 2, h), (0, h + math.tan(math.radians(pitch)) * w / 2), (w / 2, h)])

def ruled(values, step):
    """Grid lines through all these values, with more of them where the gaps are wide. The first and last value always stay."""
    V = sorted(values); V = [V[0]] + [v for v in V[1:-1] if v - V[0] > .02 and V[-1] - v > .02] + [V[-1]]; keep = [V[0]]
    for v in V[1:-1]:
        if v - keep[-1] > .02: keep.append(v)
    keep.append(V[-1]); out = [keep[0]]
    for a, b in zip(keep, keep[1:]): n = max(1, round((b - a) / step)); out += [a + (b - a) * i / n for i in range(1, n + 1)]
    return out

def cladding(k, shape, z0, z1, paint, how='boards', holes=(), step=STEP):
    """One zone of a wall as a single surface, open where windows and doors are. Its pieces share all their corners.
    how: 'boards' (upright), 'wood' (boards that lie along the wall, if the zone is wider than high) or 'plaster'."""
    z1 = min(z1, shape.height); holes = [h for h in holes if h[2] < z1 and h[3] > z0]; F, col = Faces(), rgb(paint); half = shape.width / 2
    X = ruled([-half, half] + [h[i] for h in holes for i in (0, 1)], step); Z = ruled([z0, z1] + [h[i] for h in holes for i in (2, 3) if z0 < h[i] < z1], step)
    slopes = [(a, b) for a, b in zip(shape.points, shape.points[1:])] if z1 > min(shape.z) + .01 else []
    for xa, xb in zip(X, X[1:]):
        for za, zb in zip(Z, Z[1:]):
            if any(h[0] < (xa + xb) / 2 < h[1] and h[2] < (za + zb) / 2 < h[3] for h in holes): continue
            P = [(xa, za), (xb, za), (xb, zb), (xa, zb)]
            for (x0, h0), (x1, h1) in slopes:           # cut off what lies above the roof
                over = lambda p: (p[1] - h0) * (x1 - x0) - (p[0] - x0) * (h1 - h0); Q = []
                for p, q in zip(P, P[1:] + P[:1]):
                    a, b = over(p), over(q)
                    if a <= 1e-9: Q.append(p)
                    if a * b < -1e-12: t = a / (a - b); Q.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
                P = Q
            for i in range(1, len(P) - 1): F.tri((P[0][0], 0, P[0][1]), (P[i][0], 0, P[i][1]), (P[i + 1][0], 0, P[i + 1][1]), col, (0, -1, 0))
    F.draw(k, how)

def footing(k, w, drop):
    """The granite under a wall w wide. drop(x): how far below the floor the ground is there (a negative number)."""
    proud = .06; X = ruled([-w / 2 - proud, w / 2 + proud], STEP); low = [min(drop(x), -.1) - .3 for x in X]; F = Faces(); c = rgb('stone2')
    for a, b, p, q in zip(X, X[1:], low, low[1:]): F.quad((a, -proud, p), (b, -proud, q), (b, -proud, 0), (a, -proud, 0), c, (0, -1, 0))
    F.draw(k, 'stone')


# ---------- snow ----------
def pillow(k, x, y, z, w, d, t=.08, seed=0):
    """A soft cushion of snow on a ledge: w along x, d along y, t thick."""
    q = random.Random(seed); n = max(1, round(w / .7)); e = min(.10, w * .22)
    U = [(0, 0), (e * .35, .7)] + [(e + (w - 2 * e) * i / n, q.uniform(.86, 1.12)) for i in range(n + 1)] + [(w - e * .35, .7), (w, 0)]
    sheet(k, [[(x - w / 2 + u, y + v * d, z + t * f * g) for v, f in ((-.5, 0), (-.54, .5), (-.30, 1.), (.5, .9))] for u, g in U])

BANK, AGAINST = ((-1., 0), (-.62, .55), (-.10, 1.), (.50, .72), (1., 0)), ((-1., .86), (-.72, 1.), (-.25, .74), (.30, .34), (1., 0))      # how a drift is shaped across: free, and leaning on a wall

def drift(k, points, wide=.45, high=.28, seed=0, floor=None, shape=BANK):
    """Snow that was shovelled or blown into a bank along a line of (x, y) points. floor(x, y) gives the height of the ground."""
    q = random.Random(seed); P = [Vector((x, y, 0)) for x, y in points]; L = [0.]
    for a, b in zip(P, P[1:]): L.append(L[-1] + (b - a).length)
    n = max(3, round(L[-1] / .55)); a, b, c = (q.uniform(0, 6.28) for _ in range(3)); rows = []
    for i in range(n + 1):
        s = L[-1] * i / n; j = max(0, min(len(P) - 2, sum(v <= s for v in L) - 1)); p = P[j].lerp(P[j + 1], (s - L[j]) / max(L[j + 1] - L[j], 1e-6))
        d = (P[j + 1] - P[j]).normalized(); side = Vector((d.y, -d.x, 0)); end = max(math.sin(math.pi * i / n), 0) ** .45
        w = wide * (.76 + .24 * math.sin(s * 1.7 + a)) * (.4 + .6 * end); h = high * (.72 + .30 * math.sin(s * 2.3 + c) + .12 * math.sin(s * 4.4 + b)) * end; row = []
        for v, e in shape: r = p + side * (v * w); row.append((r.x, r.y, (floor(r.x, r.y) if floor else 0) + h * e - (.08 if not e else 0)))
        rows.append(row)
    sheet(k, rows)

def roof_line(span, h, pitch, over=.34, kind='gable'):
    """The line the top of a roof draws from eaves to eaves. The lowest part is a little flatter, as on old roofs."""
    t = lambda a: math.tan(math.radians(a)); e = span / 2 + over; up = .08 / math.cos(math.radians(pitch))
    if kind == 'mansard': a = span * .17; f = h + a * t(68) + up; return [(-e, h - .02), (-span / 2 + .02, h + .24), (-span / 2 + a - .05, f), (0, f + (span / 2 - a + .05) * t(pitch)), (span / 2 - a + .05, f), (span / 2 - .02, h + .24), (e, h - .02)]
    f = span / 2 - .30; top = h + t(pitch) * span / 2 + up; zf = top - t(pitch) * f; return [(-e, zf - t(pitch - 11) * (e - f)), (-f, zf), (0, top), (f, zf), (e, zf - t(pitch - 11) * (e - f))]

def dense(line, step):
    """More points along a line, with the direction square to it."""
    P = [line[0]]
    for a, b in zip(line, line[1:]): n = max(1, round(math.dist(a, b) / step)); P += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(1, n + 1)]
    P = np.array(P); d = np.gradient(P, axis=0); d /= np.hypot(*d.T)[:, None]; return P, np.stack([-d[:, 1], d[:, 0]], 1)

def snow_cover(k, line, y0, y1, t=.26, hang=.16, rake=.12, seed=0, melt=()):
    """Deep soft snow over a roof whose ridge runs along y. It bulges over the eaves in slow waves and is round at every edge.
    melt: (x, y, radius) spots where a warm chimney has thinned it."""
    q = np.random.RandomState(seed); P, N = dense(line, .62); a = q.uniform(0, 6.28, 6); m = max(1, round((y1 - y0) / .62)); G = []
    for y, f in [(y0 + .02, 0.), (y0 - rake, .42), (y0 - rake * .55, .86)] + [(y0 + .16 + (y1 - y0 - .32) * i / m, 1.) for i in range(m + 1)] + [(y1 + rake * .55, .86), (y1 + rake, .42), (y1 - .02, 0.)]:
        edges = []
        for e, i, d in ((0, 0, -1), (2, -1, 1)):
            h = max(hang * (.72 + .36 * math.sin(1.25 * y + a[e]) + .16 * math.sin(3.1 * y + a[e + 1])), .05) * (.5 + .5 * f); way = np.array([N[i][1], -N[i][0]]) * d; edge = []
            for go, up, low in ((-.14, -.02, 0), (h * .85, .02, .30), (h, .42, .22), (h * .45, .88, 0)): p = P[i] + way * go + N[i] * t * up * max(f, .04); edge.append((p[0], y, p[1] - low * h))
            edges.append(edge)
        body = []
        for i in range(1, len(P) - 1):
            th = t * f * (.96 + .13 * math.sin(1.4 * i + .9 * y + a[4]) + .07 * math.sin(2.6 * y - 1.1 * i + a[5]))
            for mx, my, mr in melt: th *= .25 + .75 * smooth(mr * .5, mr * 1.8, math.hypot(P[i][0] - mx, y - my))
            p = P[i] + N[i] * th; body.append((p[0], y, p[1]))
        G.append(edges[0] + body + edges[1][::-1])
    sheet(k, G)

def icicles_at(k, x, y, z, w=.7, n=5, long=.34, seed=0):
    """A few icicles, kept to one place where water drips."""
    q = random.Random(seed); F = Faces(); c = rgb('ice')
    for i in range(n):
        u, l, r = x - w / 2 + w * (i + q.uniform(.1, .9)) / n, long * q.uniform(.35, 1), q.uniform(.028, .042)
        for j in range(3): a, b = j * math.tau / 3, (j + 1) * math.tau / 3; F.tri((u + r * math.cos(a), y + r * math.sin(a), z), (u + r * math.cos(b), y + r * math.sin(b), z), (u, y, z - l), c, (math.cos((a + b) / 2), math.sin((a + b) / 2), 0))
    F.draw(k, 'ice', gloss=.7, glow=.06)


# ---------- roofs ----------
def gable_roof(k, span, h, y0, y1, pitch=46, over=.34, rake=.24, kind='gable', col='char', trim='white', snow=.26, hang=.16, melt=(), seed=0):
    """White boards along the edges, a dark lip above them and deep snow, ridge along y, over walls from y0 to y1 with eaves at h.
    Returns the height of the ridge. The roof itself is only drawn where the snow has slid off."""
    line = roof_line(span, h, pitch, over, kind); F, T, U = Faces(), Faces(), Faces(); c, white, under = rgb(col), rgb(trim), blend(trim, 'oak', .3) * .8
    a, b = y0 - rake, y1 + rake; Y = ruled([a, b], STEP); lip = .06; steep = kind == 'mansard'
    for i, ((xa, za), (xb, zb)) in enumerate(zip(line, line[1:])):
        out = (za - zb, 0, xb - xa)
        if steep and i not in (2, 3): [F.quad((xa, g, za), (xb, g, zb), (xb, w, zb), (xa, w, za), c, out) for g, w in zip(Y, Y[1:])]
        for y, s in ((a, -1), (b, 1)):                  # along the gable: a white board under a dark edge. Each slope gets its own, a hair apart, so that no board bends over the ridge
            v = y + s * .004 * (i % 2); g = y + s * (.03 + .004 * (i % 2))
            T.quad((xa, v, za - .22), (xb, v, zb - .22), (xb, v, zb - lip), (xa, v, za - lip), white, (0, s, 0))
            F.quad((xa, g, za - lip), (xb, g, zb - lip), (xb, g, zb + .02), (xa, g, za + .02), c, (0, s, 0))
            U.quad((xa, y, za - .16), (xb, y, zb - .16), (xb, y - s * rake, zb - .16), (xa, y - s * rake, za - .16), under, (0, 0, -1))
    for (x, z), s in ((line[0], -1), (line[-1], 1)):    # along the eaves
        for g, w in zip(Y, Y[1:]):
            T.quad((x, g, z - .17), (x, w, z - .17), (x, w, z - lip), (x, g, z - lip), white, (s, 0, 0)); F.quad((x + s * .03, g, z - lip), (x + s * .03, w, z - lip), (x + s * .03, w, z + .02), (x + s * .03, g, z + .02), c, (s, 0, 0))
            U.quad((x, g, z - .17), (x, w, z - .17), (s * span / 2, w, h - .02), (s * span / 2, g, h - .02), under, (0, 0, -1))
    F.draw(k, 'shingle'); T.draw(k, 'wood'); U.draw(k, 'wood')
    if snow and steep:
        e = .10; snow_cover(k, [(line[2][0] - e, line[2][1] - e * .5)] + line[2:5] + [(line[4][0] + e, line[4][1] - e * .5)], a, b, snow, hang * .75, .10, seed, melt)
        for (x, z), s in ((line[0], -1), (line[-1], 1)): gutter_snow(k, x - s * .10, a, b, z + .05, .24, .13, seed + s)
    elif snow: snow_cover(k, line, a, b, snow, hang, .12, seed, melt)
    return line[len(line) // 2][1]

def gutter_snow(k, x, y0, y1, z, w, t, seed=0):
    """Snow that stays along the foot of a steep roof."""
    q = random.Random(seed); n = max(2, round((y1 - y0) / .8)); R = [(y0, 0)] + [(y0 + .06 + (y1 - y0 - .12) * i / n, q.uniform(.7, 1.15)) for i in range(n + 1)] + [(y1, 0)]
    sheet(k, [[(x + v * w, y, z + t * e * f - .02) for v, e in ((-.5, 0), (-.42, .7), (.05, 1.), (.5, 0))] for y, f in R])

def inset(points, d):
    """Move every side of a polygon (counterclockwise) inward by d."""
    n = len(points); lines = []; out = []
    for (xa, ya), (xb, yb) in zip(points, points[1:] + points[:1]): L = math.hypot(xb - xa, yb - ya); nx, ny = -(yb - ya) / L, (xb - xa) / L; lines.append((nx, ny, nx * xa + ny * ya + d))
    for i in range(n): (a, b, c), (p, q, r) = lines[i - 1], lines[i]; D = a * q - b * p; out.append(((c * q - b * r) / D, (a * r - c * p) / D))
    return out

def hip_roof(k, points, h, bend, ridge, over=.34, col='char', trim='white', snow=.24, hang=.14, seed=0):
    """A mansard roof over any outline: from every wall it rises steeply by `bend` (in, up), then flat under the snow to the ridge.
    points: the walls, counterclockwise. ridge: the two ends of the top, (x, y, z)."""
    q = random.Random(seed); F, T, U = Faces(), Faces(), Faces(); c, n = rgb(col), len(points); mx, my = (sum(p[i] for p in points) / n for i in (0, 1)); line = lambda a, b, t: tuple(a[i] + (b[i] - a[i]) * t for i in (0, 1, 2)); lift = lambda p, z: (p[0], p[1], p[2] + z)
    foot, brow = [(*p, h - .02) for p in inset(points, -over)], [(*p, h + bend[1]) for p in inset(points, bend[0])]
    for i in range(n):
        j = (i + 1) % n; out = (points[j][1] - points[i][1], points[i][0] - points[j][0], .6); cut = max(1, round(math.dist(foot[i], foot[j]) / STEP)); wall_top = [(*points[a], h - .04) for a in (i, j)]
        for v in range(cut):
            a, b = line(foot[i], foot[j], v / cut), line(foot[i], foot[j], (v + 1) / cut); e, g = line(brow[i], brow[j], v / cut), line(brow[i], brow[j], (v + 1) / cut)
            F.quad(a, b, line(b, g, .5), line(a, e, .5), c, out); F.quad(line(a, e, .5), line(b, g, .5), g, e, c, out)
            F.quad(lift(a, .02), lift(b, .02), lift(b, -.05), lift(a, -.05), c, out); T.quad(lift(a, -.05), lift(b, -.05), lift(b, -.17), lift(a, -.17), rgb(trim), out)
            U.quad(lift(a, -.17), lift(b, -.17), line(*wall_top, (v + 1) / cut), line(*wall_top, v / cut), blend(trim, 'oak', .3) * .8, (0, 0, -1))
    F.draw(k, 'shingle'); T.draw(k, 'wood'); U.draw(k, 'wood'); near = [min(ridge, key=lambda r: math.dist(r[:2], p[:2])) for p in brow]; ph = [q.uniform(0, 6) for _ in range(3)]; G, corners = [], []
    for i in range(n): cut = max(1, round(math.dist(brow[i], brow[(i + 1) % n]) / .7)); corners += [(i, v / cut) for v in range(cut)]
    for i, t in corners + corners[:1]:                  # walk around the brow and draw the snow from its lip up to the ridge
        j = (i + 1) % n; a, b = line(brow[i], brow[j], t), line(near[i], near[j], t); o = Vector((a[0] - mx, a[1] - my, 0)).normalized(); w = i * 3.1 + t * 2.2
        lip = hang * (.8 + .30 * math.sin(w * 1.9 + ph[0]) + .15 * math.sin(w * 4.3 + ph[1])); s = snow * (1 + .10 * math.sin(w * 1.3 + ph[2])); at = lambda go, up: (a[0] + o.x * go, a[1] + o.y * go, a[2] + up)
        G.append([at(-.10, -.02), at(lip * .8, -.06), at(lip, s * .40), at(lip * .4, s * .90)] + [(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f + s * 1.08) for f in (.25, .62)] + [(b[0], b[1], b[2] + s)])
    sheet(k, [list(row) for row in zip(*G)], loop=True)
    for i in range(n):                                  # and what has stayed along its foot
        a, b = Vector(foot[i]), Vector(foot[(i + 1) % n]); d = (b - a).normalized(); o = Vector((d.y, -d.x, 0)); m_ = max(1, round((b - a).length / .8)); rows = []
        for v in range(m_ + 1): p = a.lerp(b, v / m_); f = q.uniform(.75, 1.15); rows.append([(p.x + o.x * g, p.y + o.y * g, p.z + e * f) for g, e in ((.03, 0), (.05, .09), (-.08, .15), (-.22, .16))])
        sheet(k, rows)


# ---------- windows and doors ----------
def paper_star(k, x, z, r=.18, y=-.01, col=('red', 'falu'), rays=7, glow=.45):
    """A folded paper star with a bulb in it, hung in windows and over streets from Advent on. col: its light and its shaded folds."""
    F = Faces(); P = [(q * math.sin(i * math.pi / rays), q * math.cos(i * math.pi / rays)) for i in range(2 * rays) for q in (r * (.44 if i % 2 else 1),)]
    for i in range(2 * rays): a, b = P[i], P[(i + 1) % len(P)]; F.tri((x, y - r * .16, z), (x + a[0], y, z + a[1]), (x + b[0], y, z + b[1]), rgb(col[i % 2]), (0, -1, 0))
    F.draw(k, 'sign', glow=glow)

def candle_bow(k, x, z, w=.56, y=-.01, col='walnut'):
    """Seven electric candles on a wooden arch: in every Finnish window in December."""
    F, L = Faces(), Faces(); c = rgb(col); F.board(x - w / 2, x + w / 2, z, z + .05, y, c, sides='none')
    for s in (-1, 1): F.quad((x + s * w * .48, y, z + .05), (x, y, z + .22), (x, y, z + .155), (x + s * w * .39, y, z + .05), c, (0, -1, 0))
    for i in range(7):
        u = x + (i - 3) * w * .150; b = z + .05 + (3 - abs(i - 3)) * .052; F.board(u - .020, u + .020, b, b + .085, y - .005, rgb('red'), sides='none')
        for r, a, m, e, g, col in ((.040, .07, .125, .245, .008, EMBER), (.020, .085, .125, .195, .011, HONEY)): L.quad((u, y - g, b + a), (u + r, y - g, b + m), (u, y - g, b + e), (u - r, y - g, b + m), rgb(col), (0, -1, 0))
    F.draw(k, 'sign'); L.draw(k, 'sign', glow=.8)

def small_tree(k, x, z, h=.86, y=-.012):
    """A little Christmas tree on the window sill, with a star that nearly touches the top of the window."""
    F, L = Faces(), Faces(); w = h * .30; F.board(x - .07, x + .07, z, z + .12, y, rgb('red'), sides='none')
    for a, b, r, c in ((.12, .52, 1., 'spruce'), (.36, .74, .76, 'leaf'), (.58, .92, .52, 'spruce')): F.tri((x - w * r, y - .004 * a, z + h * a), (x + w * r, y - .004 * a, z + h * a), (x, y - .004 * a, z + h * b), blend(c, 'spruce', .5), (0, -1, 0))
    for u, v in ((-.55, .18), (.05, .25), (.55, .19), (-.30, .42), (.32, .44), (0, .62)): L.quad(*((x + u * w + a, y - .012, z + h * v + b) for a, b in ((0, -.036), (.036, 0), (0, .036), (-.036, 0))), rgb(HONEY), (0, -1, 0))
    F.draw(k, 'sign'); L.draw(k, 'sign', glow=1); paper_star(k, x, z + h * .95, .10, y - .01, (HONEY, EMBER), 5, 1)

def sitting_cat(k, x, z, s=1., y=-.012, col='#2b2430', way=1):
    """A cat on the window sill, dark against the light of the room. way: 1 looks to the right."""
    F = Faces(); P = lambda *q: [(x + way * u * s, z + v * s) for u, v in (q if way > 0 else q[::-1])]
    F.cutout(P((.17, 0), (.15, .12), (.10, .24), (.05, .33), (-.05, .33), (-.13, .20), (-.17, .08), (-.16, 0)), 0, y, rgb(col), edge=False)
    F.cutout(P((.155, .36), (.15, .44), (.14, .55), (.075, .485), (.015, .485), (-.045, .55), (-.055, .42), (-.03, .32), (.05, .28), (.12, .30)), 0, y - .004, rgb(col), edge=False)
    F.cutout(P((-.12, 0), (-.12, .05), (-.24, .06), (-.31, .14), (-.34, .11), (-.29, .01)), 0, y, rgb(col), edge=False); F.draw(k, 'sign')

def reading_lamp(k, x, z, y=-.012, col='red'):
    """A lamp with a colored shade on the window sill."""
    F, L = Faces(), Faces(); F.board(x - .025, x + .025, z + .02, z + .30, y, rgb('gold'), sides='none'); F.board(x - .09, x + .09, z, z + .04, y, rgb('gold'), sides='none')
    L.quad((x - .19, y - .01, z + .28), (x + .19, y - .01, z + .28), (x + .10, y - .01, z + .54), (x - .10, y - .01, z + .54), rgb(col), (0, -1, 0)); F.draw(k, 'sign'); L.draw(k, 'sign', glow=.12)

def pane_seed(q, curtains=None, sill=None):
    """The number of a window. The painter reads out of it what is behind the glass: which curtains hang there (0 to 3, or none) and what stands on the sill ('candles', 'plant' or nothing)."""
    while True:
        s = round(q.random(), 4); there, t = s * 13 % 1 > .25, s * 57 % 1
        if there == (curtains is not None) and (not there or int(s * 97) % 4 == curtains) and ('candles' if t < .42 else 'plant' if t < .75 else None) == sill: return s

GLASS = .08                                            # how deep a pane lies in the wall. Bars and curtains need 4 cm of air before it, because the painter puts thick strokes on glass

def window(k, x, z, w=.76, h=1.22, nx=2, nz=3, trim='white', head='cap', room='home', lit=1, snow=.09, deco=None, curtains=None, seed=0, far=False, blind=None):
    """A tall window: glass set back in the wall, thick glazing bars and a broad surround.
    head: 'cap', 'gable', 'crown' (sawn from a board) or 'plain'. deco: what stands in it, 'star', 'bow', 'both', 'tree', 'cat' or 'lamp'.
    lit=0: a dark room, where the star or the candles are the only light. blind: the name of a dark roller blind that covers the light until
    something rolls it up. far: for backs that are only seen from across the river."""
    q = random.Random(seed); F = Faces(); c = rgb(trim); x0, x1, z1, e = x - w / 2, x + w / 2, z + h, .115
    k.window(x, z, w, h, GLASS, room, lit, pane_seed(q, curtains, q.choice(('plant', None)) if deco == 'star' else None if deco else q.choice(('candles', 'candles', 'plant', None))), .2 if blind else .8)
    if blind:
        with hinged(k, blind, x, GLASS - .05, z1): B = Faces(); B.board(-w / 2 - .01, w / 2 + .01, -h - .01, 0, 0, rgb('#27356a'), sides='none', cut=9); B.draw(k, 'sign')
    y = -.03 if far else -.07
    F.board(x0 - e, x0, z, z1, y, c, sides='l', cut=2); F.board(x1, x1 + e, z, z1, y, c, sides='r', cut=2)
    if not far:                                         # the inside of the opening, which catches the light of the room
        for u, s in ((x0, 1), (x1, -1)): F.quad((u, y, z), (u, y, z1), (u, GLASS, z1), (u, GLASS, z), c, (s, 0, 0))
        F.quad((x0, y, z1), (x1, y, z1), (x1, GLASS, z1), (x0, GLASS, z1), c, (0, 0, -1))
    F.board(x0 - e, x1 + e, z1, z1 + .15, y - .005, c, sides='none' if far else 'lr'); F.board(x0 - e - .05, x1 + e + .05, z - .09, z, y - .05, c, sides='none' if far else 'lrb')
    for i in range(1, nx): u = x0 + w * i / nx; F.board(u - .028, u + .028, z, z1, .018, c, sides='none', cut=2)
    for i in range(1, nz): u = z + h * i / nz; F.board(x0, x1, u - .022, u + .022, .022, c, sides='none', cut=2)
    top = z1 + .15
    if head == 'cap' and not far: F.board(x0 - e - .07, x1 + e + .07, top, top + .06, -.17, c, sides='lrb'); top += .06
    if head == 'gable':
        W, r = w / 2 + e + .08, w * .34; F.tri((x - W + .06, y - .01, top), (x + W - .06, y - .01, top), (x, y - .01, top + r - .03), c, (0, -1, 0))
        for s in (-1, 1): a, b = (x + s * W, top - .02), (x, top + r); g = -.15 - .004 * (s > 0); F.quad((a[0], g, a[1]), (b[0], g, b[1]), (b[0], g, b[1] + .07), (a[0], g, a[1] + .07), c, (0, -1, 0)); F.quad((a[0], g, a[1]), (b[0], g, b[1]), (b[0], 0, b[1]), (a[0], 0, a[1]), c, (0, 0, -1))
    if head == 'crown':
        W, r = w / 2 + e, w * .24; F.cutout([(x + W * a, top + r * b) for a, b in ((1.06, 0), (1.04, .30), (.74, .36), (.50, .78), (.20, .84), (0, 1.25), (-.20, .84), (-.50, .78), (-.74, .36), (-1.04, .30), (-1.06, 0))], 0, y - .01, c)
    F.draw(k)
    if snow: pillow(k, x, y - .01, z - .005, w + 1.6 * e, .12, snow * .8, seed)
    if snow and not far:
        if head == 'cap': pillow(k, x, -.09, top - .005, w + 2 * e + .12, .18, snow * 1.3, seed + 1)
        if head == 'gable':
            for s in (-1, 1): sheet(k, [[(x + s * W * (1 - t), yy, top - .02 + (r + .02) * t + .065 + snow * f * g) for yy, f in ((-.155, 0), (-.165, .6), (-.10, 1), (0, .8))] for t, g in ((0, 0), (.08, .9), (1, 1.1))])
    if deco in ('star', 'both'): paper_star(k, x, z + h * .62, min(.22, w * .30), **({} if lit else dict(col=(HONEY, EMBER), glow=1)))
    if deco in ('bow', 'both'): candle_bow(k, x, z + .02, col='walnut' if lit else 'cream')
    if deco == 'tree': small_tree(k, x, z + .01, min(.90, h * .74))
    if deco == 'cat': sitting_cat(k, x - w * .10, z + .01, way=q.choice((-1, 1)))
    if deco == 'lamp': reading_lamp(k, x + w * .16, z + .01)

def shop_window(k, x, z=.52, w=1.7, h=1.32, trim='teal', name=None, letters='gold', show=None, room='shop', seed=0):
    """A shop front: a glazed bay you can look into, with goods on its floor, panels below and a name board above."""
    F, S = Faces(), Faces(); c = rgb(trim); deep, e = .40, .14; x0, x1, z1 = x - w / 2, x + w / 2, z + h; k.window(x, z, w, h, deep, room, 1, pane_seed(random.Random(seed)), .9)
    S.quad((x0, -.04, z), (x1, -.04, z), (x1, deep, z), (x0, deep, z), rgb('oak'), (0, 0, 1)); S.quad((x0, -.04, z1), (x1, -.04, z1), (x1, deep, z1), (x0, deep, z1), rgb('cream'), (0, 0, -1))
    for u, s in ((x0, 1), (x1, -1)): S.quad((u, -.04, z), (u, deep, z), (u, deep, z1), (u, -.04, z1), rgb('cream'), (s, 0, 0))
    for a, b, s in ((x0 - e, x0, 'l'), (x1, x1 + e, 'r')): F.board(a, b, z - .44, z1, -.09, c, sides=s)
    F.board(x0, x1, z - .44, z - .06, -.045, c * .8, sides='none'); F.board(x0 - e - .05, x1 + e + .05, z - .07, z + .02, -.17, c, sides='lrb'); n = 3 if w > 1.4 else 2
    for i in range(n): u = x0 + w * i / n; F.board(u + .09, u + w / n - .09, z - .36, z - .14, -.075, c * 1.15, back=-.045)
    for i in range(1, n): u = x0 + w * i / n; F.board(u - .028, u + .028, z, z1, -.03, c, sides='none', cut=2)
    F.board(x0, x1, z + h * .74, z + h * .74 + .055, -.035, c, sides='none'); b = .42 if name else .18
    F.board(x0 - e - .02, x1 + e + .02, z1, z1 + b, -.10, c, sides='lrb'); F.board(x0 - e - .11, x1 + e + .11, z1 + b, z1 + b + .08, -.24, c, sides='lrb'); F.draw(k); S.draw(k)
    if name: k.text(name, .35, .03, (x, -.114, z1 + b / 2 - .005), col=letters, font='cond', space=1.12, gloss=.5)
    pillow(k, x, -.13, z1 + b + .075, w + 2 * e + .22, .25, .14, seed); pillow(k, x, -.11, z + .015, w + e, .12, .05, seed + 1); k.lamp(x, .16, z1 - .10, 2.3, p=.38, size=.05, halo=0)
    if show:
        with k.at(x, 0, z): show(w, deep)

def door(k, x, w=1.10, h=1.92, leaves=2, col='teal', trim='white', hood='cap', room='home', seed=0, wreath=False, glazed=False):
    """Panelled doors set back into the wall, a row of glass above them, and a white surround with a little hood. glazed: shop doors, with a tall pane in every leaf."""
    F, D = Faces(), Faces(); c, dc = rgb(trim), rgb(col); y, e, fan = .06, .15, .34; x0, x1 = x - w / 2, x + w / 2; top = h + fan + .09; L = w / leaves
    for i in range(leaves):
        a, b = x0 + L * i, x0 + L * (i + 1); g, f = h * .37, h * .93
        if not glazed: D.board(a, b, 0, h, y, dc, sides='none')
        else:
            D.board(a, b, 0, g, y, dc, sides='none'); D.board(a, b, f, h, y, dc, sides='none'); D.board(a, a + .12, g, f, y, dc, sides='none', cut=2); D.board(b - .12, b, g, f, y, dc, sides='none', cut=2)
            k.window(a + L / 2, g, L - .24, f - g, y + .04, 'shop', 1, pane_seed(random.Random(seed + i)), .9)
            if not wreath: D.board(a + .12, b - .12, g + (f - g) * .64, g + (f - g) * .64 + .045, y - .005, dc, sides='none')
        for g, f in ((.10, .28),) if glazed else ((.10, .28), (.35, .62), (.69, .93)): D.board(a + .09, b - .09, h * g, h * f, y - .025, dc * 1.22, sides='none')
    if leaves == 2: D.board(x - .03, x + .03, 0, h, y - .04, dc * .85, back=y)
    F.board(x0, x1, h, h + .09, y - .05, c, back=y); k.window(x, h + .09, w, fan, y + .02, room, 1, pane_seed(random.Random(seed)), .5)
    for i in range(1, 4): a = math.pi * i / 4; r = min(w / 2 / max(abs(math.cos(a)), 1e-3), fan / math.sin(a)); u, v = math.cos(a) * r, math.sin(a) * r; s, t = .018 * math.sin(a), .018 * math.cos(a); F.quad((x - s, y - .02, h + .09 + t), (x + s, y - .02, h + .09 - t), (x + u + s, y - .02, h + .09 + v - t), (x + u - s, y - .02, h + .09 + v + t), c, (0, -1, 0))
    F.quad((x0, -.05, .01), (x1, -.05, .01), (x1, y, .01), (x0, y, .01), rgb('walnut'), (0, 0, 1))
    for a, b, s in ((x0 - e, x0, 1), (x1, x1 + e, -1)): F.board(a, b, 0, top, -.08, c, sides='l' if s > 0 else 'r'); u = x0 if s > 0 else x1; F.quad((u, -.08, 0), (u, -.08, top), (u, y, top), (u, y, 0), c, (s, 0, 0))
    F.board(x0 - e, x1 + e, top, top + .18, -.09, c, sides='lr'); F.quad((x0, -.09, top), (x1, -.09, top), (x1, y, top), (x0, y, top), c, (0, 0, -1)); W = w / 2 + e
    if hood == 'cap':
        F.board(x - W - .10, x + W + .10, top + .18, top + .25, -.30, c, sides='lrb')
        for s in (-1, 1): a = x + s * (W - .06); F.block(a - .045, a + .045, -.22, -.09, top + .02, top + .18, c, 'flrb')
        pillow(k, x, -.15, top + .245, 2 * W + .20, .30, .16, seed)
    if hood == 'gable':
        r = W * .60; F.tri((x - W, -.08, top + .18), (x + W, -.08, top + .18), (x, -.08, top + .18 + r), c, (0, -1, 0))
        for s in (-1, 1):
            p, n = (x + s * (W + .14), top + .14), (x, top + r + .20); g = -.30 - .004 * (s > 0); F.quad((p[0], g, p[1]), (n[0], g, n[1]), (n[0], g, n[1] + .08), (p[0], g, p[1] + .08), c, (0, -1, 0)); F.quad((p[0], g, p[1]), (n[0], g, n[1]), (n[0], 0, n[1]), (p[0], 0, p[1]), c, (0, 0, -1))
            sheet(k, [[(p[0] + (n[0] - p[0]) * t, yy, p[1] + (n[1] - p[1]) * t + .075 + .15 * a * b) for yy, a in ((-.305, 0), (-.33, .5), (-.22, 1), (0, .9))] for t, b in ((0, 0), (.07, .85), (.55, 1), (1, 1))])
    F.draw(k); D.draw(k, gloss=.15); F = Faces(); u = x + (.09 if leaves == 2 else w * .36); F.board(u - .025, u + .025, h * .43, h * .51, y - .07, rgb('gold'), back=y); F.draw(k, 'metal', gloss=.7)
    if wreath: wreath_at(k, x + (w / 4 if leaves == 2 else 0), y - .05, h * .72, .19 if leaves == 2 else .25, seed)
    return top

def wreath_at(k, x, y, z, r=.2, seed=0, bow='red'):
    """A thick ring of spruce with berries and a bow. Cut out like paper, so that it stays a wreath from far away and in front of a lit pane."""
    q = random.Random(seed); F, B = Faces(), Faces(); n = 16; at = lambda a, s, d: (x + r * s * math.cos(a), y - d, z + r * s * math.sin(a)); out = (0, -1, 0)
    for i in range(n):
        a, b = math.tau * i / n, math.tau * (i + 1) / n; m = (a + b) / 2; c = blend('spruce', 'leaf', q.uniform(.05, .5)); lean = q.uniform(.05, .25)
        F.quad(at(a, .62, 0), at(b, .62, 0), at(b, .82, .05), at(a, .82, .05), c * .7, out); F.quad(at(a, .82, .05), at(b, .82, .05), at(b, 1., 0), at(a, 1., 0), c, out)
        F.tri(at(a, .96, .012), at(b, .96, .012), at(m + lean, q.uniform(1.18, 1.32), .01), c, out); F.tri(at(a, .66, .012), at(b, .66, .012), at(m - lean, q.uniform(.40, .50), .01), c * .8, out)
    for a in (.25, 1.15, 2.05, 2.85, 5.95): u, v, w = at(a + q.uniform(-.15, .15), .82, .06); t = r * .13; B.quad((u - t, v, w), (u, v, w - t), (u + t, v, w), (u, v, w + t), rgb('red'), out)
    for s in (-1, 1): B.quad((x, y - .065, z - r * .84), (x + s * r * .62, y - .065, z - r * .52), (x + s * r * .62, y - .065, z - r * 1.10), (x, y - .065, z - r * .96), rgb(bow), out); B.quad((x, y - .06, z - r * .92), (x + s * r * .20, y - .06, z - r * .92), (x + s * r * .46, y - .06, z - r * 1.72), (x + s * r * .16, y - .06, z - r * 1.72), rgb(bow) * .75, out)
    F.draw(k, 'sign'); B.draw(k, 'sign')

def steps(k, x, w, drop, run=.27, seed=0, rail=None, led_line=False, out=.34, col='granite'):
    """Stone steps in front of a door, from the floor down to the street `drop` below, with snow left at the sides.
    rail: -1 or 1 for the side of an iron handrail. led_line: a thin line of light along every step."""
    n = max(1, round(-drop / .17)); rise = -drop / n; F = Faces(); c = rgb(col)
    for i in range(n): d, a = out + run * i, w / 2 + .08 * i; F.block(x - a, x + a, -d - .02, -d + (run if i else out), -rise * (i + 1) - .2, -rise * i - .012, c)
    F.draw(k, 'stone')
    for s in (-1, 1): pillow(k, x + s * (w / 2 - .08), -out * .5 - .05, -.02, .24, out * .85, .10, seed + s)
    if led_line:
        for i in range(n): d, a = out + run * i + .04, w / 2 + .08 * i; k.tube([(x - a, -d, -rise * i - .05), (x + a, -d, -rise * i - .05)], .016, col='signal', n=4, round=False, m='led', glow=1)
        for t in (.25, .75): k.lamp(x, -(out + run * n * t) - .10, drop * t + .12, 2.4, 'signal', .20, .05, .15)
    if rail:
        u = x + rail * (w / 2 - .02); a, b, low = -out + .06, -(out + run * (n - 1)) + .06, -rise * (n - 1) + .82
        k.tube([(u, -.02, .84), (u, a, .84), (u, b - .05, low), (u, b - .18, low - .06)], .022, m='metal', n=4, round=False)
        for y, z in ((a, .84), (b, low)): k.tube([(u, y, z - .84), (u, y, z)], .018, m='metal', n=4, round=False)


# ---------- things on the outside of a house ----------
def chimney_stack(k, x, y, z, top, w=.60, d=.50, snow=.16, col='brick'):
    """Brick with a wider head and a cap of snow around the flue. z is inside the roof, top above the ridge."""
    F, H = Faces(), Faces(); c = rgb(col); w, d = w / 2, d / 2; F.block(x - w, x + w, y - d, y + d, z, top - .26, c, 'fklr'); F.draw(k, 'brick')
    w += .06; d += .06; H.block(x - w, x + w, y - d, y + d, top - .26, top, c * .85, 'fklrb'); H.block(x - w * .5, x + w * .5, y - d * .5, y + d * .5, top, top + .16, rgb('char'), 'fklrt'); H.draw(k, 'brick')
    ring = lambda s, z: [(x + s * w * a, y + s * d * b, z) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1))]; sheet(k, [ring(1.02, top - .02), ring(1.10, top + snow * .45), ring(.92, top + snow), ring(.50, top + snow * .8)], loop=True)
    k.spot('smoke', x, y, top + .25)

def downpipe(k, x, z1, out=.32, col='char'):
    """A drainpipe from the eaves at z1 down to the street, with a tongue of ice under it."""
    z0 = ground(*k.point(x, -.3)[:2]) - k.point(x, 0)[2] + .15
    k.tube([(x, -out, z1 + .02), (x, -out, z1 - .10), (x, -.09, z1 - .42), (x, -.09, z0 + .26), (x, -.24, z0 + .08)], .045, col=col, m='metal', n=4, round=False, gloss=.25)
    sheet(k, [[(x + v * .20 * f, -.26 - g, z0 + e * .06 * f + .01) for v, e in ((-1, -.6), (0, 1), (1, -.6))] for g, f in ((-.08, .3), (.10, 1.), (.32, .85), (.50, .2))], 'ice', 'ice', gloss=.75)

def lantern(k, at=(0, 0, 0), s=1., r=4.5, p=.55, col='char'):
    """An iron lantern with a candle, standing or hanging. Drawn from few faces, because the town has thirty of them."""
    F, L = Faces(), Faces(); c = rgb(col); ring = lambda a, z: [(-a, -a, z), (a, -a, z), (a, a, z), (-a, a, z)]
    def tier(f, a, z0, b, z1, tint):
        A, B = ring(a, z0), ring(b, z1)
        for i in range(4): j = (i + 1) % 4; f.quad(A[i], A[j], B[j], B[i], tint, (A[i][0] + A[j][0], A[i][1] + A[j][1], 0) if z0 != z1 else (0, 0, 1))
    with k.at(*at, k=s * 1.15):
        tier(F, .105, 0, .105, .04, c); tier(F, .105, .04, .06, .04, c); tier(F, .125, .235, .035, .335, c * 1.3); tier(F, .035, .335, .035, .37, c)
        for x in (-.09, .09):
            for y in (-.09, .09): F.quad((x - .014, y, .04), (x + .014, y, .04), (x + .014, y, .235), (x - .014, y, .235), c, (0, y, 0)); F.quad((x, y - .014, .04), (x, y + .014, .04), (x, y + .014, .235), (x, y - .014, .235), c, (x, 0, 0))
        tier(L, .078, .04, .078, .235, rgb(HONEY)); F.draw(k, 'metal', gloss=.2); L.draw(k, 'led', glow=.9); k.lamp(0, 0, .14, r, HONEY, p, .06, .7)

def wall_lamp(k, x, z, reach=.38, r=4.6, p=.62, col='char'):
    """A lantern on a curled iron bracket."""
    k.tube([(x, 0, z - .05), (x, -reach * .30, z + .16), (x, -reach * .75, z + .21), (x, -reach, z + .14), (x, -reach, z + .06)], .018, col=col, m='metal', n=4, round=False); lantern(k, (x, -reach, z - .45), 1.25, r, p, col)

def dormer(k, x, w, h, slope, z, paint, trim='white', head='plain', pitch=48, how='boards', snow=.20, seed=0, y=0, col='char', **pane):
    """A small gabled house on the roof. Its front stands at y, with walls h high from z up. slope: pitch of the roof it sits on."""
    t = math.tan(math.radians(slope)); shape = outline(w, h, pitch); ww, wh = .60, .82; sill = max(.14, h - wh - .02); L = h / t + .1; F, S = Faces(), Faces(); c = rgb(trim)
    with k.at(x, y, z):
        cladding(k, shape, -.35, shape.height, paint, how, [(-ww / 2, ww / 2, sill, sill + wh)])
        for s in (-1, 1): F.board(min(s * w / 2, s * (w / 2 - .11)), max(s * w / 2, s * (w / 2 - .11)), -.3, h + .02, -.05, c, sides='none'); S.quad((s * w / 2, -.05, -.35), (s * w / 2, -.05, h), (s * w / 2, L, h), (s * w / 2, L, h - .02), rgb(paint), (s, 0, 0))
        F.draw(k); S.draw(k, how); window(k, 0, sill, ww, wh, 2, 2, trim, head, snow=.07, seed=seed, **pane); gable_roof(k, w, h, 0, shape.height / t + .1, pitch, .16, .18, col=col, trim=trim, snow=snow, hang=.10, seed=seed)

def oriel(k, w, out, z0, z1, paint, trim='white', col='char', deco=(), seed=0):
    """A little tower that hangs on a corner, from z0 up to its eaves at z1: windows on three sides and a pointed helmet with a golden ball.
    out: how far it stands out from the wall. deco: what is in its windows, from the lower one to the upper ones."""
    back = w - out; mid = (back - out) / 2; low, high = (z0 + .26, .70, 1.16), (z1 - 1.10, .60, .76); c = rgb(trim); deco = list(deco) + [None] * 4; n = 0
    for x, y, turn, panes in ((0, -out, 0, (low, high)), (w / 2, mid, 90, (high,)), (-w / 2, mid, -90, (high,)), (0, back, 180, ())):
        with k.at(x, y, 0, rz=turn):
            cladding(k, outline(w, z1), z0, z1, paint, 'boards', [(-a / 2, a / 2, z, z + b) for z, a, b in panes]); F = Faces()
            for u in (-w / 2, w / 2 - .10): F.board(u - .04, u + .14, z0, z1, -.04, c, sides='none')
            for a, b, y1 in ((z0 - .02, z0 + .12, -.07), (z1 - 1.38, z1 - 1.24, -.06), (z1 - .16, z1, -.08)): F.board(-w / 2 - .05, w / 2 + .05, a, b, y1, c, sides='b')
            F.draw(k)
            for z, a, b in panes: window(k, 0, z, a, b, 2, 3 if b > 1 else 2, trim, 'plain', snow=.07, deco=deco[n], seed=seed + n); n += 1
    F = Faces(); a, b = w / 2, w * .30; F.quad((-a, -out, z0), (a, -out, z0), (b, 0, z0 - .34), (-b, 0, z0 - .34), c, (0, -1, -1))      # a console carries it
    for s in (-1, 1): F.tri((s * a, -out, z0), (s * a, 0, z0), (s * b, 0, z0 - .34), c, (s, 0, -1))
    F.draw(k); hip_roof(k, [(-a, -out), (a, -out), (a, back), (-a, back)], z1, (w * .20, .80), [(0, mid, z1 + 2.)] * 2, .20, col, trim=trim, snow=.15, hang=.09, seed=seed)
    k.tube([(0, mid, z1 + 1.9), (0, mid, z1 + 2.75)], .025, m='metal', n=4, round=False); k.lathe([(0, z1 + 2.28), (.10, z1 + 2.38), (0, z1 + 2.48)], (0, mid, 0), col='gold', n=6, m='metal', gloss=.7)

def cornice_line(k, w, z, trim='white', out=.22, holes=()):
    """Mouldings under the eaves of a street front, open where a door reaches up to them."""
    F = Faces(); c = rgb(trim); F.board(-w / 2 - .10, w / 2 + .10, z - .08, z + .05, -out, c, sides='lrb')
    for a, b in free(-w / 2 - .05, w / 2 + .05, z - .36, z - .08, holes, .15): F.board(a, b, z - .36, z - .08, -.06, c, sides='b')
    F.draw(k)


# ---------- a whole house ----------
def win(x, z=.78, w=.74, h=1.20, **kw): return dict(draw=window, hole=(x - w / 2, x + w / 2, z, z + h), args=dict(x=x, z=z, w=w, h=h, **kw))
def shop(x, z=.52, w=1.7, h=1.32, **kw): return dict(draw=shop_window, hole=(x - w / 2, x + w / 2, z, z + h), args=dict(x=x, z=z, w=w, h=h, **kw))
def entry(x, w=1.10, h=1.92, stairs=None, **kw): return dict(draw=door, hole=(x - w / 2, x + w / 2, 0, h + .43), args=dict(x=x, w=w, h=h, **kw), stairs=stairs or {})

def free(x0, x1, z0, z1, holes, pad):
    """The parts of a long board that no window or door interrupts."""
    X = [(x0, x1)]
    for a, b, c, d in holes:
        if c < z1 and d > z0: X = [s for p, q in X for s in ((p, min(q, a - pad)), (max(p, b + pad), q)) if s[1] - s[0] > .05]
    return X

def wall(k, shape, zones, paint, openings=(), trim='white', corner=.15, seed=0, cornice=None, rich=True, curtains=0):
    """One side of a house: footing, boards, corner boards, belts, cornice, and its windows and doors.
    zones: (from, to, how) from bottom to top, with an own paint as a fourth value if wanted. cornice: height of the eaves if there is one.
    rich: with belts and mouldings, for the sides that people come close to."""
    holes = [o['hole'] for o in openings]; W = shape.width; c = rgb(trim); F = Faces(); footing(k, W, lambda x: ground(*k.point(x, 0)[:2]) - k.point(x, 0)[2])
    for i, (z0, z1, how, *own) in enumerate(zones): cladding(k, shape, z0 + (.01 if i else 0), z1, own[0] if own else paint, how, holes)
    if rich:
        for a, b in free(-W / 2 - .06, W / 2 + .06, 0, .15, holes, .15): F.board(a, b, -.02, .15, -.085, c, sides='none')
        for z0, *_ in zones[1:]:
            L, R = shape.span(z0)
            for a, b in free(L - .04, R + .04, z0 - .09, z0 + .09, holes, .115): F.board(a, b, z0 - .09, z0 + .09, -.065, c, sides='b')
    for s in (-1, 1): x = s * W / 2; F.board(min(x + s * .05, x - s * corner), max(x + s * .05, x - s * corner), .10 if rich else 0, shape.top(x * .999), -.05, c, sides='l' if s > 0 else 'r')
    F.draw(k)
    if cornice: cornice_line(k, W, cornice, trim, holes=[h for h in holes if h[2] == 0])
    for i, o in enumerate(openings):
        args = dict(o['args'])
        if o['draw'] is not shop_window: args.setdefault('trim', trim)
        if o['draw'] is window: args = {'curtains': curtains if args.get('room', 'home') == 'home' else None, **args}
        if cornice and o['draw'] is door and cornice < 3: args['hood'] = None       # low eaves are hood enough
        if cornice and o['draw'] is window and cornice - .60 < o['hole'][3] < cornice: args['head'] = 'plain'      # no room for more below the eaves
        o['draw'](k, seed=seed + 31 * i, **args)
        if 'stairs' in o: x = o['args']['x']; p = k.point(x, -.55); steps(k, x, o['args']['w'] + .42, min(ground(p[0], p[1]) - p[2], -.10), seed=seed, **o['stairs'])

def house(k, x, y, z, rz, w=4.4, d=3.9, h=2.5, ridge='along', pitch=46, kind='gable', paint='ochre', trim='white', clad=None, front=(), right=(), left=(), back=(), rich='front right left',
          side_clad=None, roof='char', snow=.27, hang=.18, chimneys=(), dormers=(), lean=0, tilt=0, sag=.03, seed=1, over=.34, extra=None, bank=.62, ice=()):
    """A house with its front in the middle of (x, y), floor at height z, turned rz degrees. h: height of the eaves above the floor.
    ridge: 'along' the street (you see the long side of the roof) or 'across' (you see a pointed gable). clad: (from, to, how) zones.
    rich: the sides that people get close to. chimneys: (x, y, height above the ridge).
    ice: (x, how wide) where icicles hang from the front eaves.
    dormers: settings for `dormer`. extra(): anything else fixed to the house, drawn in the front wall's space. bank: how far out from the front the snow and what stands in it keep the car away."""
    along = ridge == 'along'; curtains = seed % 4; span, length = (d, w) if along else (w, d); clad = clad or [(0, h, 'wood'), (h, 99, 'boards')]; t = math.tan(math.radians(pitch)); sides = (('front', 0, 0, 0, w, front), ('right', w / 2, d / 2, 90, d, right), ('back', 0, d, 180, w, back), ('left', -w / 2, d / 2, -90, d, left))
    with k.at(x, y, z, rz=rz):
        with settled(k, lean, tilt, sag, w, d, h + 2, seed):
            for i, (side, ax, ay, turn, s, openings) in enumerate(sides):
                flat = along == (side in ('front', 'back')); shape = outline(s, h) if flat else outline(s, h, pitch, kind); good = side in rich; zones = (clad if side == 'front' else side_clad or clad) if good else [(0, 99, 'boards')]
                with k.at(ax, ay, 0, rz=turn): wall(k, shape, [q for q in zones if q[0] < shape.height - .1], paint, openings, trim, seed=seed + 100 * i, cornice=h if flat and good else None, rich=good, curtains=curtains)
            top = outline(span, h, pitch, kind).height + .08 / math.cos(math.radians(pitch)); melt = [((cy - d / 2, -cx) if along else (cx, cy - d / 2)) + (.40,) for cx, cy, _ in chimneys]
            with k.at(0, d / 2, 0, rz=90 if along else 0): gable_roof(k, span, h, -length / 2, length / 2, pitch, over, kind=kind, col=roof, trim=trim, snow=snow, hang=hang, melt=melt, seed=seed)
            for cx, cy, up in chimneys: off = abs(cy - d / 2) if along else abs(cx); chimney_stack(k, cx, cy, top - off * t - .45, top + up)
            for i, o in enumerate(dormers): dormer(k, **dict(dict(slope=68 if kind == 'mansard' else pitch, paint=paint, trim=trim, seed=seed + 50 + i, col=roof, curtains=curtains), **o))
            for i, (u, wide) in enumerate(ice): icicles_at(k, u, -over - .02, h - .17, wide, round(wide * 7), .46, seed + i)
            if extra: extra()
        k.solid(0, d / 2 - .20, w + .1, d + .40); k.solid(0, -bank / 2, w + .1, bank, h=.8)
    return z + top

def corner_house(k, x, y, z, points, h, sides, paint='ochre', trim='white', clad=None, bend=(.42, 1.10), top=.62, ridge=.5, roof='char', snow=.26, dormers=(), chimneys=(), sag=.03, seed=1, solids=(), extra=None):
    """A house on any outline, for the corner of a block. points: its walls around (x, y), counterclockwise. sides: for each wall a list of
    openings. The mansard roof rises `bend` (in, up) on all sides and then `top` more to a short ridge."""
    clad = clad or [(0, 2.6, 'wood'), (2.6, 99, 'wood')]; X, Y = [p[0] for p in points], [p[1] for p in points]; mx, my = (min(X) + max(X)) / 2, (min(Y) + max(Y)) / 2
    with k.at(x, y, z):
        with settled(k, 0, 0, sag, max(X) - min(X), max(Y) - min(Y), h + 2, seed):
            for i, openings in enumerate(sides):
                a, b = points[i], points[(i + 1) % len(points)]; L = math.dist(a, b)
                with k.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, rz=math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))): wall(k, outline(L, h), clad, paint, openings, trim, min(.15, L * .08), seed + 40 * i, h, curtains=None)
            hip_roof(k, points, h, bend, [(mx - ridge, my, h + bend[1] + top), (mx + ridge, my, h + bend[1] + top)], col=roof, trim=trim, snow=snow, seed=seed)
            for i, o in enumerate(dormers):
                o = dict(o); (px, py), turn = o.pop('at'), o.pop('turn')
                with k.at(px, py, 0, rz=turn): dormer(k, **dict(dict(x=0, slope=math.degrees(math.atan2(bend[1], bend[0])), paint=paint, trim=trim, seed=seed + 50 + i, col=roof), **o))
            for cx, cy, up in chimneys: chimney_stack(k, cx, cy, h + bend[1] - .1, h + bend[1] + top + up)
            if extra: extra()
        for s in solids: k.solid(*s)
