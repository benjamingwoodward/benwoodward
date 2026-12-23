"""Timber houses of the old town: the parts they are made of, and one house function with many options.

A house is drawn with its front wall along x at y = 0, facing -y, and goes back along +y. z = 0 is the ground
floor. The stone footing under it reaches down to whatever slope the house stands on.

The walls are made of real boards. One rounded box per board would be far too heavy, so `Faces` collects
many plain faces and hands them to the kit in one go.
"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from parts import *
from island import ground

LAP = .030                                             # how far a board stands out from the wall


# ---------- faces in bulk ----------
def rgb(color, by=1.):
    """A palette color as linear light, a little darker or lighter."""
    return np.clip((lin(color) if isinstance(color, str) else np.asarray(color, float)) * by, 0, 1)

def blend(a, b, t): return rgb(a) * (1 - t) + rgb(b) * t

def ramp(a, b, x): t = min(max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t)

def emit(k, P, N, C, m='wood', gloss=0, glow=0):
    """Hand finished corners to the kit, moved to where we are drawing."""
    if not len(P): return
    W = np.array(k.stack[-1]); P = np.asarray(P, float) @ W[:3, :3].T + W[:3, 3]; N = np.asarray(N, float) @ np.linalg.inv(W[:3, :3]); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9
    u, full = k.cur, lambda v, t='f': np.full(len(P), v, t)
    for key, v in (('P', P.astype('f')), ('N', N.astype('f')), ('C', np.clip(C, 0, 1).astype('f')), ('gloss', full(gloss)), ('glow', full(glow)), ('mat', full(MATERIALS[m], 'u1')), ('small', full(k.is_small, '?'))): getattr(u, key).append(v)

class Faces:
    """Many plain faces that share a material."""
    def __init__(self): self.P, self.C = [], []

    def quad(self, a, b, c, d, col, out=None):
        """Corners in order. out: roughly which way it faces, so that nobody has to think about winding. col: one color, or four."""
        many = isinstance(col, (list, tuple))
        if out is not None:
            u, v = [c[i] - a[i] for i in (0, 1, 2)], [d[i] - b[i] for i in (0, 1, 2)]
            if (u[1] * v[2] - u[2] * v[1]) * out[0] + (u[2] * v[0] - u[0] * v[2]) * out[1] + (u[0] * v[1] - u[1] * v[0]) * out[2] < 0:
                b, d = d, b
                if many: col = [col[0], col[3], col[2], col[1]]
        self.P += (a, b, c, a, c, d); self.C += [col[0], col[1], col[2], col[0], col[2], col[3]] if many else [col] * 6

    def tri(self, a, b, c, col, out=None):
        if out is not None:
            u, v = [b[i] - a[i] for i in (0, 1, 2)], [c[i] - a[i] for i in (0, 1, 2)]
            if (u[1] * v[2] - u[2] * v[1]) * out[0] + (u[2] * v[0] - u[0] * v[2]) * out[1] + (u[0] * v[1] - u[1] * v[0]) * out[2] < 0: b, c = c, b
        self.P += (a, b, c); self.C += [col] * 3

    def plank(self, x0, x1, z0, z1, y0, y1, col, ch=.012, cut=.9):
        """A board fixed to a wall: back at y0, face at y1, with a narrow slanted edge that catches the light."""
        flat = x1 - x0 >= z1 - z0; a0, a1, b0, b1 = (x0, x1, z0, z1) if flat else (z0, z1, x0, x1); at = (lambda a, b, y: (a, y, b)) if flat else (lambda a, b, y: (b, y, a))
        way = (lambda a, b, y=0: (a, y, b)) if flat else (lambda a, b, y=0: (b, y, a)); s = -1 if y1 < y0 else 1; ch = min(ch, .45 * (b1 - b0), .9 * abs(y1 - y0)); n = max(1, math.ceil((a1 - a0) / cut)); A = [a0 + (a1 - a0) * i / n for i in range(n + 1)]; I = [a0 + ch] + A[1:-1] + [a1 - ch]; e = y1 - s * ch
        for i in range(n):
            self.quad(at(I[i], b0 + ch, y1), at(I[i + 1], b0 + ch, y1), at(I[i + 1], b1 - ch, y1), at(I[i], b1 - ch, y1), col, (0, s, 0))
            for b, q in ((b0, 1), (b1, -1)):
                if ch: self.quad(at(A[i], b, e), at(A[i + 1], b, e), at(I[i + 1], b + q * ch, y1), at(I[i], b + q * ch, y1), col, way(0, -q, s))
                self.quad(at(A[i], b, y0), at(A[i + 1], b, y0), at(A[i + 1], b, e), at(A[i], b, e), col, way(0, -q))
        for a, i, q in ((a0, I[0], 1), (a1, I[-1], -1)):
            if ch: self.quad(at(a, b0, e), at(a, b1, e), at(i, b1 - ch, y1), at(i, b0 + ch, y1), col, way(-q, 0, s))
            self.quad(at(a, b0, y0), at(a, b1, y0), at(a, b1, e), at(a, b0, e), col, way(-q, 0))

    def cutout(self, outline, y0, y1, col):
        """A flat shape sawn from a board: (x, z) points around a middle that sees them all."""
        cx, cz = (sum(p[i] for p in outline) / len(outline) for i in (0, 1)); s = -1 if y1 < y0 else 1
        for (x0, z0), (x1, z1) in zip(outline, outline[1:] + outline[:1]):
            self.tri((cx, y1, cz), (x0, y1, z0), (x1, y1, z1), col, (0, s, 0)); self.quad((x0, y0, z0), (x1, y0, z1), (x1, y1, z1), (x0, y1, z0), col, ((x0 + x1) / 2 - cx, 0, (z0 + z1) / 2 - cz))

    def draw(self, k, m='wood', gloss=0, glow=0):
        if not self.P: return
        P = np.array(self.P, float); t = P.reshape(-1, 3, 3); N = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); L = np.linalg.norm(N, axis=1); ok = L > 1e-9; N = N[ok] / L[ok][:, None]
        emit(k, t[ok].reshape(-1, 3), np.repeat(N, 3, 0), np.array(self.C, float).reshape(-1, 3, 3)[ok].reshape(-1, 3), m, gloss, glow)

def sheet(k, G, col='snow', m='snow', out=(0, 0, 1), vary=.0, gloss=0, glow=0, loop=False, seed=0):
    """A soft surface through rows of points, shaded smoothly. loop: the last point of each row is the first one again."""
    G = np.asarray(G, float); a, b, c, d = G[:-1, :-1], G[1:, :-1], G[1:, 1:], G[:-1, 1:]; f = np.cross(c - a, d - b); N = np.zeros_like(G)
    for q, (i, j) in ((f, (0, 0)), (f, (1, 0)), (f, (1, 1)), (f, (0, 1))): N[i:i + f.shape[0], j:j + f.shape[1]] += q
    if loop: N[:, 0] = N[:, -1] = N[:, 0] + N[:, -1]
    if out is not None and (f.reshape(-1, 3).sum(0) @ np.asarray(out, float)) < 0: N, G = -N[:, ::-1], G[:, ::-1]
    n, w = G.shape[:2]; i = (np.arange(n - 1)[:, None] * w + np.arange(w - 1)).ravel(); T = np.concatenate([np.stack([i, i + w, i + w + 1], 1), np.stack([i, i + w + 1, i + 1], 1)]); P, N = G.reshape(-1, 3), N.reshape(-1, 3)
    t = P[T]; T = T[np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1) > 1e-7].ravel(); C = np.tile(rgb(col), (len(P), 1)) * (1 + np.random.RandomState(seed).uniform(-vary, vary, (len(P), 1))); emit(k, P[T], N[T], C[T], m, gloss, glow)


# ---------- old houses are never straight ----------
@contextmanager
def settled(k, lean=0, tip=0, tilt=0, sag=0, w=4., d=4., h=5., seed=0):
    """Bends everything drawn inside, windows and lamps too. lean, tip: meters sideways and forward per meter of height. tilt: how far
    the floors slope along the front. sag: how deep the middle of the house has sunk."""
    u, M, start, first = k.cur, np.array(k.stack[-1]), len(k.cur.P), {key: len(k.meta[key]) for key in ('windows', 'lamps', 'panels', 'spots')}; q = random.Random(seed); a, b, c = (q.uniform(0, 6.28) for _ in range(3)); back = np.linalg.inv(M)
    def bend(P):
        x, y, z = P.T; up = np.clip(z / 1.1, 0, 1); up = up * up * (3 - 2 * up); high = np.clip(z / h, 0, 1.5)
        soft = .014 * np.sin(1.9 * x + .8 * z + a) + .010 * np.sin(1.1 * y - 1.3 * z + b)
        return np.stack([x + lean * np.maximum(z, 0) + up * .012 * np.sin(1.5 * z + c), y + tip * np.maximum(z, 0) + up * soft * .6, z + up * (tilt * x - sag * (1 - (2 * x / w) ** 2) * (.45 + .55 * high) - sag * .5 * (1 - (2 * y / d - 1) ** 2) * high + soft)], 1)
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


# ---------- walls ----------
class Outline:
    """The shape of a wall seen from the front: straight sides up to the eaves, then whatever the roof does."""
    def __init__(self, points): self.points = points; self.x, self.z = np.array(points, float).T; self.peak = int(np.argmax(self.z)); self.height = float(self.z.max()); self.width = float(self.x.max() - self.x.min())
    def top(self, x): return float(np.interp(x, self.x, self.z))
    def span(self, z): z, i = min(z, self.height - 1e-6), self.peak; return float(np.interp(z, self.z[:i + 1], self.x[:i + 1])), float(np.interp(z, self.z[i:][::-1], self.x[i:][::-1]))

def outline(w, h, pitch=0, kind='gable'):
    """Wall shapes: flat top, a pointed gable, or the bent gable of a mansard roof."""
    if not pitch: return Outline([(-w / 2, h), (w / 2, h)])
    if kind == 'mansard': a, b = w * .17, w * .17 * math.tan(math.radians(68)); return Outline([(-w / 2, h), (-w / 2 + a, h + b), (0, h + b + (w / 2 - a) * math.tan(math.radians(pitch))), (w / 2 - a, h + b), (w / 2, h)])
    return Outline([(-w / 2, h), (0, h + math.tan(math.radians(pitch)) * w / 2), (w / 2, h)])

def boards(k, wall, z0, z1, how, paint, holes=(), pitch=.17, seed=0, foot=True):
    """Cladding on a wall between two heights, left open where windows and doors are.
    how: 'lap' (each board laid over the one below), 'batten' (upright, thin strips over the joints), 'plain' (flat, for walls nobody gets close to), 'plaster'."""
    q = random.Random(seed); F, S = Faces(), Faces(); base = blend(paint, 'putty', .16); dark = blend(paint, 'earth', .35) * .62; z1 = min(z1, wall.height); a, b = q.uniform(0, 6), q.uniform(2, 3)
    def tone(x, z, by):                                 # splashed and damp near the street, bleached higher up
        t = ramp(-.1, .75 + .22 * math.sin(b * x + a), z) if foot else 1; return (dark * (1 - t) + base * t) * by * (1 + .02 * math.sin(3.1 * x + 2 * z + a))
    open_ = lambda x, z: any(h[0] < x < h[1] and h[2] < z < h[3] for h in holes)
    def cell(xa, xb, xc, xd, za, zb, ya, yb, by): F.quad((xa, ya, za), (xb, ya, za), (xc, yb, zb), (xd, yb, zb), [tone(xa, za, by), tone(xb, za, by), tone(xc, zb, by), tone(xd, zb, by)])
    if how in ('lap', 'plain', 'plaster'):
        lap = how == 'lap'; n = max(1, round((z1 - z0) / (pitch if lap else .8))); p = (z1 - z0) / n
        for i in range(n):
            za, zb = z0 + i * p, z0 + (i + 1) * p; L, R = wall.span(za); joint = q.uniform(L + .5, R - .5) if lap and R - L > 2 else 99; by = (1 + q.uniform(-.075, .075), 1 + q.uniform(-.075, .075)) if lap else (1, 1); out = lambda z: -LAP + (LAP - .005) * (z - za) / p if lap else -.012
            cuts = [za] + sorted({h[j] for h in holes for j in (2, 3) if za + .004 < h[j] < zb - .004}) + [zb]
            for ca, cb in zip(cuts, cuts[1:]):
                (la, ra), (lb, rb) = wall.span(ca), wall.span(cb); lo, hi = max(la, lb), min(ra, rb); m = max(1, round((R - L) / (.72 if lap else .9)))
                X = sorted({round(v, 4) for v in [L + (R - L) * j / m for j in range(1, m)] + [h[j] for h in holes for j in (0, 1)] + [joint] if lo + .02 < v < hi - .02})
                for xa, xb, xd, xc in zip([la] + X, X + [ra], [lb] + X, X + [rb]):
                    if open_((xa + xb + xc + xd) / 4, (ca + cb) / 2): continue
                    cell(xa, xb, xc, xd, ca, cb, out(ca), out(cb), by[(xa + xb) / 2 > joint])
                    if lap and ca == za: S.quad((xa, -LAP, za), (xb, -LAP, za), (xb, -.004, za), (xa, -.004, za), base * .8, (0, 0, -1))
    else:
        L, R = wall.span(z0); n = max(1, round((R - L) / (pitch * 1.25))); p = (R - L) / n
        for i in range(n):
            xa, xb = L + i * p, L + (i + 1) * p; by = 1 + q.uniform(-.075, .075); X = [xa] + sorted({h[j] for h in holes for j in (0, 1) if xa + .004 < h[j] < xb - .004}) + [xb]
            for ca, cb in zip(X, X[1:]):
                ta, tb = min(z1, wall.top(ca)), min(z1, wall.top(cb)); low = min(ta, tb); m = max(1, round((low - z0) / .8)); Z = [z0] + sorted({round(v, 4) for v in [z0 + (low - z0) * j / m for j in range(1, m)] + [h[j] for h in holes for j in (2, 3)] if z0 + .02 < v < low - .02})
                for j, za in enumerate(Z):
                    end = j == len(Z) - 1; zc, zd = (tb, ta) if end else (Z[j + 1], Z[j + 1])
                    if max(zc, zd) - za < .01 or open_((ca + cb) / 2, (za + min(zc, zd)) / 2): continue
                    F.quad((ca, -.012, za), (cb, -.012, za), (cb, -.012, zc), (ca, -.012, zd), [tone(ca, za, by), tone(cb, za, by), tone(cb, zc, by), tone(ca, zd, by)])
            if i:                                       # the strip that covers the joint
                x, w = xa, .024; top = min(z1, wall.top(x)); Z = [z0] + sorted({round(v, 4) for v in [z0 + (top - z0) * j / 3 for j in (1, 2)] + [h[j] for h in holes for j in (2, 3)] if z0 + .02 < v < top - .02}) + [top]; by = 1 + q.uniform(-.05, .08)
                for za, zb in zip(Z, Z[1:]):
                    if zb - za < .02 or open_(x, (za + zb) / 2): continue
                    c0, c1 = tone(x, za, by), tone(x, zb, by); F.quad((x - w, -.036, za), (x + w, -.036, za), (x + w, -.036, zb), (x - w, -.036, zb), [c0, c0, c1, c1])
                    for s in (-1, 1): S.quad((x + s * w, -.012, za), (x + s * w, -.036, za), (x + s * w, -.036, zb), (x + s * w, -.012, zb), c0 * .85, (s, 0, 0))
    F.draw(k, dict(lap='wood', batten='wood', plain='boards', plaster='plaster')[how])
    with k.small(): S.draw(k, 'wood')

def footing(k, w, drop, seed=0, rich=True, col='granite', proud=.055, holes=()):
    """Granite blocks under a wall w wide. drop(x): how far below the floor the ground is there (a negative number)."""
    q = random.Random(seed); F = Faces(); lows = [drop(-w / 2 + w * i / 8) for i in range(9)]; low = min(lows) - .22; x0, x1 = -w / 2 - proud, w / 2 + proud
    if not rich: F.quad((x0, -proud, low - .5), (x1, -proud, low - .5), (x1, -proud, 0), (x0, -proud, 0), rgb('stone2', .8), (0, -1, 0)); F.draw(k, 'stone'); return
    z, tint = 0., [blend(col, c, t) for c, t in (('rose', .12), ('stone2', .4), ('slate', .18), ('cream', .1), ('stone', .5))]
    while z > low:
        h = q.uniform(.24, .33); x = x0
        while x < x1 - .01:
            l = min(q.uniform(.45, .95), x1 - x); l = x1 - x if x1 - x - l < .3 else l; mid = x + l / 2
            if z > drop(min(max(mid, -w / 2), w / 2)) - .10 and not any(a < mid < b for a, b in holes):
                c = tint[q.randrange(5)] * q.uniform(.80, 1.04) * (.74 + .26 * ramp(low, low + .7, z)); y = -proud - q.uniform(0, .02); e = .018; X, Z = (x + .006, x + l - .006), (z - h + .006, z - .006)
                F.quad((X[0] + e, y, Z[0] + e), (X[1] - e, y, Z[0] + e), (X[1] - e, y, Z[1] - e), (X[0] + e, y, Z[1] - e), c)
                for a, b, o in (((0, 0), (1, 0), (0, -1, -1)), ((1, 0), (1, 1), (1, -1, 0)), ((1, 1), (0, 1), (0, -1, 1)), ((0, 1), (0, 0), (-1, -1, 0))):
                    F.quad((X[a[0]], -proud + .03, Z[a[1]]), (X[b[0]], -proud + .03, Z[b[1]]), (X[b[0]] + (e if b[0] == 0 else -e), y, Z[b[1]] + (e if b[1] == 0 else -e)), (X[a[0]] + (e if a[0] == 0 else -e), y, Z[a[1]] + (e if a[1] == 0 else -e)), c * .9, o)
            x += l
        z -= h
    F.quad((x0, -proud + .035, low - .5), (x1, -proud + .035, low - .5), (x1, -proud + .035, 0), (x0, -proud + .035, 0), rgb('slate', .45), (0, -1, 0)); F.quad((x0, -proud - .01, 0), (x1, -proud - .01, 0), (x1, .02, 0), (x0, .02, 0), rgb(col, .8), (0, 0, 1)); F.draw(k, 'stone')


# ---------- snow ----------
def pillow(k, x, y, z, w, d, t=.07, seed=0, lop=0):
    """A soft cushion of snow on a ledge: w along x, d along y, t thick."""
    q = random.Random(seed); n = max(3, round(w / .30)); U = [(0, .0), (.02, .62)] + [(.09 + (w - .18) * i / n, 1.) for i in range(n + 1)] + [(w - .02, .62), (w, 0.)] if w > .3 else [(0, 0), (w * .1, .7), (w * .5, 1), (w * .9, .7), (w, 0)]; V = [(-.5, 0), (-.52, .45), (-.36, .92), (.05, 1.), (.5, .8)]
    bump = [q.uniform(.78, 1.16) for _ in U]; sheet(k, [[(x - w / 2 + u, y + v * d * (1 if f else .8) - lop * e, z + t * f * e * b) for v, e in V] for (u, f), b in zip(U, bump)])

def drift(k, line, wide=.45, high=.28, seed=0, floor=None, flat=.0):
    """A bank of shovelled or blown snow along a line of (x, y) points. floor(x, y) gives the ground height."""
    q = random.Random(seed); P = [Vector((x, y, 0)) for x, y in line]; L = [0.]
    for a, b in zip(P, P[1:]): L.append(L[-1] + (b - a).length)
    n = max(4, round(L[-1] / .42)); a, b, c = (q.uniform(0, 6.28) for _ in range(3)); rows = []
    for i in range(n + 1):
        s = L[-1] * i / n; j = max(0, min(len(P) - 2, sum(v <= s for v in L) - 1)); t = (s - L[j]) / max(L[j + 1] - L[j], 1e-6); p = P[j].lerp(P[j + 1], t); d = (P[j + 1] - P[j]).normalized(); o = Vector((d.y, -d.x, 0)); end = math.sin(math.pi * min(1, max(0, i / n))) ** .45
        w = wide * (.72 + .24 * math.sin(s * 1.7 + a) + .14 * math.sin(s * 4.1 + b)) * (.35 + .65 * end); h = high * (.66 + .30 * math.sin(s * 2.3 + c) + .20 * math.sin(s * 5.3 + a)) * end; row = []
        for v, e in ((-1.0, -.12), (-.72, .30), (-.38, .80), (.0, 1.), (.40, .82), (.74, .34), (1., -.12)):
            r = p + o * (v * w); z = floor(r.x, r.y) if floor else 0; row.append((r.x, r.y, z + h * e - (.06 if abs(v) == 1 else 0)))
        rows.append(row)
    sheet(k, rows, vary=.015, seed=seed)

def roof_line(span, h, pitch, over=.32, kind='gable', th=.07):
    """The line the top of a roof draws from eaves to eaves. The lowest part is a little flatter, as on old roofs."""
    t = lambda a: math.tan(math.radians(a)); e = span / 2 + over; up = th / math.cos(math.radians(pitch))
    if kind == 'mansard': a = span * .17; b = a * t(68); f = h + b + up; return [(-e, h - .02), (-span / 2 + .02, h + .24), (-span / 2 + a - .05, f), (0, f + (span / 2 - a + .05) * t(pitch)), (span / 2 - a + .05, f), (span / 2 - .02, h + .24), (e, h - .02)]
    f = span / 2 - .30; top = h + t(pitch) * span / 2 + up; zf = top - t(pitch) * f; ze = zf - t(pitch - 11) * (e - f); return [(-e, ze), (-f, zf), (0, top), (f, zf), (e, ze)]

def _dense(line, step):
    """More points along a roof line, with the distance from its start and the direction square to it."""
    P = np.array(line, float); out = [P[0]]
    for a, b in zip(P, P[1:]): n = max(1, round(np.hypot(*(b - a)) / step)); out += [a + (b - a) * i / n for i in range(1, n + 1)]
    P = np.array(out); s = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; d = np.gradient(P, axis=0); d /= np.hypot(*d.T)[:, None]; return P, s, np.stack([-d[:, 1], d[:, 0]], 1)

def snow_cover(k, line, y0, y1, t=.22, hang=.11, rake=.07, seed=0, bare=(0, 0), melt=()):
    """Deep soft snow over a roof whose ridge runs along y. It bulges over the eaves in slow waves and is round at every edge.
    bare: how far up from the left and right eaves it has slid off. melt: (x, y, radius) spots where a warm chimney has thinned it."""
    q = np.random.RandomState(seed); P, s, N = _dense(line, .42); total = s[-1]; keep = (s >= bare[0] - 1e-6) & (s <= total - bare[1] + 1e-6); P, s, N = P[keep], s[keep], N[keep]; a = q.uniform(0, 6.28, 6); m = max(4, round((y1 - y0) / .42))
    rows = [(y0 + rake * .1, .0, 1.), (y0 - rake, .40, 1.), (y0 - rake * .55, .82, 1.)] + [(y0 + .14 + (y1 - y0 - .28) * i / m, 1., 1.) for i in range(m + 1)] + [(y1 + rake * .55, .82, 1.), (y1 + rake, .40, 1.), (y1 - rake * .1, .0, 1.)]; G = []
    for y, f, _ in rows:
        wave = lambda e: hang * (.62 + .42 * math.sin(1.25 * y + a[e]) + .22 * math.sin(3.4 * y + a[e + 1])); r = []
        for e, i, d in ((0, 0, -1), (2, -1, 1)):
            edge = []; way = np.array([N[i][1], -N[i][0]]) * d; h = max(wave(e), .03) * (.45 + .55 * f)
            for go, up in ((-.16, -.02), (h * .55, -.03), (h, .36), (h * .62, .80), (-.03, .97)): p = P[i] + way * go + N[i] * t * up * max(f, .04); edge.append((p[0], y, p[1] - (.35 * h if go == h else 0)))
            r.append(edge)
        body = []
        for i in range(1, len(P) - 1):
            th = t * f * (.92 + .13 * math.sin(1.7 * s[i] + .9 * y + a[4]) + .08 * math.sin(2.9 * y - 1.1 * s[i] + a[5]))
            for mx, my, mr in melt: th *= .22 + .78 * ramp(mr * .55, mr * 1.7, math.hypot(P[i][0] - mx, y - my))
            p = P[i] + N[i] * th; body.append((p[0], y, p[1]))
        G.append(r[0] + body + r[1][::-1])
    sheet(k, G, vary=.012, seed=seed)

def icicles_at(k, x, y, z, w=.7, n=6, long=.30, seed=0):
    """A few icicles, kept to one place where water drips."""
    q = random.Random(seed); F = Faces(); c = rgb('ice')
    for i in range(n):
        u, l, r = x + q.uniform(-w / 2, w / 2), long * q.uniform(.25, 1), q.uniform(.012, .024)
        for j in range(4): a, b = j * math.pi / 2, (j + 1) * math.pi / 2; F.tri((u + r * math.cos(a), y + r * math.sin(a), z), (u + r * math.cos(b), y + r * math.sin(b), z), (u, y, z - l), c, (math.cos((a + b) / 2), math.sin((a + b) / 2), 0))
    with k.small(): F.draw(k, 'ice', gloss=.7)


# ---------- roofs ----------
def gable_roof(k, span, h, y0, y1, pitch=46, over=.32, rake=.24, kind='gable', col='char', m='shingle', trim='white', snow=.22, hang=.11, bare=(0, 0), melt=(), seams=False, seed=0, brackets=False):
    """Roof boards, white edges and snow, ridge along y, over walls from y0 to y1 with eaves at h. Returns the height of the ridge."""
    line = roof_line(span, h, pitch, over, kind); F, T, q = Faces(), Faces(), random.Random(seed); c = rgb(col); a, b = y0 - rake, y1 + rake; n = max(2, round((b - a) / .75)); Y = [a + (b - a) * i / n for i in range(n + 1)]; th = .07
    for (xa, za), (xb, zb) in zip(line, line[1:]):
        L = math.hypot(xb - xa, zb - za); up = (-(zb - za) / L, 0, (xb - xa) / L); steps = max(1, round(L / .30)) if (bare[0] and xa < 0 or bare[1] and xb > 0 or kind == 'mansard' and abs(zb - za) > abs(xb - xa)) else 1
        for i in range(steps):                          # rows of shingles only where the snow lets you see them
            u, v = i / steps, (i + 1) / steps; pa, pb = (xa + (xb - xa) * u, za + (zb - za) * u), (xa + (xb - xa) * v, za + (zb - za) * v); low = zb > za; e = .018 if steps > 1 else 0; ea, eb = (e, 0) if low else (0, e)
            for g, w in zip(Y, Y[1:]):
                F.quad((pa[0] + up[0] * ea, g, pa[1] + up[2] * ea), (pb[0] + up[0] * eb, g, pb[1] + up[2] * eb), (pb[0] + up[0] * eb, w, pb[1] + up[2] * eb), (pa[0] + up[0] * ea, w, pa[1] + up[2] * ea), c * q.uniform(.8, 1.15), up)
        if abs(xa) > span / 2 or abs(xb) > span / 2:    # the underside you see from the street
            for g, w in zip(Y, Y[1:]): F.quad((xa, g, za - th), (xb, g, zb - th), (xb, w, zb - th), (xa, w, za - th), blend(trim, 'oak', .25) * .8, (0, 0, -1))
        for y, s in ((a, -1), (b, 1)):                  # white boards along the gable, under a dark metal edge
            w, f, g = .19, y + s * .03, y + s * .065
            for (za_, zb_), (ya_, yb_), t, o in (((-.03, -w), (f, f), 1., (0, s, 0)), ((-w, -w), (f, y - s * .02), .82, (0, 0, -1)), ((-.03, -w), (y, y), .8, (0, -s, 0))): T.quad((xa, ya_, za + za_), (xb, ya_, zb + za_), (xb, yb_, zb + zb_), (xa, yb_, za + zb_), rgb(trim, t), o)
            F.quad((xa, g, za - .03), (xb, g, zb - .03), (xb, g, zb + .015), (xa, g, za + .015), c, (0, s, 0)); F.quad((xa, g, za + .015), (xb, g, zb + .015), (xb, y, zb + .01), (xa, y, za + .01), c, (0, 0, 1)); F.quad((xa, g, za - .03), (xb, g, zb - .03), (xb, y, zb - .03), (xa, y, za - .03), c * .8, (0, 0, -1))
            F.quad((xa, y, za - th), (xb, y, zb - th), (xb, y - s * rake, zb - th), (xa, y - s * rake, za - th), blend(trim, 'oak', .25) * .8, (0, 0, -1))
    for (x, z), s in ((line[0], -1), (line[-1], 1)):    # the edge along the eaves
        for g, w in zip(Y, Y[1:]):
            e = x + s * .012; o = x + s * .05; T.quad((e, g, z - .15), (e, w, z - .15), (e, w, z - .02), (e, g, z - .02), rgb(trim, .96), (s, 0, 0)); T.quad((e, g, z - .15), (e, w, z - .15), (x - s * .04, w, z - .15), (x - s * .04, g, z - .15), rgb(trim, .8), (0, 0, -1))
            F.quad((o, g, z - .035), (o, w, z - .035), (o, w, z + .012), (o, g, z + .012), c, (s, 0, 0)); F.quad((o, g, z - .035), (o, w, z - .035), (x, w, z - .02), (x, g, z - .02), c * .8, (0, 0, -1)); F.quad((o, g, z + .012), (o, w, z + .012), (x, w, z + .005), (x, g, z + .005), c, (0, 0, 1))
    if seams and (bare[0] or bare[1]):
        for (xa, za), (xb, zb), free in ((line[0], line[1], bare[0]), (line[-1], line[-2], bare[1])):
            for i in range(max(2, round((b - a) / .42)) + 1):
                y = a + .02 + (b - a - .04) * i / max(2, round((b - a) / .42))
                for o in (-1, 1): F.quad((xa, y + o * .012, za), (xb, y + o * .012, zb), (xb, y, zb + .045), (xa, y, za + .045), c * 1.1, (0, o, .3))
    F.draw(k, m, gloss=.12 if m == 'metal' else 0); T.draw(k, 'wood')
    if snow:
        if kind == 'mansard': e = .10; top = [(line[2][0] - e, line[2][1] - e * .5)] + line[2:5] + [(line[4][0] + e, line[4][1] - e * .5)]; snow_cover(k, top, a, b, snow, hang * .7, .06, seed, bare, melt); [pillow_line(k, x - s * .10, a, b, z + .05, .22, .10, seed + s) for (x, z), s in ((line[0], -1), (line[-1], 1))]
        else: snow_cover(k, line, a, b, snow, hang, .10, seed, bare, melt)
    return line[len(line) // 2][1]

def pillow_line(k, x, y0, y1, z, w, t, seed=0):
    """Snow that stays in the gutter along steep eaves."""
    q = random.Random(seed); n = max(3, round((y1 - y0) / .5)); R = [(y0, 0)] + [(y0 + .05 + (y1 - y0 - .1) * i / n, q.uniform(.6, 1.15)) for i in range(n + 1)] + [(y1, 0)]
    sheet(k, [[(x + v * w, y, z + t * e * f - .02) for v, e in ((-.5, 0), (-.4, .6), (-.1, 1.), (.3, .7), (.5, 0))] for y, f in R])

def inset(points, d):
    """Move every side of a polygon (counterclockwise) inward by d."""
    n = len(points); lines = []
    for (xa, ya), (xb, yb) in zip(points, points[1:] + points[:1]): L = math.hypot(xb - xa, yb - ya); nx, ny = -(yb - ya) / L, (xb - xa) / L; lines.append((nx, ny, nx * xa + ny * ya + d))
    out = []
    for i in range(n): (a, b, c), (p, q, r) = lines[i - 1], lines[i]; D = a * q - b * p; out.append(((c * q - b * r) / D, (a * r - c * p) / D))
    return out

def hip_roof(k, points, h, profile, ridge, over=.34, col='char', m='shingle', trim='white', snow=.2, hang=.09, seed=0):
    """A roof that slopes up from every wall. points: the walls, counterclockwise. profile: (how far in, how high) for each bend.
    ridge: the two ends of the top, (x, y, z), nearest one used per corner. Steep parts show shingles, flatter ones carry the snow."""
    q = random.Random(seed); F, T = Faces(), Faces(); c = rgb(col); n = len(points); near = lambda p: min(ridge, key=lambda r: math.hypot(r[0] - p[0], r[1] - p[1])); rings = [[(*p, h + z) for p in inset(points, d)] for d, z in [(-over, -.03)] + list(profile)]; rings.append([near(p) for p in rings[-1]])
    line = lambda a, b, t: tuple(a[i] + (b[i] - a[i]) * t for i in range(3))
    for r, (A, B) in enumerate(zip(rings, rings[1:])):
        for i in range(n):
            j = (i + 1) % n; rows = max(1, round(math.dist(A[i], B[i]) / .30)) if r < len(rings) - 2 else 1; cut = max(1, round(math.dist(A[i], A[j]) / .7)); mid = ((A[i][0] + A[j][0]) / 2, (A[i][1] + A[j][1]) / 2); out = (mid[0] - ridge[0][0], mid[1] - ridge[0][1], 1.5)
            for u in range(rows):
                e = .02 if rows > 1 else 0; push = lambda p: (p[0] + out[0] * e * .3, p[1] + out[1] * e * .3, p[2]); la, lb, ha, hb = push(line(A[i], B[i], u / rows)), push(line(A[j], B[j], u / rows)), line(A[i], B[i], (u + 1) / rows), line(A[j], B[j], (u + 1) / rows)
                for v in range(cut): F.quad(line(la, lb, v / cut), line(la, lb, (v + 1) / cut), line(ha, hb, (v + 1) / cut), line(ha, hb, v / cut), c * q.uniform(.8, 1.15), out)
    A = rings[0]; W = [(*p, h - .06) for p in points]
    for i in range(n):
        j = (i + 1) % n; out = (A[i][0] + A[j][0] - W[i][0] - W[j][0], A[i][1] + A[j][1] - W[i][1] - W[j][1], 0); cut = max(1, round(math.dist(A[i], A[j]) / .8)); dn = lambda p, z: (p[0], p[1], p[2] + z)
        for v in range(cut):
            a, b, g, w = line(A[i], A[j], v / cut), line(A[i], A[j], (v + 1) / cut), line(W[i], W[j], v / cut), line(W[i], W[j], (v + 1) / cut); T.quad(dn(a, .01), dn(b, .01), dn(b, -.12), dn(a, -.12), rgb(trim), out); T.quad(dn(a, -.12), dn(b, -.12), w, g, blend(trim, 'oak', .2) * .85, (0, 0, -1))
    F.draw(k, m); T.draw(k, 'wood')
    if not snow: return
    base = rings[-2]; top = rings[-1]; steep = len(rings) > 2; ph = [q.uniform(0, 6) for _ in range(4)]; G = []
    corners = []                                        # walk around the edge with a point every half meter or so
    for i in range(n):
        j = (i + 1) % n; cut = max(2, round(math.dist(base[i], base[j]) / .45)); corners += [(i, v / cut) for v in range(cut)]
    mx, my = sum(p[0] for p in base) / n, sum(p[1] for p in base) / n
    for i, t in corners + corners[:1]:
        j = (i + 1) % n; a, b = line(base[i], base[j], t), line(top[i], top[j], t); o = Vector((a[0] - mx, a[1] - my, 0)).normalized(); w = i * 3.1 + t * 2.2; lip = hang * (.7 + .35 * math.sin(w * 1.9 + ph[0]) + .2 * math.sin(w * 4.3 + ph[1])); s = snow * (1 + .10 * math.sin(w * 1.3 + ph[2])); at = lambda go, up: (a[0] + o.x * go, a[1] + o.y * go, a[2] + up)
        G.append([at(-.12, -.02), at(lip * .6, -.05), at(lip, s * .32), at(lip * .55, s * .82), at(-.10, s * 1.10)] + [(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f + s * (1.12 + .06 * math.sin(w + f * 4))) for f in (.33, .66)] + [(b[0], b[1], b[2] + s * .98)])
    sheet(k, G, loop=False, vary=.012, seed=seed)
    if steep: A = rings[0]; [pillow_edge(k, A[i], A[(i + 1) % n], (mx, my), seed + i) for i in range(n)]

def pillow_edge(k, a, b, mid, seed=0):
    """Snow left along the foot of a steep roof."""
    q = random.Random(seed); n = max(3, round(math.dist(a, b) / .5)); d = Vector((b[0] - a[0], b[1] - a[1], 0)).normalized(); o = Vector((d.y, -d.x, 0)); rows = []
    if o.x * (a[0] - mid[0]) + o.y * (a[1] - mid[1]) < 0: o = -o
    for i in range(n + 1):
        t = i / n; f = q.uniform(.7, 1.15) * (1 if 0 < i < n else .55); p = Vector(a).lerp(Vector(b), t); rows.append([(p.x + o.x * v, p.y + o.y * v, p.z + e * f) for v, e in ((.03, .0), (.045, .05), (-.02, .11), (-.12, .13), (-.21, .14))])
    sheet(k, rows)


# ---------- windows and doors ----------
def paper_star(k, x, z, r=.17, y=.03, col='candle'):
    """A folded paper star with a bulb in it, hung in a window from Advent on."""
    F = Faces(); P = [((r if i % 2 == 0 else r * .46) * math.sin(i * math.pi / 7), (r if i % 2 == 0 else r * .46) * math.cos(i * math.pi / 7)) for i in range(14)]
    for i in range(14): a, b = P[i], P[(i + 1) % 14]; F.tri((x, y - .035, z), (x + a[0], y, z + a[1]), (x + b[0], y, z + b[1]), rgb(col, 1.05 if i % 2 else .72), (0, -1, 0))
    F.draw(k, 'led', glow=.85)

def candle_bow(k, x, z, w=.44, y=.025, col='oak'):
    """Seven electric candles on a wooden arch: in every Finnish window in December."""
    F, L = Faces(), Faces(); c, wax, fire = rgb(col), rgb('white'), rgb('candle'); F.plank(x - w / 2, x + w / 2, z, z + .025, y + .012, y - .02, c, .004)
    for s in (-1, 1): F.quad((x + s * w * .47, y - .012, z + .025), (x, y - .012, z + .185), (x, y - .012, z + .160), (x + s * w * .41, y - .012, z + .025), c, (0, -1, 0))
    for i in range(7):
        u = x + (i - 3) * w * .150; b = z + .03 + (3 - abs(i - 3)) * .052; F.plank(u - .009, u + .009, b, b + .065, y + .004, y - .014, wax, 0)
        for s in (-1, 1): L.tri((u, y - .018, b + .066), (u + s * .013, y - .006, b + .085), (u, y - .006, b + .118), fire, (0, -1, 0))
    F.draw(k, 'wood'); L.draw(k, 'led', glow=1)

def window(k, x, z, w=.76, h=1.22, nx=2, nz=3, trim='white', head='cap', room='home', lit=.95, snow=.06, deco=None, spill=.8, seed=0, far=False):
    """A tall window set into the wall: glass, a slim frame with small panes, and a white surround.
    head: 'cap', 'gable', 'crown' (sawn from a board), 'plain'. deco: 'star', 'bow' or both. far: no fine parts, for backs."""
    q = random.Random(seed); F, S = Faces(), Faces(); c = rgb(trim, q.uniform(.94, 1.)); x0, x1, z1 = x - w / 2, x + w / 2, z + h; k.window(x, z, w, h, .055, room, lit, spill=spill)
    for a, b, o in (((x0, z), (x0, z1), (1, 0, 0)), ((x1, z), (x1, z1), (-1, 0, 0)), ((x0, z1), (x1, z1), (0, 0, -1)), ((x0, z), (x1, z), (0, 0, 1))): F.quad((a[0], -.05, a[1]), (b[0], -.05, b[1]), (b[0], .056, b[1]), (a[0], .056, a[1]), c * .82, o)
    f = .042                                            # the frame that holds the glass
    for a, b, g, e in ((x0, x0 + f, z, z1), (x1 - f, x1, z, z1), (x0 + f, x1 - f, z, z + f), (x0 + f, x1 - f, z1 - f, z1)): F.plank(a, b, g, e, .055, .018, c * .97, 0, 9)
    with k.small() if far else k.at():
        for i in range(1, nx): t = .024 if nx == 2 else .014; u = x0 + w * i / nx; S.plank(u - t, u + t, z + f, z1 - f, .055, .010, c, 0, 9)
        for i in range(1, nz): u = z + h * i / nz; S.plank(x0 + f, x1 - f, u - .013, u + .013, .055, .026, c, 0, 9)
        S.draw(k)
    e = .095; F.plank(x0 - e, x0 + .008, z - .02, z1 + .02, 0, -.055, c); F.plank(x1 - .008, x1 + e, z - .02, z1 + .02, 0, -.055, c); F.plank(x0 - e - .035, x1 + e + .035, z - .055, z + .004, 0, -.115, c, .014)
    top = z1 + .13
    if head == 'plain': F.plank(x0 - e, x1 + e, z1 - .008, z1 + .10, 0, -.06, c); top = z1 + .10
    else: F.plank(x0 - e, x1 + e, z1 - .008, z1 + .13, 0, -.062, c)
    if not far: F.plank(x0 - e + .02, x1 + e - .02, z - .150, z - .055, 0, -.046, c)
    if head == 'cap': F.plank(x0 - e - .05, x1 + e + .05, top, top + .05, 0, -.135, c, .016); top += .05
    if head == 'gable':
        r = w * .30; F.plank(x0 - e - .05, x1 + e + .05, top, top + .04, 0, -.115, c, .012); top += .04; F.cutout([(x0 - e, top), (x1 + e, top), (x, top + r)], 0, -.05, c * .96)
        for s in (-1, 1): p, n = (x + s * (w / 2 + e + .07), top - .005), (x, top + r + .035); F.quad((p[0], -.125, p[1]), (n[0], -.125, n[1]), (n[0], -.125, n[1] + .05), (p[0], -.125, p[1] + .05), c, (0, -1, 0)); F.quad((p[0], -.125, p[1] + .05), (n[0], -.125, n[1] + .05), (n[0], 0, n[1] + .05), (p[0], 0, p[1] + .05), c, (0, 0, 1)); F.quad((p[0], -.125, p[1]), (n[0], -.125, n[1]), (n[0], 0, n[1]), (p[0], 0, p[1]), c * .8, (0, 0, -1))
    if head == 'crown':
        r = w * .20; W = w / 2 + e; pts = [(x + W, top)] + [(x + W * a, top + r * b) for a, b in ((1.04, .22), (.86, .40), (.70, .34), (.52, .62), (.30, .72), (.17, 1.), (0, 1.22), (-.17, 1.), (-.30, .72), (-.52, .62), (-.70, .34), (-.86, .40), (-1.04, .22), (-1, 0))]; F.cutout(pts, 0, -.045, c * .98); F.plank(x0 - e - .04, x1 + e + .04, top - .01, top + .032, 0, -.10, c, .010)
    F.draw(k)
    if snow:
        pillow(k, x, -.065, z + .002, w + e * 1.6, .10, snow, seed)
        if head == 'cap': pillow(k, x, -.075, top - .005, w + 2 * e + .06, .13, snow * 1.25, seed + 1)
        if head == 'gable':
            for s in (-1, 1): g = [(x + s * (w / 2 + e + .07) * (1 - t), top + (r + .035) * t + .045) for t in (0, .08, .5, .92, 1)]; sheet(k, [[(u, y, v + snow * a * b) for y, a in ((-.135, 0), (-.14, .5), (-.09, 1), (0, .8))] for (u, v), b in zip(g, (.0, .8, 1, 1, .9))])
        if head == 'crown': pillow(k, x, -.05, top + .03, w * .5, .07, .001, seed)
    if deco in ('star', 'both'): paper_star(k, x, z + h * .64, min(.17, w * .24))
    if deco in ('bow', 'both'): candle_bow(k, x, z + f)

def shop_window(k, x, z=.52, w=1.7, h=1.32, trim='teal', name=None, letters='gold', show=None, room='shop', seed=0, awn=None):
    """A shop front: a glazed bay you can look into, with goods on its floor, panels below and a name board above."""
    F, S = Faces(), Faces(); c = rgb(trim); pale = rgb('cream'); deep = .40; x0, x1, z1 = x - w / 2, x + w / 2, z + h; k.window(x, z, w, h, deep, room, 1., spill=.9)
    F.quad((x0, -.03, z), (x1, -.03, z), (x1, deep, z), (x0, deep, z), blend('oak', 'cream', .4), (0, 0, 1)); F.quad((x0, -.03, z1), (x1, -.03, z1), (x1, deep, z1), (x0, deep, z1), pale * .8, (0, 0, -1))
    for u, s in ((x0, 1), (x1, -1)): F.quad((u, -.03, z), (u, deep, z), (u, deep, z1), (u, -.03, z1), pale * .9, (s, 0, 0))
    e = .12; F.plank(x0 - e, x0 + .02, z - .42, z1 + .03, 0, -.075, c, .018); F.plank(x1 - .02, x1 + e, z - .42, z1 + .03, 0, -.075, c, .018); F.plank(x0 - e - .04, x1 + e + .04, z - .06, z + .012, 0, -.14, c, .016); F.plank(x0 + .02, x1 - .02, z - .44, z - .06, 0, -.035, c * .85)
    n = 3 if w > 1.4 else 2; bar = .020; high = z + h * .74
    for i in range(n): u = x0 + w * i / n; F.plank(u + .07, u + w / n - .07, z - .37, z - .13, -.035, -.058, c, .022)
    for i in range(1, n): u = x0 + w * i / n; S.plank(u - bar, u + bar, z, z1, .03, -.02, c, 0, 9)
    S.plank(x0, x1, high - .02, high + .02, .03, -.02, c, 0, 9)
    for i in range(1, 2 * n): u = x0 + w * i / 2 / n; S.plank(u - .010, u + .010, high, z1, .03, -.012, c, 0, 9)
    b = .34 if name else .16; F.plank(x0 - e - .02, x1 + e + .02, z1, z1 + b, 0, -.085, c, .014); F.plank(x0 - e - .09, x1 + e + .09, z1 + b, z1 + b + .06, 0, -.20, c, .02); F.draw(k); S.draw(k)
    if name: k.text(name, .235, .022, (x, -.094, z1 + b / 2 - .005), col=letters, font='wide', space=1.12, m='metal', gloss=.5)
    pillow(k, x, -.11, z1 + b + .058, w + 2 * e + .16, .19, .10, seed); pillow(k, x, -.085, z + .010, w + e, .10, .035, seed + 1); k.lamp(x, .16, z1 - .10, 2.3, p=.38, size=.05, halo=0)
    if show:
        with k.at(x, 0, z): show(w, deep)

def door(k, x, w=1.10, h=1.92, leaves=2, col='teal', trim='white', fan=.34, hood='cap', room='home', seed=0, wreath=False, knob='gold'):
    """Panelled doors set back into the wall, a row of glass above them, and a white surround with a little hood."""
    F, D, S = Faces(), Faces(), Faces(); c, dc = rgb(trim), rgb(col); y = .10; x0, x1 = x - w / 2, x + w / 2; top = h + (fan + .07 if fan else .02); q = random.Random(seed)
    for a, b, o in (((x0, 0), (x0, top), (1, 0, 0)), ((x1, 0), (x1, top), (-1, 0, 0)), ((x0, top), (x1, top), (0, 0, -1)), ((x0, 0), (x1, 0), (0, 0, 1))): F.quad((a[0], -.05, a[1]), (b[0], -.05, b[1]), (b[0], y, b[1]), (a[0], y, a[1]), c * .8 if o[2] < 1 else rgb('oak', .7), o)
    L = w / leaves
    for i in range(leaves):
        a, b = x0 + L * i + .008, x0 + L * (i + 1) - .008; t = dc * q.uniform(.94, 1.04); D.plank(a, b, .015, h - .01, y, y - .035, t, .006, .7); m = .075
        for g, e in ((.10, .27), (.34, .62), (.69, .945)): D.plank(a + m, b - m, h * g, h * e, y - .035, y - .058, t * 1.06, .024, .7)
    if leaves == 2: D.plank(x - .022, x + .022, .02, h - .012, y - .035, y - .066, dc * 1.02, .008)
    if fan:
        F.plank(x0, x1, h - .008, h + .068, y, y - .07, c); k.window(x, h + .07, w, fan, y - .005, room, 1., spill=.5)
        for i in range(1, 6 if leaves == 2 else 4): a = math.pi * i / (6 if leaves == 2 else 4); r = min(w / 2 / max(abs(math.cos(a)), 1e-3), fan / math.sin(a)); u, v = math.cos(a), math.sin(a); S.quad((x - .009 * v, y - .022, h + .07), (x + .009 * v, y - .022, h + .07), (x + u * r + .009 * v, y - .022, h + .07 + v * r), (x + u * r - .009 * v, y - .022, h + .07 + v * r), c, (0, -1, 0))
    e = .13
    for s in (-1, 1): a = x + s * (w / 2 + e / 2 - .006); F.plank(a - e / 2, a + e / 2, 0, top, 0, -.07, c, .016); F.plank(a - e / 2 - .02, a + e / 2 + .02, 0, .22, 0, -.095, c, .014); F.plank(a - e / 2 - .015, a + e / 2 + .015, top - .10, top - .03, 0, -.09, c, .012)
    F.plank(x0 - e, x1 + e, top, top + .16, 0, -.075, c); W = w / 2 + e
    if hood == 'cap':
        F.plank(x - W - .08, x + W + .08, top + .16, top + .22, 0, -.24, c, .02)
        for s in (-1, 1): F.cutout([(0, 0), (.02, 0), (.02, .16), (0, .16)], 0, -.01, c); a = x + s * (W - .05); F.plank(a - .035, a + .035, top + .02, top + .16, -.07, -.18, c, .014)
        pillow(k, x, -.12, top + .218, 2 * W + .14, .23, .12, seed)
    if hood == 'gable':
        r = W * .52; F.plank(x - W - .08, x + W + .08, top + .16, top + .21, 0, -.20, c, .016); F.cutout([(x - W, top + .21), (x + W, top + .21), (x, top + .21 + r)], 0, -.06, c * .97)
        for s in (-1, 1):
            p, n = (x + s * (W + .13), top + .185), (x, top + r + .255)
            for (ya, yb, da, db, by, o) in ((-.22, -.22, 0, .06, 1, (0, -1, 0)), (-.22, 0, .06, .06, .95, (0, 0, 1)), (-.22, 0, 0, 0, .8, (0, 0, -1))): F.quad((p[0], ya, p[1] + da), (n[0], ya, n[1] + da), (n[0], yb, n[1] + db), (p[0], yb, p[1] + db), c * by, o)
            sheet(k, [[(p[0] + (n[0] - p[0]) * t, yy, p[1] + (n[1] - p[1]) * t + .055 + .11 * a * b) for yy, a in ((-.225, 0), (-.245, .45), (-.17, 1), (0, .9))] for t, b in ((0, 0), (.05, .8), (.5, 1), (1, .85))])
    F.draw(k); D.draw(k, gloss=.15)
    with k.small(): S.draw(k); k.ball(.026, (x + (.055 if leaves == 2 else w * .36), y - .09, h * .47), col=knob, n=1, gloss=.8, m='metal'); k.box(.05, .012, .16, (x + (.055 if leaves == 2 else w * .36), y - .062, h * .43), col=knob, b=0, gloss=.7, m='metal')
    if wreath: wreath_at(k, x + (w / 4 if leaves == 2 else 0), y - .075, h * .70, .16 if leaves == 2 else .2, seed)
    return top

def wreath_at(k, x, y, z, r=.2, seed=0, bow='red'):
    """A ring of spruce with a red bow."""
    q = random.Random(seed); F = Faces(); n = 30
    for i in range(n):
        a = math.tau * i / n
        for j in range(3): b = a + q.uniform(-.1, .1); rr = r * q.uniform(.78, 1.1); u = b + 1.25 * (1 if j % 2 else -1) + q.uniform(-.3, .3); c = blend('spruce', 'moss', q.uniform(0, .5)) * q.uniform(.7, 1.25); p = (x + rr * math.cos(b), y - q.uniform(.01, .045), z + rr * math.sin(b)); l = r * q.uniform(.38, .55); t = (p[0] + l * math.cos(u), p[1] - .012, p[2] + l * math.sin(u)); s = r * .10; F.tri((p[0] - s * math.sin(u), p[1], p[2] + s * math.cos(u)), (p[0] + s * math.sin(u), p[1], p[2] - s * math.cos(u)), t, c, (0, -1, 0))
    F.draw(k, 'leaf')
    with k.small():
        for s in (-1, 1): k.ball(r * .26, (x + s * r * .24, y - .06, z - r * .95), k=(1, .5, .62), rot=(0, s * 22, 0), col=bow, n=1, m='cloth'); k.box(r * .14, .012, r * .55, (x + s * r * .13, y - .05, z - r * 1.55), (0, s * 14, 0), bow, b=0, m='cloth')

def steps(k, x, w, drop, run=.27, seed=0, rail=None, led_line=False, out=.34, col='granite'):
    """Stone steps in front of a door, from the floor down to the street `drop` below. Swept in the middle, snowy at the sides."""
    n = max(1, round(-drop / .17)); rise = -drop / n
    for i in range(n): d = out + run * i; k.box(w + .16 * i, d + .1, rise + .25, (x, -d / 2 - .02, -rise * i - rise - .265), (0, 0, random.Random(seed + i).uniform(-.8, .8)), col=blend(col, 'stone2', .3 + .1 * (i % 2)), m='stone', b=.022, sub=.6)
    for s in (-1, 1): pillow(k, x + s * (w / 2 - .07), -out * .5 - .05, -.022, .20, out * .8, .06, seed + s)
    if led_line:
        for i in range(n): d = out + run * i; led(k, [(x - w / 2 - .06 * i, -d - .035, -rise * i - .055), (x + w / 2 + .06 * i, -d - .035, -rise * i - .055)], r=.010, p=.10, reach=1.6, every=2, halo=0)
    if rail:
        for s in (rail if isinstance(rail, (list, tuple)) else [rail]):
            u = x + s * (w / 2 - .02); a, b = -out + .06, -(out + run * (n - 1)) + .06; low = -rise * (n - 1) + .82
            k.tube([(u, -.02, .84), (u, a, .84), (u, b - .05, low), (u, b - .16, low - .04), (u, b - .13, low - .14)], .017, m='metal', n=5, round=False); k.tube([(u, a, 0), (u, a, .84)], .013, m='metal', n=4, round=False); k.tube([(u, b, low - .82), (u, b, low)], .013, m='metal', n=4, round=False)
            with k.small(): k.tube([(u, -.02, .42), (u, a, .42), (u, b, low - .40)], .009, m='metal', n=4, round=False)


# ---------- things on the outside of a house ----------
def chimney_stack(k, x, y, z, top, w=.52, d=.44, snow=.13, smoke=True, seed=0, col='brick'):
    """Brick, with a wider head, soot at the mouth and a cap of snow. z is inside the roof, top above the ridge."""
    q = random.Random(seed); soot = lambda P, C: C * (1 - .45 * np.clip((P[:, 2:3] - P[:, 2].max() + .5) / .5, 0, 1))
    k.box(w, d, top - z, (x, y, z), col=col, m='brick', b=.014, seg=1, sub=.35, j=.04, grad=soot); k.box(w + .08, d + .08, .09, (x, y, top - .30), col=col, m='brick', b=.012, seg=1, j=.05); k.box(w + .14, d + .14, .12, (x, y, top - .05), col=col, m='brick', b=.014, seg=1, j=.05); k.box(w * .5, d * .46, .10, (x, y, top + .06), col='char', b=.01, seg=1)
    if snow: [pillow(k, x, y + s * (d / 2 + .02), top + .065, w + .12, .13, snow, seed + s) for s in (-1, 1)]; [pillow(k, x + s * (w / 2 + .01), y, top + .065, .13, d - .02, snow * .8, seed + 5 + s) for s in (-1, 1)]
    if smoke: k.spot('smoke', x, y, top + .25)

def downpipe(k, x, y, z0, z1, out=.30, col='char', ice=True, side=1):
    """A drainpipe from the eaves to the street, with a tongue of ice under it."""
    k.tube([(x, y - out, z1 + .02), (x, y - out, z1 - .10), (x, y - .075, z1 - .42), (x, y - .075, z0 + .26), (x, y - .10, z0 + .13), (x, y - .24, z0 + .05)], .038, col=col, m='metal', n=6, round=False, gloss=.25); k.lathe([(.04, z1 - .08), (.085, z1 + .05), (.09, z1 + .07)], (x, y - out, 0), col=col, m='metal', n=7, gloss=.25)
    with k.small(): [k.box(.10, .06, .025, (x, y - .055, z0 + (z1 - z0) * t), col=col, b=0, m='metal') for t in (.25, .7)]
    if ice: sheet(k, [[(x + v * .16 * f, y - .26 - g, z0 - .22 * g * 0 + e * .05 * f + .02) for v, e in ((-1, -.6), (-.5, .7), (0, 1), (.5, .7), (1, -.6))] for g, f in ((-.10, .2), (0, .8), (.14, 1.), (.32, .85), (.46, .2))], 'ice', 'ice', gloss=.75)

def lantern(k, at=(0, 0, 0), s=1., r=4.5, p=.55, col='char', color='candle'):
    """A small iron lantern with a candle, standing or hanging. Drawn from few faces, because the town has thirty of them."""
    F, L = Faces(), Faces(); c = rgb(col); ring = lambda a, z: [(-a, -a, z), (a, -a, z), (a, a, z), (-a, a, z)]
    def tier(a, z0, b, z1, f, tint=c):
        for i in range(4): j = (i + 1) % 4; A, B = ring(a, z0), ring(b, z1); f.quad(A[i], A[j], B[j], B[i], tint, (A[i][0] + A[j][0], A[i][1] + A[j][1], .01 if z0 == z1 else (a - b)))
    with k.at(*at, k=s):
        tier(.10, 0, .10, .03, F); tier(.10, .03, .0, .03, F); tier(.115, .235, .115, .25, F); tier(.115, .25, .035, .325, F, c * 1.25); tier(.035, .325, .035, .355, F); tier(.115, .235, .0, .235, F, c * .6)
        for x in (-.078, .078):
            for y in (-.078, .078): F.quad((x - .010, y * 1.12, .03), (x + .010, y * 1.12, .03), (x + .010, y * 1.12, .235), (x - .010, y * 1.12, .235), c, (0, y, 0)); F.quad((x * 1.12, y - .010, .03), (x * 1.12, y + .010, .03), (x * 1.12, y + .010, .235), (x * 1.12, y - .010, .235), c, (x, 0, 0))
        tier(.070, .03, .070, .235, L, rgb(color)); F.draw(k, 'metal', gloss=.2); L.draw(k, 'led', glow=.9)
        with k.small(): k.tube([(-.05, 0, .345), (-.03, 0, .40), (.03, 0, .40), (.05, 0, .345)], .008, col=col, m='metal', n=4, round=False)
        k.lamp(0, 0, .14, r, color, p, .06, .7)

def wall_lamp(k, x, z, y=0, reach=.34, r=4.6, p=.62, col='char'):
    """A lantern on a curled iron bracket."""
    k.tube([(x, y, z + .02), (x, y - reach * .30, z + .16), (x, y - reach * .75, z + .21), (x, y - reach, z + .14), (x, y - reach, z + .06)], .011, col=col, m='metal', n=4, round=False); F = Faces(); F.plank(x - .025, x + .025, z - .08, z + .14, y, y - .022, rgb(col), .006); F.draw(k, 'metal'); lantern(k, (x, y - reach, z - .31), .95, r, p, col)

def dormer(k, x, w, h, slope, z, paint, trim='white', head='plain', pitch=48, how='batten', snow=.17, seed=0, y=0, win=(.56, .80), deco=None, col='char'):
    """A small gabled house on the roof. Its front stands at y, with walls h high from z up. slope: pitch of the roof it sits on."""
    t = math.tan(math.radians(slope)); wall = outline(w, h, pitch); top = wall.height; ww, wh = win; sill = max(.14, h - wh - .02)
    with k.at(x, y, z):
        boards(k, wall, -.35, top, how, paint, [(-ww / 2, ww / 2, sill, sill + wh)], seed=seed, foot=False); F = Faces(); c = rgb(trim)
        for s in (-1, 1): F.plank(s * w / 2 - (.09 if s > 0 else .03), s * w / 2 + (.03 if s > 0 else .09), -.3, h + .02, 0, -.045, c)
        L = h / t + .1                                  # where the side walls meet the big roof
        for s in (-1, 1): F.quad((s * w / 2, 0, -.35), (s * w / 2, 0, h), (s * w / 2, L, h), (s * w / 2, L, h - .02), blend(paint, 'earth', .15) * .9, (s, 0, 0)); F.tri((s * w / 2, 0, -.35), (s * w / 2, L, h), (s * w / 2, L, -.35), rgb(paint, .8), (s, 0, 0))
        F.draw(k); window(k, 0, sill, ww, wh, 2, 2, trim, head, snow=.05, seed=seed, deco=deco); gable_roof(k, w, h, 0, top / t + .25, pitch, .15, .16, col=col, trim=trim, snow=snow, hang=.07, seed=seed)

def cornice_line(k, w, z, trim='white', out=.20, brackets=.46, seed=0):
    """Mouldings under the eaves of a street front, with small sawn brackets."""
    F = Faces(); c = rgb(trim); F.plank(-w / 2 - .03, w / 2 + .03, z - .30, z - .10, 0, -.045, c); F.plank(-w / 2 - .06, w / 2 + .06, z - .10, z - .03, 0, -.10, c, .02); F.plank(-w / 2 - .10, w / 2 + .10, z - .03, z + .04, 0, -out, c, .02)
    if brackets:
        n = max(2, round((w - .2) / brackets))
        for i in range(n + 1): x = -w / 2 + .1 + (w - .2) * i / n; F.plank(x - .03, x + .03, z - .26, z - .10, -.045, -.12, c, .014)
    F.draw(k)


# ---------- a whole house ----------
def win(x, z=.78, w=.74, h=1.20, **kw): return dict(draw=window, hole=(x - w / 2, x + w / 2, z, z + h), args=dict(x=x, z=z, w=w, h=h, **kw))
def shop(x, z=.52, w=1.7, h=1.32, **kw): return dict(draw=shop_window, hole=(x - w / 2, x + w / 2, z, z + h), args=dict(x=x, z=z, w=w, h=h, **kw))
def entry(x, w=1.10, h=1.92, fan=.34, stairs=None, **kw): return dict(draw=door, hole=(x - w / 2, x + w / 2, 0, h + (fan + .07 if fan else .02)), args=dict(x=x, w=w, h=h, fan=fan, **kw), stairs=stairs or {})

def free(x0, x1, z0, z1, holes, pad=.10):
    """The parts of a long board that no window or door interrupts."""
    X = [(x0, x1)]
    for a, b, c, d in holes:
        if c < z1 and d > z0: X = [s for p, q in X for s in ((p, min(q, a - pad)), (max(p, b + pad), q)) if s[1] - s[0] > .05]
    return X

def wall(k, shape, zones, paint, openings=(), trim='white', corner=.14, seed=0, cornice=None, rich=True, belts=True, brackets=.46):
    """One side of a house: footing, boards, corner boards, belts, cornice, and its windows and doors.
    zones: (from, to, how) from bottom to top, with an own paint as a fourth value if wanted. cornice: height of the eaves if there is one."""
    holes = [o['hole'] for o in openings]; W = shape.width; c = rgb(trim); F = Faces()
    footing(k, W, lambda x: ground(*k.point(x, 0)[:2]) - k.point(x, 0)[2], seed, rich)
    for i, (z0, z1, how, *own) in enumerate(zones): boards(k, shape, z0, z1, how, own[0] if own else paint, holes, seed=seed + 7 * i, foot=i == 0)
    if rich:
        for a, b in free(-W / 2 - .03, W / 2 + .03, 0, .12, holes, .125): F.plank(a, b, -.01, .115, 0, -.062, c * .93, .02)
        if belts:
            for z0, *_ in zones[1:]:
                L, R = shape.span(z0)
                for a, b in free(L - .02, R + .02, z0 - .07, z0 + .07, holes, .10): F.plank(a, b, z0 - .075, z0 + .055, 0, -.052, c, .012); F.plank(a, b, z0 + .055, z0 + .085, 0, -.10, c, .012)
    for s in (-1, 1): x = s * W / 2; top = shape.top(x * .999); F.plank(x - (corner if s > 0 else .05), x + (corner if s < 0 else .05), .0, top, 0, -.05, c, .014)
    F.draw(k)
    if cornice: cornice_line(k, W, cornice, trim, brackets=brackets)
    for i, o in enumerate(openings):
        o['draw'](k, seed=seed + 31 * i, **({'trim': trim} if o['draw'] is not shop_window else {}) | o['args'])
        if o.get('stairs') is not None:
            x = o['args']['x']; p = k.point(x, -.55); steps(k, x, o['args']['w'] + .42, min(ground(p[0], p[1]) - p[2], -.10), seed=seed, **o['stairs'])

def house(k, x, y, z, rz, w=4.4, d=3.9, h=2.5, ridge='along', pitch=46, kind='gable', paint='ochre', trim='white', clad=None, front=(), right=(), left=(), back=(), rich='front right left', side_clad=None,
          roof='char', roof_m='shingle', snow=.23, bare=(0, 0), hang=.15, chimneys=(), dormers=(), lean=0, tip=0, tilt=0, sag=.03, seed=1, cornice=True, brackets=.46, over=.32, solid=True, extra=None, margin=.40, corner=.14):
    """A house with its front in the middle of (x, y), floor at height z, turned rz degrees. h: height of the eaves above the floor.
    ridge: 'along' the street (you see the long side of the roof) or 'across' (you see a pointed gable). clad: (from, to, how) zones.
    chimneys: (x, y, height above the ridge). dormers: settings for `dormer`. extra(): anything else fixed to the house, drawn in the front wall's space."""
    along = ridge == 'along'; span, length = (d, w) if along else (w, d); clad = clad or [(0, h, 'lap'), (h, 99, 'batten')]; t = math.tan(math.radians(pitch)); flat, point = lambda s: outline(s, h), lambda s: outline(s, h, pitch, kind)
    with k.at(x, y, z, rz=rz):
        with settled(k, lean, tip, tilt, sag, w, d, h + 2, seed):
            for i, (side, ax, ay, turn, s, openings) in enumerate((('front', 0, 0, 0, w, front), ('right', w / 2, d / 2, 90, d, right), ('back', 0, d, 180, w, back), ('left', -w / 2, d / 2, -90, d, left))):
                shape = flat(s) if along == (side in ('front', 'back')) else point(s); good = side in rich; zones = (clad if side == 'front' else side_clad or clad) if good else [(0, 99, 'plain')]
                with k.at(ax, ay, 0, rz=turn): wall(k, shape, [zz for zz in zones if zz[0] < shape.height - .1], paint, openings, trim, corner, seed + 100 * i, h if cornice and shape.height <= h + .01 and good else None, good, brackets=brackets)
            top = point(span).height + .07 / math.cos(math.radians(pitch)); melt = [((cy - d / 2, -cx) if along else (cx, cy - d / 2)) + (.34,) for cx, cy, _ in chimneys]
            with k.at(0, d / 2, 0, rz=90 if along else 0): gable_roof(k, span, h, -length / 2, length / 2, pitch, over, kind=kind, col=roof, m=roof_m, trim=trim, snow=snow, hang=hang, bare=bare, melt=melt, seams=roof_m == 'metal', seed=seed)
            for i, (cx, cy, up) in enumerate(chimneys): off = abs(cy - d / 2) if along else abs(cx); chimney_stack(k, cx, cy, top - off * t - .45, top + up, seed=seed + i)
            for i, o in enumerate(dormers): dormer(k, **dict(dict(slope=68 if kind == 'mansard' else pitch, paint=paint, trim=trim, seed=seed + 50 + i, col=roof), **o))
            if extra: extra()
        if solid: k.solid(0, d / 2 - margin / 2, w + .1, d + margin)
    return z + top


