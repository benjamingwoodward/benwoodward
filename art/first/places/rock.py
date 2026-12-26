"""The bones of the island: granite cliffs, smooth rocks along the shore, boulders, and the bed of the stream.

    python places/rock.py                 writes build/rock.npz
    python places/rock.py west shore      only some parts, for a quick look
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0] + '/places')
from stone import *
from island import ground, road_at

ONLY = [a for a in sys.argv[1:] if not a.startswith('--')]
k = Kit('rock'); along = lambda a, b: island.road[int(a * 2):int(b * 2)]
def right_of(a, b, out):
    """The strip from the middle of the road to `out` meters right of it. An upright phone looks over it at the car."""
    line = along(a, b).copy(); way = np.gradient(line[:, :2], axis=0); way /= np.linalg.norm(way, axis=1)[:, None]; line[:, :2] += np.c_[way[:, 1], -way[:, 0]] * out / 2; line[:, 3] = out / 2; return line

WALL, LAST = along(385, 438), right_of(437, 449, 5.4)  # a dry stone wall belongs to the road here, the rock stands behind it. And the last bend stays open
RUN = np.array([(*p['at'], p['h'], p['w'] / 2) for p in json.load(open(os.path.join(os.path.dirname(BUILD), 'plots', 'valley.json')))['pads'] if p['d'] == 1.3])      # the bed of the soapbox track in the valley
LINES = [(island.road, .7), *((line, .5) for line, _ in island.lanes.values()), (WALL, 3.4), (LAST, .1), (RUN, .95)]
ROADS = corridor(island.road, .62) + [b for line, _ in island.lanes.values() for b in corridor(line, .45)] + corridor(WALL, 3.3) + corridor(LAST, 0) + corridor(RUN, .9, 2)
ROOMS = [place_room(n) for n in PLACES if n not in ('top', 'church', 'redo')] + [room(-6.2, 6.2, -5.7, 5.7, 16.22, 40, 0, PLACES['top']['at']), room(-10.25, 10.25, -4.6, 4.6, 12.65, 43, 38, (20.6, -16.9)), room(-2.7, .3, -2.7, 2.7, 16.58, 40, 20, (10.5, 7.5))]                         # the parcel hall, and the doorstep of the lighthouse
ROOMS += [room(-36.15, -20.5, 13.2, 25.3, 7.9, 30), room(-38.0, -30, 12.3, 18.8, 0, 4.9), room(-36.95, -30, 12.3, 18.8, 4.8, 20)]                                                                                             # the churchyard and its stairs
x, y, _, t = road_at(342.3, float(island.road[684, 3]) + .9); ROOMS.append(room(-2.3, 2.3, -.4, 3.3, 7.6, 40, t - 90, (x, y)))                                                                                       # the last house before the finish leans on the hill
RAMP = room(2.6, 15.2, -36.0, -29.4, 4.7, 20)           # below the start of the soapbox run the ground stays open
OTHERS = Neighbors(skip=('rock', 'way', 'top', 'isles', 'test', 'animals', 'props', 'defender', 'ground-mesh', 'island', 'grove'))
TIMBER = '#8a6b52'
DONE = []                                              # corners and triangles of every part, to stand things on


# ---------- color, snow and turf ----------
COLD, WARM = [lin(c) for c in ('#8d8aa2', '#a69cac', '#7a7a94', '#b6a4aa', '#9891a4')], [lin(c) for c in ('#b89d92', '#a38c88', '#ccb09d', '#96827f', '#c2a394')]
SNOW, TURF = lin('#eef3fb'), dict(spring=lin('#8aa84e'), summer=lin('#98984a'), autumn=lin('#b5803a'))

def snowy(x, y):
    """How sure it is that snow lies here, 0 to 1. The west side of the hill keeps it longer than the ground below, and so does the summit."""
    return max(float(sample(WINTER, x, y)), float(smooth(-3, -7, x) * smooth(-22, -17, y) * smooth(60, 50, y)), float(smooth(14.6, 13, np.hypot(x - 2, y - 2))))

def granite(P, n, q):
    """The color of one face: every bed of rock has its own, cool in the snow and warm in the sun."""
    m = P.mean(0); i = sum(bed(j, m[0], m[1]) < m[2] for j in range(24)); w = float(smooth(.3, .7, snowy(*m[:2]))); f = lambda H: H[i % 5] * .75 + H[int(q.integers(5))] * .25; return (f(COLD) * w + f(WARM) * (1 - w)) * q.uniform(.86, 1.12) * (1.08 if n[2] > .7 else 1)

def turf(x, y): s = [float(sample(g, x, y)) for g in (SPRING, SUMMER, AUTUMN)]; return sum(TURF[n] * v for n, v in zip(TURF, s)) / (sum(s) + 1e-9)

def carve(name, blocks, cuts=(), snow=.22, green=.8, seed=1, fine=1.1):
    """Joins the blocks of one part, cuts the road and the places out of it, and covers its ledges with snow or turf. green: share of the ledges that carry turf."""
    q = np.random.default_rng(seed); blocks = OTHERS.make_room([b for b in blocks if not (2.6 < b.middle[0] < 15.2 and -36 < b.middle[1] < -29.4)]); cuts = ROADS + ROOMS + [RAMP] + list(cuts)
    for line, margin in LINES: blocks = stand_back(blocks, line, q, margin)
    blocks = blunt(follow(blocks, q), q)
    V, F = join(blocks, cuts); V, T, of = triangulate(V, F, fine, in_sight); C = np.zeros((len(T), 3))
    for f in np.unique(of): P = V[F[f]]; C[of == f] = granite(P, unit(newell(P)), q)
    N = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-12; lay(k, V[T].reshape(-1, 3), np.repeat(N, 3, 0), np.repeat(C, 3, 0)); DONE.append((V, T)); print(f'{name}: {len(blocks)} blocks, {len(T)} triangles', end='')
    W, M = [], []
    for b in blocks:                                   # smooth backs carry a cap, blocks carry a layer that ends at their edges
        cold, land_side = snowy(*b.middle[:2]) > .45, -getattr(b, 'down', np.zeros(2)) * b.egg['wide'] * .08 if hasattr(b, 'egg') else 0
        if cold and snow: W.append(cap(b, q, .88, .13, land_side * .5) if hasattr(b, 'egg') else blanket(b, snow * q.uniform(.85, 1.3)))
        elif hasattr(b, 'egg'): M += [cap(b, q, q.uniform(.56, .74), .07, land_side)] if q.random() < green and b.egg['long'] > 5 and b.egg['z'] + b.egg['high'] > land(b.egg['x'], b.egg['y']) + .55 else []      # a back that hardly shows needs no grass of its own
        elif getattr(b, 'crag', q.random() < .55) and q.random() < green: M.append(meadow(b, q))
    W, M = [b for b in W if b], [b for b in M if b]
    for what, bodies, m in (('snow', W, 'snow'), ('turf', M, 'leaf')):
        if not bodies: continue
        V, F = join(bodies, list(blocks) + cuts); V, T, _ = triangulate(V, F, fine, in_sight)
        if not len(T): continue
        P = V[T].reshape(-1, 3); lay(k, P, smooth_normals(V, T, 58), np.tile(SNOW, (len(P), 1)) if m == 'snow' else np.repeat([turf(*c[:2]) for c in V[T].mean(1)], 3, 0), m); DONE.append((V, T)); print(f', {len(T)} of {what}', end='')
    print()

def part(f):
    """Runs one part of the rock, unless only others were asked for."""
    if not ONLY or f.__name__ in ONLY: f(np.random.default_rng(sum(map(ord, f.__name__))))


# ---------- the hill ----------
def gnome(o, turn, deep):
    """Somebody lives in the cave: a small door, a light, a swept doorstep."""
    f = heading(turn); at = o - f * (deep - .02)
    with k.at(*at, rz=turn + 90):
        k.slab([(-.36, 0), (.36, 0), (.36, .70), (.26, .93), (0, 1.04), (-.26, .93), (-.36, .70)], .10, col='white', m='wood', b=0); k.slab([(-.27, 0), (.27, 0), (.27, .66), (.19, .84), (0, .92), (-.19, .84), (-.27, .66)], .06, (0, -.08, 0), col='falu', m='boards', b=0)
        k.cyl(.085, .03, (0, -.13, .66), (90, 0, 0), 'lamp', m='led', n=8, b=0, glow=1); k.ball(.028, (.17, -.15, .42), col='gold', n=1, m='metal'); k.box(.80, .42, .08, (0, -.30, 0), col='#a7a0a6', m='stone', b=.02, seg=1)
        k.box(.16, .16, .22, (-.56, -.22, .55), col='lamp', m='led', b=.02, seg=1, glow=.9); k.box(.22, .22, .05, (-.56, -.22, .77), col='char', m='metal', b=0); k.box(.05, .20, .05, (-.56, -.10, .84), col='char', m='metal', b=0); k.lamp(-.45, -.40, .75, 5, p=.9, size=.10, halo=.7)
        k.box(.05, .05, .75, (.55, -.12, 0), (0, 9, 0), TIMBER, m='wood', b=0); k.box(.24, .08, .20, (.50, -.14, .02), (0, 9, 0), '#c9a25a', m='cloth', b=0)

def edge(*path): return island.spline(np.array(path, float), .5)[0]
def level(z, a, b, wander=1.2):
    """The line at which the hill falls below a height, between two compass angles seen from its middle. It wanders up and down a little."""
    A = np.arange(a, b, 2.); R = np.arange(6, 46, .2); P = [[2 + r * math.cos(t), r * math.sin(t)] for t in np.radians(A) for r in [R[np.flatnonzero(land(2 + R * math.cos(t), R * math.sin(t)) >= z + wander * math.sin(t * 7 + z))[-1]]]]
    return edge(*ndimage.gaussian_filter1d(np.array(P), 1.5, axis=0, mode='nearest'))

@part
def west(rng):
    """The west face, the backdrop of the picture across the river: broad broken ledges, and on the rim low smooth backs under snow. Who drives up behind them looks over them, down to the town."""
    path = [(-7.4, 16.2), (-11.2, 13.0), (-13.7, 7), (-14.5, 1), (-14.7, -5), (-14.2, -11), (-12.0, -16.8), (-7.0, -20.2)]; c = Cliff(path, rng, ((6, 11), (5, 10)))
    carve('west', c.blocks(rng, lambda x, y: -.9, gone=.06) + backs(edge(*path[1:7])[::-1], rng, (6, 10), (3.2, 4.6), (-.15, .4), (.9, 1.7), 3, turn=(4, 16), gap=.75))

@part
def hill(rng):
    """The south wall above the meadow and the east side: broken ledges with grass, round on top. The terrace of the parcel hall stands on a cliff like the bow of a ship."""
    low = lambda x, y: -.8
    carve('corner', [b for z, long, wide in ((11.8, (7, 11), (4.5, 6)), (8.4, (6, 10), (4, 5.5)), (5.4, (4, 8), (3, 4.5))) for b in backs(level(z, 220, 243), rng, long, wide, (-.3, .5), (1.2, 2.2), 2.6, step=.72, turn=(3, 18))], green=.6)
    path = [(-8, -20.0), (-3, -20.6), (3, -20.9), (10, -21.6)]; carve('south', Cliff(path, rng, ((6, 11), (4.5, 8))).blocks(rng, low, tall=.12, shift=.75) + backs(edge(*path), rng, (6, 9), (3.4, 4.6), (-.1, .6), (.6, 1.5), 2.4, step=.8))
    for name, path in (('bow, west', [(7.0, -20.0), (11.0, -23.6), (15.2, -27.8)]), ('bow, front', [(13.6, -28.2), (17.6, -26.2), (21.8, -23.0), (27.2, -18.8), (33.6, -13.6)]), ('bow, north', [(33.2, -15.4), (31.6, -11.6), (27.6, -5.4)])):
        bow = Cliff(path, rng, ((5, 9), (4, 8)), wobble=5, reach=5.5, ends=2.5); carve(name, bow.blocks(rng, over=.1))
    path = [(27.6, -5.0), (28.0, 0), (27.8, 5), (26.7, 10), (24, 15), (20.2, 19.8), (16.8, 23.8), (16.4, 28.5)]; carve('east', Cliff(path, rng, ((6, 11), (4.5, 8))).blocks(rng, low, tall=.12, shift=.75) + backs(edge(*path), rng, (6, 10), (3.6, 5), (-.1, .8), (.6, 1.6), 2.4, step=.8))
    front = Cliff([(17.5, 29.6), (15.5, 32.4), (10, 33.0), (4, 32.6), (-2, 32.0), (-7, 31.0)], rng, ((3.5, 6), (3, 6)), reach=5); carve('spring', front.blocks(rng), [room(-3.1, -1.2, 28, 34, 3, 12)])

@part
def summit(rng):
    """Everything inside the last turn of the road. The lighthouse grows out of its highest rock."""
    path = [(-1, -10.4), (5.5, -10.8), (12.2, -8.4), (16.0, -3), (16.6, 3), (15.3, 9), (11.4, 14.2), (5.5, 16.8), (-1.5, 17.2), (-8.2, 15.4)]; c = Cliff(path[:7], rng, ((6, 11), (5, 9)), reach=7)
    knoll = whaleback(11.6, 10.4, 8, 4.8, 3.6, rng, -46, 14.2, .8, 6, (.42, .95, 2.1)); rim = backs(edge(*path[:6]), rng, (6, 9), (3.4, 4.6), (-.1, .5), (.6, 1.5), 2.6, step=.74, turn=(4, 16))
    north = backs(edge(*path[6:], (-10.6, 13.4)), rng, (7, 10), (4.8, 6), (-.35, .1), (.3, .9), 4.4, turn=(4, 16))             # the rim is low there: behind it the sun comes up
    for s, right, long, wide, high in ((349.4, 6.6, 7.5, 3.6, 3.4), (364.4, 5.5, 8, 3.8, 2.9), (371.8, 5.2, 7, 3.2, 2.2), (379.4, 5.6, 8.5, 3.8, 3.0)): x, y, z, t = road_at(s, right); north.append(whaleback(x, y, long, wide, high, rng, t + 90 + rng.uniform(-9, 9), z - .5, .8, 6, (.22, .7, 2.2)))      # and low rocks at its foot, with a ledge full of snow behind them
    x, y, z, t = road_at(357.5, 3.3); o, turn = np.array([x, y, z - .06]), t + 180 + 52; north.append(whaleback(*(o - heading(turn) * 2.6)[:2], 6, 4.6, 3.3, rng, t + 90, z - .4, .8, 6))       # a small cave in a bay beside the road, it looks at whoever comes up
    carve('summit', c.blocks(rng, lambda x, y: -.9, tall=.12, shift=.6) + rim + north + [knoll], [cave(o, turn, 1.6, 1.65, 1.1), cave(o, turn, 3.6, 2.7, .02)]); gnome(o, turn, 1.1)

@part
def church(rng):
    """The churchyard's hill above the frozen stream."""
    path = [(-7.5, 29.2), (-12, 28.4), (-18, 27.4), (-25, 26.2), (-31, 25.4), (-36, 24.2)]; n = Cliff(path, rng, ((6, 9), (9, 15)), (22, -70), 5); carve('stream side', n.blocks(rng, lambda x, y: -.7, tall=.1, shift=.5) + backs(edge(*path), rng, (6, 10), (3.4, 4.8), (-.2, .4), (.8, 1.7), 2.6, step=.72))
    w = Cliff([(-37.2, 24.0), (-37.9, 21), (-37.9, 17), (-37.5, 13.6)], rng, ((4, 7), (3.5, 6)), reach=6); carve('river side', w.blocks(rng))


