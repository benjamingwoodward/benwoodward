"""The winter forest. After the last autumn leaves the road runs into deep snow, and it gets quiet.

A camp on the left: a glass igloo, a sledge, a fire with a coffee kettle, a glowing lavvu, a photo, a snowman who is dressed for work.
On the right a crib with hay for the reindeer, and further down a frozen pond with a dial of the longest and the shortest day.
"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import island
from forest_things import *

k = Kit('forest'); q = random.Random(21); ground = island.ground
bumps = lambda x, y, size, seed: island.noise(x, y, size, seed, 2)
def F(X, Y):
    """The camp is planned along the road: X meters further down the road, Y meters away from it."""
    return -33 - .9135 * X + .4067 * Y, 32.4 - .4067 * X - .9135 * Y


# ---------- where the snow lies ----------
ICE, NEAR = 2.60, 1.45                                                                                  # height of the pond's ice; how far the ploughed banks reach from the road
pond = area([(-56.6, 33.7), (-55.4, 36.6), (-52.9, 38.9), (-49.5, 39.3), (-47.9, 37.4), (-48.6, 34.6), (-50.6, 32.7), (-52.3, 31.2), (-54.6, 31.4)])
camp = area([F(*p) for p in ((-13.4, -4.6), (-6, -5.2), (4, -5.2), (11.4, -4.6), (12.6, -.6), (10.2, 2.0), (6.6, 2.9), (2, 3.2), (-3, 3.6), (-7.5, 4.2), (-11.6, 4.6), (-13.6, 2.4))])
crib = area([(-39, 43.2), (-38.6, 47.2), (-34, 49.2), (-28, 49.6), (-23, 48.8), (-22.4, 45.6), (-27, 43.4), (-33, 41.6)])
far = area([(-60.2, 34.6), (-59.6, 38.6), (-56.4, 41.2), (-51.6, 42), (-47, 40.6), (-45.6, 37.8), (-46.6, 35), (-50, 31), (-54, 28.8), (-58.4, 30.2)])
def gaps(x, y):
    """Where the ploughed banks are open: at the path into the camp, at the pond and at both ends."""
    t = np.minimum(ramp((-17.5 - x) / 2.5), ramp((y - 22.4) / 2.5))
    for a, b, r in (((-31.6, 36.9), 1.0, 1.3), ((-39.3, 33.9), .9, 1.2), ((-48.6, 33.4), 3.6, 1.6)): t = np.minimum(t, ramp((np.hypot(x - a[0], y - a[1]) - b) / r))
    return t
def drift(x, y): return np.max([r - np.hypot((x - a) * math.cos(t) + (y - b) * math.sin(t), ((y - b) * math.cos(t) - (x - a) * math.sin(t)) * long) for a, b, r, long, t in ((-50.4, 38.2, 1.25, 1.9, .5), (-55.3, 33.0, 1.1, 1.7, .9), (-49.2, 35.4, .8, 1.6, 2.0))], 0)      # what the wind has left on the ice
def inside(x, y):
    e = island.from_road(x, y); bank = np.minimum(np.minimum(NEAR + 1.1 - e, (-16.8 - x) * .8), (y - 21.6) * .8); land = np.maximum(np.maximum(bank, np.maximum(camp(x, y), crib(x, y))), far(x, y))
    return np.maximum(np.minimum(np.minimum(land, e - .12 - .5 * (1 - gaps(x, y))), -pond(x, y)), drift(x, y))
snow = Blanket(ground, inside, bumps, deep=.27, least=.13)
snow.marks.append(lambda x, y, h: h + gaps(x, y) * .36 * ramp(1 - np.abs(island.from_road(x, y) - .95) / .85) * (1 + .5 * bumps(x, y, 2.3, 4)))

@contextmanager
def on_snow(X, Y, rz=0, up=0, size=1):
    """Draw something in the camp, standing on the snow. rz = 0 looks at the road."""
    x, y = F(X, Y)
    with k.at(x, y, snow(x, y) + up, rz=204 + rz, k=size): yield

@contextmanager
def at(x, y, rz=0, up=0, size=1):
    with k.at(x, y, snow(x, y) + up, rz=rz, k=size): yield

TENT, FIRE, DOME, SLED, BOARD, MAN, MAST, RING = (3.2, .5), (-.9, .75), (-8.9, 1.0), (-4.7, -1.2), (6.3, -2.0), (8.5, -1.5), (-11.4, 3.0), (-56.9, 37.4)
tent, fire, dome = F(*TENT), F(*FIRE), F(*DOME); z0 = ground(*fire) + .16
for p, r in ((tent, 1.9), (fire, 2.0), (dome, 2.0), (F(*SLED), 1.0)): snow.level(*p, r, z0 if p != dome else ground(*dome) + .20, .9)
snow.ring(*tent, 2.05, .6, .30, gap=204 - 62 - 90, half=34); snow.ring(*dome, 2.2, .6, .30, gap=204 + 84 - 90, half=30)
for x, y, r, high, long, rz in ((*F(-5.9, .7), 1.1, .42, 1.3, 20), (*F(6.4, 1.6), 1.7, .50, 1.5, 35), (*F(-12.2, 2.4), 1.8, .5, 1.3, 0), (*F(10.6, -.4), 1.6, .45, 1.2, 60), (-36.6, 46.2, 1.8, .5, 1.4, 20), (-25.2, 47.2, 1.8, .5, 1.3, 0), (-47.2, 38.8, 1.3, .55, 1.4, -50), (-57.8, 34.2, 1.4, .5, 1.5, 70), (-52.0, 40.6, 1.5, .5, 1.8, 10)): snow.heap(x, y, r, high, long, rz)
snow.press([F(1.2, -4.4), F(.5, -2.6), F(-.7, -1.0)], .42, .20); snow.press([F(-2.6, .3), F(-4.6, 1.0), F(-6.4, 1.1)], .34, .17); snow.press([F(5.2, -3.6), F(5.6, -2.9), F(6.2, -2.7), F(8.2, -2.4)], .40, .18); snow.press([(-33.2, 42.6), (-32.6, 43.6), (-32.0, 44.2)], .40, .18)
snow.level(-31.5, 45.6, 1.5, ground(-31.5, 45.6) + .18, .8); snow.level(*RING, 1.0, ground(*RING) + .22, .7)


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
with at(-31.5, 45.6, 12): rack(k); lantern(k, (-1.32, -.62, 1.02), 1.2, r=5, p=.9); pillow(k, 1.5, .7, .14, (.3, -1.0, -.03), 8, 5, '#d9ab52', 'cloth')
pole_fence(k, [(-40.4, 45.6), (-36.8, 47.3), (-32.2, 48.2), (-27.4, 48.0), (-23.6, 46.6)], snow)
pole_fence(k, [F(-14.2, 1.6), F(-12.4, 3.2), F(-9.2, 3.9), F(-6.4, 3.6)], snow, seed=5)
x, y, z, a = island.road_at(191.5, 3.5)
with k.at(x, y, snow(x, y), a + 180): deer_sign(k)
for s, side in ((194, 3.05), (203, 3.05), (212, 3.05), (228, 3.05), (236, 3.05), (192, -3.05), (200, -3.05), (220, -3.05), (228, -3.05), (236, -3.05)):
    x, y, z, a = island.road_at(s, side)
    with k.at(x, y, snow(x, y) - .04, rx=q.uniform(-3, 3), ry=q.uniform(-3, 3)): marker(k)


# ---------- the pond and the dial ----------
mid = pond.line.mean(0); rings = [[(*(mid + (p - mid) * t), ICE) for p in np.r_[pond.line[::3], pond.line[:1]]] for t in (1.16, .92, .66, .36, .05)]; sheet(k, rings, col='#7fb6d6', m='ice', gloss=.75); k.floor(-52.3, 35.2, ICE, 9.4, 7.2, 38.5)
def ribbon(points, w, col, z=None, up=.012, m='snow', soft=5, gloss=0):
    """A long thin stroke on the snow or the ice: a ski track, the line of a skate, a crack."""
    P = ease([Vector((*p, 0)) for p in points], k=soft) if soft else [Vector((*p, 0)) for p in points]; rows = []
    for i, p in enumerate(P): d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); s = Vector((-d.y, d.x, 0)) * w / 2 * (1 if 0 < i < len(P) - 1 else .35); a, b = p + s, p - s; rows.append([(v.x, v.y, (snow(v.x, v.y) if z is None else z) + up) for v in (a, b)])
    sheet(k, rows, col=col, m=m, gloss=gloss, smooth=60)
for i, (P, w, col) in enumerate((([(-56.0, 34.2), (-53.4, 34.6), (-50.8, 36.0), (-49.2, 38.0)], 1.0, '#4d88b4'), ([(-53.2, 32.1), (-52.4, 34.0), (-52.6, 36.0), (-54.0, 36.8)], .85, '#5b97c0'))): ribbon(P, w, col, ICE, .008 + .006 * i, 'ice', gloss=.85)      # where the snow is swept away
for P, w in (([(-55.6, 33.2), (-53.0, 33.4), (-51.0, 34.6), (-50.2, 36.6), (-51.6, 37.8), (-53.4, 36.8), (-53.2, 34.8), (-51.4, 33.4)], .06), ([(-49.0, 35.6), (-50.6, 35.2), (-52.6, 35.8), (-54.8, 35.2)], .06), ([(-52.0, 32.0), (-51.2, 33.6), (-49.6, 34.8), (-49.0, 36.6)], .05)): ribbon(P, w, '#e6f3fb', ICE, .022, 'snow')
with at(*RING, 68, -.03): two_suns(k)
for x, y, rz in ((-47.6, 38.0, 200), (-54.6, 39.6, 160)):
    with at(x, y, rz, -.05): hung_lantern(k, 1.9, p=.9, r=6)
with at(-47.25, 37.1, 40): k.tube([(0, 0, -.2), (.10, 0, 1.28)], .026, col=WOOD, m='wood', n=6, round=False); k.box(.44, .05, .40, (-.02, 0, -.18), (0, 5, 0), '#c8372c', b=.02, seg=1, m='metal')              # the shovel that cleared it


# ---------- boulders, stumps, the stream ----------
for x, y, r, kk, rz, seed, line in ((*F(7.6, .9), .62, (1.2, 1, .85), 30, 3, .40), (*F(8.7, 1.5), .38, (1, 1.1, .8), 80, 5, .3), (*F(-2.9, 2.7), .50, (1.2, 1, .8), 10, 8, .36), (-38.0, 44.0, .66, (1.3, 1, .8), 40, 11, .4), (-24.0, 44.4, .72, (1.2, 1, .9), 10, 12, .42), (-46.6, 40.4, .72, (1.2, 1, .85), -30, 14, .4), (-58.9, 32.2, .70, (1.1, 1, .9), 20, 15, .4), (-57.4, 31.0, .42, (1.1, 1, .8), 70, 16, .3), (-36.6, 28.6, .60, (1.2, 1, .8), 0, 17, .4)):
    with k.at(x, y, snow(x, y) - .10): boulder(k, r, kk=kk, seed=seed, line=line, rz=rz, snow=.20); k.solid(0, 0, 1.8 * r, h=r)
for x, y, r, h, seed in ((*F(-6.7, -2.5), .27, .44, 1), (*F(10.2, -2.2), .30, .50, 2), (-27.3, 45.2, .28, .46, 3), (-41.4, 41.8, .30, .42, 4)):
    with k.at(x, y, snow(x, y) - .06): stump(k, r, h, .20, seed); k.solid(0, 0, 2 * r, h=h)
S = island.stream; S = S[(S[:, 0] < -21) & (S[:, 0] > -43.5)][::2]; rows = []
for i, (x, y, z, w) in enumerate(S): d = S[min(i + 1, len(S) - 1)] - S[max(i - 1, 0)]; n = np.array([-d[1], d[0]]) / math.hypot(d[0], d[1]); rows.append([(x + n[0] * w * s, y + n[1] * w * s, z + .05) for s in (-1.05, 0, 1.05)])
sheet(k, rows, col='#8fc0da', m='ice', gloss=.7, smooth=60)


# ---------- who walked here ----------
def prints(points, gap=.38, side=.09, long=.18, wide=.11, col='#aebfe2'):
    """Footprints, pressed into the snow one after the other."""
    P = ease([Vector((*p, 0)) for p in points], k=8); s = 0; left = 1; V, T = [], []
    for a, b in zip(P, P[1:]):
        d = b - a; L = d.length; d.normalize()
        while s < L:
            c = a + d * s + Vector((-d.y, d.x, 0)) * side * left; n = len(V)
            for t in range(6): u = d * math.cos(t * math.tau / 6) * long / 2 + Vector((-d.y, d.x, 0)) * math.sin(t * math.tau / 6) * wide / 2; V.append((c.x + u.x, c.y + u.y, snow(c.x + u.x, c.y + u.y) + .014))
            T.append(tuple(range(n, n + 6))); left = -left; s += gap
        s -= L
    k.mesh(V, T, keep=True, col=col, m='snow')
with k.small():
    prints([(-29.6, 44.6), (-28.4, 43.6), (-28.0, 42.6)]); prints([F(-1.8, -4.0), F(-1.4, -2.8), F(-.3, -2.4), F(1.6, -2.9)]); prints([(-41.4, 44.6), (-39.2, 45.4), (-36.6, 44.6), (-34.0, 44.8)]); prints([F(7.6, -3.6), F(7.7, -3.0), F(7.9, -2.4)], .5, .13, .30, .14)
for s in (.13, -.13): ribbon([F(-5.8, -.4 + s), F(-7.0, -1.9 + s), F(-9.6, -2.4 + s), F(-13.2, -2.5 + s)], .08, '#aebfe2')


# ---------- the snow itself, in pieces, so that each is painted with its own strokes ----------
lamps = np.array([l['at'] + [l['r']] for l in k.meta['lamps'] if l['node'] == 'static' and l['p'] > .28])
def fine(x, y): d = np.min(np.hypot(x[:, None] - lamps[:, 0], y[:, None] - lamps[:, 1]) / lamps[:, 3], 1); return .42 + 1.1 * ramp((d - .42) / .5)
step = .13; nx, ny = 66, 62
for i in range(6):
    for j in range(5):
        x, y = np.meshgrid(-61.5 + (i * nx + np.arange(nx + 1)) * step, 20.6 + (j * ny + np.arange(ny + 1)) * step, indexing='ij'); snow.mesh(k, x, y, int(16 * (inside(x.ravel(), y.ravel()) > 0).sum() * step * step / 2.2) + 4, fine)


# ---------- who lives here, and the trees around them ----------
for name, x, y, look in (('deer1', *F(.75, -1.75), 128), ('deer2', -30.4, 44.35, 14), ('deer3', -27.4, 44.9, 222), ('calf1', -26.2, 44.0, 200), ('deer4', -43.2, 43.0, 215), ('deer5', -59.2, 34.6, 40), ('fox1', *F(7.4, -.35), 40), ('curl1', *F(-1.9, -.35), 150), ('bird1', -34.6, 47.75, 200), ('bird2', -30.6, 45.4, 190), ('bird3', -30.2, 48.15, 170)):
    k.spot(name, x, y, snow(x, y) + {'bird1': 1.05, 'bird2': 2.35, 'bird3': 1.08}.get(name, -.03), look - 90)
for i, (a, b) in enumerate(((0, 0), (.62, .36), (.62, -.36), (1.24, .72), (1.24, 0), (1.24, -.72))): k.spot('prop_snowball', -52.0 - .87 * a - .50 * b, 35.6 + .50 * a - .87 * b, ICE)          # six snowballs on the ice, for bowling
for kind, spots in (('spruce', ((-18.2, 35.4), (-20.2, 32.4), (-24.0, 31.4), (-16.4, 37.4), (-24.4, 48.6), (-20.8, 48.2), (-38.6, 49.4), (-43.0, 46.0), (-61.2, 36.6), (-59.4, 40.4), (-34.4, 50.4))), ('birch', ((-41.8, 27.6), (-43.6, 29.2), (-28.4, 50.2), (-47.8, 43.0))), ('pine', ((-26.8, 30.4), (-56.2, 42.4)))):
    for x, y in spots: k.spot('tree_' + kind, x, y, ground(x, y))

peel(k, ground); k.save()
