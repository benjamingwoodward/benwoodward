"""Draper, Utah: two houses with driveways under the mountain wall, a hoop, a trampoline, a paraglider overhead, and a porch light that comes on."""
from .base import *
def house(K, x, y, rz, col, trim, roof, flip=1, porch=False):
    """Two storeys with a gable, a garage beside it, a porch in between."""
    with K.at(x, y, 3.6, rz):
        with K.at(-1.45 * flip, 0, 0): solid(4.4, 5.2, y=2.6); gabled(4.4, 5.2, 4.7, 2.0, col, roof); K.box(4.5, .16, 1.0, at=(0, -.03, 0), col='#a89c8a', m='stone')
        with K.at(2.35 * flip, .7, 0): solid(3.3, 4.4, y=2.2); gabled(3.3, 4.4, 2.7, 1.2, trim, roof); K.box(2.5, .08, 2.15, at=(0, -.03, 0), col='white'); [K.box(2.3, .04, .05, at=(0, -.09, .5 + j * .52), col='#cfd3d2') for j in range(3)]; quads([(-1.05 + i * .56, 1.72, .42, .28) for i in range(4)], -.09, WARM, glow=.34)
        with K.at(-1.45 * flip, 0, 0):
            for u, z, w, h in ((-1.05, 1.15, 1.3, 1.35), (-1.0, 3.35, .95, 1.2), (.95, 3.35, .95, 1.2)): K.box(w + .24, .08, h + .24, at=(u, -.03, z - .12), col='white'); quads([(u - w / 2, z, w, h)], -.09, WARM if u > 0 or w > 1 else '#4d6c80', glow=.36 if u > 0 or w > 1 else 0); K.box(.06, .03, h, at=(u, -.11, z), col='white'); K.box(w, .03, .06, at=(u, -.11, z + h / 2), col='white')
            K.cyl(.36, .08, at=(0, -.05, 5.45), rot=(90, 0, 0), col='white', n=12, mid=True)
            K.box(1.0, .1, 2.15, at=(1.1, -.05, .1), col='#a63a2c' if flip > 0 else '#2f5d7a'); K.box(1.3, .06, 2.35, at=(1.1, -.01, .05), col='white'); K.box(2.1, 1.5, .18, at=(1.1, -.75, 0), col='#c9bfa8', m='stone'); K.box(2.3, 1.7, .16, at=(1.1, -.75, 2.6), col=roof); [K.box(.16, .16, 2.45, at=(1.1 + u, -1.4, .15), col='white') for u in (-.95, .95)]
            with lit('dra_porch') if porch else K.at(): K.box(.2, .2, .32, at=(1.1, -1.0, 2.24), col='#ffe2a0', glow=1, m='led'); K.lamp(1.1, -1.1, 2.2, r=9, p=1.1, size=.13, halo=1)
        with K.at(0, 5.2, 0, 180): R = [(1.45 * flip + u - .45, z, .9, 1.15) for u in (-1.1, 1.1) for z in (1.1, 3.35)]; quads([(a - .1, b - .1, c + .2, e + .2) for a, b, c, e in R], -.03, 'white'); quads(R, -.05, '#4d6c80')
        with K.at(-1.45 * flip, 0, 0): K.box(.7, .7, 2.0, at=(-1.5, 3.6, 5.0), col='brick', m='brick')
        gx = 2.35 * flip; return gx
def hoop(K, x, y, rz):
    with K.at(x, y, 3.65, rz):
        K.solid(0, 0, .3); K.box(.13, .13, 3.0, col='#3a4148'); K.box(.1, .7, .1, at=(0, -.35, 2.9), col='#3a4148'); K.box(1.5, .07, 1.0, at=(0, -.72, 2.6), col='white'); K.box(.5, .03, .38, at=(0, -.77, 2.75), col='#d9463a'); K.box(.42, .03, .3, at=(0, -.79, 2.79), col='white')
        ring_ = [(.23 * math.cos(a), -1.05 + .23 * math.sin(a), 2.68) for a in np.arange(10) / 10 * math.tau]; K.tube(ring_, .025, col='#e8622c', n=4, round=False, closed=True); [K.box(.02, .02, .42, at=(.2 * math.cos(a), -1.05 + .2 * math.sin(a), 2.28), col='white') for a in np.arange(8) / 8 * math.tau]
def trampoline(K, x, y):
    with K.at(x, y, float(ground(x, y))):
        K.solid(0, 0, 3.2); K.cyl(1.45, .06, at=(0, 0, .72), col='#23262d', n=18); K.lathe([(1.42, .7), (1.42, .8), (1.72, .8), (1.72, .7)], col='#2f6fb0', n=18)
        for a in np.arange(6) / 6 * math.tau: K.box(.07, .07, 2.6, at=(1.7 * math.cos(a), 1.7 * math.sin(a), 0), col='#9aa3a8')
        for z in (1.6, 2.6): K.tube([(1.7 * math.cos(a), 1.7 * math.sin(a), z) for a in np.arange(12) / 12 * math.tau], .02, col='#5a6a76', n=3, round=False, closed=True)
