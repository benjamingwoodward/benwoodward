"""The valley between the town and the childhood meadow. The snow of the town melts into a brook, the brook fills a pond, an old orchard is in
blossom, and a soapbox track runs through it: down a tall ramp below the rock, around the pond in one big curve and on to the road.

    python places/valley.py            writes build/valley.npz
    python places/valley.py ground     writes plots/valley.json, the beds of the track and of the water. island.py and ground.py come after that

The track is one line. The ground, the boards, the bales, the flags and the run of the car all follow it.
"""
import json, os, sys; PLACES = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.dirname(PLACES), PLACES]
from sculpt import *
import island
from island import ground

WOOD, PALE, HAY, RED, SUN, SEA, INK = '#b98552', '#e3bd86', '#e6b84f', '#cf4431', '#f0b545', '#2f9a93', '#2a2830'
SAND, WHITE = ('#fbe4b4', '#f8dba2', '#fdedc8'), '#fbf4e4'
BOARDS, DECK, PAINTS = (WOOD, PALE, '#c99660', '#a06c43'), (PALE, '#efcf9c', '#dcb079', '#f4dab0'), (RED, SEA, SUN, WHITE)         # new and old wood, new wood only, and what was painted before

# ---------- the track ----------
# x, y and height of its middle. It starts on the ramp and ends beside the road
LINE = [(13.4, -32.3, 8.4), (10.6, -32.4, 8.4), (6.4, -32.65, 6.35), (2.4, -32.8, 4.4), (-.6, -32.55, 3.9), (-3.2, -32.5, 3.74), (-6.0, -33.1, 3.55), (-9.0, -35.1, 3.3), (-10.2, -38.2, 3.08), (-8.3, -41.2, 2.9), (-4.6, -42.7, 2.74),
        (0, -42.1, 2.62), (4.5, -40.8, 2.52), (8.6, -40.15, 2.42), (11.7, -40.9, 2.32), (13.8, -42.8, 2.22), (15.6, -44.7, 2.13), (17.8, -45.75, 2.05), (19.6, -46.0, 2.01), (20.7, -46.05, 1.99)]
STEP, HALF, DOWN, FOOT, GOAL = .25, 1.4, 11.6, 12.0, (17.3, -45.6)            # HALF: half the width. DOWN: where the ramp has come down to the ground. FOOT: its last board. GOAL: the finish
TRACK, _ = island.spline(LINE, STEP); TRACK[:, 2] = island.blur(TRACK[:, 2], 5); LONG = (len(TRACK) - 1) * STEP
_d = np.gradient(TRACK[:, :2], axis=0); TURN = np.unwrap(np.arctan2(_d[:, 1], _d[:, 0])); BEND = island.blur(np.gradient(TURN) / STEP, 6)        # BEND: 1 / radius, positive to the left
FINISH = STEP * int(np.argmin(np.hypot(*(TRACK[:, :2] - GOAL).T)))

def way(s, side=0, up=0):
    """A point of the track, s meters from its beginning: x, y, z and the turn (degrees) that makes +y point along it. side: meters to the left."""
    i = np.clip(s / STEP, 0, len(TRACK) - 1.001); j = int(i); f = i - j; x, y, z = TRACK[j] * (1 - f) + TRACK[j + 1] * f; a = TURN[j] * (1 - f) + TURN[j + 1] * f
    return x - math.sin(a) * side, y + math.cos(a) * side, z + up, math.degrees(a) - 90
def on(s, side=0, up=0): return Vector(way(s, side, up)[:3])

# ---------- the water ----------
POND, POND_AT = 2.30, (-4.4, -38.2)
SHORE = [(-8.3, -36.9), (-8.2, -38.7), (-6.7, -40.4), (-4.0, -40.8), (-1.1, -40.1), (.4, -38.4), (-.5, -36.7), (-3.0, -35.8), (-6.2, -35.8)]
BROOK = [(-14.8, -27.8), (-13.9, -30.0), (-13.4, -32.0), (-12.4, -34.0), (-10.8, -35.6), (-9.2, -36.6), (-7.6, -37.3), (-6.4, -37.9)]

