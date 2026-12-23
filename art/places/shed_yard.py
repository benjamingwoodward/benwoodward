"""The yard around the workshop: where the big robot arm stands, the test track, photo boards, a garden with hens, and all that stands about."""
from shed_bits import *
from shed_house import BEAM, CREAM, TEAL, framed, letters
from shed_machines import FLAME, INK, IRON, RUBBER, STEEL
from island import ground

YELLOW = '#f3bb2e'


# ---------- where the big arm works ----------
def pad(k, w, h):
    """A block of concrete with striped edges, for the big arm. Drawn around its middle, standing on the ground."""
    block(k, w, w, .5, (0, 0, h - .5), col='#d9cfba', m='plaster', skip='bk', sub=1.7); k.floor(0, 0, h, w, w)
    for side in (0, 90, -90):                                               # front, right, left
        with k.at(rz=side), k.at(0, -w / 2 - .02, h - .29): stripes(k, w, .28)

def stripes(k, w, h, step=.32):
    """Yellow and black, side by side along an edge that faces -y."""
    n = round(w / step); x = lambda i: min(max(i, 0), n) * w / n - w / 2
    for i in range(-1, n): P = list(dict.fromkeys([(x(i), 0, 0), (x(i + 1), 0, 0), (x(i + 2), 0, h), (x(i + 1), 0, h)])); k.mesh(P, [tuple(range(len(P)))], col=(YELLOW, BLACK)[i % 2], m='sign', smooth=0, keep=True)

def pallet(k, s=1.16, h=.15):
    """Crates stand on it."""
    block(k, s, s, .06, (0, 0, h - .06), col='#e0b06c', m='boards', skip='b')
    for x in (-1, 0, 1): block(k, .13, s - .04, h - .06, (x * (s / 2 - .08), 0, 0), col='#8a5630', m='wood', skip='btk')

def turntable(k, z, r, h):
    """The arm stands on an old cable drum."""
    k.cyl(r, .16, (0, 0, z), col='#b9793c', n=20, b=0, m='wood'); k.cyl(r * .66, h - .28, (0, 0, z + .16), col='#e0aa66', n=14, b=0, m='boards'); k.cyl(r, .14, (0, 0, z + h - .14), col='#b9793c', n=20, b=0, m='wood'); k.cyl(r + .012, .055, (0, 0, z + h - .10), col=YELLOW, n=20, b=0, m='metal')
    k.solid(0, 0, 2 * r, 0, h, z)

def big_gear(k, r, teeth, at=(0, 0, 0), d=.10, col='#c3ced8'):
    """A gear that lies flat."""
    w = math.tau / teeth; flat(k, [(q * math.cos((i + f) * w), q * math.sin((i + f) * w)) for i in range(teeth) for f, q in ((-.30, r * .93), (-.14, r * 1.05), (.14, r * 1.05), (.30, r * .93))], d, at, col=col, m='metal', gloss=.5)

def crate(k, s, number, paint):
    """A crate of wood with painted edges, drawn around its middle."""
    h, b, t = s / 2, s * .15, .045; block(k, s - 2 * t, s - 2 * t, s - 2 * t, col='#e2ac66', m='boards', skip='', mid=True)
    for i in range(4):
        with k.at(rz=90 * i), k.at(0, -h + t):
            for z in (-h + b / 2, h - b / 2): lath(k, (-h, z), (h, z), b, t, 0, paint)
            for x in (-h + b / 2, h - b / 2): lath(k, (x, -h + b), (x, h - b), b, t, 0, paint)
            if i % 2: lath(k, (-h + b, -h + b), (h - b, h - b), b * .9, t * .8, 0, paint)
            else: block(k, s * .54, .05, s * .54, (0, -.025, 0), col='#fbeccb', skip='k', mid=True, m='sign'); k.text(str(number), s * .54, .02, (0, -.06, 0), col=INK)
    for y in (-h + b / 2, h - b / 2): block(k, s - .01, b, t, (0, y, h - t), col=paint, m='wood', skip='b'); block(k, s - .01, b, t, (0, y, -h), col=paint, m='wood', skip='t')
    for x in (-h + b / 2, h - b / 2): block(k, b, s - 2 * b, t, (x, 0, h - t), col=paint, m='wood', skip='b')

