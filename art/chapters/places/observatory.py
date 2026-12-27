"""Chapter X: the pass without lamps, the cabin, the dome, the two cars, the lights of the whole way, and the bridge that is only begun."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import blocks
from place import *
import parts as P
K = Place('observatory'); q = random.Random(10)
road = lambda s, side=0: road_at(s, side)
half = lambda s: float(island.road[min(int(s / LENGTH * (len(island.road) - 1)), len(island.road) - 1)][3])
turned = lambda a: (math.cos(math.radians(a)), math.sin(math.radians(a)))

# ---------------------------------------------------------------- the pass: a gate of two rocks, a low wall toward the sea, one tree
def crag(x, y, z, w, d, h, lean=(0, 0), rz=0, top=.3, col='stone', seed=1, n=6, layers=4):
    """A standing rock with broken faces: the hull of a few uneven rings."""
    import bmesh
    r = random.Random(seed); bm = bmesh.new()
    for i in range(layers + 1):
        t = i / layers; k = (1 - t) + top * t + (.10 if 0 < i < layers else 0) * r.uniform(-.6, 1); a0 = r.uniform(0, 6)
        for j in range(n): a = a0 + j / n * 2 * math.pi + r.uniform(-.4, .4); e = r.uniform(.78, 1.06); bm.verts.new((math.cos(a) * w / 2 * k * e + lean[0] * t * h, math.sin(a) * d / 2 * k * e + lean[1] * t * h, h * min(t + (r.uniform(-.09, .07) if i else 0), 1)))
    bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(13), verts=bm.verts, edges=bm.edges)
    o = K.object(bm, .12, 1, 30); put(o, (x, y, z), (0, 0, rz)); K.add(o, col, m='stone')
for side, lean, h, w in ((-5.3, .20, 7.4, 4.2), (5.2, -.24, 6.0, 3.6)):
    x, y, z, t = road(1242, side); inward = (math.cos(math.radians(t)), math.sin(math.radians(t))); crag(x, y, ground(x, y) - 1.2, w, w * .8, h, (inward[0] * lean, inward[1] * lean), 0, .34, 'stone', int(h * 10)); crag(*(lambda p: (p[0], p[1], ground(p[0], p[1]) - 1))(road(1244.6, side * 1.2)), 3.4, 3.0, h * .55, (0, 0), 0, .5, 'stone2', int(h * 10) + 1)
    a, b, *_ = road(1238.8, side * 1.12); K.rock(1.2, (a, b, ground(a, b) + .1), (1.2, 1, .8), seed=int(h * 10)); K.solid(x, y, w * .82, h=8, z=ground(x, y) - 1)

def wall(a, b, side, skip=()):
    """Dry stone, knee high. A piece is missing here and there."""
    s = a; i = 0
    while s < b:
        L = q.uniform(1.5, 2.3); m = s + L / 2; s += L + .05; i += 1
        if any(u <= m <= v for u, v in skip) or q.random() < .06: continue
        x, y, z, t = road(m, side + math.copysign(q.uniform(-.06, .06), side)); g = min(z, ground(x, y))
        with K.at(x, y, g - .5, t): K.box(.62, L, .5 + q.uniform(.30, .44) + max(0, z - g), col='granite' if i % 3 else 'stone', m='stone', b=.09, seg=1, j=.06); K.solid(0, 0, .62, L + .1, h=1.4)
wall(1246, 1297, half(1270) + .75); wall(1308, 1340, half(1330) + .8, skip=((1323.5, 1326),))
for i in range(34):                                                # fallen stones along the foot of the rock
    s = 1246 + i * 2.1 + q.uniform(-.7, .7); x, y, z, t = road(s, -(half(s) + q.uniform(1.0, 2.9))); r = q.uniform(.22, .95) * (1.5 if i % 7 == 3 else 1); K.rock(r, (x, y, ground(x, y) + r * .1), (1, 1.15, .75), seed=i + 40, col=q.choice(['stone', 'stone2', 'granite']), n=11, b=0)
x, y, z, t = road(1287, half(1287) + 2.6)                          # the only tree up here, and the wind has decided its shape
with K.at(x, y, ground(x, y) - .2, 172):                             # it leans out over the sea, away from the road
    K.tube([(0, 0, 0), (.15, .05, .9), (.7, .1, 1.9), (1.5, .1, 2.7), (2.5, .1, 3.2)], .15, col='bark', n=7); K.tube([(.7, .1, 1.9), (1.3, .5, 2.4), (2.1, .8, 2.6)], .08, col='bark', n=6)
    for bx, by, bz, r in ((2.5, .1, 3.45, 1.0), (1.55, -.1, 3.15, .72), (3.5, .2, 3.4, .75), (2.2, .85, 2.85, .62)): K.ball(r, (bx, by, bz), k=(1.35, .95, .36), col='spruce', n=2, m='leaf', j=.05)

# ---------------------------------------------------------------- the peak: slabs that lean on each other, old snow in the gaps
for i, (x, y, z, w, d, h, lean, top, c) in enumerate(((-79.4, 58.8, 40.0, 9.4, 8.2, 15.0, (.03, 0), .17, 'stone'), (-74.8, 60.4, 40.6, 8.0, 6.6, 10.4, (.10, 0), .26, 'granite'), (-83.0, 57.2, 40.6, 6.0, 5.4, 9.4, (.05, 0), .30, 'stone2'), (-70.6, 61.0, 41.0, 6.8, 5.4, 7.4, (.12, 0), .36, 'stone'), (-66.8, 61.4, 40.4, 5.0, 4.4, 5.0, (.1, 0), .45, 'stone2'))):      # they keep 5 m away from the road: the camera behind the car needs that room
    crag(x, y, z, w, d, h, lean, 0, top, c, 31 + i, 8); K.solid(x, y, min(w, d) * .9, h=16, z=z - 2); print('rock', i, 'clear of the road', round(float(from_road(x, y)) - w / 2, 1), 'ground', round(float(ground(x, y)), 1))

# ---------------------------------------------------------------- the cabin. Long, low, black. One side is glass, and behind it stands the shelf
C = (-77.2, 49.9); W, D, H, PITCH = 10.4, 5.2, 2.55, 31; RISE = math.tan(math.radians(PITCH)) * D / 2; FLOOR = .34
with K.at(*C, 43, 9):
    K.box(12.4, 9.4, FLOOR + 1.6, at=(0, -1.7, -1.6), col='concrete', m='plaster', b=.05)                           # one slab of concrete carries everything
    for i in range(11): K.box(12.0, .29, .06, at=(0, -6.15 + i * .32, FLOOR), col='driftwood', m='boards', b=0, j=.05)      # the deck
    with K.at(0, 0, FLOOR):
        K.box(W, D, .06, col='walnut', m='boards', b=0, sub=.8)
        K.box(W, .12, H, at=(0, D / 2 - .06, 0), col='plank', m='boards', b=.02); K.box(W - .3, .06, H, at=(0, D / 2 - .15, 0), col='pine', m='boards', b=0, sub=.7)                                       # back wall
        gab = [(-D / 2, 0), (D / 2, 0), (D / 2, H), (0, H + RISE), (-D / 2, H)]
        with K.at(W / 2 - .06, 0, 0, 90): K.slab(gab, .12, col='plank', m='boards', b=.02); K.box(D - .3, .06, H, at=(0, .09, 0), col='pine', m='boards', b=0, sub=.7)                             # east gable, closed
        with K.at(-W / 2 + .09, 0, 0, 90):                                                                            # west gable: the reading corner has its own tall window
            K.slab([(-D / 2, 0), (-1.25, 0), (-1.25, H + RISE - .77), (0, H + RISE), (-D / 2, H)], .18, col='plank', m='boards', b=.02); K.slab([(D / 2, 0), (1.25, 0), (1.25, H + RISE - .77), (0, H + RISE), (D / 2, H)], .18, col='plank', m='boards', b=.02)
            K.box(2.5, .10, .5, col='plank', m='boards', b=.01); K.box(.07, .10, H + RISE - .9, at=(0, 0, .5), col='graph', b=0); K.box(2.5, .10, .07, at=(0, 0, 2.2), col='graph', b=0)
        K.box(1.5, .18, H, at=(W / 2 - .75, -D / 2 + .09, 0), col='plank', m='boards', b=.02); K.box(W, .22, .24, at=(0, -D / 2 + .11, H - .24), col='graph', m='wood', b=.02)
        for x in (-W / 2 + .09, -3.0, -.85, 1.3, 3.65): K.box(.10, .14, H - .2, at=(x, -D / 2 + .09, 0), col='graph', m='metal', b=.01, seg=1)
        with K.at(0, 0, 0, 90): P.roof(K, D, W, H, PITCH, over=(.62, .55), col='graph', m='metal', th=.14, seams=.62)
        for i in range(5): K.box(.14, D - .3, .16, at=(-4.4 + i * 2.2, 0, H - .1), col='oak', m='wood', b=0)         # beams under the ceiling
        # the shelf: warm light behind the books, so that from the road one sees them as dark strokes
        SX, SW, SY = -1.45, 6.7, D / 2 - .42
        K.box(SW, .03, 2.3, at=(SX, D / 2 - .20, .08), col='lamp', glow=.35)
        for i in range(6): K.box(SW + .1, .36, .05, at=(SX, SY + .04, .06 + i * .44), col='walnut', m='wood', b=0)
        for i in range(6): K.box(.05, .36, 2.28, at=(SX - SW / 2 + i * SW / 5, SY + .04, .06), col='walnut', m='wood', b=0)
        inks = ['terracotta', 'cream', 'duck', 'mustard', 'cream', 'terracotta', 'sage', 'white']            # light, muted, and wide enough to be seen as books
        for row in range(5):
            for bay in range(5):
                x = SX - SW / 2 + bay * SW / 5 + .06; end = x + SW / 5 - .12; stop = end
                if (row, bay) == (3, 3): stop = x + .34                                                              # here is room for what has not been read yet
                while x < stop - .05:
                    w = q.uniform(.10, .19); h = q.uniform(.24, .375); K.box(w, q.uniform(.2, .28), h, at=(x + w / 2, SY + .02, .11 + row * .44), rot=(0, q.choice([0, 0, 0, 0, 3]), 0), col=q.choice(inks), m='cloth', b=0); x += w + .012
        K.lamp(-.4, .7, 2.1, r=6, p=1.3); K.lamp(-3.2, .7, 2.0, r=5, p=1.2); K.lamp(-4.6, .4, 1.7, r=5, p=1.2)            # over the shelf, shining at the spines, and beside the armchair
        # reading corner behind the west window
        with K.at(-3.95, .15, .06, -62):
            K.box(.86, .82, .36, at=(0, 0, .12), col='falu', m='cloth', b=.09); K.box(.86, .2, .62, at=(0, .36, .3), rot=(-10, 0, 0), col='falu', m='cloth', b=.09)
            for s in (1, -1): K.box(.16, .82, .34, at=(s * .44, 0, .26), col='falu2', m='cloth', b=.06)
        K.cyl(.02, 1.7, at=(-4.75, .75, .06), col='char', n=6, b=0); K.cyl(.24, .26, at=(-4.75, .75, 1.62), r2=.14, col='lamp', n=14, b=0, glow=1); K.cyl(.16, .03, at=(-4.75, .75, .06), col='char', n=12, b=0)
        # the desk: above it the sheet drawn as a child, on it the next one
        DX = 3.35; K.panel('photo:drawing', 1.56, 1.17, (DX, D / 2 - .235, 1.86), glow=.22); 
        for a, b, w, h in ((0, .625, 1.72, .06), (0, -.625, 1.72, .06), (.83, 0, .06, 1.3), (-.83, 0, .06, 1.3)): K.box(w, .06, h, at=(DX + a, D / 2 - .22, 1.86 + b), mid=True, col='oak', m='wood', b=0)
        for x in (-.82, .82):
            for y in (1.30, 2.05): K.box(.07, .07, .68 if y < 2 else 1.1, at=(DX + x, y, .06), col='char', m='metal', b=0)
        with K.at(DX, 1.66, .98, rx=24):
            K.box(1.9, 1.0, .05, at=(0, 0, -.05), col='oak', m='wood', b=.01); K.box(1.56, .88, .012, col='paper', b=0, m='sign')
            wash = [(-.36, -.13), (-.24, .13), (-.16, .26), (.06, .33), (.16, .24), (.30, .31), (.47, .24), (.62, .10), (.55, -.08), (.60, -.22), (.38, -.31), (.24, -.20), (.08, -.30), (-.10, -.24), (-.26, -.24)]
            K.mesh([(x, y, .020) for x, y in wash], [tuple(range(len(wash)))[::-1]], col='#86b4d8', smooth=0, keep=True, m='sign')                                      # the next island, still flat: a wash of blue
            def stroke(points, w=.016, z=.038):
                """One line of the pencil on the sheet, as a flat ribbon. Its triangles are in the order in which it is drawn."""
                P_ = [np.array(p, float) for p in points]
                for a, b in zip(P_, P_[1:]):
                    d = b - a; n = np.array([-d[1], d[0]]) / (np.linalg.norm(d) + 1e-9) * w / 2; d = d / (np.linalg.norm(d) + 1e-9) * w * .3
                    K.mesh([(*(a - d + n), z), (*(a - d - n), z), (*(b + d - n), z), (*(b + d + n), z)], [(0, 1, 2, 3)], col='#1f3a86', smooth=0, keep=True, m='sign')
            arc = lambda x, y, r, a, b, n=5: [(x + r * math.cos(math.radians(a + (b - a) * i / n)), y + r * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + 1)]
            with K.part('sketch', 0, 0, 0):
                stroke(wash + wash[:1])                                                                                                                       # the coast
                stroke([(-.18, .02), (-.05, .20), (.02, .12), (.10, .22), (.24, .02)]); stroke([(-.01, .15), (.02, .10), (.05, .15)], .010)                      # two mountains
                for x, y, w in ((.27, -.06, .09), (.40, -.03, .08), (.33, .08, .07)): stroke([(x, y + w * .7), (x, y), (x + w, y), (x + w, y + w * .7), (x + w / 2, y + w * 1.15), (x, y + w * .7), (x + w, y + w * .7)], .010)      # three houses
                stroke([(-.34, -.12), (-.18, -.14), (-.02, -.10), (.10, -.14), (.22, -.10), (.30, -.10)]); stroke([(.50, .04), (.50, .13)], .010); stroke(arc(.50, .17, .045, -90, 270, 8), .010)      # a road, and a tree
                for i in range(5): x, y = .755 - i * .036, -.425 + i * .040; stroke([(x, y), (x - .023, y + .026)], .016)                                       # and the first pieces of a way to it
            K.act('sketch', 'free')
        K.cyl(.055, .13, at=(DX + .82, 2.12, 1.24), col='white', n=10, b=0); K.box(2.36, .24, .07, at=(DX - .23, 2.16, 1.19), col='oak', m='wood', b=0)
        K.box(.07, .07, .62, at=(DX - 1.06, 2.2, 1.24), col='char', b=0); K.cyl(.19, .24, at=(DX - 1.06, 2.12, 1.76), r2=.09, col='lamp', glow=1, n=10, b=0); K.lamp(DX - .8, 1.2, 1.9, r=5, p=1.2); K.lamp(DX + .5, 1.1, 2.2, r=4.5, p=.72)
        with K.at(DX - .44, .80, .06, 180):                                                                  # still drawing: the arm with the pencil is a part of its own, see src/world/places/observatory.js
            f = people.Figure(K, pose='leans', **{**blocks.YOU, 'top': 'sweater', 'trousers': '#46557f'}, hands=((-.34, -.50, .95), (.20, -.44, .87))); f.draw(skip=('right arm',)); f.blob(f.shoulder(1) - (0, 0, .012), f.Rc, .076, .070, .072, f.col, 9, 5); f.flush(); J = [float(v) for v in f.shoulder(-1)]
            with K.part('draws', *J), K.at(*(-v for v in J)): f.arm(-1); cap = f.pieces[0][0]; cap[:7] += (np.array(J) - cap[:7].mean(0)) * .85; f.blob(np.array(J), f.Rc, .077, .077, .077, f.col, 10, 6); f.holds('pencil', -1); tip = [float(v) for v in f.pieces[-1][0][-5:].mean(0)]; f.flush()
            K.act('draws', 'free'); K.spot('tip', *tip)                                                                                                     # where the pencil touches the paper
        with K.at(DX + .95, .35, .06, 140): K.box(.44, .42, .05, at=(0, 0, .44), col='walnut', m='wood', b=.01); K.box(.44, .05, .5, at=(0, .2, .46), rot=(-6, 0, 0), col='walnut', m='wood', b=.01); [K.box(.04, .04, .44, at=(x, y, 0), col='char', b=0) for x in (-.18, .18) for y in (-.17, .17)]
        K.box(4.6, 1.9, .02, at=(-1.2, -.5, .06), col='terracotta', m='cloth', b=0)
    K.box(1.0, .84, 5.0 - FLOOR + .9, at=(1.9, 3.03, -.9), col='granite', m='stone', b=.05, seg=1); K.box(1.12, .96, .12, at=(1.9, 3.03, 4.66), col='char', b=.02)      # chimney, 5 m: the rock stays higher
    K.solid(-1.35, 0, W - 2.6, D, h=6); K.solid(W / 2 - .7, 0, 1.6, D, h=6); K.solid(2.9, .9, 3.2, D - 1.8, h=6); K.solid(1.9, 3.03, 1.0, .9, h=6); K.solid(0, -4.4, 12.0, 3.4, h=2)
    P.bench(K, 2.6, at=(-3.6, -5.2, FLOOR + .06), rz=0, col='oak', legs='char')                                     # room for more than one
    for i in range(5): K.cyl(.13, .95, at=(5.6, -1.6 + i * .30, FLOOR + .19), rot=(0, 90, 0), mid=True, col='bark', n=8, b=0); K.cyl(.13, .95, at=(5.6, -1.45 + i * .30, FLOOR + .42), rot=(0, 90, 0), mid=True, col='bark', n=8, b=0) if i < 4 else None      # firewood
    LAMP = K.point(5.4, -5.9, FLOOR + 1.25); print('inside: shelf eye', K.point(1.3, -1.9, FLOOR + 1.6), 'look', K.point(-2.2, 2.2, FLOOR + 1.1), '| desk eye', K.point(2.7, -1.1, FLOOR + 1.98), 'look', K.point(3.3, 2.2, FLOOR + 1.36))
    K.box(.10, .10, 1.2, at=(5.4, -5.9, FLOOR), col='char', b=.01); K.box(.30, .30, .05, at=(5.4, -5.9, FLOOR + 1.52), col='char', b=0); K.box(.24, .24, .05, at=(5.4, -5.9, FLOOR + 1.18), col='char', b=0)
    STEP = K.point(4.0, -6.9)
x1, y1, *_ = road(1338, -(half(1338) + .5))                         # stepping stones from the ring to the deck
for i in range(5):
    t = (i + .3) / 5; x, y = STEP[0] * (1 - t) + x1 * t, STEP[1] * (1 - t) + y1 * t + math.sin(t * 3.1) * .8; K.cyl(q.uniform(.44, .56), .5, at=(x, y, ground(x, y) - .40), rot=(0, 0, q.uniform(0, 60)), col='granite', m='stone', n=7, b=.04, seg=1)

# a cairn between the cabin and the dome, as on every summit: ten stones, one for each chapter of the way, and the last one is white
CX, CY = -67.4, 41.4; zc = ground(CX, CY) - .06
with K.part('cairn', CX, CY, zc):
    for i in range(10): r = .60 * .855 ** i; h = r * (.46 + .06 * (i % 3)); K.rock(r, (.07 * math.sin(i * 2.3) * r, .07 * math.cos(i * 1.7) * r, sum(.60 * .855 ** k * (.46 + .06 * (k % 3)) for k in range(i)) * 1.02 + h * .5), (1, .92, .52), seed=90 + i, col='white' if i == 9 else ('granite', 'stone', 'stone2')[i % 3], n=9, b=0)
K.solid(CX, CY, 1.1, h=2, z=zc)

# ---------------------------------------------------------------- the dome. It turns with the car and, at the end, looks where you look
DO = (-62, 47.2); R = 3.15
with K.at(*DO, 42.8):
    K.cyl(3.7, 1.3, at=(0, 0, -1.1), col='concrete', m='plaster', n=36, b=.04); K.cyl(3.0, 2.3, at=(0, 0, .2), col='putty', m='plaster', n=36, b=.02); K.cyl(3.24, .22, at=(0, 0, 2.42), col='char', m='metal', n=36, b=.03)
    for i in range(18): a = i / 18 * 2 * math.pi; K.box(.10, .10, 2.2, at=(math.cos(a) * 3.0, math.sin(a) * 3.0, .2), rot=(0, 0, math.degrees(a)), col='cream', m='wood', b=0)
    with K.at(0, 0, 0, -22): P.door(K, 0, .95, 1.95, y=-3.03, z=.2, col='falu', frame='char', glass=False, step=True); K.box(1.7, 1.1, .2, at=(0, -3.9, -.05), col='granite', m='stone', b=.04); P.lantern(K, (.9, -3.12, 1.75), .9)
    K.solid(0, 0, 7.0, h=7)
    K.cyl(.34, 2.3, at=(0, 0, .2), col='graph', m='metal', n=14, b=.02)
    with K.part('dome', 0, 0, 2.62):
        gap = math.asin(.62 / R); n, m = 9, 22
        for s in (1, -1):
            V, F = [], []
            for i in range(n + 1):
                a = gap + (math.pi / 2 - gap) * i / n
                for j in range(m + 1): b = math.pi * j / m; V.append((s * R * math.sin(a), -R * math.cos(a) * math.cos(b), R * math.cos(a) * math.sin(b)))
            for i in range(n):
                for j in range(m): F.append((i * (m + 1) + j, (i + 1) * (m + 1) + j, (i + 1) * (m + 1) + j + 1, i * (m + 1) + j + 1)[::s])
            K.mesh(V, F, col='white', m='metal', smooth=60, keep=True)
            K.tube([(s * .66, -math.cos(b) * (R + .02) * math.cos(gap), math.sin(b) * (R + .02) * math.cos(gap)) for b in (math.pi * j / 20 for j in range(21))], .07, col='steel', m='metal', n=6, round=False)
        V = [(x, -R * math.cos(gap) * math.cos(b), R * math.cos(gap) * math.sin(b)) for b in (math.radians(112 + j * 68 / 8) for j in range(9)) for x in (-.62, .62)]; K.mesh(V, [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(8)], col='cream', m='metal', smooth=60)
        K.cyl(.05, .10, col='steel', n=8, at=(0, 0, R - .04))
        with K.at(0, .2, .55, rx=-20):                               # the telescope, nose first through the gap
            K.cyl(.40, 3.5, at=(0, .9, 0), rot=(90, 0, 0), col='char', m='metal', n=20, b=.03); K.cyl(.47, .5, at=(0, -2.5, 0), rot=(90, 0, 0), col='white', m='metal', n=20, b=.03); K.cyl(.36, .04, at=(0, -3.0, 0), rot=(90, 0, 0), col='signal', n=20, b=0); K.cyl(.09, 1.5, at=(.55, .5, .1), rot=(90, 0, 0), col='gold', m='metal', n=10, b=.01); K.cyl(.16, .7, at=(0, 1.5, 0), rot=(90, 0, 0), col='gold', m='metal', n=12, b=.02)
        K.lamp(0, -.4, .6, r=5, p=1)
K.act('dome', 'keys', when=1298, keys=[{'t': 0, 'rz': -85}, {'t': 6.5, 'rz': -8}, {'t': 9.5, 'rz': -8}, {'t': 15, 'rz': 58}])

# ---------------------------------------------------------------- the last place to park: a round end, a low wall, and the little wooden car that is already there
c = road(LENGTH - .4); f = turned(c[3] + 90 if False else math.degrees(math.atan2(road(1343.5)[1] - road(1340)[1], road(1343.5)[0] - road(1340)[0])))
TOP = c[2] + .05; mx, my = c[0] + f[0] * 1.2, c[1] + f[1] * 1.2; ahead = math.atan2(f[1], f[0])      # a round terrace carries it, because the ground falls away right in front of the car
K.cyl(5.5, 4.2, at=(mx, my, TOP - 4.2), col='stone2', m='stone', n=40, b=.05, seg=1); K.cyl(5.35, .05, at=(mx, my, TOP - .03), col='granite', m='cobble', n=40, b=0)
for i in range(14):                                                # knee high, seen from the car. Straight ahead it is open: there lies only one flat stone to sit on
    turn = -84 + i * 12.6; a = ahead + math.radians(turn)
    if -30 < turn < 30: continue
    with K.at(mx + math.cos(a) * 5.0, my + math.sin(a) * 5.0, TOP, math.degrees(a)): K.box(.55, 1.04, q.uniform(.38, .46), col='granite' if i % 3 else 'stone', j=.06, m='stone', b=.08, seg=1); K.solid(0, 0, .55, 1.1, h=1)
with K.at(mx + math.cos(ahead) * 4.8, my + math.sin(ahead) * 4.8, TOP, math.degrees(ahead)): K.box(.8, 3.2, .16, at=(0, 0, .28), col='granite', m='stone', b=.05, seg=1); [K.box(.55, .5, .28, at=(0, v, 0), col='stone2', m='stone', b=.04, seg=1) for v in (-1.0, 1.0)]; K.solid(0, 0, .8, 3.2, h=1)
def small_car(x, y, nose):
    o = old('valley'); r = json.load(open(os.path.join(OLD_BUILD, 'valley.json')))['nodes']['racer']['at']; turn = nose + 178; a = math.radians(turn); u, v = r[0] - o['at'][0], r[1] - o['at'][1]
    K.bring('valley', at=(x - (u * math.cos(a) - v * math.sin(a)), y - (u * math.sin(a) + v * math.cos(a))), h=max(ground(x, y), c[2]) + .06 - (r[2] - o['h']), turn=turn, only=('racer',))
    n = K.nodes['valley_racer']; cc = np.concatenate(n.C).reshape(-1, 3, 3).mean(1) ** (1 / 2.2) * 255; bear = np.zeros(len(cc), bool)      # the seat is empty: the bear stays in the old island
    for u in ((186, 126, 66), (162, 222, 252), (234, 186, 138), (42, 54, 78)): bear |= np.abs(cc - u).max(1) < 11
    for key in ('P', 'N', 'C', 'gloss', 'glow', 'mat', 'small'): setattr(n, key, [np.concatenate(getattr(n, key))[np.repeat(~bear, 3)]])
    print('bear out', bear.sum())
x, y, *_ = road(1342.4, -4.0); small_car(x, y, math.degrees(math.atan2(f[1], f[0])) - 8); K.solid(x, y, 1.6, h=1.6, z=ground(x, y))

# ---------------------------------------------------------------- the way lights up: the line the pencil drew at the very beginning, now as light, from the harbor to here. A bright head runs along it
S_ = {c['id']: (c['from'], c['to']) for c in L['chapters']}; EYE = np.array([-84., 50., 58.]); START, RUN, END = .15, 3.2, 1338.6      # seconds after the car stands, seconds the head needs, meters
far = lambda x, y, z: float(np.linalg.norm(np.array([x, y, z]) - EYE)); thick = lambda d: min(max(d * .0044, .11), .85); bulb = lambda d: min(max(d * .0064, .20), 1.25)      # farther away everything is larger, so that from up here it looks the same everywhere
u_ = np.linspace(0, 1, 400); g_ = u_ * u_ * (3 - 2 * u_) * .35 + u_ * .65; reach = lambda s: START + RUN * float(np.interp(max(s - 2, 0) / (END - 2), g_, u_))      # when the head is at road meter s: the same curve as the path below
h_ = (S_['hackathon'][0] + S_['hackathon'][1]) / 2; h_a = (S_['arctic'][0] + S_['arctic'][1]) / 2
LINE = [('harbor', *S_['harbor']), ('home', S_['workshop'][0], S_['market'][1]), ('arctic', S_['arctic'][0], h_a), ('arctic2', h_a, S_['arctic'][1]), ('mountains', *S_['mountains']), ('crossroads', *S_['crossroads']), ('desert', *S_['desert']), ('hackathon', S_['hackathon'][0], h_), ('hackathon2', h_, S_['hackathon'][1]), ('city', *S_['city']), ('observatory', S_['observatory'][0], END)]
for n, (k, a, b) in enumerate(LINE):
    a = max(a, 2.0); m = road((a + b) / 2); name = 'way_' + k; steps = np.linspace(a, b, max(int((b - a) / 3), 3))
    with K.part(name, m[0], m[1], m[2]):
        pts = [road(float(s)) for s in steps]; rad = [thick(far(*p[:3])) for p in pts]
        K.tube([(p[0] - m[0], p[1] - m[1], p[2] - m[2] + .10 + r * .8) for p, r in zip(pts, rad)], rad, col='candle', n=6, round=False, m='led', glow=1)
        s = a + 2; i = 0
        while s < b:
            x, y, z, t = road(s, (half(s) + .35) * (1 if i % 2 else -1)); d = far(x, y, z); r = bulb(d); p = (x - m[0], y - m[1], z - m[2] + .35 + r); K.ball(r, p, col='candle', n=1, glow=1, m='led'); K.lamp(*p, r=9 if d < 80 else 13, p=2.0 if d < 80 else 3.0); s += 5 if d < 80 else 7; i += 1
        if k == 'observatory': K.ball(.16, (LAMP[0] - m[0], LAMP[1] - m[1], LAMP[2] + .08 - m[2]), col='lamp', n=2, glow=1, m='led'); K.lamp(LAMP[0] - m[0], LAMP[1] - m[1], LAMP[2] + .08 - m[2], r=9, p=1.2)
    on, off = reach((a + b) / 2) - .05, 90.0 + n * .32
    K.act(name, 'keys', when='ring', still=20.0, keys=[{'t': 0, 'show': 0, 'light': 0}, {'t': on, 'show': 0, 'light': 0}, {'t': on + .02, 'show': 1, 'light': .3}, {'t': on + .3, 'light': 1}, {'t': off, 'show': 1, 'light': 1}, {'t': off + 1.2, 'light': 0}, {'t': off + 1.25, 'show': 0, 'light': 0}])
    print(name, round(a), round(b), 'on', round(on, 2))
way = [road(float(s)) for s in np.linspace(2, END, 300)]
with K.part('head', *way[0][:3]):
    with K.part('spark', 0, 0, 0): K.ball(2.2, (0, 0, 1.6), k=(1, 1.8, 1), col='candle', n=2, glow=1, m='led'); K.ball(1.6, (0, 0, 2.4), k=(1, 1.6, 1), col='white', n=2, glow=1, m='led'); K.lamp(0, 0, 2.4, r=22, p=6)
K.act('head', 'path', points=[(p[0], p[1], p[2]) for p in way], seconds=RUN, loop=False, when='ring', wait=START)
K.act('spark', 'keys', when='ring', keys=[{'t': 0, 'show': 0, 'k': 1.35}, {'t': START, 'show': 0, 'k': 1.35}, {'t': START + .02, 'show': 1, 'k': 1.35}, {'t': START + RUN * .75, 'k': 1.0}, {'t': START + RUN * .97, 'k': .16, 'show': 1}, {'t': START + RUN, 'k': .1, 'show': 0}])

# ---------------------------------------------------------------- the bridge: a few meters of wood, a few of white boards, then only lines, and the pencil. One can drive out, see src/world/places/pencil.js
mid = np.array([-2.5451795841, -3.5409262760])         # the middle of the coast
B0 = np.array([-109., 52.]); out = (B0 - mid) / np.linalg.norm(B0 - mid); side = np.array([-out[1], out[0]]); LONG = 230; zb = ground(*B0)
print('bridge', B0, zb, 'out', out, 'lane end', lane_at('pencil', lane_length('pencil')))
def deck(m, e=0): u = m / LONG; p = B0 + out * m + side * e; return (float(p[0]), float(p[1]), zb + (7 - zb) * u + math.sin(u * math.pi) * 15)
rz = math.degrees(math.atan2(out[1], out[0])) - 90
with K.part('bridge', *deck(0)):
    o = deck(0); at = lambda m, e=0, z=0: (deck(m, e)[0] - o[0], deck(m, e)[1] - o[1], deck(m, e)[2] - o[2] + z); inv = math.radians(rz); loc = lambda p: p
    for m in np.arange(-1.6, 6.4, .42): K.box(4.9, .36, .12, at=at(m, 0, .02), rot=(0, 0, rz), col='plank', m='wood', b=.02, seg=1, j=.06)
    for m in np.arange(6.5, 12.4, .55): K.box(4.9, .30, .07, at=at(m, 0, .05), rot=(0, 0, rz), col='paper', b=0)
    for m in np.arange(12.8, 20, 1.0):
        for d in (-.14, .14): K.tube([at(m + d, -2.45, .08), at(m + d, 2.45, .08)], .035, col='paper', n=4)
    for e in (-2.5, 2.5):
        K.tube([at(m, e, -.18) for m in (-1.6, 2, 6.4)], .17, col='oak', m='wood', n=6); K.tube([at(m, e, 1.05) for m in (-1.6, 2, 6.4)], .07, col='oak', m='wood', n=6)
        for m in (-1.5, 1.1, 3.7, 6.3): K.box(.17, .17, 1.35, at=at(m, e, -.2), rot=(0, 0, rz), col='oak', m='wood', b=.02, seg=1)
        for m in (8.6, 11.0): K.box(.10, .10, 1.2, at=at(m, e, -.1), rot=(0, 0, rz), col='paper', b=0)
        for z in (.0, 1.05): K.tube([at(m, e, z) for m in (6.4, 9, 12.4, 16, 20)], .055, col='paper', n=5)
        K.tube([at(3.6, e, -.2), at(.2, e * .9, -4.2)], .15, col='oak', m='wood', n=6)
OUT = 48.0                                             # so far the pencil draws when somebody drives out
for a in np.arange(-1.6, OUT - .1, 6.2):               # what carries the wheels, and a rail on both sides. Beyond the boards it is only seen where the pencil has been
    b = min(a + 6.2, OUT); x, y, z = deck((a + b) / 2); rise = (deck(b)[2] - deck(a)[2]) / (b - a); K.floor(x, y, z + .13, 5.1, b - a, rz, rise)
    with K.at(x, y, z - .3, rz): [K.solid(e, 0, .16, b - a, h=1.4) for e in (-2.52, 2.52)]
o = deck(20)
with K.part('lines', *o):                              # in the order in which they are drawn: from here to the end, meter by meter
    at = lambda m, e=0, z=0: (deck(m, e)[0] - o[0], deck(m, e)[1] - o[1], deck(m, e)[2] - o[2] + z)
    for m in np.arange(20.4, OUT, 1.0):
        for d in (-.14, .14): K.tube([at(m + d, -2.45, .08), at(m + d, 2.45, .08)], .035, col='paper', n=4, round=False, glow=.10)
        for e in (-2.5, 2.5): [K.tube([at(m - .4, e, z), at(min(m + .6, OUT), e, z)], .05, col='paper', n=4, round=False, glow=.10) for z in (.0, 1.05)]
        if int(m) % 4 == 0: [K.tube([at(m, e, -.1), at(m, e, 1.05)], .05, col='paper', n=4, round=False, glow=.10) for e in (-2.5, 2.5)]
K.act('lines', 'free')
with K.part('pen', o[0], o[1], o[2] + .1), K.at(rx=-14):      # as long as a car, yellow like the jacket of whoever draws here. It stands on its tip
    K.cyl(.012, .17, col='graph', n=6, r2=.065, b=0)
    K.cyl(.065, .42, at=(0, 0, .17), col='#e8c79a', m='wood', n=6, r2=.20, b=0, glow=.12); K.cyl(.20, 3.3, at=(0, 0, .59), col=blocks.YELLOW, n=6, b=0, m='plain', glow=.20); K.cyl(.205, .30, at=(0, 0, 3.89), col='silver', m='metal', n=12, b=0); K.cyl(.19, .34, at=(0, 0, 4.19), col='#e58f8f', n=12, b=.02, glow=.12)
K.act('pen', 'free')
with K.part('plane', *deck(OUT)):                      # a sheet of the same paper, folded: large enough for a car. Its nose looks to +y
    N_, L_, R_, A_, B_, C_ = (0, 7.6, 0), (-4.9, -4.3, .62), (4.9, -4.3, .62), (-.46, -4.1, .06), (.46, -4.1, .06), (0, -4.0, -1.35)
    for tri, c in (((N_, A_, L_), 'white'), ((N_, R_, B_), 'white'), ((N_, C_, A_), 'paper'), ((N_, B_, C_), 'paper'), ((N_, B_, A_), 'paper')):
        K.mesh(list(tri), [(0, 1, 2)], col=c, smooth=0, keep=True, glow=.07); K.mesh([(x, y, z - .02) for x, y, z in tri], [(2, 1, 0)], col=c, smooth=0, keep=True, glow=.05)
    for side_ in (-1, 1):                              # it is squared paper
        for i in range(1, 6): t = i / 6; a = (side_ * (.46 + 4.44 * t), -4.1 - .2 * t, .06 + .56 * t); K.tube([(a[0], a[1], a[2] + .03), (a[0] * .30, a[1] + (7.6 - a[1]) * .70, a[2] * .30 + .03)], .022, col='#8fb0dd', n=3, round=False, m='sign')
K.act('plane', 'free')
K.spot('line0', *deck(20)); K.spot('line1', *deck(OUT)); K.spot('line_m', *deck((20 + OUT) / 2))

# ---------------------------------------------------------------- what grows here: little. Firs only lower down, where they cover nobody's view
K.scatter(['spruce', 'pine'], -104, 28, 10, 7, away=6, k=.7, seed=4); K.scatter('bush', -88, 28, 9, 9, away=3, k=.55, seed=6, apart=1.6); K.scatter('bush', -64, 58, 7, 5, away=3, k=.5, seed=8, apart=1.6)
for x, y in ((-40, 142), (96, -128)): K.rock(.25, (x, y, ground(x, y)), n=8, b=0)       # two pebbles at both ends of the island: this place reaches as far as its lights
K.save()
