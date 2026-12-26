"""The campfire: a cove under the cliff of the summit that nobody sees from the road. A fire, five seats that do not match, the open sea."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from place import *
import parts as P
K = Place('campfire'); FX, FY = -121.6, 53.0; B = '#e9dfca'; Z = 1.72
def lie(x, y): return max(ground(x, y), Z if math.hypot(x - CX, y - CY) < 3.5 else -9)
CX, CY = -120.5, 53.0
# a flat place in the sand, held by a driftwood trunk and stones on the side of the sea
K.cyl(3.5, .5, at=(CX, CY, Z - .5), col='sand', n=20, b=0)
for i in range(9): a = math.radians(118 + i * 15.5); K.rock(.34 + .1 * (i % 3), at=(CX + math.cos(a) * 3.6, CY + math.sin(a) * 3.6, Z - .3), k=(1.2, 1, .8), col='stone2' if i % 2 else 'stone', n=10, b=0, seed=i + 40)
def boulder(k, x, y, z, h, r, col='slate', seed=1, lean=0, n=20):
    """A rock with a blunt top: the hull around points on a column that gets thinner. z is its foot."""
    q = random.Random(seed); bm = bmesh.new(); turn = q.uniform(0, 6)
    for i in range(n):
        u = (i + .5) / n; a = turn + i * 2.39996; d = r * (1.12 - .22 * u - .42 * u ** 4) * q.uniform(.86, 1.12); bm.verts.new((x + math.cos(a) * d + lean * u, y + math.sin(a) * d * .85, z + h * min(1, u * 1.04 + q.uniform(-.03, .03))))
    for i in range(7): a = turn + i * .9; d = r * q.uniform(1.0, 1.2); bm.verts.new((x + math.cos(a) * d, y + math.sin(a) * d * .85, z))
    for i in range(3): bm.verts.new((x + lean + math.cos(turn + i * 2.1) * r * .42, y + math.sin(turn + i * 2.1) * r * .4, z + h * (1 + .03 * i)))
    bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(10), verts=bm.verts, edges=bm.edges)
    return k.add(k.object(bm, 0, 0, 0), col, m='stone', j=.03)
def crag(x, y, z, h, r, seed, col='slate', lean=0):
    """One tall rock and two that lean on it."""
    q = random.Random(seed); boulder(K, x, y, z, h, r, col, seed, lean); a = q.uniform(0, 6.28); K.solid(x, y, r * 1.25, h=h, z=z)
    for i in range(2): boulder(K, x + math.cos(a + i * 2.2) * r * .85, y + math.sin(a + i * 2.2) * r * .8, z, h * (.62 - .22 * i), r * (.75 - .12 * i), col, seed + 7 + i, 0, 15)
def chair(k, tint='blue'):
    """A low chair of the same pale boards, painted underneath, as the wooden car. It looks toward -y."""
    for s in (1, -1): k.box(.11, .9, .09, at=(s * .37, .02, .54), col=B, b=0); k.box(.09, .11, .56, at=(s * .37, -.34, 0), col=tint, b=0); k.box(.09, .76, .11, at=(s * .37, .12, .2), rot=(-14, 0, 0), col=tint, b=0)
    for i in range(3): k.box(.72, .24, .06, at=(0, -.26 + i * .26, .36 - i * .06), rot=(-14, 0, 0), col=B, b=0)
    for i in range(4): k.box(.17, .06, .98 - .08 * abs(i - 1.5), at=(-.285 + i * .19, .36, .24), rot=(-20, 0, 0), col=B, b=0)
    k.box(.7, .08, .1, at=(0, .52, .7), rot=(-20, 0, 0), col=tint, b=0)
def mug(k, x, y, z, col): k.cyl(.085, .17, at=(x, y, z), col=col, n=10, b=0); k.box(.03, .09, .1, at=(x, y - .11, z + .035), col=col, b=0)
# the fire: a ring of stones, five logs, three flames that flicker, sparks. Smoke and flames of the paint engine start at the two spots
with K.at(FX, FY, Z):
    for i in range(10): a = i * math.tau / 10; K.rock(.29 + .05 * (i % 3), at=(math.cos(a) * 1.0, math.sin(a) * 1.0, .07), k=(1, 1, .8), col='stone' if i % 2 else 'slate', n=9, b=0, seed=i)
    K.cyl(.82, .06, col='char', n=10, b=0); K.solid(0, 0, 2.2, h=1)
    for i in range(5): a = i * math.tau / 5 + .3; K.tube([(math.cos(a) * .78, math.sin(a) * .78, .1), (math.cos(a) * .05, math.sin(a) * .05, .86)], .1, col='bark', n=6, round=False)
    for n, (dx, dy, h, r, c) in enumerate(((0, 0, 1.6, .4, 'lamp'), (.12, .3, 1.05, .28, 'candle'), (.05, -.3, 1.2, .27, 'orange'))):
        with K.part(f'flame{n}', dx, dy, .22): K.lathe([(r * .6, 0), (r, h * .22), (r * .62, h * .55), (r * .2, h * .82), (0, h)], col=c, n=8, m='led', glow=.6)
        K.act(f'flame{n}', 'keys', loop=1.1 + .27 * n, keys=[{'t': 0, 'k': 1, 'rz': 0}, {'t': .3, 'k': 1.16, 'rz': 25}, {'t': .62, 'k': .86, 'rz': -10}, {'t': 1.1 + .27 * n, 'k': 1, 'rz': 0}])
    K.lamp(0, 0, .9, r=12, p=1.8, size=.4, halo=1.6, color='candle'); K.spot('fire', 0, 0, .1); K.spot('smoke-fire', 0, 0, 1.5)
    with K.part('sparks', 0, 0, 1):
        for i in range(7): K.box(.06, .06, .06, at=(.4 * math.sin(i * 2.4), .4 * math.cos(i * 2.4), i * .3), col='lamp', b=0, glow=1, m='led')
    K.act('sparks', 'keys', loop=3.2, keys=[{'t': 0, 'at': (0, 0, -.6), 'k': .5, 'rz': 0}, {'t': 2.9, 'at': (.5, .3, 2.0), 'k': 1, 'rz': 130}, {'t': 3.0, 'show': 1}, {'t': 3.05, 'show': 0}, {'t': 3.2, 'at': (.5, .3, 2.0), 'k': 1, 'rz': 130}])
    # what one sees of it from the pass and from home: pale strokes one above the other, from 11 to 33 m, never in the picture on the beach. Not before the mountains are done: it is the only thing that calls
    with K.part('smoke', 0, 0, 10):
        way = [(0, 0, 0), (.3, .1, 3), (-.1, .3, 6), (.2, .3, 9), (.9, .5, 12), (1.9, .8, 15), (3.1, 1.2, 18), (4.6, 1.6, 20.6), (6.2, 1.8, 22.8)]
        for i, (p, q) in enumerate(zip(way, way[1:])):
            r = .10 + .035 * i; l = math.dist(p, q)
            K.lathe([(0, 0), (r * .8, l * .1), (r, l * .4), (r * .9, l * .75), (0, l * .93)], at=p, rot=(0, math.degrees(math.atan2(q[0] - p[0], q[2] - p[2])), 0), col='snow', n=5, m='led', smooth=180)
    K.act('smoke', 'keys', when=672, keys=[{'t': 0, 'show': 0, 'k': .05}, {'t': .4, 'show': 1, 'k': .1}, {'t': 9, 'k': 1}])
# five seats that do not match, all of them turned to the fire. Between them, on the side of the land, the way in stays open: one looks through it at the fire and the sea
def seat(x, y): return K.at(FX + x, FY + y, lie(FX + x, FY + y) + .0, math.degrees(math.atan2(-y, -x)) + 90)
with seat(1.25, 2.1): chair(K); K.solid(0, 0, .9, h=1.2)
with seat(1.0, -2.25): chair(K, 'teal'); K.solid(0, 0, .9, h=1.2); mug(K, .37, -.2, .585, 'white')
with seat(-1.15, -2.15): K.cyl(.27, 1.9, at=(-.95, 0, .26), rot=(0, 90, 0), col='driftwood', n=9, b=0); K.solid(0, 0, 1.9, .6, h=.6); mug(K, .5, 0, .52, 'mustard')
with seat(-.75, 2.35):                                             # a crate from the harbor
    K.box(.86, .6, .5, at=(0, 0, 0), col='ochre', m='boards', b=0); K.solid(0, 0, .9, h=.6)
    for z in (.04, .38): K.box(.92, .66, .1, at=(0, 0, z), col='oak', b=0)
    mug(K, -.2, 0, .5, 'navy')
with seat(-2.35, .5):                                              # a camping stool, red
    for s in (1, -1):
        for t in (1, -1): K.tube([(s * .27, t * .24, .02), (-s * .27, t * .24, .5)], .03, col='pine', n=5)
    K.box(.62, .56, .07, at=(0, 0, .5), col='red', b=0); K.solid(0, 0, .7, h=.6)
# a flat stone near the fire: a sheet of graph paper under a pebble, and two more mugs
with K.at(FX + 1.75, FY - .55, Z, 14):
    K.cyl(.5, .24, col='stone', n=9, b=0, m='stone'); K.box(.48, .38, .02, at=(-.04, .08, .24), rot=(0, 0, 12), col='paper', b=0); K.rock(.07, at=(.1, .2, .28), col='slate', n=8, b=0)
    mug(K, .1, -.3, .24, 'rose')
# split wood at the foot of the cliff, driftwood along the water
with K.at(-112.9, 58.4, 2.0, 80):
    K.solid(0, .2, 2.4, .7, h=1.2)
    for j in range(5):
        for i in range(9 - j % 2): K.cyl(.12, .55, at=(-1.05 + i * .25 + (j % 2) * .12, .25, .13 + j * .21), rot=(90, 0, 0), col='#e6bd84' if (i + j) % 3 else 'bark', n=6, b=0)
for x, y, l, t in ((-123.4, 56.6, 4.2, 64), (-122.4, 46.6, 3.2, 100), (-119.6, 60.4, 2.4, 30)):
    with K.at(x, y, max(ground(x, y), .1), t): K.tube([(-l / 2, 0, .1), (0, .18, .22), (l / 2, -.1, .16)], .15, col='driftwood', n=6)
# the rocks that close the cove: one narrows the way in, others stand in the water at both ends
crag(-109.7, 62.6, 0, 13, 2.8, 3); crag(-118.6, 64.6, -1.6, 7.6, 2.0, 5, 'stone2'); crag(-122.4, 62.6, -2, 4.6, 1.5, 6)
crag(-119.4, 40.4, -.5, 8.6, 2.5, 9); crag(-124.4, 38.0, -2.2, 6.4, 1.9, 11, 'stone2'); crag(-128.6, 34.4, -3.4, 8.2, 1.7, 13); crag(-129.4, 61.5, -3, 4.8, 1.2, 15, 'stone2')
for i, (x, y, r) in enumerate(((-124.4, 51.4, .5), (-124.9, 54.8, .7), (-123.8, 48.2, .45), (-125.6, 45.2, .8), (-121.4, 58.9, .5), (-113.6, 58.4, .6))): K.rock(r, at=(x, y, max(ground(x, y), -.2)), k=(1.2, 1, .7), col='stone2', n=10, b=0, seed=i + 3)
for x, y, k in ((-108.4, 63.5, .9), (-106.8, 66.4, .8), (-117.6, 41.6, .7), (-113.4, 35.4, .8), (-109.4, 60.2, .7)): K.tree("pine", x, y, k, z=ground(x, y) - .9)
# the way there: grass and stones along the sand track, pines that hide its beginning from the road
for x, y in ((-86, 103.5), (-88.5, 102.6), (-91.5, 101.2), (-94.5, 99.6), (-84, 98.2), (-87.5, 95.6), (-91.5, 94)): K.tree('pine', x, y, .95)
for x, y in ((-109.8, 84), (-108.6, 78), (-107.6, 72.5), (-118.6, 76), (-116.8, 88)): K.tree('bush', x, y, .8)
K.save()
