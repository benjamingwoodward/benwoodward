"""Vancouver: five sails on the pier, green glass towers, the steam clock, a seaplane that takes off, mountains across the water."""
from .base import *
GLASS, TEAL, WHITE = '#8cc7b5', '#3f8f86', '#f6f3ea'
def pier(K, x0=-92.2, y=114.6):
    """The pier with the sails runs out into the bay. Its roof shines when the city wakes."""
    L, W, Z = 19.0, 9.2, 2.25; cx = x0 - L / 2
    with K.at(cx, y, 0):
        K.solid(0, 0, L, W); K.box(L, W, .4, at=(0, 0, Z - .4), col='#cbb892', m='wood', sub=3.2); [K.cyl(.28, 3.4, at=(-L / 2 + 1 + i * 2.4, v, -1.6), col='#7c6a55', n=7) for i in range(8) for v in (-W / 2 + .6, W / 2 - .6)]
        rail([(-L / 2 + .2, -W / 2 + .2, Z), (L / 2, -W / 2 + .2, Z)], .9, WHITE, .035); rail([(-L / 2 + .2, W / 2 - .2, Z), (L / 2, W / 2 - .2, Z)], .9, WHITE, .035); rail([(-L / 2 + .2, -W / 2 + .2, Z), (-L / 2 + .2, W / 2 - .2, Z)], .9, WHITE, .035)
        with K.at(.6, 0, Z):
            K.box(15.8, 6.2, 3.3, col=WHITE, m='plaster', sub=3); K.box(16.3, 6.8, .3, at=(0, 0, 3.3), col=TEAL); K.box(15.4, 5.6, .5, at=(0, 0, 3.6), col=WHITE)
            for s_ in (0, 180):
                with K.at(rz=s_): quads([(-7.5 + i * 1.26, 1.35, 1.06, 1.5) for i in range(12)], -3.13, '#5f9fae'); K.box(15.8, .1, .3, at=(0, -3.12, .5), col=TEAL)
            with K.at(rz=90): quads([(-2.6 + i * 1.32, .3, 1.16, 2.7) for i in range(4)], -7.94, WARM, glow=.34)
            for i in range(5):
                with K.at(-6.3 + i * 3.15, 0, 4.1), lit('van_sails'):
                    a, b = 1.47, 3.0; V = [(-a, -b, .15), (0, -b - .35, .9), (a, -b, .15), (a, 0, .95), (a, b, .15), (0, b + .35, .9), (-a, b, .15), (-a, 0, .95), (0, -1.5, 5.6), (0, 1.5, 5.6), (0, 0, 3.5)]
                    K.mesh(V, [(0, 1, 8), (1, 2, 8), (2, 3, 8), (3, 10, 8), (3, 9, 10), (3, 4, 9), (4, 5, 9), (5, 6, 9), (6, 7, 9), (7, 10, 9), (7, 8, 10), (7, 0, 8)], col=('#fffaf0', '#f4eee2')[i % 2], m='cloth', smooth=0, glow=.05)
                    K.tube([(-a, 0, .97), (-.42, -.85, 3.0), (0, -1.5, 5.62), (.42, -.85, 3.0), (a, 0, .97)], .05, col=TEAL, n=3, round=False)
                for v in (-1.55, 1.55): K.box(.12, .12, 6.3, at=(-6.3 + i * 3.15, v, 3.8), col='#cfd8da')
        with lit('van_sails'): [K.lamp(-5.5 + i * 5.6, -.2, Z + 6.0, r=9, color='#ffd9b0', p=.8, size=.05, halo=0) for i in range(3)]
        for u in (-8.6, 8.4):
            for v in (-4.2, 4.2):
                with K.at(u, v, Z): post(2.8, col='#3b5a58', light='van_sails', r=5, p=.5)