def corner_house(k, x, y, z, points, h, sides, paint='ochre', trim='white', clad=None, bend=(.42, 1.10), top=.62, ridge=.5, roof='char', snow=.2, dormers=(), chimneys=(), lean=0, tilt=0, sag=.03, seed=1, solids=(), cornice=True):
    """A house on any outline, for the corner of a block. points: its walls around (x, y), counterclockwise. sides: for each wall a list of
    openings, or None for a wall nobody sees. The mansard roof rises `bend` (in, up) on all sides and then `top` more to a short ridge."""
    clad = clad or [(0, 2.6, 'lap'), (2.6, 99, 'lap')]; X, Y = [p[0] for p in points], [p[1] for p in points]; mx, my = (min(X) + max(X)) / 2, (min(Y) + max(Y)) / 2
    with k.at(x, y, z):
        with settled(k, lean, 0, tilt, sag, max(X) - min(X), max(Y) - min(Y), h + 2, seed):
            for i, openings in enumerate(sides):
                a, b = points[i], points[(i + 1) % len(points)]; L = math.dist(a, b)
                with k.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, rz=math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))): wall(k, outline(L, h), clad if openings is not None else [(0, 99, 'plain')], paint, openings or (), trim, seed=seed + 40 * i, cornice=h if cornice and openings is not None else None, rich=openings is not None)
            hip_roof(k, points, h, [bend], [(mx - ridge, my, h + bend[1] + top), (mx + ridge, my, h + bend[1] + top)], col=roof, trim=trim, snow=snow, seed=seed)
            for i, o in enumerate(dormers):
                o = dict(o); (px, py), turn = o.pop('at'), o.pop('turn')
                with k.at(px, py, 0, rz=turn): dormer(k, **dict(dict(x=0, slope=math.degrees(math.atan2(bend[1], bend[0])), paint=paint, trim=trim, seed=seed + 50 + i, col=roof), **o))
            for i, (cx, cy, up) in enumerate(chimneys): chimney_stack(k, cx, cy, h + bend[1] - .1, h + bend[1] + top + up, seed=seed + i)
        for s in solids: k.solid(*s)
