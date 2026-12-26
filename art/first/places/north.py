"""Things that the two places on the north shore (shop.py and hack.py) share.

Shapes pushed along a path, loose leaves, ink and light on flat faces, laptops, cartons, cups, soft cushions.
Like the rest of the kit they face -y and take a Kit first.
"""
from parts import *

PAPER, KRAFT = '#fbf7ec', ('#c79a63', '#bd8e58', '#d0a670', '#b58450', '#c99f6b')


# ---------- placing ----------
@contextmanager
def moving(k, name, x=0, y=0, z=0, rz=0, rx=0, ry=0, parent=None):
    """A node that rests at a point of the frame we are drawing in, turned with it."""
    turn = Euler([math.radians(a) for a in (rx, ry, rz)]).to_matrix().to_4x4()
    m = k.stack[-1] @ Matrix.Translation((x, y, z)) @ turn
    with k.node(name, tuple(m.translation), tuple(math.degrees(a) for a in m.to_euler()), parent): yield k

@contextmanager
def warped(k, bend):
    """Bends everything drawn inside a little, so that old houses and canvas are not ruler-straight. bend(x, y, z) gives the offset in the current frame."""
    first, M = len(k.cur.P), np.array(k.stack[-1])
    yield
    turn, inverse = M[:3, :3], np.linalg.inv(M[:3, :3])
    for i in range(first, len(k.cur.P)):
        p = (k.cur.P[i] - M[:3, 3]) @ inverse.T
        k.cur.P[i] = ((p + np.stack(bend(*p.T), 1)) @ turn.T + M[:3, 3]).astype('f')


# ---------- shapes along a path ----------
def frames(path):
    """For every point of a path: the point, its right and its up. Stays the same way round through loops."""
    P, out, old = [Vector(p) for p in path], [], None
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); right = t.cross(Vector((0, 0, 1)))
        if right.length < .12 and old: right = (old - t * old.dot(t))
        right.normalize()
        if old and right.dot(old) < 0: right = -right
        old = right; out.append((p, right, right.cross(t)))
    return out

def sweep(k, path, section, soft=0, smooth=40, **kw):
    """Pushes a closed outline of (right, up) points along a path. soft: how many steps to round each stretch with."""
    F = frames(ease([Vector(p) for p in path], k=soft) if soft else path); n = len(section)
    V = [tuple(p + a * x + u * z) for p, a, u in F for x, z in section]
    Q = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(F) - 1) for j in range(n)]
    return k.mesh(V, Q + [tuple(range(n)), tuple(range((len(F) - 1) * n, len(F) * n))], smooth=smooth, **kw)

def band(k, points, w, d, closed=False, b=0, smooth=30, **kw):
    """A flat stroke through (x, z) points, w wide and d deep, standing up and facing -y: numbers, arrows, drawings."""
    P, L, R, n = [Vector(p) for p in points], [], [], len(points)
    for i, p in enumerate(P):
        a = (p - P[i - 1]).normalized() if i or closed else None; c = (P[(i + 1) % n] - p).normalized() if i < n - 1 or closed else None
        a, c = a or c, c or a; m = Vector((-a.y - c.y, a.x + c.x)).normalized(); s = min(1 / max(m.dot(Vector((-c.y, c.x))), .3), 1.7) * w / 2
        L.append(p + m * s); R.append(p - m * s)
    V = [(q.x, y, q.y) for y in (-d / 2, d / 2) for side in (L, R) for q in side]; F = []
    for i in range(n if closed else n - 1):
        j = (i + 1) % n; F += [(i, j, n + j, n + i), (2 * n + i, 3 * n + i, 3 * n + j, 2 * n + j), (i, 2 * n + i, 2 * n + j, j), (n + i, n + j, 3 * n + j, 3 * n + i)]
    if not closed: F += [(0, n, 3 * n, 2 * n), (n - 1, 3 * n - 1, 4 * n - 1, 2 * n - 1)]
    return k.mesh(V, F, b=b, seg=1, smooth=smooth, **kw)

def arc(x, z, r, a0, a1, n=12, rz=None):
    """Points (x, z) on part of a circle, from angle a0 to a1 in degrees."""
    return [(x + r * math.cos(a), z + (rz or r) * math.sin(a)) for a in (math.radians(a0 + (a1 - a0) * i / n) for i in range(n + 1))]


