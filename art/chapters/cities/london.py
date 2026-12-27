"""London: the clock tower and the big wheel on the river, a terrace of brick houses, a bus, a phone box, and a small cloud of its own."""
from .base import *
STONE, SHADE, ROOF, GOLD = '#e4cb98', '#c2a268', '#5d6a72', '#e0b04a'
Z = 5.4                                                                                        # the embankment
def bigben(K, x, y, rz=0):
    """4.2 m wide, 24 m high. Four clock faces, and all four can shine."""
    with K.at(x, y, Z, rz):
        solid(4.6, 4.6); K.box(5.0, 5.0, .7, col=SHADE, m='stone'); K.box(4.2, 4.2, 13.4, at=(0, 0, .7), col=STONE, m='stone', sub=2.2)
        for w, y_, _ in sides(4.2, 4.2):
            for u in (-1.95, 1.95): K.box(.5, .22, 13.4, at=(u, y_ - .1, .7), col=SHADE, m='stone')
            for u in (-1.05, -.35, .35, 1.05): K.box(.16, .12, 12.2, at=(u, y_ - .06, 1.2), col='#ead3a2')
            for z in (3.3, 6.2, 9.1, 12.0): K.box(3.5, .16, .28, at=(0, y_ - .08, z), col=SHADE)
            quads([(u - .2, z, .4, 1.7) for u in (-.7, 0, .7) for z in (1.3, 4.1, 7.0, 9.9)], y_ - .03, PANE)
        K.box(4.9, 4.9, .45, at=(0, 0, 14.1), col=SHADE, m='stone'); K.box(4.6, 4.6, 4.3, at=(0, 0, 14.55), col=STONE, m='stone')
        for w, y_, rz_ in sides(4.6, 4.6):
            K.box(3.9, .1, 3.9, at=(0, y_ - .04, 14.75), col=GOLD); K.lathe([(1.62, 0), (1.9, 0), (1.9, .17), (1.62, .17), (1.62, 0)], at=(0, y_ - .09, 16.7), rot=(90, 0, 0), col='#33424f', n=24)
            with lit('ldn_faces'): K.cyl(1.66, .06, at=(0, y_ - .18, 16.7), rot=(90, 0, 0), col='#fff0c4', n=24, mid=True, glow=.5, m='led')
            for i in range(12): a = math.radians(i * 30); K.box(.1, .03, .34 if i % 3 else .5, at=(math.sin(a) * 1.35, y_ - .22, 16.7 + math.cos(a) * 1.35), rot=(0, i * 30, 0), col='#24303a', mid=True)
            for a, l, w_ in ((300, .95, .2), (52, 1.42, .13)): r = math.radians(a); K.box(w_, .03, l, at=(math.sin(r) * l / 2.3, y_ - .25, 16.7 + math.cos(r) * l / 2.3), rot=(0, a, 0), col='#24303a', mid=True)
            for u in (-1.6, 1.6): K.box(.2, .1, .2, at=(u, y_ - .08, 14.85), col=STONE)
        with lit('ldn_faces'): K.lamp(0, -3.2, 16.7, r=12, p=.9, size=.02, halo=0); K.lamp(-3.2, 0, 16.7, r=12, p=.7, size=.02, halo=0)
        K.box(5.0, 5.0, .4, at=(0, 0, 18.85), col=SHADE, m='stone')
        for w, y_, _ in sides(4.7, 4.7): [K.box(.42, .42, .9, at=(u, y_ + .2, 19.25), col=STONE, top=(.3, .3)) for u in (-2.1, 2.1)]
        K.box(4.5, 4.5, 2.1, at=(0, 0, 19.25), col=ROOF, m='shingle', top=(.62, .62)); K.box(2.8, 2.8, 1.2, at=(0, 0, 21.35), col=GOLD)
        for w, y_, _ in sides(2.8, 2.8): quads([(u - .24, 21.5, .48, .9) for u in (-.75, 0, .75)], y_ - .03, '#4b3a24')
        K.box(3.1, 3.1, .22, at=(0, 0, 22.55), col=SHADE); K.box(2.9, 2.9, 3.6, at=(0, 0, 22.77), col=ROOF, m='shingle', top=(.05, .05)); K.box(.12, .12, 1.3, at=(0, 0, 26.2), col=GOLD); K.ball(.24, at=(0, 0, 26.6), col=GOLD, n=1)