@part
def bank(rng):
    """The far side of the river: low rocks under the snow, no higher than the road above them."""
    carve('west bank', backs(edge((-54.9, -17.5), (-55.1, -8), (-55.1, 3), (-54.4, 11), (-52.6, 17.8), (-49.8, 22.4), (-45.6, 24.9)), rng, (5, 9), (2.6, 3.6), (-.2, .35), (.9, 1.7), step=.75))


# ---------- the shore, the fields and the stream ----------
_lanes = [(cKDTree(line[:, :2]), line) for line, _ in island.lanes.values()]
def clear(x, y, r, road=1.3):
    """Is there room for a rock of this size?"""
    if island.from_road(x, y) < r + road: return False
    for tree, line in _lanes:
        d, i = tree.query((x, y))
        if d < line[i, 3] + r + .7: return False
    return all(island.inside_box(x, y, p) > r * .8 for p in PLACES.values()) and not OTHERS.near(x, y, r + .3)

def family(x, y, r, rng, n=4, long=2.7, turn=-38, back=True, small=.26):
    """A big rock and what broke off it. The ice left the big one as a smooth back, the others lie on its steep side."""
    out = []
    if clear(x, y, r): out.append(whaleback(x, y, r * long, r * 1.8, r * .78, rng, turn + rng.normal() * 9) if back else boulder(x, y, r, rng, .85, .2))
    for i in range(n):
        a, s = math.radians(turn + rng.normal() * 62), r * rng.uniform(small, .52); d = r * long * .42 * (.75 + .25 * abs(math.cos(a - math.radians(turn)))) + s * rng.uniform(.4, 1.3); p = x + d * math.cos(a), y + d * math.sin(a)
        if s > .3 and clear(*p, s): out.append(boulder(*p, s, rng, rng.uniform(.62, .85), .24, 9))
    return out