# ---------- loose triangles ----------
def corners(k, P, N, col, m='plain', gloss=0., glow=0.):
    """Triangles, three corners each, with their own normals. col: a palette name or one linear color per corner."""
    M = np.array(k.stack[-1]); P = np.asarray(P, float) @ M[:3, :3].T + M[:3, 3]; N = np.asarray(N, float) @ np.linalg.inv(M[:3, :3]); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9
    C = np.tile(lin(col), (len(P), 1)) if isinstance(col, str) else np.clip(col, 0, 1); full = lambda v, t='f': np.full(len(P), v, t)
    for key, v in zip(('P', 'N', 'C', 'gloss', 'glow', 'mat', 'small'), (P.astype('f'), N.astype('f'), np.asarray(C, 'f'), full(gloss), full(glow), full(MATERIALS[m], 'u1'), full(k.is_small, '?'))): getattr(k.cur, key).append(v)

def marks(k, rects, y=0, m='plain', glow=0., gloss=0.):
    """Flat ink or light on a face that looks to -y. rects: (x, z, width, height, color), the point is the middle."""
    P, C = [], []
    for x, z, w, h, col in rects:
        a, b, c, d = (x - w / 2, y, z - h / 2), (x + w / 2, y, z - h / 2), (x + w / 2, y, z + h / 2), (x - w / 2, y, z + h / 2); P += [a, b, c, a, c, d]; C += [lin(col)] * 6
    corners(k, P, np.tile([0, -1., 0], (len(P), 1)), np.array(C), m, gloss, glow)

def foliage(k, blobs, n=60, size=.07, cols=('leaf', 'moss'), seed=1, core=.8, m='leaf', low=-.5):
    """Leaves around soft lumps. blobs: ((x, y, z), (rx, ry, rz)). n: leaves on each. low: how far down the leaves go (-1 to 1)."""
    q = random.Random(seed); P, N, C = [], [], []; shades = [lin(c) for c in cols]
    for at, r in blobs:
        if core: k.ball(1, at, k=[v * core for v in r], col=cols[-1], n=1, m=m, j=.02)
        for _ in range(n):
            d = Vector((q.gauss(0, 1), q.gauss(0, 1), q.gauss(.25, 1))).normalized()
            if d.z < low: d.z = -d.z
            p = Vector([a + d[i] * r[i] * q.uniform(.86, 1.12) for i, a in enumerate(at)]); face = (d + Vector([q.uniform(-.55, .55) for _ in range(3)])).normalized(); t = face.cross(Vector((q.uniform(-1, 1), q.uniform(-1, 1), q.uniform(-.3, 1)))).normalized(); s = face.cross(t); g = size * q.uniform(.7, 1.35)
            a, b, c, e = p - t * g, p + s * g * .5 - face * g * .16, p + t * g, p - s * g * .5 - face * g * .16; soft = (d * 1.4 + face).normalized()
            P += [a, b, c, a, c, e] if (b - a).cross(c - a).dot(soft) > 0 else [a, c, b, a, e, c]; N += [soft] * 6; C += [shades[q.randrange(len(shades))] * q.uniform(.78, 1.22)] * 6
    corners(k, P, N, np.array(C), m)