OVER = STEP * min(range(int(DOWN / STEP) + 40, len(TRACK)), key=lambda i: min(math.hypot(TRACK[i][0] - x, TRACK[i][1] - y) for x, y in island.spline(BROOK, .5)[0][:, :2]))     # where the brook goes under the track

SNOW = [(-15.2, -30.4, 1.9, .34), (-12.2, -31.5, 1.2, .26), (-14.7, -33.7, 1.5, .30), (-10.7, -33.7, .85, .20), (-12.6, -36.1, 1.15, .24), (-9.9, -34.3, .5, 0), (-13.3, -38.1, .8, .20)]       # x, y, radius, height: what is left of the winter

def brook():
    """The line of the brook with its level: always falling, a hand below the meadow, and nearly level with the pond when it goes under the track."""
    L, _ = island.spline(BROOK, .5); lie = np.interp(L[:, 1], [-37.6, -35.6, -34, -32, -30, -27.8], [POND + .02, POND + .12, 2.72, 3.12, 3.55, 4.1]); return np.c_[L, np.minimum.accumulate(lie)]

def bed():
    """Pads and surfaces for the ground: the track is level from side to side and lies a hand above it, without grass below it, and water lies lower than its banks."""
    pads, r = [], lambda *v: [round(float(q), 2) for q in v]; ways = [dict(kind='snow', at=[x, y], r=round(w * 1.15, 2), soft=.35) for x, y, w, *_ in SNOW]
    for s in np.arange(DOWN - 1.2, LONG + .1, 1.0):
        x, y, z, a = way(s); pads.append(dict(at=r(x, y), rz=round(a, 1), w=2 * HALF + .9, d=1.3, h=round(z - .20, 2), soft=1.8))
        if s > FOOT + 1: ways.append(dict(kind='sand', at=r(x, y), r=HALF + .1, soft=.3))
    for x, y, w, d, rz in ((-6.3, -38.0, 2.6, 2.6, 0), (-4.3, -38.3, 2.6, 3.8, 0), (-1.9, -38.3, 2.8, 2.6, 0)): pads.append(dict(at=[x, y], rz=rz, w=w, d=d, h=round(POND - .65, 2), soft=1.0))
    for x, y, z in brook()[1:-3:2]: pads.append(dict(at=r(x, y), w=.5, d=.5, h=round(z - .3, 2), soft=.9)); ways.append(dict(kind='rock', at=r(x, y), r=.6, soft=.4))
    return dict(pads=pads, surfaces=ways)

if 'ground' in sys.argv:
    out = sys.argv[-1] if sys.argv[-1].endswith('.json') else os.path.join(HERE, 'plots', 'valley.json')
    with open(out, 'w') as f: json.dump(bed(), f, separators=(',', ':'))
    print(f'{LONG:.0f} m of track, finish at {FINISH:.0f} m, {len(bed()["pads"])} pads'); sys.exit()

from child import soapbox
k = Kit('valley')


# ---------- helpers ----------
def low(x, y): return float(ground(x, y))

def flat(faces, col, m='wood', both=False, **kw):
    """Separate flat faces, each a list of corners that run counterclockwise seen from outside. both: they show from behind too."""
    V, F = [], []
    for f in [list(f) for f in faces] + ([list(f)[::-1] for f in faces] if both else []): F.append(range(len(V), len(V) + len(f))); V += f
    k.mesh(V, F, col=col, m=m, keep=True, smooth=0, **kw)

def beam(a, b, w, h=None, col=WOOD, m='wood', up=(0, 0, 1)):
    """A square timber from a to b."""
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); s = d.cross(Vector(up)); s = (s if s.length > .01 else Vector((1, 0, 0))).normalized(); t = s.cross(d) * (h or w) / 2; s = s * w / 2
    A, B = ([p - s - t, p + s - t, p + s + t, p - s + t] for p in (a, b)); flat([[A[i], B[i], B[(i + 1) % 4], A[(i + 1) % 4]] for i in range(4)] + [A, B[::-1]], col, m)