@part
def shore(rng):
    """Smooth backs in the south and the east, where the sun is, a broken edge in the north, snow in the west. The beach at the start stays open."""
    south = [(-30, -45.6, 1.5, 3), (-15.5, -55.8, 1.8, 4), (-8.4, -61.6, 1.2, 3), (22.5, -62.8, 1.5, 3), (29.4, -61, 2.3, 5), (36.8, -61.8, 2.9, 5), (43.4, -54.6, 1.6, 3), (50.6, -49.2, 2.2, 4), (55, -42, 1.5, 3), (61.6, -33.2, 2.0, 4), (66.8, -26.6, 1.5, 3), (69.4, -16.4, 2.3, 5)]
    east = [(69.6, -8.6, 1.3, 3), (68.2, 10.6, 2.0, 4), (69.4, 19.6, 1.5, 3), (65.4, 30.6, 2.2, 4), (66.8, 41, 1.6, 3), (68, 47.6, 2.5, 4)]; cold = [(-70.4, 21.5, 1.9, 4), (-71.6, 8, 1.3, 3), (-71.8, -8, 1.5, 3), (-67.4, -21.6, 2.0, 4), (-65.2, -36, 1.6, 3), (-60.6, -41.6, 1.4, 3), (-65.5, 29.4, 1.7, 3)]
    carve('shore', [b for x, y, r, n in south + east + cold for b in family(x, y, r, rng, n)], fine=1.3, green=.5)
    sea = [(-22, -58.5, 1.6), (-3.5, -69.5, 1.5), (24.5, -70.5, 1.7), (42, -70, 2.2), (47, -66.5, 1.2), (61, -46, 1.9), (64.5, -41, 1.1), (76.5, -23, 1.8), (77, -2, 1.3), (76, 14, 1.7), (73.5, 33, 1.5), (76.5, 45, 2.0), (-77, 2, 1.8), (-74.5, 22, 1.4), (-72, -28, 1.7), (-68, -45, 1.5)]
    carve('skerries', [b for x, y, r in sea for b in [whaleback(x, y, r * 3.1, r * 1.9, r * .66, rng, -38 + rng.normal() * 9, z=-.12)] + [boulder(x + r * rng.uniform(1.2, 1.9), y - r * rng.uniform(.6, 1.5), r * .36, rng, z=.02, sides=8)]], fine=1.5, green=.0)
    for name, a, b, how in (('north, east', (70.4, 45), (46, 48.4), dict(long=(8, 13), wide=(5, 7), rise=(.2, 1.3), out=(1.2, 2.4))), ('north', (45, 49), (22, 56.4), dict(long=(10, 15))), ('bay', (21, 54.6), (14.6, 55.4), dict(long=(5.5, 7.5), wide=(4, 5), rise=(-.1, .4), out=(1.2, 2))),
                            ('north, west', (13.4, 58), (-30, 54.4), dict(long=(10, 16))), ('cold corner', (-31, 54), (-62, 34.4), dict(long=(8, 14), wide=(5, 7.5), rise=(.1, 1.0)))):
        B = backs(shoreline(a, b), rng, **how); carve(name, B + in_front(B, rng), fine=1.4, green=.75)

