"""Small technical things that the two night places (pure.py and redo.py) share.

Thin light lines, see-through glass, profiles pushed along a path, screens, desk lamps, plants, planks.
"""
from parts import *

COPPER, CEDAR, CEDAR_DARK, BASALT, WET = '#c07a4c', '#b87f54', '#8a5b3d', '#4a4c55', '#383b45'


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

def line(k, points, color='lamp', r=.012, glow=1, closed=False, n=4, round=False):
    """A thin line of light. It has no lamps of its own: place a few by hand where the light should land."""
    k.tube(points, r, col=color, n=n, round=round, closed=closed, glow=glow, m='led')

def circle(r, n=32, z=0, a0=0, a1=360):
    """Points on a circle around the origin (without the last one if it is a full turn)."""
    m = n if a1 - a0 >= 360 else n + 1
    return [(r * math.cos(a), r * math.sin(a), z) for a in (math.radians(a0 + (a1 - a0) * i / n) for i in range(m))]

def hoop(k, R, r=.01, at=(0, 0, 0), rot=(0, 0, 0), n=24, sides=5, **kw):
    k.tube(circle(R, n), r, at, rot, n=sides, round=False, closed=True, **kw)

def frames(path, closed=False):
    """For every point of a path: the point, the way to the right of it and the way up from it."""
    P = [Vector(p) for p in path]; n = len(P); out = []
    for i, p in enumerate(P):
        t = P[(i + 1) % n] - P[i - 1] if closed else P[min(i + 1, n - 1)] - P[max(i - 1, 0)]
        t.normalize(); s = t.cross(Vector((0, 0, 1))); s.normalize(); out.append((p, s, s.cross(t)))
    return out

def sweep(k, path, outline, closed=False, smooth=40, **kw):
    """Push a closed outline of (right, up) points along a path that never stands upright: rails, gutters, ribbons."""
    V, F, m = [], [], len(outline); R = frames(path, closed); n = len(R)
    for p, s, u in R: V += [p + s * a + u * b for a, b in outline]
    for i in range(n if closed else n - 1):
        j = (i + 1) % n; F += [(i * m + q, i * m + (q + 1) % m, j * m + (q + 1) % m, j * m + q) for q in range(m)]
    if not closed: F += [tuple(range(m)), tuple(range((n - 1) * m, n * m))]
    k.mesh(V, F, smooth=smooth, **kw)

def bar(x0, x1, z0, z1): return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]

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


# ---------- surfaces ----------
def planks(k, x0, x1, y0, y1, z=0, w=.15, th=.05, along='x', col=CEDAR, seed=0, gap=.012, ends=.015, keep=None):
    """Boards side by side with their top at z. keep(x, y) says where there is a floor, so that edges can curve around things."""
    q = random.Random(seed); a0, a1, b0, b1 = (x0, x1, y0, y1) if along == 'x' else (y0, y1, x0, x1); n = max(1, round((b1 - b0) / w)); u = (b1 - b0) / n
    for i in range(n):
        c = b0 + (i + .5) * u; spans = [(a0, a1)]
        if keep:
            g = [a0 + (a1 - a0) * j / 60 for j in range(61)]; on = [keep(*((t, c) if along == 'x' else (c, t))) for t in g]; spans = []; s = None
            for t, o in zip(g, on):
                if o and s is None: s = t
                if not o and s is not None: spans.append((s, t)); s = None
            if s is not None: spans.append((s, a1))
        for s, e in spans:
            s, e = s + q.uniform(-ends, ends), e + q.uniform(-ends, ends)
            if e - s < .12: continue
            size, at = ((e - s, u - gap), ((s + e) / 2, c, z - th)) if along == 'x' else ((u - gap, e - s), (c, (s + e) / 2, z - th))
            k.box(*size, th, at, (q.uniform(-.4, .4), q.uniform(-.3, .3), 0), col, m='wood', b=.007, seg=1, sub=1.1, j=.07)

def slats(k, w, h, at=(0, 0, 0), rz=0, pitch=.085, sw=.05, d=.05, col=CEDAR, back=None):
    """Upright cedar battens in front of a dark board: the warm walls of both places. Faces -y."""
    with k.at(*at, rz=rz):
        if back: k.box(w, .06, h, (0, .06, 0), col=back, m='boards', b=.004, seg=1, sub=.8)
        n = round(w / pitch); u = w / n
        for i in range(n): k.box(sw, d, h, (-w / 2 + (i + .5) * u, 0, 0), col=col, m='wood', b=.006, seg=1, sub=1.3, j=.08)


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