def controls(k):
    """Where you drive the arm from: two levers, a dial, and a red button that you want to press."""
    block(k, .16, .16, .95, col=INK, skip='b'); block(k, .50, .50, .07, col='#4a4d57', skip='b', m='metal')
    with k.at(0, 0, .95, rx=24):
        block(k, 1.06, .62, .16, col=YELLOW, skip='', gloss=.35)
        for x in (-.36, .36): k.cyl(.085, .05, (x, -.06, .16), col=BLACK, n=8, b=0); rod(k, (x, -.06, .18), (x + .05, -.10, .42), .024, **STEEL); k.ball(.062, (x + .05, -.10, .45), col=BLACK, n=1, gloss=.6)
        k.cyl(.13, .03, (0, -.06, .16), col=WHITE, n=12, b=0); k.cyl(.10, .07, (0, -.06, .18), col='#e0301e', n=12, b=0, gloss=.6); block(k, .34, .12, .02, (0, .20, .16), col='#8dffa6', glow=.7, m='led', skip='b')
    k.tube([(.0, .06, .40), (.10, .34, .10), (.5, .7, .03), (1.0, .75, .03)], .034, col=BLACK, n=4); k.solid(0, 0, .8, .5, 1.1)

def warning(k, w=2.3, h=.96):
    """A sign beside the road, painted by hand."""
    for s in (1, -1): block(k, .13, .12, 2.02, (s * .82, .10, -1.40), col=CREAM, m='wood', skip='b', sub=1.2); k.solid(s * .82, .1, .2, .2, 2, -1.4)
    block(k, w, .07, h, col=YELLOW, m='wood', skip='', mid=True); [lath(k, a, b, .09, .03, -.055, BLACK) for a, b in (((-w / 2, h / 2 - .045), (w / 2, h / 2 - .045)), ((-w / 2, -h / 2 + .045), (w / 2, -h / 2 + .045)), ((-w / 2 + .045, -h / 2 + .09), (-w / 2 + .045, h / 2 - .09)), ((w / 2 - .045, -h / 2 + .09), (w / 2 - .045, h / 2 - .09)))]
    letters(k, 'ROBOT', .37, (0, -.035, .19), BLACK, 3, 4, .04); letters(k, 'AT WORK', .31, (0, -.035, -.20), BLACK, 3, 8, .03)

def floodlight(k, at, aim, tilt=38):
    """A work light that shines up at the arm. aim: the direction it faces, in degrees."""
    with k.at(*at, rz=aim): block(k, .08, .08, .22, skip='b', **IRON); k.box(.34, .16, .26, (0, 0, .30), (-tilt, 0, 0), YELLOW, b=0, m='metal'); block(k, .26, .02, .18, (0, -.075, .36), (-tilt, 0, 0), '#ffe9c0', 'kb', glow=1, m='led')


# ---------- photos ----------
def easel(k, id, w, h, col, low=.52, tilt=15):
    """A photo on a painter's easel, low enough that nobody has to look around it."""
    wood = dict(m='wood', n=5); top = low + h; pine, peak = '#e0aa62', top + .42
    with k.at(rx=-tilt):
        for s in (1, -1): rod(k, (s * (w / 2 - .02), .08, -.06), (s * .10, .08, peak), .046, pine, **wood)
        with k.at(0, .035, low + h / 2): framed(k, id, w, h, col, back=True)
        block(k, w + .46, .20, .08, (0, -.04, low - .20), col=pine, m='wood', skip=''); block(k, .22, .14, .20, (0, .0, top + .10), col=pine, m='wood', skip='')
    lean = math.radians(tilt); rod(k, (0, .08 + (peak - .1) * math.sin(lean), (peak - .1) * math.cos(lean)), (0, 1.25, -.06), .046, pine, **wood); k.solid(0, .3, w + .2, .8, 1.6)


