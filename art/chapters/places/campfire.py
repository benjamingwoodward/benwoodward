"""The campfire: a cove under the cliff of the summit that nobody sees from the road. A fire, five seats that do not match, the open sea."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from place import *
K = Place('campfire'); FX, FY = -121.7, 53.2; Q = random.Random(4); WOOD = '#b7a58c'
def ramp(a, b, t): t = min(1, max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t)
# ---------------------------------------------------------------- the beach. By nature the sand falls two meters within three steps here, too steep to sit on: the wind has brought more of it
def beach(x, y):
    """How high the sand lies: it leaves the level of the track, gets lower toward the sea, and breaks off just before the water."""
    d = -119.2 - x; t = 2.05 - .085 * max(0, d) + .035 * math.sin(x * 1.9 + y * .7) * math.sin(y * 1.3 - x * .4) - (.60 * (d - 5.0) ** 1.18 if d > 5.0 else 0); g = ground(x, y)
    return g + (t - g) * ramp(45.6, 48.8, y) * ramp(62.4, 58.6, y) if t > g else g
def lie(x, y): return max(ground(x, y), beach(x, y))
STEP = .5; nx, ny = 20, 35; vx = [-128.2 + i * STEP for i in range(nx)]; vy = [45.2 + j * STEP for j in range(ny)]
hs = [[(beach(x, y) if beach(x, y) > ground(x, y) + .015 else ground(x, y) - .07) for x in vx] for y in vy]
cells = [(j, i) for j in range(ny - 1) for i in range(nx - 1) if max(hs[j + b][i + a] - ground(vx[i + a], vy[j + b]) for a in (0, 1) for b in (0, 1)) > 0]
K.mesh([(vx[i], vy[j], hs[j][i]) for j in range(ny) for i in range(nx)], [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j, i in cells], col='sand', smooth=180, keep=True)
K.floor(FX, FY + .2, 2.05 - .085 * (-119.2 - FX) - .02, 8.6, 5.2, rz=-90, slope=.085); K.soil('sand', FX + 1.5, FY, 8.5, soft=2.5)

# ---------------------------------------------------------------- how the things are made
def boulder(k, x, y, z, h, r, col='slate', seed=1, lean=0, n=20):
    """A rock with a blunt top: the hull around points on a column that gets thinner. z is its foot."""
    q = random.Random(seed); bm = bmesh.new(); turn = q.uniform(0, 6)
    for i in range(n):
        u = (i + .5) / n; a = turn + i * 2.39996; d = r * (1.12 - .22 * u - .42 * u ** 4) * q.uniform(.86, 1.12); bm.verts.new((x + math.cos(a) * d + lean * u, y + math.sin(a) * d * .85, z + h * min(1, u * 1.04 + q.uniform(-.03, .03))))
    for i in range(7): a = turn + i * .9; d = r * q.uniform(1.0, 1.2); bm.verts.new((x + math.cos(a) * d, y + math.sin(a) * d * .85, z))
    for i in range(3): bm.verts.new((x + lean + math.cos(turn + i * 2.1) * r * .42, y + math.sin(turn + i * 2.1) * r * .4, z + h * (1 + .03 * i)))
    bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(10), verts=bm.verts, edges=bm.edges)
    return k.add(k.object(bm, 0, 0, 0), col, m='stone', j=.03)
def crag(x, y, z, h, r, seed, col='slate', lean=0):
    """One tall rock and two that lean on it."""
    q = random.Random(seed); boulder(K, x, y, z, h, r, col, seed, lean); a = q.uniform(0, 6.28); K.solid(x, y, r * 1.25, h=h, z=z)
    for i in range(2): boulder(K, x + math.cos(a + i * 2.2) * r * .85, y + math.sin(a + i * 2.2) * r * .8, z, h * (.62 - .22 * i), r * (.75 - .12 * i), col, seed + 7 + i, 0, 15)
def strip(path, x0, x1, col, t=.025, m='cloth'):
    """A band of cloth that follows a path of (y, z) points, from x0 to x1."""
    n = len(path); K.mesh([(x, y, z) for y, z in path for x in (x0, x1)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n - 1)], col=col, smooth=180, m=m, mods=[thicken(t)])
def curve(points, k=4): return [(p.y, p.z) for p in ease([Vector((0, *p)) for p in points], k=k)]
def board_chair(tint, dark):
    """A low chair with wide arms, sawn from boards by somebody who owns a jigsaw. It looks toward -y."""
    for s in (1, -1):
        K.box(.13, .86, .05, at=(s * .40, -.02, .57), col=tint, b=.015); K.box(.07, .12, .58, at=(s * .37, -.36, 0), col=dark, b=0); K.box(.06, 1.12, .13, at=(s * .31, .14, .17), rot=(-13, 0, 0), col=dark, b=0); K.box(.06, .10, .56, at=(s * .39, .34, .02), col=dark, b=0)
    for i in range(5): K.box(.62, .135, .035, at=(0, -.36 + i * .15, .375 - i * .036), rot=(-13, 0, 0), col=tint, b=0)
    for i in range(5):                                             # the back: five boards like the fingers of a hand
        u = i - 2; h = 1.0 - .055 * u * u
        with K.at(u * .125, .30, .20, rx=-22, ry=u * 2.6): K.slab([(-.056, 0), (.056, 0), (.056, h - .05), (.03, h), (-.03, h), (-.056, h - .05)], .035, col=tint if i % 2 else '#94b6c2', b=0)
    K.box(.66, .045, .09, at=(0, .475, .56), rot=(-22, 0, 0), col=dark, b=0); K.box(.60, .045, .08, at=(0, .615, .92), rot=(-22, 0, 0), col=dark, b=0)
def deck_chair():
    """Two frames that cross, and a length of striped cloth between them."""
    for s in (1, -1): K.tube([(s * .36, .62, 1.12), (s * .36, -.60, .04)], .032, col='pine', n=6, round=False); K.tube([(s * .31, -.52, .50), (s * .31, .46, .03)], .030, col='pine', n=6, round=False)
    for x, y, z in ((.40, .62, 1.12), (.35, -.52, .50), (.35, .46, .05), (.40, -.60, .06)): K.tube([(-x, y, z), (x, y, z)], .03, col='oak', n=6, round=False)
    path = curve([(.62, 1.12), (.40, .74), (.12, .36), (-.14, .24), (-.36, .34), (-.52, .50)]); w = .60 / 5
    for i in range(5): strip(path, -.30 + i * w, -.30 + (i + 1) * w, '#efe4cd' if i % 2 == 0 else '#c98149')
def stool():
    for s in (1, -1):
        for t in (1, -1): K.tube([(s * .27, t * .22, .02), (-s * .27, t * .22, .50)], .026, col='pine', n=6, round=False)
        K.tube([(s * .27, -.28, .50), (s * .27, .28, .50)], .026, col='pine', n=6, round=False)
    n = 6; K.mesh([(-.27 + .54 * i / n, y, .50 - .10 * math.sin(math.pi * i / n)) for i in range(n + 1) for y in (-.25, .25)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)], col='#a8443a', smooth=180, m='cloth', mods=[thicken(.025)])
def crate():
    """A crate from the harbor. Somebody has carried it all the way down here."""
    K.box(.80, .52, .44, at=(0, 0, .02), col='#a87a45', b=0)
    for z in (.03, .19, .35):
        for s in (1, -1): K.box(.92, .035, .125, at=(0, s * .29, z), col='#cf9f5e', b=0); K.box(.035, .58, .125, at=(s * .445, 0, z), col='#c69353', b=0)
    for i in range(4): K.box(.92, .145, .035, at=(0, -.225 + i * .15, .48), col='#d9ab69' if i % 2 else '#cfa05f', b=0)
    for s in (1, -1): K.tube([(s * .47, -.13, .36), (s * .52, 0, .26), (s * .47, .13, .36)], .018, col='#e8dbbd', n=5)
def mug(x, y, z, col, turn=0):
    with K.at(x, y, z, turn): K.lathe([(0, 0), (.072, 0), (.080, .02), (.082, .165), (.068, .165), (.066, .05), (0, .05)], col=col, n=12); K.tube([(.075, 0, .135), (.135, 0, .125), (.135, 0, .06), (.075, 0, .045)], .013, col=col, n=5)
def tuft(x, y, k=1, n=11):
    """Beach grass: long dry blades that all lean a little toward the land."""
    V, F = [], []; z = lie(x, y) - .03
    for i in range(n):
        a, r, h, lean = Q.uniform(0, 6.28), Q.uniform(0, .16) * k, Q.uniform(.45, .95) * k, Q.uniform(.10, .42) * k; bx, by = x + math.cos(a) * r, y + math.sin(a) * r; ox, oy = math.cos(a) * lean + .16 * k, math.sin(a) * lean + .06 * k; w = .022 * k; c, s = -math.sin(a) * w, math.cos(a) * w; j = len(V)
        V += [(bx - c, by - s, z), (bx + c, by + s, z), (bx + ox * .4 + c * .8, by + oy * .4 + s * .8, z + h * .62), (bx + ox * .4 - c * .8, by + oy * .4 - s * .8, z + h * .62), (bx + ox, by + oy, z + h)]; F += [(j, j + 1, j + 2, j + 3), (j + 3, j + 2, j + 4)]
    K.mesh(V, F, col=Q.choice(('#b9a765', '#a59c58', '#c6b06e')), smooth=0, m='leaf', mods=[thicken(.006)])
def limb(points, r0, r1, col=WOOD, n=7):
    P = [tuple(p) for p in ease([Vector(p) for p in points], k=4)]; K.tube(P, [r0 + (r1 - r0) * i / (len(P) - 1) for i in range(len(P))], col=col, n=n, round=False, m='wood')
def rowboat(L=3.7, W=1.42):
    """A small boat for two, its paint mostly gone. The bow looks toward +y."""
    N, M = 11, 9; half = lambda t: W / 2 * (.66 + .34 * math.sin(math.pi * min(1, t * 1.25 + .12))) * (1 - ramp(.52, 1.0, t) ** 1.6) + .012; keel = lambda t: .30 * ramp(.72, 1, t) ** 1.5 + .02; rail = lambda t: .44 + .22 * max(0, .45 - t) ** 1.2 * 2 + .62 * max(0, t - .4) ** 1.7
    def shell(grow, drop, top):
        V = []
        for i in range(N):
            t = i / (N - 1); w, a, b = max(.01, half(t) - grow), keel(t) + drop, rail(t) - top
            for j in range(M): u = 2 * j / (M - 1) - 1; V.append((w * math.copysign(abs(u) ** .72, u), -L / 2 + L * t, a + (b - a) * abs(u) ** 2.3))
        F = [(i * M + j, i * M + j + 1, (i + 1) * M + j + 1, (i + 1) * M + j) for i in range(N - 1) for j in range(M - 1)]; return V, F, list(range(M))
    V, F, S = shell(0, 0, 0); K.mesh(V, F + [S], col='#6f9a9a', smooth=50, m='boards', mods=[thicken(.03)]); V, F, S = shell(.035, .035, -.004); K.mesh(V, F + [S], col='#c29a6a', smooth=50, m='wood', mods=[thicken(.012)])
    for s in (1, -1): K.tube([(s * half(i / 10), -L / 2 + L * i / 10, rail(i / 10) + .01) for i in range(11)], .034, col='#efe4cd', n=6, round=False)
    K.box(W * .86, .05, .52, at=(0, -L / 2 + .02, .05), col='#5f8888', b=0)
    for t, w in ((.20, .88), (.50, .92), (.76, .60)): K.box(half(t) * 2 * w, .24, .045, at=(0, -L / 2 + L * t, .40), col='#d3ad78', b=0)
    K.tube([(0, .62, .1), (0, .56, 3.1)], .036, col='pine', n=6, round=False); K.tube([(0, .56, 1.02), (0, -1.55, 1.18)], .03, col='pine', n=6, round=False); K.tube([(0, .50, 1.13), (.02, -.3, 1.24), (0, -1.45, 1.27)], .075, col='#eadfc6', n=7, round=False); K.tube([(0, .56, 3.05), (0, 1.80, .82)], .010, col='#d9cdb4', n=3, round=False)      # a mast, and its sail rolled up on the boom
    for s, a in ((1, 4), (-1, -7)):                                # the oars lie across the benches
        with K.at(s * .16, .15, .475, a): K.tube([(0, -1.55, 0), (0, .95, .03)], .026, col='pine', n=6, round=False); K.slab([(-.03, -.32), (.03, -.32), (.075, -.10), (.075, .28), (-.075, .28), (-.075, -.10)], .03, at=(0, 1.25, .04), rot=(-90, 0, 0), col='#e4c48f', b=0)

# ---------------------------------------------------------------- the fire: a ring of stones, logs that lean on each other, embers. The flames are painted by the engine (look/air/fire.js) at the three spots, its smoke too
Z = lie(FX, FY)
with K.at(FX, FY, Z):
    for i in range(11):
        a = i * math.tau / 11 + .1; r = .23 + .05 * ((i * 7) % 4) / 3; K.rock(r, at=(math.cos(a) * .98, math.sin(a) * .98, r * .42), k=(1.12, 1, .82), col=('stone', 'stone2', '#9a8f84')[i % 3], n=10, b=0, seed=i + 2)
    K.cyl(.86, .10, at=(0, 0, -.03), col='#5f534b', n=14, b=0, r2=.7); K.solid(0, 0, 2.3, h=1)
    for i in range(6): a = i * math.tau / 6 + .3; K.tube([(math.cos(a) * .80, math.sin(a) * .80, .09), (math.cos(a) * .36, math.sin(a) * .36, .30), (math.cos(a + .6) * .07, math.sin(a + .6) * .07, .50 + .06 * (i % 3))], .070 + .014 * (i % 2), col='#33251c' if i % 2 else '#3d2c21', n=7, round=False)
    for i in range(13): a = i * 2.4; r = .14 + .045 * i; K.rock(.085, at=(math.cos(a) * r, math.sin(a) * r, .10), col='#ff9a3c' if i % 3 else '#ffc25a', n=7, b=0, seed=i, m='led', glow=.75)
    K.lamp(0, 0, 1.25, r=12, p=1.7, size=.4, halo=1.5, color='candle'); K.spot('fire', 0, 0, .16); K.spot('fire-left', -.24, .20, .20); K.spot('fire-right', .26, -.16, .18); K.spot('smoke-fire', 0, 0, 1.7)
    # what one sees of it from the pass and from home: pale strokes one above the other, from 11 to 33 m, never in the picture on the beach. Not before the mountains are done: it is the only thing that calls
    with K.part('smoke', 0, 0, 10):
        way = [(0, 0, 0), (.3, .1, 3), (-.1, .3, 6), (.2, .3, 9), (.9, .5, 12), (1.9, .8, 15), (3.1, 1.2, 18), (4.6, 1.6, 20.6), (6.2, 1.8, 22.8)]
        for i, (p, q) in enumerate(zip(way, way[1:])):
            r = .10 + .035 * i; l = math.dist(p, q)
            K.lathe([(0, 0), (r * .8, l * .1), (r, l * .4), (r * .9, l * .75), (0, l * .93)], at=p, rot=(0, math.degrees(math.atan2(q[0] - p[0], q[2] - p[2])), 0), col='snow', n=5, m='led', smooth=180)
    K.act('smoke', 'keys', when=672, keys=[{'t': 0, 'show': 0, 'k': .05}, {'t': .4, 'show': 1, 'k': .1}, {'t': 9, 'k': 1}])
    # a kettle that somebody has pushed to the edge of the heat
    with K.at(-.80, -1.02, .20, 130): K.rock(.34, at=(0, 0, -.10), k=(1.2, 1, .55), col='stone2', n=10, b=0, seed=31); K.lathe([(0, .05), (.17, .05), (.205, .10), (.19, .25), (.12, .33), (.11, .345), (.03, .37), (.03, .41), (0, .41)], col='#4d7f8c', n=16, m='metal'); K.tube([(.17, 0, .17), (.27, 0, .24), (.31, 0, .33)], .028, col='#4d7f8c', n=6); K.tube([(-.13, 0, .31), (-.10, 0, .50), (.10, 0, .50), (.13, 0, .31)], .014, col='#d9cdb4', n=5)

# ---------------------------------------------------------------- five seats that do not match, all of them turned to the fire, and four mugs. On the side of the land the circle is open: there one comes in
@contextmanager
def seat(angle, far, turn=0, r=.9):
    a = math.radians(angle); x, y = FX + math.cos(a) * far, FY + math.sin(a) * far
    with K.at(x, y, lie(x, y) - .02, facing(x, y, FX, FY) + turn): K.solid(0, 0, r, h=1.0); yield
with seat(63, 2.55, 4): board_chair('#83a8b8', '#6389a0')                                            # the one that is free
with seat(254, 2.5, -8): deck_chair()
with seat(203, 2.5, 6): crate(); mug(.24, .02, .515, '#5b86a6', 40)
with seat(318, 2.4, 10): stool()
with seat(150, 2.75, 14, 0):                                         # a trunk that the sea has brought, with a blanket of wool over it
    K.solid(0, 0, 2.3, .7, h=.7); limb([(-1.25, .04, .27), (-.4, 0, .30), (.5, .02, .29), (1.2, -.05, .27)], .29, .245, n=11)
    for u, r in ((-1.262, .245), (1.212, .205)): K.cyl(r, .03, at=(u, .04 if u < 0 else -.05, .27), rot=(0, 90, 0), col='#dcc7a2', n=11, b=0, mid=True); K.cyl(r * .5, .034, at=(u, .04 if u < 0 else -.05, .27), rot=(0, 90, 0), col='#c4a980', n=9, b=0, mid=True)
    limb([(-.98, .12, .42), (-1.10, .24, .56), (-1.12, .30, .68)], .06, .04)
    half = [(math.sin(a) * .335, .295 + math.cos(a) * .335) for a in (math.radians(v) for v in range(-84, 85, 21))]; over = [(-.40, .02), (-.365, .12)] + half + [(.36, .16)]; w = 1.02 / 9
    for i in range(9): strip(over, -.80 + i * w, -.80 + (i + 1) * w, ('#a8443a', '#a8443a', '#e9dcc2', '#a8443a', '#c98149', '#a8443a', '#e9dcc2', '#a8443a', '#a8443a')[i], .02)
    with K.part('blanket', -.30, .36, .17):                         # its corner, which the wind lifts after a while
        for i in range(9): strip([(0, 0), (.035, -.07), (.05, -.14)], -.50 + i * w, -.50 + (i + 1) * w, ('#a8443a', '#a8443a', '#e9dcc2', '#a8443a', '#c98149', '#a8443a', '#e9dcc2', '#a8443a', '#a8443a')[i], .02)
        for i in range(12): K.box(.012, .012, .07, at=(-.47 + i * .087, .055, -.21), col='#e9dcc2', b=0)
    K.act('blanket', 'free', reach=40); mug(.52, 0, .545, '#d0a13e', 200)
# a flat stone beside the free chair: a sheet of graph paper under a pebble, and one more mug. Another one stands on the ring of stones
x, y = FX + 1.95 * math.cos(math.radians(93)), FY + 2.35 * math.sin(math.radians(93))
with K.at(x, y, lie(x, y) - .02, 14):
    K.cyl(.46, .27, col='#a79c8f', n=9, b=.03, m='stone', r2=.42); K.solid(0, 0, .9, h=.5)
    with K.at(-.05, .06, .285, 12):
        K.box(.46, .35, .012, col='#f6f1e2', b=0)
        for i in range(1, 6): K.box(.006, .35, .004, at=(-.23 + i * .0767, 0, .012), col='#9fc0c9', b=0)
        for i in range(1, 5): K.box(.46, .006, .004, at=(0, -.175 + i * .07, .012), col='#9fc0c9', b=0)
        K.tube([(-.15, -.07, .02), (-.05, .02, .02), (.04, -.01, .02), (.15, .09, .02)], .008, col='#3f6f86', n=4); K.rock(.055, at=(.16, -.09, .045), col='slate', n=9, b=0, seed=6)
    mug(.22, -.27, .27, '#efe6d2', 250)
mug(FX + math.cos(5.35) * 1.42, FY + math.sin(5.35) * 1.42, lie(FX + .85, FY - 1.14) - .01, '#cf8f7c', 100)

# ---------------------------------------------------------------- around it: a small boat, driftwood, grass, stones, split wood at the foot of the cliff
# A small boat lies at anchor out there, where the sun goes down, and moves a little
with K.part('rowboat', -139.3, 46.8, -.16, -138): rowboat()
K.act('rowboat', 'swing', axis=(0, 1, 0), by=3.2, seconds=4.7); K.solid(-139.3, 46.8, 1.6, 3.4, h=1)
with K.at(-122.7, 47.9, lie(-122.7, 47.9) - .05, 172):               # the root of a tree that has been at sea for years
    K.solid(0, 0, 3.8, .7, h=.8); limb([(-2.0, .05, .16), (-.9, .16, .30), (.4, 0, .34), (1.55, -.08, .42)], .16, .30, n=9)
    for p, r in (([(1.5, -.05, .42), (1.95, .12, .80), (2.05, .32, 1.24)], .13), ([(1.55, -.1, .42), (2.10, -.34, .66), (2.38, -.62, .98)], .12), ([(1.5, 0, .36), (2.05, .34, .36), (2.42, .66, .22)], .12), ([(1.5, -.1, .34), (2.0, -.30, .14), (2.30, -.66, .05)], .10), ([(-.7, .16, .30), (-.95, .42, .70), (-1.35, .50, 1.02)], .085), ([(.35, 0, .36), (.20, -.26, .74), (.32, -.42, 1.12)], .075)): limb(p, r, .028)
for x, y, l, t in ((-122.4, 59.6, 2.6, 164), (-120.0, 59.9, 2.0, 30)):
    with K.at(x, y, lie(x, y) - .02, t): limb([(-l / 2, 0, .08), (0, .14, .16), (l / 2, -.08, .10)], .13, .07); K.solid(0, 0, l, .4, h=.4)
with K.at(-112.6, 58.2, 2.05, 80):
    K.solid(0, .2, 2.4, .7, h=1.2)
    for j in range(5):
        for i in range(9 - j % 2): K.cyl(.12, .55, at=(-1.05 + i * .25 + (j % 2) * .12, .25, .13 + j * .21), rot=(90, 0, 0), col=('#e6bd84', '#d9ab6f', 'bark')[(i * 2 + j) % 3], n=7, b=0)
for x, y, k in ((-123.6, 60.9, 1.0), (-122.9, 59.3, .8), (-119.2, 47.0, 1.1), (-120.1, 46.6, .9), (-122.3, 47.3, .8), (-115.0, 47.4, 1.0), (-114.0, 55.6, .9), (-113.6, 57.0, 1.1), (-111.9, 60.3, 1.0), (-115.7, 63.2, .9), (-116.6, 62.3, 1.1), (-109.9, 66.8, 1.0), (-114.9, 67.4, .9), (-109.1, 71.6, 1.1), (-114.4, 73.2, .8)): tuft(x, y, k)
for i, (x, y, r) in enumerate(((-125.9, 49.0, .50), (-126.5, 52.6, .62), (-126.2, 47.2, .8), (-126.9, 55.6, .45), (-122.7, 62.9, .5), (-113.4, 57.0, .55), (-118.9, 46.9, .5), (-121.1, 46.4, .42), (-114.6, 48.6, .5), (-126.2, 60.6, .7))): K.rock(r, at=(x, y, max(lie(x, y), -.25) + r * .12), k=(1.2, 1, .7), col='stone2' if i % 2 else '#8f8a80', n=12, b=0, seed=i + 3)
for x, y, r in ((-123.9, 58.9, .52), (-121.1, 60.3, .46), (-125.2, 56.9, .48)): K.rock(r, at=(x, y, lie(x, y) + r * .2), k=(1.25, 1, .75), col='stone2', n=12, b=0, seed=int(-x * 10)); K.solid(x, y, r * 2, h=.8)
for i in range(16): x, y = Q.uniform(-125.2, -119.4), Q.uniform(48.0, 58.6); r = Q.uniform(.05, .11); K.rock(r, at=(x, y, lie(x, y) + r * .2), k=(1.2, 1, .6), col=Q.choice(('stone', 'stone2', '#c7b7a1')), n=7, b=0, seed=i + 60)      # pebbles
# the rocks that close the cove: one narrows the way in, others stand in the water at both ends
crag(-109.7, 62.6, 0, 13, 2.8, 3); crag(-118.6, 64.6, -1.6, 7.6, 2.0, 5, 'stone2'); crag(-122.4, 63.4, -2, 4.6, 1.5, 6)
crag(-129.9, 45.2, -2.4, 5.4, 1.9, 21, lean=.3); crag(-119.4, 40.4, -.5, 8.6, 2.5, 9); crag(-124.4, 38.0, -2.2, 6.4, 1.9, 11, 'stone2'); crag(-128.6, 34.4, -3.4, 8.2, 1.7, 13); crag(-130.6, 63.5, -3, 4.8, 1.2, 15, 'stone2')
for x, y, k in ((-108.4, 63.5, .9), (-106.8, 66.4, .8), (-117.6, 41.6, .7), (-113.4, 35.4, .8), (-109.4, 60.2, .7)): K.tree("pine", x, y, k, z=ground(x, y) - .9)
# the way there: pines on the side of the water hide its beginning from the road, then grass and stones along the sand
for x, y in ((-85.7, 104.0), (-88.7, 102.7), (-91.5, 101.4), (-94.5, 100.0)): K.tree('pine', x, y, .95)
for x, y in ((-109.8, 84), (-108.6, 78), (-107.6, 72.5), (-118.6, 76), (-116.8, 88)): K.tree('bush', x, y, .8)
K.save()