@part
def fields(rng):
    """Rocks the ice left behind in the meadows. They give the eye steps on the way from the road to the hill."""
    F = [(-10.4, -29.8, 1.7, 3), (8.4, -36.2, .9, 0), (19.5, -33.5, 1.6, 3), (25, -41.6, 1.4, 3), (35.6, 8.6, 2.4, 4), (35.5, -17.6, 1.9, 4), (31.4, 25, 2.0, 4), (28.4, 50.6, 2.3, 4), (41, 45.8, 1.9, 3), (57.6, 44.4, 2.4, 4), (-14, 53.0, 2.1, 4), (-15.6, -24.6, 2.0, 4), (-27, 47.6, 1.6, 3), (5, 56.6, 2.6, 4)]
    carve('fields', [b for x, y, r, n in F for b in family(x, y, r, rng, n)], fine=1.3, green=.6)
    feet = [(-4, -25.6, 1.3), (3.6, -26.6, 1.6), (24, -28.4, 1.5), (34.6, -9.4, 1.3), (32.8, 2.4, 1.6), (30.4, 15.4, 1.4), (22.4, 26.4, 1.2)]; carve('fallen', [b for x, y, r in feet for b in family(x, y, r, rng, 4, back=False, small=.3)], green=0)

def footbridge(x):
    """Two round logs with planks across the stream."""
    i = int(np.argmin(np.abs(island.stream[:, 0] - x))); _, y, z, w = island.stream[i]; a, b = y - w - .9, y + w + .9; z = max(ground(x, a), ground(x, b), z + .35) + .10; n = 9
    for u in (-.45, .45): k.tube([(x + u, a - .3, z - .08), (x + u, y, z + .12), (x + u, b + .3, z - .08)], .10, col=TIMBER, m='wood', n=6)
    for j in range(n): t = (j + .5) / n; k.box(1.25, (b - a) / n - .05, .07, (x, a + (b - a) * t, z + .02 + .20 * 4 * t * (1 - t) * .9), (9 * (1 - 2 * t), 0, 0), col=TIMBER, m='wood', b=0, j=.12)
    for u in (-.58, .58):
        for v in (a, b): k.box(.09, .09, 1.15, (x + u, v, z - .3), col=TIMBER, m='wood', b=0)
        k.tube([(x + u, a, z + .80), (x + u, y, z + .98), (x + u, b, z + .80)], .045, col=TIMBER, m='wood', n=5)
    k.tube([(x, a + .1, z + .13), (x, y, z + .32), (x, b - .1, z + .13)], .30, col='snow', m='snow', n=6)

