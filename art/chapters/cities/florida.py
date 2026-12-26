"""Florida, no town by name: pastel hotels on one side of the road, the beach on the other, and a rocket on its pad out in the water."""
from .base import *
PINK, MINT, SUN, CORAL, AQUA = '#f3a7b2', '#9adbc8', '#f8d47c', '#ff6f61', '#35b8b4'
def hotel(K, s, w, floors, col, trim, name, fin=1, side=-4.9, d=5.6):
    """Rounded ledges over the windows, a fin with neon, a stepped front. One neon part for all three."""
    x, y, t = beside(s, side); h = 3.0 + floors * 2.3
    with K.at(x, y, float(ground(x, y)) - .1, t):
        solid(w, d, y=d / 2); K.box(w, d, h, at=(0, d / 2, 0), col=col, m='plaster', sub=2.4); K.box(w * .55, d * .7, .9, at=(0, d / 2 - .1, h), col=col, m='plaster'); K.box(w * .3, .5, 1.7, at=(0, .2, h), col='white', m='plaster'); K.box(w + .1, d + .1, .22, at=(0, d / 2, h - .05), col=trim)
        K.box(w + .5, 1.3, .24, at=(0, -.45, 2.75), col='white'); quads([(-w / 2 + .35, .35, w * .32, 2.1), (w / 2 - .35 - w * .32, .35, w * .32, 2.1)], -.04, WARM, glow=.34); K.box(1.2, .1, 2.3, at=(0, -.03, .1), col=trim); quads([(-.48, .15, .42, 2.0), (.06, .15, .42, 2.0)], -.1, '#cdeef0', glow=.2)
        for u in (-w / 2 + .2, w / 2 - .2): K.cyl(.09, 2.75, at=(u, -.95, 0), col='white', n=6)
        n = 3 if w > 4.4 else 2
        for f in range(floors):
            z = 3.35 + f * 2.3; K.box(w + .24, .34, .13, at=(0, -.12, z + 1.6), col='white'); u = (w - 1.2) / n; q = -w / 2 + .35 if fin > 0 else -w / 2 + .85
            for i in range(n): on = B.dice.random() < .35; K.box(u - .2, .06, 1.35, at=(q + u * (i + .5), -.03, z + .05), col='white'); quads([(q + u * i + .2, z + .15, u - .4, 1.15)], -.08, WARM if on else '#5a8ea6', glow=.34 if on else 0)
        K.box(.34, 1.0, h - 1.5, at=(fin * (w / 2 - .35), -.35, 3.0), col=trim); L = len(name)
        with lit('fla_neon'):
            for i, ch in enumerate(name): K.text(ch, .92, 0, at=(fin * (w / 2 - .35) - .19, -.42, 3.0 + (h - 1.9) * (1 - (i + .5) / L)), rot=(90, 0, -90), col='#ff4fa0' if trim != CORAL else '#fff2c4', font='bold', glow=.8); K.text(ch, .92, 0, at=(fin * (w / 2 - .35) + .19, -.42, 3.0 + (h - 1.9) * (1 - (i + .5) / L)), rot=(90, 0, 90), col='#ff4fa0' if trim != CORAL else '#fff2c4', font='bold', glow=.8)
            K.box(w + .5, .05, .07, at=(0, -1.13, 2.83), col='#57f0e6', glow=.9, m='led'); K.box(w * .3, .05, .07, at=(0, -.08, h + 1.72), col='#ff4fa0', glow=.9, m='led'); K.lamp(0, -1.6, 2.6, r=7, color='#ff9fc8', p=.55, size=.03, halo=0)
        with K.at(0, d, 0, 180): R = [(-w / 2 + (i + .5) * w / 3 - .42, 1.0 + 2.3 * f, .84, 1.2) for i in range(3) for f in range(floors + 1)]; quads([(a - .1, b - .1, c + .2, e + .2) for a, b, c, e in R], -.03, 'white'); quads(R, -.05, '#5a8ea6')
