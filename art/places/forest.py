"""The winter forest. After the last autumn leaves the road runs into deep snow, and it gets quiet.

A camp on the left: a glass igloo, a sledge, a fire with a coffee kettle, a glowing lavvu, a photo, a snowman who is dressed for work.
On the right a crib with hay for the reindeer, and further down a frozen pond with a dial of the longest and the shortest day.
"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from forest_things import *
import island

k = Kit('forest'); q = random.Random(21); ground = island.ground
bumps = lambda x, y, size, seed: island.noise(x, y, size, seed, 2)
def F(X, Y):
    """The camp is planned along the road: X meters further down the road, Y meters away from it."""
    return -33 - .9135 * X + .4067 * Y, 32.4 - .4067 * X - .9135 * Y
def R(s, side):
    """A point beside the road: s meters from the start, `side` meters to the driver's right of the middle."""
    return tuple(island.road_at(s, side)[:2])


# ---------- where the snow lies ----------
ICE, NEAR = 2.64, 1.45                                                                                  # height of the pond's ice; how far the ploughed banks reach from the road
pond = area([R(*p) for p in ((219, 7.2), (222, 5.9), (225, 5.5), (228, 5.4), (229.9, 6.3), (229.6, 8.2), (227.6, 9.4), (224.6, 10.1), (221.4, 10.6), (218.8, 9.4))])
camp = area([F(*p) for p in ((-13.4, -4.6), (-6, -5.2), (4, -5.2), (11.4, -4.6), (12.6, -.6), (10.2, 2.0), (6.6, 2.9), (2, 3.2), (-3, 3.6), (-7.5, 4.2), (-11.6, 4.6), (-13.6, 2.4))])
crib = area([(-39, 43.2), (-38.6, 47.2), (-34, 49.2), (-28, 49.6), (-23, 48.8), (-22.4, 45.6), (-27, 43.4), (-33, 41.6)])
far = area([(-60.6, 34.4), (-59.8, 38.4), (-56.6, 41.2), (-51.8, 43), (-46.6, 43), (-43.4, 40.8), (-44.2, 37.8), (-50, 31), (-54, 28.8), (-58.8, 30.0)])
def gaps(x, y):
    """Where the ploughed banks are open: at the path into the camp, at the pond and at both ends."""
    t = np.minimum(ramp((-17.5 - x) / 2.5), ramp((y - 22.4) / 2.5))
    for a, b, r in (((-31.6, 36.9), 1.0, 1.3), ((-39.3, 33.9), .9, 1.2), ((-48.8, 34.6), 5.0, 1.8)): t = np.minimum(t, ramp((np.hypot(x - a[0], y - a[1]) - b) / r))
    return t
def drift(x, y): return np.max([r - np.hypot((x - a) * math.cos(t) + (y - b) * math.sin(t), ((y - b) * math.cos(t) - (x - a) * math.sin(t)) * long) for (a, b), r, long, t in ((R(220.6, 9.2), 1.3, 1.9, .5), (R(228.6, 6.2), 1.0, 1.7, .9), (R(222.2, 6.6), .8, 1.6, 2.0))], 0)      # what the wind has left on the ice
def inside(x, y):
    e = island.from_road(x, y); bank = np.minimum(np.minimum(NEAR + 1.1 - e, (-16.8 - x) * .8), (y - 21.6) * .8); land = np.maximum(np.maximum(bank, np.maximum(camp(x, y), crib(x, y))), far(x, y))
    return np.maximum(np.minimum(np.minimum(land, e - .12 - .5 * (1 - gaps(x, y))), -pond(x, y)), drift(x, y))