def strip(P, w, h, col=WOOD, m='wood'):
    """One long timber that follows the points, for clean lines from end to end."""
    P = [Vector(p) for p in P]; n = len(P); V = []
    for i, p in enumerate(P): d = P[min(i + 1, n - 1)] - P[max(i - 1, 0)]; s = Vector((d.y, -d.x, 0)).normalized() * w / 2; t = Vector((0, 0, h / 2)); V += [p - s - t, p + s - t, p + s + t, p - s + t]
    k.mesh(V, [(4 * i + j, 4 * i + 4 + j, 4 * i + 4 + (j + 1) % 4, 4 * i + (j + 1) % 4) for i in range(n - 1) for j in range(4)] + [(0, 1, 2, 3), (4 * n - 1, 4 * n - 2, 4 * n - 3, 4 * n - 4)], col=col, m=m, smooth=38)

def pennant(at, w, h, col, a=0):
    """A flag that the wind holds out."""
    x, y, z = at; c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); flat([[(x, y, z), (x, y, z - h), (x + c * w * .5, y + s * w * .5 + .08, z - h * .62), (x + c * w, y + s * w, z - h * .5), (x + c * w * .5, y + s * w * .5 + .08, z - h * .18)]], col, 'cloth', both=True)

def checks(n, rows, size, col=('white', INK)):
    """Squares like on a flag, in the x-z plane around x = 0, seen from both sides."""
    for tone in (0, 1): flat([[((i + u - n / 2) * size, 0, (j + v) * size) for u, v in ((0, 0), (1, 0), (1, 1), (0, 1))] for i in range(n) for j in range(rows) if (i + j) % 2 == tone], col[tone], 'plain', both=True)


# ---------- the start: scaffolding and boards ----------
OUT, LEGS = HALF + .33, (0, 2.8, 5.0, 7.1, 9.2)      # the outer side of the kerbs, and where the ramp has legs
def flanks():
    """White boards along both sides of the ramp, so that the line of the kerbs goes on up to the roof, and a floor that holds them together. All of it and the legs share their corners:
    from the air only big bodies are drawn with lines, and single boards are not (bodies.js). Returns the lower outer corner of the boards at s, on the left (1) or on the right (-1)."""
    S = (0, 1.4, 2.8, 3.6, 5.0, 7.1, 9.2, 10.3, DOWN - .4); q = random.Random(3); tops = {side: [.14 + q.uniform(-.03, .06) for _ in S] for side in (1, -1)}; corner = lambda s, side: on(s, side * OUT, -.26)
    for side in (1, -1):
        ring = lambda i: [corner(S[i], side), on(S[i], side * (HALF - .01), -.26), on(S[i], side * (HALF - .01), tops[side][i]), on(S[i], side * OUT, tops[side][i])]
        for i, (a, b) in enumerate(((0, 2), (2, 4), (4, 5), (5, 6), (6, 8))):
            V = [p for j in range(a, b + 1) for p in ring(j)]; F = [(4 * j + e, 4 * j + 4 + e, 4 * j + 4 + (e + 1) % 4, 4 * j + (e + 1) % 4) for j in range(b - a) for e in (1, 2, 3)]         # its underside belongs to the floor
            k.mesh(V, [f[::side] for f in F] + ([(0, 1, 2, 3)[::side]] if not i else []), col=(PALE if (i, side) == (2, 1) else (WHITE, '#f1e4ca', '#fffaf0')[(i + side) % 3]), m='wood', smooth=38, keep=True)       # one of them is new and was never painted
    row = lambda s: [on(s, side * w, -.26) for side, w in ((1, OUT), (1, HALF - .01), (-1, HALF - .01), (-1, OUT))]
    for i, (a, b) in enumerate(zip(S, S[1:])): A, B = row(a), row(b); k.mesh(A + B, [(e, e + 4, e + 5, e + 1) for e in range(3)], col=BOARDS[i % 4], m='boards', smooth=0, keep=True)
    flat([[on(0, HALF - .01, -.26), on(0, .01 - HALF, -.26), on(0, .01 - HALF), on(0, HALF - .01)]], WOOD)
    return corner

