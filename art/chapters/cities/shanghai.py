"""Shanghai: the towers on the point, the old lanes with the shop where a movie costs a dollar, red lanterns over the road, a gate, a river boat."""
from .base import *
RED, DARK, GOLD, TILE = '#c8202b', '#7e1a20', '#e6b54c', '#4d5a63'
def pearl(K, x, y, z):
    """The tower with the pearls. Its lights climb from the lowest to the highest."""
    glass = '#dc4c78'
    with K.at(x, y, z):
        solid(8.4, 8.4); K.cyl(4.4, .5, col='#cfd3d2', n=20, m='stone'); H = 8.6
        for i in range(3):
            a = math.radians(90 + i * 120); K.cyl(.62, H + 10.2, at=(.95 * math.cos(a), .95 * math.sin(a), .4), col='#e4e2dc', n=10, sub=3); b = math.radians(30 + i * 120)
            K.tube([(4.1 * math.cos(b), 4.1 * math.sin(b), .3), (1.2 * math.cos(b), 1.2 * math.sin(b), H - .6)], .38, col='#e4e2dc', n=7, round=False)
        ball = lambda r, z_, n=2: K.ball(r, at=(0, 0, z_), col=glass, n=n, gloss=.5)
        ball(2.75, H, 3); [ball(.72, 12.4 + i * 1.75) for i in range(3)]; ball(1.95, 19.6, 3); K.cyl(.5, 3.2, at=(0, 0, 21.2), col='#e4e2dc', n=10); ball(.85, 24.4); K.cyl(.22, 2.4, at=(0, 0, 25.0), col='#e4e2dc', n=6); K.cyl(.09, 3.4, at=(0, 0, 27.3), col=glass, n=5, r2=.02)
        for r in (.55, 1.0): K.cyl(1.35 * r + .35, .22, at=(0, 0, 21.2), col='#e4e2dc', n=14)
        band = lambda r, z_, h, col: K.lathe([(math.sqrt(max(.01, r * r - h * h)) + .05, z_ - h), (r + .06, z_), (math.sqrt(max(.01, r * r - h * h)) + .05, z_ + h)], col=col, n=24, glow=.85, m='led')
        with lit('sha_low'): band(2.75, H, .34, '#ff8fc0'); [K.lamp(3.3 * math.cos(a), 3.3 * math.sin(a), H - 1.4, r=9, color='#ff8fc0', p=.7, size=.05, halo=0) for a in (-1.2, .9)]; [K.ball(.12, at=(2.45 * math.cos(a), 2.45 * math.sin(a), H + 1.35), col='#ffd9ec', n=1, glow=1) for a in np.arange(12) / 12 * math.tau]
        with lit('sha_mid'): [band(.72, 12.4 + i * 1.75, .16, '#9fe3ff') for i in range(3)]; band(1.95, 19.6, .28, '#ff8fc0'); K.lamp(0, -2.4, 19.0, r=10, color='#ff8fc0', p=.7, size=.05, halo=0)
        with lit('sha_top'): band(.85, 24.4, .2, '#fff0c4'); K.ball(.16, at=(0, 0, 30.8), col='signal', n=1, glow=1); K.lamp(0, 0, 30.8, r=5, color='signal', p=.8, size=.16, halo=1.2)
def pagoda(K, x, y, z):
    """The stepped one: every storey block a little narrower and a little shorter, silver ribs, a crown."""
    with K.at(x, y, z, 8):
        solid(4.4, 4.4); w, q, h = 4.2, 0, 5.4
        for i in range(6):
            K.box(w, w, h, at=(0, 0, q), col='#b9c4c6', m='stone', top=(1.03, 1.03), sub=2.4); K.box(w * 1.14, w * 1.14, .2, at=(0, 0, q + h - .1), col='#e8dfc6', top=(.93, .93))
            for wa, y_, r in sides(w, w): panes(w * .86, h - .5, 5, max(2, round(h / .95)), q + .2, y_ - .06, .56, .62, light='sha_glow' if r in (0, 90) else None, share=.35, dark='#54707f')
            q += h; w *= .86; h *= .74
        K.box(w, w, 1.6, at=(0, 0, q), col='#d9d2bd', top=(.1, .1)); K.box(.1, .1, 2.8, at=(0, 0, q + 1.4), col='silver')