def hut(K, x, y, rz):
    """The lifeguard's hut on its stilts, with a ramp and a flag."""
    with K.at(x, y, float(ground(x, y)), rz):
        solid(2.6, 2.4)
        for u in (-1, 1):
            for v in (-.9, .9): K.box(.16, .16, 1.7, at=(u, v, -.3), col='white')
        K.box(3.1, 2.9, .16, at=(0, -.2, 1.35), col='white', m='wood'); K.box(2.1, 1.9, 1.75, at=(0, .15, 1.5), col=SUN, m='boards'); K.box(2.12, 1.92, .4, at=(0, .15, 1.5), col=CORAL); K.box(1.5, .06, .75, at=(0, -.82, 2.25), col='#33586c')
        for s_ in (1, -1): K.box(1.65, 2.7, .12, at=(s_ * .72, 0, 3.55), rot=(0, s_ * 24, 0), col=AQUA, m='boards', mid=True)
        K.box(.8, 3.0, .1, at=(1.1, -2.4, .62), rot=(-26, 0, 0), col='white', m='wood', mid=True); rail([(-1.5, -1.6, 1.5), (.6, -1.6, 1.5)], .7, 'white', .03); rail([(-1.5, -1.6, 1.5), (-1.5, 1.2, 1.5)], .7, 'white', .03)
        K.box(.06, .06, 2.4, at=(-.95, 1.0, 3.2), col='white'); K.box(.95, .04, .55, at=(-.45, 1.0, 5.0), col='red'); K.lathe([(.3, -.05), (.42, 0), (.3, .05)], at=(-1.15, -.75, 2.3), rot=(90, 0, 0), col=CORAL, n=12)
def parasol(K, x, y, a, b, k=1):
    z = float(ground(x, y))
    with K.at(x, y, z, k=k):
        K.box(.07, .07, 2.3, col='white'); n = 8
        for i in range(n): p, q = i / n * math.tau, (i + 1) / n * math.tau; K.mesh([(0, 0, 2.55), (1.35 * math.cos(p), 1.35 * math.sin(p), 2.0), (1.35 * math.cos(q), 1.35 * math.sin(q), 2.0), (0, 0, 2.3)], [(0, 1, 2), (3, 2, 1)], col=a if i % 2 else b, smooth=0, keep=True)
        K.box(.7, 1.7, .06, at=(1.2, .1, .02), col=a); K.box(.7, .4, .12, at=(1.2, .8, .05), col=b)
def board(K, x, y, col, stripe, lean=8):
    with K.at(x, y, float(ground(x, y)) - .15, 20, lean): K.slab([(-.02, 0), (.2, .25), (.3, .9), (.28, 1.6), (0, 2.45), (-.28, 1.6), (-.3, .9), (-.2, .25)], .08, col=col, gloss=.4); K.box(.07, .1, 2.0, at=(0, 0, .2), col=stripe)
