"""Helpers for the workshop. Everything here is made for thick brush strokes: whole faces that share their corners,
bold trims, and no sides that nobody will ever see. Like the rest of the kit they take a Kit first.
"""
from parts import *

BLACK, WHITE = '#26252b', '#f3eee3'
WIRE = dict(brown='#7a4a2a', red='#d8342a', orange='#f07f22', yellow='#edbd35', white='#f3eee3', black='#26252b', green='#4c9a58', blue='#2f78c4', purple='#8a5aa0')
SERVO, POWER = ('brown', 'red', 'orange'), ('black', 'red', 'white')       # the two kinds of leads on a servo


# ---------- flat things ----------
def block(k, w, d, h, at=(0, 0, 0), rot=(0, 0, 0), col='cream', skip='b', sub=0, top=(1, 1), shift=(0, 0), mid=False, **kw):
    """A box without the sides nobody sees. skip: b bottom, t top, f front (-y), k back, l left (-x), r right."""
    n = [max(1, math.ceil(v / sub - .15)) if sub else 1 for v in (w, d, h)]; V, F, seen = [], [], {}
    def corner(*c):
        if c not in seen:
            u, v, t = (c[i] / n[i] for i in range(3)); kx, ky = 1 + (top[0] - 1) * t, 1 + (top[1] - 1) * t
            seen[c] = len(V); V.append(((u - .5) * w * kx + shift[0] * t, (v - .5) * d * ky + shift[1] * t, (t - (.5 if mid else 0)) * h))
        return seen[c]
    for name, a, b, c, end in (('b', 1, 0, 2, 0), ('t', 0, 1, 2, 1), ('f', 0, 2, 1, 0), ('k', 2, 0, 1, 1), ('l', 2, 1, 0, 0), ('r', 1, 2, 0, 1)):
        if name in skip: continue
        for i in range(n[a]):
            for j in range(n[b]): F.append([corner(*[{a: i + p, b: j + q, c: n[c] * end}[axis] for axis in range(3)]) for p, q in ((0, 0), (1, 0), (1, 1), (0, 1))])
    k.mesh(V, F, at, rot, col, smooth=0, keep=True, **kw)

def wall(k, x0, x1, top, holes=(), cuts=(), z0=0, deep=.16, step=1.3, col='cream', m='boards', reveal=None, **kw):
    """One flat wall that faces -y at y = 0. top(x): its upper edge. holes: (from, to, bottom, top(x)). cuts: where the upper edge has a corner.
    deep: how thick the wall looks in its openings."""
    X = sorted({round(v, 4) for v in (x0, x1, *cuts, *(e for h in holes for e in h[:2]))}); X = [round(a + (b - a) * i / n, 4) for a, b in zip(X, X[1:]) for n in [max(1, round((b - a) / step))] for i in range(n)] + [X[-1]]
    e, cells = 1e-4, []
    for a, b in zip(X, X[1:]):
        mid = (a + b) / 2; up = lambda f: (f(a + e), f(b - e)); spans, lo = [], (z0, z0)
        for h in sorted((h for h in holes if h[0] < mid < h[1]), key=lambda h: h[2]): spans.append((lo, (h[2], h[2]))); lo = up(h[3])
        for low, high in spans + [(lo, up(top))]:
            if max(high[0] - low[0], high[1] - low[1]) < .01: continue
            rows = [z for z in (z0 + step * i for i in range(1, 9)) if max(low) + .3 < z < min(high) - .3]; levels = [low] + [(z, z) for z in rows] + [high]; cells += [(a, b, p, q) for p, q in zip(levels, levels[1:])]
    side = {}
    for a, b, p, q in cells:
        for x, i in ((a, 0), (b, 1)): side.setdefault(x, set()).update((round(p[i], 3), round(q[i], 3)))
    V, F, seen = [], [], {}
    def corner(x, z): return seen.setdefault((x, z), len(seen))
    for a, b, p, q in cells:
        left, right = ([z for z in sorted(side[x]) if round(p[i], 3) <= z <= round(q[i], 3)] for i, x in ((0, a), (1, b))); F.append(list(dict.fromkeys([corner(b, z) for z in right] + [corner(a, z) for z in reversed(left)])))
    F = [f for f in F if len(f) > 2]; V = [(x, 0, z) for x, z in seen]; k.mesh(V, F, col=col, m=m, smooth=0, keep=True, **kw)
    for a, b, lo, hi in holes:
        P = [(a, lo), (b, lo), (b, hi(b - e)), (a, hi(a + e))]
        if deep: k.mesh([(x, y, z) for x, z in P for y in (0, deep)], [(2 * i, 2 * ((i + 1) % 4), 2 * ((i + 1) % 4) + 1, 2 * i + 1) for i in range(4) if i or lo > z0 + .02], col=reveal or col, m='wood', smooth=0, keep=True)

def lath(k, a, b, w=.10, d=.05, y=0, col='cream', over=0, m='wood', **kw):
    """A strip on a wall that faces -y, from (x, z) to (x, z)."""
    L = math.hypot(b[0] - a[0], b[1] - a[1]) + over; block(k, L, d, w, ((a[0] + b[0]) / 2, y - d / 2, (a[1] + b[1]) / 2), (0, -math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])), 0), col, 'k', mid=True, m=m, **kw)