def opener(K, x, y, z):
    """The one like a bottle opener: tapers to an edge, with a window for the sky near the top."""
    with K.at(x, y, z, -20):
        solid(4.0, 3.4); h = 25.5; g = '#cddde4'; back = lambda z_: 1.6 - .9 * z_ / 20.5
        K.mesh([(-1.95, -1.6, 0), (1.95, -1.6, 0), (1.95, 1.6, 0), (-1.95, 1.6, 0), (-1.95, -.7, 20.5), (1.95, -.7, 20.5), (1.95, .7, 20.5), (-1.95, .7, 20.5)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], col=g, smooth=0)
        for u in (-1.6, 1.6): K.box(.7, 1.36, 3.9, at=(u, 0, 20.5), col=g, top=(1, .66))
        K.box(3.9, .92, 1.15, at=(0, 0, h - 1.15), col=g); K.box(3.92, .5, .12, at=(0, 0, h), col='#f2f7f8')
        V, F = [], []
        for j in range(13):
            a, b = .55 + j * 1.5, 1.35 + j * 1.5
            for s_ in (1, -1): V += [(-1.8 * s_, -s_ * (back(a) + .04), a), (1.8 * s_, -s_ * (back(a) + .04), a), (1.8 * s_, -s_ * (back(b) + .04), b), (-1.8 * s_, -s_ * (back(b) + .04), b), (s_ * 1.99, -s_ * (back(a) - .14), a), (s_ * 1.99, s_ * (back(a) - .14), a), (s_ * 1.99, s_ * (back(b) - .14), b), (s_ * 1.99, -s_ * (back(b) - .14), b)]
        F = [tuple(range(i, i + 4)) for i in range(0, len(V), 4)]; K.mesh(V, F, col='#6f97ad', m='glass', smooth=0, gloss=.6)
        with lit('sha_glow'): [K.box(.42, .05, .62, at=(-1.6 + B.dice.randrange(7) * .52, -(back(.95 + j * 1.5) + .06), .64 + j * 1.5), col=WARM, glow=.42) for j in range(13) for _ in range(2)]; K.box(3.9, .05, .14, at=(0, -.5, h - .1), col='#fff0c4', glow=.9, m='led')
def twist(K, x, y, z):
    """The tallest one turns as it rises, a rounded triangle that gets smaller. Light floors and dark glass take turns, and below is a hall that is always lit."""
    h, n, m = 33.0, 18, 22; step = h / m
    def ring_(z_, k=1):
        t = z_ / h; r = 2.75 * (1 - .46 * t) * k; a0 = math.radians(120 * t)
        return [(r * (1 + .13 * math.cos(3 * a)) * math.cos(a + a0), r * (1 + .13 * math.cos(3 * a)) * math.sin(a + a0), z_) for a in np.arange(n) / n * math.tau]
    top = [(u, v, h + 1.6 * (math.cos(a) * .5 + .5)) for (u, v, _), a in zip(ring_(h), np.arange(n) / n * math.tau)]
    with K.at(x, y, z):
        solid(5.8, 5.8); K.cyl(3.9, .5, col='#cfd3d2', n=18, m='stone'); K.cyl(3.4, 2.0, at=(0, 0, .5), col='#ffdf9a', n=18, glow=.32); K.cyl(3.75, .3, at=(0, 0, 2.5), col='#e6eef0', n=18)
        for i in range(9): a = i / 9 * math.tau; K.box(.16, .16, 2.0, at=(3.42 * math.cos(a), 3.42 * math.sin(a), .5), col='#8d9ba2')
        for j in range(2, m): shape([ring_(j * step), ring_((j + .56) * step)], '#d6e6ec', close=False, smooth=30); shape([ring_((j + .56) * step), ring_((j + 1) * step)], '#6f9bb0', close=False, smooth=30, m='glass', gloss=.6)
        shape([ring_(h), top], '#d6e6ec', smooth=30)
        with lit('sha_glow'):
            for i in range(26): j = B.dice.randrange(3, m - 1); k = B.dice.randrange(n); R = ring_((j + .58) * step, 1.02); a, b = R[k], R[(k + 1) % n]; K.box(.6, .05, .56, at=((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2]), rot=(0, 0, math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))), col=WARM, glow=.42)
            K.tube([(p[0] * 1.02, p[1] * 1.02, p[2]) for p in top], .09, col='#fff0c4', n=4, round=False, closed=True, glow=.9, m='led')