def condo(K, x, y, w, h, rz=0, tree=False):
    """A slim tower of green glass with white balconies."""
    with K.at(x, y, 2.2, rz):
        solid(w + .3, w + .3); K.box(w + 1.2, w + .8, 2.4, col='#cfd6d0', m='stone'); K.box(w, w, h, col='#b4dccd', sub=3); K.box(w * .5, w * .5, 1.2, at=(0, 0, h), col=TEAL); K.box(w + .1, w + .1, .3, at=(0, 0, h - .1), col=WHITE)
        for j in range(1, int((h - 2.4) / 1.25) + 1): z = 1.6 + j * 1.25; K.box(w + .42, w * .62, .13, at=(0, 0, z), col=WHITE); K.box(w * .62, w + .42, .13, at=(0, 0, z), col=WHITE)
        for wa, y_, r in sides(w, w): panes(w * .5, h - 3.4, 2, int((h - 3.4) / 1.25), 2.95, y_ - .02, .74, .6, light='van_glow' if r in (0, 90) else None, share=.4, dark='#4f9186'); quads([(-w / 2 - .4 + i * 1.3, .3, 1.0, 1.7) for i in range(int((w + .9) / 1.3))], y_ - .62 if r in (90, 270) else y_ - .42, WARM, glow=.34)
        if tree: K.box(2.3, 2.3, .5, at=(0, 0, h + .2), col='#7d5a3c'); K.tree('oak', 0, 0, .62, z=h + .6)
def steamclock(K, x=-85.3, y=122.4, t=84):
    """It runs on steam and whistles the hour."""
    with K.at(x, y, float(ground(x, y)), t):
        solid(.95, .95); br = '#8a6a34'; gn = '#3f6a5c'; K.box(1.15, 1.15, .4, col='#b7ab95', m='stone'); K.box(.9, .9, .6, at=(0, 0, .4), col=gn, m='metal'); K.box(.72, .72, 1.75, at=(0, 0, 1.0), col=br, m='metal')
        for w, y_, _ in sides(.72, .72): quads([(-.24, 1.2, .48, 1.35)], y_ - .03, '#ffdf9a', glow=.35); K.cyl(.36, .05, at=(0, y_ - .17, 3.22), rot=(90, 0, 0), col='#fff3d0', n=16, mid=True, glow=.45); K.box(.05, .03, .27, at=(0, y_ - .21, 3.33), col='#24303a', mid=True); K.box(.05, .03, .2, at=(.09, y_ - .21, 3.22), rot=(0, 90, 0), col='#24303a', mid=True)
        K.box(1.0, 1.0, .16, at=(0, 0, 2.72), col=gn, m='metal'); K.box(1.0, 1.0, .85, at=(0, 0, 2.8), col=br, m='metal'); K.box(1.15, 1.15, .14, at=(0, 0, 3.65), col=gn, m='metal'); K.box(.8, .8, .5, at=(0, 0, 3.79), col=gn, m='metal', top=(.4, .4))
        for u in (-.42, .42):
            for v in (-.42, .42): K.cyl(.06, .62, at=(u, v, 3.79), col='gold', n=6)
        K.cyl(.09, .75, at=(0, 0, 4.2), col='gold', n=8); K.spot('steam1', 0, 0, 5.0); K.spot('answer4', 0, 0, 4.8); K.lamp(0, -.8, 3.3, r=4.5, p=.5, size=.04, halo=.5)