def rocket(K, x, y):
    """The pad stands on posts in the shallow water, the tower stays, the rocket goes."""
    with K.at(x, y, 0):
        K.solid(0, 0, 7.5); K.cyl(3.6, .7, at=(0, 0, .5), col='#c9ccc8', n=16, m='stone'); [K.cyl(.32, 2.6, at=(2.6 * math.cos(a), 2.6 * math.sin(a), -1.8), col='#aeb3b2', n=8) for a in np.arange(8) / 8 * math.tau]; K.cyl(1.35, .3, at=(0, 0, 1.2), col='#7b8386', n=12)
        with K.at(-2.3, 0, 1.2):
            for u in (-.55, .55):
                for v in (-.55, .55): K.box(.13, .13, 12.4, at=(u, v, 0), col=CORAL)
            for j in range(7):
                for w, y_, _ in sides(1.1, 1.1): K.box(1.1, .08, .1, at=(0, y_, j * 1.75 + 1.6), col=CORAL); K.box(2.0, .06, .08, at=(0, y_, j * 1.75 + .85), rot=(0, 56 if j % 2 else -56, 0), col=CORAL, mid=True)
            for z in (4.4, 8.4): K.box(1.25, .3, .24, at=(1.1, 0, z), col=CORAL)
            K.lamp(0, 0, 12.8, r=6, color='signal', p=.7, size=.12, halo=1); K.box(.2, .2, .25, at=(0, 0, 12.4), col='signal', glow=1)
    with K.part('fla_rocket', x, y, 1.6):
        K.cyl(.98, 7.4, at=(0, 0, .6), col='white', n=16, sub=2.5); K.lathe([(.98, 8.0), (.98, 9.0), (.72, 10.2), (.3, 11.1), (0, 11.5)], col='white', n=16); K.cyl(1.0, .7, at=(0, 0, 5.6), col='#23262d', n=16); K.cyl(1.0, .3, at=(0, 0, 8.0), col=CORAL, n=16); K.cyl(.5, .7, col='#565d63', n=10, r2=.36)
        for i in range(4):
            with K.at(rz=45 + i * 90): K.slab([(.9, .3), (2.0, -.2), (2.0, .5), (.9, 2.4)], .12, col=CORAL)
        for i in range(4): K.box(.5, .06, 1.6, at=(0, -.97, 2.0), col='#23262d') if i == 0 else None
        for i, ch in enumerate('FLORIDA'): K.text(ch, .62, 0, at=(0, -1.02, 5.15 - i * .5), col='#23262d', font='bold')
        with K.part('fla_flame', 0, 0, .1): K.lathe([(.36, 0), (.75, -1.2), (.55, -2.8), (0, -5.2)], col='#ffb03b', n=10, glow=1, m='led'); K.lathe([(.2, 0), (.4, -1.0), (0, -2.8)], col='#fff3c4', n=8, glow=1, m='led'); K.lamp(0, 0, -1.6, r=16, color='#ffb765', p=2.2, size=.3, halo=1)
def convertible(K, x, y, rz, col):
    """An open car with its nose to the sea, bench seats and chrome, and a surfboard on the back seat."""
    a = math.radians(rz); u, v = math.cos(a) * 2, math.sin(a) * 2; low, high = float(ground(x - u, y - v)), float(ground(x + u, y + v))
    with K.at(x, y, (low + high) / 2 + .06, rz), K.at(0, 0, 0, 0, 0, -math.degrees(math.atan2(high - low, 4))):
        with K.at(1.2, .45, 1.22, 0, 0, -16), K.at(0, 0, 0, 90, 90, 0): K.slab([(-.02, -1.2), (.2, -.95), (.3, -.3), (.28, .4), (0, 1.25), (-.28, .4), (-.3, -.3), (-.2, -.95)], .08, col=CORAL, gloss=.4)
        solid(4.6, 1.9)
        for u in (-1.45, 1.45):
            for v in (-.85, .85): K.cyl(.35, .22, at=(u, v, .35), rot=(90, 0, 0), col='#22242a', n=12, mid=True); K.cyl(.22, .26, at=(u, v, .35), rot=(90, 0, 0), col='white', n=8, mid=True)
        K.box(4.6, 1.8, .52, at=(0, 0, .3), col=col, m='carpaint', gloss=.6); K.box(1.5, 1.7, .2, at=(-1.45, 0, .8), col=col, m='carpaint', gloss=.6); K.box(1.1, 1.7, .14, at=(1.7, 0, .8), col=col, m='carpaint', gloss=.6); K.box(1.8, 1.4, .06, at=(.2, 0, .8), col='#f3ead9')
        for u in (0, .95): K.box(.3, 1.4, .5, at=(u + .1, 0, .75), rot=(0, 10, 0), col='#f3ead9')
        K.box(.05, 1.5, .5, at=(-.62, 0, .95), rot=(0, -28, 0), col='#bfe3ea'); K.box(4.7, .04, .07, at=(0, -.92, .55), col='silver'); K.box(4.7, .04, .07, at=(0, .92, .55), col='silver')
        for e in (-2.32, 2.32): K.box(.12, 1.85, .16, at=(e, 0, .34), col='silver'); [K.cyl(.12, .06, at=(e, v, .66), rot=(0, 90, 0), col='#fff0c4' if e < 0 else 'tail', n=8, mid=True, glow=.5) for v in (-.68, .68)]