def tiles(k, x0, x1, y0, y1, z=0, w=1.2, d=.6, gap=.014, edge=.012, col='concrete', m='stone', vary=.07, seed=0, inside=None, shift=.5, **kw):
    """Paving with its top at z. Every stone has its own tint and a small bevel. inside: a convex outline to cut it to."""
    q = random.Random(seed); V, F, tint = [], [], []; rows, cols = max(1, round((y1 - y0) / d)), max(1, round((x1 - x0) / w)); u, v = (x1 - x0) / cols, (y1 - y0) / rows
    for r in range(rows):
        for c in range(-1, cols + 1):
            a = x0 + (c + (shift if r % 2 else 0)) * u; box = [(max(a, x0), y0 + r * v), (min(a + u, x1), y0 + r * v), (min(a + u, x1), y0 + (r + 1) * v), (max(a, x0), y0 + (r + 1) * v)]
            if box[1][0] - box[0][0] < .05: continue
            if inside: box = clip(box, inside)
            if len(box) < 3: continue
            cx, cy = sum(p[0] for p in box) / len(box), sum(p[1] for p in box) / len(box); n, b = len(box), len(V)
            for inset, zz in ((gap / 2, z - edge), (gap / 2 + edge, z)):
                for x, y in box: L = math.hypot(x - cx, y - cy) + 1e-6; f = max(0, 1 - 1.4 * inset / L); V.append((cx + (x - cx) * f, cy + (y - cy) * f, zz))
            F.append(tuple(range(b + n, b + 2 * n))); F += [(b + i, b + (i + 1) % n, b + n + (i + 1) % n, b + n + i) for i in range(n)]; tint += [1 + q.uniform(-vary, vary)] * (3 * (3 * n - 2))
    k.mesh(V, F, keep=True, col=col, m=m, smooth=20, grad=lambda P, C: np.clip(C * np.array(tint, 'f')[:, None], 0, 1), **kw)

def layer(k, outline, heights, b=.02, **kw):
    """A plan seen from above (counterclockwise), given thickness: floors, steps, walls that follow a curve. heights: from bottom to top."""
    n = len(outline); V = [(x, y, z) for z in heights for x, y in outline]; top = (len(heights) - 1) * n
    k.mesh(V, [tuple(range(n))[::-1], tuple(range(top, top + n))] + [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for r in range(len(heights) - 1) for i in range(n)], b=b, seg=1, **kw)

def rail(k, points, h=.86, gap=1.15, post=CEDAR_DARK, top=CEDAR, cables=(.24, .44, .64), light='lamp', m='wood'):
    """A railing along (x, y, z) points: posts, a handrail with a line of light under it, thin cables."""
    P = [Vector(p) for p in points]; up = lambda z: [p + Vector((0, 0, z)) for p in P]
    for p, s, u in frames(resample(P, gap)): k.box(.055, .055, h + .1, (p.x, p.y, p.z - .10), (0, 0, math.degrees(math.atan2(s.y, s.x))), post, m=m, b=.009, seg=1)
    sweep(k, up(h), bar(-.043, .043, 0, .04), col=top, m='wood')
    for z in cables: k.tube(up(z), .006, col='steel', m='metal', n=4, round=False)
    if light: line(k, up(h - .012), light, r=.009)


# ---------- plants ----------
def blades(k, items, col='leaf', seg=3, m='leaf', **kw):
    """Leaves, all in one mesh, seen from both sides. items: (foot, way it leans, length, width, droop)."""
    V, F = [], []
    for foot, lean, L, w, droop in items:
        f, d = Vector(foot), Vector(lean).normalized(); s = d.cross(Vector((0, 0, 1))); s = s.normalized() if s.length > .05 else Vector((1, 0, 0)); b = len(V)
        for i in range(seg + 1): t = i / seg; p = f + d * L * t - Vector((0, 0, droop * L * t * t)); ww = w * math.sin(math.pi * (.16 + .84 * t) ** .8) * .5 + .002; V += [p - s * ww, p + s * ww]
        F += [(b + 2 * i, b + 2 * i + 1, b + 2 * i + 3, b + 2 * i + 2) for i in range(seg)]
    sheet(k, V, F, both=True, col=col, m=m, smooth=60, **kw)

