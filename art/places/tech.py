"""Technical things that the two night places (pure.py and redo.py) share.

Everything here is made for the brush: few parts, bold ones, one clean face to each side. A curve is cut into short straight pieces,
because every piece becomes a stroke of its own and the strokes then follow the curve.
"""
from parts import *
from island import ground, road_at

COPPER, CEDAR, CEDAR_DARK, BASALT, WET = '#dd9258', '#b97a4a', '#7d4b30', '#4a4c55', '#383b45'
WARM, CYAN = '#ffbd6b', '#3fc4ee'                        # the two colors of light lines. Their glow stays low (.2 to .3): more of it only makes them white


# ---------- drawing helpers ----------
@contextmanager
def glass(k, name='clear'):
    """See-through glass, drawn right here. It lives in a node of its own because it must not block the baked light."""
    here = k.stack[-1].copy()
    with k.node(name):
        k.stack.append(here)
        try: yield k
        finally: k.stack.pop()

@contextmanager
def moving(k, name, x=0, y=0, z=0, rz=0, parent=None):
    """A node that rests at a point of the current frame, turned about the vertical like everything around it."""
    m = k.stack[-1] @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(rz), 4, 'Z')
    with k.node(name, tuple(m.translation), tuple(math.degrees(a) for a in m.to_euler()), parent): yield k

def block(k, w, d, h, at=(0, 0, 0), rot=(0, 0, 0), col='cream', **kw):
    """A box with crisp edges."""
    k.box(w, d, h, at, rot, col, b=0, **kw)

def beam(k, a, b, w=.14, d=.12, **kw):
    """A straight timber from a to b: w wide seen from the front, d deep."""
    a, b = Vector(a), Vector(b); t = (b - a).normalized(); x = Vector((0, 1, 0)).cross(t); x = x.normalized() if x.length > .05 else Vector((1, 0, 0)); m = Matrix((x, t.cross(x), t)).transposed()
    k.box(w, d, (b - a).length, tuple(a), tuple(math.degrees(v) for v in m.to_euler()), b=0, **kw)

def circle(r, n=32, z=0, a0=0, a1=360):
    """Points on a circle around the origin (without the last one if it is a full turn)."""
    m = n if a1 - a0 >= 360 else n + 1
    return [(r * math.cos(a), r * math.sin(a), z) for a in (math.radians(a0 + (a1 - a0) * i / n) for i in range(m))]

def frames(path, closed=False):
    """For every point of a path: the point, the way to the right of it and the way up from it."""
    P = [Vector(p) for p in path]; n = len(P); out = []
    for i, p in enumerate(P):
        t = P[(i + 1) % n] - P[i - 1] if closed else P[min(i + 1, n - 1)] - P[max(i - 1, 0)]
        t.normalize(); s = t.cross(Vector((0, 0, 1))); s.normalize(); out.append((p, s, s.cross(t)))
    return out

def sweep(k, path, outline, closed=False, smooth=0, **kw):
    """Push a closed outline of (right, up) points along a path that never stands upright: rails, gutters, ribbons. path: points, or what frames() gave."""
    V, F, m = [], [], len(outline); R = path if len(path[0]) == 3 and isinstance(path[0][0], Vector) else frames(path, closed); n = len(R)
    for p, s, u in R: V += [p + s * a + u * b for a, b in outline]
    for i in range(n if closed else n - 1):
        j = (i + 1) % n; F += [(i * m + q, i * m + (q + 1) % m, j * m + (q + 1) % m, j * m + q) for q in range(m)]
    if not closed: F += [tuple(range(m)), tuple(range((n - 1) * m, n * m))]
    k.mesh(V, F, smooth=smooth, **kw)

def bar(x0, x1, z0, z1): return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]