# ---------- the test track ----------
def track(k, a=3.05, b=1.95, lane=.88):
    """Drawn with chalk: a lane between two ovals with a start line and an arrow, and room in the middle for the electric car."""
    oval = lambda p, q, n=22: [((abs(math.cos(t)) ** .72) * math.copysign(p, math.cos(t)), (abs(math.sin(t)) ** .72) * math.copysign(q, math.sin(t))) for t in (i * math.tau / n for i in range(n))]
    chalk(k, oval(a, b), .13, closed=True, fine=1); chalk(k, oval(a - lane, b - lane * .85), .11, closed=True, seed=5, fine=1)
    for i in range(4):
        for j in range(2): patch(k, [(-.10, -.10), (.10, -.10), (.10, .10), (-.10, .10)], (a - .74 + i * .20, -.10 + j * .20, .05), col=(WHITE, BLACK)[(i + j) % 2], m='sign')
    x = -a + lane / 2
    for P in ([(x, .70), (x, -.55)], [(x - .24, -.22), (x, -.58), (x + .24, -.22)]): chalk(k, P, .12, fine=1, seed=7)
    tire(k, (1.35, -b - .34, 0), CREAM); k.solid(1.35, -b - .34, .8, 0, .25)

def tire(k, at, col, r=.40, w=.22): k.lathe([(r * .56, .02), (r * .86, 0), (r, w * .28), (r, w * .72), (r * .86, w), (r * .56, w - .02), (r * .56, .02)], at, col=col, n=14, smooth=50)

def charger(k, to):
    """A post with a cable for the electric car, and a little sun on top that feeds it."""
    block(k, .30, .22, 1.35, col='#f3eee3', skip='b', gloss=.3); block(k, .34, .26, .10, (0, 0, 1.35), col=TEAL, skip='b'); block(k, .18, .02, .16, (0, -.11, 1.02), col='#8dffa6', skip='kb', glow=.9, m='led'); k.slab([(-.02, .19), (.07, .03), (.0, .03), (.03, -.17), (-.07, .01), (.0, .01)], .02, (0, -.12, .68), col='orange', b=0)
    k.tube([(.15, 0, .80), (.42, -.06, .62), (.46, -.20, .10), *to], .034, col='orange', n=4); k.lamp(0, -.30, 1.1, 1.6, '#9dffb4', .20, .06, 0); rod(k, (0, 0, 1.4), (0, 0, 1.95), .03, **STEEL); block(k, .80, .56, .05, (0, .02, 1.95), (34, 0, 0), '#17397d', '', m='metal', gloss=.9); k.solid(0, 0, .4, .3, 1.5)

def bench(k, w=2.9, d=1.05, h=.84):
    """The test bench, out here because the wind tunnel is too loud for the hall."""
    block(k, w, d, .10, (0, 0, h - .10), col='#d08f4c', m='boards', skip='')
    for sx in (1, -1):
        for sy in (1, -1): block(k, .13, .13, h - .1, (sx * (w / 2 - .16), sy * (d / 2 - .12), 0), col=BEAM, m='wood', skip='bt')
        block(k, .08, d - .3, .12, (sx * (w / 2 - .16), 0, .22), col=BEAM, m='wood')
    block(k, w - .4, .10, .12, (0, 0, .22), col=BEAM, m='wood'); k.solid(0, 0, w, d, h)

def oil_drum(k, at, col, stripe, rz=0, lying=False):
    r, h = .31, .90
    with k.at(*at, rz=rz, rx=90 if lying else 0): k.lathe([(0, .02), (r, 0), (r, h * .32), (r + .02, h * .345), (r, h * .37), (r, h * .64), (r + .02, h * .665), (r, h * .69), (r, h), (r * .92, h), (r * .92, h - .03), (0, h - .03)], col=col, m='metal', n=14, gloss=.4, smooth=30); k.cyl(r + .012, h * .27, (0, 0, h * .37), col=stripe, n=14, b=0, m='metal', gloss=.4); k.cyl(.055, .03, (.14, .08, h - .03), n=6, b=0, **STEEL)
    k.solid(at[0], at[1], .7, 0, .9)