def tower():
    """High enough to be a little afraid, and built from whatever lay around: no two boards are alike. The platform has a roof, so that the car waits in the dry."""
    q = random.Random(11); s = -.05
    while s < FOOT - .01:                              # the deck
        e = s + q.uniform(.36, .74); e = FOOT if FOOT - e < .3 else e; skew = q.uniform(-.05, .05); w = HALF + .04
        flat([[on(s + .015, -w), on(e - .015 + skew, -w), on(e - .015 - skew, w), on(s + .015, w)]], q.choice(DECK) if q.random() < .84 else q.choice(PAINTS), 'boards'); s = e
    corner = flanks()
    for side in (1, -1):
        rail = (RED, RED, PALE) if side > 0 else ('white', WOOD, 'white')              # the red paint did not last
        feet = []
        for i, col in enumerate(rail): a, b = ((.0, 3.4), (3.0, 6.4), (6.0, 9.5))[i]; strip([on(s, side * (HALF + .23), .74 + .05 * (i % 2)) for s in np.linspace(a, b, 4)], .08, .19, col)
        for i, s in enumerate(LEGS):                   # each leg begins at a corner of the side boards, and a post stands on them
            w = q.uniform(.17, .22); top = [corner(s, side), on(s + w, side * OUT, -.26), on(s + w, side * (OUT - w), -.26), on(s, side * (OUT - w), -.26)]; m = sum(top, Vector()) / 4; g = Vector((m.x + q.uniform(-.12, .12), m.y + side * .10, low(m.x, m.y)))
            foot = [p + g - m - Vector((0, 0, p.z - m.z + .3)) for p in top]; col = BOARDS[(i * 3 + side) % 4]; k.mesh(top + foot, [(j, (j + 1) % 4, (j + 1) % 4 + 4, j + 4)[::side] for j in range(4)], col=col, m='wood', smooth=0, keep=True)
            p = on(s + w / 2, side * (HALF + .23)); beam(p, p + Vector((0, 0, 2.58 if i < 2 else q.uniform(.82, 1.12))), .16, col=col); feet.append((g, p))
        for i, ((a, b), (c, d)) in enumerate(zip(feet, feet[1:])):                       # crossed timbers between the posts, some of them too long
            if (d - c).z < .9: continue
            for (u, v), more in (((a.lerp(b, .08), d.lerp(c, .12)), .04), ((b.lerp(a, .16), c.lerp(d, .06)), (.16, .02, .10)[i % 3])): w = (v - u) * more; beam(u - w, v + w, q.uniform(.09, .13), .16, BOARDS[int(q.random() * 4)] if (i, side) != (1, 1) else SEA)
    for i, s in enumerate(LEGS[:-1]):                  # and across, one of them is crooked
        a, b = (on(s + .1, side * (HALF + .23)) for side in (1, -1)); c, d = (Vector((p.x, p.y, low(p.x, p.y) + .25)) for p in (a, b)); beam(c, b - Vector((0, 0, .25 + .7 * (i == 1))), .12, col=BOARDS[i]); beam(d, a - Vector((0, 0, .25)), .12, col=BOARDS[(i + 2) % 4])
    x, y, z, a = way(1.35)
    with k.at(x, y, z + 2.62, rz=a): roof(2.15, 1.75, .95)
    d = (on(0) - on(1)).normalized(); g = low(on(0).x + d.x * 1.3, on(0).y + d.y * 1.3)               # the ladder at its back, the only way up
    for u in (-.34, .34): p = on(0, u); beam((p.x + d.x * 1.3, p.y + d.y * 1.3, g - .1), (p.x + d.x * .06, p.y + d.y * .06, p.z + .85), .10, col=PALE)
    for i in range(1, 11): t = i / 11; beam(*[(p.x + d.x * (1.3 - 1.24 * t), p.y + d.y * (1.3 - 1.24 * t), g + (p.z + .85 - g) * t) for p in (on(0, .42), on(0, -.42))], .08, col=WOOD)
    x, y, _, a = way(5.2)
    with k.at(x, y, low(x, y), rz=a): k.solid(0, 0, 3.5, 11.2, h=8)

