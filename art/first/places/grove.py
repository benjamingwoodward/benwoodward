"""The woods of the island: every tree and bush that belongs to no place.

    python places/grove.py

There are no shapes here, only spots. What a tree_spruce looks like is painted in the browser, see src/world/look/trees.

It is composed like a landscape painting: dark masses behind what should glow, a leader with smaller companions instead
of even rows, gaps where the sea or the town should be seen, and single trees where the road bends. For every plant two
things are checked: that it has room to stand, and that it hides nothing the road was built to show.
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0] + '/places')
from collections import Counter
from stone import *
from island import from_road, from_shore, ground, inside_box, lanes, plots, road, road_at, road_s, stream

k = Kit('grove')
OTHERS, rock = Neighbors(skip=('grove', 'rock', 'isles', 'test', 'animals', 'props', 'defender', 'ground-mesh', 'island')), Heights()

TREES = dict(spruce=7.6, pine=8, birch=6.8, bare=6.4, oak=5.8)                       # what the car can hit, and how tall it is if nobody says
BUSHES = dict(juniper=1.7, sapling=1.3, bush=1.5, rose=1.1, thicket=1.4, grass=.8, parsley=.9, lupin=.8, fireweed=1.1, reeds=1.6, fern=.5, heather=.32, stalks=.8)
CROWN = dict(spruce=.15, pine=.26, birch=.25, bare=.25, oak=.42, juniper=.35, sapling=.3, bush=.5, rose=.6, thicket=.5, fern=.8, heather=1.4)        # half its width as a share of its height, .35 for all others

# Where the camera hangs when the car is 0, 10, 20 ... meters from the start: x, y, height. Measured with src/world/chase.js.
EYES = np.array([(-7, -51, 5), (3, -52, 5), (13, -54, 5), (24, -54, 6), (37, -53, 6), (44, -46, 6), (49, -37, 6), (60, -29, 6), (62, -19, 6), (64, -9, 6), (64, 2, 7), (63, 13, 7), (59, 23, 7), (52, 32, 8), (44, 38, 8), (34, 43, 8), (25, 48, 8), (15, 50, 8), (4, 51, 8),
                 (-6, 50, 8), (-17, 50, 8), (-27, 45, 8), (-37, 41, 7), (-47, 37, 7), (-56, 31, 7), (-62, 23, 8), (-65, 12, 8), (-67, 0, 7), (-65, -13, 7), (-58, -23, 7), (-47, -25, 6), (-36, -22, 5), (-27, -17, 6), (-22, -7, 8), (-21, 3, 10), (-21, 13, 12), (-14, 19, 13), (-5, 21, 14),
                 (6, 25, 15), (18, 22, 15), (22, 13, 16), (22, 4, 16), (21, -6, 18), (14, -14, 19), (4, -17, 20), (-12, -14, 22), (-16, 0, 22)], float)
def eyes(a, b, step=4): s = np.arange(a, b + 1, step); return np.stack([np.interp(s, np.arange(len(EYES)) * 10, EYES[:, i]) for i in range(3)], 1)
PATH = eyes(0, 460, 1)

# What must stay visible, and between which road meters. at, w, d and rz are a box in the plan, h is the height from which on it counts.
box = lambda x, y, w, d, h, rz=0: dict(at=(x, y), w=w, d=d, h=h, rz=rz)
SIGHTS = [(22, 50, PLACES['child']), (62, 92, PLACES['shed']), (96, 122, PLACES['shop']), (128, 176, PLACES['hack']), (130, 172, box(-4, 53.5, 3, 5, 6)), (192, 218, PLACES['forest']), (186, 204, box(-32, 45.5, 7, 4, 3)),
          (232, 284, box(-38, 0, 6, 36, 3)), (228, 284, PLACES['church']), (236, 282, box(10.5, 7.5, 4, 4, 18)), (284, 306, PLACES['market']), (350, 376, PLACES['spring']), (384, 420, PLACES['redo']), (448, 456, box(10.5, 7.5, 4, 4, 17)),
          (440, 452, box(-28, 0, 16, 34, 9)), (436, 458, box(73, 171, 72, 26, 0, -24))]         # from the last bend: the roofs of the town, and the sea where next.py draws the next island

def corners(p): a = math.radians(p.get('rz', 0)); return np.array([(p['at'][0] + u * p['w'] / 2 * math.cos(a) - v * p['d'] / 2 * math.sin(a), p['at'][1] + u * p['w'] / 2 * math.sin(a) + v * p['d'] / 2 * math.cos(a)) for u in (-1, 1) for v in (-1, 1)])
SIGHTS = [(eyes(a, b), corners(p), p['h']) for a, b, p in SIGHTS]
def turned(a): return (a + math.pi) % (2 * math.pi) - math.pi
def hides(x, y, r, top):
    """True if a plant stands between the driver's eye and one of these, and reaches above the line of sight."""
    for E, C, h in SIGHTS:
        way = lambda p: np.arctan2(p[1] - E[:, 1], p[0] - E[:, 0]); middle = way(C.mean(0)); sides = np.stack([turned(way(c) - middle) for c in C]); far = np.hypot(C[:, :1] - E[:, 0], C[:, 1:] - E[:, 1]).min(0)
        d = np.hypot(x - E[:, 0], y - E[:, 1]); off, wide = turned(way((x, y)) - middle), r / d; line = E[:, 2] + (h - E[:, 2]) * d / far
        if ((off + wide > sides.min(0)) & (off - wide < sides.max(0)) & (d < far - 1) & (top > line)).any(): return True
    return False