# ---------- cloth ----------
def quads(k, P, N, cols, **kw):
    """Draws a grid of points as smooth faces. P, N: (across + 1, along + 1, 3). cols: one linear color per step across."""
    A, B, C, D = (np.s_[:-1, :-1], np.s_[1:, :-1], np.s_[1:, 1:], np.s_[:-1, 1:]); i, j = (v // 2 for v in (P.shape[0] - 1, P.shape[1] - 1))
    turn = np.dot(np.cross(P[i + 1, j] - P[i, j], P[i + 1, j + 1] - P[i, j]), N[i, j]) < 0; order = (A, D, C, A, C, B) if turn else (A, B, C, A, C, D)
    corners(k, np.stack([P[q] for q in order], 2).reshape(-1, 3), np.stack([N[q] for q in order], 2).reshape(-1, 3), np.repeat(np.asarray(cols), (P.shape[1] - 1) * 6, 0), **kw)

def sheet(k, at, strips, nu=2, nv=5, th=.035, out=(0, 0, 1), m='cloth', **kw):
    """Canvas with some thickness. at(u, v) gives the point u across and v down the fall, both 0 to 1. strips: a color for each panel. out: roughly where its good side looks."""
    n = len(strips) * nu; P = np.array([[at(i / n, j / nv) for j in range(nv + 1)] for i in range(n + 1)], float); du, dv = np.gradient(P, axis=0), np.gradient(P, axis=1); unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
    N = unit(np.cross(du, dv)); N = N if (N @ np.array(out, float)).mean() > 0 else -N; U = P - N * th; cols = np.repeat([lin(c) for c in strips], nu, 0)
    quads(k, P, N, cols, m=m, **kw); quads(k, U, -N, cols, m=m, **kw)
    for edge, side, c in ((np.s_[:, -1], unit(dv[:, -1]), cols), (np.s_[:, 0], -unit(dv[:, 0]), cols), (np.s_[0], -unit(du[0]), np.repeat(cols[:1], nv, 0)), (np.s_[-1], unit(du[-1]), np.repeat(cols[-1:], nv, 0))): quads(k, np.stack([P[edge], U[edge]], 1), np.stack([side, side], 1), c, m=m, **kw)

def valance(k, at, strips, drop=.34, m='cloth', **kw):
    """The scalloped edge under an eave. at(u) gives the point, 0 to 1. One scallop for each color."""
    n = len(strips)
    for i, c in enumerate(strips):
        a, b = Vector(at(i / n)), Vector(at((i + 1) / n)); side = (b - a).normalized(); face = side.cross(Vector((0, 0, 1))); rim = [a, b] + [a.lerp(b, 1 - q / 6) - Vector((0, 0, drop * (.52 + .48 * math.sin(math.pi * q / 6)))) for q in range(7)]
        for lift, sign in ((.008, 1), (-.008, -1)):
            P = [p + face * lift for p in rim]; T = [(P[0], P[q + 1], P[q]) for q in range(1, len(P) - 1)]; T = [t if sign < 0 else t[::-1] for t in T]
            T = [t if (t[1] - t[0]).cross(t[2] - t[0]).dot(face * sign) > 0 else t[::-1] for t in T]; corners(k, [tuple(p) for t in T for p in t], [tuple(face * sign)] * (len(T) * 3), c, m, **kw)

def pennant(k, at, l=.8, h=.42, rz=0, col='orange', wave=.09, tail=.05):
    """A long flag that leaves its pole at `at` toward +x. tail: how wide its end still is. Never 0: a point faces nowhere, so it would turn black."""
    with k.at(*at, rz=rz): sheet(k, lambda u, v: (l * u, wave * math.sin(u * 5.2) * u, -h / 2 - (h * (1 - u) + tail * u) * (v - .5) - .05 * u), [col] * 3, 2, 1, .02, (0, -1, 0))


# ---------- light on a string ----------
def bulbs(k, points, r=.05, col='lamp', glow=1):
    """Bulbs small and cheap enough for a hundred of them: two four-sided points."""
    P, N = [], []
    for p in points:
        x, y, z = p; T = [(r, 0), (0, r), (-r, 0), (0, -r)]
        for i in range(4):
            a, b = T[i], T[(i + 1) % 4]; c = ((a[0] + b[0]), (a[1] + b[1]))
            for tip in (1.3, -1.3): q = [(x + a[0], y + a[1], z), (x + b[0], y + b[1], z), (x, y, z + tip * r)]; P += q if tip > 0 else q[::-1]; N += [(c[0], c[1], tip * r)] * 3
    corners(k, P, N, col, 'led', 0, glow)

def festoon(k, a, b, sag=.45, gap=.42, every=0, p=.45, r=.05, wire=.014, flags=()):
    """Bulbs on a wire from a to b. every: how many bulbs share one real lamp (0: none is real). flags: colors of small pennants between the bulbs."""
    a, b = Vector(a), Vector(b); n = max(4, round((b - a).length / gap)); at = lambda t: a.lerp(b, t) - Vector((0, 0, sag * 4 * t * (1 - t))); P = [at(i / n) for i in range(n + 1)]; k.tube([tuple(q) for q in P[::2] + ([P[-1]] if n % 2 else [])], wire, col='char', n=3, round=False)
    bulbs(k, [(q.x, q.y, q.z - r * 1.5) for q in P[1:-1]], r); [k.lamp(q.x, q.y, q.z - r * 2, 4.2, 'lamp', p, r, .5) for i, q in enumerate(P[1:-1]) if every and i % every == every // 2]
    for i in range(n if flags else 0):
        c, d = at((i + .18) / n), at((i + .82) / n); e = c.lerp(d, .5) - Vector((0, 0, .26)); side = (d - c).cross(Vector((0, 0, 1))).normalized() * .004
        for w in (1, -1): T = [c + side * w, d + side * w, e + side * w]; T = T if (T[1] - T[0]).cross(T[2] - T[0]).dot(side * w) > 0 else T[::-1]; corners(k, [tuple(q) for q in T], [tuple(side * w * 250)] * 3, flags[i % len(flags)], 'cloth')


# ---------- things ----------
CODE = ('#9fdcff', '#ffb45c', '#8fe0a0', '#eef2f6', '#f27a54')
def screen_face(k, w, h, page=0, rows=4, y=0, glow=.8, back='#1b3550'):
    """A lit screen, w x h around the origin, looking to -y: a few bold lines of code, thick enough to be painted."""
    q = random.Random(page * 7 + 3); marks(k, [(0, 0, w, h, back)], y, 'led', .5); u = h / (rows + .6); out = []
    for i in range(rows):
        x = -w * .42 + q.choice((0, .10, .20)) * w
        for _ in range(q.choice((1, 2, 2))):
            l = q.uniform(.20, .38) * w
            if x + l > w * .45: break
            out.append((x + l / 2, h / 2 - (i + .8) * u, l, u * .46, q.choice(CODE))); x += l + w * .05
    marks(k, out, y - .003, 'led', glow)

def laptop(k, at=(0, 0, 0), rz=0, screen=None, page=0, col='silver', tilt=20, s=1.25):
    """An open laptop whose screen faces -y. screen: the name of a panel for the browser, otherwise it glows with code."""
    with k.at(*at, rz=rz, k=s):
        k.box(.36, .26, .022, col=col, m='metal', b=0, gloss=.5); k.box(.31, .13, .002, (0, .045, .022), col='char', b=0)
        with k.at(0, .125, .02, rx=-tilt):
            k.box(.36, .016, .245, (0, .008, 0), col=col, m='metal', b=0, gloss=.5)
            if screen: marks(k, [(0, .124, .345, .225, 'black')], -.0015); k.panel(screen, .325, .205, (0, -.005, .124))
            else:
                with k.at(0, -.002, .124): screen_face(k, .335, .215, page)

def monitor(k, at, rz=0, w=.72, h=.42, page=0, up=.16, screen=None):
    with k.at(*at, rz=rz):
        k.box(.26, .20, .02, col='graph', b=0); k.box(.06, .05, up + .1, (0, .03, 0), col='graph', b=0); k.box(w + .05, .045, h + .05, (0, 0, up), col='char', b=.008, seg=1)
        if screen: k.panel(screen, w, h, (0, -.027, up + .025 + h / 2))
        else:
            with k.at(0, -.025, up + .025 + h / 2): screen_face(k, w, h, page, 5)

def carton(k, w=.5, d=.42, h=.36, at=(0, 0, 0), rz=0, rx=0, ry=0, col=None, tape='orange', label=True, q=rng):
    """A parcel with tape and a big address label. Much cheaper than parts.parcel, for large numbers of them."""
    with k.at(*at, rz=rz, rx=rx, ry=ry):
        k.box(w, d, h, col=col or q.choice(KRAFT), b=.012, seg=1, j=.04)
        if tape:
            for turn in (0, 180):
                with k.at(rz=turn): marks(k, [(0, h * .8, .06, h * .4, tape)], -d / 2 - .002)
            with k.at(0, 0, h + .002, rx=-90): marks(k, [(0, 0, .06, d, tape)])
        if label: x, z = w * .27, h * .54; marks(k, [(x, z, w * .32, h * .46, PAPER)], -d / 2 - .003); marks(k, [(x - w * .02, z + h * .12, w * .22, h * .06, 'char'), (x, z - h * .09, w * .24, h * .15, 'char')], -d / 2 - .005)

def open_carton(k, w=.6, d=.45, h=.4, at=(0, 0, 0), rz=0, col='#c99f6b', flaps=(-28, 35, 20, 42), fill='paper'):
    """A carton with its flaps up. flaps: how far each one (front, right, back, left) hangs outward, in degrees."""
    with k.at(*at, rz=rz):
        for a, l, e in ((0, w, d), (90, d, w), (180, w, d), (270, d, w)):
            with k.at(rz=a):
                k.box(l, .014, h, (0, -e / 2 + .007, 0), col=col, b=0)
                with k.at(0, -e / 2 + .007, h, rx=flaps[a // 90]): k.box(l - .03, .010, min(w, d) * .48, col=col, b=0, j=.05)
        k.box(w - .02, d - .02, .012, col='#a87c4a', b=0)
        if fill:
            q = random.Random(int(w * 1000)); [k.ball(.11, (q.uniform(-w * .3, w * .3), q.uniform(-d * .3, d * .3), h - .10), (q.uniform(0, 90), q.uniform(0, 90), 0), (1, .8, .55), fill, 1, m='cloth', j=.03) for _ in range(6)]

def mug(k, at=(0, 0, 0), col='orange', s=1, rz=0):
    with k.at(*at, k=s, rz=rz): k.lathe([(0, 0), (.038, 0), (.042, .008), (.042, .095), (.036, .095), (.034, .075), (0, .075)], col=col, n=10, gloss=.5); k.lathe([(0, .076), (.035, .076)], col='#4a2f20', n=8); k.tube([(.040, 0, .078), (.066, 0, .070), (.066, 0, .034), (.040, 0, .026)], .007, col=col, n=4, gloss=.5)

def soft(k, w, d, h, at=(0, 0, 0), rot=(0, 0, 0), col='cream', dent=0, n=3, edge=.42, m='cloth', **kw):
    """Something stuffed, standing on `at`: cushions, bean bags, sacks. dent: how deep somebody sat in it. edge: lower is boxier."""
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=n, radius=1)
    for v in bm.verts:
        c = v.co.normalized(); c = Vector([math.copysign(abs(a) ** (edge * 2), a) for a in c]); r = math.hypot(c.x, c.y)
        v.co = Vector((c.x * w / 2, c.y * d / 2, (c.z * .5 + .5) * h - (dent * math.exp(-(r / .55) ** 2) if c.z > 0 else 0)))
    o = k.object(bm, 0, smooth=180); put(o, at, rot); return k.add(o, col, m=m, **kw)

def gull(k, at, rz=0, s=1.0):
    """A herring gull that has seen a landing place and will not give it back."""
    with k.at(*at, rz=rz, k=s):
        k.ball(.10, (0, .02, .155), (12, 0, 0), (.78, 1.55, .80), 'white', 2, m='plaster'); k.ball(.058, (0, -.135, .265), k=(.9, 1.05, .95), col='white', n=2, m='plaster'); k.tube([(0, -.09, .17), (0, -.125, .25)], [.055, .048], col='white', n=8, round=False, m='plaster')
        for q in (1, -1): k.ball(.10, (q * .055, .075, .175), (8, 0, q * 7), (.42, 1.75, .62), 'steel', 2, m='plaster'); k.ball(.009, (q * .046, -.165, .280), col='black', n=1, gloss=.9); k.tube([(q * .035, .01, .09), (q * .035, .0, 0)], .007, col='orange', n=4, round=False); k.box(.045, .05, .006, (q * .035, -.015, 0), col='orange', b=0)
        k.box(.06, .13, .016, (0, .235, .165), (14, 0, 0), 'char', b=.004, seg=1); k.tube([(0, -.185, .262), (0, -.245, .250)], [.016, .006], col='gold', n=6, round=False)

def beanbag(k, at, rz=0, col='orange', s=1.0):
    """One big soft drop that still shows where somebody sat. The back is toward +y."""
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1)
    for v in bm.verts:
        x, y, z = v.co; up = max(z, 0); v.co = (x * (.56 - .20 * up * max(y, 0) ** .5), y * .56 + .16 * up, (z * .36 + .36) * (1 + .75 * up * max(0, y + .25)) - .20 * math.exp(-((x / .42) ** 2 + ((y + .18) / .40) ** 2)) * up)
    o = k.object(bm, 0, smooth=180); put(o, at, (0, 0, rz)); o.scale = [s] * 3; return k.add(o, col, m='cloth')

def wheel(k, r, spokes=8, tire=.026, at=(0, 0, 0)):
    ring = lambda R, n: [(R * math.cos(i * math.tau / n), 0, R * math.sin(i * math.tau / n)) for i in range(n)]
    with k.at(*at):
        k.tube(ring(r - tire, 22), tire, col='rubber', n=6, round=False, closed=True); k.tube(ring(r - tire * 2.2, 22), tire * .5, col='silver', n=4, round=False, closed=True, m='metal', gloss=.6); k.cyl(.022, .09, rot=(90, 0, 0), col='silver', n=8, b=0, mid=True, m='metal')
        for i in range(spokes): a = i * math.tau / spokes; k.tube([(.02 * math.cos(a), .014 * (-1) ** i, .02 * math.sin(a)), ((r - .05) * math.cos(a), 0, (r - .05) * math.sin(a))], .0075, col='silver', n=3, round=False, m='metal')

def bicycle(k, at, rz=0, col='red', load=False):
    """An old town bike, the same one in both places. It looks along +y; its own side view is drawn with x forward and z up. load: it carries parcels."""
    with k.at(*at, rz=rz), k.at(rz=90, rx=4):
        rear, front, bb, seat, head, neck = (-.50, 0, .33), (.56, 0, .33), (-.05, 0, .29), (-.21, 0, .80), (.34, 0, .88), (.385, 0, .72)
        t = lambda P, r=.016, c=col, n=6, **q: k.tube(P, r * 1.4, col=c, n=n, m='metal', gloss=.5, **q)     # thicker than a real one, so that it can be painted
        wheel(k, .33, at=rear); wheel(k, .33, at=front)
        t([bb, seat], .017); t([bb, (.12, 0, .40), neck], .019); t([(-.13, 0, .55), (.08, 0, .58), head], .014); t([head, neck], .021, round=False); t([neck, (.45, 0, .55), front], .015)
        for s in (1, -1): t([(bb[0], s * .02, bb[2]), (-.3, s * .05, .31), (rear[0], s * .055, rear[2])], .010, n=5); t([(seat[0] + .02, s * .015, .72), (rear[0], s * .055, rear[2])], .009, n=4, round=False)
        t([seat, (-.235, 0, .90)], .012, 'silver', round=False); soft(k, .27, .19, .075, (-.25, 0, .895), col='walnut', n=2, m='cloth')
        t([head, (.32, 0, 1.0)], .012, 'silver', round=False); t([(.10, .30, 1.02), (.22, .27, 1.05), (.33, .12, 1.03), (.33, 0, 1.01), (.33, -.12, 1.03), (.22, -.27, 1.05), (.10, -.30, 1.02)], .012, 'silver')
        for s in (1, -1): k.tube([(.08, s * .305, 1.015), (.19, s * .28, 1.045)], .019, col='walnut', n=6, round=False)
        for c, a0, a1 in ((rear, 20, 200), (front, 10, 165)):                              # mudguards
            sweep(k, [(c[0] + .372 * math.cos(a), 0, c[2] + .372 * math.sin(a)) for a in (math.radians(a0 + (a1 - a0) * i / 10) for i in range(11))], [(-.032, -.004), (-.018, .006), (.018, .006), (.032, -.004), (.018, .001), (-.018, .001)], col=col, m='metal', gloss=.5)
        k.cyl(.085, .012, (bb[0], -.045, bb[2]), (90, 0, 0), 'silver', n=14, b=0, mid=True, m='metal'); t([(bb[0], -.05, bb[2]), (.04, -.07, .15)], .010, 'silver', round=False); k.box(.09, .07, .02, (.05, -.11, .13), col='char', b=0); t([(bb[0], .05, bb[2]), (-.14, .07, .43)], .010, 'silver', round=False); k.box(.09, .07, .02, (-.15, .11, .42), col='char', b=0)
        t([(-.20, 0, .20), (-.24, .10, .02)], .010, 'silver', round=False)
        # rack behind, basket in front
        for s in (1, -1): t([(-.30, s * .06, .74), (-.72, s * .06, .74), (rear[0], s * .06, rear[2])], .007, 'char', 4, round=False)
        if load: carton(k, .34, .30, .20, (-.55, 0, .75), 90)
        with k.at(.52, 0, .80):
            for z, a in ((0, .15), (.11, .17), (.22, .19)): k.tube([(a, -a, z), (a, a, z), (-a * .7, a, z), (-a * .7, -a, z)], .012, col='#b98a55', n=4, round=False, closed=True, m='wood')
            for i in range(10): u = i * math.tau / 10; c, s = math.cos(u), math.sin(u); m_ = 1 / max(abs(c), abs(s)); px, py = c * m_, s * m_; px = px * (1 if px > 0 else .7); k.tube([(px * .15, py * .15, 0), (px * .19, py * .19, .22)], .010, col='#b98a55', n=3, round=False, m='wood')
            if load: carton(k, .22, .22, .20, (.02, 0, .02), 12)
            k.box(.24, .26, .01, (.02, 0, 0), col='#a5794a', b=0)
        k.ball(.045, (.44, 0, .92), k=(1.2, 1, 1), col='silver', n=1, m='metal'); k.ball(.03, (.478, 0, .92), col='lamp', n=1, glow=1, m='led')