def flat(k, outline, d, at=(0, 0, 0), rz=0, col='cream', **kw):
    """A plate that lies on the ground: an (x, y) outline, d thick, standing on `at`."""
    with k.at(at[0], at[1], at[2] + d / 2, rz=rz): k.slab(outline, d, rot=(-90, 0, 0), col=col, b=0, **kw)

def patch(k, outline, at=(0, 0, 0), rz=0, col='cream', m='plain', **kw):
    """Something painted on the ground or on a table: one face that looks up."""
    k.mesh([(x, y, 0) for x, y in outline], [tuple(range(len(outline)))], at, (0, 0, rz), col, m=m, smooth=0, keep=True, **kw)

def both(k, V, F, **kw):
    """Thin things that are seen from two sides: leaves, petals. The back gets its own corners."""
    n = len(V); k.mesh(list(V) + list(V), list(F) + [tuple(i + n for i in reversed(f)) for f in F], smooth=0, keep=True, **kw)

def disc(r, n=12, x=0, y=0, k=1): return [(x + r * math.cos(i * math.tau / n), y + r * k * math.sin(i * math.tau / n)) for i in range(n)]


# ---------- round and bent things ----------
def rod(k, a, b, r=.03, col='steel', n=5, m='metal', **kw):
    """A straight pole from a to b."""
    k.tube([a, b], r, col=col, n=n, round=False, m=m, **kw)

def loft(k, rings, caps=True, **kw):
    """A skin over rings of points: planes, bodies, sails. All rings have the same number of points."""
    n = len(rings[0]); F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(rings) - 1) for i in range(n)]
    k.mesh([p for r in rings for p in r], F + ([tuple(range(n)), tuple(range((len(rings) - 1) * n, len(rings) * n))] if caps else []), **kw)

def pipe(k, r, h, at=(0, 0, 0), rot=(0, 0, 0), col='blue', wall=.03, low=(0, 0), high=(0, 0), n=12, m='plain', gloss=.42, step=1.0):
    """A piece of drain pipe, open at both ends. low and high: how slanted each end is sawn, and in which direction (degrees)."""
    rows = max(1, round(h / step)); V, F = [], []; end = lambda a, z, cut: z + cut[0] * math.cos(a - math.radians(cut[1]))
    def ring(q, z):
        for i in range(n): a = i * math.tau / n; V.append((q * math.cos(a), q * math.sin(a), z(a)))
    ring(r - wall, lambda a: end(a, .22, low)); ring(r - wall, lambda a: end(a, 0, low))
    for i in range(rows + 1): t = i / rows; ring(r, lambda a: end(a, 0, low) * (1 - t) + end(a, h, high) * t)
    ring(r - wall, lambda a: end(a, h, high)); ring(r - wall, lambda a: end(a, h - .22, high))
    for j in range(rows + 4):
        for i in range(n): F.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    k.mesh(V, F, at, rot, col, m=m, gloss=gloss, smooth=40, keep=True)

def wires(k, points, cols=SERVO, r=.02, side=(0, 0, 1), fine=3, n=3):
    """Leads that run next to each other along a smooth line. side: a direction the ribbon is square to."""
    P = ease([Vector(p) for p in points], k=fine) if len(points) > 2 else [Vector(p) for p in points]; s = []
    for i in range(len(P)):
        v = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).cross(Vector(side)); s.append(v.normalized() if v.length > 1e-6 else (s[-1] if s else Vector((1, 0, 0))))
    for j, c in enumerate(cols): k.tube([tuple(p + q * (j - (len(cols) - 1) / 2) * 2 * r) for p, q in zip(P, s)], r, col=WIRE.get(c, c), n=n, round=False, gloss=.3)

def gear(k, r, d, teeth=10, at=(0, 0, 0), rot=(0, 0, 0), col=WHITE, phase=0, m='plain'):
    """A gear that faces -y. r is where the teeth of two gears meet."""
    w, out = math.tau / teeth, []
    for i in range(teeth):
        for f, q in ((-.30, .80), (-.14, 1.17), (.14, 1.17), (.30, .80)): a = (i + phase + f) * w; out.append((r * q * math.cos(a), r * q * math.sin(a)))
    k.slab(out, d, at, rot, col, 0, m=m, gloss=.2)

def spring(k, r, h, turns=5, wire=.02, at=(0, 0, 0), rot=(0, 0, 0), col='steel', step=8, m='metal'):
    """A coil spring that stands on `at` (or hangs from it, if h is negative)."""
    n = turns * step; k.tube([(r * math.cos(i * math.tau / step), r * math.sin(i * math.tau / step), h * i / n) for i in range(n + 1)], wire, at, rot, col, 3, round=False, m=m, gloss=.5)