def seaplane(K):
    """It waits at the dock. When the city wakes it takes off, flies around the point and comes back in."""
    x, y = -99.0, 106.6
    K.box(11, 1.5, .22, at=(-96.6, 108.2, .45), col='#b99a6b', m='wood'); [K.cyl(.14, 2.2, at=(-101.4 + i * 3.2, 108.2 + v, -1.3), col='#7c6a55', n=6) for i in range(4) for v in (-.75, .75)]; K.solid(-96.6, 108.2, 11, 1.5)
    with K.part('van_plane', x, y, .55, 90):
        y_, w_ = '#f2bd3a', WHITE
        for u in (-.95, .95): K.box(.42, 4.4, .42, at=(u, .2, -.35), col=w_, top=(1, .94)); [K.box(.07, .07, .85, at=(u * .82, v, 0), rot=(0, u * -12, 0), col='silver') for v in (-.7, .9)]
        K.box(.95, 3.4, 1.1, at=(0, .4, .75), col=y_, m='carpaint', gloss=.5, top=(.8, .94)); K.box(.62, 3.0, .75, at=(0, -2.6, .95), col=y_, m='carpaint', gloss=.5, top=(.5, .9)); K.cyl(.46, .7, at=(0, 2.35, 1.22), rot=(90, 0, 0), col='#d7dcdc', n=10, mid=True); K.box(.8, .9, .5, at=(0, 1.05, 1.5), col='#33586c'); K.box(.97, 1.3, .34, at=(0, -.05, 1.38), col='#33586c')
        K.box(9.4, 1.35, .15, at=(0, .55, 2.05), col=w_); K.box(1.2, 1.37, .17, at=(4.1, .55, 2.04), col='red'); K.box(1.2, 1.37, .17, at=(-4.1, .55, 2.04), col='red'); K.box(3.0, .75, .1, at=(0, -3.75, 1.5), col=w_); K.slab([(-.45, 0), (.45, 0), (.3, 1.35), (-.25, 1.35)], .1, at=(0, -3.75, 1.45), rot=(0, 0, 90), col='red')
        for u in (-1.7, 1.7): K.tube([(u * .28, .5, 1.0), (u, .5, 2.05)], .05, col='silver', n=4, round=False)
        with K.part('van_prop', 0, 2.78, 1.22): K.box(.14, .05, 1.7, col='#24303a', mid=True); K.box(1.7, .05, .14, col='#24303a', mid=True); K.ball(.13, col='red', n=1)
    K.act('van_prop', 'spin', axis=(0, 1, 0), by=360, seconds=.42, when='harbor', wait=1.5)
    R = [(-99, 106.6, .55), (-103, 106.2, .55), (-109, 105.2, .55), (-117, 103.8, .7), (-126, 103.6, 3.0), (-137, 106, 8.0), (-147, 115, 13), (-149, 130, 17), (-140, 147, 20), (-120, 158, 21), (-96, 163, 21), (-74, 163, 21), (-66, 172, 21), (-80, 181, 20), (-110, 180, 19), (-140, 170, 17), (-160, 150, 14), (-164, 128, 10), (-154, 111, 6), (-140, 104.5, 2.4), (-126, 103.2, .6), (-114, 104.4, .55), (-104, 106.0, .55)]
    K.act('van_plane', 'path', when='harbor', wait=2.3, points=R, seconds=38, loop=True)
def mountains(K):
    """Snow on the mountains across the water."""
    for x, y, r, h, sd in ((-146, 108, 11, 13, 2), (-152, 122, 13, 17, 5), (-141, 126, 8, 9, 9)):
        q = random.Random(sd); n = 9; R = []
        for t, f in ((0, 1), (.34, .7), (.62, .4), (.84, .17)): R.append([(r * f * q.uniform(.78, 1.2) * math.cos(a), r * f * q.uniform(.78, 1.2) * math.sin(a), h * t * q.uniform(.92, 1.08) - (1.5 if t == 0 else 0)) for a in np.arange(n) / n * math.tau])
        with K.at(x, y, 0):
            K.solid(0, 0, r * 1.7); shape(R[:3], '#6c88a3', close=False, m='stone'); top = R[2:]; m = len(top[0])
            K.mesh(top[0] + top[1] + [(0, 0, h)], [(i, (i + 1) % m, m + (i + 1) % m, m + i) for i in range(m)] + [(m + i, m + (i + 1) % m, 2 * m) for i in range(m)], col='#f4f7fa', smooth=0, m='snow')
def build(K):
    K.box(6.4, 19.4, 3.4, at=(-88.2, 112.5, -1.15), col='#c9bfa8', m='stone'); K.box(.4, 19.4, .3, at=(-91.2, 112.5, 2.25), col=WHITE)
    pier(K); condo(K, -88.6, 104.9, 3.5, 18.5, 4, True); condo(K, -88.4, 121.0, 3.2, 13.0, -6); steamclock(K); seaplane(K); mountains(K)
    for x, y, k in ((-85.2, 101.6, .85), (-91.2, 100.9, .7)): K.tree('spruce', x, y, k)
    for y in (109.4, 118.4):
        with K.at(-90.4, y, 2.27): post(3.0, col='#3b5a58', light='van_glow', r=6, p=.6)
    with K.at(-87.2, 113.9, 2.27, 90): letters('VANCOUVER', 1.22, col='#17586b')
    x, y, t = beside(98.6, 5.0)
    with K.at(x, y, float(ground(x, y)), t - 14): boy(1.02)
    x, y, t = beside(99.0, 3.3)
    with K.at(x, y, float(ground(x, y)), t - 14): tripod(); K.spot('flash4', 0, .2, 1.25)
    for n, w in (('van_sails', 2.3), ('van_glow', 2.5)): K.act(n, 'keys', when='harbor', wait=w, keys=[{'t': 0, 'light': .15}, {'t': .05, 'light': 1.7}, {'t': .5, 'light': 1}])