def hall(K, x, y, rz=0, w=7.0):
    """The long house of parliament behind the tower: small towers in a row, rows of tall windows."""
    with K.at(x, y, Z, rz):
        solid(w, 3.4); K.box(w, 3.2, 5.6, col=STONE, m='stone', sub=2.2); K.box(w + .3, 3.5, .3, at=(0, 0, 5.6), col=SHADE); n = round(w / 1.15)
        for s in (0, 180):
            with K.at(rz=s):
                quads([(-w / 2 + (i + .5) * w / n - .24, z, .48, 1.8) for i in range(n) for z in (.7, 3.2)], -1.64, PANE); [K.box(.18, .14, 5.6, at=(-w / 2 + i * w / n, -1.66, 0), col='#ead3a2') for i in range(n + 1)]
                [K.box(.26, .26, 1.0, at=(-w / 2 + i * w / n, -1.6, 5.8), col=STONE, top=(.2, .2)) for i in range(n + 1)]
        K.box(w - .2, 2.7, 1.5, at=(0, 0, 5.9), col=ROOF, m='shingle', top=(.96, .1))
def wheel(K, x, y, rz=0, R=7.2):
    """The big wheel over the water. Its rim, spokes and cabins turn, the legs stand on the embankment."""
    H = Z + R + 1.7
    for u in (-3.0, 3.0): K.tube([(x + u * math.cos(math.radians(rz)) * .9, y + u * math.sin(math.radians(rz)) * .9 - 2.4, Z - .1), (x, y - .7, H)], .2, col='white', n=6, round=False)
    with K.at(x, y, 0, rz):
        K.solid(-2.7, -2.4, .7); K.solid(2.7, -2.4, .7); K.box(6.4, 1.0, .35, at=(0, -2.4, Z - .05), col='#cfd6d8', m='stone'); K.cyl(.42, 1.9, at=(0, -.2, H), rot=(90, 0, 0), col='white', n=12, mid=True); K.box(3.4, 1.5, .3, at=(0, -.6, Z), col='#cfd6d8', m='stone')
    with K.part('ldn_wheel', x, y, H, rz):
        ring_ = lambda r, y_: [(r * math.cos(i / 32 * math.tau), y_, r * math.sin(i / 32 * math.tau)) for i in range(32)]
        for y_ in (-.32, .32): K.tube(ring_(R, y_), .09, col='white', n=4, round=False, closed=True)
        K.tube(ring_(R - .75, 0), .07, col='#dfe7ea', n=4, round=False, closed=True)
        for i in range(32): a, b = i / 32 * math.tau, (i + .5) / 32 * math.tau; K.box(.05, .7, .05, at=(R * math.cos(a), 0, R * math.sin(a)), col='white', mid=True)
        for i in range(16):
            a = i / 16 * math.tau; K.tube([(0, 0, 0), (R * math.cos(a), 0, R * math.sin(a))], .025, col='#c8d2d6', n=3, round=False)
            with K.at(R * 1.075 * math.cos(a), 0, R * 1.075 * math.sin(a), ry=-math.degrees(a)): K.ball(.5, k=(.8, 1.25, .95), col='#8fc3dd', n=2, glow=.12); K.box(.14, 1.1, .2, at=(-.36, 0, 0), col='white', mid=True)
        K.cyl(.62, 1.0, rot=(90, 0, 0), col='white', n=12, mid=True)
    K.act('ldn_wheel', 'spin', axis=(0, 1, 0), by=360, seconds=46)