def foot(x, y): z, r = ground(x, y), rock(x, y); return z if r is None or r < z else r - .08

STANDING, SUNK = [], []                                # all plants so far: x, y, half its width, is it a tree. SUNK: trees of other places that the rock has swallowed
for f in sorted(os.listdir(BUILD)):
    if f.endswith('.json') and f not in ('grove.json', 'isles.json', 'test.json'):
        for q in json.load(open(os.path.join(BUILD, f)))['spots']:
            kind = q['id'].partition('_')[2]
            if not q['id'].startswith('tree_') or kind not in TREES: continue
            (x, y, z), h = q['at'], q.get('h', TREES[kind])
            if q['node'] == 'static' and foot(x, y) - z > h / 3: SUNK.append(q['at'])
            else: STANDING.append((x, y, CROWN[kind] * h, True))
POND = (-4.0, -38.3, 4.35, 2.5)                                                          # its middle and half its length and width. valley.py digs it, island.py does not know it as a shore
OPEN = [(-13, 17, -47, -31, 0), (-16, 2, -58, -43, 4)]                                # the lawn with the pond, see valley.py: x from, to, y from, to, and how tall a tree may be
PADS = [*PLACES.values(), *(p for plot in plots().values() for p in plot.get('pads', []))]
RUN = [p for p in plots()['valley']['pads'] if p['w'] > 3.5] + [box(8, -32.5, 13, 3.7, 0)]        # the soapbox track and its ramp: racers and their flags need air on both sides
WALL = np.array([road_at(s, side)[:2] for a, b in ((417, 425), (437, 449)) for s in range(a, b + 1) for side in (3, 4.2, 5.5)])        # behind the low wall on the hill everything stays low: on a phone the camera looks across it at the car
WATER = [(stream[:, :2], stream[:, 3] + .8)] + [(line[:, :2], line[:, 3] + 1.6) for line, _ in lanes.values()]