def roof(w, d, h, n=6):
    """Two slopes of striped cloth, and a flag on each end of the ridge. w, d: half its width and half its length."""
    for tone, col in ((0, 'white'), (1, SUN)):
        F = []
        for i in range(tone, n, 2):
            u, v = -d + 2 * d * i / n, -d + 2 * d * (i + 1) / n
            for q in (1, -1): F += [[(q * w, u, 0), (q * w, v, 0), (0, v, h), (0, u, h)][::q], [(q * w, u, 0), (q * w, u, -.32), (q * w, v, -.32), (q * w, v, 0)][::q]]
        flat(F, col, 'cloth', both=True)
    for q in (1, -1): flat([[(-w, q * d, 0), (w, q * d, 0), (0, q * d, h)]], 'white', 'cloth', both=True); beam((0, q * d, h - .2), (0, q * d, h + 1.5), .07, up=(0, 1, 0)); pennant((0, q * d, h + 1.45), 1.1, .6, RED)


# ---------- along the track ----------
def ribbon():
    """The way itself, pale and flat. Seen from the air this is the figure on the lawn. It is laid in long pieces, so that every brush stroke follows the curve."""
    q = random.Random(5)
    for lane in (0, 1):
        s = FOOT
        while s < LONG - .3:
            e = min(s + (1.5 if lane and s == FOOT else q.uniform(2.5, 3.2)), LONG); e = LONG if LONG - e < 1.2 else e; S = np.linspace(s, e, 4); l, r = ((HALF, 0), (0, -HALF))[lane]
            k.mesh([on(t, w) for t in S for w in (r, l)], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(3)], col=q.choice(SAND), m='plaster', smooth=180, keep=True); s = e
    for s in np.arange(FOOT + 1, LONG, 2.0): x, y, z, a = way(s); k.floor(x, y, z, 2 * HALF, 2.3, a, way(s + .5)[2] - way(s - .5)[2]); k.meta['floors'][-1]['kind'] = 'dirt'      # whoever wants to can drive on it

def curbs():
    """White planks on both sides, wide enough to draw the line that one sees from the air. Inside of the curves they are short, red and white, as on a real race track."""
    q = random.Random(7)
    for side in (1, -1):
        s, i = DOWN - .4, 0
        while s < LONG - .2:
            inside = BEND[int(s / STEP)] * side > .12; e = min(s + (1.05 if inside else q.uniform(1.7, 2.9)), LONG + .05); i += 1
            strip([on(t, side * (HALF + .16), -.06 + (0 if inside else q.uniform(-.02, .04))) for t in np.linspace(s, e - .03, 2 if inside else 3)], .34, .40, (RED, WHITE)[i % 2] if inside else (WHITE, '#f1e4ca', '#fffaf0')[i % 3])
            a, b = (on(t, side * (HALF + .30), -.18) for t in (s, e)); c, d = (Vector((p.x, p.y, low(p.x, p.y) - .1)) for p in (a, b))
            if side > 0 and max(a.z - c.z, b.z - d.z) > .25 and abs((s + e) / 2 - OVER) > 1: flat([[a, b, d, c]], '#a06c43')      # above the pond the ground falls away, and boards hold it
            s = e

def bank(s0, s1, side, high=1.0, seed=1):
    """The outside of a curve: old boards side by side, leaning outward. Some still wear the paint of what they were before. They stand on the ground, only the brook has to get through."""
    q = random.Random(seed); n = round((s1 - s0) / .46); lean = lambda t, h: on(t, side * (HALF + .47 + .42 * h), h)
    def foot(t): p = lean(t, 0); return lean(t, -.05 if abs(t - OVER) < .8 else min(low(p.x, p.y) - .1 - p.z, -.05))
    for i in range(n):
        s, e = s0 + (s1 - s0) * (i + .04) / n, s0 + (s1 - s0) * (i + .96) / n; h = (high + q.uniform(-.07, .10)) * min(1, (i + 1) / 5, (n - i) / 5) ** .5; out = (on(s, 3 * side) - on(s, 0)).normalized() * .07
        f = [foot(s), foot(e), lean(e, h), lean(s, h)]; b = [p + out for p in f]; faces = [f, b[::-1], [f[3], f[2], b[2], b[3]]]
        flat([g[::side] for g in faces], q.choice(BOARDS) if q.random() < .8 else q.choice(PAINTS))
    for i in range(3, n - 2, 5): s = s0 + (s1 - s0) * i / n; p = on(s, side * (HALF + 1.06)); beam((p.x, p.y, low(p.x, p.y) - .1), on(s, side * (HALF + .84), high * .72), .11)      # what holds them up