def terrace(K, x, y, rz, widths=(3.3, 3.3, 3.3, 3.3)):
    """Brick houses side by side: white ground floor, bay window, a door of its own color, chimneys."""
    brick = ('#a34e36', '#b05a3e', '#98442f', '#ab5539'); doors = ('#22594a', '#e2b43c', '#2c4a86', '#a3262c'); q = -sum(widths) / 2
    for i, w in enumerate(widths):
        with K.at(x, y, 5.1, rz), K.at(q + w / 2, 0, 0):
            up = 7.3 + (.35 if i % 2 else 0); solid(w, 4.8, y=2.4); pitched(w - .04, 4.8, up, 1.7, brick[i % 4], ROOF, over=.12); K.box(w - .02, .16, 2.75, at=(0, -.06, 0), col='#f3ead9', m='plaster'); K.box(w, .34, .2, at=(0, -.1, 2.75), col='white')
            K.box(w, .3, .26, at=(0, -.08, up - .2), col='white'); K.box(.1, .3, up, at=(w / 2, -.05, 0), col='#e9dcc4')
            dx = w / 2 - .85; K.box(1.15, .1, 2.45, at=(dx, -.18, 0), col='white'); K.box(.82, .08, 1.95, at=(dx, -.24, .08), col=doors[i % 4], gloss=.4); quads([(dx - .36, 2.08, .72, .28)], -.25, WARM, glow=.35); K.box(1.3, .8, .14, at=(dx, -.5, 0), col='#e6dfd0', m='stone'); K.ball(.05, at=(dx + .28, -.32, 1.05), col=GOLD, n=1)
            bx = -w / 2 + .98; K.slab([(-.85, 0), (.85, 0), (.85, 2.35), (-.85, 2.35)], .6, at=(bx, -.4, .1), col='white'); quads([(bx - .7, .75, .42, 1.45), (bx - .21, .75, .42, 1.45), (bx + .28, .75, .42, 1.45)], -.72, WARM if i in (1, 2) else PANE, glow=.3 if i in (1, 2) else 0)
            for z, h in ((3.3, 1.55), (5.45, 1.35)):
                for u in (-w / 4 - .06, w / 4 - .06): K.box(.98, .06, h + .2, at=(u, -.05, z - .1), col='white'); on = B.dice.random() < .4; quads([(u - .39, z, .78, h)], -.1, WARM if on else PANE, glow=.34 if on else 0); K.box(.78, .03, .06, at=(u, -.12, z + h / 2), col='white'); K.box(1.1, .16, .1, at=(u, -.08, z - .14), col='#e9dcc4')
            K.box(.75, 1.5, 1.5, at=(-w / 2 + .1, 2.4, up + .75), col=brick[(i + 1) % 4], m='brick'); [K.cyl(.13, .4, at=(-w / 2 + .1, 2.4 + v, up + 2.25), col='terracotta', n=6) for v in (-.45, 0, .45)]
            for u in np.arange(-w / 2 + .15, dx - .7, .3): K.box(.05, .05, .85, at=(float(u), -1.15, 0), col='#25303a')
            K.box(dx - .7 + w / 2, .05, .06, at=((dx - .7 - w / 2) / 2, -1.15, .85), col='#25303a')
            with K.at(0, 4.8, 0, 180): R = [(u - .4, z, .8, 1.3) for u in (-w / 4, w / 4) for z in (.9, 3.4, 5.5)]; quads([(a - .1, b - .1, c + .2, e + .2) for a, b, c, e in R], -.03, 'white'); quads(R, -.05, PANE)
        q += w
    # the gable that a driver sees first: a round blue plaque, the way London remembers people
    with K.at(x, y, 5.1, rz), K.at(-sum(widths) / 2, 2.4, 0, -90):
        K.cyl(1.5, .12, at=(0, -.08, 6.2), rot=(90, 0, 0), col='white', n=24, mid=True); K.cyl(1.38, .14, at=(0, -.1, 6.2), rot=(90, 0, 0), col='#1f4fa3', n=24, mid=True)
        for t_, z, c in (('BEN', 6.83, .42), ('WOODWARD', 6.43, .4), ('BORN HERE', 5.97, .3), ('2003', 5.53, .46)): K.text(t_, c, 0, at=(0, -.2, z), col='white', font='bold')
        for u in (-1.35, 1.35): K.box(.9, .08, 1.5, at=(u, -.03, 1.1), col='white'); quads([(u - .36, 1.2, .72, 1.3)], -.09, PANE)