def tuft(k, at=(0, 0, 0), r=.2, h=.35, n=14, w=.03, col='leaf', seed=0, droop=.35, up=1.0, **kw):
    """A clump of leaves or grass."""
    q = random.Random(seed); items = []
    for i in range(n): a = i * 2.4 + q.uniform(-.4, .4); o = r * q.uniform(.0, .35); L = h * q.uniform(.65, 1.1); items.append(((at[0] + math.cos(a) * o, at[1] + math.sin(a) * o, at[2]), (math.cos(a) * r / h, math.sin(a) * r / h, up), L, w * q.uniform(.8, 1.2), droop * q.uniform(.6, 1.4)))
    blades(k, items, col, j=.06, **kw)

def crown(k, r, at, cols, n=60, kk=(1, 1, .8), size=.09, seed=1):
    """Foliage of a small tree or bush: a soft core with single leaves standing out all around."""
    q = random.Random(seed); c = Vector(at); cushion(k, r * .86, at, (kk[0], kk[1], kk[2]), cols[0], seed=seed, j=.05)
    for i, col in enumerate(cols):
        items = []
        for _ in range(n // len(cols)): a, z = q.uniform(0, math.tau), q.uniform(-.25, 1); w = math.sqrt(1 - z * z); d = Vector((math.cos(a) * w, math.sin(a) * w, z)); items.append((c + Vector((d.x * r * kk[0], d.y * r * kk[1], d.z * r * kk[2])) * .84, d + Vector((q.uniform(-.6, .6), q.uniform(-.6, .6), q.uniform(-.5, .3))), size * q.uniform(.7, 1.3), size * .62, .2))
        blades(k, items, col, seg=1, j=.08)

def cushion(k, r, at=(0, 0, 0), kk=(1, 1, .45), col='moss', m='leaf', seed=1, n=2, j=.08):
    """Moss, a trimmed bush or a melting patch of snow: a soft uneven lump."""
    q = random.Random(seed); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=n, radius=1); D = [(Vector((q.gauss(0, 1), q.gauss(0, 1), abs(q.gauss(0, .7)))).normalized(), q.uniform(.05, .30)) for _ in range(8)]
    for v in bm.verts: c = v.co.normalized(); s = .90 + sum(h * max(0, c.dot(d)) ** 5 for d, h in D); v.co = Vector((c.x * s * r * kk[0], c.y * s * r * kk[1], max(c.z, -.2) * s * r * kk[2]))
    o = k.object(bm, 0, smooth=180); put(o, at, (0, 0, q.uniform(0, 360))); k.add(o, col, m=m, j=j)

def pot(k, at=(0, 0, 0), r=.13, h=.2, col='terracotta', plant='leaf', tall=.45, n=12, w=.06, seed=0, droop=.5):
    """A plant in a pot."""
    with k.at(*at): k.lathe([(0, 0), (r * .72, 0), (r * .95, h * .86), (r, h * .86), (r, h), (r * .86, h), (r * .82, h * .9), (0, h * .9)], col=col, m='plaster', n=12); tuft(k, (0, 0, h * .85), r * 1.5, tall, n, w, plant, seed, droop)

def boulder(k, r, at=(0, 0, 0), kk=(1, 1, .8), col=BASALT, seed=1, n=13, b=.06, gloss=.12, rz=None, **kw):
    """A dark rock with flat planes, cheaper than kit.rock."""
    q = random.Random(seed); bm = bmesh.new()
    for i in range(n): z = 1 - 2 * (i + .5) / n; a = i * 2.39996 + q.uniform(-.6, .6); w = math.sqrt(1 - z * z); s = q.uniform(.84, 1.1); bm.verts.new((w * math.cos(a) * s * r * kk[0], w * math.sin(a) * s * r * kk[1], z * s * r * kk[2]))
    bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(14), verts=bm.verts, edges=bm.edges)
    o = k.object(bm, b * r, 1, 30); put(o, at, (q.uniform(-8, 8), q.uniform(-8, 8), q.uniform(0, 360) if rz is None else rz)); k.add(o, col, m='stone', gloss=gloss, j=.05, **kw)


# ---------- desks, screens and light ----------
def screen(k, w=.52, h=.32, at=(0, 0, 0), rz=0, stand=True, bars=7, seed=0, color='signal', glow=.32):
    """A monitor facing -y with a few lines of something on it. `at` is where its foot stands."""
    q = random.Random(seed)
    with k.at(*at, rz=rz):
        z = .16 if stand else 0; k.plate(w, h, .022, .018, (0, 0, z + h / 2), col='char', m='metal', b=.004, seg=1, n=3)
        k.box(w - .03, .004, h - .03, (0, -.0125, z + .015), col='#17303c', m='led', b=0, glow=glow)
        if stand: k.box(.05, .02, .2, (0, .02, .02), col='steel', m='metal', b=.004, seg=1); k.box(.2, .13, .012, (0, .02, 0), col='steel', m='metal', b=.004, seg=1)
        with k.small():
            for i in range(bars): u = (h - .09) / bars; k.box((w - .1) * q.uniform(.25, .95), .004, u * .42, (-(w - .1) / 2 + (w - .1) * .25, -.016, z + .045 + i * u), col=q.choice([color, color, 'white', 'orange']), m='led', b=0, glow=.75)