def tiled(K, w, d, z, over=.5, col=TILE, up=.95):
    """A tiled roof with turned-up corners."""
    a, b = w / 2 + over, d / 2 + over; V = [(-a, -b, z + .28), (0, -b, z), (a, -b, z + .28), (a, b, z + .28), (0, b, z), (-a, b, z + .28), (-w / 2 + .3, 0, z + up), (w / 2 - .3, 0, z + up), (0, 0, z + up - .08)]
    K.mesh(V + [(x, y, q - .16) for x, y, q in V[:6]], [(0, 1, 8, 6), (1, 2, 7, 8), (3, 4, 8, 7), (4, 5, 6, 8), (2, 3, 7), (5, 0, 6), (0, 9, 10, 1), (1, 10, 11, 2), (2, 11, 12, 3), (3, 12, 13, 4), (4, 13, 14, 5), (5, 14, 9, 0), (14, 13, 10, 9), (13, 12, 11, 10)], col=col, m='shingle', smooth=0); K.box(w - .5, .16, .2, at=(0, 0, z + up - .08), col='#36434b')
def lantern(K, x, y, z, k=1):
    K.lathe([(.1, -.62 * k), (.3 * k, -.5 * k), (.4 * k, -.25 * k), (.3 * k, 0), (.1, .1 * k)], at=(x, y, z), col='#e2262f', n=8, glow=.45, m='led'); K.box(.2 * k, .2 * k, .07, at=(x, y, z + .06 * k), col=GOLD); K.box(.05, .05, .3 * k, at=(x, y, z - .95 * k), col=GOLD)
def movies(K, x, y, rz):
    """The shop. Its front is open, the back wall is full of discs, and each costs a dollar."""
    with K.at(x, y, float(ground(x, y)), rz):
        solid(6.8, 4.8, y=2.4); K.box(6.8, 4.8, .14, at=(0, 2.4, -.04), col='#b9a58a', m='stone'); K.box(6.8, .2, 5.6, at=(0, 4.7, 0), col='#7d8a8c', m='brick'); K.box(6.4, .06, 2.7, at=(0, 4.5, .1), col='#f7ddb0', glow=.22)
        for u in (-3.3, 3.3): K.box(.24, 4.8, 5.6, at=(u, 2.4, 0), col='#7d8a8c', m='brick')
        K.box(6.8, 4.8, .2, at=(0, 2.4, 2.95), col='#6d797b'); K.box(6.6, .24, 2.5, at=(0, .15, 3.1), col='#8c999a', m='brick'); K.box(6.8, .3, .14, at=(0, 0, 5.5), col='#d9d2bd')
        with K.at(0, 2.4, 5.6): tiled(K, 6.8, 4.8, 0)
        for u in (-2.0, 0, 2.0): K.box(1.2, .06, 1.4, at=(u, 0, 3.75), col=DARK); on = u == 0; quads([(u - .5, 3.85, .46, 1.2), (u + .04, 3.85, .46, 1.2)], -.05, WARM if on else '#40525c', glow=.36 if on else 0)
        # the wall of discs, two sides and the back, and the crates in front with more of them
        cols = ('#d8453c', '#f0b83a', '#3f7fc0', '#3f9d72', '#e9e2d2', '#8c4f9c', '#e07d3a')
        def rack(w):
            K.box(w, .24, 2.3, at=(0, 0, .25), col='#5b4030', m='wood')
            for j in range(4):
                for i in range(int(w / .34)): K.box(.27, .05, .4, at=(-w / 2 + .2 + i * .34, -.15, .35 + j * .55), rot=(-8, 0, 0), col=cols[B.dice.randrange(7)], gloss=.4)
        with K.at(0, 4.3, .1): rack(6.0)
        with K.at(-3.0, 2.4, .1, 90): rack(3.4)
        with K.at(3.0, 2.4, .1, -90): rack(3.4)
        for u in (-1.9, -.65):
            with K.at(u, .45, .1): K.box(1.1, .8, .72, col='#8a5a34', m='wood'); [K.box(.2, .06, .3, at=(-.42 + i * .165, -.1 + .02 * (i % 3), .62), rot=(-14, 0, 0), col=cols[B.dice.randrange(7)], gloss=.4) for i in range(6)]
        with K.at(1.7, 1.0, .1): K.box(1.6, .7, 1.0, col='#a8322d', m='wood'); K.box(.4, .3, .3, at=(.4, 0, 1.0), col='#d9d2bd'); K.box(.5, .06, .4, at=(-.4, .1, 1.05), rot=(-12, 0, 0), col='#24303a'); K.box(.44, .02, .34, at=(-.4, .05, 1.08), rot=(-12, 0, 0), col='#7fd0e8', glow=.6)
        K.figure(1.7, 1.75, 0, z=.1, pose='sells', top='sweater', col='#3f7fa8', trousers='#3b4254', hair='bun', color='black', skin='light', wide=1.04, holds=[('book', 1, dict(col='#c8372c'))]); K.lamp(0, 1.6, 2.6, r=8, color='lamp', p=1, size=.08, halo=0)
        K.box(5.6, .16, .95, at=(0, -.28, 2.72), col=RED)
        with lit('sha_sign'): K.text('MOVIES', .82, 0, at=(-.75, -.38, 3.2), col='#ffe9a8', font='wide', glow=.75, space=1.05); K.cyl(.42, .05, at=(1.95, -.4, 3.2), rot=(90, 0, 0), col='#ffe9a8', n=16, mid=True, glow=.6); K.lamp(0, -1.0, 2.9, r=7, color='#ffb060', p=.6, size=.03, halo=0)
        K.text('$1', .5, 0, at=(1.95, -.45, 3.2), col=RED, font='bold'); K.box(1.9, .05, .5, at=(-1.3, -.02, .2), col='#f7efe0'); K.text('A DOLLAR EACH', .23, 0, at=(-1.3, -.06, .45), col=RED, font='bold')
        for u in (-3.0, 3.0): lantern(K, u, -.5, 2.75, .95)
