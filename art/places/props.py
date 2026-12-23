"""Loose things the car can knock over: parcel, crate, barrel, cone, snowball.

    python places/props.py          writes build/props.npz

One node per kind, standing on the middle of its underside. The game copies them to every spot named `prop_<kind>`; their sizes match src/world/props.js.
They tumble, so every side is finished, also the underside. For the same reason they hang above the floor while light is baked: otherwise the side
they stood on would stay pitch-dark after they fall over.
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0])
from north import *

HANG = 2.0
k = Kit('props', alone=True)


def parcel_(w=.50, d=.42, h=.36):
    """A carton that has seen a sorting center from the inside."""
    k.box(w, d, h - .008, (0, 0, .004), col='#c4965f', b=.014, seg=2, sub=.3)
    for s in (1, -1):                                                                      # the flaps meet under the tape, on top and below
        k.box(w - .014, d / 2 - .010, .006, (0, s * (d / 4 + .001), h - .006), col='#cb9f69', b=0); k.box(w - .014, d / 2 - .010, .006, (0, s * (d / 4 + .001), 0), col='#b98a54', b=0)
    for turn in (0, 180):
        with k.at(0, 0, h / 2, rx=turn): k.box(w + .004, .058, .003, (0, 0, h / 2 - .001), col='orange', b=0, gloss=.35)
    for s in (1, -1):
        with k.at(rz=90 * s):
            y = -w / 2 - .0025; teeth = lambda z, down: [(-.029 + .058 * i / 6, z + (.008 if i % 2 else 0) * down) for i in range(7)]
            k.slab([(-.029, h), *teeth(h * .70, 1), (.029, h)], .003, (0, y, 0), col='orange', b=0, gloss=.35); k.slab([(-.029, 0), *teeth(h * .24, -1), (.029, 0)], .003, (0, y, 0), col='orange', b=0, gloss=.35)
    front = -d / 2 - .003                                                                  # address label, arrows for this side up, a hand-drawn heart on the back
    marks(k, [(.10, .205, .200, .150, PAPER)], front); marks(k, [(.10 - .045 + .01 * (i % 2), .262 - .017 * i, (.085, .066, .075)[i], .007, 'char') for i in range(3)] + [(.163, .245, .046, .046, 'orange')] + [(.022 + .0118 * i, .167, .003 + .0035 * (i % 3 == 0) + .002 * (i % 5 == 1), .042, 'char') for i in range(14)], front - .002)
    with k.at(rz=180):
        for x in (-.15, -.08): k.slab([(x - .026, .235), (x, .275), (x + .026, .235), (x + .010, .235), (x + .010, .175), (x - .010, .175), (x - .010, .235)], .002, (0, -d / 2 - .001, 0), col='#5b4330', b=0)
        k.box(.115, .002, .010, (-.115, -d / 2 - .001, .155), col='#5b4330', b=0)
        band(k, [(.135 + .0030 * 16 * math.sin(t) ** 3, .205 + .0030 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in (i * math.tau / 18 for i in range(18))], .008, .002, True, at=(0, -d / 2 - .001, 0), col='red')

def crate_(s=.80):
    """Rough boards nailed onto a frame, with an apple painted on one side."""
    q = random.Random(3); k.box(s - .07, s - .07, s - .07, (0, 0, .035), col='#6b4a30', m='wood', b=0)
    turns = [(0, 0, 0), (0, 0, 90), (0, 0, 180), (0, 0, 270), (90, 0, 0), (-90, 0, 0)]
    for f, t in enumerate(turns):
        with k.at(0, 0, s / 2, rx=t[0], rz=t[2]):
            for i in range(4):
                u = (s - .10) / 4; z = -s / 2 + .05 + u * (i + .5); k.box(s - .13, .022, u - q.uniform(.010, .022), (q.uniform(-.003, .003), -s / 2 + .024, z), (0, q.uniform(-.5, .5), 0), 'pine', m='wood', b=0, mid=True, j=.07)
    for a in range(4):                                                                     # corner posts, then the rails above and below
        with k.at(rz=a * 90):
            k.box(.085, .085, s - .004, (s / 2 - .043, -s / 2 + .043, .002), (0, 0, 0), 'plank', m='wood', b=.012, seg=1, j=.05)
            for z in (.0, s - .085): k.box(s - .17, .030, .085, (0, -s / 2 + .015, z), col='plank', m='wood', b=.008, seg=1, j=.05)
    face = -s / 2 + .011; k.slab([(.095 * math.cos(a) * (1 + .10 * abs(math.cos(a))), s * .47 + .095 * math.sin(a) * (1 - .16 * max(math.sin(a), 0) ** 6)) for a in (i * math.tau / 18 for i in range(18))], .004, (0, face, 0), col='red', b=0, m='wood'); k.slab([(.0, .47), (.018, .515), (.012, .52), (-.010, .475)], .004, (0, face, 0), col='#4d3322', b=0); k.slab([(.012, .488), (.045, .500), (.066, .530), (.030, .524)], .004, (0, face, 0), col='leaf', b=0)

def barrel_(r=.25, belly=.30, h=.80, staves=14):
    """Fourteen staves, no two the same brown, held by four hoops."""
    q = random.Random(6); shade = [q.uniform(.80, 1.18) for _ in range(staves)]; wide = lambda z: r + (belly - .010 - r) * (1 - ((z - h / 2) / (h / 2)) ** 2)
    rows, cols, V = [0, .2, .4, .6, .8], staves * 3, []
    for z in rows:
        for i in range(cols): a = i * math.tau / cols; e = wide(z) - (.009 if i % 3 == 0 else 0); V.append((e * math.cos(a), e * math.sin(a), z))
    F = [(j * cols + i, j * cols + (i + 1) % cols, (j + 1) * cols + (i + 1) % cols, (j + 1) * cols + i) for j in range(len(rows) - 1) for i in range(cols)]
    def tint(P, C): c = P.reshape(-1, 3, 3).mean(1); i = ((np.arctan2(c[:, 1], c[:, 0]) / math.tau * staves) % staves).astype(int); return C * np.repeat(np.array(shade)[i], 3)[:, None]
    k.mesh(V, F, col='#a9764a', m='wood', smooth=28, grad=tint)
    for z, turn in ((h, 0), (0, 180)):                                                     # the heads sit a little below the rim
        with k.at(0, 0, z, rx=turn):
            k.lathe([(r, 0), (r - .022, .001), (r - .026, -.032)], col='#94653d', m='wood', n=staves, smooth=20)
            for i in range(5): a = (i - 2) * .092; l = 2 * math.sqrt((r - .024) ** 2 - max(abs(a) - .02, 0) ** 2); k.box(.089, l * (.93 if abs(i - 2) == 2 else .985), .012, (a, 0, -.042), col='#a9764a', m='wood', b=0, j=.07)
    for z, w in ((.055, .050), (.235, .042), (h - .235, .042), (h - .055, .050)):
        a, b = wide(z - w / 2) + .004, wide(z + w / 2) + .004; k.lathe([(a - .010, z - w / 2), (a + .006, z - w / 2), (b + .006, z + w / 2), (b - .010, z + w / 2)], col='iron', m='metal', n=staves, smooth=30, gloss=.45)
    k.cyl(.030, .030, (0, -belly + .016, h / 2), (90, 0, 0), '#7a5238', n=10, b=.006, seg=1, m='wood')

def cone_(r=.18, h=.54):
    """A traffic cone, bent at the tip like all of them."""
    slope = lambda z: .128 - (z - .036) / (h - .036) * .096; bend = lambda x, y, z: (.030 * np.clip(z / h, 0, 1) ** 2.4, 0 * y, 0 * z)
    k.plate(2 * r, 2 * r, .034, .05, (0, 0, .017), (90, 0, 0), '#26252b', b=.006, seg=1, n=3, gloss=.2)
    with warped(k, bend):
        k.lathe([(.158, .034), (.150, .046), (slope(.055), .062), (slope(.200), .200)], col='orange', n=20, smooth=60, gloss=.3)
        for a, b, col, lift in ((.200, .305, 'white', .0025), (.305, .360, 'orange', 0), (.360, .435, 'white', .0025)): k.lathe([(slope(a), a), (slope(a) + lift, a + .003), (slope(b) + lift, b - .003), (slope(b), b)], col=col, n=20, smooth=60, gloss=.3)
        k.lathe([(slope(.435), .435), (slope(h - .008), h - .008), (slope(h) - .004, h), (slope(h) - .011, h - .002), (slope(h) - .013, h - .05), (0, h - .05)], col='orange', n=20, smooth=60, gloss=.3)
    for a in range(4):                                                                     # rubber feet
        with k.at(rz=a * 90 + 45): k.box(.05, .03, .012, (.185, 0, -.001), col='black', b=0)

def snowball_(r=.30):
    """Rolled across the yard by mittens: dents, a few lumps, a twig and an old leaf."""
    q = random.Random(12); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1)
    dents = [(Vector((q.gauss(0, 1), q.gauss(0, 1), q.gauss(0, 1))).normalized(), q.uniform(-.075, .012), q.uniform(6, 16)) for _ in range(26)]
    for v in bm.verts: c = v.co.normalized(); v.co = c * r * min(1, .985 + sum(a * math.exp(-p * (1 - c.dot(d))) for d, a, p in dents) + q.uniform(-.006, .006))
    o = k.object(bm, 0, smooth=180); put(o, (0, 0, r), (0, 0, 0)); k.add(o, 'snow', m='snow')
    with k.small():
        for i in range(9): d = Vector((q.gauss(0, 1), q.gauss(0, 1), q.gauss(0, 1))).normalized(); p = d * r * .955; k.ball(q.uniform(.022, .042), (p.x, p.y, p.z + r), (q.uniform(0, 90), 0, 0), (1, .8, .6), 'snow', 1, m='snow')
        k.tube([(.15, -.20, .47), (.20, -.255, .52), (.20, -.30, .575)], .008, col='bark', n=4, m='wood', round=False); k.tube([(.20, -.255, .52), (.25, -.265, .555)], .005, col='bark', n=4, m='wood', round=False)
        with k.at(-.185, -.225, .335, rz=-38, rx=6): k.slab([(0, -.055), (.030, -.012), (.016, .030), (0, .062), (-.018, .028), (-.030, -.014)], .006, col='#b5622c', m='leaf', b=0)


for i, (name, make) in enumerate(dict(parcel=parcel_, crate=crate_, barrel=barrel_, cone=cone_, snowball=snowball_).items()):
    with k.node(name, (i * 1.6 - 3.2, 0, HANG)): make()
k.save()