def glider(K):
    """Somebody is always in the air over Draper."""
    with K.part('dra_glider', -62, 118, 27):
        n = 11; top, low = [], []
        for i in range(n): a = math.radians(-62 + 124 * i / (n - 1)); c = 1.0 - .35 * abs(i / (n - 1) * 2 - 1) ** 2; x, z = 4.6 * math.sin(a), 4.6 * math.cos(a) - .2; top.append((x, c * .8, z)); low.append((x, -c * .8, z - .05))
        for i in range(n - 1): K.mesh([top[i], top[i + 1], low[i + 1], low[i], (top[i][0] * 1.05, 0, top[i][2] * 1.05), (top[i + 1][0] * 1.05, 0, top[i + 1][2] * 1.05)], [(0, 1, 5, 4), (4, 5, 2, 3), (3, 2, 1, 0)], col=('#ff7a2f', '#ffd24a', '#ff7a2f', 'white')[i % 4], smooth=0)
        for i in (0, 3, 7, 10): K.tube([low[i], (0, -.1, .55)], .015, col='#5a6a76', n=3, round=False)
        K.box(.4, .34, .75, at=(0, -.05, -.1), col='#2f6fb0'); K.ball(.19, at=(0, 0, .82), col='white', n=1); K.box(.34, .95, .22, at=(0, .55, -.1), col='#23262d')
    K.act('dra_glider', 'path', points=[(-61 + 13 * math.cos(a), 107 + 11 * math.sin(a), 25 + 2.4 * math.sin(a * 2)) for a in np.arange(12) / 12 * math.tau], seconds=27, loop=True)
def build(K):
    house(K, -64.4, 101.7, 0, '#e9dcc0', '#d8c8a8', '#5a6068', 1, True); house(K, -56.2, 102.3, 0, '#8fa6b4', '#7e96a5', '#4c4a50', 1)
    for x in (-62.05, -53.85): pave([(x - 1.35, 97.0), (x + 1.35, 97.0), (x + 1.35, 103.0), (x - 1.35, 103.0)], '#c3beb2', .06, 2.2)
    for x in (-65.0, -56.8): pave([(x + .6, 97.1), (x + 1.4, 97.1), (x + 1.4, 101.0), (x + .6, 101.0)], '#d8cfbd', .06, 1.8)
    hoop(K, -60.2, 101.6, 0); trampoline(K, -51.6, 106.6); glider(K)
    with K.part('dra_ball', -60.2, 99.6, 3.85): K.ball(.17, col='#e07a2c', n=2)
    K.act('dra_ball', 'keys', loop=.72, keys=[{'t': 0, 'at': (0, 0, 0)}, {'t': .14, 'at': (0, 0, .62)}, {'t': .34, 'at': (0, 0, .95)}, {'t': .54, 'at': (0, 0, .62)}, {'t': .68, 'at': (0, 0, 0)}])
    for x, c in ((-66.9, '#2f5d7a'), (-58.7, '#4a5a4a')):
        with K.at(x, 97.9, float(ground(x, 97.9))): K.solid(0, 0, .4); K.box(.1, .1, 1.0, col='#6b4a32'); K.box(.26, .5, .26, at=(0, 0, 1.0), col=c); K.cyl(.13, .5, at=(0, 0, 1.26), rot=(90, 0, 0), col=c, n=10, mid=True); K.box(.03, .06, .26, at=(.15, .1, 1.24), col='red')
    for x in (-68.4, -60.4, -52.4): [K.box(.5, .5, .5, at=(x + u, 101.0, 3.6), col='#6f8f5a', m='leaf') for u in (-.35, .35)] if x != -60.4 else None
    x, y, t = beside(136.2, -4.5)
    with K.at(x, y, float(ground(x, y)) + .05, t): letters('DRAPER', 1.35, col='#2f6fb0')
    x, y, t = beside(130.4, -4.4)
    with K.at(x, y, float(ground(x, y)), t + 6): boy(1.2)
    x, y, t = beside(129.6, -3.2)
    with K.at(x, y, float(ground(x, y)), t + 6): tripod(); K.spot('flash6', 0, .2, 1.25)
    K.spot('answer6', -63.4, 100.4, 5.6); K.spot('porch', -63.4, 100.4, 5.9)
    K.act('dra_porch', 'keys', when='harbor', wait=3.5, keys=[{'t': 0, 'light': .05}, {'t': .05, 'light': 1.8}, {'t': .6, 'light': 1}])
