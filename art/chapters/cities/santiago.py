"""Santiago de Chile: a glass tower at the foot of the hill, bright houses above it, tin roofs above those, and a cable car over all of them."""
from .base import *
COLS = ('#e0a53a', '#c8573a', '#3f9a94', '#e7c768', '#4f7fb5', '#d9808a', '#8fb36a', '#d46a35', '#f0e2c6', '#7a6bb0')
def casa(K, x, y, w, d, h, col, rz=180, tin=False, warm=.5, base=2.6):
    """A house on the slope. Its foot reaches down into the hill, its front looks over the city."""
    z = max(float(ground(x, y)), float(ground(x, y + d / 2)) + .3)
    with K.at(x, y, z, rz):
        K.box(w - .15, d - .1, base, at=(0, 0, -base), col='#b39a78', m='stone'); K.box(w, d, h, col=col, m='boards' if tin else 'plaster')
        if tin: K.box(w + .5, d + .6, .12, at=(0, -.05, h + .16), rot=(-9, 0, 0), col=B.dice.choice(('#a9b3b5', '#9a7a5c', '#b8674a')), m='metal')
        else: K.box(w + .24, d + .24, .2, at=(0, 0, h), col=B.dice.choice(('#b5563a', '#f0e6d2', '#b5563a')))
        for f in range(max(1, int(h / 2.1))):
            for u in ((-w / 4, w / 4) if w > 2.3 else (0,)):
                on = B.dice.random() < warm; z_ = .75 + f * 2.05; K.box(.86, .06, 1.12, at=(u, -d / 2 - .02, z_ - .1), col='white' if not tin else '#6b5a48')
                if on:
                    with lit('scl_lights'): quads([(u - .33, z_, .66, .92)], -d / 2 - .07, WARM, glow=.42)
                else: quads([(u - .33, z_, .66, .92)], -d / 2 - .07, '#45606e')
        if not tin and B.dice.random() < .6: K.box(w * .8, .5, .1, at=(0, -d / 2 - .25, 2.3), col='#6b4a32'); [K.box(.05, .05, .5, at=(-w * .38 + i * w * .19, -d / 2 - .46, 2.4), col='#6b4a32') for i in range(5)]
def glass(K, x, y, w, h):
    """The tall one: a glass needle that gets narrower at the top."""
    z = float(ground(x, y)); g = '#79b3cf'
    with K.at(x, y, z - .6, 10):
        solid(w + .6, w + .6); K.box(w + 1.3, w + 1.3, 5.8, at=(0, 0, -3), col='#e2ddd0', m='stone'); K.box(w, w, h, at=(0, 0, .6), col='#c6e0ec', top=(.72, .72), sub=4); K.box(w * .5, w * .5, 2.6, at=(0, 0, h + .5), col='#dfe9ee', top=(.7, .7)); K.box(.1, .1, 2.2, at=(0, 0, h + 3.0), col='silver')
        for wa, y_, r in sides(w, w):
            for j in range(2, int(h / 1.5)): t_ = (j * 1.5) / h; k = 1 - .28 * t_; K.box(w * k - .42, .06, .8, at=(0, y_ * k - .03, .6 + j * 1.5 + .28), rot=(0, 0, 0), col=g, m='glass', gloss=.6)
            if r in (180, 90):
                with lit('scl_lights'):
                    for _ in range(12): j = B.dice.randrange(2, int(h / 1.5) - 1); t_ = (j * 1.5 + .7) / h; k = 1 - .28 * t_; K.box(.55, .05, .75, at=(B.dice.uniform(-.3, .3) * w * k, y_ * k - .07, .6 + j * 1.5 + .3), col=WARM, glow=.42)
            quads([(-w / 2 - .4 + i * 1.05, .9, .8, 1.5) for i in range(int((w + 1) / 1.05))], y_ - .68, WARM, glow=.34)