def build(K):
    hotel(K, 65.4, 5.4, 3, PINK, AQUA, 'OCEAN', fin=1); hotel(K, 71.2, 4.7, 2, SUN, CORAL, 'PALMS', fin=1)
    K.act('fla_neon', 'keys', keys=[{'t': 0, 'light': 1}, {'t': 3.1, 'light': 1}, {'t': 3.16, 'light': .35}, {'t': 3.24, 'light': 1}, {'t': 3.34, 'light': .5}, {'t': 3.42, 'light': 1}, {'t': 6.4, 'light': 1}], loop=6.4)
    convertible(K, -54.5, 137.4, -66, AQUA)
    for s_, side in ((56.6, 4.6), (70.4, 6.4)): x, y, _, _ = road_at(s_, side); K.tree('palm', x, y, 1.0); K.solid(x, y, .5, h=5)
    for x, y, k in ((-56.5, 141.2, .9), (-68.6, 139.4, 1.05), (-71.5, 142.2, .95)): K.tree('palm', x, y, k)
    hut(K, -65.2, 139.6, 12); parasol(K, -58.8, 141.6, CORAL, 'white'); parasol(K, -61.9, 142.4, AQUA, SUN, .95); parasol(K, -70.5, 144.0, SUN, 'white')
    board(K, -62.4, 138.6, AQUA, 'white'); board(K, -61.6, 138.75, CORAL, 'white', 11); board(K, -60.8, 138.9, SUN, CORAL, 6); K.ball(.36, at=(-57.4, 143.0, float(ground(-57.4, 143.0)) + .3), col=CORAL, n=2)
    rocket(K, -76.0, 148.8)
    K.act('fla_rocket', 'keys', when='harbor', wait=1.1, still='first', keys=[{'t': 0, 'at': (0, 0, 0), 'show': 1}, {'t': .5, 'at': (0, 0, .15)}, {'t': 1.2, 'at': (0, 0, 1.6)}, {'t': 2.0, 'at': (.1, 0, 6.5)}, {'t': 3.0, 'at': (.5, .3, 18)}, {'t': 4.2, 'at': (1.6, 1, 42)}, {'t': 5.6, 'at': (4, 2.4, 86), 'show': 1}, {'t': 5.7, 'at': (4, 2.4, 90), 'show': 0}])
    K.act('fla_flame', 'keys', when='harbor', wait=.75, still='first', keys=[{'t': 0, 'show': 0, 'k': .2}, {'t': .02, 'show': 1, 'k': .3}, {'t': .5, 'show': 1, 'k': 1}, {'t': 6, 'show': 1, 'k': 1.15}]); K.spot("launch", -76.0, 148.8, 1.4)
    with K.part('fla_float', -57.5, 149.2, .1, 25):
        K.lathe([(.62, -.12), (.95, 0), (1.0, .2), (.85, .38), (.62, .4)], col='#ff8fb1', n=14); K.tube([(0, .75, .3), (0, 1.0, .9), (0, .8, 1.5), (0, 1.0, 1.8), (0, 1.3, 1.65)], .13, col='#ff8fb1', n=6); K.box(.12, .3, .12, at=(0, 1.45, 1.52), col='#23262d'); K.box(.12, .5, .2, at=(0, -.85, .4), rot=(30, 0, 0), col='#ff6f9c')
    K.spot('answer2', -57.5, 149.2, .6)
    K.act('fla_float', 'swing', axis=(1, 0, .4), by=7, seconds=4.2)
    x, y, t = beside(64.9, 5.4)
    with K.at(x, y, float(ground(x, y)) + .1, t - 8): letters('FLORIDA', 1.3, col=CORAL)
    x, y, t = beside(68.6, 5.0)
    with K.at(x, y, float(ground(x, y)), t - 10): boy(.88)
    x, y, t = beside(68.8, 3.2)
    with K.at(x, y, float(ground(x, y)), t): tripod(); K.spot('flash2', 0, .2, 1.25)