snow = Blanket(ground, inside, bumps, deep=.27, least=.13)
snow.marks.append(lambda x, y, h: h + gaps(x, y) * .36 * ramp(1 - np.abs(island.from_road(x, y) - .95) / .85) * (1 + .5 * bumps(x, y, 2.3, 4)))
def brim(x, y, h):
    """Around the pond, and where the wind left some on the ice, the snow lies a little higher than the ice."""
    return np.maximum(h, (ICE + .14 + .05 * bumps(x, y, 1.9, 8) - ground(x, y)) * ramp((2.6 + pond(x, y)) / 1.4) * ramp(inside(x, y) / .6))
snow.marks.append(brim)

@contextmanager
def on_snow(X, Y, rz=0, up=0, size=1):
    """Draw something in the camp, standing on the snow. rz = 0 looks at the road."""
    x, y = F(X, Y)
    with k.at(x, y, snow(x, y) + up, rz=204 + rz, k=size): yield

@contextmanager
def at(x, y, rz=0, up=0, size=1):
    with k.at(x, y, snow(x, y) + up, rz=rz, k=size): yield

TENT, FIRE, DOME, SLED, BOARD, MAN, MAST, RING = (3.2, .5), (-.9, .75), (-8.9, 1.0), (-4.7, -1.2), (6.3, -1.72), (8.5, -1.5), (-11.4, 3.0), (-56.9, 37.4)
tent, fire, dome = F(*TENT), F(*FIRE), F(*DOME); z0 = ground(*fire) + .16
for p, r in ((tent, 1.9), (fire, 2.0), (dome, 2.0), (F(*SLED), 1.0)): snow.level(*p, r, z0 if p != dome else ground(*dome) + .20, .9)
snow.ring(*tent, 2.05, .6, .30, gap=204 - 62 - 90, half=34); snow.ring(*dome, 2.2, .6, .30, gap=204 + 84 - 90, half=30)
for x, y, r, high, long, rz in ((*F(-5.9, .7), 1.1, .42, 1.3, 20), (*F(6.4, 1.6), 1.7, .50, 1.5, 35), (*F(-12.2, 2.4), 1.8, .5, 1.3, 0), (*F(10.6, -.4), 1.6, .45, 1.2, 60), (-36.6, 46.2, 1.8, .5, 1.4, 20), (-25.2, 47.2, 1.8, .5, 1.3, 0), (*R(217.4, 9.6), 1.4, .55, 1.4, -50), (-59.4, 32.6, 1.4, .5, 1.5, 70), (-51.6, 42.2, 1.4, .45, 1.8, 10)): snow.heap(x, y, r, high, long, rz)
snow.press([F(1.2, -4.4), F(.5, -2.6), F(-.7, -1.0)], .42, .20); snow.press([F(-2.6, .3), F(-4.6, 1.0), F(-6.4, 1.1)], .34, .17); snow.press([F(5.2, -3.6), F(5.6, -2.9), F(6.2, -2.7), F(8.2, -2.4)], .40, .18); snow.press([(-33.2, 42.6), (-32.6, 43.6), (-32.0, 44.2)], .40, .18)
snow.level(-31.5, 45.6, 1.5, ground(-31.5, 45.6) + .18, .8); snow.level(*RING, 1.1, ICE + .10, .7); snow.level(*R(225, 4.1), 1.7, ICE + .05, 1.2)


# ---------- the camp ----------
with on_snow(*TENT, -62): lavvu(k)
with on_snow(*FIRE):
    campfire(k)
    for x, y, rz, seed, w, fur in ((.25, 1.62, 6, 1, 1.7, '#6f5747'), (-1.72, .92, 62, 2, 1.45, '#8d7460')):
        with k.at(x, y, 0, rz): log_bench(k, w, seed, fur)
    with k.at(1.42, 1.36): stump(k, .24, .40, snow=0); k.cyl(.058, .12, (-.08, -.05, .40), col='red', n=9, b=.01); k.cyl(.058, .12, (.10, .05, .40), col='white', n=9, b=.01); k.solid(0, 0, .5, h=.5)