def bale(x, y, z, a):
    """Pressed hay with two red strings."""
    with k.at(x, y, z, rz=a):
        k.box(1.05, .54, .48, col=HAY, m='wood', b=.07, seg=1)
        for u in (-.27, .27): k.box(.07, .57, .51, (u, 0, -.015), col=RED, m='cloth', b=0)

def bales(s, side, n, high=1, turned=0, seed=1):
    """A low wall of them along the track, its middle `side` meters to the left. turned: 90 when it stands across."""
    q = random.Random(seed); x, y, _, a = way(s, side); a += 90 + turned; c, d = math.cos(math.radians(a)), math.sin(math.radians(a))
    for h in range(high):
        for i in range(n - h): u = (i - (n - h - 1) / 2) * 1.09; px, py = (x + c * u, y + d * u) if turned else way(s + u, side)[:2]; bale(px, py, low(x, y) + .02 + .48 * h, (a if turned else way(s + u)[3] + 90) + q.uniform(-7, 7))
    with k.at(x, y, low(x, y), rz=a): k.solid(0, 0, 1.09 * n, .6, h=.5 * high)

def tires(s, side, *cols):
    """A pile of old tires, painted so that nobody can miss them."""
    x, y, _, a = way(s, side); z = low(x, y)
    for i, c in enumerate(cols):
        with k.at(x + .06 * math.sin(i * 5), y + .06 * math.cos(i * 5), z + .02 + .27 * i): k.lathe([(.24, .04), (.38, 0), (.50, .13), (.38, .27), (.24, .23)], col=c, n=12, m='plain', smooth=50)

def flags(s0, s1, n, side):
    """Small flags on poles, one color after the other."""
    for i, s in enumerate(np.linspace(s0, s1, n)): x, y, *_ = way(s, side); z = low(x, y); beam((x, y, z - .2), (x + .05, y, z + 1.9), .08, col=WHITE, up=(0, 1, 0)); pennant((x + .05, y, z + 1.86), .85, .52, (RED, SUN, SEA)[i % 3], a=20)

def finish():
    """The banner is as wide as the track, and everybody who comes through has won."""
    x, y, z, a = way(FINISH); w, h = HALF + .55, 3.15; size = w / 5
    with k.at(x, y, z, rz=a):
        for q in (1, -1):
            for i in range(5): k.cyl(.15, h / 5 + .02, (q * w, 0, i * h / 5), col=(RED, 'white')[i % 2], m='wood', n=8, b=0)
            beam((q * w, 0, h), (q * w, 0, h + 1.0), .09, up=(0, 1, 0)); pennant((q * w, 0, h + .98), .8, .5, SUN if q > 0 else SEA); k.solid(q * w, 0, .4, h=3)
        with k.at(0, 0, h - 1.1): checks(10, 2, size)
        for up in (-.06, 2 * size + .06): beam((-w - .1, 0, h - 1.1 + up), (w + .1, 0, h - 1.1 + up), .16, .13, RED)
        k.box(2 * HALF, .98, .12, (0, 0, -.06), col=WHITE, m='plain', b=0)
        with k.at(0, .47, .066, rx=-90): checks(6, 2, HALF / 3)