def line(k, points, color=WARM, r=.03, glow=.24, closed=False):
    """A line of light, square in section. It has no lamps of its own: place a few by hand where the light should land."""
    P = [Vector(p) for p in points]; V, F = [], []
    for a, b in zip(P, P[1:] + (P[:1] if closed else [])):
        t = (b - a).normalized(); s = t.cross(Vector((0, 0, 1))); s = s.normalized() if s.length > .05 else Vector((1, 0, 0)); u = s.cross(t); n = len(V)
        V += [p + s * x * r + u * z * r for p in (a, b) for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; F += [(n + i, n + (i + 1) % 4, n + 4 + (i + 1) % 4, n + 4 + i) for i in range(4)] + [(n + 3, n + 2, n + 1, n), (n + 4, n + 5, n + 6, n + 7)]
    k.mesh(V, F, smooth=0, col=color, m='led', glow=glow)

def resample(points, step, closed=False):
    """Even steps along a line through points."""
    P = [Vector(p) for p in points] + ([Vector(points[0])] if closed else []); s = [0.]
    for a, b in zip(P, P[1:]): s.append(s[-1] + (b - a).length)
    n = max(1, round(s[-1] / step)); out = []; j = 0
    for i in range(n if closed else n + 1):
        d = s[-1] * i / n
        while j < len(s) - 2 and s[j + 1] < d: j += 1
        out.append(P[j].lerp(P[j + 1], (d - s[j]) / max(s[j + 1] - s[j], 1e-6)))
    return out

def sheet(k, V, F, both=False, **kw):
    """A thin surface with the winding as given. both=True can be seen from the back as well."""
    if both: n = len(V); F = list(F) + [tuple(i + n for i in f[::-1]) for f in F]; V = list(V) + list(V)
    k.mesh(V, F, keep=True, **kw)

def plane(k, at, u, v, step=1.1, **kw):
    """One flat face from a corner and its two sides. It looks towards u x v. Cut into cells only so that lamp light can vary along it."""
    at, u, v = Vector(at), Vector(u), Vector(v); n, m = max(1, round(u.length / step)), max(1, round(v.length / step))
    k.mesh([at + u * (i / n) + v * (j / m) for i in range(n + 1) for j in range(m + 1)], [(i * (m + 1) + j, (i + 1) * (m + 1) + j, (i + 1) * (m + 1) + j + 1, i * (m + 1) + j + 1) for i in range(n) for j in range(m)], keep=True, **kw)

def prism(k, outline, x0, x1, **kw):
    """An outline of (y, z) points pushed along x from x0 to x1: awnings, sloping roofs, benches."""
    k.slab(outline, x1 - x0, ((x0 + x1) / 2, 0, 0), (0, 0, 90), b=0, **kw)

def wedges(k, r0, r1, d, n, at=(0, 0, 0), rot=(0, 0, 0), a0=0, a1=360, gap=0, cols=('steel',), steps=2, **kw):
    """A ring that faces -y, built from n blocks. gap: degrees left open between two of them."""
    u = (a1 - a0) / n
    for i in range(n):
        s, e = a0 + i * u + gap / 2, a0 + (i + 1) * u - gap / 2; arc = [math.radians(s + (e - s) * j / steps) for j in range(steps + 1)]
        k.slab([(r1 * math.cos(a), r1 * math.sin(a)) for a in arc] + [(r0 * math.cos(a), r0 * math.sin(a)) for a in arc[::-1]], d, at, rot, cols[i % len(cols)], b=0, j=.02, **kw)


# ---------- surfaces ----------
def clip(poly, outline):
    """Cut a flat shape down to the part inside a convex outline that runs counterclockwise."""
    for (ax, ay), (bx, by) in zip(outline, outline[1:] + outline[:1]):
        side = lambda p: (bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax); out = []
        for p, q in zip(poly, poly[1:] + poly[:1]):
            a, b = side(p), side(q)
            if a >= 0: out.append(p)
            if (a > 0 > b) or (a < 0 < b): t = a / (a - b); out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
        poly = out
        if len(poly) < 3: return []
    return poly

def pavement(k, outline, z=0, step=.9, **kw):
    """One flat floor inside a convex outline. It is cut into squares only so that lamp light can vary along it."""
    xs, ys = [p[0] for p in outline], [p[1] for p in outline]; x0, y0 = min(xs), min(ys); nx, ny = math.ceil((max(xs) - x0) / step), math.ceil((max(ys) - y0) / step); V, F, seen = [], [], {}
    for i in range(nx):
        for j in range(ny):
            cell = clip([(x0 + i * step, y0 + j * step), (x0 + (i + 1) * step, y0 + j * step), (x0 + (i + 1) * step, y0 + (j + 1) * step), (x0 + i * step, y0 + (j + 1) * step)], outline); f = []
            for p in cell:
                key = (round(p[0], 3), round(p[1], 3))
                if key not in seen: seen[key] = len(V); V.append((*key, z))
                if seen[key] not in f: f.append(seen[key])
            if len(f) > 2: F.append(tuple(f))
    k.mesh(V, F, keep=True, **kw)

def boards(k, spans, z, w=.19, col=CEDAR, along='y', **kw):
    """A deck of separate boards. spans(c) gives start and end of the board whose middle line is at c, or nothing. The first and the last c come first."""
    (c0, c1), ends = spans; n = round((c1 - c0) / w); u = (c1 - c0) / n; q = random.Random(n)
    for i in range(n):
        c = c0 + (i + .5) * u; a, b = ends(c); a, b = a - q.uniform(0, .03), b + q.uniform(0, .03)
        block(k, *((u - .025, b - a) if along == 'y' else (b - a, u - .025)), .06, (c, (a + b) / 2, z - .06) if along == 'y' else ((a + b) / 2, c, z - .06), col=col, m='wood', j=.07, **kw)

def skirt(k, outline, heights, smooth=0, closed=True, **kw):
    """The upright side of a plan (counterclockwise), without top and bottom."""
    n = len(outline); V = [(x, y, z) for z in heights for x, y in outline]
    k.mesh(V, [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for r in range(len(heights) - 1) for i in range(n if closed else n - 1)], keep=True, smooth=smooth, **kw)

def rail(k, points, h=.95, gap=1.5, post=CEDAR_DARK, top=CEDAR, rails=(.45,), light=WARM, m='wood'):
    """A railing along (x, y, z) points: square posts, a broad handrail with a line of light under it, one or two bars."""
    P = [Vector(p) for p in points]; up = lambda z: [p + Vector((0, 0, z)) for p in P]
    for p, s, u in frames(resample(P, gap)): block(k, .09, .09, h + .2, (p.x, p.y, p.z - .2), (0, 0, math.degrees(math.atan2(s.y, s.x))), post, m=m)
    sweep(k, up(h), bar(-.07, .07, 0, .06), col=top, m='wood')
    for z in rails: sweep(k, up(z), bar(-.025, .025, -.025, .025), col=post, m=m)
    if light: line(k, up(h - .035), light, r=.025)


# ---------- signs: shapes that must be read at a glance ----------
def sign(k, outline, d=.10, at=(0, 0, 0), rot=(0, 0, 0), col='white', glow=.4, **kw):
    """A flat shape of (x, z) points that stays crisp in the painting. It has to stand 7 cm in front of what is behind it, or strokes will cover it."""
    k.slab(outline, d, at, rot, col, b=0, m='sign', glow=glow, **kw)

def ribbon(points, w):
    """The outline of a line w wide through (x, z) points, with sharp corners."""
    P = [Vector(p) for p in points]; left, right = [], []
    for i, p in enumerate(P):
        a, b = (p - P[i - 1]).normalized() if i else None, (P[i + 1] - p).normalized() if i < len(P) - 1 else None; a, b = a or b, b or a
        n = Vector((-a.y - b.y, a.x + b.x)).normalized(); o = n * (w / 2 / max(.3, n.dot(Vector((-a.y, a.x))))); left.append(tuple(p + o)); right.append(tuple(p - o))
    return right + left[::-1]

def check_mark(s=1, w=.24): return ribbon([(-.46 * s, .02 * s), (-.12 * s, -.32 * s), (.48 * s, .36 * s)], w)

def arrow(s=1, w=.26):
    """An arrow that points up, s tall, standing on z = 0."""
    h = .46 * s; return [(-w / 2, 0), (w / 2, 0), (w / 2, s - h), (h * .86, s - h), (0, s), (-h * .86, s - h), (-w / 2, s - h)]

def round_arrow(r=1, w=.24, a0=38, turn=262, n=16):
    """An arrow that comes back to where it began: the sign for a return, and for doing something again."""
    arc = lambda q, a, b: [(q * math.cos(t), q * math.sin(t)) for t in (math.radians(a + (b - a) * i / n) for i in range(n + 1))]
    t = math.radians(a0); out, along = Vector((math.cos(t), math.sin(t))), Vector((math.sin(t), -math.cos(t))); wing = lambda e: tuple(out * (r + e * w * 1.05))
    return arc(r + w / 2, a0, a0 + turn) + arc(r - w / 2, a0 + turn, a0) + [wing(-1), tuple(out * (r - w * .25) + along * w * 1.75), wing(1)]

def board(k, id, w, h, at, rz=0, col='#262a38', rim=.11, deep=.30, light=0):
    """A light box for numbers. The browser fills panel `id`. The back lies well behind the panel, so that no brush stroke reaches over it."""
    with k.at(*at, rz=rz):
        for s in (1, -1): block(k, rim, deep, h + 2 * rim, (s * (w + rim) / 2, deep / 2 - .06, -h / 2 - rim), col=col, m='metal'); block(k, w, deep, rim, (0, deep / 2 - .06, s * (h + rim) / 2 - rim / 2), col=col, m='metal')
        block(k, w, .05, h, (0, deep - .10, -h / 2), col=col, m='metal'); k.panel(id, w, h, (0, 0, 0))
        if light: k.lamp(0, -.7, -.1, 2.6, p=light, size=.03, halo=0)


# ---------- plants ----------
def blades(k, items, col='leaf', seg=2, m='leaf', **kw):
    """Leaves, all in one mesh, seen from both sides. items: (foot, way it leans, length, width, droop)."""
    V, F = [], []
    for foot, lean, L, w, droop in items:
        f, d = Vector(foot), Vector(lean).normalized(); s = d.cross(Vector((0, 0, 1))); s = s.normalized() if s.length > .05 else Vector((1, 0, 0)); b = len(V)
        for i in range(seg + 1): t = i / seg; p = f + d * L * t - Vector((0, 0, droop * L * t * t)); ww = w * math.sin(math.pi * (.16 + .84 * t) ** .8) * .5 + .004; V += [p - s * ww, p + s * ww]
        F += [(b + 2 * i, b + 2 * i + 1, b + 2 * i + 3, b + 2 * i + 2) for i in range(seg)]
    sheet(k, V, F, both=True, col=col, m=m, smooth=60, **kw)

def tuft(k, at=(0, 0, 0), r=.2, h=.35, n=8, w=.06, col='leaf', seed=0, droop=.35, up=1.0, **kw):
    """A clump of leaves or grass."""
    q = random.Random(seed); items = []
    for i in range(n): a = i * 2.4 + q.uniform(-.4, .4); o = r * q.uniform(.0, .35); L = h * q.uniform(.65, 1.1); items.append(((at[0] + math.cos(a) * o, at[1] + math.sin(a) * o, at[2]), (math.cos(a) * r / h, math.sin(a) * r / h, up), L, w * q.uniform(.8, 1.2), droop * q.uniform(.6, 1.4)))
    blades(k, items, col, j=.06, **kw)

def crown(k, r, at, cols, n=26, kk=(1, 1, .8), size=.18, seed=1):
    """Foliage of a small tree or bush: a soft core with single leaves standing out all around."""
    q = random.Random(seed); c = Vector(at); cushion(k, r * .86, at, kk, cols[0], seed=seed, j=.05, n=1)
    for col in cols:
        items = []
        for _ in range(n // len(cols)): a, z = q.uniform(0, math.tau), q.uniform(-.25, 1); w = math.sqrt(1 - z * z); d = Vector((math.cos(a) * w, math.sin(a) * w, z)); items.append((c + Vector((d.x * r * kk[0], d.y * r * kk[1], d.z * r * kk[2])) * .84, d + Vector((q.uniform(-.6, .6), q.uniform(-.6, .6), q.uniform(-.5, .3))), size * q.uniform(.7, 1.3), size * .62, .2))
        blades(k, items, col, seg=1, j=.08)

def cushion(k, r, at=(0, 0, 0), kk=(1, 1, .45), col='moss', m='leaf', seed=1, n=2, j=.08):
    """Moss, a trimmed bush or a melting patch of snow: a soft uneven lump."""
    q = random.Random(seed); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=n, radius=1); D = [(Vector((q.gauss(0, 1), q.gauss(0, 1), abs(q.gauss(0, .7)))).normalized(), q.uniform(.05, .30)) for _ in range(8)]
    for v in bm.verts: c = v.co.normalized(); s = .90 + sum(h * max(0, c.dot(d)) ** 5 for d, h in D); v.co = Vector((c.x * s * r * kk[0], c.y * s * r * kk[1], max(c.z, -.2) * s * r * kk[2]))
    o = k.object(bm, 0, smooth=180); put(o, at, (0, 0, q.uniform(0, 360))); k.add(o, col, m=m, j=j)

def pot(k, at=(0, 0, 0), r=.16, h=.24, col='terracotta', plant='leaf', tall=.55, n=9, w=.10, seed=0, droop=.5):
    """A plant in a pot."""
    with k.at(*at): k.cyl(r * .75, h, col=col, m='plaster', n=8, r2=r, b=0); tuft(k, (0, 0, h * .9), r * 1.5, tall, n, w, plant, seed, droop)

def boulder(k, r, at=(0, 0, 0), kk=(1, 1, .8), col=BASALT, seed=1, n=13, gloss=.12, rz=None, **kw):
    """A dark rock with a few flat planes."""
    q = random.Random(seed); bm = bmesh.new()
    for i in range(n): z = 1 - 2 * (i + .5) / n; a = i * 2.39996 + q.uniform(-.6, .6); w = math.sqrt(1 - z * z); s = q.uniform(.84, 1.1); bm.verts.new((w * math.cos(a) * s * r * kk[0], w * math.sin(a) * s * r * kk[1], z * s * r * kk[2]))
    bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(14), verts=bm.verts, edges=bm.edges)
    o = k.object(bm, 0, 1, 20); put(o, at, (q.uniform(-8, 8), q.uniform(-8, 8), q.uniform(0, 360) if rz is None else rz)); k.add(o, col, m='stone', gloss=gloss, j=.05, **kw)