def bus(K, x, y, z, rz):
    """A red double-decker, 7.4 m long, at the curb. It is warm inside. Its left side faces -y."""
    with K.at(x, y, z, rz):
        solid(7.4, 2.2); red = '#c9272b'
        for u in (-2.4, 2.3):
            for v in (-1.0, 1.0): K.cyl(.48, .3, at=(u, v, .48), rot=(90, 0, 0), col='#22242a', n=14, mid=True); K.cyl(.24, .34, at=(u, v, .48), rot=(90, 0, 0), col='silver', n=8, mid=True)
        K.box(7.4, 2.1, 1.25, at=(0, 0, .35), col=red, m='carpaint', gloss=.5); K.box(7.3, 2.02, .85, at=(0, 0, 1.6), col='#33424f'); K.box(7.4, 2.12, .55, at=(0, 0, 2.4), col=red, m='carpaint', gloss=.5); K.box(7.3, 2.02, .8, at=(0, 0, 2.95), col='#33424f'); K.box(7.4, 2.12, .45, at=(0, 0, 3.72), col=red, m='carpaint', gloss=.5); K.box(7.0, 1.9, .1, at=(0, 0, 4.15), col='#e8e2d6')
        for s in (0, 180):
            with K.at(rz=s):
                for i in range(7): K.box(.13, .05, .9, at=(-3.6 + i * 1.2, -1.04, 1.58), col=red); K.box(.13, .05, .84, at=(-3.6 + i * 1.2, -1.04, 2.93), col=red)
                with lit('ldn_faces'): quads([(-3.5 + i * 1.2, 1.68, 1.0, .66) for i in range(6)] + [(-3.5 + i * 1.2, 3.02, 1.0, .62) for i in range(6)], -1.035, WARM, glow=.4)
                K.box(7.4, .04, .1, at=(0, -1.07, 2.6), col='#f3ead9')
        for s in (1, -1):
            K.box(.05, 1.7, .7, at=(s * 3.7, 0, 1.68), col='#9fc3d4'); K.box(.05, 1.7, .66, at=(s * 3.7, 0, 3.0), col='#9fc3d4'); K.box(.06, 1.2, .34, at=(s * 3.71, 0, 2.47), col='#1d2026'); K.text('LONDON', .27, at=(s * 3.76, 0, 2.64), rot=(90, 0, 90 * s), col='#ffd27a', font='bold', glow=.5)
            for v in (-.8, .8): K.cyl(.13, .06, at=(s * 3.72, v, .8), rot=(0, 90, 0), col='#fff0c4' if s > 0 else 'tail', n=8, mid=True, glow=.6, m='led')
def booth(K, x, y, z, rz):
    """The red phone box. Its door looks to -y."""
    with K.at(x, y, z, rz):
        red = '#c9272b'; solid(1.05, 1.05); K.box(1.0, 1.0, .16, col='#8f1c20'); K.box(.92, .92, 2.1, at=(0, 0, .16), col='#f7d9a0', glow=.25); K.box(1.0, 1.0, .5, at=(0, 0, 2.2), col=red); K.box(1.04, 1.04, .08, at=(0, 0, 2.68), col='#8f1c20'); K.ball(.72, at=(0, 0, 2.6), k=(.78, .78, .42), col=red, n=2)
        for u in (-1, 1):
            for v in (-1, 1): K.box(.12, .12, 2.06, at=(u * .45, v * .45, .16), col=red)
        for w, y_, r in sides(.94, .94):
            K.box(.8, .04, .5, at=(0, y_, .16), col=red); [K.box(.045, .04, 1.6, at=(u, y_, .6), col=red) for u in (-.17, .17)]; [K.box(.8, .04, .045, at=(0, y_, .62 + j * .27), col=red) for j in range(6)]; K.box(.78, .04, .2, at=(0, y_ - .05, 2.4), col='#fbf3df', glow=.4); K.text('TELEPHONE', .13, at=(0, y_ - .08, 2.5), col='#1d2026', font='bold')
        K.box(.3, .12, .5, at=(0, .3, 1.1), col='#22242a'); K.lamp(0, 0, 2.0, r=5, p=.6, size=.03, halo=.8)
def cloud(K, x, y, z):
    """The only cloud on the island that rains, and it stays over London: flat and dark below, heaped up and light on top. The rain itself is painted in the browser, see look/air/rain.js."""
    with K.part('ldn_cloud', x, y, z, 82):
        for u, v, w, r, k, col in (
            (0, 0, -.62, 2.0, (1.42, .72, .26), '#7f86ab'), (-1.5, .1, -.52, 1.15, (1.15, .85, .34), '#8b92b6'), (1.6, -.1, -.5, 1.1, (1.15, .85, .34), '#8b92b6'),        # its underside
            (-1.75, .05, -.08, 1.05, (1, .92, .72), '#c2c9de'), (1.8, -.1, -.1, .98, (1, .92, .72), '#c2c9de'), (.1, -.35, .08, 1.35, (1, .85, .72), '#ccd2e4'),            # its flanks
            (-.75, .15, .55, 1.15, (1, .92, .86), '#ebeef5'), (.85, .1, .62, 1.05, (1, .92, .86), '#ebeef5'), (.05, .05, 1.12, .95, (1, .95, .86), '#f7f4ef'), (2.65, .05, -.3, .55, (1, .9, .7), '#d6dbe8'), (-2.6, .1, -.28, .6, (1, .9, .7), '#d6dbe8')):
            K.ball(r, at=(u, v, w), k=k, col=col, n=3 if r > 1 else 2, m='snow', glow=.10)
    K.act('ldn_cloud', 'swing', axis=(0, 0, 1), by=5, seconds=13); K.spot('rain', x, y, z - .75)