def bicycle(k):
    """Leans against the door. Its basket carries tomorrow's parts."""
    red = dict(col='#e0301e', m='metal', gloss=.5, n=5); r = .35; w, f = (-.52, r), (.52, r)
    for x, z in (w, f):
        k.tube([(x + r * math.cos(i * math.tau / 16), 0, z + r * math.sin(i * math.tau / 16)) for i in range(16)], .030, col=RUBBER, n=4, closed=True, round=False); k.tube([(x + (r - .05) * math.cos(i * math.tau / 12), 0, z + (r - .05) * math.sin(i * math.tau / 12)) for i in range(12)], .018, col=CREAM, n=3, closed=True, round=False)
        for i in range(4): a = i * math.pi / 4 + .3; rod(k, (x - (r - .05) * math.cos(a), 0, z - (r - .05) * math.sin(a)), (x + (r - .05) * math.cos(a), 0, z + (r - .05) * math.sin(a)), .009, '#c3ced8', 3)
        k.cyl(.04, .10, (x, 0, z), (90, 0, 0), n=6, b=0, mid=True, **STEEL)
    P = dict(bb=(-.08, 0, .30), seat=(-.22, 0, .78), head=(.36, 0, .82), low=(.39, 0, .70), saddle=(-.26, 0, .94), stem=(.33, 0, .98))
    for a, b, q in (('bb', 'seat', .026), ('seat', 'head', .026), ('bb', 'low', .030), ('stem', 'low', .026)): rod(k, P[a], P[b], q, **red)
    rod(k, P['low'], (f[0], 0, f[1]), .024, **red); rod(k, P['bb'], (w[0], 0, w[1]), .020, **red); rod(k, P['seat'], (w[0], 0, w[1]), .018, **red); rod(k, P['seat'], P['saddle'], .018, **STEEL)
    block(k, .30, .15, .07, (-.28, 0, .93), col='#7a4524', skip='', top=(.8, .7), m='cloth'); k.tube([(.30, -.28, 1.02), (.36, -.24, 1.05), (.33, 0, .99), (.36, .24, 1.05), (.30, .28, 1.02)], .018, n=4, round=False, **STEEL); [k.tube([(.22, s * .30, 1.01), (.33, s * .27, 1.03)], .028, col='#7a4524', n=5, round=False) for s in (1, -1)]
    k.lathe([(.13, 0), (.19, .24), (.17, .24), (.12, .03), (0, .03)], (.62, 0, .74), col='#d9a55c', n=8, m='cloth', smooth=20); block(k, .14, .12, .16, (.62, .02, .84), (0, 0, 20), '#2f78c4', 'b'); k.cyl(.10, .02, (-.08, -.05, .30), (90, 0, 0), n=10, b=0, **STEEL); rod(k, (-.08, -.08, .30), (.02, -.08, .16), .016, **STEEL); block(k, .10, .09, .03, (.02, -.13, .145), col=BLACK, skip='')
    k.tube([(w[0] + (r + .055) * math.cos(math.radians(a)), 0, r + (r + .055) * math.sin(math.radians(a))) for a in (20, 60, 100, 140, 180)], .030, n=4, round=False, col='#e0301e', m='metal', gloss=.5)


# ---------- the garden ----------
def sunflower(k, x, y, h, face, r=.25, seed=1):
    """face: the direction it looks, in degrees. They all follow the morning sun."""
    q = random.Random(seed); a = math.radians(face); z = ground(x, y); u, v = math.cos(a), math.sin(a); top = (x + .10 * u, y + .10 * v, z + h); k.tube([(x, y, z - .05), (x - .05 * u, y - .05 * v, z + h * .55), top], .030, col='#5d8a35', n=4, m='leaf')
    for i in range(4):
        b, zz, s = a + 1.1 + i * 2.3, z + h * (.24 + .15 * i), .30 - .03 * i; c, d = math.cos(b), math.sin(b); both(k, [(x, y, zz), (x + s * .55 * c - .13 * d, y + s * .55 * d + .13 * c, zz + .12), (x + s * 1.2 * c, y + s * 1.2 * d, zz - .02), (x + s * .55 * c + .13 * d, y + s * .55 * d - .13 * c, zz + .12)], [(0, 1, 2, 3)], col=('#4f8a35', '#5f9a3c')[i % 2], m='leaf')
    with k.at(*top, rz=face + 90, rx=q.uniform(4, 16)):
        n = 13; V, F = [], []                                               # every petal is a slim piece of its own, so that it becomes one stroke
        for i in range(n):
            b, L, y = i * math.tau / n, r * q.uniform(1.05, 1.22), -.05 + .03 * (i % 2); c, d = math.cos(b), math.sin(b); F.append(tuple(len(V) + j for j in range(6)))
            V += [(t * c - w * d, y + .10 * t, t * d + w * c) for t, w in ((r * .36, -.028), (r * .72, -.046), (L, -.012), (L, .012), (r * .72, .046), (r * .36, .028))]
        both(k, V, F, col=('#ffc41f', '#fbb116')[seed % 2], m='leaf'); k.lathe([(0, .075), (r * .34, .06), (r * .50, .0), (r * .30, -.04), (0, -.05)], (0, -.02, 0), (90, 0, 0), '#5b3318', n=9, m='leaf')