# ---------- desks, screens and light ----------
def screen(k, w=.62, h=.38, at=(0, 0, 0), rz=0, stand=True, seed=0, color='signal', bars=3):
    """A monitor facing -y with a few broad lines of something on it. `at` is where its foot stands."""
    q = random.Random(seed)
    with k.at(*at, rz=rz):
        z = .16 if stand else 0; block(k, w, .05, h, (0, 0, z), col='char', m='metal'); block(k, w - .06, .02, h - .06, (0, -.03, z + .03), col='#24566b', m='led', glow=.45)
        if stand: block(k, .10, .05, .18, (0, .02, 0), col='steel', m='metal')
        for i in range(bars): u = (h - .10) / bars; ww = (w - .14) * q.uniform(.4, 1); block(k, ww, .02, u * .5, ((ww - w + .14) / 2, -.045, z + .06 + i * u), col=[color, 'white', 'orange'][i % 3], m='led', glow=.5)

def desk_lamp(k, at=(0, 0, 0), rz=0, s=1, col='orange', p=.22, r=3):
    """A jointed lamp that leans over its desk (towards -y)."""
    with k.at(*at, rz=rz, k=s): k.cyl(.10, .04, col=col, m='metal', n=8, b=0); k.tube([(0, 0, .02), (0, .10, .28), (0, -.06, .48)], .018, col='steel', m='metal', n=4, round=False); k.cyl(.11, .13, (0, -.09, .40), (-28, 0, 0), col, m='metal', n=8, r2=.04, b=0); k.ball(.055, (0, -.11, .39), col='lamp', m='led', glow=1, n=1); k.lamp(0, -.12, .36, r, p=p, size=.05, halo=.4)