def cable(K, a, b):
    """Two cabins, one goes up while the other comes down."""
    za, zb = float(ground(*a)), float(ground(*b)); A, Z = (a[0], a[1], za + 4.4), (b[0], b[1], zb + 3.6); rz = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])) + 90; s_ = (math.cos(math.radians(rz)) * .95, math.sin(math.radians(rz)) * .95)
    for (x, y, z), h, col in ((A, 4.4, '#d9463a'), (Z, 3.6, '#d9463a')):
        with K.at(x, y, z - h, rz): solid(3.4, 2.6); K.box(3.4, 2.6, h - 1.2, col='#efe3cc', m='plaster'); quads([(-1.3, .8, 1.1, 1.3), (.2, .8, 1.1, 1.3)], -1.34, WARM, glow=.34); K.box(3.9, 3.4, .22, at=(0, 0, h + .9), col=col); [K.box(.16, .16, 2.2, at=(u, v, h - 1.2), col='#6b4a32') for u in (-1.6, 1.6) for v in (-1.1, 1.1)]
    for s in (1, -1): K.tube([(A[0] + s * s_[0], A[1] + s * s_[1], A[2] + .5), ((A[0] + Z[0]) / 2 + s * s_[0], (A[1] + Z[1]) / 2 + s * s_[1], (A[2] + Z[2]) / 2 - .1), (Z[0] + s * s_[0], Z[1] + s * s_[1], Z[2] + .5)], .035, col='#2f3a40', n=4, round=False)
    d = [Z[i] - A[i] for i in range(3)]; c, n = math.cos(math.radians(-rz)), math.sin(math.radians(-rz)); D = (d[0] * c - d[1] * n, d[0] * n + d[1] * c, d[2]); f0, f1 = .08, .9
    for i, s in enumerate((1, -1)):
        with K.part(f'scl_cabin{i + 1}', A[0] + s * s_[0], A[1] + s * s_[1], A[2] + .5, rz):
            K.box(.08, .08, .75, at=(0, 0, -.7), col='#2f3a40'); K.box(1.05, 1.25, 1.15, at=(0, 0, -1.85), col=('#e8402f', '#f2b632')[i]); K.box(1.09, 1.29, .5, at=(0, 0, -1.4), col='#bfe3ea'); K.box(1.15, 1.35, .12, at=(0, 0, -.76), col='white')
            for u in (-.5, .5): K.box(.07, 1.3, .5, at=(u, 0, -1.4), col='white')
        lo, hi = tuple(v * f0 for v in D), tuple(v * f1 for v in D); lo, hi = (lo, hi) if i == 0 else (hi, lo); K.act(f'scl_cabin{i + 1}', 'keys', loop=26, keys=[{'t': 0, 'at': lo}, {'t': 1, 'at': lo}, {'t': 13, 'at': hi}, {'t': 14, 'at': hi}, {'t': 26, 'at': lo}])