def garden(k, x, y, rz, face):
    """Sunflowers, pumpkins, a fence made from what was left over, and a scarecrow that used to be a robot."""
    w, d = 4.6, 2.6; z = ground(x, y); q = random.Random(4); a = math.radians(rz); at = lambda u, v: (x + u * math.cos(a) - v * math.sin(a), y + u * math.sin(a) + v * math.cos(a))
    with k.at(x, y, z, rz=rz):
        for v in (-.45, .72): block(k, w - .5, .78, .20, (0, v, -.02), col='#5d3a26', m='cloth', skip='b', top=(.97, .78))
        n = 21
        for i in range(n): u = -w / 2 + i * w / (n - 1); h = .74 + .07 * math.sin(i * 2.1) + (.08 if i % 5 == 0 else 0); k.slab([(-.055, 0), (.055, 0), (.055, h - .06), (0, h), (-.055, h - .06)], .035, (u, -d / 2, 0), (0, q.uniform(-2, 2), 0), (WHITE, WHITE, '#f6e2b8', WHITE, '#8fc4de', WHITE, WHITE)[i % 7], 0, m='wood')
        for zz in (.20, .54): rod(k, (-w / 2, -d / 2 + .05, zz), (w / 2, -d / 2 + .05, zz), .034, WHITE, 4, 'wood')
        for i in range(8): v = -d / 2 + .30 + i * .30; k.slab([(-.055, 0), (.055, 0), (.055, .66), (0, .72), (-.055, .66)], .035, (w / 2, v, 0), (0, q.uniform(-2, 2), 90), (WHITE, '#f6e2b8', WHITE)[i % 3], 0, m='wood')
        for zz in (.20, .54): rod(k, (w / 2 - .05, -d / 2, zz), (w / 2 - .05, d / 2 - .1, zz), .034, WHITE, 4, 'wood')
        for u, v, r in ((-1.6, -.45, .24), (-.75, -.52, .18), (.35, -.40, .27), (1.45, -.50, .21)): k.ball(r, (u, v, .16 + r * .55), k=(1.15, 1.15, .85), col='#f07f22', n=2, m='leaf'); rod(k, (u, v, .16 + r * 1.2), (u + .04, v, .16 + r * 1.65), .03, '#4f8a35', 4, 'leaf'); leaves(k, (u + .34, v + .05, .16), (.22, .20, .22), 5, .12, seed=int(r * 90))
        with k.at(-.15, .74, .1, rz=14): scarecrow(k)
        k.solid(0, -d / 2, w, .2, .7); k.solid(w / 2, 0, .2, d, .7)
    for i in range(9): u = -w / 2 + .35 + i * .50; sunflower(k, *at(u, 1.0 + .22 * (i % 2)), q.uniform(1.85, 2.55), face + q.uniform(-14, 14), q.uniform(.25, .33), i)

def scarecrow(k):
    """Retired, and good with crows: a bucket for a head, two bulbs for eyes, an old shirt, and a hand that still opens."""
    rod(k, (0, 0, 0), (0, 0, 1.75), .05, BEAM, 5, 'wood'); rod(k, (-.78, 0, 1.28), (.78, 0, 1.36), .042, BEAM, 5, 'wood'); k.slab([(-.28, .62), (.28, .62), (.22, 1.42), (-.22, 1.42)], .22, (0, 0, 0), col='#c1392b', b=0, m='cloth')
    for s in (1, -1): k.lathe([(.10, 0), (.13, .40), (.0, .40)], (s * .22, 0, 1.31), (0, s * 90, 0), '#c1392b', n=7, m='cloth'); [rod(k, (s * .76, 0, 1.33), (s * (.96 - .03 * abs(j)), 0, 1.33 + j * .10), .026, **STEEL) for j in (-1, 0, 1)]
    for z in (.78, 1.08): block(k, .56, .23, .07, (0, 0, z), col='#f6d9a0', m='cloth', skip='bt')
    k.lathe([(0, 0), (.17, 0), (.21, .36), (0, .36)], (0, 0, 1.52), col='#b9c6d2', n=10, m='metal', gloss=.5, smooth=30); k.cyl(.225, .04, (0, 0, 1.86), n=10, b=0, **STEEL); block(k, .24, .02, .05, (0, -.195, 1.62), col=BLACK, skip='k')
    for s in (1, -1): k.cyl(.055, .06, (s * .085, -.17, 1.76), (90, 0, 0), BLACK, n=8, b=0); k.ball(.042, (s * .085, -.235, 1.76), col='lamp', n=1, glow=1, m='led')
    k.lathe([(.36, 0), (.20, .05), (.17, .22), (0, .25)], (0, .02, 1.88), (6, 5, 0), '#e8c367', n=10, m='cloth', smooth=30); k.cyl(.19, .05, (0, .02, 1.93), (6, 5, 0), '#c1392b', n=10, b=0, m='cloth')