def lane_houses(K):
    """Two more houses of the old lane, wall to wall: grey brick, a stone gate with a red door, washing on a pole."""
    for x, y, rz, w, h in ((-80.6, 132.2, 4, 5.0, 5.2), (-86.2, 132.6, 2, 5.2, 6.0)):
        with K.at(x, y, float(ground(x, y)), rz):
            solid(w, 5, y=2.5); K.box(w, 5.0, h, at=(0, 2.5, 0), col='#869294', m='brick'); K.box(w + .1, .2, .16, at=(0, -.05, 3.0), col='#c9c2ae')
            with K.at(0, 2.5, h): tiled(K, w, 5.0, 0)
            K.box(1.9, .3, 2.75, at=(0, -.12, 0), col='#d6ccb4', m='stone'); K.slab([(-1.1, 0), (1.1, 0), (.7, .45), (0, .75), (-.7, .45)], .32, at=(0, -.12, 2.7), col='#d6ccb4'); K.box(1.3, .1, 2.3, at=(0, -.28, .05), col=DARK); K.box(.04, .05, 2.3, at=(0, -.34, .05), col='#4c1014'); [K.ball(.06, at=(v, -.36, 1.15), col=GOLD, n=1) for v in (-.16, .16)]
            for u in (-w / 2 + .75, w / 2 - .75):
                for z_ in (1.1, 3.5): K.box(1.0, .08, 1.35, at=(u, -.03, z_), col=DARK); on = B.dice.random() < .5; quads([(u - .42, z_ + .1, .38, 1.15), (u + .04, z_ + .1, .38, 1.15)], -.09, WARM if on else '#40525c', glow=.36 if on else 0)
            lantern(K, -1.15, -.55, 2.6, .8); lantern(K, 1.15, -.55, 2.6, .8)
            K.box(w - .4, .05, .05, at=(0, -1.3, 3.35), col='#c9a56a'); [K.box(.55, .04, .75, at=(-w / 2 + .75 + i * .8, -1.3, 2.62), col=c) for i, c in enumerate(('white', '#6fa3c8', '#e9b0a0', 'white', '#e6c35c')[:int(w / .95)])]; [K.box(.05, 1.3, .05, at=(u, -.65, 3.35), col='#c9a56a') for u in (-w / 2 + .3, w / 2 - .3)]