def servo(k, w=.40, d=.20, h=.38, at=(0, 0, 0), rot=(0, 0, 0), label='orange', horn=0):
    """A hobby servo. Its shaft is at `at` and points up along z; the box hangs below it, longer on the -x side."""
    with k.at(*at, rx=rot[0], ry=rot[1], rz=rot[2]):
        x = -w * .22; block(k, w, d, h * .94, (x, 0, -h), col=BLACK, skip='', gloss=.45); block(k, w * 1.36, d * .86, h * .12, (x, 0, -h * .42), col=BLACK, skip='', gloss=.45); k.cyl(d * .36, h * .10, (0, 0, -h * .06), col='gold', n=8, b=0, m='metal', gloss=.6)
        if label:
            for s in (1, -1): block(k, w * .72, .012, h * .42, (x, s * d * .5, -h * .90), col=label, skip='tblr' + 'fk'[s < 0]); block(k, w * .46, .02, h * .13, (x, s * d * .5, -h * .74), col='white', skip='tblr' + 'fk'[s < 0])
        if horn: k.cyl(horn, h * .10, (0, 0, h * .06), col=WHITE, n=12, b=0)

def part(k, name, x=0, y=0, z=0, rot=(0, 0, 0), parent=None):
    """A node that starts where we are drawing now, turned the same way (around z)."""
    turn = math.degrees(math.atan2(k.stack[-1][1][0], k.stack[-1][0][0])); return k.node(name, k.point(x, y, z), (rot[0], rot[1], rot[2] + turn), parent)


# ---------- drawn and grown things ----------
def chalk(k, points, w=.08, z=.10, col='white', closed=False, seed=1, wobble=.03, fine=4):
    """A line drawn on the ground with chalk: a flat strip that wobbles and gets thicker and thinner. It lies just above the strokes of the ground, which would tear it into dashes."""
    q = random.Random(seed); P = ease([Vector((*p, 0)) for p in points], closed, fine) if len(points) > 2 else [Vector((*p, 0)) for p in points]; n = len(P); V = []
    for i, p in enumerate(P):
        t = (P[(i + 1) % n] - P[i - 1]) if closed else (P[min(i + 1, n - 1)] - P[max(i - 1, 0)]); t.normalize(); s = Vector((-t.y, t.x, 0)); c = p + s * q.uniform(-wobble, wobble); u = w * q.uniform(.75, 1.2) / 2; a, b = c + s * u, c - s * u; V += [(a.x, a.y, z), (b.x, b.y, z)]
    F = [(2 * i, 2 * i + 1, 2 * ((i + 1) % n) + 1, 2 * ((i + 1) % n)) for i in range(n if closed else n - 1)]; k.mesh(V, F, col=col, m='sign', keep=True, smooth=0)

def leaves(k, at, size, n=9, r=.10, cols=('#4f8a35', '#3f7430', '#6fa03f'), seed=1, flat_=.7):
    """A small plant: soft lumps that overlap. size: how far it reaches in x, y, z."""
    q = random.Random(seed)
    for i in range(n):
        a, d = i * 2.4, ((i + .5) / n) ** .5; k.ball(r * q.uniform(.75, 1.25), (at[0] + size[0] * d * math.cos(a), at[1] + size[1] * d * math.sin(a), at[2] + size[2] * (1 - d * .7) * q.uniform(.7, 1.1)), (q.uniform(0, 90), 0, q.uniform(0, 90)), (1, 1, flat_), cols[i % len(cols)], n=1, m='leaf')


# ---------- at the very end ----------
def peel_seen(k, ground, eyes):
    """kit.peel() looks out along 72 lines. That is too few for things deep in a room that one sees through an open door, or behind other things.
    So whatever it takes away comes back if any part of it is visible from one of `eyes`."""
    from mathutils.bvhtree import BVHTree
    u = k.nodes['static']; keys = ('P', 'N', 'C', 'gloss', 'glow', 'mat', 'small'); whole = {key: np.concatenate(getattr(u, key)) for key in keys}; T = whole['P'].reshape(-1, 3, 3)
    peel(k, ground); left = {t.tobytes() for t in u.P[0].reshape(-1, 3, 3)}; tree = BVHTree.FromPolygons([tuple(p) for p in whole['P']], [(i, i + 1, i + 2) for i in range(0, len(T) * 3, 3)]); back = np.zeros(len(T), bool); eyes = [Vector(e) for e in eyes]
    for t, corners in enumerate(T):
        if corners.tobytes() in left: continue
        a, b, c = (Vector(v) for v in corners); u_, v_ = b - a, c - a; out = u_.cross(v_); facing = [e for e in eyes if out.dot(e - a) > 0]
        if not facing: continue
        n = min(max(2, math.ceil(max(u_.length, v_.length, (c - b).length) / .22)), 9)                     # large faces are looked at in more places
        for p in (a + u_ * ((i + 1 / 3) / n) + v_ * ((j + 1 / 3) / n) for i in range(n) for j in range(n - i)):
            if any(tree.ray_cast(e, (p - e).normalized(), (p - e).length - .01)[0] is None for e in facing): back[t] = True; break
    each = np.repeat(back, 3)
    for key in keys: setattr(u, key, [np.concatenate([getattr(u, key)[0], whole[key][each]])])
    print(f'{k.name}: {back.sum()} triangles can be seen after all')
