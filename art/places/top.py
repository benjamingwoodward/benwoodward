"""The summit, "now": a lighthouse with an umbrella for a roof that keeps parcels dry, the keeper's house, and the end of the road.

    python places/top.py          writes build/top.npz

What moves: `umbrella` (open as it stands; closed at a scale of .22 across and 1.9 along its own axis), `beam` (the lens, turns around z), `hoist` (a parcel, goes up and down) on `rope` (gets shorter along z),
`flag` (swings around z), `scope` (turns around z), `door_linkedin`, `door_x`, `door_github` (letter boxes, hinged at their lower edge).
The road that goes on from here is not a model: it is the first part of the drawing in next.py.
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0] + '/places')
from stone import *
from island import road_at

k = Kit('top'); ROCK = Heights()
def ground(x, y):
    """The height of whatever lies on top here: the ground, or the rock on it. Numbers or arrays."""
    h = np.vectorize(lambda a, b: max(float(land(a, b)), ROCK(a, b) or -9))(x, y); return float(h) if np.ndim(h) == 0 else h
TOWER, FIRE = (10.5, 7.5), (2.4, -1.7)
END, AHEAD = np.array(road_at(island.LENGTH)[:3], float), math.radians(90 + road_at(island.LENGTH)[3])      # where the road stops, and which way it was going


def on(x, y, rz=0, up=0):
    """Draw something that stands on the ground here."""
    return k.at(x, y, ground(x, y) + up, rz=rz)

def piece(name, x=0, y=0, z=0, rz=0):
    """A piece that can move, at a point of whatever is being drawn. Its own axes point the same way."""
    d = k.direction(1, 0); return k.node(name, k.point(x, y, z), (0, 0, math.degrees(math.atan2(d[1], d[0])) + rz))

def faces(quads, col, m, smooth=0, **kw):
    """Flat faces without backs. quads: lists of corners, counterclockwise for somebody who looks at them."""
    n = np.cumsum([0] + [len(q) for q in quads]); k.mesh([v for q in quads for v in q], [list(range(a, b)) for a, b in zip(n, n[1:])], col=col, m=m, keep=True, smooth=smooth, **kw)

def carton(w, d, h, at, rz=0, col='#c99f6b', tape='orange'):
    """A parcel for looking at from far away: a box and one broad strip of tape."""
    with k.at(*at, rz=rz): k.box(w, d, h, col=col, b=.02, seg=1); k.box(w * .16, d + .02, h + .015, (0, 0, -.004), col=tape, b=0)


# ---------- the lighthouse ----------
RIBS, DOME = 12, [(.10, .02), (.62, -.05), (1.22, -.21), (1.80, -.47), (2.38, -.84), (2.95, -1.30)]     # an umbrella from the crown to the rim: distance from the pole, height
DECK, CROWN = 6.15, 9.35                               # heights above the foot of the tower

def umbrella():
    """Twelve ribs with cloth between them. The cloth is drawn in a little between two ribs, so that every rib is an edge. It is thin: the lamp below shines through it, so it can be seen from the whole island at night."""
    step = math.tau / RIBS
    for i in range(RIBS):
        a = i * step; rib = [(r * math.cos(a), r * math.sin(a), z) for r, z in DOME]
        fold = lambda b: [(r * (1 - .045 * r / 2.95) * math.cos(b), r * (1 - .045 * r / 2.95) * math.sin(b), z - .012 * r) for r, z in DOME]; L, R = fold(a + step / 2), fold(a - step / 2); n = len(DOME)
        quad = [(j, j + 1, n + j + 1, n + j) for j in range(n - 1)]
        for A, B in ((R, rib), (rib, L)): k.mesh(A + B, quad, col='orange', m='cloth', keep=True, smooth=16, glow=.17); k.mesh([(x * .995, y * .995, z - .035) for x, y, z in A + B], [q[::-1] for q in quad], col='#ffd9ae', m='cloth', keep=True, smooth=16, glow=.30)
        rim = [R[-1], rib[-1], L[-1]]; faces([[tuple(np.array(p) - (0, 0, .20)), tuple(np.array(q) - (0, 0, .20)), q, p] for p, q in zip(rim, rim[1:])], '#ffe9cf', 'cloth')     # a pale hem
        k.tube([(x * .985, y * .985, z - .06) for x, y, z in rib], .032, col='char', m='metal', n=4, round=False); u = np.array(rib[2]) * .55 + np.array(rib[3]) * .45
        k.tube([(.10 * math.cos(a), .10 * math.sin(a), -1.62), (u[0], u[1], u[2] - .06)], .026, col='char', m='metal', n=4, round=False); k.ball(.07, rib[-1], col='gold', n=1, m='metal')
    k.lathe([(.17, -.04), (.17, .10), (.05, .20), (.045, .62), (0, .92)], col='gold', m='metal', n=8); k.cyl(.13, .16, (0, 0, -1.72), col='gold', m='metal', n=10, b=0)

def lighthouse(x, y, foot, front):
    """Slender and red, with two white rings: at sunrise it stands before a pale sky, and only a dark tower keeps its outline there. front: the direction in which its door opens, in degrees."""
    with k.at(x, y, foot):
        k.lathe([(1.95, -2.6), (1.85, -.42), (1.75, -.36), (1.55, -.34), (1.50, 0), (1.42, .05), (1.1, .06)], col='granite', m='stone', n=12, smooth=20)
        body = [(1.20, 0), (1.08, 1.3), (.985, 2.55), (.905, 3.95), (.85, 5.35), (.98, 5.62), (1.28, 5.95)]; wide = lambda z: float(np.interp(z, [b for _, b in body], [a for a, _ in body])); k.lathe([(0, 0), *body, (0, 5.95)], col='falu', m='plaster', n=16, smooth=30)       # closed at both ends, or its wall could look inward
        for z in (2.30, 4.05): k.lathe([(wide(z), z), (wide(z) + .035, z + .02), (wide(z + .34) + .035, z + .32), (wide(z + .34), z + .34)], col='white', m='plaster', n=16, smooth=30)
        k.lathe([(1.25, 5.95), (1.80, 6.0), (1.80, DECK), (0, DECK)], col='char', m='metal', n=16, smooth=30)
        for i in range(8): a = i * math.tau / 8 + .2; k.tube([(.86 * math.cos(a), .86 * math.sin(a), 5.2), (1.62 * math.cos(a), 1.62 * math.sin(a), 5.97)], .045, col='char', m='metal', n=4, round=False)
        rail = lambda z, r: k.tube([(1.72 * math.cos(i * math.tau / 16), 1.72 * math.sin(i * math.tau / 16), DECK + z) for i in range(16)], r, col='char', m='metal', n=4, round=False, closed=True); rail(.98, .038); rail(.52, .026)
        for i in range(12): a = i * math.tau / 12; k.cyl(.030, .98, (1.72 * math.cos(a), 1.72 * math.sin(a), DECK), col='char', m='metal', n=4, b=0)
        # the way in: a small porch with a teal door, and windows that climb with the stairs inside
        with k.at(rz=front + 90):
            k.box(1.30, .95, 2.15, (0, -1.02, -.02), col='white', m='plaster', b=.03, seg=1); faces([[(-.80, -1.62, 2.10), (.80, -1.62, 2.10), (0, -1.62, 2.72)], [(-.80, -1.62, 2.10), (0, -1.62, 2.72), (0, -.6, 2.72), (-.80, -.6, 2.10)][::-1], [(0, -1.62, 2.72), (.80, -1.62, 2.10), (.80, -.6, 2.10), (0, -.6, 2.72)][::-1]], 'char', 'shingle')
            for s in (-1, 1): k.box(1.10, 1.10, .15, (s * .42, -1.10, 2.44), (0, s * 38, 0), 'snow', m='snow', b=.06, seg=1, mid=True)
            door(k, 0, .78, 1.72, y=-1.50, z=.02, col='teal', frame='#e4dccd', step=False); k.box(1.7, .7, .20, (0, -1.85, -.20), col='granite', m='stone', b=.03, seg=1); k.lamp(0, -2.0, 2.0, 5, p=.8, size=.08)
            with k.at(0, -1.75, 2.12): k.lathe([(.10, 0), (.13, .22), (.02, .30)], col='lamp', m='led', n=6, glow=.9)
        for a, z in ((front - 62, 1.75), (front - 14, 3.0), (front + 34, 4.35)):
            r = wide(z + .4)
            with k.at(rz=a + 90): k.box(.74, .34, .98, (0, -r + .02, z - .09), col='#e4dccd', m='stone', b=.02, seg=1); k.window(0, z, .54, .80, -r - .155, room='home', lit=1, spill=.7)
        # under the umbrella: the lens, and the parcels it keeps dry
        k.cyl(.055, CROWN - DECK, (0, 0, DECK), col='gold', m='metal', n=6, b=0); k.cyl(.50, .16, (0, 0, DECK), col='gold', m='metal', n=10, b=0)
        for w, d, h, r, a, z, rz, col in ((.72, .56, .50, 1.13, 10, 0, 15, '#c99f6b'), (.60, .52, .62, 1.13, -38, 0, -30, '#d8b07a'), (.52, .46, .40, 1.10, -12, .56, 40, '#bb8c58'), (.66, .54, .46, 1.14, 62, 0, 55, '#bb8c58'), (.50, .46, .40, 1.12, 40, .48, 20, '#d8b07a'), (.62, .50, .52, 1.14, 118, 0, 20, '#c99f6b'), (.46, .40, .34, 1.14, 66, .46, 75, '#c99f6b'), (.64, .52, .48, 1.13, -100, 0, 0, '#bb8c58')):
            c = math.radians(front + a); carton(w, d, h, (r * math.cos(c), r * math.sin(c), DECK + z), front + rz, col, 'orange' if h > .41 else 'white')
        k.lamp(0, 0, DECK + 1.15, 13, p=2.4, size=.42, halo=2.2)
        for a in (front - 30, front + 150): k.lamp(1.0 * math.cos(math.radians(a)), 1.0 * math.sin(math.radians(a)), DECK + 1.75, 5, p=.8, size=.05, halo=0)
        with piece('beam', 0, 0, DECK + 1.15):
            k.cyl(.40, .92, (0, 0, -.46), col='#ffe2ae', m='led', n=10, b=0, glow=.75)
            for s in (0, 180):                         # two round eyes of glass, and dark shields between them
                with k.at(rz=s): k.lathe([(.36, 0), (.30, .10), (0, .16)], (0, -.40, 0), (90, 0, 0), '#fff6df', m='led', n=12, glow=1); k.tube([(.38 * math.cos(i * math.tau / 12), -.42, .38 * math.sin(i * math.tau / 12)) for i in range(12)], .035, col='gold', m='metal', n=4, closed=True, round=False); faces([[(.43, -.20, -.44), (.43, .20, -.44), (.43, .20, .44), (.43, -.20, .44)]], 'gold', 'metal')
            for z in (-.50, .46): k.cyl(.47, .06, (0, 0, z), col='gold', m='metal', n=12, b=0)
        with piece('umbrella', 0, 0, CROWN): umbrella()
        # a hoist reaches over the cliff and pulls parcels up from the road below
        with k.at(rz=112):
            k.box(2.5, .12, .16, (1.75, 0, DECK + .02), col='driftwood', m='wood', b=0); k.tube([(1.0, 0, DECK - .85), (2.35, 0, DECK + .02)], .05, col='driftwood', m='wood', n=4, round=False)
            with piece('rope', 2.85, 0, DECK): k.tube([(0, 0, 0), (0, 0, -2.35)], .022, col='cream', m='cloth', n=4, round=False)
            with piece('hoist', 2.85, 0, DECK): k.tube([(-.30, 0, -2.85), (0, 0, -2.35), (.30, 0, -2.85)], .02, col='cream', m='cloth', n=4, round=False); carton(.62, .52, .50, (0, 0, -3.35), 20)
    k.solid(x, y, 3.8, h=9)


# ---------- the keeper's house ----------
def keepers_house(x, y, rz):
    """One room under a roof of turf. Its long side looks at the fire and at whoever arrives."""
    w, d, h, pitch = 2.7, 3.9, 1.85, 38; t = math.radians(pitch); rise = math.tan(t) * w / 2
    with on(x, y, rz):
        gable(k, w, d, h, pitch, 'falu', trim='white', base='granite', base_h=.30, skirt=.8); k.solid(0, 0, w + .2, d + .2)
        for s, snow in ((0, .75), (180, .30)):         # thick turf on boards, held by a log at the lower edge
            with k.at(0, 0, h + rise + .02, rz=s), k.at(ry=pitch):
                L = (w / 2 + .42) / math.cos(t); k.box(L, d + .75, .09, (L / 2, 0, 0), col='walnut', m='boards', b=0); k.box(L - .10, d + .66, .25, (L / 2 - .04, 0, .09), col='#7f8a45', m='leaf', b=.07, seg=2); k.tube([(L - .06, -d / 2 - .40, .16), (L - .06, d / 2 + .40, .16)], .10, col='bark', m='wood', n=6, round=False)
                snow_sheet(k, L * snow, d + .5, .13, at=(-.02, 0, .33), seed=s + 3, hang=.05)
        with k.at(-w / 2, 0, 0, rz=-90):
            window(k, .78, .72, 1.0, .86, frame='white', lit=1, snow=True, fw=.10, spill=1.5); door(k, -.80, .80, 1.62, z=.05, col='#2f6b6a', frame='white', step=False); k.box(1.4, .55, .16, (-.80, -.32, -.10), col='granite', m='stone', b=.03, seg=1)
            lantern(k, (-.10, -.24, 1.45), 1.1, r=4, p=.7); k.box(.05, .30, .05, (-.10, -.13, 1.88), col='char', m='metal', b=0)
            for i, (u, lean) in enumerate(((1.62, 4), (1.74, 7))): k.box(.09, .035, 1.75, (u, -.22, .02), (-9, lean, 0), ('#c8372c', '#c8372c')[i], m='wood', b=0)       # skis, for when the road is closed
        with k.at(0, -d / 2, 0): window(k, 0, .85, .72, .74, frame='white', lit=1, fw=.09, spill=.8)
        with k.at(0, d / 2, 0, rz=180):                # firewood under the eaves
            for j in range(4):
                for i in range(7 - j % 2): k.cyl(.115, .42, (-.72 + i * .235 + (j % 2) * .117, -.02, .12 + j * .205), (90, 0, 0), ('#d6ab78', '#c2915f', '#b98a5c')[(i + j) % 3], m='wood', n=6, b=0)
        chimney(k, .55, .95, h + .35, 1.75, .52, snow=.12, smoke='smoke')


# ---------- things to do ----------
def fire(x, y):
    """Embers in an iron bowl, and a half circle of logs to sit on."""
    with on(x, y):
        k.lathe([(.12, .30), (.42, .40), (.58, .62), (.54, .62), (.40, .47), (0, .42)], col='iron', m='metal', n=12)
        for a in (0, 120, 240): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); k.tube([(.62 * c, .62 * s, 0), (.38 * c, .38 * s, .42)], .035, col='iron', m='metal', n=4, round=False)
        k.lathe([(.45, .50), (.30, .57), (0, .60)], col='ember', m='led', n=10, glow=.9)
        for a, r in ((20, 4), (95, -5), (150, 3)): k.box(.80, .13, .12, (0, 0, .62), (0, r, a), 'bark', m='wood', b=.02, seg=1, mid=True)
        k.spot('fire', 0, 0, .62); k.lamp(0, 0, .95, 8, 'candle', 1.6, .22, 1.2); k.solid(0, 0, 1.2, h=.8)
        for a, L in ((-62, 1.5), (-8, 1.7), (46, 1.5)):
            with k.at(rz=a), k.at(1.95, 0, 0, rz=90): k.cyl(.21, L, (0, 0, .30), (0, 90, 0), 'bark', m='wood', n=8, b=0, mid=True); k.box(L * .94, .30, .06, (0, 0, .46), col='pine', m='wood', b=0); [k.cyl(.12, .24, (s * L * .34, 0, 0), col='bark', m='wood', n=6, b=0) for s in (-1, 1)]; k.solid(0, 0, L, .4, h=.5)
        with k.at(rz=-8), k.at(1.95, 0, .52, rz=90): k.box(.75, .46, .09, (.2, 0, 0), (0, 0, 8), 'cream', m='cloth', b=.04, seg=2)       # a sheepskin

def map_table(x, y, rz):
    """The whole island in brass on a block of granite, with the road as a line of light."""
    with on(x, y, rz):
        k.box(1.25, .95, .72, (0, 0, -.1), col='granite', m='stone', b=.05, seg=1, top=(.92, .9)); k.solid(0, 0, 1.8, 1.4, h=1)
        with k.at(0, -.05, .64, rx=14):
            k.box(1.86, 1.56, .10, col='navy', m='stone', b=.02, seg=1); s = .0118; X, Y = np.meshgrid(np.arange(-73, 74, 4.3), np.arange(-67, 68, 4.3)); H = np.maximum(land(X, Y), 0) * s * 2.0 + .10; r, c = X.shape; F = [(j * c + i, j * c + i + 1, (j + 1) * c + i + 1, (j + 1) * c + i) for j in range(r - 1) for i in range(c - 1) if max(H[j, i], H[j, i + 1], H[j + 1, i], H[j + 1, i + 1]) > .115]
            k.mesh([(float(a) * s, float(b) * s, float(h)) for a, b, h in zip(X.ravel(), Y.ravel(), H.ravel())], F, col='#d9a441', m='metal', keep=True, smooth=30, gloss=.5)
            with k.small(): k.tube([(p[0] * s, p[1] * s, max(float(land(p[0], p[1])), .5) * s * 2.0 + .125) for p in island.road[::12]], .014, col='signal', m='led', n=3, round=False, glow=.9)
            k.cyl(.012, .22, (3 * s, -1.5 * s, .45), col='char', m='metal', n=4, b=0); k.ball(.05, (3 * s, -1.5 * s, .70), col='red', n=1)      # you are here
        k.lamp(0, -.3, 1.25, 2.5, 'signal', .25, .04, 0)

def letter_box(x, y, look, name, link, col, up=1.0):
    """A big rural letter box with a round back. The name is on its door, large enough to read from the car. look: the direction in which the door looks, in degrees."""
    r, wall, deep = .62, .40, 1.30; arch = lambda f=1.: [(-r * f, 0), (r * f, 0)] + [(r * f * math.cos(a), wall + r * f * math.sin(a)) for a in np.linspace(0, math.pi, 9)]
    with on(x, y, look + 90):
        k.box(.26, .26, up + .3, (0, .55, -.4), col='driftwood', m='wood', b=.02, seg=1); k.box(1.0, 1.15, .10, (0, .66, up - .10), col='driftwood', m='wood', b=0); k.solid(0, .6, 1.4, 1.5, h=up + 1.1)
        k.slab(arch(), deep, (0, .06 + deep / 2, up), col=col, m='metal', b=0); faces([[(u * .94, .05, up + .02 + v * .94) for u, v in arch()]], '#1c1b1f', 'plain')
        for u, z, rz, tone in ((-.20, .10, -7, 'paper'), (.16, .12, 9, '#e8c9a0')): faces([[(u - .24, .035 - z * .1, up + z), (u + .24, .035 - z * .1, up + z + rz * .004), (u + .24, .035 - z * .1, up + z + .34 + rz * .004), (u - .24, .035 - z * .1, up + z + .34)]], tone, 'plain')       # what came today
        top = [(math.cos(a), math.sin(a)) for a in np.linspace(math.radians(32), math.radians(150), 8)]; k.slab([(u * (r - .02), wall + v * (r - .02)) for u, v in top] + [(u * (r + .13), wall + v * (r + .13)) for u, v in top[::-1]], deep - .10, (0, .10 + deep / 2, up), col='snow', m='snow', b=0)
        k.box(.05, .08, .78, (r + .05, .46, up + .22), col='orange', m='wood', b=0); k.box(.05, .34, .22, (r + .05, .61, up + .80), col='orange', m='wood', b=0)                     # the flag is up: there is mail
        with piece('door_' + name, 0, .05, up): k.slab(arch(1.03), .07, (0, -.035, -.01), col=col, m='metal', b=0); k.panel(link, 1.08, .37, (0, -.076, .41)); k.ball(.055, (0, -.10, .80), col='gold', n=1, m='metal')
        k.lamp(0, -.75, up + 1.35, 3.6, p=.8, size=.05, halo=0)

def portrait(x, y, look):
    """Who lives here: a picture in a golden frame on a post, under a small roof."""
    with on(x, y, look + 90):
        for u in (-.60, .60): k.box(.11, .11, 2.5, (u, .10, -.2), col='driftwood', m='wood', b=0)
        k.box(1.22, .09, 1.22, (0, .02, .94), col='gold', m='wood', b=.02, seg=1); k.panel('me', 1.02, 1.02, (0, -.030, 1.55)); k.solid(0, .1, 1.4, .3, h=2.3)
        for u in (-1, 1): k.box(.86, .52, .07, (u * .36, .08, 2.36), (0, u * 30, 0), 'char', m='shingle', b=0, mid=True); k.box(.84, .48, .14, (u * .36, .08, 2.46), (0, u * 30, 0), 'snow', m='snow', b=.06, seg=1, mid=True)

def telescope(x, y, rz):
    with on(x, y, rz):
        for a in (90, 210, 330): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); k.tube([(.42 * c, .42 * s, 0), (.05 * c, .05 * s, 1.05)], .04, col='walnut', m='wood', n=4, round=False)
        k.cyl(.10, .14, (0, 0, 1.0), col='gold', m='metal', n=8, b=0); k.solid(0, 0, .8, h=1.3)
        with piece('scope', 0, 0, 1.22):
            with k.at(rx=8): k.cyl(.085, .62, (0, .35, 0), (90, 0, 0), 'gold', m='metal', n=10, b=0); k.cyl(.115, .55, (0, -.22, 0), (90, 0, 0), 'navy', m='metal', n=10, b=0); k.cyl(.135, .10, (0, -.72, 0), (90, 0, 0), 'gold', m='metal', n=10, b=0); k.cyl(.06, .16, (0, .50, 0), (90, 0, 0), 'char', m='metal', n=8, b=0)

def flag_pole(x, y):
    """A long pennant, as Finns fly them on ordinary days."""
    with on(x, y):
        k.rock(.55, (0, 0, .05), (1, 1, .6), 'granite', seed=4); k.cyl(.075, 7.6, col='white', m='wood', r2=.045, n=8, b=0); k.ball(.11, (0, 0, 7.66), col='gold', n=2, m='metal'); k.solid(0, 0, .5, h=6)
        with piece('flag', 0, 0, 7.35, rz=28):
            n = 9; wave = lambda u: .16 * math.sin(u * 5.2) * u; top = [(.06 + 3.6 * u, wave(u), -.35 * u * u) for u in (i / n for i in range(n + 1))]; low = [(p[0], p[1], p[2] - .52 * (1 - i / n) - .03) for i, p in enumerate(top)]; mid = [tuple((np.array(a) + b) / 2) for a, b in zip(top, np.array(low))]
            for a, b, col in ((top, mid, 'white'), (mid, low, 'blue')): q = [(i, n + 1 + i, n + 2 + i, i + 1) for i in range(n)]; k.mesh(a + b, q, col=col, m='cloth', keep=True, smooth=40); k.mesh([(x_, y_ + .012, z_) for x_, y_, z_ in a + b], [f[::-1] for f in q], col=col, m='cloth', keep=True, smooth=40)


# ---------- the end of the road ----------
def ahead(u, side=0):
    """A plan point on the road that is not built yet: u meters from where it stops."""
    return float(END[0] + math.cos(AHEAD) * u - math.sin(AHEAD) * side), float(END[1] + math.sin(AHEAD) * u + math.cos(AHEAD) * side)

def building_site():
    """A barrier with the word for what comes next, and the survey for it."""
    a = math.degrees(AHEAD)
    with on(*ahead(3.6), a - 90), piece('barrier'):    # it can step aside
        for z, h in ((.42, .22), (.86, .22)):
            n = 9; W = 3.1; q = [[(-W / 2 + W * i / n + (.10 if i else 0), -.05, z), (-W / 2 + W * (i + 1) / n + (.10 if i < n - 1 else 0), -.05, z), (-W / 2 + W * (i + 1) / n - (.10 if i < n - 1 else 0), -.05, z + h), (-W / 2 + W * i / n - (.10 if i else 0), -.05, z + h)] for i in range(n)]; faces(q[::2], 'orange', 'boards'); faces(q[1::2], 'white', 'boards'); k.box(W, .05, h, (0, -.02, z), col='white', m='boards', b=0)
        for s in (-1, 1): k.box(.10, .10, 1.95, (s * 1.12, .03, 0), col='pine', m='wood', b=0); k.tube([(s * 1.12, .0, .9), (s * 1.12, .75, 0)], .045, col='pine', m='wood', n=4, round=False); k.cyl(.11, .20, (s * 1.42, 0, 1.08), col='lamp', m='led', n=8, b=0, glow=1)
        k.box(2.86, .07, .86, (0, -.03, 1.30), col='pine', m='boards', b=.015, seg=1); k.panel('next', 2.6, .64, (0, -.075, 1.73))
    with on(*ahead(3.6), a - 90):
        k.solid(0, 0, 3.2, .4, h=1.6)
        for s in (-1, 1): k.lamp(s * 1.42, -.1, 1.2, 3.5, 'lamp', .5, .09, 1)
    for s in (-1, 1): k.spot('prop_cone', *ahead(2.7, s * 2.15), ground(*ahead(2.7, s * 2.15)))
    k.spot('prop_cone', *ahead(1.5, -2.5), ground(*ahead(1.5, -2.5)))
    for side in (3.2, -3.2):                           # stakes with orange heads and a string between them, as far as there is ground
        P = [np.array(ahead(u, side)) for u in (4.6, 7.6, 10.6)]
        for p in P: z = ground(*p); k.box(.09, .09, .95, (p[0], p[1], z - .15), (0, 0, 20), 'pine', m='wood', b=0); k.box(.10, .10, .18, (p[0], p[1], z + .72), (0, 0, 20), 'orange', m='wood', b=0)
        k.tube([(p[0], p[1], ground(*p) + .62) for p in P], .018, col='cream', m='cloth', n=3, round=False)
    x, y = ahead(5.8, -4.1)
    with on(x, y, a - 90):                             # the level looks along the new road
        for t in (90, 210, 330): c, s = math.cos(math.radians(t)), math.sin(math.radians(t)); k.tube([(.50 * c, .50 * s, 0), (.06 * c, .06 * s, 1.22)], .035, col='#e0a63c', m='wood', n=4, round=False)
        k.cyl(.12, .07, (0, 0, 1.20), col='char', m='metal', n=8, b=0); k.box(.20, .34, .22, (0, 0, 1.27), col='orange', m='metal', b=.03, seg=1); k.cyl(.075, .20, (0, .16, 1.38), (-90, 0, 0), 'char', m='metal', n=8, b=0); k.solid(0, 0, .9, h=1.4)
    x, y = ahead(4.4, 4.6)
    with on(x, y, 40):                                 # gravel for the first meters, and the shovel where somebody left it
        k.lathe([(1.15, -.2), (.80, .22), (.38, .52), (0, .60)], col='stone', m='stone', n=9, smooth=20); k.tube([(.30, -.2, .30), (.62, -.55, 1.55)], .035, col='oak', m='wood', n=5, round=False); k.box(.26, .05, .34, (.27, -.17, .12), (-16, -14, 0), 'steel', m='metal', b=0); k.solid(0, 0, 1.9, h=.6)


# ---------- everything in its place ----------
lighthouse(*TOWER, 16.62, 200)
keepers_house(7.3, .9, 22)
fire(*FIRE)
for (x, y, look), name, link, col, up in zip(((-4.4, -.4, 226), (-3.4, -1.65, 219), (-2.5, -2.95, 212)), ('linkedin', 'x', 'github'), ('link1', 'link2', 'link3'), ('#2f6fa8', '#2b2a2f', '#7a4657'), (.95, 1.12, 1.0)): letter_box(x, y, look, name, link, col, up)
portrait(-1.75, -4.5, 205)
map_table(-.6, 2.0, -112)
telescope(-1.9, -7.2, 150)
bench(k, 1.8, (.3, -6.75, ground(.3, -6.75)), 12, legs='char', snow=.07)
flag_pole(6.4, -5.7)
building_site()
with k.at(0, 0, 0): string_lights(k, (TOWER[0] - 1.6, TOWER[1] - .6, 16.62 + DECK + .9), (6.4, -5.7, 16.3 + 5.4), sag=1.1, n=26, size=.075, p=.16, every=6)
for x, y, r, rz in ((-2.6, 2.6, .52, 10), (-1.5, 1.9, .46, 50), (-.3, 1.3, .56, 80), (.9, .7, .48, 20), (3.4, 1.5, .50, 40), (4.6, 2.2, .55, 0), (5.7, 3.4, .50, 65), (6.8, 4.5, .56, 30), (7.7, 5.7, .52, 15)):      # stepping stones from the road to the fire and on to the tower
    with on(x, y, rz): k.cyl(r, .16, (0, 0, -.08), col='granite', m='stone', n=7, b=.03, seg=1)
for x, y, r, s in ((9.0, 2.7, .9, 1), (8.4, -1.6, .8, 2), (-3.9, -5.6, .7, 4), (4.9, -7.0, .8, 5)): snow_heap(k, r, (x, y, ground(x, y) - .08), (1.3, .9, .34), s * 40, s)
peel(k, land)
k.save()