def misfit(kind, x, y, h):
    """Why a plant cannot stand there, or None."""
    r, tree, wet = CROWN.get(kind, .35) * h, kind in TREES, kind == 'reeds'
    if wet: edge = min(abs(from_shore(x, y)) / .7, abs(math.hypot((x - POND[0]) / POND[2], (y - POND[1]) / POND[3]) - 1) / .14)
    if max(abs(x), abs(y)) > 78 or (edge > 1 if wet else from_shore(x, y) < (1.5 + r * .3 if tree else .6)): return 'shore'
    if tree and any(a < x < b and c < y < d and h > top for a, b, c, d, top in OPEN): return 'lawn'
    if from_road(x, y) < 1.6 + r * (.7 if tree else .3): return 'road'
    if any((np.hypot(P[:, 0] - x, P[:, 1] - y) - w).min() < 0 for P, w in WATER): return 'lane or stream'
    if any(inside_box(x, y, p) < .3 + r * .3 for p in PADS): return 'place'
    if any(inside_box(x, y, p) < (1.6 + r * .5 if tree else .8) for p in RUN): return 'soapbox track'
    if h > .6 and (np.hypot(WALL[:, 0] - x, WALL[:, 1] - y) < .7 + r).any(): return 'low wall'
    if any(math.hypot(x - a, y - b) < (max(1.2, (r + c) * .45) if tree and other else .5 if tree or other else (r + c) * .5) for a, b, c, other in STANDING): return 'another plant'
    z = foot(x, y); near, wide = ([foot(x + math.cos(a) * d, y + math.sin(a) * d) - z for a in np.arange(8) * math.pi / 4] for d in (.4, r * .7))
    if max(map(abs, near)) > (.9 if tree else .5) or tree and max(wide) > h * .4: return 'cliff'
    P = OTHERS.P[OTHERS.near(x, y, max(r, .7))]; d, up = np.hypot(P[:, 0] - x, P[:, 1] - y), P[:, 2] - z
    if ((d < (.6 if tree else .3 + r * .5)) & (up < 2.4)).any() or tree and ((d < r * .8) & (up > h * .3) & (up < h)).any(): return 'thing'
    if tree and ((np.hypot(PATH[:, 0] - x, PATH[:, 1] - y) < r + 1.4) & (z + h > PATH[:, 2] - 1)).any(): return 'camera'
    return 'view' if hides(x, y, r, z + h) else None

placed, refused = Counter(), Counter()
def put(kind, x, y, h, **more):
    k.meta['spots'].append(dict(id=('tree_' if kind in TREES else 'bush_') + kind, node='static', at=[round(float(v), 3) for v in (x, y, foot(x, y))], f=[0, 1, 0], h=round(float(h), 2), **more)); STANDING.append((x, y, CROWN.get(kind, .35) * h, kind in TREES)); placed[kind] += 1

def alone(kind, x, y, h=None, **more):
    """One plant exactly here."""
    h = h or {**TREES, **BUSHES}[kind]; why = misfit(kind, x, y, h)
    if why: print(f'  no {kind} at {x}, {y}: {why}'); refused[kind] += 1
    else: put(kind, x, y, h, **more)

def group(kind, x, y, heights, wide=3., deep=2., turn=0, **more):
    """The first tree near x, y, the others around it: close enough that the crowns make one shape, never evenly. A height can also be (kind, height)."""
    dice, mine, a = np.random.default_rng([int(x * 10) + 999, int(y * 10) + 999]), [], math.radians(turn)
    for i, item in enumerate(heights):
        what, h = item if isinstance(item, tuple) else (kind, item); best, why = None, Counter()
        for _ in range(90):
            u, v = dice.normal(size=2) * (.25 if i == 0 else .62); px, py = x + u * wide * math.cos(a) - v * deep * math.sin(a), y + u * wide * math.sin(a) + v * deep * math.cos(a); no = misfit(what, px, py, h)
            if no: why[no] += 1; continue
            gap = min((math.hypot(px - q[0], py - q[1]) / (.8 + CROWN[what] * h + q[2]) for q in mine), default=1); score = abs(gap - 1) + dice.random() * .5
            if best is None or score < best[0]: best = score, px, py
        if best: put(what, *best[1:], h, **more); mine.append((*best[1:], CROWN[what] * h))
        else: print(f'  no room for {what} {h} of the group at {x}, {y}: {dict(why.most_common(3))}'); refused[what] += 1

