"""Three hackathons, at 15, 19 and 22: three tents on the cliff, each bigger and better equipped than the last, a stage between them, and the billboard.

    python places/hack.py          writes build/hack.npz

It is a golden evening in autumn and somebody will be up all night. Nobody is in the picture, but the chairs are still warm.
Everything opens toward the driver, who comes from the east. All tents are drawn with their open front at -y.
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0])
from north import *
from island import ground

k, LEVEL = Kit('hack'), 4.6
POST, TOP, BODY, CLOTH = 'oak', 'pine', 'navy', '#ffbe62'  # timber, table tops, the dark sides of the big numbers, canvas with a lamp behind it


# ---------- numbers ----------
DIGITS = {'1': [(-.17, .78), (.05, .99), (.05, -.085)],
          '2': [(-.27, .70), (-.22, .87), (-.06, .97), (.12, .96), (.25, .84), (.26, .67), (.17, .50), (-.27, .04), (.31, .04)],
          '5': [(.27, .95), (-.19, .95), (-.23, .54), (-.06, .62), (.12, .59), (.25, .46), (.28, .30), (.21, .13), (.06, .04), (-.10, .04), (-.26, .13)],
          '9': [(-.18, .04), (.02, .06), (.18, .22), (.27, .46), (.28, .72)] + arc(.02, .70, .26, 5, 335, 11, .27)}
def shorter(line, by):
    """The same line, but both ends stop a little earlier."""
    a, b, c, d = (Vector(line[i]) for i in (0, 1, -2, -1)); return [tuple(a + (b - a).normalized() * by), *line[1:-1], tuple(d + (c - d).normalized() * by)]

def number(text, h, at, rz=0, body=BODY, face='#ffe3b0', glow=.7, deep=.24, tilt=(0, 0)):
    """An age, h meters tall, standing on `at`: deep dark letters with a lit face. tilt: how crooked each digit hangs, in degrees."""
    with k.at(*at, rz=rz):
        for i, c in enumerate(text):
            with k.at((i - (len(text) - 1) / 2) * h * .74, 0, h * .085, ry=tilt[i]):
                for line, w, d, y, col, lit in ((DIGITS[c], .25, deep, 0, body, 0), (shorter(DIGITS[c], .055), .135, .03, -deep / 2 - .01, face, glow)): band(k, [(x * h, z * h) for x, z in line], h * w, d, at=(0, y, 0), col=col, m='sign', glow=lit, smooth=50)
        k.lamp(0, -deep / 2 - .55, h * .25, 3.5 + h * 1.8, 'lamp', .8 + h * .5, .08, 0)


def rounded(w, h, r, n=5):
    """A rectangle with round corners as a line of points, with its middle at 0."""
    return [(x + r * math.cos(t), y + r * math.sin(t)) for x, y, a in ((w / 2 - r, h / 2 - r, 0), (r - w / 2, h / 2 - r, 90), (r - w / 2, r - h / 2, 180), (w / 2 - r, r - h / 2, 270)) for t in (math.radians(a + 90 * i / n) for i in range(n + 1))]

def spaced(line, gap):
    """Points on a closed line, all the same way apart."""
    P = [Vector(p) for p in line]; legs = [(a, b, (b - a).length) for a, b in zip(P, P[1:] + P[:1])]; whole = sum(l for *_, l in legs); n = round(whole / gap); out = []
    for i in range(n):
        s = whole * i / n
        for a, b, l in legs:
            if s <= l: out.append(tuple(a.lerp(b, s / l) if l else a)); break
            s -= l
    return out


# ---------- small things that people leave behind ----------
def table(w, d, at, rz=0, h=.74, col=TOP, legs=POST):
    with k.at(*at, rz=rz):
        k.box(w, d, .06, (0, 0, h), col=col, m='wood', b=.010, seg=1)
        for s in (1, -1):
            x = s * (w / 2 - .30)
            for t in (1, -1): k.tube([(x, t * .04, h), (x, t * (d / 2 - .06), 0)], .035, col=legs, n=5, round=False, m='wood')
            k.tube([(x, -d * .30, h * .38), (x, d * .30, h * .38)], .026, col=legs, n=4, round=False, m='wood')

def chair(at, rz=0, col='orange', fallen=False, coat=None):
    """A folding chair. The sitter looks to +y."""
    with k.at(*at, rz=rz), k.at(0, 0, .23 if fallen else 0, rx=-88 if fallen else 0):
        k.box(.44, .42, .05, (0, 0, .43), (3, 0, 0), col, m='wood', b=.014, seg=1); k.box(.44, .045, .30, (0, -.24, .60), (10, 0, 0), col, m='wood', b=.014, seg=1)
        for s in (1, -1): k.tube([(s * .21, -.26, .92), (s * .21, .20, 0)], .020, col='char', n=4, round=False, m='metal'); k.tube([(s * .21, .20, .44), (s * .21, -.22, 0)], .020, col='char', n=4, round=False, m='metal')
        if coat: soft(k, .56, .20, .52, (0, -.27, .44), (8, 0, 0), coat, n=2, edge=.5); [k.tube([(s * .24, -.27, .86), (s * .33, -.22, .60), (s * .30, -.16, .34)], .055, col=coat, n=5, m='cloth') for s in (1, -1)]

def pizza(at, rz=0, left=5):
    """left: how many of the eight slices nobody has taken yet."""
    with k.at(*at, rz=rz):
        k.box(.46, .46, .05, col='#d9c3a0', b=0)
        with k.at(0, .23, .05, rx=-104): k.box(.46, .035, .46, (0, 0, 0), (0, 0, 0), '#e6d3b2', b=0)
        a = math.tau * left / 8; P = [(0, 0)] + [(.19 * math.cos(a * i / 8), .19 * math.sin(a * i / 8)) for i in range(9)]
        k.mesh([(x, y, .062) for x, y in P] + [(x, y, .05) for x, y in P], [tuple(range(10))] + [(i, (i + 1) % 10, 10 + (i + 1) % 10, 10 + i) for i in range(10)], col='#e8a83c', smooth=0)
        for i in range(left): b = (i + .5) * math.tau / 8; k.cyl(.034, .008, (.12 * math.cos(b), .12 * math.sin(b), .062), col='#b8321f', n=6, b=0)

def cans(at, rows=3, cols=('orange', 'signal', 'mint'), rz=0):
    """The pyramid of the night."""
    q = random.Random(rows)
    with k.at(*at, rz=rz):
        for r in range(rows):
            for i in range(rows - r): c = q.choice(cols); x = (i - (rows - r - 1) / 2) * .105; k.cyl(.048, .145, (x, 0, r * .147), col=c, n=7, b=0, gloss=.6, m='metal')

def backpack(at, rz=0, col='red'):
    with k.at(*at, rz=rz): soft(k, .38, .26, .50, col=col, n=2, edge=.36); soft(k, .30, .14, .24, (0, -.14, .04), col=col, n=2, edge=.36); k.tube([(-.05, 0, .49), (0, 0, .56), (.05, 0, .49)], .014, col='char', n=4)

def sleeping_bag(at, rz=0, col='red', lining='mustard'):
    with k.at(*at, rz=rz):
        k.box(.78, 1.95, .06, col='sage', b=.02, seg=1, m='cloth'); soft(k, .74, 1.75, .26, (0, -.06, .05), col=col, n=3, edge=.36); soft(k, .50, .30, .18, (.02, .74, .10), (0, 0, 8), 'white', n=2, edge=.38)
        with k.at(-.16, .44, .27, rz=24, ry=-8): k.box(.46, .40, .05, (0, 0, -.04), col=lining, b=.02, seg=1, m='cloth')

def pendant(x, y, top, z, col=BODY, r=.20, p=1.1, reach=6):
    """A lamp on a cord."""
    k.tube([(x, y, top), (x, y, z + r * .8)], .014, col='char', n=3, round=False); k.lathe([(.03, r * .85), (r * .35, r * .75), (r, 0), (r - .03, 0), (r * .3, r * .62), (0, r * .62)], (x, y, z), col=col, n=12, m='metal'); k.ball(r * .36, (x, y, z + r * .12), col='lamp', n=1, glow=1, m='led'); k.lamp(x, y, z - .10, reach, p=p, size=.09, halo=.8)

def cable(points, col='orange', r=.028):
    """Power, on the shortest way that looked good at two in the morning."""
    k.tube([(x, y, r * .7) for x, y in points], r, col=col, n=5)

def rug(w, d, at, rz=0, cols=('#a5332a', 'cream', '#b8402f')):
    with k.at(*at, rz=rz):
        for i, c in enumerate(cols): s = i * .13; k.box(w - 2 * s, d - 2 * s, .012, (0, 0, i * .004), col=c, m='cloth', b=0)

def wall(a, b, h, inside, n, glow, belly=.06):
    """A cloth wall between two points on the floor. inside: the direction it is seen from. The lamps make it glow like a lantern."""
    a, b, face = Vector((*a, 0)), Vector((*b, 0)), Vector((*inside, 0)); sheet(k, lambda u, v: tuple(a.lerp(b, u) - face * belly * math.sin(u * n * 2.6) + Vector((0, 0, h - (h - .03) * v))), [CLOTH] * n, 2, 3, .02, tuple(face), glow=glow)

def whiteboard(at, rz, w=1.9, h=1.2):
    """What they were going to build, before the pizza came."""
    with k.at(*at, rz=rz):
        for s in (1, -1): k.tube([(s * (w / 2 - .1), .03, .82), (s * (w / 2 - .1), .03, .14)], .028, col='steel', n=5, round=False, m='metal'); k.tube([(s * (w / 2 - .1), -.30, .06), (s * (w / 2 - .1), .03, .16), (s * (w / 2 - .1), .36, .06)], .028, col='steel', n=5, round=False, m='metal')
        k.box(w + .10, .05, h + .10, (0, .03, .78), col='steel', m='metal', b=.010, seg=1); k.box(w, .01, h, (0, -.002, .83), col='white', b=0); k.box(w * .5, .10, .03, (0, -.05, .76), col='steel', b=0)
        with k.at(0, 0, .83): sketch()

def sketch():
    """A phone, an arrow, a round thing, and a lot of sticky notes: it will change the world."""
    line = lambda P, col='#24407a', w=.05, **q: band(k, P, w, .006, col=col, at=(0, -.010, 0), **q)
    line([(-.80, .28), (-.80, .98), (-.42, .98), (-.42, .28)], closed=True); line([(-.72, .82), (-.50, .82)], 'orange', .05); line([(-.72, .68), (-.54, .68)]); line([(-.72, .56), (-.50, .56)])
    line([(-.32, .62), (-.02, .62)], 'red'); line([(-.12, .70), (-.02, .62), (-.12, .54)], 'red'); line(arc(.24, .62, .17, 0, 330, 9), 'teal', closed=True); line([(.16, .54), (.24, .70), (.32, .54)], 'teal')
    notes((.62, .66), 3, 3)

def notes(at, nx, nz, size=.17, gap=.195, seed=3):
    """Sticky notes, never quite straight."""
    q = random.Random(seed)
    for i in range(nx * nz):
        if q.random() < .12: continue
        with k.at(at[0] + (i % nx - (nx - 1) / 2) * gap, -.016 - .004 * (i % 2), at[1] + (i // nx - (nz - 1) / 2) * gap, ry=q.uniform(-7, 7)): marks(k, [(0, 0, size, size, q.choice(('#ffd84d', '#ff9f5a', '#8fd3e8', '#ffd84d', '#f08aa0', '#a8dc8e')))])

def coffee(at, rz=0):
    """The most important machine of the night."""
    with k.at(*at, rz=rz):
        k.box(.46, .42, .56, col='red', m='metal', b=.03, seg=1, gloss=.6); k.box(.34, .03, .22, (0, -.205, .20), col='black', b=0); k.box(.40, .34, .05, (0, -.05, .56), col='silver', m='metal', b=0); k.lathe([(0, 0), (.075, 0), (.085, .09), (.055, .15), (0, .15)], (0, -.27, .06), col='#4a2a1a', n=9, gloss=.8); k.box(.30, .22, .05, (0, -.28, .0), col='silver', m='metal', b=0)
        marks(k, [(-.12, .47, .05, .05, 'orange'), (0, .47, .05, .05, 'lamp'), (.12, .47, .05, .05, '#8fe0a0')], -.213, 'led', .9); k.spot('steam', 0, -.27, .28)


# ---------- 15: a borrowed tarp ----------
def tent15():
    """Four poles, a blue tarp with patches, and a door for a table."""
    w, d, ridge, low = 2.25, 3.5, 3.05, .42
    slope = lambda s: lambda u, v: (s * v * w * (ridge - low) / ridge - s * .10 * math.sin(math.pi * v), -d / 2 - .15 + (d + .3) * u, ridge + .03 - (ridge - low) * v - .09 * math.sin(math.pi * u) * (1 - v) - .10 * math.sin(math.pi * v))
    for y in (-d / 2, d / 2 - .1):
        for s in (1, -1): k.tube([(s * (w + .12), y - s * .05, -.1), (-s * .72, y - s * .05, ridge + .98)], .058, col=POST, n=7, round=False, m='wood')
    k.tube([(0, -d / 2 - .45, ridge - .02), (0, d / 2 + .3, ridge - .02)], .052, col=POST, n=7, round=False, m='wood')
    for s in (1, -1):
        f = slope(s); sheet(k, f, ['duck', '#6f97a3', 'duck'], 2, 6, .03, (s, 0, 1), glow=.035)
        for u in (0, .5, 1): p = Vector(f(u, .995)); k.tube([tuple(p), (s * (w + .55), p.y * 1.12, .03)], .015, col='cream', n=3, round=False); k.tube([(s * (w + .52), p.y * 1.12, .16), (s * (w + .60), p.y * 1.12, -.1)], .026, col=POST, n=5, round=False, m='wood')
        for u0, v0, du, dv, col in (((.14, .30, .20, .26, 'mustard'), (.62, .56, .16, .20, 'red')) if s < 0 else ((.40, .22, .20, .22, 'red'), (.70, .62, .18, .20, 'cream'))):
            sheet(k, lambda u, v: tuple(Vector(f(u0 + du * u, v0 + dv * v)) + Vector((s * .018, 0, .018))), [col], 1, 1, .016, (s, 0, 1), glow=.03)
    sheet(k, lambda u, v: ((u - .5) * 2 * (w * .80) * max(v, .03), d / 2 - .25 + .05 * math.sin(u * 9) * v, ridge - .06 - (ridge - .06) * v), [CLOTH] * 3, 2, 4, .02, (0, -1, 0), glow=.075)
    # inside
    rug(2.7, 2.4, (0, -.15, .01)); k.solid(0, 0, 3.4, 3.2, 3)
    with k.at(0, .10, 0, rz=3):                                                             # an old door on two trestles
        for x in (-.72, .72):
            for t in (1, -1): k.tube([(x, t * .05, .74), (x + .06, t * .36, 0)], .032, col='pine', n=5, round=False, m='wood')
            k.box(.10, .66, .06, (x, 0, .70), col='pine', m='wood', b=0)
        k.box(2.05, .84, .06, (0, 0, .76), col='mint', m='wood', b=.008, seg=1); k.ball(.05, (.94, -.02, .85), col='gold', n=1, m='metal')
        laptop(k, (-.42, .06, .82), 10, page=1, col='graph', s=1.45); laptop(k, (.36, .10, .82), -14, page=2, col='graph', s=1.35); cans((.88, .22, .82), 3, rz=-20); pizza((.0, -.24, .82), 16, 3); mug(k, (-.82, -.22, .82), 'red', 1.9); k.spot('steam', -.82, -.22, 1.02)
        with k.at(-.88, .26, .82): k.tube([(0, 0, 0), (-.02, .04, .42), (.18, -.04, .62)], .020, col='char', n=4, round=False, m='metal'); k.lathe([(.03, .15), (.07, .14), (.155, 0), (.14, 0), (.05, .12), (0, .12)], (.22, -.06, .50), (0, 20, 0), 'orange', 10, m='metal'); k.ball(.06, (.23, -.07, .53), col='lamp', n=1, glow=1, m='led'); k.lamp(.28, -.16, .42, 5.5, p=1.6, size=.08, halo=.8)
    chair((-.45, -.74, 0), -14, 'orange', coat='mustard'); chair((.98, -1.20, .02), 64, 'teal', fallen=True); backpack((-1.25, -.50, 0), 40, 'teal'); sleeping_bag((1.35, .75, .02), 4, 'red')
    pendant(0, -.75, ridge - .05, 2.05, 'orange', .20, 2.0, 6.5)
    # the number sits where the poles cross
    k.box(1.55, .16, .08, (0, -d / 2 - .02, ridge + .28), (0, 2.5, 0), 'pine', m='wood', b=.008, seg=1); number('15', 1.0, (0, -d / 2 - .04, ridge + .36), body='#cf4a1c', face='cream', glow=.32, deep=.15, tilt=(-5, 6))


# ---------- 19: a real pavilion ----------
def roof_point(w, d, eave, peak, a=0., sag=0.):
    """One side of a tent roof with its eave at y = -d/2. a: half the ridge between two peaks. The cloth hangs, so it is steep at the top and flat at the eaves."""
    def f(u, v):
        t = .035 + .965 * v; q = 2 * u - 1; top = peak - sag * (1 - q * q); low = eave + .10 * math.sin(math.pi * u) * v ** 4
        return (q * (a + (w / 2 - a) * t), -d / 2 * t, low + (top - low) * (1 - t) ** 1.42)
    return f

def striped(n, a, b, each=1): return [a if (i // each) % 2 else b for i in range(n)]

def frame(w, d, h, xs, col=POST, t=.16):
    """Posts and beams. xs: where posts stand along the front and the back."""
    for y in (-d / 2, d / 2):
        for x in xs: k.box(t, t, h, (x, y, 0), col=col, m='wood', b=.014, seg=1); k.solid(x, y, t + .05, h=h)
        k.box(w + .3, t, t + .02, (0, y, h - .05), col=col, m='wood', b=.014, seg=1)
        for x in (xs[0], xs[-1]): s = 1 if x < 0 else -1; k.tube([(x + s * .03, y, h - .72), (x + s * .70, y, h - .03)], .050, col=col, n=4, round=False, m='wood')
    for x in (xs[0], xs[-1]): k.box(t, d, t, (x, 0, h - .05), col=col, m='wood', b=.014, seg=1); [k.tube([(x, s * (d / 2 - .03), h - .72), (x, s * (d / 2 - .70), h - .03)], .050, col=col, n=4, round=False, m='wood') for s in (1, -1)]

def tent19():
    """Timber frame, striped cloth, a coffee machine and a robot that almost works."""
    w, d, eave, peak = 5.4, 4.2, 2.5, 4.75; W, D = w + .75, d + .75; k.solid(0, .4, 4.4, 2.6, 2)
    frame(w, d, eave, (-w / 2, w / 2)); k.tube([(0, 0, 0), (0, 0, peak + .75)], .075, col=POST, n=7, round=False, m='wood'); k.ball(.11, (0, 0, peak + .78), col='gold', n=1, m='metal'); pennant(k, (0, 0, peak + .48), 1.05, .52, 20, 'orange')
    for turn, a, b in ((0, W, D), (90, D, W), (180, W, D), (270, D, W)):
        f = roof_point(a, b, eave + .10, peak); cols = striped(5, 'cream', 'teal')
        with k.at(rz=turn): sheet(k, f, cols, 1, 6, .035, (0, -.6, 1), glow=.04); valance(k, lambda u: f(u, 1), [c for c in cols for _ in (0, 1)], .34, glow=.04)
    wall((-w / 2 + .05, d / 2 - .10), (w / 2 - .05, d / 2 - .10), eave - .05, (0, -1), 5, .10); wall((w / 2 - .10, d / 2 - .05), (w / 2 - .10, -.20), eave - .05, (-1, 0), 2, .08)
    k.box(4.7, 2.7, .12, (-.30, .45, 0), col='pine', m='wood', b=.015, seg=1, sub=1.2)
    with k.at(0, .30, .12):                                                                 # behind the mast
        table(3.5, .95, (-.72, .42, 0)); laptop(k, (-1.95, .44, .80), 12, page=4, col='silver', s=1.45); laptop(k, (-.80, .50, .80), -4, page=5, col='graph', s=1.45); laptop(k, (.36, .46, .80), -10, page=6, col='silver', s=1.45)
        mug(k, (-1.40, .20, .80), 'orange', 1.9); mug(k, (-.22, .18, .80), 'teal', 1.9); cans((-2.25, .72, .80), 3); pizza((.78, .22, .80), -20, 5); k.spot('steam', -1.40, .20, 1.0)
        chair((-1.95, -.42, 0), 8, 'orange', coat='red'); chair((-.72, -.56, 0), -24, 'orange'); chair((.45, -.40, 0), 14, 'orange')
        whiteboard((1.72, .95, 0), -24)
    with k.at(-2.10, 1.58, 0): k.box(.95, .50, .86, col='walnut', m='wood', b=.012, seg=1); k.box(1.02, .56, .05, (0, 0, .86), col=TOP, m='wood', b=.010, seg=1); coffee((-.14, .02, .91)); [k.cyl(.055, .14, (.26 + .12 * (i % 2), -.10 + .12 * (i // 2), .91), col='white', n=7, b=0) for i in range(4)]
    beanbag(k, (1.75, -1.10, 0), -20, 'teal', .88)
    pendant(-1.6, .4, eave + .7, 1.98, 'orange', .24, 2.3, 7); pendant(.6, .4, eave + .7, 1.98, 'orange', .24, 2.3, 7); k.lamp(0, -d / 2 - .8, 2.2, 7.5, 'lamp', 1.5, .1, 0); robot((-.55, -1.75, 0), 16)
    with k.at(w / 2 - .12, -d / 2 - .42, .02, rz=-8, rx=-13, k=1.15): guitar()                   # leans on the corner post
    # the number stands on the front beam
    for s in (1, -1): k.tube([(s * .85, -d / 2 - .20, eave + .10), (s * .85, -d / 2 + .55, eave + .75)], .035, col='char', n=4, round=False, m='metal')
    k.box(2.7, .34, .10, (0, -d / 2 - .30, eave + .08), col=POST, m='wood', b=.012, seg=1); number('19', 1.45, (0, -d / 2 - .36, eave + .18))

def robot(at, rz=0):
    """Knee-high, two eyes, and very proud of its wheels."""
    with moving(k, 'robot', *at, rz=rz):
        for s in (1, -1): k.plate(.42, .19, .10, .09, (s * .19, 0, .10), (0, 0, 90), 'char', b=.012, seg=1, n=3); [k.cyl(.055, .012, (s * .245, y, .10), (0, 90, 0), 'orange', n=8, b=0, mid=True) for y in (-.12, .12)]
        k.box(.30, .30, .24, (0, 0, .14), col='white', b=.035, seg=1, gloss=.4); k.box(.18, .012, .10, (0, -.152, .20), col='navy', b=0); marks(k, [(-.045, .25, .05, .05, 'orange'), (.045, .25, .05, .05, '#8fe0a0')], -.160, 'led', 1)
        for s in (1, -1): k.tube([(s * .16, 0, .32), (s * .26, -.06, .30), (s * .27, -.20, .24)], .024, col='steel', n=5, m='metal'); k.ball(.042, (s * .27, -.22, .23), col='orange', n=1)
        with k.node('robot_head', (0, 0, .39), (0, 0, 14), 'robot'):
            k.cyl(.05, .06, col='steel', n=8, b=0, m='metal'); k.box(.34, .24, .22, (0, 0, .05), col='white', b=.045, seg=1, gloss=.4); k.box(.27, .012, .13, (0, -.122, .095), col='#15283c', b=0); marks(k, [(s * .062, .16, .062, .075, 'signal') for s in (1, -1)], -.131, 'led', 1); k.tube([(.10, .04, .26), (.12, .05, .42)], .012, col='steel', n=4, round=False); k.ball(.035, (.12, .05, .44), col='orange', n=1, glow=1, m='led')


# ---------- 22: the big tent ----------
def tent22():
    """Two masts, a timber floor, and everything one could wish for at four in the morning. Its number hangs in the sky."""
    w, d, eave, peak, a = 8.0, 5.4, 3.0, 5.7, 1.95; W, D, beam = w + .8, d + .8, peak + .12; top = beam + 3.30; k.solid(0, .5, 7.2, 3.6, 3)
    k.box(w + .5, d + .5, .5, (0, 0, -.34), col='plank', m='wood', b=.02, seg=1, sub=1.2); k.box(2.2, .42, .5, (0, -d / 2 - .42, -.42), col='plank', m='wood', b=.02, seg=1)
    with k.at(0, 0, .16):
        frame(w, d, eave, (-w / 2, -w / 6, w / 6, w / 2), t=.18)
        for s in (1, -1): k.tube([(s * a, 0, 0), (s * a, 0, top)], .095, col=POST, n=7, round=False, m='wood'); k.ball(.14, (s * a, 0, top + .04), col='gold', n=1, m='metal'); pennant(k, (s * a, 0, top - .30), 1.25, .58, 14 + 8 * s, 'orange', .11); festoon(k, (s * a, -.05, top - .55), (s * (W / 2 - .2), -D / 2 + .1, eave + .22), .55, gap=.62, r=.06)
        k.box(2 * a + .5, .18, .18, (0, 0, beam), col=POST, m='wood', b=.014, seg=1)
        # The road comes back above this tent, so the number stands on a board and can be read from both sides. Alone, a 22 from behind reads like two other letters.
        z, bw, bh = beam + .20, 3.40, 2.42; k.plate(bw, bh, .10, .50, (0, 0, z + bh / 2), col=BODY, b=.015, seg=1)
        rim = [(x, 0, z + bh / 2 + y) for x, y in rounded(bw, bh, .50)]; k.tube(rim, .065, col='gold', n=6, round=False, closed=True, m='metal')
        for turn in (0, 180):
            with k.at(rz=turn): number('22', 1.70, (0, -.12, z + bh / 2 - 1.0), body='#cf4a1c', deep=.14, glow=.85); bulbs(k, [(x, -.09, q) for x, _, q in spaced(rim, .46)], .05)
        cloth = lambda n, m: ['orange' if (i + m) % 4 == 0 else 'cream' for i in range(n)]
        for turn in (0, 180):
            f = roof_point(W, D, eave + .12, peak, a, .50); cols = cloth(9, 0)
            with k.at(rz=turn): sheet(k, f, cols, 2, 7, .04, (0, -.6, 1), glow=.07); valance(k, lambda u: f(u, 1), [c for c in cols for _ in (0, 1)], .40, glow=.07)
        for turn in (90, 270):
            f = roof_point(D, W - 2 * a, eave + .12, peak); cols = cloth(5, 2)
            with k.at(rz=turn), k.at(0, -a, 0): sheet(k, f, cols, 1, 7, .04, (0, -.6, 1), glow=.07); valance(k, lambda u: f(u, 1), [c for c in cols for _ in (0, 1)], .40, glow=.07)
        wall((-w / 2 + .05, d / 2 - .12), (w / 2 - .05, d / 2 - .12), eave - .05, (0, -1), 7, .13); wall((w / 2 - .12, d / 2 - .05), (w / 2 - .12, -.65), eave - .05, (-1, 0), 3, .11)
        with k.at(0, .50, 0):                                                              # the long table, behind the masts
            table(4.6, 1.05, (-.55, .25, 0), h=.76); laptop(k, (-2.45, .22, .82), 10, page=7, s=1.5); laptop(k, (-1.50, .30, .82), -2, page=8, col='graph', s=1.5); monitor(k, (-.42, .52, .82), 5, 1.0, .58, 3); laptop(k, (.68, .22, .82), 6, page=10, s=1.5); laptop(k, (1.52, .30, .82), -14, page=11, col='graph', s=1.5)
            k.box(.56, .20, .03, (-.42, .06, .82), col='char', b=0); mug(k, (-1.0, .02, .82), 'orange', 2.0); mug(k, (1.10, .0, .82), 'mint', 2.0); k.spot('steam', 1.10, .0, 1.05); cans((.24, .60, .82), 3, rz=8); pizza((1.0, .62, .82), 10, 2)
            for x, y, r, c, coat in ((-2.40, -.66, 10, 'teal', None), (-1.45, -.82, -18, 'teal', 'red'), (-.42, -.64, 4, 'teal', None), (.75, -.90, 34, 'teal', None), (1.55, -.62, -8, 'teal', 'mustard')): chair((x, y, 0), r, c, coat=coat)
        plan_wall((-1.05, d / 2 - .32, 0)); server_rack((-3.35, 1.75, 0), 24); printer3d((1.10, 2.05, 0), -6); drone_cage((2.98, .95, 0), 1.76)
        k.box(1.5, .62, 1.0, (-3.05, -1.55, 0), (0, 0, 14), 'teal', m='boards', b=.014, seg=1); k.box(1.62, .74, .07, (-3.05, -1.55, 1.0), (0, 0, 14), TOP, m='wood', b=.012, seg=1); coffee((-3.30, -1.55, 1.07), 14); [k.cyl(.06, .15, (-2.74 + .14 * (i % 3), -1.62 + .13 * (i // 3), 1.07), col=('white', 'orange')[i % 2], n=7, b=0) for i in range(5)]
        beanbag(k, (2.35, -1.80, 0), -24, 'red', .92); beanbag(k, (1.15, -2.0, 0), 14, 'mustard', .86); laptop(k, (1.70, -2.42, 0), 30, page=9, s=1.4)
        for x in (-2.3, -.4, 1.5): pendant(x, .50, eave + 1.0, 2.10, 'orange', .29, 2.6, 7.5)
        for x in (-2.2, 2.2): k.lamp(x, -d / 2 - .9, 2.4, 8.5, 'lamp', 1.7, .1, 0)

def plan_wall(at):
    """Two hundred ideas, sorted."""
    with k.at(*at):
        k.box(2.6, .06, 1.5, (0, .04, 1.05), col='walnut', m='wood', b=.012, seg=1); k.box(2.44, .02, 1.34, (0, .0, 1.13), col='#e9dcc3', b=0)
        with k.at(0, -.012, 1.12): [notes((-.80 + i * .80, .56), 3, 4, .20, .225, 11 + i) for i in range(3)]; [marks(k, [(-.80 + i * .80, 1.17, .60, .09, c)]) for i, c in enumerate(('orange', 'navy', 'teal'))]

def server_rack(at, rz=0):
    q = random.Random(5)
    with k.at(*at, rz=rz):
        k.box(.74, .72, 2.1, col='black', b=.02, seg=1, m='metal', gloss=.4)
        for i in range(6): marks(k, [(-.23 + j * .115, .36 + i * .29, .08, .08, q.choice(('#8fe0a0', '#8fe0a0', 'signal', 'orange', 'signal'))) for j in range(5) if q.random() < .85], -.364, 'led', 1)
        k.lamp(0, -.75, 1.1, 2.8, 'signal', .6, .06, .3)

def printer3d(at, rz=0):
    """Printing the part that broke an hour ago."""
    with k.at(*at, rz=rz):
        k.box(.95, .62, .72, col='walnut', m='wood', b=.012, seg=1); z = .72
        for x in (-.33, .33):
            for y in (-.24, .24): k.box(.05, .05, .72, (x, y, z), col='orange', b=0)
        for zz in (z, z + .68): k.box(.71, .53, .05, (0, 0, zz), col='orange', b=0)
        k.box(.60, .05, .05, (0, 0, z + .46), col='steel', b=0); k.box(.12, .10, .14, (.06, -.02, z + .38), col='char', b=0); k.box(.44, .40, .02, (0, 0, z + .08), col='char', b=0); k.lathe([(0, 0), (.12, 0), (.09, .12), (.05, .22), (.10, .25), (0, .25)], (.04, 0, z + .10), col='signal', n=8, glow=.35); k.lamp(0, -.35, z + .4, 2.2, 'signal', .3, .05, .2)
        k.cyl(.12, .09, (0, .02, z + .78), (0, 90, 0), 'red', n=12, b=0, mid=True)

def drone_cage(at, w=1.9, d=2.5, h=2.35):
    """Something in here wants out. The drone stands on its pad, and in the running world it flies its rounds, so it needs the room above it."""
    with k.at(*at):
        P = [(x * w / 2, y * d / 2) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        for x, y in P: k.tube([(x, y, 0), (x, y, h)], .040, col='orange', n=5, round=False)
        for z in (.05, h): k.tube([(x, y, z) for x, y in P], .035, col='orange', n=5, round=False, closed=True)
        for a, b in zip(P, P[1:] + P[:1]):
            for i in range(1, 4): t = i / 4; x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t; k.tube([(x, y, 0), (x, y, h)], .015, col='cream', n=3, round=False)
            for i in range(1, 4): k.tube([(*a, h * i / 4), (*b, h * i / 4)], .015, col='cream', n=3, round=False)
        k.cyl(.42, .05, (0, 0, 0), col='char', n=14, b=0); k.cyl(.34, .02, (0, 0, .05), col='signal', n=14, b=0, m='led', glow=.5)
        with moving(k, 'drone', 0, 0, .13, 32), k.at(k=.8):
            k.box(.30, .38, .12, col='white', b=.035, seg=1, gloss=.4, mid=True); k.box(.20, .20, .06, (0, 0, .06), col='orange', b=0); k.ball(.055, (0, -.20, -.02), col='glass', n=1, gloss=.9); marks(k, [(s * .09, .01, .05, .04, 'signal') for s in (1, -1)], -.196, 'led', 1)
            for i, (sx, sy) in enumerate(((1, -1), (-1, -1), (-1, 1), (1, 1))):
                x, y = sx * .34, sy * .34; k.tube([(sx * .10, sy * .12, 0), (x, y, .03)], .022, col='char', n=5, round=False); k.cyl(.035, .08, (x, y, .0), col='char', n=7, b=0)
                with k.node(f'rotor{i + 1}', (x * .8, y * .8, .08), (0, 0, 25 + i * 50), 'drone'): k.box(.34, .045, .012, col='graph', b=0, mid=True)


# ---------- the stage ----------
def truss(a, b, w=.30, col='silver', step=.42):
    """A square lattice beam between two points."""
    a, b = Vector(a), Vector(b); t = (b - a).normalized(); s = t.cross(Vector((0, 1, 0)) if abs(t.y) < .9 else Vector((1, 0, 0))).normalized() * w / 2; u = t.cross(s).normalized() * w / 2; n = round((b - a).length / step)
    for c in (s + u, s - u, -s - u, -s + u): k.tube([tuple(a + c), tuple(b + c)], .030, col=col, n=5, round=False, m='metal', gloss=.5)
    for c, e in ((s + u, s - u), (-s - u, -s + u), (s + u, -s + u), (-s - u, s - u)):
        for i in range(n): p, q = a.lerp(b, i / n), a.lerp(b, (i + 1) / n); k.tube([tuple(p + (c if i % 2 else e)), tuple(q + (e if i % 2 else c))], .016, col=col, n=3, round=False, m='metal')

def cup(h, col='gold', base='walnut'):
    """A trophy, h tall, with two ears."""
    r = h * .30; k.box(r * 1.5, r * 1.5, h * .20, col=base, m='wood', b=h * .02, seg=1); k.box(r * .8, .012, h * .10, (0, -r * .755, h * .05), col=col, b=0, m='metal', gloss=.8)
    k.lathe([(0, h * .20), (r * .62, h * .20), (r * .55, h * .25), (r * .17, h * .31), (r * .17, h * .42), (r * .60, h * .50), (r * .92, h * .66), (r, h * .97), (r * 1.06, h), (r * .90, h), (r * .80, h * .70), (0, h * .60)], col=col, n=16, m='metal', gloss=.9, smooth=60)
    for s in (1, -1): k.tube([(s * r * .92, 0, h * .90), (s * r * 1.50, 0, h * .88), (s * r * 1.45, 0, h * .66), (s * r * .74, 0, h * .56)], h * .034, col=col, n=6, m='metal', gloss=.9)

def stage():
    """Three wins, three cups, one picture. Without its spotlights it would be a dark hole between two lit tents."""
    w, d, h, beam = 5.0, 3.1, .50, 5.80; q = random.Random(9); k.solid(0, 0, w, d, 1.2)
    k.box(w, d, .09, (0, 0, h - .09), col='pine', m='wood', b=.012, seg=1, sub=1.0); k.box(w - .10, d - .10, h + .3, (0, 0, -.39), col=POST, m='boards', b=0); k.box(1.3, .36, .25, (-1.35, -d / 2 - .17, 0), col='pine', m='wood', b=.012, seg=1)
    for s in (1, -1): truss((s * 2.12, 1.05, h), (s * 2.12, 1.05, beam + .15)); k.box(.62, .62, .06, (s * 2.12, 1.05, h), col='char', b=0, m='metal')
    truss((-2.55, 1.05, beam), (2.55, 1.05, beam))
    k.box(1.74, .16, 2.24, (0, .92, 2.10), col='char', b=.02, seg=1); k.panel('win', 1.5, 2.0, (0, .832, 3.22)); k.box(2.10, .18, .76, (0, .92, 4.42), col='char', b=.02, seg=1); k.panel('count', 1.8, .5, (0, .822, 4.80))
    for x in (-.55, .55): k.tube([(x, 1.0, 4.3), (x, 1.05, beam - .1)], .030, col='char', n=4, round=False, m='metal')
    # three steps, three sizes, and a spotlight for each. They hang high enough to leave the clock free
    for x, z, s, node, p in ((-1.42, .24, .44, None, 3.2), (0, .42, .74, None, 4.2), (1.45, .60, 1.18, 'trophy', 7.5)):
        k.box(1.05, .86, z, (x, -.05, h), col='white', m='plaster', b=.016, seg=1); k.box(1.05, .012, .09, (x, -.482, h + z - .11), col='orange', b=0)
        with moving(k, node, x, -.05, h + z) if node else k.at(x, -.05, h + z): cup(s)
        with k.at(x, .80, beam - .18, rx=-32): k.cyl(.15, .36, (0, 0, -.36), col='char', n=10, b=0, m='metal'); k.cyl(.13, .012, (0, 0, -.372), col='lamp', n=10, b=0, m='led', glow=1); k.lamp(0, 0, -.45, 1.6, p=.25, size=.13, halo=.9)
        k.lamp(x, -1.15, h + z + s + 1.35, 7, p=p, size=.14, halo=0)                         # what it does to the side that the road sees
    k.spot('trophy_glow', 1.45, -.05, h + 1.4)
    for s in (1, -1):                                                                     # loudspeakers, beside the towers so that they hide nothing
        with k.at(s * 2.92, .72, 0, rz=-s * 12): k.solid(0, 0, .7, .6, 1.5); [(k.box(.64, .56, .74, (0, 0, i * .75), col='graph', b=.02, seg=1), k.cyl(.23, .02, (0, -.29, i * .75 + .32), (90, 0, 0), 'steel', n=12, b=0), k.cyl(.09, .03, (0, -.295, i * .75 + .32), (90, 0, 0), 'char', n=8, b=0)) for i in range(2)]
    for s in (1, -1):                                                                     # confetti cannons
        with k.at(s * 2.30, -d / 2 - .55, 0, rz=s * 16):
            for t in (1, -1): k.cyl(.19, .06, (t * .20, 0, .19), (0, 90, 0), 'orange', n=10, b=0, mid=True)
            with k.at(0, 0, .24, rx=36): k.cyl(.125, .85, (0, 0, -.20), col='red', n=10, b=0, m='metal', gloss=.5); k.cyl(.145, .08, (0, 0, .58), col='gold', n=10, b=0, m='metal')
            with k.at(0, -.52, .86, rx=54): k.spot('confetti', 0, 0, 0)
    P = [(q.gauss(0, 1.4), q.gauss(-1.0, .55)) for _ in range(70)]; COLS = ('orange', 'signal', '#ffd84d', 'mint', 'rose', 'white')
    for i, (x, y) in enumerate(P):                                                         # what came down
        on = abs(x) < w / 2 - .05 and abs(y) < d / 2 - .05
        if on and y > -.6 and abs(abs(x) - .72) > .2: continue
        with k.at(x, y, h + .006 if on else .02, rz=q.uniform(0, 180), rx=-90 + q.uniform(-9, 9)): marks(k, [(0, 0, .13, .08, COLS[i % 6])])


# ---------- between the tents ----------
def fire(x, y):
    """Somebody has just put another log on."""
    with k.at(x, y, float(ground(x, y)) - LEVEL):
        for i in range(10): a = i * math.tau / 10; k.rock(.17, (.60 * math.cos(a), .60 * math.sin(a), .05), (1.1, .9, .8), ('stone', 'stone2')[i % 2], 9, 0, i)
        k.cyl(.52, .05, col='char', n=12, b=0)
        for i in range(4): a = i * math.tau / 4 + .4; k.tube([(.44 * math.cos(a), .44 * math.sin(a), .06), (.03 * math.cos(a), .03 * math.sin(a), .52)], .062, col='bark', n=6, round=False, m='wood')
        for x, y, r, h, lean, c, g in ((-.10, .04, .19, .66, 9, 'orange', .45), (.13, -.02, .16, .54, -12, 'orange', .45), (.02, -.10, .15, .86, 3, '#ff9a2e', .55), (.0, -.14, .09, .50, -4, '#ffd36b', .75)): k.lathe([(0, .06), (r * .8, .12), (r, h * .30), (r * .62, h * .60), (r * .20, h * .84), (0, h)], (x, y, 0), (0, lean, 0), c, 7, m='led', glow=g, smooth=60)
        k.lamp(0, 0, .75, 7, 'candle', 1.9, .16, 1); k.spot('fire', 0, 0, .1); k.solid(0, 0, 1.4, h=.5)
        for a, l in ((35, 1.3), (150, 1.25), (262, 1.45)):
            with k.at(rz=a), k.at(0, 1.45, .21): k.cyl(.21, l, rot=(0, 90, 0), col='#ab8c6e', n=10, b=.02, seg=1, mid=True, m='wood'); [k.cyl(.17, .01, (s * l / 2, 0, 0), (0, 90, 0), 'pine', n=10, b=0, mid=True, m='wood') for s in (1, -1)]

def guitar():
    out = [(.17 * math.cos(a) * (1 - .18 * math.cos(2 * a + 1.2)), .22 + .23 * math.sin(a)) for a in (i * math.tau / 16 for i in range(16))]
    k.slab(out, .10, col='#c9772f', b=.012, seg=1, m='wood', gloss=.5); k.cyl(.052, .006, (0, -.053, .28), (90, 0, 0), 'black', n=10, b=0); k.box(.055, .035, .62, (0, -.045, .36), col='walnut', b=0, m='wood'); k.box(.085, .03, .16, (0, -.04, .98), col='walnut', b=0, m='wood'); k.box(.12, .02, .03, (0, -.055, .12), col='walnut', b=0)


# ---------- the billboard ----------
def billboard():
    """The landmark of the north shore: a real highway billboard, seen straight ahead for half a minute."""
    w, h, z = 6.2, 1.8, 4.15; bottom, top = z - h / 2, z + h / 2
    for x in (-1.95, 1.95):
        k.box(.34, .34, top + 1.0, (x, .42, -1.0), col='iron', m='metal', b=.02, seg=1, sub=1.4); k.box(1.0, 1.0, .50, (x, .42, -.28), col='concrete', m='stone', b=.04, seg=1); k.solid(x, .42, .4, h=6)
        k.tube([(x, .60, 1.2), (x, 1.75, -.1)], .070, col='iron', n=5, round=False, m='metal'); k.box(.55, .55, .3, (x, 1.8, -.2), col='concrete', m='stone', b=.03, seg=1)
    k.tube([(-1.95, .42, .5), (1.95, .42, bottom - .55)], .035, col='iron', n=5, round=False, m='metal'); k.tube([(1.95, .42, .5), (-1.95, .42, bottom - .55)], .035, col='iron', n=5, round=False, m='metal')
    # the board: a dark steel back, a light frame, the face
    k.box(w + .10, .12, h + .10, (0, .09, bottom - .05), col='graph', m='metal', b=0); k.panel('board', w, h, (0, .018, z))
    for zz in (bottom - .17, top): k.box(w + .34, .24, .17, (0, .07, zz), col='white', m='metal', b=.018, seg=1, sub=1.6)
    for s in (1, -1): k.box(.17, .24, h, (s * (w / 2 + .085), .07, bottom), col='white', m='metal', b=.018, seg=1)
    for zz in (bottom + .15, z, top - .15): k.box(w, .10, .12, (0, .21, zz - .06), col='iron', m='metal', b=0)
    for x in (-2.9, -1.0, 1.0, 2.9): k.box(.10, .12, h + .1, (x, .30, bottom - .05), col='iron', m='metal', b=0); k.tube([(x, .34, top - .1), (x, .95, bottom - .55)], .028, col='iron', n=4, round=False, m='metal')
    # the catwalk hangs low enough that its rail does not cover the picture
    deck = bottom - 1.02; k.box(w + .5, .72, .07, (0, -.42, deck), col='steel', m='metal', b=.010, seg=1, sub=1.6); k.box(w + .5, .05, .13, (0, -.80, deck - .04), col='mustard', m='metal', b=0)
    k.solid(0, -.42, w + .5, .8, h=1.0, z=deck)                                            # for the camera: a car that stands behind the platform must not disappear
    for x in (-3.3, -1.65, 0, 1.65, 3.3): k.tube([(x, -.76, deck), (x, -.76, deck + .86)], .024, col='mustard', n=4, round=False, m='metal')
    for zz in (.46, .86): k.tube([(-3.3, -.05, deck + zz), (-3.3, -.76, deck + zz), (3.3, -.76, deck + zz), (3.3, -.05, deck + zz)], .024, col='mustard', n=4, round=False, m='metal')
    for x in (-2.7, -.9, .9, 2.7): k.tube([(x, .30, deck + .55), (x, -.10, deck + .02), (x, -.70, deck + .02)], .035, col='iron', n=4, round=False, m='metal')
    # four gooseneck lamps
    for x in (-2.33, -.78, .78, 2.33):
        k.tube([(x, .16, top + .10), (x, .12, top + .55), (x, -.35, top + .82), (x, -.92, top + .66)], .036, col='char', n=6, m='metal')
        with k.at(x, -.98, top + .58, rx=-38): k.lathe([(.05, .13), (.09, .11), (.25, -.07), (.23, -.07), (.07, .07), (0, .07)], col='char', n=12, m='metal'); k.ball(.09, (0, 0, 0), col='lamp', n=1, glow=1, m='led')
        k.lamp(x, -.88, top + .30, 4.6, p=1.25, size=.11, halo=.9)
    # the ladder, a worker's lunch box and the owners of the place
    for s in (1, -1): k.tube([(2.62 + s * .20, -.30, -.1), (2.62 + s * .20, -.30, deck + .9)], .024, col='mustard', n=4, round=False, m='metal')
    for i in range(9): k.tube([(2.42, -.30, .25 + i * .30), (2.82, -.30, .25 + i * .30)], .018, col='mustard', n=4, round=False, m='metal')
    k.box(.34, .22, .20, (-2.5, -.45, deck + .07), (0, 0, 12), 'red', m='metal', b=.02, seg=1); k.cyl(.09, .24, (-2.1, -.40, deck + .07), col='teal', n=8, b=0, m='metal'); gull(k, (1.55, .07, top + .17), 200, 1.35); gull(k, (2.25, .07, top + .17), 150, 1.25); gull(k, (-3.0, -.76, deck + .87), 120, 1.2)
    foliage(k, [((x, y, .22 + r * .2), (r, r * .9, r * .72)) for x, y, r in ((-2.6, .9, .62), (-1.2, 1.1, .50), (.2, .8, .44), (1.2, 1.2, .60), (2.7, .8, .52), (-2.9, -.2, .36))], 70, .11, ('#c9772f', '#d99a35', '#a8462a', '#8a7a3c'), 31, .78)


# ---------- where everything stands ----------
def place(x, y, rz, draw, z=None):
    with k.at(x, y, LEVEL if z is None else z, rz=rz): draw()

T15, T19, STAGE, T22, BOARD = (23.0, 35.0, 122), (14.7, 36.9, 118), (7.2, 36.6, 118), (-.9, 37.1, 114), (-3.2, 52.6, 70.9)
def island_point(frame, x, y, z):
    a = math.radians(frame[2]); return frame[0] + x * math.cos(a) - y * math.sin(a), frame[1] + x * math.sin(a) + y * math.cos(a), z

place(*T15, tent15); place(*T19, tent19); place(*STAGE, stage); place(*T22, tent22); place(*BOARD, billboard, 4.52)
with k.at(0, 0, LEVEL):
    fire(18.9, 39.0); bicycle(k, (22.5, 38.7, float(ground(22.5, 38.7)) - LEVEL), 14)
    k.box(.62, .42, .66, (10.9, 38.5, 0), (0, 0, 28), 'mustard', m='metal', b=.03, seg=1); k.solid(10.9, 38.5, .7, h=.7)                 # power for everybody
    cable([(11.1, 38.8), (13.0, 40.0), (15.6, 40.6), (17.2, 39.9), (18.0, 37.2), (20.4, 38.0), (22.0, 37.4), (23.2, 36.4)], r=.036); cable([(10.8, 38.8), (9.9, 41.2), (6.0, 41.8), (3.4, 40.6), (2.2, 38.9)], r=.036)
FLAGS = ('orange', 'teal', '#ffd84d', 'cream', 'red')
peak15, peak19, peak22, peak22b = island_point(T15, 0, -1.8, LEVEL + 3.95), island_point(T19, 0, 0, LEVEL + 5.45), island_point(T22, -1.95, 0, LEVEL + 8.90), island_point(T22, 1.95, 0, LEVEL + 8.90); left, right = island_point(STAGE, -2.12, 1.05, LEVEL + 6.0), island_point(STAGE, 2.12, 1.05, LEVEL + 6.0)
festoon(k, peak15, peak19, .85, every=9, p=.8, flags=FLAGS); festoon(k, peak19, left, .65, every=9, p=.8, flags=FLAGS); festoon(k, right, peak22, .6, every=8, p=.8, flags=FLAGS); festoon(k, peak22b, island_point(BOARD, -1.95, .42, 4.52 + 6.6), .55, gap=.5)
place(*BOARD, lambda: k.tube([(-1.95, .42, 5.0), (-1.95, .42, 6.65)], .045, col='iron', n=5, round=False, m='metal'), 4.52)

# Autumn stands around the camp, but no tree in front of the first look at the numbers from the curve, and none behind the billboard: it needs an empty sky.
for kind, x, y in (('birch', 25.6, 30.2), ('birch', 22.4, 29.4), ('birch', 19.6, 31.6), ('birch', 3.2, 31.8), ('birch', -7.4, 33.2), ('oak', -10.2, 37.2), ('oak', 9.8, 55.4), ('birch', 13.4, 54.4), ('birch', 21.5, 52.6), ('oak', 26.5, 51.5), ('birch', 33.8, 47.8)): k.spot('tree_' + kind, x, y, float(ground(x, y)))
for x, y in ((29.2, 43.0), (21.4, 42.6), (14.8, 46.6), (7.4, 44.4), (.8, 47.4)): k.spot('leaves', x, y, float(ground(x, y)))
peel(k, ground)
k.save()