# ---------- water ----------
def water():
    """The brook and the pond. The pond is deep in its middle and pale at the edge."""
    P = ease([Vector((*p, 0)) for p in SHORE], True, 4); c = Vector((*POND_AT, 0)); n = len(P); V = [(c.x, c.y, POND)]; deep, mid, pale = lin('#2f93b8'), lin('#62bcd0'), lin('#b0e2e2')
    for r in (.45, .78, 1.04): V += [(*(c + (p - c) * r)[:2], POND) for p in P]
    F = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [(1 + j * n + i, 1 + (j + 1) * n + i, 1 + (j + 1) * n + (i + 1) % n, 1 + j * n + (i + 1) % n) for j in range(2) for i in range(n)]
    def tint(X, C): t = np.clip(np.hypot((X[:, 0:1] - c.x) / 4.2, (X[:, 1:2] - c.y) / 2.4), 0, 1); return np.where(t < .7, deep + (mid - deep) * (t / .7), mid + (pale - mid) * ((t - .7) / .3))
    k.mesh(V, F, col='#3f9dbb', m='ice', gloss=.6, smooth=180, grad=tint, keep=True)
    L = brook(); W = np.interp(np.arange(len(L)), [0, 4, len(L) - 1], [.28, .42, .62]); d = np.gradient(L[:, :2], axis=0); d /= np.hypot(*d.T)[:, None]; N = np.c_[-d[:, 1], d[:, 0]]; edge = lambda i, u: (*(L[i, :2] + N[i] * W[i] * u), L[i, 2])
    flat([[edge(i, -1), edge(i + 1, -1), edge(i + 1, 1), edge(i, 1)] for i in range(len(L) - 1)], '#5bb0cc', 'ice', gloss=.8)

def snow(n=12):
    """The last heaps lie along the brook, each one smaller than the one before."""
    for i, (x, y, r, h) in enumerate(SNOW):
        if not h: continue
        z = low(x, y); V = [(x, y, z + h)]
        for u, v in ((.36, .95), (.70, .68), (.93, .28), (1, -.2)):
            for a in (j * math.tau / n for j in range(n)): w = r * u * (1 + .13 * math.sin(2 * a + i) + .08 * math.sin(3 * a + 2 * i)); V.append((x + w * math.cos(a), y + .8 * w * math.sin(a), z + h * v))
        k.mesh(V, [(0, 1 + j, 1 + (j + 1) % n) for j in range(n)] + [(1 + q * n + j, 1 + (q + 1) * n + j, 1 + (q + 1) * n + (j + 1) % n, 1 + q * n + (j + 1) % n) for q in range(3) for j in range(n)], col='snow', m='snow', smooth=180)

def footbridge(n=6):
    """Where the track crosses the brook."""
    tone = (PALE, '#d8aa72', '#c99660')
    for i in range(n): a, b = (OVER - 1.35 + 2.7 * (i + e) / n for e in (.04, .96)); flat([[on(s, q * HALF, .035) for s, q in ((a, 1), (a, -1), (b, -1), (b, 1))]], tone[i % 3])

def jetty(n=5):
    """Just long enough for two people with bare feet."""
    with k.at(1.5, -38.3, POND + .36, rz=93):
        for i in range(n): u = i * .5; flat([[(-.55, u + .02, 0), (.55, u + .02, 0), (.55, u + .48, 0), (-.55, u + .48, 0)]], (PALE, '#c99660', '#d8aa72')[i % 3])
        for q in (1, -1): beam((q * .52, 0, -.10), (q * .52, 2.5, -.10), .10, .18); [beam((q * .62, u, -1.1), (q * .62, u, .42), .13, None, '#8a5f3e', up=(0, 1, 0)) for u in (1.1, 2.45)]
        k.floor(0, 1.25, 0, 1.1, 2.5)


# ---------- walls and trees ----------
def wall(points, high=.75, seed=1, white=0):
    """A dry stone wall: rough stones, and broad ones on top. white: on how many meters from its beginning the snow has not melted yet."""
    q = random.Random(seed); P = ease([Vector((*p, 0)) for p in points], k=8); S = np.r_[0, np.cumsum([(b - a).length for a, b in zip(P, P[1:])])]; L = S[-1]; at = lambda s: Vector((np.interp(s, S, [p.x for p in P]), np.interp(s, S, [p.y for p in P]), 0)); s = 0
    while s < L - .3:
        w = min(q.uniform(.75, 1.25), L - s); m = at(s + w / 2); d = at(s + w) - at(s); h = high * min(1, .45 + s / 2.2, .45 + (L - s) / 2.2) + q.uniform(-.05, .05)
        with k.at(m.x, m.y, low(m.x, m.y), rz=math.degrees(math.atan2(d.y, d.x)) + q.uniform(-4, 4)):
            k.box(w - .03, .52, h + .1, (0, 0, -.12), col=q.choice(('#a9a29c', '#948d92', '#b9ada0', '#9d9688')), m='stone', b=.07, seg=1, top=(.96, .80)); k.box(w - .10, .60, .17, (0, 0, h - .06), (q.uniform(-4, 4), q.uniform(-4, 4), 0), col=q.choice(('#c2b8ac', '#b3aaa8', '#cdc2b2')), m='stone', b=.05, seg=1)
            if s < white: k.box(w + .02, .62, .20, (0, 0, h + .08), col='snow', m='snow', b=.09, seg=2, top=(.9, .7))
            k.solid(0, 0, w, .55, h=1)
        s += w