def pendant(k, at, drop=.5, r=.24, col='char', p=.5, reach=5, color='lamp'):
    """A hanging lamp. `at` is the ceiling."""
    x, y, z = at; k.tube([(x, y, z), (x, y, z - drop)], .015, col='char', n=4, round=False)
    k.cyl(r, .20, (x, y, z - drop - .16), col=col, m='metal', n=12, r2=r * .3, b=0); k.ball(r * .42, (x, y, z - drop - .15), col=color, m='led', glow=1, n=1); k.lamp(x, y, z - drop - .28, reach, color, p, .08, .8)

def mug(k, at=(0, 0, 0), col='cream', rz=0):
    k.cyl(.055, .13, at, col=col, m='plaster', n=8, b=0)

def books(k, n=5, at=(0, 0, 0), rz=0, h=.26, seed=0):
    q = random.Random(seed); x = 0
    with k.at(*at, rz=rz):
        for i in range(n): t = q.uniform(.05, .08); block(k, t, h * .7, h * q.uniform(.75, 1.05), (x + t / 2, 0, 0), (0, q.uniform(-1, 1), 0), q.choice(['duck', 'cream', 'mustard', 'falu', 'navy', 'sage', 'white', 'orange']), m='cloth'); x += t


# ---------- glass tubes ----------
def carried(path):
    """Like frames(), for paths that may also go straight up: point, way ahead, and two directions across that never flip."""
    P = [Vector(p) for p in path]; out = []; s = None
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        s = (t.cross(Vector((0, 0, 1))) if abs(t.z) < .9 else Vector((1, 0, 0))) if s is None else s; s = (s - t * s.dot(t)).normalized(); out.append((p, t, s, s.cross(t)))
    return out