@part
def brook(rng):
    """Round stones on both sides of the melt water, some in the middle of it, and a small bridge."""
    L = island.stream; S = np.r_[0, np.cumsum(np.hypot(*np.diff(L[:, :2], axis=0).T))]; out = []
    for side in (-1, 1):
        s = 1.2
        while s < S[-1] - 6:
            i = int(np.searchsorted(S, s)); x, y, z, w = L[i]; d = unit(L[min(i + 2, len(L) - 1), :2] - L[max(i - 2, 0), :2]); r = rng.uniform(.34, .72); p = np.array([x, y]) + np.array([d[1], -d[0]]) * side * (w + r * rng.uniform(.45, .9)); s += r * 2 + rng.uniform(.1, 2.2 if x > -20 else 4)
            if not OTHERS.near(*p, r * .8) and abs(p[0] + 11.5) > 1.6: out.append(boulder(*p, r, rng, .7, .3, 9, z=max(land(*p), z - .1)))
    for s in (5.5, 9, 15.5, 19, 24.5): i = int(np.searchsorted(S, s)); out.append(boulder(L[i, 0], L[i, 1] + rng.uniform(-.4, .4), rng.uniform(.32, .5), rng, .8, .2, 8, z=L[i, 2] - .22))
    carve('brook', out, fine=1.0, green=0); footbridge(-11.5)