def desk_lamp(k, at=(0, 0, 0), rz=0, s=1, col='orange', p=.22, r=3):
    """A jointed lamp that leans over its desk (towards -y)."""
    with k.at(*at, rz=rz, k=s): k.cyl(.075, .02, col=col, m='metal', n=14, b=.006, seg=1, gloss=.4); k.tube([(0, 0, .02), (0, .10, .26), (0, -.06, .44)], .008, col='steel', m='metal', n=5, round=False); k.lathe([(.012, .05), (.03, .045), (.075, -.045), (.07, -.045), (.02, .03)], (0, -.09, .43), (-28, 0, 0), col, m='metal', n=12, gloss=.4); k.ball(.026, (0, -.10, .41), col='lamp', m='led', glow=1, n=1); k.lamp(0, -.12, .36, r, p=p, size=.05, halo=.4)

def pendant(k, at, drop=.5, r=.17, col='char', p=.5, reach=5, inner='gold', color='lamp'):
    """A hanging lamp. `at` is the ceiling."""
    x, y, z = at; k.tube([(x, y, z), (x, y, z - drop)], .006, col='char', n=4, round=False)
    k.lathe([(.02, .12), (.035, .10), (r * .55, .06), (r, -.05), (r * .97, -.055), (r * .5, .045), (0, .06)], (x, y, z - drop - .08), col=col, m='metal', n=16, gloss=.35, smooth=60); k.ball(r * .3, (x, y, z - drop - .10), col=color, m='led', glow=1, n=2); k.lamp(x, y, z - drop - .2, reach, color, p, .08, .8)

def mug(k, at=(0, 0, 0), col='cream', rz=0):
    with k.small(), k.at(*at, rz=rz): k.lathe([(0, 0), (.034, 0), (.038, .085), (.033, .085), (.031, .012), (0, .012)], col=col, m='plaster', n=10, gloss=.4); k.lathe([(0, .066), (.032, .066)], col='walnut', n=8, gloss=.6); k.tube([(.036, 0, .068), (.062, 0, .056), (.058, 0, .03), (.036, 0, .02)], .006, col=col, n=4)

def books(k, n=6, at=(0, 0, 0), rz=0, h=.2, seed=0):
    q = random.Random(seed); x = 0
    with k.small(), k.at(*at, rz=rz):
        for i in range(n): t = q.uniform(.018, .04); hh = h * q.uniform(.75, 1.05); k.box(t - .002, h * .7, hh, (x + t / 2, 0, 0), (0, q.uniform(-1, 1), 0), q.choice(['duck', 'cream', 'mustard', 'falu', 'navy', 'sage', 'white', 'orange']), m='cloth', b=.002, seg=1); x += t


# ---------- glass tubes ----------
def carried(path):
    """Like frames(), for paths that may also go straight up: point, way ahead, and two directions across that never flip."""
    P = [Vector(p) for p in path]; out = []; s = None
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        s = (t.cross(Vector((0, 0, 1))) if abs(t.z) < .9 else Vector((1, 0, 0))) if s is None else s; s = (s - t * s.dot(t)).normalized(); out.append((p, t, s, s.cross(t)))
    return out

def glass_tube(k, path, r=.15, every=.45, col=COPPER, light='signal'):
    """A see-through pipe held by thin rings, with a line of light along its floor. Without the glass it still reads as a tube."""
    P = resample(ease([Vector(p) for p in path]), .12); C = carried(P); n = max(1, round(every / .12))
    for p, t, s, u in C[::n]: k.tube([p + (s * math.cos(a) + u * math.sin(a)) * r * 1.03 for a in (math.tau * i / 14 for i in range(14))], .012, col=col, m='metal', n=4, round=False, closed=True, gloss=.6)
    low = [p + (Vector((0, 0, -1)) - t * -t.z) * r * .9 if abs(t.z) < .97 else p + u * r * .9 for p, t, s, u in C[::2]]
    if light: line(k, low, light, r=.008, glow=.9)
    with glass(k): k.tube([tuple(p) for p in P[::2]], r, col='#dff2f6', m='glass', n=14, round=False, gloss=1)
    return C