def patch(kind, x, y, many, wide=1.6, deep=1., turn=0, h=None, **more):
    """Small plants that grow together, dense in the middle and thin at the edge."""
    dice, a, left, why = np.random.default_rng([int(x * 10) + 999, int(y * 10) + 999, many]), math.radians(turn), many, Counter()
    for _ in range(many * 14):
        u, v = dice.normal(size=2) * .6; px, py, high = x + u * wide * math.cos(a) - v * deep * math.sin(a), y + u * wide * math.sin(a) + v * deep * math.cos(a), (h or BUSHES[kind]) * dice.uniform(.75, 1.25)
        no = left and misfit(kind, px, py, high)
        if no: why[no] += 1
        elif left: put(kind, px, py, high, **more); left -= 1
    if left: print(f'  {left} of {many} {kind} find no room at {x:.1f}, {y:.1f}: {dict(why.most_common(3))}'); refused[kind] += left

def verge(kind, s, away, many, long=2.4, **more):
    """The same along the road: `away` meters from its edge, to the driver's right, or to the left if negative."""
    x, y, _, turn = road_at(s, math.copysign(abs(away) + float(np.interp(s, road_s, road[:, 3])), away)); patch(kind, x, y, many, long, .7, turn + 90, **more)


# ---------- spring: the lawn with the pond and the orchard belong to valley.py and stay open, the woods stand behind them ----------
group('pine', -3.5, -25.5, [7.8, 6.6, 5.2], 4, 1.5)
group('spruce', 6.5, -27.6, [6.0, 5.2, 4.0], 3, .9)                                    # behind the pale ramp of the soapbox track
group('spruce', 22.4, -27.4, [8.8, 7.4, 5.6, ('birch', 6.2)], 2.6, 1.6)                 # the blossoms stand in front of these
group('pine', 38.6, -61.0, [8.8, 7.4, 5.8, 3.6], 3.6, 1.8, 20)                        # the headland where the road leaves the beach
group('pine', 50.6, -54.0, [5.8, 4.6], 1.6, 1.6)
group('birch', 29.6, -56.8, [6.4, 5.2], 1.8, 1.4)                                       # white stems before the sea
alone('birch', 52.6, -46.4, 5.8)
group('birch', -10.6, -55.0, [3.9, 3.4, 2.9], 2.6, 1.8, -30)                            # young ones, so that the start keeps its view of the town
group('spruce', 40.6, -20.6, [9.8, 8.4, 7.0, 5.4, ('birch', 5.6)], 3, 1.7)            # behind the large sheet of paper

# ---------- summer: round dark crowns behind the workshop and the shop, the sea on the other side ----------
group('oak', 33.6, -3.4, [8.0, 6.8, 5.2, ('spruce', 9.4)], 2.6, 3.2)
group('spruce', 37.8, -7.4, [8.0, 6.4, ('birch', 5.8)], 1.4, 2)
group('spruce', 32.4, 5.0, [8.8, 7.6, 6.4, 4.4], 1.6, 2.6)                             # below the eyes of who drives by on the hill
group('oak', 35.6, 9.6, [6.4, 5.0], 1.6, 2)
group('spruce', 31.6, 18.4, [10.4, 9.0, 7.2, 5.2], 2, 3)
group('oak', 30.6, 25.6, [7.4, 6.0, ('birch', 7.0)], 2.2, 2.2)
alone('oak', 57.4, 38.4, 8.8, n=0)                                                     # the landmark at the bend
group('birch', 61.4, 40.6, [6.6, 5.2], 2, 1.6)
group('pine', 66.2, 46.2, [6.2, 4.6, 3.4], 1.8, 2.2)
group('pine', 64.6, 30.0, [6.4, 5.0, 3.6], 1.8, 2.4)
group('birch', 62.6, -31.6, [6.6, 5.4], 1.2, 1.4)                                       # and once more where the road turns north
group('pine', 68.6, -24.0, [5.6, 4.0], 1.2, 1.8)
group('pine', 67.6, 10.6, [4.6, 3.4], .8, 1.8)