def build(K):
    glass(K, -93.2, 90.2, 3.4, 23.0)                   # everything stands far enough up the hill for the track to the cove to pass below, on the sand
    for x, y, w, h, c in ((-100.4, 89.2, 3.0, 4.4, 8), (-85.9, 95.6, 2.7, 4.4, 0), (-82.6, 93.7, 3.0, 4.2, 2), (-97.2, 90.1, 2.8, 4.2, 5), (-89.4, 91.2, 2.8, 4.3, 1), (-86.4, 91.8, 2.9, 2.5, 4), (-83.0, 90.6, 2.7, 4.2, 9), (-97.0, 86.8, 2.8, 2.4, 6), (-88.4, 88.2, 2.7, 2.5, 3), (-84.6, 87.6, 2.8, 2.6, 0)): casa(K, x, y, w, 2.6, h, COLS[c])
    for x, y, c in ((-94.4, 85.2, 2), (-91.6, 85.0, 5), (-88.8, 85.4, 1), (-86.0, 85.0, 8), (-90.2, 82.6, 3), (-87.4, 82.4, 7), (-93.2, 82.6, 4)): casa(K, x, y, 2.1, 1.9, 1.9, COLS[c], 180 + B.dice.uniform(-8, 8), True, .6, 2.2)
    cable(K, (-88.9, 94.2), (-82.0, 83.4))
    for x, y in ((-95.6, 92.6), (-98.6, 98.2)): K.tree('palm', x, y, .85)
    with K.at(-80.2, 95.4, float(ground(-80.2, 95.4)), 153): K.box(9.4, 1.0, 5.0, at=(0, .1, -4.4), col='#b39a78', m='stone')
    with K.at(-80.2, 95.4, float(ground(-80.2, 95.4)) + .34, 153): letters('SANTIAGO', 1.2, col='#d2452f', plinth=False)
    with snapshot(104.6, -5.4, -40, 'flash5', .90, .35, aside=-32, pose='kite', top='sweater', cuffs=1):      # the fourth kite is his
        with K.part('scl_mine', -.10, -.33, 1.22):
            top = (-2.6, -1.4, 7.4); K.tube([(0, 0, 0), (-.9, -.6, 2.9), top], .008, col='#f0ece0', n=3, round=False)
            with K.at(*top, 24, -20, 14, .62): K.mesh([(0, 0, 1), (.85, 0, 0), (0, 0, -1), (-.85, 0, 0)], [(0, 1, 3), (1, 2, 3)], col=B.YELLOW, smooth=0, m='cloth', mods=[thicken(.03)], glow=.12); K.mesh([(0, -.03, 1), (.42, -.03, .5), (-.42, -.03, .5)], [(0, 1, 2)], col='#d2322d', smooth=0, m='cloth', mods=[thicken(.02)], glow=.12); [K.box(.2, .02, .1, at=(.12 * (-1) ** i, 0, -1.25 - i * .3), rot=(0, 25 * (-1) ** i, 0), col=('#d2322d', B.YELLOW)[i % 2]) for i in range(5)]
        K.act('scl_mine', 'swing', axis=(0, 1, 0), by=5, seconds=5.2)
    K.spot('answer5', -88.9, 94.2, float(ground(-88.9, 94.2)) + 4)
    # kites over the hill, as in September
    with K.part('scl_kites', -87.5, 92.5, 9.0, 160):
        for u, v, z, k, a, b, r in ((-5.2, 0, 11.5, 1.25, '#d2322d', 'white', 14), (0.4, 1.5, 15.5, 1.45, '#2f6fb0', '#f2c13a', -10), (5.4, -.6, 12.6, 1.2, '#3f9a5c', '#f2c13a', 8)):
            with K.at(u, v, z, r, -18, r, k):
                K.mesh([(0, 0, 1), (.85, 0, 0), (0, 0, -1), (-.85, 0, 0)], [(0, 1, 3), (1, 2, 3)], col=a, smooth=0, m='cloth', mods=[thicken(.03)], glow=.12); K.mesh([(0, -.03, 1), (.42, -.03, .5), (-.42, -.03, .5)], [(0, 1, 2)], col=b, smooth=0, m='cloth', mods=[thicken(.02)], glow=.12)
                for i in range(5): K.box(.2, .02, .1, at=(.12 * (-1) ** i, 0, -1.25 - i * .3), rot=(0, 25 * (-1) ** i, 0), col=(a, b)[i % 2])
            K.tube([(u, v, z - .4), (u * .62, v * .5, z * .45), (u * .3, 0, 0)], .014, col='#f0ece0', n=3, round=False)
    K.act('scl_kites', 'keys', when='harbor', wait=2.9, keys=[{'t': 0, 'k': .05, 'show': 0}, {'t': .03, 'k': .12, 'show': 1}, {'t': 1.5, 'k': 1.06}, {'t': 2.0, 'k': 1}]); K.act('scl_kites', 'swing', axis=(0, 0, 1), by=5, seconds=5.2)
    K.act('scl_lights', 'keys', when='harbor', wait=2.9, keys=[{'t': 0, 'light': .12}, {'t': .05, 'light': 1.7}, {'t': .5, 'light': 1}])