def gate(K, d=7.0):
    """The gate at the mouth of the quay road: red posts, three roofs."""
    x, y, h, t = lane_at('pier', d, 0)
    with K.at(x, y, float(ground(x, y)), t):
        for u in (-2.15, 2.15): K.cyl(.24, 4.6, at=(u, 0, 0), col=RED, n=10); K.box(.75, .75, .5, at=(u, 0, 0), col='#d6ccb4', m='stone'); K.solid(u, 0, .7)
        for u in (-3.45, 3.45): K.cyl(.19, 3.4, at=(u, 0, 0), col=RED, n=8); K.box(.6, .6, .4, at=(u, 0, 0), col='#d6ccb4', m='stone'); K.solid(u, 0, .6)
        K.box(7.3, .3, .32, at=(0, 0, 2.95), col=RED); K.box(4.7, .32, .85, at=(0, 0, 3.75), col='#2f6f6a'); K.box(4.7, .36, .1, at=(0, 0, 3.7), col=GOLD); K.box(4.7, .36, .1, at=(0, 0, 4.55), col=GOLD)
        for s_ in (0, 180):
            with K.at(rz=s_): K.text('SHANGHAI', .52, 0, at=(0, -.19, 4.17), col='#ffe08a', font='bold', space=1.1, glow=.3)
        with K.at(0, 0, 4.7): tiled(K, 4.9, 1.1, 0, .5, '#c98b2f', .8)
        K.spot('answer3', 1.8, -.45, .5); K.tube([(1.8, -.42, 2.95), (1.8, -.45, .55)], .02, col='#3a2024', n=3, round=False); [K.box(.09, .07, .16, at=(1.8 + (.09 if i % 2 else -.09), -.45, .6 + i * .13), rot=(0, 38 if i % 2 else -38, 0), col=RED) for i in range(17)]   # firecrackers
        for u in (-3.0, 3.0):
            with K.at(u, 0, 3.35): tiled(K, 1.5, .9, 0, .35, '#c98b2f', .55)
SIGNPOST = (-72.6, 112.4)                       # see ../places/harbor.py
def strings(K):
    """Red lanterns over the road. They hang high enough for anybody who drives on the roof rack. The second string is tied to the mast of the signpost."""
    for n, a, b, up in ((1, road_at(71.4, 4.4), road_at(71.4, -4.4), (7.0, 7.0)), (2, road_at(85.6, 4.4), SIGNPOST, (7.0, 8.5))):
        g = [float(ground(p[0], p[1])) for p in (a, b)]; H = [max(g) + 7.0] * 2 if n == 1 else [g[0] + up[0], g[1] + up[1]]
        for p, q, h in zip((a, b), g, H):
            with K.at(p[0], p[1], q):
                if p is SIGNPOST: K.cyl(.09, h - q - 6.0, at=(0, 0, 6.15), col="white", n=6); K.ball(.15, at=(0, 0, h - q + .2), col=GOLD, n=1); continue
                K.cyl(.08, h - q + .15, col=RED, n=6); K.box(.34, .34, .4, col='#d6ccb4', m='stone'); K.solid(0, 0, .4); K.ball(.15, at=(0, 0, h - q + .2), col=GOLD, n=1)
        mx, my, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, sum(H) / 2; rz = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])); L = math.dist(a[:2], b[:2])
        with K.part(f'sha_string{n}', mx, my, mz, rz):
            m = 9 if n == 1 else 11; P_ = [(u * L / 2, 0, (H[1] - H[0]) / 2 * u - .085 * L * (1 - u * u)) for u in np.linspace(-1, 1, m)]; K.tube(P_, .02, col='#3a2024', n=3, round=False); [lantern(K, p[0], 0, p[2] - .12, .9) for p in P_[1:-1]]; K.lamp(0, 0, -1.2, r=8, color='#ff5a48', p=.8, size=.05, halo=0)
        K.act(f'sha_string{n}', 'swing', axis=(1, 0, 0), by=5, seconds=3.6 + n * .5, phase=n * .4)