ORCHARD = [(17.4, -36.9, 3.4), (22.0, -37.4, 4.0), (23.7, -33.6, 3.7), (21.8, -31.9, 3.3)]            # x, y, height. From the air there is a strip of lawn between them and the arch, and from the road they do not hide the cardboard fort

def orchard():
    """Apple trees in blossom, not quite in rows anymore."""
    for i, (x, y, h) in enumerate(ORCHARD): k.spot('tree_oak', x, y, low(x, y), i * 77 % 360); k.meta['spots'][-1].update(n=3 + i % 2, h=h, season='spring'); k.solid(x, y, .5, h=3)


# ---------- who lives here ----------
def herd():
    """Sheep that have seen many races, and three ducks. sheep1 stands on the track: animals.js lets it hop aside. f: where the nose points."""
    def stand(name, x, y, a, z=None, **kw): k.spot(name, x, y, low(x, y) if z is None else z, a); k.meta['spots'][-1].update(kind=name.rstrip('0123456789'), **kw)
    x, y, z, a = way(53); stand('sheep1', x, y, a + 180 + 12, z)
    for i, (x, y, a) in enumerate(((4.6, -36.6, 70), (6.3, -35.6, 215), (11.8, -37.6, 130), (19.4, -41.9, 250)), 2): stand(f'sheep{i}', x, y, a)
    stand('drake1', -3.3, -38.4, 60, POND); stand('duck1', -4.7, -37.6, 100, POND); stand('duck2', -5.4, -39.0, 200, POND)


def build():
    tower(); ribbon(); curbs(); finish(); snow(); footbridge(); jetty(); orchard(); herd()
    turns = []                                         # the big curves get their boards
    for i in np.flatnonzero(np.abs(BEND) > .13):
        if not DOWN + 2 < i * STEP < FINISH: continue
        if turns and i * STEP - turns[-1][-1] < 1: turns[-1].append(i * STEP)
        else: turns.append([i * STEP])
    for i, t in enumerate(turns):
        if t[-1] - t[0] > 4: bank(t[0] - 1.2, t[-1] + 1.2, -int(np.sign(BEND[int((t[0] + t[-1]) / 2 / STEP)])), seed=i + 3)
    bales(12.9, 2.0, 2, seed=2); bales(13.6, -2.0, 3, 2, seed=3); bales(50.6, 2.05, 4, seed=4); bales(LONG + .55, .35, 3, 2, 90, seed=5)
    tires(4.0, 2.35, INK, 'white', INK); tires(9.6, 2.25, RED, INK); tires(38.6, -2.1, INK, SUN); tires(FINISH - 1.6, 2.2, 'white', RED); tires(54.6, 2.2, INK, SEA)
    flags(35.5, 48, 5, 2.15); flags(15.8, 21.2, 3, -2.3)
    wall([(16.6, -38.6), (17.8, -41.2), (20.8, -43.2), (24.6, -43.9)], seed=2); wall([(-15.9, -36.9), (-14.5, -38.6), (-12.9, -40.2)], seed=5, white=2.4)
    x, y, z, a = way(1.5)
    with k.node('racer', (x, y, z), (0, 0, a + 180)): soapbox(k, True, 'racer')
    for i, s in enumerate(np.linspace(1.5, LONG - .4, 45)): k.spot(f'run_{i:02d}', *way(s)[:3])                    # the way of the car
    k.spot('goal', *way(FINISH)[:3])
    peel(k, ground); water(); k.save()                 # the water comes last: peel would take away what lies under its banks and leave teeth, and from the air they are drawn

if __name__ == '__main__': build()