with on_snow(*DOME, 84): igloo(k)
with on_snow(*MAST, 20): weather_station(k)
with on_snow(*SLED, 192, .02): sledge(k)
for X, Y, rz, col, seed in ((-6.15, .55, 14, 'red', 1), (-5.55, .95, -8, 'teal', 2)):
    with on_snow(X, Y, rz, -.06): skis(k, col, seed)
with on_snow(*BOARD, 126 - 204): board(k, 'deer')
with on_snow(*MAN, 122 - 204): snowman(k)
for X, Y, s in ((.35, -3.0, 1.0), (4.9, -3.0, 1.1)):
    with on_snow(X, Y): ice_lantern(k, s=s, p=.8, r=4.2)


# ---------- the crib, and the way there ----------
with at(-31.5, 45.6, 12): rack(k); lantern(k, (-1.32, -.62, 1.02), 1.2, r=5, p=.9); hay_heap(k, (.3, -1.0, -.04))
pole_fence(k, [(-40.4, 45.6), (-36.8, 47.3), (-32.2, 48.2), (-27.4, 48.0), (-23.6, 46.6)], snow)
pole_fence(k, [F(-14.2, 1.6), F(-12.4, 3.2), F(-9.2, 3.9), F(-6.4, 3.6)], snow, seed=5)
x, y, z, a = island.road_at(191.5, 3.5)
with k.at(x, y, snow(x, y), a - 8): deer_sign(k)
for s, side in ((194, 3.05), (203, 3.05), (213, 3.05), (236, 3.05), (192, -3.05), (200, -3.05), (220, -3.05), (228, -3.05), (236, -3.05)):
    x, y, z, a = island.road_at(s, side)
    with k.at(x, y, snow(x, y) - .04, rx=q.uniform(-3, 3), ry=q.uniform(-3, 3)): marker(k)


# ---------- the pond and the dial ----------
mid = pond.line.mean(0); rings = [[(*(mid + (p - mid) * t), ICE) for p in np.r_[pond.line[::3], pond.line[:1]]] for t in (1.16, .92, .66, .36, .05)]; (ax, ay), (bx, by) = R(219, 8.4), R(229.9, 7.2); k.floor((ax + bx) / 2, (ay + by) / 2, ICE, 12.6, 4.8, math.degrees(math.atan2(by - ay, bx - ax)))
def ribbon(points, w, col, z=None, up=.012, m='snow', soft=5, gloss=0):
    """A long thin stroke on the snow or the ice: a ski track, the line of a skate, a crack."""
    P = ease([Vector((*p, 0)) for p in points], k=soft) if soft else [Vector((*p, 0)) for p in points]; rows = []
    for i, p in enumerate(P): d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); s = Vector((-d.y, d.x, 0)) * w / 2 * (1 if 0 < i < len(P) - 1 else .35); a, b = p + s, p - s; rows.append([(v.x, v.y, (snow(v.x, v.y) if z is None else z) + up) for v in (a, b)])
    sheet(k, rows, col=col, m=m, gloss=gloss, smooth=60)
for i, (P, w, col) in enumerate((([(229.6, 6.9), (226.6, 7.5), (223.4, 7.8), (219.9, 8.6)], 1.1, '#4d88b4'), ([(225, 5.6), (225.1, 7.4), (226.4, 9.2)], .95, '#5b97c0'))): ribbon([R(*p) for p in P], w, col, ICE, .008 + .006 * i, 'ice', gloss=.85)      # where the snow is swept away
for P, w in (([(229.4, 6.7), (227.4, 6.2), (224.8, 6.4), (222.6, 7.4), (222.9, 9.0), (225.2, 9.3), (226.4, 8.2), (225.0, 6.9)], .07), ([(219.8, 7.9), (222.4, 8.5), (225.0, 8.5), (228.8, 7.6)], .07), ([(225.6, 5.8), (224.2, 6.8), (222.6, 8.1), (220.4, 9.2)], .06)): ribbon([R(*p) for p in P], w, '#e6f3fb', ICE, .022, 'snow')
with at(*RING, 68, -.03): two_suns(k)
for x, y, rz in ((*R(217.6, 7.4), 200), (-55.1, 39.9, 160)):
    with at(x, y, rz, -.05): hung_lantern(k, 1.9, p=.9, r=6)