def hen(k, name, at, rz, col, size=1.25):
    """A hen. `name` turns around z and hops along z; its head nods around x."""
    wing = '#fbf3e4' if col != '#fbf3e4' else '#ead9bd'; s = size
    with k.node(name, at, (0, 0, rz)), k.at(k=s):
        loft(k, [[(w * x, y, z + h * v) for x, v in ((-.6, -.8), (.6, -.8), (1, 0), (.55, .85), (-.55, .85), (-1, 0))] for y, z, w, h in ((-.20, .30, .055, .08), (-.12, .26, .115, .125), (.04, .235, .13, .125), (.16, .28, .085, .095), (.27, .40, .03, .085))], col=col, m='leaf', smooth=60)
        for x in (1, -1): k.ball(.10, (x * .115, .03, .25), (14, 0, 0), (.35, 1.25, .75), wing, n=1, m='leaf'); rod(k, (x * .05, .02, .13), (x * .05, .0, .0), .012, '#f0a030', 3, 'plain'); block(k, .06, .11, .015, (x * .05, -.03, 0), col='#f0a030', skip='b')
        for i, a in enumerate((52, 72, 92)): k.slab([(-.02, 0), (.02, 0), (.045, .17), (0, .21), (-.03, .17)], .02, (0, .23, .36), (a - 90, 0, 0), wing if i == 1 else col, 0, m='leaf')
    with k.node(name + '_head', (0, -.17 * s, .34 * s), (0, 0, 0), name), k.at(k=s):
        loft(k, [[(r * math.cos(i * math.tau / 6), y + r * math.sin(i * math.tau / 6), z) for i in range(6)] for z, y, r in ((-.04, .02, .075), (.05, -.01, .055), (.11, -.02, .060), (.165, -.015, .035))], col=col, m='leaf', smooth=60); k.slab([(.05, -.02), (.05, .05), (.02, .035), (0, .06), (-.025, .03), (-.05, .035), (-.05, -.02)], .025, (0, -.015, .17), (0, 0, 90), '#e0301e', 0, m='cloth')
        k.lathe([(.022, 0), (0, .06)], (0, -.07, .105), (90, 0, 0), '#f0a030', n=4); k.ball(.024, (0, -.075, .06), k=(.7, .6, 1.3), col='#e0301e', n=1); [k.ball(.012, (x * .05, -.05, .125), col=BLACK, n=1, gloss=.9) for x in (1, -1)]

def pole(k, x, y, h):
    """Holds one end of a string of lights."""
    z = ground(x, y); k.cyl(.065, h, (x, y, z), col=CREAM, n=6, b=0, sub=1.6, m='wood'); k.ball(.09, (x, y, z + h + .03), col=FLAME, n=1); k.solid(x, y, .25, 0, h); return x, y, z + h - .05

def garland(k, a, b, sag, n, lamps=()):
    """Warm bulbs on a sagging wire. lamps: which of them really give light."""
    a, b = Vector(a), Vector(b); P = [a.lerp(b, i / n) - Vector((0, 0, sag * 4 * (i / n) * (1 - i / n))) for i in range(n + 1)]; k.tube([tuple(p) for p in P], .016, col=BLACK, n=3, round=False)
    for i, p in enumerate(P[1:-1]): k.ball(.075, (p.x, p.y, p.z - .12), k=(1, 1, 1.25), col='lamp', n=1, glow=1, m='led'); k.cyl(.035, .06, (p.x, p.y, p.z - .06), col=BLACK, n=5, b=0); (k.lamp(p.x, p.y, p.z - .16, 4.2, 'lamp', .7, .07, .7) if i in lamps else None)
