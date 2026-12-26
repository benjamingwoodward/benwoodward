"""Childhood, 0 to 18. A child's desk has grown into the meadow: an open notebook is the stage, and the machine drawn in it is halfway to being real.

The drawing is my own, traced line by line: the machine, the warning, and what it says below the warning.
At the right edge of the page the pencil lines go on without it, and turn into plywood and copper.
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
    P, N = S(*np.meshgrid(us, ts, indexing='ij')); c = lambda A: (A[:-1, :-1], A[1:, :-1], A[1:, 1:], A[:-1, 1:]); emit(k, fan(*c(P)), fan(*c(N)), col, glow=.10)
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

def pieces(p, keep):
    """What is left of a stroke where keep(x, y) is true."""
    n = [max(1, math.ceil(l / 4)) for l in np.hypot(*np.diff(p, axis=0).T)]; f = np.concatenate([a + (b - a) * np.arange(i)[:, None] / i for a, b, i in zip(p, p[1:], n)] + [p[-1:]]); ok = np.array([keep(x, y) for x, y in f])
    if ok.all(): return [p]
    cut = np.flatnonzero(np.diff(ok.astype(int))) + 1; return [r[sorted({*range(0, len(r), 5), len(r) - 1})] for r, o in zip(np.split(f, cut), np.split(ok, cut)) if o[0] and len(r) > 1]

def ink(k, S, name, to, w=.08, keep=None, **kw):
    """A part of the drawing on a sheet. to(x, y) turns pixels of the drawing into (u, t). keep(x, y) leaves out what is not on this sheet."""
    for p in strokes(name):
        for r in pieces(p, keep) if keep else [p]: ribbon(k, S, np.stack(to(r[:, 0], r[:, 1]), 1), w, **kw)

def crayon(k, S, corners, col):
    """An area filled in with a crayon, not quite inside its lines. Three corners, or four that may lie across a bend."""
    q = np.array(corners, float)
    if len(q) == 3: P, N = S(*q.T); emit(k, P + N * .010, N, col); return
    f = np.linspace(0, 1, 7)[:, None]; (A, Na), (B, Nb) = S(*(q[0] + (q[3] - q[0]) * f).T), S(*(q[1] + (q[2] - q[1]) * f).T); A, B = A + Na * .010, B + Nb * .010; emit(k, fan(A[:-1], B[:-1], B[1:], A[1:]), fan(Na[:-1], Nb[:-1], Nb[1:], Na[1:]), col)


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
# ---------- the page and the machine ----------
HALF, THICK, near = 4.15, .40, lambda a, b, d=.2: np.arange(a, b, d)                                          # half the width of a page, how thick the notebook is
UP = bent([(0, 0), (.2, 0), (1.6, 76), (5.8, 76), (7, 128)], [(-3.45, 6.0, 135, .42)])                         # the page that has been turned up. Where the machine is, it is flat
LOW = bent([(0, 0), (5.9, 0)], [(-3.35, .9, 225, .42), (3.5, .75, 315, .36)])                                 # the page in front
SCALE, EDGE = .0085, 1000                                                                                    # meters per pixel of the drawing. Beyond this pixel there is no paper any more
AXIS, GROW, TURN = 262, .42, 17                                                                              # there the machine grows out of the page: larger than drawn, around this line of pixels, and turned toward the road
upper = lambda x, y: (HALF + (x - EDGE) * SCALE, 5.55 - (y - 109) * SCALE)
grown = lambda x: min(max((x - EDGE) / 380, 0), 1.35)
X, Z = lambda x: (x - EDGE) * SCALE * (1 + GROW * grown(x) / 2), lambda x, y: (AXIS - y) * SCALE * (1 + GROW * grown(x))

def out_of(u, t, d=0):
    """A point d in front of the standing page, in the space of the notebook."""
    p, n = UP(u, t); return tuple(float(v) for v in p + n * d + (0, .2, THICK))

def notebook(k):
    """An open notebook on the meadow. One page stands, because two pencils hold it."""
    block(k, 2 * HALF + .44, 6.36, .14, (0, -2.98, 0), col='blue', m='plain'); block(k, 2 * HALF - .06, 5.90, THICK - .16, (0, -2.98, .14), col='#e3dccb', m='plain')
    across = np.linspace(-HALF, HALF, 5)
    with k.at(0, -5.9, THICK): paper(k, LOW, np.unique(np.r_[across, near(-HALF, -2.6), near(2.9, HALF)]), np.unique(np.r_[near(0, 1.5), 1.5, 3.7, 5.9])); ruled(k, LOW, 2 * HALF, 5.9, 6, 4)
    with k.at(0, .2, THICK): paper(k, UP, np.unique(np.r_[across, near(-HALF, -2.4)]), np.unique(np.r_[0, near(.2, 1.7), 1.7, 3.6, near(5.8, 6.7, .18), 6.7]), back=True); ruled(k, UP, 2 * HALF, 6.7, 6, 5)
    n = 9; gap = (2 * HALF - .6) / n                        # the wire that holds it together
    for i in range(n): k.tube([(-HALF + .3 + gap * (i + .5) + .06 * j, .06 + .34 * math.cos(a), THICK - .03 + .34 * math.sin(a)) for j, a in enumerate(np.radians((-20, 25, 65, 105, 150, 200)))], .055, col='steel', m='metal', gloss=.7, n=4, round=False)
    for u, L, r, col, seed in ((-2.75, 8.9, .31, 'mustard', 2), (1.0, 8.2, .28, 'red', 5)):
        a, b = (Vector(out_of(u, t, -r - .16)) for t in (2, 5)); d = (b - a).normalized(); foot = a - d * ((a.z + .3) / d.z)
        with along(k, foot, foot + d * L): pencil(k, L, r, col, seed=seed)
        k.solid(foot.x, foot.y, 2 * r)
    k.solid(0, -2.98, 2 * HALF + .44, 6.36, h=.6); k.solid(0, 1.0, 2 * HALF, .9)

def real(x, y, d=0):
    """Where a pixel of the drawing ends up on the real half of the machine, d in front of it, in the space of the notebook."""
    o, (_, n) = Vector(out_of(*upper(EDGE, AXIS))), UP(HALF, 3); n = Vector(n); up = n.cross((1, 0, 0)); c, q = math.cos(math.radians(TURN)), math.sin(math.radians(TURN)); return tuple(o + (Vector((c, 0, 0)) + n * q) * X(x) + up * Z(x, y) + (n * c - Vector((q, 0, 0))) * d)

def drawing(k):
    """What is on the page: the warning, the battery, and the left half of the machine."""
    warning, below, volts = (lambda x, y: (-1.98 + (x - 362) * .0118, 4.72 - (y - 330) * .0118)), (lambda x, y: (-2.02 + (x - 348) * .0245, 2.36 - (y - 715) * .0245)), (lambda x, y: (.80 + (x - 1021) * .0056, 2.20 - (y - 1573) * .0056))
    with k.at(0, .2, THICK):
        crayon(k, UP, [warning(x, y) for x, y in ((270, 411), (456, 404), (360, 246))], '#f8c93f'); ink(k, UP, 'triangle', warning, .10); ink(k, UP, 'probnot', below, .10)
        crayon(k, UP, [(-.36, 1.52), (1.90, 1.60), (1.82, 2.74), (-.42, 2.80)], '#f8c93f'); ink(k, UP, 'volts', volts, .11)
        for line in ([(-.40, 1.62), (1.84, 1.55), (1.88, 2.83), (-.36, 2.88), (-.41, 1.58)], [(.02, 2.89), (.03, 3.07), (.42, 3.06), (.42, 2.87)], [(1.08, 2.86), (1.09, 3.04), (1.48, 3.03), (1.48, 2.84)]): ribbon(k, UP, line, .09, INK)
        for line, col in (([(1.88, 1.92), (2.15, 1.72), (2.40, 1.16), (2.80, .84), (3.40, .68), (HALF, .64)], '#d8402f'), ([(1.86, 1.70), (2.04, 1.46), (2.30, .92), (2.72, .60), (3.40, .44), (HALF, .40)], INK)): ribbon(k, UP, line, .10, col)
        here = lambda x, y: x < EDGE; ink(k, UP, 'body', upper, .10, keep=here); ink(k, UP, 'grip', upper, .085)

def machine(k):
    """Its right half. The lines leave the paper as wire, the wire fills with plywood, and at the end there is copper."""
    with k.at(0, .2, THICK), on(k, UP, *upper(EDGE, AXIS)), k.at(rz=-TURN):
        for p in strokes('body'):
            for r in pieces(p, lambda x, y: EDGE - 4 <= x < EDGE + 95): k.tube([(X(x), 0, Z(x, y)) for x, y in r], .055, col=INK, m='sign', n=5, round=False)
        over = [(1000, 139), (1040, 129), (1100, 119), (1173, 112), (1247, 109), (1335, 109)]; under = [(1000, 194), (1040, 180), (1100, 163), (1140, 156), (1173, 153), (1200, 162), (1243, 180), (1273, 188), (1307, 193), (1320, 197)]
        right = [(1348, 118), (1383, 190), (1387, 345), (1380, 385), (1367, 408), (1350, 421)]; inside = [(1328, 267), (1337, 347), (1337, 367), (1317, 389)]
        cut = lambda line, x: [(x, float(np.interp(x, *zip(*line))))] + [p for p in line if p[0] > x + 6]
        for i in range(3):                                  # three thick layers of plywood, each one a little less finished than the last
            x0 = 1022 + i * 40; line = cut(over, x0) + right + [(1200, 422), (x0 + 16, 423), (x0 + 6, 385)] + [(1200, 387)] * (x0 < 1180) + inside[::-1] + cut(under, x0 + 10)[::-1]
            k.slab([(X(x), Z(x, y)) for x, y in line][::-1], .25, (0, .25 - i * .25, 0), col=(PLY, '#c77f3d', PLY)[i], m='wood', b=0, smooth=20)
        for x, y in ((1352, 152), (1362, 396), (1174, 133)): k.cyl(.15, .08, (X(x), -.39, Z(x, y)), (90, 0, 0), COPPER, b=0, n=10, m='metal')
        coils(k)
    x, y, z = real(1330, 421); k.solid(x, y, .6)
    with k.at(x, y, -.25): pencil(k, z + .25, .20, 'blue', down=True, chew=3, eraser=False)                       # a pencil stands under it, because half a machine is heavy

def coils(k):
    """Two stacks of copper rings. Between them it sparks."""
    steps, rings = (.38, .76, 1.12, 1.44), ((166, (.82, .67, .50, .28)), (338, (.68, .52, .36, .22)))
    for y, radii in rings:
        with k.at(X(1387), 0, Z(1387, y), ry=90):
            k.lathe([(.34, 0), (.34, .14), (.13, .20), (.13, 1.62), (0, 1.62)], col='white', n=10, gloss=.6, smooth=30); k.ball(.17, (0, 0, 1.68), col=COPPER, n=1, m='metal', gloss=.8)
            for h, r in zip(steps, radii): k.tube([(r * math.cos(a), r * math.sin(a), h) for a in (i * math.tau / 16 for i in range(16))], .125, col=COPPER, m='metal', gloss=.8, n=6, round=False, closed=True); k.cyl(r, .05, (0, 0, h), col='#a94f2a', m='metal', n=12, b=0, mid=True)
    for i, (h, a, b) in enumerate(zip(steps[1:], rings[0][1][1:], rings[1][1][1:])):
        top, low = Z(1387, 166) - a - .10, Z(1387, 338) + b + .10; tall = top - low
        with loose(k, f'arc{i + 1}', X(1387) + h, 0, (top + low) / 2): k.tube([(q * .13, 0, f * tall) for q, f in ((0, .5), (1, .22), (-.7, .08), (.9, -.14), (-.4, -.28), (0, -.5))], .055, col='signal', m='led', glow=1, n=4, round=False)
    k.spot('arc', X(1387) + 1.1, 0, Z(1387, 256)); k.lamp(X(1387) + 1.1, -.3, Z(1387, 256), 7, 'signal', .9, .08, .9)

def cables(k):
    """The two lines from the battery leave the page as well, and feed the coils."""
    for t, y0, col, q in ((.64, 178, '#d8402f', 0), (.40, 350, INK, 1)):
        a = out_of(HALF - .05, t, .03); x = 1376 - 10 * q
        k.tube([a, (a[0] + .42, a[1] - .05, a[2] + .02), (5.05 - .1 * q, .12 - .3 * q, .12), (6.0, -.45 - .30 * q, .10), (7.1, .05 - .32 * q, .16), real(x, 452, .62), real(x, 412, .52), real(x, y0 + 40, .50), real(x, y0, .46)], .08, col=col, gloss=.4, n=5)
        with k.at(0, .2, THICK), on(k, UP, *upper(EDGE, AXIS)), k.at(rz=-TURN): block(k, .24, .20, .30, (X(x), -.44, Z(x, y0) - .15), col=col, m='plain')


# ---------- its helpers ----------
def inside(k, profile, col, n=22):
    """The inner side of a shade. profile: (radius, height) from the rim to the top. Its faces look at the axis, so it can be seen from below."""
    V = [(r * math.cos(a), r * math.sin(a), z) for r, z in profile for a in (j * math.tau / n for j in range(n))] + [(0, 0, profile[-1][1])]; last = (len(profile) - 1) * n
    F = [(i * n + j, i * n + n + j, i * n + n + (j + 1) % n, i * n + (j + 1) % n) for i in range(len(profile) - 1) for j in range(n)] + [(last + j, last + n, last + (j + 1) % n) for j in range(n)]
    k.mesh(V, F, col=col, m='plain', glow=.3, smooth=30, keep=True)

def desk_lamp(k):
    """A desk lamp as tall as a tree. It bends over the drawing, and it can turn its head."""
    red = '#e0452f'; k.lathe([(1.15, 0), (1.15, .20), (.98, .34), (.22, .42), (.18, .72), (0, .72)], col=red, n=22, gloss=.5, smooth=30); k.solid(0, 0, 2.3, h=1)
    def rods(a, b):
        for s in (-.11, .11): bar(k, (a[0], a[1] + s, a[2]), (b[0], b[1] + s, b[2]), .055)
        k.cyl(.17, .40, b, (90, 0, 0), INK, b=0, n=10, mid=True)
    with loose(k, 'lamp_arm', 0, 0, .68):
        elbow, reach = (-1.0, 0, 3.0), (1.9, 0, 2.3); rods((0, 0, 0), elbow)
        with k.at(-.55, 0, .75, ry=-20): k.tube(helix(.12, .12, 1.3, 7, 8), .035, col='steel', m='metal', n=4, round=False)
        with loose(k, 'lamp_fore', *elbow, parent='lamp_arm'):
            rods((0, 0, 0), reach)
            with loose(k, 'lamp_head', *reach, parent='lamp_fore'), k.at(.16, 0, -.12, ry=-34), k.at(0, 0, -1.25):
                k.lathe([(1.02, 0), (.42, 1.02), (.26, 1.18), (.20, 1.45), (0, 1.45)], col=red, n=22, gloss=.5, smooth=30); inside(k, [(1.02, 0), (.38, 1.0)], '#fff4dc'); k.ball(.34, (0, 0, .34), col='#fff0c0', n=2, m='led', glow=1); k.lamp(0, 0, .12, 12, 'lamp', 1.5, .40, 1.2, down=1)

INKY = '#1f3f9e'
def ink_bottle(k):
    """It has fallen over, as ink bottles do. Its mouth points along +x."""
    with k.at(0, 0, .66, ry=97):
        k.lathe([(0, 0), (.58, 0), (.68, .10), (.68, 1.02), (.52, 1.24), (.30, 1.36), (.30, 1.62), (.38, 1.62), (.38, 1.76), (.24, 1.76), (.24, 1.60), (0, 1.60)], col=INKY, n=18, gloss=.95, smooth=30); k.lathe([(.69, .24), (.70, .26), (.70, .86), (.69, .88)], col=PAPER, n=18, m='sign', smooth=60)
    k.solid(.75, 0, 1.8, 1.4, h=1.2)

def puddle(k, x, y, rz, long, wide):
    """Ink on the grass, with a few splashes."""
    c, s = math.cos(math.radians(rz)), math.sin(math.radians(rz)); at = lambda u, v, dz: (x + c * u - s * v, y + s * u + c * v, float(ground(x + c * u - s * v, y + s * u + c * v)) + dz); n = 26
    ring = lambda f, dz: [at(long / 2 * r * math.cos(a), wide / 2 * r * math.sin(a), dz) for a, r in ((i * math.tau / n, f * (1 + .16 * math.sin(3 * i * math.tau / n + 1) + .10 * math.sin(5 * i * math.tau / n + 2.2))) for i in range(n))]
    P = [at(0, 0, .07)] + ring(.5, .07) + ring(.93, .06) + ring(1, .01); F = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [(1 + j * n + i, 1 + (j + 1) * n + i, 1 + (j + 1) * n + (i + 1) % n, 1 + j * n + (i + 1) % n) for j in (0, 1) for i in range(n)]; k.mesh(P, F, col=INKY, gloss=.95, smooth=60, keep=True)
    for u, v, r in ((.62, .28, .20), (.70, -.20, .13), (-.18, .74, .16), (.36, -.72, .22), (.52, -.86, .11)): k.cyl(r, .05, at(long * u, wide * v, 0), col=INKY, n=9, b=0, gloss=.9)


# ---------- small worlds along the road ----------
def fort(k):
    """A moving box with a lamp inside. The best address on the meadow."""
    w, d, h = 2.0, 1.7, 1.45
    k.slab([(-w / 2, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)], d, (0, 0, 0), col=BOX, b=0, cut=[cutter('box', size=(.78, 2.2, 1.9), at=(-.42, -.9, .05)), cutter('box', size=(.52, 2.0, .52), at=(.50, -.9, .86))])
    for s in (-1, 1):
        with k.at(0, s * d / 2, h, rx=s * 40): block(k, w + .10, .06, 1.10, (0, 0, 0), col=(BOX, '#e8bd84')[s > 0], m='plain', leave=())
        with k.at(s * w / 2, 0, h, ry=s * -58, rz=0): block(k, .06, d - .66, .62, col='#c99455', m='plain', leave=())
    with k.at(-.81, -d / 2, 0, rz=-118): block(k, .78, .05, .98, (.39, 0, 0), col='#e8bd84', m='plain', leave=())
    for s in (-1, 1): k.slab([(x + s * .23 + .44, z) for x, z in ((0, .10), (.19, .30), (.075, .30), (.075, .52), (-.075, .52), (-.075, .30), (-.19, .30))], .02, (0, -d / 2 - .012, 0), col='#a5452f', b=0)      # this side up. It is upside down
    k.window(.50, .62, .50, .50, y=-d / 2 + .30, room='home', lit=1, seed=.3); k.lamp(-.42, -.45, .75, 4.5, 'lamp', .8, .10, .7)
    with k.at(1.42, .25, 0, rz=9):                          # the lookout
        block(k, .92, .92, 2.25, col='#e8bd84', m='plain'); [block(k, .27, .27, .27, (x * .325, y * .325, 2.25), col=BOX, m='plain') for x in (-1, 1) for y in (-1, 1)]; k.window(0, 1.45, .36, .42, y=-.475, room='dark', lit=0, seed=.9)
        bar(k, (.2, .1, 2.2), (.26, .1, 3.75), .035, PLY, 'wood', 5)
        with k.at(.26, .1, 3.68, rz=8, ry=2):
            S = lambda U, T: (np.stack([U, .07 * np.sin(U * 6.5), T], -1), np.stack([.45 * np.cos(U * 6.5), -np.ones_like(U), 0 * U], -1) / np.sqrt(1 + .2 * np.cos(U * 6.5) ** 2)[..., None]); paper(k, S, np.linspace(0, .95, 7), np.array([-.62, 0]), back=True)
            nose, left, right, fold = (.82, -.10), (.13, -.23), (.54, -.54), (.38, -.36)
            for line in ([left, nose, right, fold, left], [fold, nose]): ribbon(k, S, line, .065, INKY, .2)             # a paper plane, what else
    k.solid(0, 0, w, d, h=2.1); k.solid(1.42, .25, .95, .95, h=2.5)

def blocks(k):
    """Three blocks and what was going to be a tower."""
    for i, (x, y, rz, ch, col, tint) in enumerate(((-.78, 0, 8, 'B', 'red', 'white'), (0, -.10, -5, 'E', '#f6b52e', INK), (.80, .06, 6, 'N', 'blue', 'white'))):
        with k.at(x, y, 0, rz=rz): block(k, .66, .66, .66, col=col, m='wood', gloss=.3); k.text(ch, .56, .03, (0, -.335, .33), col=tint)
    with k.at(-.74, .02, .66, rz=20): k.mesh([(-.34, -.33, 0), (.34, -.33, 0), (0, -.33, .42), (-.34, .33, 0), (.34, .33, 0), (0, .33, .42)], [(0, 1, 2), (4, 3, 5), (1, 4, 5, 2), (3, 0, 2, 5)], col='#4f9d63', m='wood', smooth=0)
    k.cyl(.27, .58, (.06, 0, .66), col='#ef8a3c', m='wood', n=14, b=0); k.cyl(.26, .60, (1.45, -.55, .26), (0, 90, 25), '#6f58a8', m='wood', n=14, b=0, mid=True); k.solid(0, 0, 2.3, .7, h=1.2)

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
        with k.at(0, 0, .82, ry=22), loose(k, 'globe'):       # it turns around its own tilted axis
            k.ball(.52, col='#4f9bd0', n=2, gloss=.5)
            for la, lo, r, kx, ky in ((38, -100, .30, 1.2, .9), (-12, -62, .24, .8, 1.3), (45, 20, .26, 1.5, .7), (2, 22, .27, .95, 1.3), (42, 92, .34, 1.5, .85), (-24, 134, .19, 1.2, .8), (-80, 0, .26, 1, 1), (82, 0, .16, 1, 1)):
                with k.at(rz=lo), k.at(ry=90 - la): k.ball(r, (0, 0, .33), k=(ky, kx, .85), col='#79b45a' if abs(la) < 70 else 'white', n=1)
    k.solid(0, 0, 2.0, 1.05, h=3.5); k.solid(1.38, -.3, .7, h=1.3)

def photo(k, id, s, w, h, book, side=7.5, size=1.7):
    """A photo by the road. Two pencils hold it, and an open book is its roof. It looks at whoever comes out of the long bend, and it stands so far from the road that the camera passes in front of it."""
    x, y, *_ = road_at(s, side); z0 = 1.12
    with down(k, x, y, math.degrees(math.atan2(-51 - y, 35.6 - x)) + 90), k.at(k=size):
        for q in (-1, 1):
            with k.at(q * (w / 2 + .17), .06, -.25): pencil(k, z0 + h + 1.05, .085, book, eraser=False)
        block(k, w + .24, .10, h + .24, (0, .05, z0 - .12), col=PAPER, m='plain', leave=()); k.panel(id, w, h, (0, -.012, z0 + h / 2)); block(k, w + .40, .20, .09, (0, .02, z0 - .20), col=PLY, m='wood', leave=())
        top = z0 + h + .62
        for q in (-1, 1):
            with k.at(0, .06, top, rx=q * 27): block(k, w + .54, .84, .06, (0, q * .42, -.02), col=book, m='cloth', leave=()); block(k, w + .44, .76, .12, (0, q * .39, -.14), col=PAPER, m='boards', leave=('top',))
        k.cyl(.075, w + .54, (0, .06, top + .01), (0, 90, 0), book, n=8, b=0, mid=True, m='cloth')
        k.ball(.075, (0, -.42, top - .34), col='#fff0c0', n=1, m='led', glow=1); k.lamp(0, -.44, top - .40, 3.4, 'lamp', .55, .07, .5, down=1); k.solid(0, .06, w + .6, .3, h=(top + .1) * size)

def soapbox(k, ready=False, parent=None):
    """The first car. No engine, and the steering wheel is still imagined. ready: with its wheels on, for the run in the valley, one node for each axle. parent: the node it rolls with, if it is drawn inside one."""
    ring = [(-.80, -1.25), (.80, -1.25), (.80, .10), (.52, .62), (.52, 1.25), (-.52, 1.25), (-.52, .62), (-.80, .10)]; teal, size = '#2f9a93', .8
    with k.at(0, 0, .42 * size - .065 if ready else 0):
        k.slab(ring, .14, (0, 0, .20), (90, 0, 180), teal, b=0, m='wood'); k.slab([(x * .97, z * .98) for x, z in ring], .05, (0, 0, .27), (90, 0, 180), PLY, b=0, m='wood')
        for x, y in ((-.66, 1.10), (0, 1.12), (.66, 1.10), (-.68, .25), (.68, .25), (-.41, -.52), (.41, -.52), (-.41, -1.12), (.41, -1.12)): block(k, .19, .19, .50, (x, y, .28), (0, 0, x * 12), PLY, 'wood', leave=('bottom', 'top'))
        k.slab(ring, .09, (0, 0, .82), (90, 0, 180), PAPER, b=0, cut=[cutter('box', size=(.96, 1.5, .5), at=(0, .20, .82))], m='plain')
        for y in (-.85, .85): block(k, 1.96 if ready else 1.5, .16, .13, (0, y, .0), col='#a8683a', m='wood')
        with k.at(0, .30, .30):                             # a friend who believes in it
            fur, light = '#b9793f', '#e9c08a'; k.ball(.36, (0, 0, .34), k=(1, .85, 1.1), col=fur, n=2, m='cloth'); k.ball(.30, (0, -.05, .95), col=fur, n=2, m='cloth'); k.ball(.15, (0, -.30, .88), k=(1.1, .8, .8), col=light, n=1, m='cloth'); k.ball(.055, (0, -.42, .93), col=INK, n=1)
            for s in (-1, 1): k.ball(.13, (s * .23, 0, 1.19), k=(1, .5, 1), col=fur, n=1, m='cloth'); k.ball(.042, (s * .12, -.29, 1.02), col=INK, n=1); k.tube([(s * .30, -.02, .58), (s * .42, -.30, .60), (s * .25, -.58, .74)], .105, col=fur, m='cloth', n=6); k.tube([(s * .18, -.20, .12), (s * .24, -.72, .12)], .13, col=fur, m='cloth', n=6, round=False); k.ball(.13, (s * .24, -.75, .16), k=(.9, .5, 1.2), col=light, n=1, m='cloth')
            with (k.at(0, -.68, .78) if ready else loose(k, 'wheel', 0, -.68, .78, parent)), k.at(rx=62): k.tube([(.27 * math.cos(a), .27 * math.sin(a), 0) for a in (i * math.tau / 14 for i in range(14))], .024, col='signal', m='led', glow=1, n=4, round=False, closed=True); [glow(k, (0, 0, 0), (.27 * math.cos(math.radians(a)), .27 * math.sin(math.radians(a)), 0)) for a in (4, 176, 270)]
    if ready:
        for name, y in (('wheels_f', -.85), ('wheels_b', .85)):
            with loose(k, name, 0, y, .42 * size, parent):
                for x in (1, -1):
                    with k.at(x * .96, 0, 0, ry=x * 90, k=size): tire(k)
    else:                                                   # the wheels lie beside it, and a steel ruler, because everything gets measured
        with k.at(1.25, -.35, 0, rz=12): block(k, .30, 1.9, .05, col='silver', m='metal'); k.solid(-1.25, .35, 1.75, 2.6)
        for x, y, rz, lean in ((-1.18, .55, 6, 14), (-1.36, .20, -8, 20)):
            with k.at(x, y, 0, rz=rz), k.at(ry=lean), k.at(0, 0, .42, ry=90): tire(k)

def tire(k):
    """A pram wheel around the z axis. The cross on it shows that it turns."""
    k.lathe([(.13, -.05), (.40, -.08), (.42, 0), (.40, .08), (.13, .05)], col=INK, n=16, m='plain'); k.cyl(.28, .18, col='red', n=12, b=0, mid=True, m='metal'); k.cyl(.08, .26, col='silver', n=8, b=0, mid=True, m='metal'); [block(k, .52, .08, .02, (0, 0, .09), (0, 0, a), PAPER, 'plain') for a in (0, 90)]

def glow(k, a, b, r=.024, col='signal'): k.tube([a, b], r, col=col, m='led', glow=1, n=4, round=False)

def workshop(k):
    """A tree stump is the first workbench. Nobody is there, but the tools go on working."""
    k.lathe([(.78, 0), (.66, .16), (.62, .74), (.60, .78)], col='#7a5540', n=14, m='boards', smooth=30); k.cyl(.60, .04, (0, 0, .76), col='#efc995', n=14, b=0, m='wood'); [k.tube([(.5 * math.cos(math.radians(a)), .5 * math.sin(math.radians(a)), .28), (.95 * math.cos(math.radians(a)), .95 * math.sin(math.radians(a)), -.04)], [.17, .08], col='#7a5540', m='boards', n=5, round=False) for a in (60, 160, 270)]
    bar(k, (-.62, -.10, .88), (.05, -.02, .88), .085, '#5b6474', n=8); bar(k, (.05, -.02, .88), (.62, .30, .88), .085, '#5b6474', n=8); k.tube([(.05 + .10 * math.cos(a), -.02, .88 + .10 * math.sin(a)) for a in (i * math.tau / 8 for i in range(8))], .032, col='#ffb46a', m='led', glow=1, n=4, round=False, closed=True); k.spot('sparks', .05, -.04, .98); k.lamp(.05, -.25, 1.05, 4.5, 'signal', .8, .06, .8)
    for s, x, y, rz in ((-1, -.40, -.16, 30), (1, .36, .10, -30)):
        with k.at(x, y, .97, rz=rz): k.ball(.15, k=(.9, 1.25, .6), col='#ef9a3c', n=1, m='cloth'); k.tube([(0, .08, .02), (-s * .05, .42, .24)], [.12, .15], col='#ef9a3c', m='cloth', n=7, round=False); k.ball(.06, (s * .13, -.05, .02), k=(1, 1.6, .8), col='#ef9a3c', n=1, m='cloth')
    k.tube([(1.72, .30, -.2), (1.70, .30, 1.42)], .06, col=PLY, m='wood', n=6, round=False)
    with loose(k, 'mask', 1.70, .22, 1.62), k.at(rx=24):    # it nods while it works
        k.lathe([(.26, -.38), (.33, -.10), (.34, .16), (.24, .34), (0, .40)], col='#3c4a66', n=14, gloss=.5, smooth=50); k.box(.42, .10, .22, (0, -.30, .02), col=INK, b=0, mid=True); k.box(.34, .04, .14, (0, -.36, .02), col='#59c08a', b=0, mid=True, m='led', glow=.45)
    with k.at(1.12, .10, 0, rz=-14): block(k, .72, .46, .56, (0, 0, .06), col='red', m='plain'); block(k, .60, .03, .22, (0, -.235, .30), col=INK, m='plain'); k.cyl(.07, .05, (-.15, -.26, .41), (90, 0, 0), 'silver', n=8, b=0); k.box(.12, .03, .07, (.14, -.262, .41), col='signal', b=0, mid=True, m='led', glow=1); k.tube([(-.2, 0, .6), (-.2, 0, .76), (.2, 0, .76), (.2, 0, .6)], .035, col=INK, n=5, round=False)
    k.tube([(.86, -.12, .20), (.72, -.62, .05), (.30, -.86, .05), (.20, -.72, .45), (.10, -.14, .98)], .04, col=INK, n=5); k.solid(0, 0, 1.3, h=1.1); k.solid(1.12, .10, .75, .5, h=1.0); k.solid(1.72, .30, .2, h=2.6)


def build():
    k = Kit('child'); rz = -3; spot = lambda u, v: (39.3 + u * math.cos(math.radians(rz)) - v * math.sin(math.radians(rz)), -27.4 + u * math.sin(math.radians(rz)) + v * math.cos(math.radians(rz)))       # a place beside the notebook
    with k.at(39.3, -27.4, 2.0, rz=rz): notebook(k); drawing(k); machine(k); cables(k)
    with down(k, *spot(-5.35, 1.9), rz - 28), k.at(k=1.25): desk_lamp(k)
    with down(k, 36.9, -35.5, -24): ink_bottle(k)
    puddle(k, 40.1, -36.9, -20, 3.5, 1.9)
    photo(k, 'car', 61.5, 1.0, 1.33, 'red'); photo(k, 'weld', 69, 1.1, 1.1, '#4f9d63', side=9)
    x, y, *_ = road_at(65.3, 5.6)
    with down(k, x, y, -45), k.at(k=1.3): workshop(k)                       # between the two photos
    with down(k, 26.8, -30.6, 6): fort(k)
    x, y, _, turn = road_at(27, -4.3)
    with down(k, x, y, turn + 72): blocks(k)
    with down(k, 38.9, -53.2, -64): luggage(k)
    for name, x, y, z, turn, s in (('plane1', 26.0, -34.0, 6.5, 40, 1.3), ('plane2', 34.0, -38.0, 8.8, 62, 1.4), ('plane3', 48.0, -32.0, 10.2, 25, 1.5)):                    # somebody in the fort is still folding
        with loose(k, name, x, y, z), k.at(rz=turn, rx=-8): dart(k, s)
    for name, x, y in (('tree_oak', 29.6, -26.2), ('tree_birch', 23.6, -30.0), ('tree_birch', 40.6, -55.2), ('flowers', 29.6, -42.6), ('flowers', 35.0, -39.9), ('flowers', 31.4, -36.6), ('flowers', 44.6, -36.4), ('flowers', 48.4, -31.6), ('flowers', 47.0, -46.6), ('flowers', 54.0, -39.6), ('flowers', 34.0, -53.4)): k.spot(name, x, y, float(ground(x, y)))
    x, y = 31.0, -27.7
    with k.at(x, y, float(ground(x, y)) + 3.4, rz=40, rx=38): dart(k, 1.4)                                     # this one did not make it past the oak
    peel(k, ground); k.save()


if __name__ == '__main__': build()