def band(k, p, t, r, w=.10, th=.03, n=10, **kw):
    """A thin hoop around a pipe that runs in direction t through p."""
    s = t.cross(Vector((0, 0, 1))) if abs(t.z) < .9 else Vector((1, 0, 0)); s.normalize(); u = s.cross(t); V, F = [], []
    for z, q in ((-w / 2, r), (-w / 2, r + th), (w / 2, r + th), (w / 2, r)): V += [p + t * z + (s * math.cos(a) + u * math.sin(a)) * q for a in (math.tau * i / n for i in range(n))]
    for j in range(3): F += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)]
    k.mesh(V, F, smooth=0, **kw)

def glass_tube(k, path, r=.22, every=1.3, col=COPPER, light=CYAN):
    """A see-through pipe held by hoops, with a line of light along its floor. Without the glass it still reads as a tube."""
    P = resample(ease([Vector(p) for p in path]), .12); C = carried(P); n = max(1, round(every / .12))
    for p, t, s, u in C[n // 2::n]: band(k, p, t, r, col=col, m='metal', gloss=.6)
    low = [p + (Vector((0, 0, -1)) - t * -t.z).normalized() * r * .86 if abs(t.z) < .97 else p + u * r * .86 for p, t, s, u in C[::3]]
    if light: line(k, low, light, r=.024, glow=.20)
    with glass(k): k.tube([tuple(p) for p in P[::3]], r, col='#dff2f6', m='glass', n=12, round=False, gloss=1)
    return C
