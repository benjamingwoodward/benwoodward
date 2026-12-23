"""The start. Dawn on a small beach: here the road begins, a sign says how to drive, and somebody has folded boats out of graph paper.

    python places/start.py          writes build/start.npz

From behind the car the picture goes from left to right: the sign with its two lanterns, the open gate, the weather mast, and at the end of
the jetty a red boat house in front of the rising sun.
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0])
from parts import *
from island import ground, road_at
from child import INK, PAPER, along, bar, block, dart, down, loose, paper_boat
from shore import Hull, Shapes, shell

RED, SEA, SUN, WOOD = '#c4432f', '#2c7a80', '#f0b545', '#c08a55'


# ---------- shared shapes ----------
def flat(k, faces, col, m='wood', **kw):
    """Separate flat faces, each a list of corners that run counterclockwise seen from outside."""
    V, F = [], []
    for f in faces: F.append(range(len(V), len(V) + len(f))); V += f
    k.mesh(V, F, col=col, m=m, keep=True, smooth=0, **kw)

def small_roof(k, w, d, z, pitch, col=RED, trim='white', th=.13):
    """Two slopes with the gable to the front. w: from eave to eave, z: height of the eaves. Gives the height of the ridge."""
    a = math.radians(pitch); rise = w / 2 * math.tan(a); L = w / 2 / math.cos(a)
    for s in (-1, 1):
        with k.at(s * w / 4, 0, z + rise / 2, ry=s * pitch):
            block(k, L, d, th, col=col, m='shingle', leave=('bottom', 'left' if s > 0 else 'right'))
            for e in (-1, 1): block(k, L + .05, .07, .25, (0, e * (d / 2 + .035), th - .22), col=trim)
    block(k, .22, d + .20, .11, (0, 0, z + rise + th), col=trim); return z + rise

def hung_lantern(k, x, y, top, s=1.5, r=6, p=.7):
    """A lantern on a short rod."""
    lantern(k, (x, y, top - .42 * s - .08), s, r=r, p=p); bar(k, (x, y, top - .10), (x, y, top + .10), .022, 'char')


# ---------- where the road begins ----------
def sign(k):
    """Who lives here and how to drive. Lamps light it, because the sun is still behind it."""
    for s in (-1, 1):
        block(k, .27, .27, 3.95, (s * 1.66, .08, -.4), col=WOOD)
        for i, (x, y, r) in enumerate(((-.27, -.16, .30), (.22, -.22, .26), (.24, .20, .28), (-.20, .27, .24))): k.rock(r, (s * 1.66 + x, .08 + y, .06), (1.15, 1, .85), ('stone', 'granite')[i % 2], n=9, b=0, seed=i + 5 * s + 9)
        with along(k, (s * 1.66, .08, 2.62), (s * 2.12, .08, 3.16)) as L: block(k, .13, .13, L, col=WOOD, leave=('top', 'bottom'))
        hung_lantern(k, s * 1.99, -.46, 3.02, r=7, p=.9)
    block(k, 2.90, .08, 2.0, (0, .02, 1.08), col=SEA, m='boards')
    for s in (-1, 1): block(k, .20, .13, 2.10, (s * 1.425, -.06, 1.03), col=SEA); block(k, 2.65, .13, .19, (0, -.06, 1.03 if s < 0 else 2.94), col=SEA)
    X, Z = ([a + (b - a) * i / n for i in range(n + 1)] for a, b, n in ((-1.32, 1.32, 6), (1.21, 2.95, 4)))     # cut into fields, so that the light of the lamps can fade across it
    flat(k, [[(x, -.035, z) for x, z in ((X[i], Z[j]), (X[i + 1], Z[j]), (X[i + 1], Z[j + 1]), (X[i], Z[j + 1]))] for i in range(6) for j in range(4)], PAPER, 'sign', glow=.15); lettering(k, -.044); k.panel('sign', 2.6, 1.7, (0, -.052, 2.08))
    top = small_roof(k, 4.5, 1.25, 3.02, 31)                # high enough that the wheel in the gable has room
    flat(k, [[(-1.95, -.34, 3.16), (1.95, -.34, 3.16), (0, -.34, top - .04)]], SEA, 'boards'); block(k, 4.1, .10, .17, (0, -.40, 3.06), col='white')
    wheel = [(.34 * math.cos(a), -.42, 3.68 + .34 * math.sin(a)) for a in (i * math.tau / 16 for i in range(16))]; k.tube(wheel, .06, col=INK, m='sign', n=6, round=False, closed=True)
    k.slab([(-.13, -.15), (.13, -.15), (.19, .03), (.14, .12), (-.14, .12), (-.19, .03)], .09, (0, -.41, 3.68), col=INK, m='sign', b=0)                  # the wide middle with the horn
    for x, z in ((-.33, 0), (.33, 0), (0, -.33)): bar(k, (0, -.42, 3.68), (x, -.42, 3.68 + z), .05, INK, 'sign', 5)
    for x in (-.74, .74): shop_lamp(k, x, 3.20)
    k.lamp(0, -1.25, 2.78, 8, 'lamp', 2.0, .30, 0)          # one light for both of them
    with k.at(.30, -.14, .66, ry=2):                        # like on a box of toys, and it points down the road
        k.slab([(-1.72, -.21), (1.55, -.21), (1.95, 0), (1.55, .21), (-1.72, .21)], .11, col=SUN, b=0); k.text('Ages 0 and up', .33, .02, (-.08, -.062, .0), col=INK, font='bold')
    k.solid(0, .05, 3.7, .5, h=3)

def lettering(k, y):
    """The same words as geometry. Where the browser fills the panel, it covers them."""
    k.text('Ben Woodward', .389, .01, (0, y, 2.64), col=INK, font='bold'); flat(k, [[(x, y - .004, z) for x, z in ((-1.09, 2.396), (1.09, 2.396), (1.09, 2.437), (-1.09, 2.437))]], RED, 'sign')
    key, step = .345, .39
    for i, j, turn in ((0, 1, 0), (-1, 0, 90), (0, 0, 180), (1, 0, 270)):
        with k.at(-.5295 + i * step, y, 1.618 + j * step, ry=-turn):
            h = key / 2; flat(k, [[(-h, -.002, -h), (h, -.002, -h), (h, -.002, h), (-h, -.002, h)]], INK, 'sign'); flat(k, [[(-.108, -.008, -.075), (.108, -.008, -.075), (0, -.008, .108)]], PAPER, 'sign')
    for i, word in enumerate(('Arrow', 'keys', 'drive.')): k.text(word, .41, .01, (.165, y, 2.134 - .32 * i), col=INK, align='LEFT')

def hints(k, w=2.2, h=1.4, z=1.3):
    """A little further on: what else the car can do. The browser writes it, because a phone has none of these keys. The horn in the gable says it without words."""
    for s in (-1, 1): block(k, .17, .17, z + h + .5, (s * (w / 2 + .12), .07, -.35), col=WOOD); block(k, .13, .11, h + .24, (s * (w / 2 + .05), -.05, z - .12), col=SEA); block(k, w - .03, .11, .13, (0, -.05, z - .12 if s < 0 else z + h - .01), col=SEA)
    block(k, w + .1, .06, h + .1, (0, .03, z - .05), col=SEA, m='boards')
    flat(k, [[(x, -.03, y) for x, y in ((-w / 2, z), (w / 2, z), (w / 2, z + h), (-w / 2, z + h))]], PAPER, 'sign', glow=.15); k.panel('hints', w, h, (0, -.045, z + h / 2))
    eaves = z + h + .16; top = small_roof(k, 3.2, .74, eaves, 24, th=.10); flat(k, [[(-1.42, -.20, eaves + .08), (1.42, -.20, eaves + .08), (0, -.20, top - .04)]], SEA, 'boards')
    with along(k, (-.30, -.40, eaves + .24), (.42, -.44, eaves + .29)) as L: k.lathe([(.035, 0), (.035, L * .45), (.06, L * .68), (.10, L * .86), (.19, L), (.16, L - .02), (.04, L * .7)], col='#e3a93a', m='metal', n=14, gloss=.5, smooth=40)
    k.ball(.13, (-.39, -.40, eaves + .235), k=(1.15, 1, 1), col=INK, n=2, m='plain')
    for x in (-.16, .10): bar(k, (x, -.20, eaves + .25), (x, -.41, eaves + .25), .022, INK)
    k.solid(0, .03, w + .45, .3, h=round(top + .1, 1))

def shop_lamp(k, x, z):
    """A black arm and a shade, like above the door of a small shop."""
    k.tube([(x, -.45, z), (x, -.78, z + .15), (x, -1.06, z + .12), (x, -1.16, z - .06)], .032, col=INK, m='metal', n=6)
    with k.at(x, -1.16, z - .36): k.lathe([(.29, 0), (.21, .13), (.08, .22), (.05, .32), (0, .32)], col=SEA, m='metal', n=14, gloss=.4, smooth=40); k.ball(.10, (0, 0, .03), col='#ffe2a8', n=1, m='led', glow=1)

def start_line(k, s=8.1, n=12, size=.43):
    """Two rows of squares across the road."""
    x, y, z, t = road_at(s)
    with k.at(x, y, z + .06, rz=t):                         # above the brush strokes of the road
        square = lambda i, j: [((i + a - n / 2) * size, (j + b) * size, 0) for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))]
        for tone, col in ((0, 'white'), (1, 'char')): flat(k, [square(i, j) for i in range(n) for j in range(2) if (i + j) % 2 == tone], col, 'sign')

def toy_car(k):
    """A small wooden one waits at a small start line of its own."""
    block(k, .30, .70, .17, (0, 0, .10), col=SUN, m='plain'); block(k, .28, .42, .17, (0, .10, .27), col=SUN, m='plain'); block(k, .30, .40, .04, (0, .11, .44), col='white', m='plain')
    for x in (-.16, .16):
        for y in (-.22, .22): k.cyl(.105, .07, (x, y, .105), (0, 90, 0), 'char', b=0, n=9, mid=True)
    flat(k, [[((i + a - 3) * .13, (j + b) * .13 - .72, .02) for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))] for i in range(6) for j in range(2) if (i + j) % 2], 'white', 'sign')

def milestone(k):
    """Zero meters. Everything is still ahead."""
    arc = [(.33 * math.cos(a), .70 + .33 * math.sin(a)) for a in (i * math.pi / 8 for i in range(9))]
    k.slab([(-.33, -.3), (.33, -.3), (.33, .70), (-.33, .70)], .34, col='white', m='stone', b=0); k.slab(arc, .36, col=RED, m='stone', b=0)
    k.text('0', .56, .03, (0, -.185, .17), col=INK); k.solid(0, 0, .7, .4, h=1.1)

def gate(k, s=19.5):
    """A low gate. Its wings stand open, as they always do. There is no fence on the left: that is where the soapbox run ends."""
    x, y, z, t = road_at(s)
    with k.at(x, y, z, rz=t):
        for side in (-1, 1):
            with k.at(side * 3.55, 0, 0):
                block(k, .30, .30, 1.85, (0, 0, -.35), col='white'); block(k, .40, .40, .08, (0, 0, 1.50), col='white'); lantern(k, (0, 0, 1.58), 1.5, r=6, p=.6); k.solid(0, 0, .4, h=1.6)
                with k.at(0, .10, 0, rz=90 - side * 48): wing(k, 2.5)
        for a, b in ((3.55, 5.5),):
            low = [0 if abs(q) < 4 else float(ground(*k.point(q, 0)[:2])) - z for q in (a, b)]
            block(k, .20, .20, 1.35, (b, 0, low[1] - .25), col='white'); k.solid(b, 0, .3, h=1.2); k.solid((a + b) / 2, 0, abs(b - a), .15, h=1)
            for h in (.34, .78): bar(k, (a, 0, low[0] + h), (b, 0, low[1] + h), .055, 'white', 'wood', 4)

def wing(k, L):
    """One wing of the gate, from its hinge along x."""
    for x in (.09, L - .07): block(k, .13, .08, .98, (x, 0, .16), col='white')
    for h in (.22, .46, .70, .98): block(k, L - .2, .055, .11, (L / 2, 0, h), col='white', leave=('left', 'right', 'bottom'))
    with along(k, (.14, 0, .24), (L - .12, 0, 1.02)) as d: block(k, .11, .10, d, col='white', leave=('top', 'bottom'))
    k.solid(L / 2, 0, L, .15, h=1)

def mailbox(k):
    """There is mail, and a rolled up drawing that did not fit."""
    arc = [(.21 * math.cos(a), .24 + .21 * math.sin(a)) for a in (i * math.pi / 7 for i in range(8))]
    block(k, .15, .15, 1.45, (0, 0, -.3), col='white'); block(k, .36, .62, .06, (0, 0, 1.12), col='white')
    with k.at(0, 0, 1.18): k.slab([(-.21, 0), (.21, 0)] + arc, .78, col=SUN, m='metal', b=0); k.slab([(-.17, .03), (.17, .03)] + [(x * .82, .03 + (z - .03) * .86) for x, z in arc], .06, (0, -.41, 0), col=INK, m='plain', b=0)
    with along(k, (.04, -.30, 1.33), (.02, -.92, 1.52)) as L: k.cyl(.075, L, col=PAPER, b=0, n=9, m='sign'); k.cyl(.080, .10, (0, 0, L * .62), col=RED, b=0, n=9)
    block(k, .045, .09, .46, (.245, .16, 1.34), col=RED, m='metal'); block(k, .045, .26, .17, (.245, .08, 1.66), col=RED, m='metal'); k.solid(0, 0, .4, h=1.5)


# ---------- the jetty and the boat house ----------
ROOT, WAY, LOW = (20.3, -59.7), -46.8, 1.30                 # where the jetty leaves the beach, its direction, and how high it lies over the sea

def planks(k, y0, y1, w, height, x=0, step=.40, seed=2):
    """Planks across, one long pull of the brush each. height(y) is the top."""
    q = random.Random(seed); n = round((y1 - y0) / step)
    for i in range(n):
        a, b = (y0 + (y1 - y0) * (i + e) / n for e in (.03, .97)); l, r = (x + e * (w / 2 + q.uniform(-.06, .07)) for e in (-1, 1)); za, zb = height(a), height(b); d = .09
        flat(k, [[(l, a, za), (r, a, za), (r, b, zb), (l, b, zb)], [(l, a, za - d), (r, a, za - d), (r, a, za), (l, a, za)], [(l, b, zb - d), (l, a, za - d), (l, a, za), (l, b, zb)], [(r, a, za - d), (r, b, zb - d), (r, b, zb), (r, a, za)]], ('#c79a6b', '#b98a5e', '#d3a878', '#ad8060')[q.randrange(4)])

def jetty(k):
    """In its own frame: +y runs out to sea, x = 0 is its middle."""
    high = float(ground(*ROOT)) + .03; h = lambda y: high + (LOW - high) * min(max(y / 4.4, 0), 1); beam = '#7d5a45'
    planks(k, 0, 6.4, 3.6, h); planks(k, 6.4, 13.6, 6.4, h, -.4, seed=5)
    k.floor(0, 2.2, (high + LOW) / 2, 3.6, 4.4, slope=(LOW - high) / 4.4); k.floor(0, 5.4, LOW, 3.6, 2.0); k.floor(-.4, 10.0, LOW, 6.4, 7.2)
    for x in (-1.62, 1.62): k.tube([(x, y, h(y) - .24) for y in (.6, 4.4, 6.4)], .11, col=beam, m='wood', n=4, round=False)
    for x in (-3.4, 2.6): bar(k, (x, 6.5, LOW - .24), (x, 13.5, LOW - .24), .11, beam, 'wood', 4)
    for y in (6.46, 13.55): bar(k, (-3.4, y, LOW - .24), (2.6, y, LOW - .24), .11, beam, 'wood', 4)
    for x, y, up in ((1.92, .5, 1.9), (-1.92, .5, .5), (1.94, 3.4, .42), (-1.92, 3.4, .55), (-1.92, 6.1, 1.9), (2.95, 6.7, .6), (2.95, 9.9, .42), (2.95, 13.2, 1.9), (-3.75, 6.7, .5), (-3.75, 13.4, .4), (-3.75, 10, .35), (0, 13.75, .25)):
        z = h(y); foot = min(float(ground(*k.point(x, y)[:2])), 0) - .5; k.cyl(.125, z + up - foot, (x, y, foot), col='#6b4c40', m='wood', n=7, b=0, r2=.115); k.cyl(.135, .05, (x, y, z + up), col='white', n=7, b=0)
        with k.at(x, y, foot): k.solid(0, 0, .28, h=z + up - foot)
        if up > 1: s = -1 if x > 0 else 1; bar(k, (x, y, z + up - .16), (x + s * .46, y, z + up - .10), .035, 'char'); hung_lantern(k, x + s * .42, y, z + up - .20, 1.5, r=6.5, p=.7)
    with k.at(-1.35, 11.2, LOW): boat_house(k)
    k.tube([(1.5 + .30 * math.cos(a), 11.4 + .30 * math.sin(a), LOW + .05 + .02 * a) for a in (j * math.tau / 12 for j in range(31))], .05, col='#e2c791', m='cloth', n=4, round=False)      # a coil of rope
    block(k, .66, .56, .44, (1.5, 12.5, LOW), (0, 0, 12), col=SEA, m='boards'); block(k, .60, .50, .40, (1.52, 12.46, LOW + .44), (0, 0, -9), col=SUN, m='boards')
    with k.at(1.5, 12.5, LOW): k.solid(0, 0, .8, .7, h=1)

def boat_house(k, w=3.7, d=3.8, H=2.35, pitch=50):
    """Red, small, and somebody is up already. The front faces the beach."""
    x, y = w / 2, d / 2; top = H + x * math.tan(math.radians(pitch)); front = [(-x, -y, 0), (x, -y, 0), (x, -y, H), (0, -y, top), (-x, -y, H)]
    flat(k, [front, [(x, -y, 0), (x, y, 0), (x, y, H), (x, -y, H)], [(-a, y, c) for a, _, c in front], [(-x, y, 0), (-x, -y, 0), (-x, -y, H), (-x, y, H)]], RED, 'boards')
    for a in (-1, 1):
        for b in (-1, 1): block(k, .19, .19, H, (a * x, b * y, 0), col='white')
    small_roof(k, w + .95, d + .9, H - .47 * math.tan(math.radians(pitch)), pitch, INK, th=.14)
    door(k, -.82, .92, 1.95, -y, col=SUN, step=False); window(k, .86, .82, .98, 1.0, 2, 2, -y, 'white', 'home', 1, fw=.11)
    with k.at(rz=90): window(k, -.4, .95, .95, .90, 2, 1, -x, 'white', 'home', 1, fw=.11)                      # toward the boat
    for s in (-1, 1):                                       # two oars crossed in the gable
        a = math.radians(90 + s * 52); c, e = math.cos(a), math.sin(a); tip = [(c * f, -y - .08 - .03 * s, H + .42 + e * f) for f in (-1.0, 1.0)]; bar(k, *tip, .035, 'white', 'wood', 5)
        with along(k, tip[0], [p + (q - p) * .27 for p, q in zip(*tip)]) as L: block(k, .19, .05, L, col=SUN)
    hung_lantern(k, .10, -y - .30, 2.28, 1.5, r=6.5, p=.75); bar(k, (.10, -y, 2.34), (.10, -y - .34, 2.36), .03, 'char')
    ring = lambda a, r=.30: (x + .10, 1.12 + r * math.cos(a), 1.35 + r * math.sin(a)); k.tube([ring(i * math.tau / 12) for i in range(12)], .085, col='white', m='plain', n=6, round=False, closed=True)      # a life ring
    for i in range(4): k.ball(.115, ring((i + .5) * math.pi / 2), col='orange', n=1, m='plain')
    k.cyl(.10, 1.5, (-.95, .7, top - 1.1), col='char', m='metal', n=8, b=0); k.cyl(.22, .16, (-.95, .7, top + .46), col='char', m='metal', n=8, b=0, r2=.03); k.spot('smoke', -.95, .7, top + .66); k.solid(0, 0, w, d, h=4)

def rowing_boat(k, hull, bands):
    """The boat from the river, without the snow that lies in those. Its bottom boards are high enough that the sea does not show inside."""
    with Shapes(k) as p:
        shell(p, hull, bands, 'pine', floor=.66)
        for t in (.22, .47, .72): v = hull.at(t, .84); p.box(v.x - .12, v.x + .12, v.y + .03, -v.y - .03, v.z, v.z + .05, 'pine')
        for s in (-1, 1):                                   # the oars are shipped
            a, b = Vector((hull.L * .32, s * hull.B * .10, hull.H)), Vector((-hull.L * .42, s * hull.B * .25, hull.H * 1.08)); d = (b - a).normalized()
            p.log(a, b, .028, 'pine', n=4); p.board(b - d * .05, b + d * .46, .15, .03, (0, 0, 1), 'pine')


# ---------- the beach ----------
def weather_mast(k, H=6.2):
    """The cups measure the wind, and the paper plane shows where it comes from. The small light means that all of it arrives."""
    block(k, .85, .85, .55, (0, 0, -.2), col='granite', m='stone'); n = 5; z = H + .35
    for i in range(n): k.cyl(.095 - .008 * i, H / n, (0, 0, .35 + H / n * i), col=(RED, 'white')[i % 2], m='metal', n=8, b=0)
    for a in (20, 140, 260): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); bar(k, (1.7 * c, 1.7 * s, -.05), (0, 0, H * .72), .018, 'char', n=3)
    with k.at(.62, -.10, 0): block(k, .62, .44, 1.15, (0, 0, .05), col='white', m='metal'); block(k, .44, .03, .62, (0, -.23, .40), col=SEA, m='metal', leave=('back',)); k.ball(.06, (0, -.25, 1.10), col='signal', n=1, m='led', glow=1)
    with k.at(0, -.12, 2.05, rx=48): block(k, 1.25, .84, .06, (0, -.30, 0), col='white', m='metal'); block(k, 1.11, .70, .07, (0, -.30, 0), col='#27457c', m='glass', gloss=.8)
    bar(k, (-.75, 0, z - .35), (.75, 0, z - .35), .04, 'char')
    for x in (-.72, .72): bar(k, (x, 0, z - .35), (x, 0, z), .03, 'char')
    with loose(k, 'cups', -.72, 0, z):
        for a in (0, 120, 240):
            with k.at(rz=a): bar(k, (0, 0, 0), (.44, 0, 0), .028, 'char'); k.lathe([(0, 0), (.17, 0), (.155, .08), (.10, .15), (0, .18)], (.50, 0, 0), (-90, 0, 0), SUN, n=8, m='metal', smooth=60)
    with loose(k, 'vane', .72, 0, z):
        bar(k, (0, 0, 0), (0, 0, .16), .03, 'char')
        with k.at(0, 0, .28): dart(k, .85)
    k.ball(.075, (0, 0, z - .22), col='orange', n=1, m='led', glow=1); k.solid(0, 0, .8, h=3); k.solid(.62, -.10, .6, .45, h=1.2)

def beach_fire(k):
    """Somebody has made coffee here, and will be back in a moment."""
    for i in range(9): a = i * math.tau / 9; k.rock(.19, (.62 * math.cos(a), .62 * math.sin(a), .03), (1, 1, .8), ('stone', 'slate', 'granite')[i % 3], n=8, b=0, seed=i)
    k.cyl(.44, .05, (0, 0, .02), col='ember', m='led', glow=.75, n=10, b=0)
    for i in range(5): a = i * math.tau / 5 + .3; bar(k, (.42 * math.cos(a), .42 * math.sin(a), .04), (-.06 * math.cos(a), -.06 * math.sin(a), .52), .06, ('#5d4337', '#4a3730')[i % 2], 'wood', 5)
    with k.node('flames', k.point(0, 0), (0, 0, 0)):
        for i, (r, h, c) in enumerate(((.20, .74, 'orange'), (.15, .56, SUN), (.13, .48, 'orange'))): a = i * 2.2; k.lathe([(0, .10), (r, .24), (r * .7, h * .6), (0, h)], (.11 * math.cos(a), .11 * math.sin(a), 0), col=c, m='led', glow=.95, n=6, smooth=0)
    for a in (100, 220, 340): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); bar(k, (.98 * c, .98 * s, -.05), (-.10 * c, -.10 * s, 2.15), .04, WOOD, 'wood', 5)
    bar(k, (0, 0, 1.95), (0, 0, 1.36), .02, 'char', n=3); k.lathe([(0, .80), (.20, .80), (.24, .92), (.20, 1.10), (.10, 1.16), (.03, 1.22), (0, 1.22)], col=SEA, m='metal', n=10, gloss=.4)
    k.tube([(-.19, 0, 1.08), (-.16, 0, 1.30), (0, 0, 1.38), (.16, 0, 1.30), (.19, 0, 1.08)], .025, col='char', n=4, m='metal'); bar(k, (.20, 0, .94), (.36, 0, 1.12), .035, SEA)
    k.lamp(0, 0, .6, 8, 'ember', 1, .2, 1); k.spot('fire', 0, 0, .1); k.spot('smoke', 0, 0, 1.0); k.solid(0, 0, 1.4, h=1.8)
    for x, y, rz in ((-1.75, .35, 78), (.75, 1.75, -22)):
        with k.at(x, y, 0, rz=rz):
            k.cyl(.25, 1.75, (-.875, 0, .20), (0, 90, 0), '#8d6a50', b=0, n=9, m='wood'); k.solid(0, 0, 1.75, .5, h=.5)
            for e in (-1, 1): k.cyl(.215, .02, (e * .876, 0, .20), (0, 90, 0), '#e9c594', b=0, n=9, mid=True, m='wood')
    with k.at(-1.75, .35, .455, rz=78): block(k, .62, .56, .05, (.25, 0, 0), col=RED, m='cloth'); block(k, .62, .05, .34, (.25, -.27, -.30), col=RED, m='cloth')

def reeds(k, x, y, n=16, r=.8, seed=1):
    """Long blades that lean with the wind."""
    q = random.Random(seed); F, G = [], []
    for i in range(n):
        a, e = q.uniform(0, math.tau), r * math.sqrt(q.random()); px, py = x + e * math.cos(a), y + e * math.sin(a) * .7; z = max(float(ground(px, py)), -.4) - .05; h = q.uniform(1.1, 1.9) - min(z, 0); lx, ly = q.uniform(.05, .55), q.uniform(-.2, .1); t = q.uniform(0, math.pi); u, v = .035 * math.cos(t), .035 * math.sin(t)
        A, B, C, D, E = (px - u, py - v, z), (px + u, py + v, z), (px + lx * .3 - u, py + ly * .3 - v, z + h * .62), (px + lx * .3 + u, py + ly * .3 + v, z + h * .62), (px + lx, py + ly, z + h); side = [[A, B, D, C], [C, D, E]]; (F if i % 3 else G).extend(side + [f[::-1] for f in side])
        if i % 4 == 0: bar(k, (px + lx * .8, py + ly * .8, z + h * .84), (px + lx * 1.05, py + ly * 1.05, z + h * 1.06), .055, '#7a4b32', 'cloth', 5)
    flat(k, F, '#8fa24f', 'leaf'); flat(k, G, '#c9b35c', 'leaf')

def driftwood(k, x, y, rz, L=2.8, r=.15):
    """A trunk the sea has polished, with one branch left."""
    c, s = math.cos(math.radians(rz)), math.sin(math.radians(rz)); at = lambda u, v, h: (x + c * u - s * v, y + s * u + c * v, float(ground(x + c * u - s * v, y + s * u + c * v)) + h)
    k.tube([at(-L / 2, 0, .10), at(-L * .2, .12, .13), at(L * .12, .02, .20), at(L * .36, -.16, .42), at(L / 2, -.10, .78)], [r, r * 1.1, r * .9, r * .6, r * .25], col='#cfc4b4', m='wood', n=6, round=False)
    k.tube([at(-L * .12, .08, .20), at(-L * .16, .30, .46), at(-L * .26, .42, .70)], [r * .6, r * .45, r * .2], col='#cfc4b4', m='wood', n=5, round=False)
    with down(k, x, y): k.solid(0, 0, .5, h=.6)

def flowers(k, x, y, cols, n=11, r=.55, seed=1):
    """Tulips and daffodils, a little larger than they grow."""
    q = random.Random(seed); leaf = []
    for i in range(n):
        a, e = i * 2.4, r * math.sqrt((i + .5) / n); px, py = x + e * math.cos(a), y + e * math.sin(a); z = float(ground(px, py)) - .02; h = q.uniform(.34, .52); lx, ly = q.uniform(-.06, .06), q.uniform(-.06, .06); t = q.uniform(0, 3.1); u, v = .04 * math.cos(t), .04 * math.sin(t)
        bar(k, (px, py, z), (px + lx, py + ly, z + h), .02, '#5f8f3f', 'leaf', 3); k.lathe([(0, 0), (.065, .02), (.09, .09), (.06, .17), (0, .13)], (px + lx, py + ly, z + h - .02), col=cols[i % len(cols)], m='plain', n=6, smooth=0)
        f = [(px - u, py - v, z), (px + u, py + v, z), (px + v * 3.4, py - u * 3.4, z + h * .8)]; leaf += [f, f[::-1]]
    flat(k, leaf, '#6f9c46', 'leaf')


def build():
    k = Kit('start')
    with down(k, 9.7, -46.4, -67), k.at(k=1.25): sign(k)
    flowers(k, 8.9, -48.2, (SUN, 'white', SUN), 10, seed=2); flowers(k, 8.2, -44.2, (RED, SUN), 9, seed=4)
    with down(k, 25.6, -44.9, -60): hints(k)
    start_line(k); gate(k)
    with down(k, 11.4, -48.1): toy_car(k)
    with down(k, 10.9, -55.65, -108): milestone(k)
    with down(k, 15.9, -55.9, 176): mailbox(k)
    with k.at(*ROOT, 0, rz=WAY - 90): jetty(k)
    with k.node('boat', (21.9, -65.9, -.16), (0, 0, WAY + 176)): rowing_boat(k, Hull(4.3, 1.55, .56), ((0, .40, SEA), (.40, .80, 'white'), (.80, 1, SUN)))
    with down(k, 25.3, -57.2, 20): weather_mast(k)
    with down(k, 14.3, -58.9, 30): beach_fire(k)
    for x, y, n, s in ((3.2, -62.5, 18, 1), (5.4, -62.9, 14, 2), (23.0, -65.4, 14, 3), (-1.5, -62.4, 16, 4), (30.8, -66.4, 16, 5)): reeds(k, x, y, n, seed=s)
    driftwood(k, 9.6, -61.4, 14, 3.0); driftwood(k, 17.6, -61.2, -38, 2.3, .12)
    for i, (x, y, rz, s) in enumerate(((60.0, -45.5, -62, 3.6), (67.0, -40.5, -48, 3.0), (56.5, -52.5, -78, 2.5)), 1):       # where the first look down the road ends
        with k.node(f'paperboat{i}', (x, y, -.05 * s), (0, 0, rz)): paper_boat(k, s)
    for x, y, rz, s in ((13.0, -62.25, 40, .8), (15.6, -61.9, -20, .65), (11.6, -61.9, 100, .55)):                      # these three are still waiting for their turn
        with down(k, x, y, rz, .02), k.at(rx=9): paper_boat(k, s)
    for name, x, y in (('tree_pine', 30.6, -60.6), ('flowers', 5.2, -46.0), ('flowers', 25.4, -46.0)): k.spot(name, x, y, float(ground(x, y)))
    peel(k, lambda x, y: np.maximum(ground(x, y), 0)); k.save()      # what lies under water does not need paint either


if __name__ == '__main__': build()
