"""Childhood, 0 to 18. A child's desk has grown into the meadow: an open notebook is the stage, and the machine drawn in it is halfway to being real.

The drawing is my own, traced line by line: the machine, the warning, and what it says below the warning.
From left to right the pencil lines turn into plywood, copper and a battery.
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0])
from parts import *
from island import ground, road_at

COPPER, PLY, BOX, INK, PAPER, PRINT = '#dd7a41', '#f0c27f', '#dba868', '#2c3350', '#fbf6e9', '#a9c6e6'


# ---------- paper ----------
def emit(k, P, N, C, m='sign', gloss=0, glow=0):
    """Hand over triangles that already have their own normals and colors."""
    W = np.array(k.stack[-1]); P = np.asarray(P, float).reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]; N = np.asarray(N, float).reshape(-1, 3) @ np.linalg.inv(W[:3, :3]); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9
    u, full = k.cur, lambda v, t='f': np.full(len(P), v, t); C = lin(C) if isinstance(C, str) else np.asarray(C, float)
    u.P.append(P.astype('f')); u.N.append(N.astype('f')); u.C.append(np.broadcast_to(C, (len(P), 3)).astype('f')); u.gloss.append(full(gloss)); u.glow.append(full(glow)); u.mat.append(full(MATERIALS[m], 'u1')); u.small.append(full(k.is_small, '?'))

def fan(a, b, c, d): return np.stack([a, b, c, a, c, d], -2)             # quads as triangles

def bent(path, rolls=()):
    """A sheet of paper that only bends the way paper can. path: (distance along the sheet, angle in degrees) pairs. rolls: corners that curl up, as (u, t, direction in degrees, radius).
    Gives a function (u, t) -> points and normals."""
    s = np.linspace(-.5, path[-1][0] + .5, 1200); a = np.radians(np.interp(s, *zip(*path))); run = lambda f: np.r_[0, np.cumsum(f[:-1]) * (s[1] - s[0])]; V, Z = run(np.cos(a)), run(np.sin(a)); V, Z = V - np.interp(0, s, V), Z - np.interp(0, s, Z)
    def place(U, T):
        H = np.zeros_like(U)
        for u0, t0, way, r in rolls:
            c, q = math.cos(math.radians(way)), math.sin(math.radians(way)); d = np.maximum((U - u0) * c + (T - t0) * q, 0); g = r * np.sin(d / r) - d
            U, T, H = U + c * g, T + q * g, H + r * (1 - np.cos(d / r))
        b = np.interp(T, s, a); return np.stack([U, np.interp(T, s, V) - np.sin(b) * H, np.interp(T, s, Z) + np.cos(b) * H], -1)
    def sheet_at(U, T):
        U, T = np.broadcast_arrays(np.asarray(U, float), np.asarray(T, float)); e = .012; n = np.cross(place(U + e, T) - place(U - e, T), place(U, T + e) - place(U, T - e)); return place(U, T), n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-12)
    return sheet_at

def paper(k, S, us, ts, back=False, col=PAPER):
    """The sheet itself, cut only where it bends. back: also its other side."""
    P, N = S(*np.meshgrid(us, ts, indexing='ij')); c = lambda A: (A[:-1, :-1], A[1:, :-1], A[1:, 1:], A[:-1, 1:]); emit(k, fan(*c(P)), fan(*c(N)), col)
    if back: B = P - N * .02; emit(k, fan(*c(B)[::-1]), -fan(*c(N)[::-1]), lin(col) * .94)

def ribbon(k, S, q, w=.08, col=INK, piece=.6, lift=.014, m='sign'):
    """A drawn line on a sheet, with round joints and ends."""
    q = np.asarray(q, float); q = q[np.r_[True, np.hypot(*np.diff(q, axis=0).T) > 1e-3]]; n = np.maximum(1, np.ceil(np.hypot(*np.diff(q, axis=0).T) / piece)).astype(int)
    q = np.concatenate([a + (b - a) * np.arange(i)[:, None] / i for a, b, i in zip(q, q[1:], n)] + [q[-1:]]); d = np.diff(q, axis=0); d /= np.hypot(*d.T)[:, None]; t = np.concatenate([d[:1], d[:-1] + d[1:], d[-1:]]); t /= np.hypot(*t.T)[:, None] + 1e-9
    side = np.stack([-t[:, 1], t[:, 0]], 1) * (w / 2 / np.maximum(np.r_[1, (t[1:-1] * d[1:]).sum(1), 1], .6))[:, None]; (A, Na), (B, Nb) = S(*(q - side).T), S(*(q + side).T); A, B = A + Na * lift, B + Nb * lift
    emit(k, fan(A[:-1], A[1:], B[1:], B[:-1]), fan(Na[:-1], Na[1:], Nb[1:], Nb[:-1]), col, m)
    for p, way in ((q[0], -d[0]), (q[-1], d[-1])):
        a = math.atan2(way[1], way[0]); c = np.array([p] + [p + w / 2 * np.array([math.cos(a + s), math.sin(a + s)]) for s in np.linspace(-math.pi / 2, math.pi / 2, 5)]); P, N = S(*c.T); P = P + N * lift; i = np.array([(0, j, j + 1) for j in range(1, 5)]).ravel(); emit(k, P[i], N[i], col, m)

def ruled(k, S, w, h, nx=6, nt=4, width=.032):
    """A few printed squares."""
    for i in range(1, nx): ribbon(k, S, [(-w / 2 + i * w / nx, .03), (-w / 2 + i * w / nx, h - .03)], width, PRINT, .4, .006)
    for i in range(1, nt): ribbon(k, S, [(-w / 2 + .03, i * h / nt), (w / 2 - .03, i * h / nt)], width, PRINT, .5, .007)

@contextmanager
def on(k, S, u, t):
    """Work on a sheet: x to the right, z up the sheet, and -y straight out of it."""
    (o, n), a = S(u, t), S(u + .05, t)[0] - S(u - .05, t)[0]; x, y = Vector(a).normalized(), -Vector(n); M = Matrix((x, y, x.cross(y))).transposed().to_4x4(); M.translation = Vector(o)
    k.stack.append(k.stack[-1] @ M)
    try: yield k
    finally: k.stack.pop()

def strokes(name): return [np.array([[float(v) for v in p.split(',')] for p in s.split()]) for s in DRAWING[name].split('|')]

def ink(k, S, name, to, w=.08, keep=None, **kw):
    """A part of the drawing on a sheet. to(x, y) turns pixels of the drawing into (u, t). keep(x, y) leaves out what has already become real."""
    for p in strokes(name):
        runs = [p]
        if keep:
            n = [max(1, math.ceil(l / 6)) for l in np.hypot(*np.diff(p, axis=0).T)]; f = np.concatenate([a + (b - a) * np.arange(i)[:, None] / i for a, b, i in zip(p, p[1:], n)] + [p[-1:]]); ok = np.array([keep(x, y) for x, y in f])
            if not ok.all(): cut = np.flatnonzero(np.diff(ok.astype(int))) + 1; runs = [r[sorted({*range(0, len(r), 6), len(r) - 1})] for r, o in zip(np.split(f, cut), np.split(ok, cut)) if o[0] and len(r) > 1]
        for r in runs: ribbon(k, S, np.stack(to(r[:, 0], r[:, 1]), 1), w, **kw)


# The drawing, as strokes in pixels of the photo. x to the right, y down.
DRAWING = dict(
    body=('1330,109 1179,111 1096,119 1039,130 987,148 890,190 856,210 823,237 783,283 756,326 745,359 736,408 739,440 749,486 770,556 780,574 803,598|1345,184 1306,181 1177,139 1147,139 1096,146 1047,159 976,190 932,222 856,303 837,337 839,339 '
        '856,335|1330,194 1255,184 1175,153 1114,160 1056,174 989,201 966,232 960,254 958,279 960,342 968,381 972,388 997,391 1158,396 1287,396 1323,389 1331,382 1336,367 1320,195|951,411 966,409 1004,412 1349,406 1362,402 1373,390 1380,373 '
        '1382,355|951,411 939,418 934,433 938,448 952,463 950,478 952,495 965,514 970,528 968,551 979,589 967,631|847,610 916,628 949,634'),
    grip='858,330 888,397 921,451 967,544|860,601 884,593 937,566 952,552 967,544|749,380 748,392 753,407 860,601|749,380 855,334',
    grip_volts='842,375 852,386 853,392 814,406|831,425 832,428|876,415 866,416 863,420 863,425 870,436 867,442 856,445 841,440|900,451 886,464 880,474 905,469',
    volts=('846,1546 894,1551 898,1552 900,1554 894,1579 880,1612 859,1647|936,1630 932,1640|1011,1544 988,1549 975,1555 969,1561 970,1566 976,1570 999,1575 1008,1580 1015,1585 1018,1592 1016,1600 1006,1612 993,1620 978,1623|1072,1547 1088,1574 '
        '1114,1624 1118,1629 1120,1630 1126,1623 1143,1583 1164,1540 1175,1522 1196,1500'),
    triangle=('362,237 390,269 450,366 459,385 463,402 463,409 458,414 437,418 406,418 271,410 262,404 260,396 264,382 305,311 333,257 348,240 355,236 362,237|353,261 366,272 398,333 434,382 438,392 434,399 391,403 351,403 319,398 294,400 279,395 '
        '280,387 327,301 343,265 347,261 353,261|350,307 345,347 347,360 352,372 362,375 367,372 371,361 373,342 370,322 362,304 356,302 350,307|348,399 353,389 359,386 368,391 373,401'),
    probnot=('297,708 303,722 311,734|297,708 303,699 308,700 312,703 314,710 313,714 307,719 303,716|318,693 329,714|320,697 324,687 331,682|340,686 333,691 332,698 335,701 342,703 348,698 349,694 347,688 340,686|345,675 362,708|356,694 363,690 '
        '367,692 370,696 371,701 370,705 362,708|330,745 338,746 346,755|343,751 343,741 344,736 350,735 357,742|371,730 365,733 364,737 366,744 370,745 374,745 378,743 381,737 379,731 371,730|380,714 400,739|381,727 399,712'))


# ---------- tools ----------
@contextmanager
def loose(k, name, x=0, y=0, z=0, parent=None):
    """A piece that can move, resting exactly here."""
    M = k.stack[-1] @ Matrix.Translation((x, y, z)); M = k.rest(k.nodes[parent]).inverted() @ k.rest() @ M if parent else M; at, turn, s = M.decompose()
    with k.node(name, tuple(at), tuple(math.degrees(a) for a in turn.to_euler()), parent):
        with k.at(k=s.x): yield k

@contextmanager
def along(k, a, b):
    """Whatever is drawn upward runs from a to b. Gives the length."""
    a, b = Vector(a), Vector(b); d = b - a; k.stack.append(k.stack[-1] @ Matrix.Translation(a) @ Vector((0, 0, 1)).rotation_difference(d).to_matrix().to_4x4())
    try: yield d.length
    finally: k.stack.pop()

def helix(r0, r1, h, turns, n=14, start=0):
    """Points of a coil that climbs h along z while its radius goes from r0 to r1."""
    m = round(turns * n); return [((r0 + (r1 - r0) * i / m) * math.cos(start + i * math.tau / n), (r0 + (r1 - r0) * i / m) * math.sin(start + i * math.tau / n), h * i / m) for i in range(m + 1)]

def bar(k, a, b, r=.05, col='steel', m='metal', n=6, **kw): k.tube([a, b], r, col=col, m=m, n=n, round=False, **kw)

def wall(y=0):
    """An upright plane as a sheet, to write on boxes and boards."""
    return lambda U, T: (np.stack([U, np.full_like(U, y), T], -1), np.broadcast_to((0., -1., 0.), np.shape(U) + (3,)))

def write(k, name, w, at=(0, 0, 0), col=INK, thick=.08, S=None, **kw):
    """A part of the drawing in the same hand, w meters wide and centered on `at`, on an upright face."""
    p = np.concatenate(strokes(name)); lo, hi = p.min(0), p.max(0); s = w / (hi[0] - lo[0]); mid = (lo + hi) / 2; ink(k, S or wall(at[1]), name, lambda x, y: (at[0] + (x - mid[0]) * s, at[2] + (mid[1] - y) * s), thick, col=col, **kw)

def pencil(k, L=4, r=.18, col='mustard', down=False, chew=0, point=INK, seed=1, eraser=True):
    """A six-sided pencil that stands on its end, or sticks in the ground by its point (down). chew: teeth marks near the end."""
    q = random.Random(seed); slope = 3.0; cone = r * slope; tip = .34; foot = 3.6 * r if eraser else 0
    with k.at(0, 0, L if down else 0, rx=180 if down else 0):
        ring = lambda z, f=1., d=0: [(r * f * math.cos(math.radians(a + d)), r * f * math.sin(math.radians(a + d)), z) for a in range(0, 360, 60)]
        side = [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)]
        P = ring(foot) + [(x, y, L - cone) for i, (x, y, _) in enumerate(ring(0))]; k.mesh(P, side, col=col, m='wood', smooth=0, gloss=.35)
        k.mesh(ring(L - cone) + ring(L - cone * tip, tip), side, col='#ecc893', m='wood', smooth=0); k.mesh(ring(L - cone * tip, tip) + [(0, 0, L)], [(i, (i + 1) % 6, 6) for i in range(6)], col=point, smooth=0, gloss=.4)
        if eraser: k.cyl(r * 1.02, foot * .5, (0, 0, foot * .5), col='gold', m='metal', gloss=.6, n=10, b=0); k.cyl(r * .95, foot * .5, (0, 0, 0), col='#e08f88', b=r * .3, seg=2, n=10)
        for i in range(chew):                               # bare wood where a tooth went through the paint
            with k.at(0, 0, foot + r * (1 + 2.2 * i + q.uniform(0, .8)), rz=q.choice((30, 90, 150, 210, 270, 330))): k.ball(r * .30, (r * .80, 0, 0), k=(.35, .8, 1.7), col='#ecc893', n=1, m='wood')

def block(k, w, d, h, at=(0, 0, 0), rot=(0, 0, 0), col='cream', m='wood', leave=('bottom',), top=(1, 1), **kw):
    """A crisp box standing on `at`, without the faces that nobody will ever see."""
    x, y = w / 2, d / 2; P = [(-x, -y, 0), (x, -y, 0), (x, y, 0), (-x, y, 0)]; P += [(a * top[0], b * top[1], h) for a, b, _ in P]
    faces = dict(front=(0, 1, 5, 4), right=(1, 2, 6, 5), back=(2, 3, 7, 6), left=(3, 0, 4, 7), top=(4, 5, 6, 7), bottom=(3, 2, 1, 0)); k.mesh(P, [f for n, f in faces.items() if n not in leave], at, rot, col, m=m, smooth=0, keep=True, **kw)

def sheet(k, corners, toward=(0, 0, 1), col=PAPER):
    """A flat piece of stiff paper with two sides. The first side faces `toward`."""
    q = np.array(corners, float); n = np.cross(q[1] - q[0], q[2] - q[0])
    if n @ np.array(toward, float) < 0: q, n = q[::-1], -n
    n /= np.linalg.norm(n); T = np.array([p for i in range(1, len(q) - 1) for p in (q[0], q[i], q[i + 1])]); col = lin(col) if isinstance(col, str) else col
    emit(k, T, np.tile(n, (len(T), 1)), col); emit(k, T[::-1] - n * .014, np.tile(-n, (len(T), 1)), col * .95)

def dart(k, s=1, col=PAPER):
    """A folded paper plane that flies toward -y."""
    with k.at(k=s):
        for q in (1, -1): sheet(k, [(0, -.72, 0), (q * .48, .52, .10), (q * .05, .52, .02)], (0, 0, 1), col); sheet(k, [(0, -.72, 0), (q * .05, .52, .02), (0, .52, -.24)], (q, 0, 0), lin(col) * .92)

def paper_boat(k, s=1, col=PAPER):
    """Folded from one sheet. It points along x and floats a little above its keel."""
    with k.at(k=s):
        for q in (1, -1):
            a, b, rim = (-.34, 0, 0), (.34, 0, 0), (0, q * .26, .27)
            for t in ([a, b, rim], [b, (.64, 0, .38), rim], [(-.64, 0, .38), a, rim], [(-.38, q * .08, .18), (.38, q * .08, .18), (0, 0, .78)]): sheet(k, t, (0, q, 0), col)

def down(k, x, y, rz=0, dz=0): return k.at(x, y, ground(x, y) + dz, rz)      # stand on the ground
def lies(k, *P): return [(x, y, ground(x, y) + dz) for x, y, dz in P]           # a line that follows the ground


# ---------- the notebook ----------
HALF, THICK, near = 3.1, .34, lambda a, b, d=.18: np.arange(a, b, d)        # half the width of a page, how thick the notebook is
UP = bent([(0, 0), (.15, 0), (1.7, 68), (3.0, 78), (4.0, 74), (5, 40)], [(-2.42, 4.52, 135, .34)])               # the page that is being turned
LOW = bent([(0, 0), (4.4, 0)], [(-2.45, .72, 225, .38), (2.62, .52, 315, .32)])                                 # the page in front
upper = lambda x, y: (HALF + (x - 1380) * .0056, 4.62 - (y - 20) * .0056)                                     # pixels of the drawing to meters on the page

def out_of(S, u, t, d=0):
    """A point d in front of a page, in the space of the notebook."""
    p, n = S(u, t); return tuple(float(v) for v in p + n * d + ((0, .2, THICK) if S is UP else (0, -4.6, THICK)))

def notebook(k):
    across = np.linspace(-HALF, HALF, 7); flat = bent([(0, 0), (4.4, 0)])
    for y0, y1 in ((-4.62, -.12), (.12, 4.72)):
        y = (y0 + y1) / 2; block(k, 2 * HALF + .36, y1 - y0 + .14, .12, (0, y + (-.05 if y < 0 else .05), 0), col='blue', m='plain'); block(k, 2 * HALF - .06, y1 - y0 - .20, THICK - .14, (0, y, .12), col='#d9d3c4', m='boards')
    with k.at(0, -4.6, THICK): paper(k, LOW, np.unique(np.r_[across, near(-3.1, -1.9), near(2.1, 3.1)]), np.unique(np.r_[near(0, 1.1), np.linspace(1.1, 4.4, 4)])); ruled(k, LOW, 2 * HALF, 4.4)
    with k.at(0, .2, THICK - .01): paper(k, flat, across, np.linspace(0, 4.4, 5)); ruled(k, flat, 2 * HALF, 4.4)
    with k.at(0, .2, THICK): paper(k, UP, np.unique(np.r_[across, near(-3.1, -1.7)]), np.unique(np.r_[0, near(.15, 1.8, .2), 2.2, 3.0, near(3.4, 5, .2), 5]), back=True); ruled(k, UP, 2 * HALF, 5, 6, 5)
    n = 9; pitch = (2 * HALF - .5) / n                      # the wire that holds it together
    for i in range(n): k.tube([(-HALF + .25 + pitch * (i + .5) + .05 * j, .27 * math.cos(a), THICK - .02 + .27 * math.sin(a)) for j, a in enumerate(np.radians((-20, 25, 65, 105, 150, 200)))], .045, col='steel', m='metal', gloss=.7, n=4, round=False)

def machine(k):
    """V2, the second try. Pencil on the left, plywood and copper on the right."""
    with k.at(0, .2, THICK):
        real = lambda x, y: x > 1112 and 95 < y < 416       # this part is already made of wood
        ink(k, UP, 'body', upper, .085, keep=lambda x, y: not real(x, y) and x < 1340); ink(k, UP, 'grip', upper, .07); ink(k, UP, 'grip_volts', lambda x, y: upper(872 + (x - 872) * 1.25, 424 + (y - 424) * 1.25), .075)
        ink(k, UP, 'triangle', lambda x, y: (-1.98 + (x - 362) * .0083, 3.78 - (y - 330) * .0083), .085); ink(k, UP, 'probnot', lambda x, y: (-1.90 + (x - 348) * .0150, 2.42 - (y - 715) * .0150), .085)
        X, Z = lambda x: (x - 1230) * .0056, lambda y: (260 - y) * .0056
        with on(k, UP, *upper(1230, 260)):
            over = [(1075, 121), (1100, 118), (1173, 112), (1247, 109), (1335, 109)]; under = [(1075, 168), (1100, 163), (1140, 155), (1173, 152), (1200, 162), (1243, 180), (1273, 188), (1307, 193), (1320, 197)]
            right = [(1348, 118), (1383, 190), (1387, 345), (1380, 385), (1367, 402), (1353, 412), (1183, 416), (1130, 415)]; inside = [(1328, 267), (1337, 347), (1337, 367), (1317, 392), (1250, 393), (1130, 392)]
            cut = lambda line, x: [(x, float(np.interp(x, *zip(*line))))] + [p for p in line if p[0] > x + 6]
            for i in range(3):                              # three thick layers of plywood, each one a little less finished than the last
                x0 = 1095 + i * 42; line = cut(over, x0) + right[:-1] + [(x0 + 34, 415), (x0 + 24, 391)] + inside[:-1][::-1] + cut(under, x0 + 12)[::-1]
                k.slab([(X(x), Z(y)) for x, y in line][::-1], .15, (0, -.075 - i * .15, 0), col=(PLY, '#c77f3d', PLY)[i], m='wood', b=0, smooth=20)
            k.mesh([(X(x), -.454, Z(y)) for x, y in ((1244, 139), (1326, 135), (1328, 162))], [(0, 1, 2)], col=INK, keep=True, smooth=0); coils(k, X, Z)

def coils(k, X, Z):
    """Two coils that face each other. Between them it sparks."""
    y = -.23
    for cy, x0, x1, r0, r1 in ((166, 1396, 1487, .46, .18), (333, 1408, 1484, .38, .16)):
        with k.at(X(1372), y, Z(cy), ry=90):
            L = X(x1) - X(1372); k.lathe([(.17, 0), (.17, .10), (.09, .14), (.17, .18), (.17, .24), (.07, .29), (.07, L + .04)], col='white', n=10, gloss=.6, smooth=30); k.ball(.12, (0, 0, L + .09), col=COPPER, n=1, m='metal', gloss=.8)
            with k.at(0, 0, X(x0) - X(1372)): k.tube(helix(r0, r1, X(x1) - X(x0), 3.2, 13, 2.2), .058, col=COPPER, m='metal', gloss=.8, n=5, round=False)
    for i, zig in enumerate((((1410, 226), (1401, 244), (1414, 256), (1406, 276)), ((1440, 216), (1429, 241), (1444, 254), (1432, 284)), ((1470, 210), (1478, 236), (1465, 252), (1472, 298)))):
        with loose(k, f'arc{i + 1}', 0, y, 0): k.tube([(X(a), 0, Z(b)) for a, b in zig], .034, col='signal', m='led', glow=1, n=4, round=False)
    k.spot('arc', X(1438), y, Z(252)); k.lamp(X(1436), y - .1, Z(252), 5, 'signal', .7, .06, .8)

def stage(k):
    """What stands on the page in front."""
    z = THICK
    with k.at(.40, -3.62, z, rz=4): battery(k)
    with k.at(1.0, -1.95, z, rx=-5): tower(k)
    with k.at(2.36, -3.30, z, rz=10): dial(k)
    with k.at(-1.55, -1.35, z + .42, rx=52, rz=14):         # half a millimeter of copper wire, as far as the drawing goes
        for i, (r, h) in enumerate(((.42, -.06), (.53, -.05), (.47, .06), (.57, .05))): k.tube([(r * math.cos(a), r * math.sin(a), h) for a in (j * math.tau / 16 for j in range(16))], .06, col=COPPER, m='metal', gloss=.75, n=5, round=False, closed=True, j=.08)
        for a in (60, 200): k.box(.30, .14, .28, (.50 * math.cos(math.radians(a)), .50 * math.sin(math.radians(a)), 0), (0, 0, a), 'white', b=0, mid=True, m='cloth')
    with k.at(-2.0, -3.55, z, rz=24): block(k, 1.05, .50, .36, col='#f19c92', m='plain'); block(k, .45, .51, .37, (.31, 0, 0), col='#5f86bd', m='plain', leave=('bottom', 'left'))      # an eraser
    foot = out_of(UP, *upper(1330, 413), .22)               # a short pencil holds the wooden half up
    with along(k, (2.45, -.70, z - .02), (foot[0], foot[1], foot[2] - .01)) as L: pencil(k, L, .12, 'mustard', eraser=False)
    for s, col, y0 in ((1, 'red', 176), (-1, INK, 338)):       # and the battery feeds the coils
        a = (.40 + s * .52, -3.62, z + .92); lug = lambda y, d: out_of(UP, *upper(1366, y), d)
        k.tube([a, (a[0] + .10, a[1] + .06, a[2] + .30), (a[0] + .46, a[1] + .34, a[2] + .05), (1.72 + s * .10, -2.6, z + .07), (1.72 + s * .16, -1.6, z + .05), (2.80 + s * .13, -.62, z + .07), (2.86 + s * .12, -.05, z + .12), out_of(UP, 2.84 + s * .10, 1.35, .12), out_of(UP, 2.88 + s * .08, 2.2, .34), lug(390, .54 + s * .03), lug(y0 + 30, .55), lug(y0, .52)], .048, col=col, gloss=.45, n=5)
        with on(k, UP, *upper(1366, y0)): block(k, .13, .16, .24, (0, -.51, -.08), col=col, m='plain')
    # a long arrow points at the sparks. It started on the paper, like everything here
    tip = out_of(UP, *upper(1494, 252), .23); e = (tip[0] + .20, tip[1], tip[2]); P = [(1.62, -.66, z + .04), (2.10, -1.02, z + .22), (2.95, -1.42, 1.02), (3.80, -1.30, 1.72), (4.50, -.85, 2.45), (4.86, -.15, 3.05), (4.78, .55, tip[2] + .14), e]
    with loose(k, 'arrow'):
        k.tube(P, .06, col='orange', m='led', glow=.8, n=6)
        for dz, dx in ((.34, .36), (-.34, .34)): k.tube([e, (e[0] + dx, e[1] - .02, e[2] + dz)], .06, col='orange', m='led', glow=.8, n=6, round=False)
    k.lamp(4.6, -.6, 2.8, 4, 'orange', .4, .05, .4); bar(k, (P[3][0], P[3][1], -.3), P[3], .03); bar(k, (P[5][0], P[5][1], -.6), P[5], .03)

def battery(k):
    """7.5 volts, with a comma, as it was written."""
    block(k, 1.60, .74, .12, col=INK, m='plain'); block(k, 1.52, .66, .58, (0, 0, .12), col='#f6b52e', m='plain', leave=('top', 'bottom')); block(k, 1.60, .74, .16, (0, 0, .70), col=INK, m='plain', leave=())
    write(k, 'volts', 1.22, (0, -.332, .41), INK, .115)
    for s, col in ((1, 'red'), (-1, 'steel')): k.cyl(.17, .06, (s * .52, 0, .86), col=col, n=10, b=0); k.cyl(.09, .16, (s * .52, 0, .86), col='silver', m='metal', gloss=.7, n=8, b=0)
    k.tube([(-.24, 0, .84), (-.22, 0, 1.04), (0, 0, 1.13), (.22, 0, 1.04), (.24, 0, .84)], .055, col=INK, m='cloth', n=5)
    for i in range(4): k.box(.10, .03, .09, (.30 + i * .14, -.355, .735), col='signal' if i < 3 else 'graph', b=0, m='led' if i < 3 else 'plain', glow=1 if i < 3 else 0)      # three quarters full

def pancake(k, r0, r1, turns):
    """A flat coil on a wooden cross."""
    for a in (20, 110): k.box(r1 * 2 + .12, .09, .07, (0, 0, -.10), (0, 0, a), PLY, b=0, m='wood')
    k.tube(helix(r0, r1, 0, turns, 15), .055, col=COPPER, m='metal', gloss=.8, n=5, round=False)

def tower(k):
    """The coil tower. Its second coil is off, as the note on the page says it should be."""
    k.cyl(.08, 1.40, (0, 0, .34), col=PLY, m='wood', n=8, b=0)
    for a in (90, 210, 330):
        with k.at(rz=a): k.tube([(.03, 0, .50), (.10, 0, .28), (.42, 0, .0)], .055, col=PLY, m='wood', n=5, round=False)
    with k.at(0, 0, .70, ry=3): pancake(k, .24, .84, 2.6)
    with k.at(0, 0, 1.10, ry=-2, rz=50): pancake(k, .24, .62, 1.7)
    for a in (20, 110): k.box(.80, .08, .06, (0, 0, 1.42), (0, 0, a), PLY, b=0, m='wood')                        # the empty bracket
    k.lathe([(.05, -.08), (.24, -.08), (.35, 0), (.24, .08), (.05, .08)], (0, 0, 1.80), col=COPPER, m='metal', gloss=.8, n=14); k.ball(.15, (0, 0, 1.97), col=COPPER, m='metal', gloss=.85, n=1)
    with k.at(-.86, .05, .50, rz=20, ry=70): pancake(k, .20, .47, 1.5)                                           # here it is

def dial(k):
    """The dial from the lower corner of the page."""
    block(k, .86, .44, .22, col='#a8683a'); r = .50
    with k.at(0, 0, .68, rx=76):
        k.lathe([(r * .92, -.16), (r * 1.14, -.10), (r * 1.14, .10), (r * .88, .10), (r * .88, .05)], col='red', m='metal', gloss=.6, n=18); k.cyl(r * .90, .02, (0, 0, .045), col='white', b=0, n=18, m='sign')
        for i in range(5): a = math.radians(205 - i * 58); k.cyl(.055, .02, (r * .66 * math.cos(a), r * .66 * math.sin(a), .064), col=INK if i < 4 else 'orange', n=6, b=0, m='sign')
        with loose(k, 'dial', 0, 0, .09): k.box(r * .92, .09, .03, (-r * .2, 0, 0), (0, 0, 0), INK, b=0, m='sign'); k.cyl(.10, .06, (0, 0, .0), col=INK, b=0, n=10)


# ---------- two big helpers ----------
def desk_lamp(k):
    """A desk lamp as tall as a tree. It bends over the drawing, and it can turn its head."""
    red = '#e0452f'; k.lathe([(1.15, 0), (1.15, .20), (.98, .34), (.22, .42), (.18, .72), (0, .72)], col=red, n=22, gloss=.5, smooth=30); k.solid(0, 0, 2.3)
    def rods(a, b):
        for s in (-.11, .11): bar(k, (a[0], a[1] + s, a[2]), (b[0], b[1] + s, b[2]), .055)
        k.cyl(.17, .40, b, (90, 0, 0), INK, b=0, n=10, mid=True)
    with loose(k, 'lamp_arm', 0, 0, .68):
        elbow, reach = (-1.0, 0, 2.7), (1.75, 0, 2.25); rods((0, 0, 0), elbow)
        with k.at(-.55, 0, .75, ry=-20): k.tube(helix(.12, .12, 1.3, 7, 8), .035, col='steel', m='metal', n=4, round=False)
        with loose(k, 'lamp_fore', *elbow, parent='lamp_arm'):
            rods((0, 0, 0), reach)
            with loose(k, 'lamp_head', *reach, parent='lamp_fore'), k.at(.16, 0, -.12, ry=-34), k.at(0, 0, -1.25):
                k.lathe([(1.02, 0), (.42, 1.02), (.26, 1.18), (.20, 1.45), (0, 1.45)], col=red, n=22, gloss=.5, smooth=30); k.lathe([(.98, .02), (.38, 1.0), (0, 1.0)][::-1], col='white', n=22, smooth=30); k.ball(.34, (0, 0, .34), col='#fff0c0', n=2, m='led', glow=1); k.lamp(0, 0, .12, 9, 'lamp', 1.3, .34, 1.2, down=1)

def grove(k):
    """Pencils that have grown like young trees."""
    for i, (x, y, L, r, col, upside, lean) in enumerate(((48.9, -26.7, 4.7, .24, 'mustard', 0, (3, -2)), (50.3, -25.3, 3.7, .20, 'red', 1, (-4, 3)), (49.3, -23.7, 5.4, .27, 'blue', 0, (-2, 4)), (51.1, -23.0, 4.2, .21, '#4f9d63', 0, (3, 3)), (47.9, -22.4, 4.6, .24, '#ef8a3c', 1, (2, -5)), (50.0, -21.4, 3.2, .18, '#6f58a8', 0, (-5, -3)))):
        with down(k, x, y, i * 23, -.12), k.at(rx=lean[0], ry=lean[1]): pencil(k, L, r, col, down=upside, chew=4 if upside else 0, seed=i + 3)
        k.solid(x, y, .62)


# ---------- small worlds along the road ----------
def fort(k):
    """A moving box with a lamp inside. The best address on the meadow."""
    w, d, h = 2.0, 1.7, 1.45
    k.slab([(-w / 2, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)], d, (0, 0, 0), col=BOX, b=0, cut=[cutter('box', size=(.78, 2.2, 1.9), at=(-.42, -.9, .05)), cutter('box', size=(.52, 2.0, .52), at=(.50, -.9, .86))])
    for s in (-1, 1):
        with k.at(0, s * d / 2, h, rx=s * 40): block(k, w + .10, .06, 1.10, (0, 0, 0), col=(BOX, '#e8bd84')[s > 0], m='plain', leave=())
        with k.at(s * w / 2, 0, h, ry=s * -58, rz=0): block(k, .06, d - .1, .62, col='#c99455', m='plain', leave=())
    with k.at(-.81, -d / 2, 0, rz=-118): block(k, .78, .05, .98, (.39, 0, 0), col='#e8bd84', m='plain', leave=())
    for s in (-1, 1): k.slab([(x + s * .23 + .44, z) for x, z in ((0, .10), (.19, .30), (.075, .30), (.075, .52), (-.075, .52), (-.075, .30), (-.19, .30))], .02, (0, -d / 2 - .012, 0), col='#a5452f', b=0)      # this side up. It is upside down
    k.window(.50, .62, .50, .50, y=-d / 2 + .30, room='home', lit=1, seed=.3); k.lamp(-.42, -.45, .75, 4.5, 'lamp', .8, .10, .7)
    with k.at(1.42, .25, 0, rz=9):                          # the lookout
        block(k, .92, .92, 2.25, col='#e8bd84', m='plain'); [block(k, .27, .27, .27, (x * .325, y * .325, 2.25), col=BOX, m='plain') for x in (-1, 1) for y in (-1, 1)]; k.window(0, 1.45, .36, .42, y=-.475, room='dark', lit=0, seed=.9)
        bar(k, (.2, .1, 2.2), (.26, .1, 3.75), .035, PLY, 'wood', 5)
        with k.at(.26, .1, 3.68, rz=8, ry=2):
            S = lambda U, T: (np.stack([U, .07 * np.sin(U * 6.5), T], -1), np.stack([.45 * np.cos(U * 6.5), -np.ones_like(U), 0 * U], -1) / np.sqrt(1 + .2 * np.cos(U * 6.5) ** 2)[..., None]); paper(k, S, np.linspace(0, .95, 7), np.array([-.62, 0]), back=True)
            star = [(.47 + .22 * math.sin(math.radians(a)), -.31 + .22 * math.cos(math.radians(a))) for a in (180, 324, 108, 252, 36, 180)]; ribbon(k, S, star, .06, '#d8402f', .2)
    k.solid(0, 0, w, d); k.solid(1.42, .25, .95, .95)

def blocks(k):
    """Three blocks and what was going to be a tower."""
    for i, (x, y, rz, ch, col, tint) in enumerate(((-.78, 0, 8, 'B', 'red', 'white'), (0, -.10, -5, 'E', '#f6b52e', INK), (.80, .06, 6, 'N', 'blue', 'white'))):
        with k.at(x, y, 0, rz=rz): block(k, .66, .66, .66, col=col, m='wood', gloss=.3); k.text(ch, .56, .03, (0, -.335, .33), col=tint)
    with k.at(-.74, .02, .66, rz=20): k.mesh([(-.34, -.33, 0), (.34, -.33, 0), (0, -.33, .42), (-.34, .33, 0), (.34, .33, 0), (0, .33, .42)], [(0, 1, 2), (4, 3, 5), (1, 4, 5, 2), (3, 0, 2, 5)], col='#4f9d63', m='wood', smooth=0)
    k.cyl(.27, .58, (.06, 0, .66), col='#ef8a3c', m='wood', n=14, b=0); k.cyl(.26, .60, (1.45, -.55, .26), (0, 90, 25), '#6f58a8', m='wood', n=14, b=0, mid=True); k.solid(0, 0, 2.3, .7)

INKY = '#1f3f9e'
def ink_well(k):
    """A bottle has fallen over. The ink runs through a little ditch and makes a pond. A ruler is the bridge."""
    with down(k, 34.15, -34.75, -24), k.at(0, 0, .66, ry=97):
        k.lathe([(0, 0), (.58, 0), (.68, .10), (.68, 1.02), (.52, 1.24), (.30, 1.36), (.30, 1.62), (.38, 1.62), (.38, 1.76), (.24, 1.76), (.24, 1.60), (0, 1.60)], col=INKY, n=18, gloss=.95, smooth=30); k.lathe([(.69, .24), (.70, .26), (.70, .86), (.69, .88)], col=PAPER, n=18, m='sign', smooth=60)
        for a in (180, 60):                                 # one drop on the label
            with k.at(rz=a - 90): k.slab([(.17 * math.sin(math.radians(t)) * (1 if abs(t) < 100 else .8), .50 - .17 * math.cos(math.radians(t)) + (.10 if abs(t) > 150 else 0)) for t in range(-180, 180, 30)], .02, (0, -.70, 0), col=INKY, b=0)
        k.solid(0, 0, 1.2)
    with down(k, 35.1, -33.5, 0, .02), k.at(ry=6): k.cyl(.42, .24, col=INK, n=14, b=0)
    mid = [(35.15, -35.25, .30), (35.9, -35.66, .62), (36.8, -36.0, .74), (37.7, -36.34, .72), (38.5, -36.62, .92), (39.3, -36.88, 1.22), (40.0, -37.02, .98), (40.55, -37.1, .30)]; L, R = [], []
    for i, (x, y, w) in enumerate(mid): a, b = mid[max(i - 1, 0)], mid[min(i + 1, len(mid) - 1)]; d = Vector((b[0] - a[0], b[1] - a[1])).normalized(); L.append((x - d.y * w, y + d.x * w)); R.append((x + d.y * w, y - d.x * w))
    n = len(mid); k.mesh([(x, y, 1.845) for x, y in L + R], [(i, n + i, n + i + 1, i + 1) for i in range(n - 1)], col=INKY, gloss=.95, smooth=0, keep=True)
    k.tube(lies(k, (35.05, -35.16, .42), (35.2, -35.3, .22), (35.5, -35.5, -.02)), .19, col=INKY, gloss=.95, n=6, round=False)
    for x, y, r in ((33.5, -36.2, .26), (34.5, -36.5, .15), (36.4, -34.3, .20), (38.2, -38.2, .24), (41.3, -36.1, .17), (37.0, -37.9, .13), (39.7, -35.3, .15)): k.cyl(r, .03, (x, y, ground(x, y)), col=INKY, n=9, b=0, gloss=.9)
    with k.at(37.45, -36.2, 1.99, rz=74):
        block(k, 3.7, .56, .09, col='#f7cf74', m='wood'); block(k, 3.7, .07, .10, (0, -.27, .005), col='silver', m='metal')
        for i in range(1, 18): block(k, .055, .34 if i % 5 == 0 else .19, .012, (-1.85 + i * .205, -.23 + (.34 if i % 5 == 0 else .19) / 2, .09), col=INK, m='plain')
    with loose(k, 'inkboat', 39.35, -36.9, 1.80), k.at(rz=28): paper_boat(k, .95)

def luggage(k):
    """Six suitcases for six countries, and the globe that explains it."""
    def case(w, d, h, col, at=(0, 0, 0), rz=0, strap=None, trim='#f0c27f', stick=()):
        with k.at(*at, rz=rz):
            block(k, w, d, h, col=col, m='cloth'); [block(k, .13, d + .03, h + .02, (s * (w / 2 - .055), 0, -.01), col=trim, m='plain', leave=('bottom', 'left' if s > 0 else 'right')) for s in (-1, 1)]
            for x in strap or (): block(k, .12, d + .05, h + .03, (x * w, 0, -.01), col=INK if col != INK else trim, m='cloth')
            k.tube([(-.17, -d / 2, h * .5), (-.15, -d / 2 - .12, h * .5), (.15, -d / 2 - .12, h * .5), (.17, -d / 2, h * .5)], .035, col=INK, n=5, round=False)
            for x, z, a, b, c, t in stick: k.box(a, .02, b, (x, -d / 2 - .006, z), (0, t, 0), c, b=0, mid=True, m='sign')
    case(2.0, 1.05, .56, '#8f4a30', strap=(-.26, .26), stick=((.05, .36, .30, .20, PAPER, 6), (-.76, .30, .20, .20, '#8fb4dc', -10)))
    case(1.75, .95, .48, 'blue', (.06, .02, .56), 5, stick=((-.45, .26, .34, .24, '#f6b52e', -7), (.50, .22, .26, .26, PAPER, 9)))
    case(1.55, .85, .42, '#f0b13a', (-.06, 0, 1.04), -6, trim=INK, strap=(0,)); case(1.30, .76, .38, 'red', (.05, .03, 1.46), 9, stick=((.34, .20, .28, .18, PAPER, -8),))
    case(1.00, .62, .32, '#3f8f86', (-.03, 0, 1.84), -4, trim=PAPER)
    with k.at(1.38, -.30, 0, rz=-16, ry=-13), k.at(ry=90), k.at(-.62, 0, -.17): case(1.22, .74, .34, '#4f9d63', strap=(-.24, .24))
    with k.at(-.03, 0, 2.16):
        k.cyl(.27, .08, col='#a8683a', n=14, b=0, m='wood'); bar(k, (0, 0, .05), (0, 0, .22), .05, 'gold'); a = [math.radians(t) for t in range(-100, 84, 23)]; k.tube([(.60 * math.cos(t), 0, .82 + .60 * math.sin(t)) for t in a], .045, col='gold', m='metal', n=5, round=False)
        with loose(k, 'globe', 0, 0, .82), k.at(ry=22):
            k.ball(.52, col='#4f9bd0', n=2, gloss=.5)
            for la, lo, r, kx, ky in ((38, -100, .30, 1.2, .9), (-12, -62, .24, .8, 1.3), (45, 20, .26, 1.5, .7), (2, 22, .27, .95, 1.3), (42, 92, .34, 1.5, .85), (-24, 134, .19, 1.2, .8), (-80, 0, .26, 1, 1), (82, 0, .16, 1, 1)):
                with k.at(rz=lo), k.at(ry=90 - la): k.ball(r, (0, 0, .33), k=(ky, kx, .85), col='#79b45a' if abs(la) < 70 else 'white', n=1)
    k.solid(0, 0, 2.0, 1.05); k.solid(1.38, -.3, .7)

def warning_sign(k):
    """Could be dangerous. Prob not."""
    k.slab([(-.09, -.4), (.09, -.4), (.07, 3.3), (-.07, 3.3)], .15, (0, .10, 0), col=PLY, m='wood', b=0)
    tri = [(1.02 * math.cos(math.radians(a + t)) * f, 2.62 + 1.02 * math.sin(math.radians(a + t)) * f) for a in (-30, 90, 210) for t, f in ((-9, .93), (0, 1.0), (9, .93))]; k.slab(tri, .09, (0, -.02, 0), col='#f6b52e', b=0)
    write(k, 'triangle', 1.36, (0, -.075, 2.70), INK, .12); block(k, 1.36, .07, .66, (0, -.02, 1.22), col=PAPER, m='sign', leave=()); k.panel('warn', 1.2, .5, (0, -.064, 1.55))
    with k.at(.02, 0, .62, ry=-7): block(k, 1.06, .08, .54, (0, -.03, -.02), col='#e8a05a', m='wood', leave=()); write(k, 'probnot', .74, (0, -.082, .25), INK, .06)
    k.solid(0, .1, .4)

def photo(k, id, s, w, h, book, side=4.1):
    """A photo by the road. Two pencils hold it, and an open book is its roof. It faces whoever is coming."""
    x, y, z, _ = road_at(s, side); e = road_at(max(s - 10, 0)); z0 = 1.12
    with down(k, x, y, math.degrees(math.atan2(e[1] - y, e[0] - x)) + 90):
        for q in (-1, 1):
            with k.at(q * (w / 2 + .20), .06, -.25): pencil(k, z0 + h + 1.05, .095, book, eraser=False)
        block(k, w + .24, .10, h + .24, (0, .05, z0 - .12), col=PAPER, m='plain', leave=()); k.panel(id, w, h, (0, -.012, z0 + h / 2)); block(k, w + .40, .20, .09, (0, .02, z0 - .20), col=PLY, m='wood', leave=())
        top = z0 + h + .62
        for q in (-1, 1):
            with k.at(0, .06, top, rx=q * 27): block(k, w + .74, .84, .06, (0, q * .42, -.02), col=book, m='cloth', leave=()); block(k, w + .62, .76, .12, (0, q * .39, -.14), col=PAPER, m='boards', leave=('top',))
        k.cyl(.075, w + .74, (0, .06, top + .01), (0, 90, 0), book, n=8, b=0, mid=True, m='cloth')
        k.ball(.075, (0, -.42, top - .34), col='#fff0c0', n=1, m='led', glow=1); k.lamp(0, -.44, top - .40, 3.4, 'lamp', .55, .07, .5, down=1); k.solid(0, .06, w + .6, .3)

def soapbox(k):
    """The first car. No wheels yet, no engine, and the steering wheel is still imagined."""
    ring = [(-.80, -1.25), (.80, -1.25), (.80, .10), (.52, .62), (.52, 1.25), (-.52, 1.25), (-.52, .62), (-.80, .10)]; teal = '#2f9a93'
    k.slab(ring, .14, (0, 0, .20), (90, 0, 180), teal, b=0, m='wood'); k.slab([(x * .97, z * .98) for x, z in ring], .05, (0, 0, .27), (90, 0, 180), PLY, b=0, m='wood')
    for x, y in ((-.66, 1.10), (0, 1.12), (.66, 1.10), (-.68, .25), (.68, .25), (-.41, -.52), (.41, -.52), (-.41, -1.12), (.41, -1.12)): block(k, .19, .19, .50, (x, y, .28), (0, 0, x * 12), PLY, 'wood', leave=('bottom', 'top'))
    k.slab(ring, .09, (0, 0, .82), (90, 0, 180), PAPER, b=0, cut=[cutter('box', size=(.96, 1.5, .5), at=(0, .20, .82))], m='plain')
    for y in (-.85, .85): block(k, 1.5, .16, .13, (0, y, .0), col='#a8683a', m='wood')
    with k.at(0, .30, .30):                                 # a friend who believes in it
        fur, light = '#b9793f', '#e9c08a'; k.ball(.36, (0, 0, .34), k=(1, .85, 1.1), col=fur, n=2, m='cloth'); k.ball(.30, (0, -.05, .95), col=fur, n=2, m='cloth'); k.ball(.15, (0, -.30, .88), k=(1.1, .8, .8), col=light, n=1, m='cloth'); k.ball(.055, (0, -.42, .93), col=INK, n=1)
        for s in (-1, 1): k.ball(.13, (s * .23, 0, 1.19), k=(1, .5, 1), col=fur, n=1, m='cloth'); k.ball(.042, (s * .12, -.29, 1.02), col=INK, n=1); k.tube([(s * .30, -.02, .58), (s * .42, -.30, .60), (s * .25, -.58, .74)], .105, col=fur, m='cloth', n=6); k.tube([(s * .18, -.20, .12), (s * .24, -.72, .12)], .13, col=fur, m='cloth', n=6, round=False); k.ball(.13, (s * .24, -.75, .16), k=(.9, .5, 1.2), col=light, n=1, m='cloth')
        with loose(k, 'wheel', 0, -.68, .78), k.at(rx=62): k.tube([(.27 * math.cos(a), .27 * math.sin(a), 0) for a in (i * math.tau / 14 for i in range(14))], .024, col='signal', m='led', glow=1, n=4, round=False, closed=True); [glow(k, (0, 0, 0), (.27 * math.cos(math.radians(a)), .27 * math.sin(math.radians(a)), 0)) for a in (90, 210, 330)]
    with k.at(1.25, -.35, 0, rz=12): block(k, .30, 1.9, .05, col='silver', m='metal'); k.solid(-1.25, .35, 1.75, 2.6)
    for x, y, rz, lean in ((-1.18, .55, 6, 14), (-1.36, .20, -8, 20)):
        with k.at(x, y, 0, rz=rz), k.at(ry=lean), k.at(0, 0, .42, ry=90): k.lathe([(.13, -.05), (.40, -.08), (.42, 0), (.40, .08), (.13, .05)], col=INK, n=16, m='plain'); k.cyl(.27, .18, col='red', n=12, b=0, mid=True, m='metal'); k.cyl(.07, .22, col='silver', n=8, b=0, mid=True, m='metal')

def glow(k, a, b, r=.024, col='signal'): k.tube([a, b], r, col=col, m='led', glow=1, n=4, round=False)

def workshop(k):
    """A tree stump is the first workbench. The welder is not there, but his things go on working."""
    k.lathe([(.78, 0), (.66, .16), (.62, .74), (.60, .78)], col='#7a5540', n=14, m='boards', smooth=30); k.cyl(.60, .04, (0, 0, .76), col='#efc995', n=14, b=0, m='wood'); [k.tube([(.5 * math.cos(math.radians(a)), .5 * math.sin(math.radians(a)), .28), (.95 * math.cos(math.radians(a)), .95 * math.sin(math.radians(a)), -.04)], [.17, .08], col='#7a5540', m='boards', n=5, round=False) for a in (20, 140, 250)]
    bar(k, (-.62, -.10, .88), (.05, -.02, .88), .085, '#5b6474', n=8); bar(k, (.05, -.02, .88), (.62, .30, .88), .085, '#5b6474', n=8); k.tube([(.05 + .10 * math.cos(a), -.02, .88 + .10 * math.sin(a)) for a in (i * math.tau / 8 for i in range(8))], .032, col='#ffb46a', m='led', glow=1, n=4, round=False, closed=True); k.spot('sparks', .05, -.04, .98); k.lamp(.05, -.25, 1.05, 4.5, 'signal', .8, .06, .8)
    k.tube([(0, .85, -.2), (0, .80, 1.55)], .06, col=PLY, m='wood', n=6, round=False)
    with loose(k, 'mask', 0, .72, 1.78), k.at(rx=24):       # it nods while it works
        k.lathe([(.26, -.38), (.33, -.10), (.34, .16), (.24, .34), (0, .40)], col='#3c4a66', n=14, gloss=.5, smooth=50); k.box(.42, .10, .22, (0, -.30, .02), col=INK, b=0, mid=True); k.box(.34, .04, .14, (0, -.36, .02), col='#59c08a', b=0, mid=True, m='led', glow=.45)
    for s, x, y, rz in ((-1, -.40, -.16, 30), (1, .36, .10, -30)):
        with k.at(x, y, .97, rz=rz): k.ball(.15, k=(.9, 1.25, .6), col='#ef9a3c', n=1, m='cloth'); k.tube([(0, .08, .02), (-s * .05, .42, .24)], [.12, .15], col='#ef9a3c', m='cloth', n=7, round=False); k.ball(.06, (s * .13, -.05, .02), k=(1, 1.6, .8), col='#ef9a3c', n=1, m='cloth')
    with k.at(1.35, .55, 0, rz=-24): block(k, .72, .46, .56, (0, 0, .06), col='red', m='plain'); block(k, .60, .03, .22, (0, -.235, .30), col=INK, m='plain'); k.cyl(.07, .05, (-.15, -.26, .41), (90, 0, 0), 'silver', n=8, b=0); k.box(.12, .03, .07, (.14, -.262, .41), col='signal', b=0, mid=True, m='led', glow=1); k.tube([(-.2, 0, .6), (-.2, 0, .76), (.2, 0, .76), (.2, 0, .6)], .035, col=INK, n=5, round=False)
    k.tube([(1.1, .30, .18), (.95, -.35, .05), (.55, -.72, .05), (.52, -.45, .55), (.12, -.10, .98)], .04, col=INK, n=5); k.solid(0, 0, 1.3); k.solid(1.35, .55, .75)


def build():
    k = Kit('child')
    with k.at(42.7, -28.4, 2.42, rz=-15, rx=5): notebook(k); machine(k); stage(k)
    with down(k, 37.2, -26.6, -15): desk_lamp(k)
    grove(k); ink_well(k)
    with down(k, 30.3, -40.9, -40): fort(k)
    with down(k, 33.3, -41.3, -36): blocks(k)
    with down(k, 34.4, -51.1, -66): luggage(k)
    with down(k, 40.4, -38.3, -43): warning_sign(k)
    photo(k, 'sketch', 37, 1.2, 1.2, 'blue'); photo(k, 'car', 49.5, 1.0, 1.33, 'red'); photo(k, 'weld', 57, 1.1, 1.1, '#4f9d63')
    with down(k, 53.6, -35.9, -52): soapbox(k)
    with down(k, 57.6, -29.3, -62): workshop(k)
    for name, x, y, z, rz, s in (('plane1', 37.5, -41.5, 6.2, 118, 1.5), ('plane2', 47.0, -40.5, 5.0, 150, 1.3), ('plane3', 55.5, -35.0, 6.4, 100, 1.4)):
        with loose(k, name, x, y, z), k.at(rz=rz, rx=-8): dart(k, s)
    for name, x, y in (('tree_oak', 37.0, -21.4), ('tree_oak', 42.2, -20.0), ('tree_oak', 47.0, -18.6), ('tree_birch', 27.4, -36.4), ('tree_birch', 31.6, -32.6), ('tree_birch', 57.4, -35.6), ('tree_birch', 38.4, -51.6), ('flowers', 29.0, -43.6), ('flowers', 36.0, -39.9), ('flowers', 39.2, -34.6), ('flowers', 42.0, -46.6), ('flowers', 47.4, -29.6), ('flowers', 53.2, -23.0), ('flowers', 49.6, -39.6), ('flowers', 32.4, -34.2)): k.spot(name, x, y, ground(x, y))
    with k.at(48.3, -19.6, ground(47, -18.6) + 3.5, rz=40, rx=38): dart(k, 1.4)                       # this one did not make it past the oak
    k.save()


if __name__ == '__main__': build()