with at(*R(221.6, 4.4), 40): k.tube([(0, 0, -.2), (.10, 0, 1.28)], .026, col=WOOD, m='wood', n=6, round=False); k.box(.44, .05, .40, (-.02, 0, -.18), (0, 5, 0), '#c8372c', b=.02, seg=1, m='metal')              # the shovel that cleared it


# ---------- boulders, stumps, the stream ----------
for x, y, r, kk, rz, seed, line in ((*F(7.6, .9), .62, (1.2, 1, .85), 30, 3, .50), (*F(8.7, 1.5), .38, (1, 1.1, .8), 80, 5, .4), (*F(-4.4, 3.0), .50, (1.2, 1, .8), 10, 8, .45), (-39.6, 44.9, .66, (1.3, 1, .8), 40, 11, .5), (-24.6, 46.3, .72, (1.2, 1, .9), 10, 12, .5), (-44.6, 41.8, .72, (1.2, 1, .85), -30, 14, .5), (-59.9, 31.9, .70, (1.1, 1, .9), 20, 15, .5), (-58.6, 30.8, .42, (1.1, 1, .8), 70, 16, .4), (-36.6, 28.6, .60, (1.2, 1, .8), 0, 17, .4)):
    with k.at(x, y, snow(x, y) - .10): boulder(k, r, kk=kk, seed=seed, line=line, rz=rz, snow=.20); k.solid(0, 0, 1.8 * r, h=r)
for x, y, r, h, seed in ((*F(-6.7, -2.2), .27, .44, 1), (*F(10.2, -1.85), .30, .50, 2), (-27.3, 45.2, .28, .46, 3), (-41.4, 41.8, .30, .42, 4)):
    with k.at(x, y, snow(x, y) - .06): stump(k, r, h, .20, seed); k.solid(0, 0, 2 * r, h=h)
S = island.stream; S = S[(S[:, 0] < -21) & (S[:, 0] > -43.5)][::2]; rows = []
for i, (x, y, z, w) in enumerate(S): d = S[min(i + 1, len(S) - 1)] - S[max(i - 1, 0)]; n = np.array([-d[1], d[0]]) / math.hypot(d[0], d[1]); rows.append([(x + n[0] * w * s, y + n[1] * w * s, z + .05) for s in (-1.05, 0, 1.05)])
sheet(k, rows, col='#8fc0da', m='ice', gloss=.7, smooth=60)


# ---------- who walked here ----------
def prints(points, gap=.46, side=.11, long=.34, wide=.17, col='#a9bbe6'):
    """Footprints, one dab of shade after the other."""
    P = ease([Vector((*p, 0)) for p in points], k=8); s = 0; left = 1; V, T = [], []
    for a, b in zip(P, P[1:]):
        d = b - a; L = d.length; d.normalize()
        while s < L:
            c = a + d * s + Vector((-d.y, d.x, 0)) * side * left; n = len(V)
            for t in range(8): u = d * math.cos(t * math.tau / 8) * long / 2 + Vector((-d.y, d.x, 0)) * math.sin(t * math.tau / 8) * wide / 2; V.append((c.x + u.x, c.y + u.y, snow(c.x + u.x, c.y + u.y) + .035))
            T.append(tuple(range(n, n + 8))); left = -left; s += gap
        s -= L
    k.mesh(V, T, keep=True, col=col, m='snow')