def boat(K):
    """A river boat with its lights on goes round in the bay."""
    with K.part('sha_boat', -118, 117, .05):
        V, F = [], []
        for yy, w, h in ((-5.2, 1.25, 1.0), (-2.5, 1.7, .95), (1.5, 1.7, .95), (4.0, 1.1, 1.05), (5.6, .06, 1.35)): V += [(-w, yy, h), (-w * .7, yy, -.3), (w * .7, yy, -.3), (w, yy, h)]
        for a in range(4): F += [(a * 4 + q, a * 4 + q + 1, a * 4 + q + 5, a * 4 + q + 4) for q in range(3)] + [(a * 4 + 3, a * 4, a * 4 + 4, a * 4 + 7)]
        F += [(0, 1, 2, 3)]; K.mesh(V, F, col='#a8322d', smooth=0); K.box(3.3, 8.6, .12, at=(0, -.6, .95), col='#e9dcc0', m='wood')
        for z_, l in ((1.05, 6.6), (2.75, 5.0)):
            K.box(2.7, l, 1.25, at=(0, -.8, z_), col='#f2e2c4', m='boards'); K.box(3.2, l + .7, .14, at=(0, -.8, z_ + 1.42), col=RED)
            for s_ in (90, -90):
                with K.at(0, -.8, 0, s_): n = int(l / .85); quads([(-l / 2 + (i + .5) * l / n - .27, z_ + .4, .54, .65) for i in range(n)], -1.39, WARM, glow=.42)
            [lantern(K, u, v, z_ + 1.38, .55) for u in (-1.5, 1.5) for v in (-l / 2 - .9, l / 2 - .75)]
        with K.at(0, -.8, 4.3, 90): tiled(K, 4.4, 2.2, 0, .5, '#c98b2f', .8)
        K.lamp(0, -.8, 3.0, r=11, color='candle', p=1, size=.05, halo=0); K.lamp(0, 4.4, 2.0, r=5, color='lamp', p=.5, size=.08, halo=.9); K.box(.08, .08, 1.0, at=(0, 4.4, 1.0), col='white')
    K.act('sha_boat', 'path', points=[(-118 + 8.5 * math.cos(a), 113 + 7.2 * math.sin(a), .05) for a in np.arange(12) / 12 * math.tau], seconds=54, loop=True); K.spot('boat', -112, 116, 1); K.spot('sky1', -92.6, 133.4, 31); K.spot('sky2', -101, 137, 37); K.spot('sky3', -86, 140, 27)
def build(K):
    Q = 2.2; pearl(K, -92.6, 133.4, Q); pagoda(K, -98.9, 136.0, Q); twist(K, -104.4, 135.8, Q); opener(K, -109.0, 137.4, Q)
    x, y, t = beside(76.2, 5.0); movies(K, x, y, t); lane_houses(K); gate(K); strings(K); boat(K)
    # the promenade along the water
    pave([(-110.5, 132.8), (-97, 128.6), (-88.4, 128.6), (-88.4, 138.8), (-112.5, 138.8)], '#cdbfa6', .05, 3.6); rail([(-112 + i * 3.0, 139.2, Q) for i in range(9)], .95, '#5a4a40', .04)
    for x in (-108.5, -101.5, -95.2):
        with K.at(x, 139.0, Q): post(3.2, light='sha_glow', r=6, p=.7)
    x, y, _, t = lane_at('pier', 34.2, 2.35)         # they stand beside the pier, not on it: whoever drives to the map room passes them
    with K.at(x, y, Q + .05, t - 90): letters('SHANGHAI', 1.25, col=RED)
    # a dollar each, and as many as two arms can carry
    snapshot(78.7, 3.7, 34, 'flash3', .76, .7, pose='carry', pack='#c8372c', holds=[('films', 1, dict(n=9))])
    # the morning belongs to those who move slowly
    for u, (x, y, turn) in enumerate(((-90.6, 129.9, 62), (-92.6, 131.6, 62))): K.figure(x, y, turn, z=float(ground(x, y)) + .06, k=(1, .95)[u], pose='flows', top='shirt', col=('#efe8d8', '#c9d8dc')[u], legs='wide', trousers=('#2f3a4a', '#6d5a66')[u], hair=('crop', 'bun')[u], color=('white', 'black')[u], skin='light', shoes='#2b2326')
    for n, w in (('sha_low', 1.7), ('sha_mid', 2.1), ('sha_top', 2.5), ('sha_glow', 1.9)): K.act(n, 'keys', when='harbor', wait=w, keys=[{'t': 0, 'light': .12}, {'t': .05, 'light': 1.6}, {'t': .5, 'light': 1}])