# ---------- autumn: gold on both sides, a red maple here and there, spruces so that the gold has something to shine against ----------
group('birch', 48.4, 40.8, [7.6, 6.2, 4.6], 2.4, 1.8, -45)
group('birch', 40.4, 46.0, [8.0, 6.8, 5.6, 4.2, ('oak', 6.0)], 3.4, 1.8, -30)
group('birch', 25.6, 53.4, [7.6, 6.6, ('spruce', 6.0)], 2.8, 2)
group('spruce', 33.0, 52.4, [7.0, 5.4, ('birch', 6.4), 3.6], 2.4, 1.6, -15)
group('oak', 10.6, 57.4, [5.8, 4.6], 1.8, 1.8)
group('pine', 1.6, 60.4, [7.4, 6.0, 4.2], 2.6, 1.2)                                     # the northern headland, a dark sign against the evening sky
group('birch', -10.6, 53.6, [7.6, 6.4, ('oak', 5.2), ('spruce', 8.4)], 2.4, 2)
group('birch', -12.4, 38.6, [6.8, 5.6], 1.4, 1.4)
group('birch', 32.4, 28.6, [8.2, 6.8, 5.4], 3.4, 2.4)
group('spruce', 26.4, 26.2, [7.2, 5.6], 2, 1.5)

# ---------- winter: a deep wood on both sides of the road, tall and low, slim and wide ----------
group('spruce', -27.0, 52.0, [11.0, 9.2, 8.0, ('bare', 6.4), 6.2, 3.6], 3.6, 1.6, 10)
group('spruce', -16.0, 53.2, [9.8, 7.4, 5.4], 1.8, 1.8)
group('spruce', -46.6, 47.0, [11.4, 8.8, 7.0, ('bare', 5.6), 4.6, 2.8], 2.8, 1.8, 25)
group('spruce', -36.6, 50.6, [6.8, 4.6, 2.8], 2.2, 1.2, 15)
alone('bare', -43.0, 43.0, 4.4, n=5)                                                   # a rowan: red berries before the dark of the wood
group('spruce', -12.8, 33.4, [9.2, 7.6, 5.8, 3.6], 2, 2)                              # the first dark ones, behind the last gold
group('spruce', -61.4, 31.6, [11.4, 7.6, 5.2, 3.0], 1.6, 2.4, -30)                     # the tall one is the last before the river opens
group('spruce', -29.0, 25.6, [8.2, 6.8, 5.0], 5, .8)                              # above the camp, and behind the white church
group('pine', -20.8, 29.6, [8.4, 6.6, 5.0], 2.4, 2)
group('spruce', -65.6, 24.6, [8.8, 6.2, 3.6], 1.2, 1.6)
group('spruce', -65.6, -36.0, [7.6, 5.4], 1.2, 1.8)

# ---------- behind the town: spruces on the rocks, so that the colored houses glow. Low where the lighthouse is seen from across the river ----------
group('spruce', -14.4, -18.4, [9.4, 8.2, 7.2, 5.8, 4.2], 1.6, 2.4)
group('spruce', -13.6, -23.4, [10.0, 8.6, 7.0, 4.8], 1.8, 2.6)
group('spruce', -15.6, -36.0, [9.0, 7.6, 5.6], 1.2, 1.8)
group('spruce', -33.4, -37.6, [9.8, 8.0, 6.4, 4.0], 2, 2.2, -45)

# ---------- the hill: only what stays below the road, so that the sea is seen from everywhere ----------
alone('pine', 28.9, 9.4, 4.4, n=1, turn=2.2)                                             # bent by the wind, on the edge of the rock above the workshop
group('spruce', 21.6, 25.6, [5.6, 4.4, 3.2], 2, 1.4)
group('pine', 30.0, -22.4, [6.0, 4.6], 2, 1.4)