with k.small():
    prints([R(202.6, 3.4), R(203.6, 4.4), R(204.6, 5.0)]); prints([F(1.3, -4.3), F(.6, -2.6), F(-.4, -1.2)]); prints([F(-2.4, .4), F(-4.4, 1.1), F(-6.6, 1.1)])                                      # people
    prints([R(204.2, 7.2), R(207.0, 6.4), R(209.0, 5.0)], .42, .13, .26, .15); prints([R(213.8, 7.2), R(216.4, 7.4), R(218.6, 6.2)], .42, .13, .26, .15)                                              # reindeer
for s in (.14, -.14): ribbon([F(-5.8, -.4 + s), F(-7.0, -1.9 + s), F(-9.6, -2.4 + s), F(-13.2, -2.5 + s)], .11, '#a9bbe6', up=.03)


# ---------- the snow itself, in pieces, so that each is painted with its own strokes ----------
lamps = np.array([l['at'] + [l['r']] for l in k.meta['lamps'] if l['node'] == 'static' and l['p'] > .28])
def fine(x, y): d = np.min(np.hypot(x[:, None] - lamps[:, 0], y[:, None] - lamps[:, 1]) / lamps[:, 3], 1); return .42 + 1.1 * ramp((d - .42) / .5)
step = .13; nx, ny = 66, 62
for i in range(6):
    for j in range(5):
        x, y = np.meshgrid(-61.5 + (i * nx + np.arange(nx + 1)) * step, 20.6 + (j * ny + np.arange(ny + 1)) * step, indexing='ij'); snow.mesh(k, x, y, int(16 * (inside(x.ravel(), y.ravel()) > 0).sum() * step * step / 2.2) + 4, fine)


# ---------- who lives here, and the trees around them ----------
def lives(name, at, look, kind=None, up=-.03):
    """An animal. look: where its nose points, in degrees from east. kind: which one of animals.py."""
    x, y = at; k.spot(name, x, y, max(snow(x, y), ground(x, y)) + up, look - 90); k.meta['spots'][-1]['kind'] = kind or name.rstrip('0123456789')
along = lambda s: island.road_at(s)[3] + 90
lives('deer1', R(209.6, 4.5), along(209.6) + 108)                                                    # it is about to cross the road, just like the one on the sign
lives('deer2', (-31.9, 43.95), 42, 'graze'); lives('deer3', R(201.6, 5.8), along(201.6) + 150); lives('calf1', R(207.9, 5.5), along(207.9) + 96); lives('deer4', R(213.0, 7.9), along(213) - 25, 'graze'); lives('deer5', R(221.5, 4.2), along(221.5) + 120); lives('deer6', R(233.2, -3.7), along(233) - 70)
lives('fox1', R(227, -3.65), 49); lives('curl1', F(-1.9, -.35), 150)                                    # on the crest of the bank behind the snowman it watches the road
lives('bird1', (-34.6, 47.75), 200, up=1.05); lives('bird2', (-30.6, 45.4), 190, up=2.35); lives('bird3', (-30.2, 48.15), 170, up=1.08)
for a, b in ((0, 0), (.62, .36), (.62, -.36), (1.24, .72), (1.24, 0), (1.24, -.72)): x, y = R(226.4 + a * .8, 7.4 + b); k.spot('prop_snowball', x, y, ICE)                                         # six snowballs on the ice, for bowling
for kind, spots in (('spruce', ((-18.2, 35.4), (-20.2, 32.4), (-24.0, 31.4), (-16.4, 37.4), (-24.4, 48.6), (-20.8, 48.2), (-38.6, 49.4), (-43.0, 46.0), (-61.2, 36.6), (-59.4, 40.4), (-34.4, 50.4))), ('birch', ((-41.8, 27.6), (-28.4, 50.2), (-47.8, 43.0))), ('pine', ((-56.2, 42.4),))):
    for x, y in spots: k.spot('tree_' + kind, x, y, ground(x, y))

peel(k, ground); sheet(k, rings, col='#7fb6d6', m='ice', gloss=.75); k.save()          # the ice comes last: peel would leave teeth where it goes under the snow, and from the air they are drawn