# ---------- what stands on the rock ----------
if DONE:
    n = np.cumsum([0] + [len(V) for V, _ in DONE]); top = Heights(np.concatenate([V for V, _ in DONE]), np.concatenate([T + i for i, (_, T) in zip(n, DONE)]))
    def on(x, y): h = top(x, y); return max(float(land(x, y)), h if h is not None else -9)
    def tree(kind, x, y, look=1.6, h=None):
        """A tree on the flattest spot nearby. h: its height, where it must not grow into a view."""
        at = min(((np.ptp([on(x + u + a * .4, y + v + b * .4) for a in (-1, 0, 1) for b in (-1, 0, 1)]) + .10 * math.hypot(u, v), x + u, y + v) for u in np.arange(-look, look + .1, .4) for v in np.arange(-look, look + .1, .4)))
        if at[0] > .7: print(f'no level ground for the {kind} at {x}, {y}'); return
        k.spot('tree_' + kind, at[1], at[2], on(at[1], at[2]) - .08, (x * 37) % 360)
        if h: k.meta['spots'][-1]['h'] = h
    if not ONLY or 'west' in ONLY:
        for kind, x, y, h in (('spruce', -16.6, 8.2, 4.6), ('spruce', -17.0, 6.4, 3.2), ('spruce', -17.2, -6.8, 5.0), ('spruce', -16.6, -12.6, 3.6)): tree(kind, x, y, 1.2, h)      # low ones at the foot of the wall: the view from the rim stays free
        for x, y in ((-14.6, 6.4), (-14.8, -5.6)):     # two lanterns that somebody lights every evening
            z = on(x, y); k.box(.26, .26, .34, (x, y, z), col='lamp', m='led', b=.03, seg=1, glow=.9); k.box(.36, .36, .10, (x, y, z + .34), col='char', m='metal', b=.02, seg=1, top=(.5, .5)); k.lamp(x - .5, y, z + .7, 8, p=1.4, size=.12, halo=1.2)
    if not ONLY or 'summit' in ONLY:
        for kind, x, y, h in (('pine', 11.4, -6.4, None), ('pine', 8.4, -7.0, 3), ('spruce', 13.8, 2.8, 3.2)): tree(kind, x, y, .8, h)       # none of them behind the letters on the roof of the storefront
    if not ONLY or 'shore' in ONLY:
        for kind, x, y in (('pine', 3.6, 61.4), ('pine', 6.8, 59.8), ('pine', 29.6, 54.2), ('pine', 62.4, 49.6)): tree(kind, x, y)
    wall = []                                          # where rock stands beside the road, the car should not drive into it
    for side in (-1, 1):
        for s in np.arange(1, island.LENGTH - 1, 2.):
            half = float(np.interp(s, island.road_s, island.road[:, 3])); z = road_at(s)[2]
            for out in (.9, 1.6, 2.4):
                x, y, _, t = road_at(s, side * (half + out)); h = top(x, y)
                if h is not None and h > max(z, land(x, y)) + .5: wall.append((x, y, t)); break
    for x, y, t in wall:
        with k.at(x, y, float(land(x, y)), rz=t + 90): k.solid(0, 0, 2.2, .7, h=2.5)
    print(len(wall), 'pieces of wall beside the road')
if '--all' not in sys.argv: peel(k, land)
k.save()