# ---------- what grows below ----------
for s, away, many in ((3, -2.6, 4), (18, 2.8, 5), (28, 2.6, 4), (39, 2.6, 5), (49, 2.4, 4), (58, -2.6, 4)): verge('parsley', s, away, many)
for s, away, many in ((24, -3, 3), (45, 3, 4), (63, 2.6, 4), (74, 2.6, 5), (88, 2.6, 4), (99, 2.8, 4), (111, 2.6, 4)): verge('lupin', s, away, many)
for s, away, many in ((69, 2.8, 4), (81, 2.8, 3), (94, 2.6, 4), (105, 2.6, 3), (117, 2.8, 4), (137, 2.6, 3)): verge('fireweed', s, away, many)
for s, away, many in ((4, -2.6, 3), (34, 2.6, 3), (67, -2.6, 3), (91, 2.8, 3), (122, 2.6, 3), (141, 2.6, 3), (158, 2.6, 3), (179, 2.6, 3)): verge('grass', s, away, many)
for s, away, many in ((131, 2.8, 4), (134, -2.8, 3), (147, 3, 4), (154, 2.6, 3), (165, 3, 3), (174, 2.8, 4), (186, 3, 3)): verge('fern', s, away, many)
for s, away, many in ((129, -2.6, 1), (145, 2.8, 1), (162, 3, 1), (183, 2.8, 1), (187, -3, 1)): verge('bush', s, away, many)
for s, away, many in ((187, 2.8, 3), (193, 3, 4), (212, 2.6, 3), (237, 2.8, 4), (242, 2.6, 4), (277, 2.4, 3), (282, 2.4, 3), (241, -2.6, 3), (248, -2.4, 2), (257, -2.4, 3), (263, -2.4, 4), (272, -2.2, 2)): verge('stalks', s, away, many)
for s, away, many in ((190, 3.4, 1), (213, 3.4, 1), (239, 3.4, 2), (280, 3, 2)): verge('thicket', s, away, many)
for s, away, many in ((189, 4, 2), (195, 4, 2), (211, 4, 2), (236, 4, 2), (243, 4, 1)): verge('sapling', s, away, many)
for s, away, many in ((349, -2.6, 2), (354, -2.6, 2)): verge('thicket', s, away, many, season='thaw')
for s, away, many in ((361, 2.4, 2), (369, 2.6, 2), (376, 2.4, 2)): verge('grass', s, away, many, season='thaw')
for s, away, many in ((381, -2.4, 3), (385, 2.4, 3), (388, -2.4, 4), (404, -2.4, 3), (424, -2.4, 4), (429, -2.4, 3), (434, -2.4, 3)): verge('heather', s, away, many)
for s, away, many in ((384, -3, 1), (391, -3, 2), (427, -3, 2)): verge('juniper', s, away, many, h=1.2)
verge('stalks', 448, 2.2, 2, h=.46)
for x, y, many in ((32, -58, 2), (45.5, -56, 2), (54.5, -45, 2), (66, -31, 2), (70, -8, 2), (69, 14, 2)): patch('rose', x, y, many)
for x, y, many in ((57, -44.6, 4), (47.6, -59.2, 3), (68.4, 29.6, 3), (-54.6, -29, 3), (-40.4, -29, 3)): patch('reeds', x, y, many, 2, 2)
for x, y, kind, many in ((16.6, -38.6, 'lupin', 3), (22.2, -36.8, 'parsley', 3), (25.2, -35.4, 'lupin', 3), (35, 9, 'juniper', 1), (35, -18, 'fern', 2), (28, 51, 'heather', 3), (41, 46, 'fern', 2), (57, 44, 'juniper', 2), (5, 57, 'heather', 4), (44, -50, 'juniper', 2), (50, -47, 'juniper', 1),
                         (-14, 53, 'sapling', 2), (-16, -25, 'sapling', 2), (-22, 24, 'juniper', 1), (-46, 44, 'sapling', 2), (-52, 45, 'sapling', 2), (66.6, 34, 'juniper', 2), (-23, 49, 'sapling', 2)): patch(kind, x, y, many)      # at the feet of the boulders, and in the grass of the orchard
for at in SUNK: k.meta['spots'].append(dict(id='sunk', node='static', at=at, f=[0, 1, 0]))      # planting.js leaves these out
k.save(); print('stand', sum(placed.values()), dict(placed), '\nrefused', dict(refused), '\nsunk', len(SUNK))