def build(K):
    # the river side
    K.box(20.3, 8.9, .5, at=(-41.95, 140.2, Z - .36), col='#cfc6b4', m='stone', sub=3.4); K.box(20.4, .7, 4.6, at=(-41.9, 144.7, Z - 4.5), col='#b9a98c', m='stone'); K.box(20.4, .4, .75, at=(-41.9, 144.7, Z + .05), col='#cbbd9f', m='stone')
    bigben(K, -47.6, 139.9); hall(K, -41.6, 142.1, 0, 7.6); wheel(K, -34.4, 143.9, 0)
    for x in (-51, -44.2, -37.6): 
        with K.at(x, 136.7, Z): post(3.6, light='ldn_faces')
    x, y, t = beside(43.2, 4.9)
    with K.at(-39.6, 138.0, Z + .12, 8): letters('LONDON', 1.5, col='#c9272b')
    # under the only cloud of the island there is the only puddle, and a three-year-old in a yellow raincoat knows what it is for
    px, py = -52.55, 135.15; up = float(ground(px, py)) + .06; rim = [(1.05 * math.cos(a) * (1 + .09 * math.sin(3 * a)), .70 * math.sin(a) * (1 + .12 * math.cos(2 * a + 1)), 0) for a in (i * math.tau / 18 for i in range(18))]; K.mesh([(0, 0, .012)] + rim, [(0, i + 1, (i + 1) % 18 + 1) for i in range(18)], at=(px, py, up), col='#8fb4d6', m='ice', smooth=0); K.solid(px, py, 1.3, h=2)
    with K.part('ldn_boy', px, py, up - .06): you(.60, 1, 16, pose='leap', hat=('hood', B.YELLOW), boots=1, shoes='#d8402f', legs='slim', color='chestnut')
    K.act('ldn_boy', 'keys', loop=1.9, keys=[dict(t=0, at=(0, 0, 0)), dict(t=.17, at=(0, 0, .30)), dict(t=.31, at=(0, 0, .37)), dict(t=.45, at=(0, 0, .30)), dict(t=.62, at=(0, 0, 0)), dict(t=1.9, at=(0, 0, 0))])
    with K.at(-50.9, 135.9, float(ground(-50.9, 135.9)) + .05, 115): tripod('flash1')
    # seventeen meters away it is dry, but in London one never knows
    K.figure(-35.3, 137.0, -52, z=Z + .12, pose='asks', top='coat', col='#6b7492', under='#f1f4f8', tie='#b8434a', trousers='#535c78', shoes='#4a3f48', hair='crop', color='grey', holds=[('umbrella', 1, dict(col='#3d4a70'))])
    # the street side
    pave([(-54.0, 122.6), (-43.2, 122.6), (-43.2, 129.6), (-51.5, 129.6), (-54.0, 128.7)], '#c6bdab', .05, 3.4); terrace(K, -48.6, 127.9, 180, (3.3, 3.3, 3.3))
    x, y, h, t = road_at(47.8, -3.6); bus(K, x, y, h + .02, t + 90)         # both leave the way free to the garage, which turns off right here
    x, y, h, t = road_at(31.0, -4.1); booth(K, x, y, h + .05, t - 90)
    K.spot('answer1', x, y, h + 1.6); K.spot('bell', -47.6, 137.4, 22.0)
    cloud(K, -52.6, 132.9, 17.5)
    K.act('ldn_faces', 'keys', when='harbor', wait=.5, keys=[{'t': 0, 'light': .8}, {'t': .05, 'light': 2.2}, {'t': .7, 'light': 1}])
