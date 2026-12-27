"""The Crossroads: a campus on a plateau, a fork, a construction site without a name, and a desk at the edge. New York stands in a model of its own, newyork.py."""
import sys, os; ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); sys.path.insert(0, os.path.join(ART, 'chapters')); sys.path.append(os.path.join(ART, 'first', 'places'))
import blocks
from place import *
import parts as P
import child as C, toys_drawing                                                          # the handwriting of the childhood drawing
K = Place('crossroads'); GREEN, PAPER = '#23604c', '#fbf8f0'; WALL = C.wall(0)

def hand(names, w, at, thick):
    """The child's own handwriting, w meters wide, with the middle at `at` on a board."""
    p = np.concatenate([q for n in names for q in C.strokes(n)]); lo, hi = p.min(0), p.max(0); s = w / (hi[0] - lo[0]); m = (lo + hi) / 2
    for n in names: C.ink(K, WALL, n, lambda x, y: (at[0] + (x - m[0]) * s, at[1] + (m[1] - y) * s), thick)

def strip(pts, w, col, up=.06, m='stone', step=2.0):
    """A flat band on the ground along points: paths, drives."""
    Q = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(1, round(math.hypot(x1 - x0, y1 - y0) / step)); Q += [(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n) for i in range(n)]
    Q.append(pts[-1]); V, F = [], []
    for i, (x, y) in enumerate(Q):
        a, b = Q[max(i - 1, 0)], Q[min(i + 1, len(Q) - 1)]; dx, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dy) or 1; nx, ny = -dy / l * w / 2, dx / l * w / 2
        for s in (1, -1): V.append((x + s * nx, y + s * ny, max(ground(x + s * nx, y + s * ny), ground(x, y) - .1) + up))
        if i: k = 2 * i; F.append((k - 2, k - 1, k + 1, k))
    K.mesh(V, F, col=col, m=m, smooth=0)


# ------------------------------------------------------------------ the fork: one road has a name, the other does not
def arrow(x, z, a, k=1):
    with K.at(x, -.13, z, ry=a, k=k): K.box(.12, .05, .66, at=(0, 0, -.32), col='white', b=0); K.slab([(-.27, .2), (.27, .2), (0, .56)], .05, col='white', b=0)
for x, y, turn, name, a in ((-27.6, -81.9, 101, 'Wall Street', 38), (-26.4, -95.6, 84, '', -38)):
    with K.on(x, y, rz=turn):
        for q in (-1.7, 1.7): K.box(.15, .15, 3.6, at=(q, .14, -.3), col='steel', b=0)
        K.plate(5.2, 1.8, .1, .18, at=(0, 0, 2.35), col='white', b=0); K.plate(5.0, 1.6, .1, .14, at=(0, -.05, 2.35), col=GREEN, b=0)
        if name: K.text(name, .92, .05, (-.42, -.13, 2.38), col='white', font='cond', space=1.05)
        arrow(2.0 if name else -1.9, 2.3, a, .95)
        with K.at(2.0 if name else -1.9, .02, 3.24):                                       # an amber lamp above the arrow: it blinks along with the indicator of the car
            K.box(.3, .16, .1, col='steel', b=0); K.cyl(.13, .2, at=(0, 0, .1), col='ember', r2=.1, n=10, b=0, glow=.5); K.lamp(0, -.06, .22, 5, color='ember', p=.7, size=.22); K.meta['lamps'][-1]['carried'] = 1; K.spot('wink_r' if name else 'wink_l', 0, -.06, .22)
with K.on(-41.5, -125.8, rz=-145):                                                           # stands where Wall Street comes back. Faces west
    for x in (-1.4, 1.4): K.box(.12, .12, 2.3, at=(x, .1, -.2), col='oak', b=0)
    K.box(3.8, .1, 1.1, at=(0, 0, 1.0), col='white', b=0); K.box(3.9, .14, .1, at=(0, .02, 2.05), col='oak', b=0); K.text('I considered it.', .68, .04, (0, -.07, 1.56), col='char', font='cond', space=1.05)
with K.at(-83.2, -55.8, 19.35, 55):                                                      # beside the run-up to the jump, where Wall Street turns away from the edge. Read by who drives toward it, and its back by who comes back
    for x in (-1.25, 1.25): K.box(.13, .13, 3.15, at=(x, 0, -1.9), col='oak', b=0)
    K.box(3.9, .1, 1.9, at=(0, 0, .75), col='mustard', b=0); K.box(4.0, .14, .1, at=(0, 0, 2.62), col='oak', b=0)
    with K.at(0, -.06, 0): hand(('could', 'cause'), 2.5, (-.1, 2.12), .1); hand(('severe',), 1.42, (-.92, 1.3), .1); hand(('damage',), 1.6, (.88, 1.3), .1)                  # the child's own warning, from a drawing of a car with far too many volts
    with K.at(0, .06, 0, 180): hand(('probnot',), 2.7, (0, 1.68), .13)

# Somebody has done it before: two worn tracks go on over the edge, and the rail has a gap where they do.
end_x, end_y, end_h, end_turn = lane_at('jump', lane_length('jump'), 0); go_x, go_y = -.819, .573                    # which way it goes there
def past(on, aside=0): return end_x + go_x * on + go_y * aside, end_y + go_y * on - go_x * aside                   # meters beyond the end of the lane, and to the right of it
blocks.use(K, 5)
blocks.ruts([lane_at('jump', lane_length('jump') - d, 0)[:2] for d in (13, 11, 9, 7, 5, 3, 1)] + [past(d) for d in (.6, 1.4, 2.1)], apart=1.62, w=.34, col='#5b4436', gaps=.05, seed=5)
for side in (-1, 1):
    posts = [past(.9 - .12 * k * k, side * (2.45 + 1.9 * k)) for k in range(3)]
    for k, (x, y) in enumerate(posts):
        with K.on(x, y): K.box(.17, .17, 1.35, at=(0, 0, -.3), rot=(4 * side, 0, 12 * k), col='oak', b=0); K.solid(0, 0, .2, 0, 1.0)
    for (ax, ay), (bx, by) in zip(posts, posts[1:]):
        az, bz = ground(ax, ay), ground(bx, by); long, turn = math.hypot(bx - ax, by - ay), math.degrees(math.atan2(by - ay, bx - ax)); tip = -math.degrees(math.atan2(bz - az, long))
        for z in (.42, .86): K.box(long + .16, .07, .17, at=((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2 + z), rot=(0, tip, turn), col='oak', b=0)
    x, y = posts[0]; h = ground(x, y)                                                    # what is left of the piece that was in the way: splinters, and a board that hangs down
    for z, long, tip in ((.86, .62, -14 * side), (.42, .95, 38 * side)):
        a = math.radians(math.degrees(math.atan2(-side * -go_x, -side * go_y))); dx, dy = math.cos(a), math.sin(a)
        K.box(long, .07, .15, at=(x + dx * long / 2, y + dy * long / 2, h + z - abs(math.sin(math.radians(tip))) * long / 2), rot=(0, abs(tip), math.degrees(a)), col='oak', b=0)
for on, aside, turn, long in ((-1.6, 1.9, 70, 1.1), (.4, -1.75, 20, .8)):
    x, y = past(on, aside); K.box(long, .16, .06, at=(x, y, ground(x, y) + .05), rot=(0, 0, turn), col='oak', b=0)

# ------------------------------------------------------------------ campus: brick and glass
def fins(w, h, n, y, z, lit=.6):
    u = w / n
    for i in range(n): K.window(-w / 2 + u * (i + .5), z + .25, u * .66, h - .5, y - .02, 'office', lit, spill=.2)
    for i in range(n + 1): K.box(.24, .5, h, at=(-w / 2 + u * i, y - .22, z), col='terracotta', b=0)
with K.on(-12.5, -108.6):                                                                # library
    K.box(20, 8, 6.9, at=(0, 0, -1), col='brick', b=0)
    for s in (1, -1):
        with K.at(s * 6.35, 0, 0, 180): fins(6.7, 4.9, 6, -4, .5)
    K.box(21.4, 9.8, .42, at=(0, .1, 5.9), col='white', b=0); K.box(12, 5.6, 2.5, at=(-1.6, -.4, 6.3), col='brick2', b=0); K.box(13, 6.6, .32, at=(-1.6, -.4, 8.8), col='white', b=0)
    with K.at(-1.6, 0, 0, 180): fins(11.6, 2.4, 10, -2.4, 6.35, .5)
    with K.at(0, 4.2, 0):                                                                # the glass hall at its door
        K.box(5.4, 3.4, .2, col='concrete', b=0); K.box(5.8, 3.9, .3, at=(0, 0, 7.4), col='white', b=0); K.box(5.0, 3.0, 7.2, at=(0, -.05, .2), col='glass', b=0, m='glass')
        with K.at(0, 0, 0, 180):
            for i in range(4):
                for j in range(3): K.window(-1.92 + 1.28 * i, .35 + 2.35 * j, 1.14, 2.2, -1.5, 'office', .9, spill=.4)
        for a, n, w, dd in ((180, 5, 5.2, 1.55), (90, 3, 3.1, 2.55), (-90, 3, 3.1, 2.55)):
            with K.at(0, 0, 0, a):
                for i in range(n): K.box(.1, .12, 7.2, at=(-w / 2 + w * i / (n - 1), -dd, .2), col='white', b=0)
                for zz in (2.55, 4.9): K.box(w, .1, .1, at=(0, -dd, zz), col='white', b=0)
        for i in range(3): K.box(6 + .7 * i, .5, .42 - .14 * i, at=(0, 1.9 + .45 * i, -.1), col='granite', b=0)
        K.lamp(0, .4, 3, 8, p=.6)
    with K.at(8.4, 5.0, 0):                                                              # the room where the light stays on
        K.box(4.4, 3.0, .24, col='concrete', b=0); K.box(4.8, 3.6, .24, at=(0, 0, 3.2), col='white', b=0); K.box(.14, 3, 3, at=(-2.1, 0, .24), col='brick', b=0)
        for x in (-2.1, 0, 2.1): K.box(.09, .09, 3, at=(x, 1.42, .24), col='white', b=0)
        K.box(4.2, .08, .08, at=(0, 1.42, 1.0), col='white', b=0); K.box(2.6, .9, .09, at=(.1, .3, .98), col='oak', b=0)
        for x in (-1.1, 1.3): K.box(.08, .8, .76, at=(x, .3, .24), col='char', b=0)
        K.box(.5, .36, .03, at=(.3, .3, 1.07), col='silver', b=0); K.box(.5, .03, .36, at=(.3, .47, 1.09), col='silver', b=0, rot=(12, 0, 0)); K.box(.46, .02, .32, at=(.3, .44, 1.11), col='signal', b=0, glow=.8, rot=(12, 0, 0)); K.cyl(.13, .2, at=(1.0, .35, 1.4), col='teal', r2=.07, n=10, b=0); K.box(.04, .04, .4, at=(1.0, .35, 1.07), col='teal', b=0)
        for i, c in enumerate(('navy', 'ochre', 'falu', 'teal')):                            # four textbooks, all of them open. They can be shut
            with K.at(-.86 + .5 * (i % 2), .12 + .36 * (i // 2), 1.07, rz=(4, -6, -3, 7)[i]):
                K.box(.21, .29, .05, at=(.105, 0, 0), col=c, b=0); K.box(.19, .27, .03, at=(.105, 0, .05), col=PAPER, b=0)
                with K.part(f'book{i}', 0, 0, .05): K.box(.21, .29, .03, at=(-.105, 0, -.05), col=c, b=0); K.box(.19, .27, .03, at=(-.105, 0, -.02), col=PAPER, b=0)
            K.act(f'book{i}', 'free')
        K.figure(.3, -.42, 180, z=.29, k=1.3, pose='sit', hands=((-.13, -.42, .635), (.13, -.42, .635)), chest=(0, 15, 0), head=(0, 17, 0), **{**blocks.YOU, 'top': 'sweater', 'hood': 1}); K.box(.56, .56, .08, at=(.3, -.5, .7), col='#7a5238', b=0); K.box(.1, .1, .46, at=(.3, -.5, .24), col='#7a5238', b=0); K.box(.9, .34, .27, at=(.3, .02, 0), col='#8a6a4a', b=0)      # you, with four books and the plan
        K.lamp(.3, .5, 2.6, 8, p=1.2)
with K.on(-25.4, -107.3, rz=-14):                                                        # lecture hall: short on the road's side, so that the crane and the site are seen past it
    K.slab([(-.6, -1), (3.9, -1), (3.9, 3.4), (-.6, 5.2)], 8.2, col='terracotta', b=0); a = math.degrees(math.atan2(1.8, 4.5)); K.box(5.5, 9.2, .36, at=(1.65, 0, 4.27), rot=(0, a, 0), col='white', b=0, mid=False)
    with K.at(1.65, 0, 0, 180):
        for i in range(2): K.window(-1.0 + 2.0 * i, .5, 1.5, 2.2, -4.12, 'office', .7)
        K.box(4.2, .3, .2, at=(0, -4.2, 2.9), col='white', b=0)
    with K.at(-.6, 0, 0, -90):
        for i in range(6): K.window(-3.2 + 1.28 * i, .6, .8, 3.7, -.02, 'office', .75)
        for i in range(7): K.box(.2, .3, 5.0, at=(-3.84 + 1.28 * i, -.1, 0), col='brick2', b=0)
with K.on(.6, -105.6):                                                                # the bell tower: four piers, bells between them, no letters
    for sx in (1, -1):
        for sy in (1, -1): K.box(.62, .62, 13.2, at=(sx * .82, sy * .82, -.4), col='white', b=0)
    for z in (3.4, 6.6, 9.4): K.box(1.8, 1.8, .22, at=(0, 0, z), col='white', b=0)
    K.box(1.2, 1.2, 9.4, at=(0, 0, 0), col='putty', b=0); K.box(2.7, 2.7, .36, at=(0, 0, 12.8), col='white', b=0)
    for i, (x, y) in enumerate(((-.4, -.4), (.4, .4), (.4, -.4), (-.4, .4))): K.cyl(.34, .55, at=(x, y, 10.4 + .5 * (i % 2)), col='gold', r2=.16, n=10, b=0)
with K.on(-13, -99.2):
    K.box(24, 5.4, .2, at=(0, .4, -.12), col='concrete', b=0)
    for i in range(9): K.box(.05, 5.4, .02, at=(-10.6 + 2.65 * i, .4, .08), col='white', b=0)
    for x in (-9.6, 7.2): K.box(3.2, 1.2, .5, at=(x, 1.4, .05), col='concrete', b=0); [K.ball(.5, at=(x - 1 + i, 1.4, .7), k=(1.1, .9, .7), col='moss', n=2, m='leaf') for i in range(3)]
    for x, r in ((-5.2, 180),): P.bench(K, 1.8, (x, 2.0, .06), r)
strip([(-13, -96.4), (-13, -89.8)], 3.4, 'concrete'); strip([(-24.5, -97.5), (-24.5, -93.2), (-22, -92)], 1.8, 'concrete')
K.figure(-9.4, -98.8, facing(-9.4, -98.8, -18.2, -97.2), pose='wave', top='skirt', under='#f4efe6', col='#b8503c', legs='bare', trousers='#f3e7d6', shoes='#f4efe6', hair='tail', color='red', skin='fair', pack='#2f6b6a', holds=[('book', 1, dict(col='#2f8f86'))]); K.figure(-18.2, -97.2, 180, z=20.75, pose='sit', top='jacket', col='#4f8a7c', trousers='#4a5673', shoes='#f4efe6', hair='curls', color='black', skin='deep', hands=((-.13, -.29, .82), (.13, -.29, .82)), grip=((.2, -1, .5), (-.2, -1, .5)), head=(28, 4, 0), holds=[('book', 1, dict(col='#e8a53a'))])      # one waves, the other has just looked up from the book
for x, y in ((-20.8, -94.6),):
    with K.on(x, y): P.lamppost(K, 3.4, r=8, p=.5)
with K.on(3.2, -92.2, rz=168):                                                           # the entrance: a low brick wall, no name on it
    K.box(4.6, .5, 1.3, at=(0, 0, -.3), col='brick', b=0); K.box(4.8, .66, .16, at=(0, 0, 1.0), col='white', b=0); K.box(.8, .8, 2.3, at=(2.5, 0, -.3), col='brick2', b=0); K.box(1.0, 1.0, .18, at=(2.5, 0, 2.0), col='white', b=0)
    for i in range(3): K.ball(.42, at=(-1.4 + i, -.7, .15), k=(1.2, 1, .8), col='moss', n=2, m='leaf')

# parking lot and the old pickup
def car(col, h=1.38):
    K.box(1.8, 4.3, .55, at=(0, 0, .34), col=col, b=.12, seg=1); K.box(1.6, 2.3, h - .85, at=(0, -.25, .85), col='glass', b=.1, seg=1, top=(.86, .74)); K.box(1.42, 1.5, .06, at=(0, -.25, h - .02), col=col, b=0)
    for x in (.82, -.82):
        for y in (1.35, -1.35): K.cyl(.33, .22, at=(x, y, .33), rot=(0, 90, 0), col='rubber', n=12, b=0, mid=True)
def pickup(a='#2d4a6b', b='#e8e0d0'):
    """An old full-size pickup, long bed, two colors, drawn from its shape. Nose toward +y."""
    K.box(1.96, 5.7, .26, at=(0, 0, .52), col='char', b=0); K.box(2.02, 1.5, .62, at=(0, 2.1, .74), col=a, b=.08, seg=1, top=(.96, .98)); K.box(2.04, 5.74, .2, at=(0, 0, .78), col=b, b=0)
    K.box(2.02, 1.9, .62, at=(0, .45, .74), col=a, b=0); K.box(1.86, 1.75, .74, at=(0, .4, 1.34), col='glass', b=.06, seg=1, top=(.86, .72)); K.box(1.62, 1.3, .09, at=(0, .4, 2.04), col=a, b=0)
    for x in (.8, -.8): K.box(.07, .07, .76, at=(x, -.32, 1.32), rot=(-6, 0, 0), col=a, b=0); K.box(.07, .07, .8, at=(x, 1.12, 1.32), rot=(22, 0, 0), col=a, b=0)
    K.box(2.0, 2.3, .1, at=(0, -1.7, .78), col='graph', b=0); K.box(2.0, .1, .62, at=(0, -.55, .78), col=a, b=0)
    for x in (.96, -.96): K.box(.1, 2.3, .6, at=(x, -1.7, .78), col=a, b=0); K.box(.12, 2.34, .06, at=(x, -1.7, 1.37), col='silver', b=0)
    with K.part('gate', 0, -2.82, .82): K.box(1.9, .62, .07, at=(0, -.31, -.02), col=a, b=0)      # the tailgate is down. It can be closed
    K.box(2.06, .2, .2, at=(0, 2.95, .5), col='silver', b=0); K.box(2.06, .18, .18, at=(0, -2.9, .46), col='silver', b=0); K.box(1.5, .08, .34, at=(0, 2.86, .94), col='silver', b=0)
    for x in (.84, -.84): K.box(.3, .08, .28, at=(x, 2.87, .97), col='lamp', b=0, glow=.5); K.box(.12, .06, .34, at=(x * 1.12, -2.86, .98), col='tail', b=0)
    for x in (.9, -.9):
        for y in (1.95, -1.75): K.cyl(.41, .28, at=(x, y, .41), rot=(0, 90, 0), col='rubber', n=16, b=0, mid=True); K.cyl(.2, .3, at=(x, y, .41), rot=(0, 90, 0), col='silver', n=10, b=0, mid=True)
with K.on(9, -104):
    K.box(15.2, 11.6, .16, at=(0, .8, -.1), col='asphalt', b=0)
    for i in range(6): K.box(.12, 4.6, .02, at=(-6.6 + 2.7 * i, -2.4, .065), col='white', b=0)
    with K.at(-5.2, -2.6, .07): car('silver')
    with K.at(2.9, -2.6, .07): car('putty')
    with K.at(5.7, -2.5, .07, 180): car('duck')
    with K.at(-2.3, 3.4, .07, rz=62): pickup(); K.box(.5, .36, .3, at=(-.4, -1.3, .9), col='#c99f6b', b=0); K.box(.42, .3, .34, at=(.35, -1.1, .9), rot=(0, 0, 14), col='falu', b=0); K.box(.42, .3, .2, at=(.4, -1.9, .9), rot=(0, 0, -20), col='navy', b=0)
K.act('gate', 'free')
strip([(8.6, -98.2), (8.2, -93), (7.2, -86.8)], 4.2, 'asphalt', .05)

# ------------------------------------------------------------------ the desk at the edge (discovery)
with K.on(-6.4, -77.2):
    K.box(1.9, .95, .07, at=(0, 0, .76), col='oak', b=0); K.box(.5, .8, .5, at=(.66, 0, .26), col='oak', b=0)
    for i in range(2): K.box(.4, .03, .2, at=(.66, -.41, .3 + .23 * i), col='walnut', b=0)
    for x, y in ((-.86, .4), (-.86, -.4), (.88, .4), (.88, -.4)): K.box(.07, .07, .78, at=(x, y, 0), col='walnut', b=0)
    for s in (1, -1): K.box(.56, .74, .06, at=(s * .29 + .02, -.05, .85), rot=(0, -s * 6, 0), col=PAPER, b=0)
    K.box(1.2, .8, .03, at=(.02, -.05, .83), col='falu', b=0)
    for i in range(7): K.box(.42 - .07 * (i % 3), .034, .014, at=(-.27, .2 - .085 * i, .915), rot=(0, 6, 0), col='navy', b=0)
    K.tube([(.18, -.24, .93), (.44, .1, .945)], .022, col='orange', n=6)
    K.cyl(.12, .04, at=(-.72, .28, .83), col='teal', n=12, b=0); K.tube([(-.72, .28, .86), (-.78, .34, 1.22), (-.5, .2, 1.42)], .018, col='teal', n=6, round=False); K.cyl(.15, .16, at=(-.46, .17, 1.3), rot=(0, 25, 0), col='teal', r2=.05, n=12, b=0); K.ball(.09, at=(-.43, .16, 1.27), col='lamp', n=1, glow=.6); K.lamp(-.45, .16, 1.26, 4, p=.6)
    with K.at(.25, -1.05, 0, rz=24):
        K.box(.46, .46, .05, at=(0, 0, .45), col='walnut', b=0); K.box(.46, .05, .4, at=(0, -.22, .58), col='walnut', b=0)
        for x in (.2, -.2):
            for y in (.2, -.2): K.box(.05, .05, .46 if y > 0 else .96, at=(x, y, 0), col='walnut', b=0)
    for i, (x, y, r) in enumerate(((-1.7, -1.0, 20), (1.6, -1.5, -34), (-2.4, -2.2, 60), (.7, -2.6, 10))): K.box(.34, .46, .02, at=(x, y, .05), rot=(3, 4, r), col=PAPER, b=0)
def wall(a, b, h=.62):
    n = round(math.hypot(b[0] - a[0], b[1] - a[1]) / .8); r = random.Random(4)
    for i in range(n):
        t = (i + .5) / n; x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
        with K.on(x, y, rz=math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))): K.box(.82, .46, h * r.uniform(.9, 1.1) + .4, at=(0, 0, -.4), col=r.choice(['stone', 'granite', 'putty']), b=0)
wall((-13.6, -80.4), (-7.8, -80.6)); wall((-4.6, -80.5), (2.6, -79.8)); K.trees('bush', [(-12.4, -79.3), (3.6, -78.6)]); K.tree('oak', 1.2, -76.6, .9)
for i, r in enumerate((0, 3.4)):                                                    # loose pages over the road
    with K.part(f'sheet{i}', 12 - 3 * i, -86 + i, ground(12 - 3 * i, -86 + i) + 1.2 + .4 * i): K.box(.5, .68, .03, rot=(12, 8 + 6 * i, 0), col=PAPER, b=0)
    pts = [(-5, -79.5, 1.0), (2, -82 - i, 2.2 + .5 * i), (10 + 2 * i, -85, 1.5 + .6 * i), (15 + i, -88.5, 2.6), (7, -90 + i, 3.4 + .4 * i), (-1, -87, 2.4), (-8 - i, -83, 3.0)]
    K.act(f'sheet{i}', 'path', points=[(x, y, ground(x, y) + z) for x, y, z in pts], seconds=13 + 2 * i, phase=r * 2.2)

# ------------------------------------------------------------------ the construction site without a name
CX, CY, CH, ROOTS = -29.2, -133.2, 21.2, {}
def rest_of(u):
    m = Matrix.Translation(u.at) @ Euler([math.radians(a) for a in u.rot]).to_matrix().to_4x4()
    if not u.parent: return m
    b = ROOTS[u.parent].copy(); return b @ Matrix.Translation(Vector(u.at) * 1.3) @ Euler([math.radians(a) for a in u.rot]).to_matrix().to_4x4()
with K.at(CX, CY, CH - .7, k=1.3): K.bring('pure', at=(0, 0), h=0, turn=-146, inside=(3.2, 25.6, 12.6, 31.6), skip=('fall', 'run', 'weir', 'pool', 'paper'))
for n in [n for n in K.nodes if n.startswith('pure_')]:                                  # nothing moves in here: every piece is set down where it rests, as large as the rest of the lab
    u, S, R = K.nodes.pop(n), K.nodes['static'], None
    ROOTS[n] = R = rest_of(u); A = np.array(R)
    for p, q in zip(u.P, u.N): S.P.append((p @ (A[:3, :3] * 1.3).T + A[:3, 3]).astype('f4')); S.N.append((q @ A[:3, :3].T).astype('f4'))
    for key in ('C', 'gloss', 'glow', 'mat', 'small'): getattr(S, key).extend(getattr(u, key))
    for key in ('lamps', 'windows', 'panels', 'solids', 'spots', 'floors'):
        K.meta[key] = [q for q in K.meta[key] if q.get('node') != n]
with K.at(CX, CY, CH - .1, rz=-146 + 180):
    K.box(14.4, 9.4, .5, at=(0, .3, -.35), col='concrete', b=0)
rail = lambda a, b, r=.045, col='steel': K.tube([a, b], r, col=col, n=5, round=False)
with K.at(CX, CY, CH, rz=34):
    SW, SD, SH = 13.4, 9.0, 8.0
    with K.part('scaffold', 0, 0, 0):
        X = [-SW / 2 + SW * i / 5 for i in range(6)]; Y = [-SD / 2 + SD * i / 3 for i in range(4)]
        for x, y in [(x, y) for x in X for y in (Y[0], Y[-1])] + [(x, y) for x in (X[0], X[-1]) for y in Y[1:-1]]: K.box(.09, .09, SH + .9, at=(x, y, 0), col='silver', b=0)
        for z in (2.6, 5.2, 7.8):
            for y in (Y[0], Y[-1]): K.box(SW, .07, .07, at=(0, y, z), col='silver', b=0); K.box(SW, .07, .07, at=(0, y, z + 1), col='silver', b=0); K.box(SW + .4, .8, .07, at=(0, y * 1.06, z - .08), col='pine', b=0)
            for x in (X[0], X[-1]): K.box(.07, SD, .07, at=(x, 0, z), col='silver', b=0); K.box(.07, SD, .07, at=(x, 0, z + 1), col='silver', b=0)
        for i in range(5):
            if i % 2 == 0: K.box(.06, .06, 3.7, at=((X[i] + X[i + 1]) / 2, Y[-1] + .1, 1.3), rot=(0, 45, 0), col='silver', b=0, mid=True)
    # the sheets: they hang from the top, and fall when somebody comes who drives past Wall Street
    for name, faces, wait in (('sheetA', (('x', Y[-1] + .5),), 0), ('sheetB', (('y', X[0] - .4), ('y', X[-1] + .4)), .4)):
        with K.part(name, 0, 0, 0):
            for ax, o in faces:
                n = 5 if ax == 'x' else 3; ln = (SW if ax == 'x' else SD) / n
                for i in range(n):
                    q = -(SW if ax == 'x' else SD) / 2 + ln * (i + .5); at = (q, o, .3) if ax == 'x' else (o, q, .3); K.box(ln - .12 if ax == 'x' else .06, .06 if ax == 'x' else ln - .12, SH - .4, at=at, col=('#e9e2d2', '#dcd4c2')[i % 2], m='cloth', b=0)
        K.act(name, 'keys', when=749, wait=wait, keys=[{'t': 0, 'at': (0, 0, 0), 'show': 1}, {'t': .25, 'at': (0, 0, .15), 'show': 1}, {'t': 1.1, 'at': (0, 0, -8.6), 'show': 1}, {'t': 1.2, 'at': (0, 0, -8.6), 'show': 0}])
    K.act('scaffold', 'keys', when=749, wait=1.2, keys=[{'t': 0, 'at': (0, 0, 0), 'show': 1}, {'t': 1.7, 'at': (0, 0, -9.4), 'show': 1}, {'t': 1.8, 'at': (0, 0, -9.4), 'show': 0}])
with K.on(-35.0, -127.0, rz=164):                                                        # its board: posts, a frame, and nothing on it
    for x in (-2.5, 2.5): K.box(.18, .18, 3.0, at=(x, .1, -.4), col='oak', b=0)
    K.box(6.2, .12, 1.9, at=(0, 0, .55), col='white', b=0)
    for z in (.45, 2.45): K.box(6.4, .2, .14, at=(0, 0, z), col='oak', b=0)
    K.solid(0, 0, 6.2, .5, h=2.5)
    with K.part('name', 0, -.1, 1.5): K.text('Pureflow', 1.5, .05, (0, 0, 0), col='#1f6fb0', font='cond', space=1.05)
    K.act('name', 'keys', when=749, wait=1.2, keys=[{'t': 0, 'show': 0, 'k': .6}, {'t': .1, 'show': 1, 'k': .6}, {'t': .5, 'show': 1, 'k': 1}])
with K.on(-21.6, -137.6):                                                                # crane
    K.box(3.4, 3.4, .8, at=(0, 0, -.4), col='concrete', b=0); H = 15.5
    for x in (.55, -.55):
        for y in (.55, -.55): K.box(.13, .13, H, at=(x, y, .3), col='mustard', b=0)
    for i in range(8):
        for a in (0, 90, 180, 270):
            with K.at(rz=a): K.box(.07, .07, 2.2, at=(0, -.55, 1.3 + 1.9 * i), rot=(0, 35 * (-1) ** i, 0), col='mustard', b=0, mid=True)
    with K.part('jib', 0, 0, H + .3, rz=150):
        K.box(1.5, 1.5, .4, col='mustard', b=0); K.box(1.1, 1.2, 1.5, at=(1.1, 0, -.3), col='white', b=0); K.window(1.1, .1, .8, .8, -.62, 'office', 1); K.box(.14, .14, 3.2, at=(0, 0, .4), col='mustard', b=0)
        for x in (.4, -.4): K.box(.12, 15, .12, at=(x, 7.3, .2), col='mustard', b=0)
        K.box(.12, 14, .12, at=(0, 7.0, 1.1), col='mustard', b=0); K.box(.9, 4.6, .14, at=(0, -2.6, .2), col='mustard', b=0); K.box(1.2, 1.3, 1.5, at=(0, -4.2, -.9), col='concrete', b=0)
        for i in range(9): K.box(.07, .07, 1.9, at=(0, 1.2 + 1.55 * i, .68), rot=(58 * (-1) ** i, 0, 0), col='mustard', b=0, mid=True)
        rail((0, .1, 3.5), (0, 11.5, 1.2), .04, 'char'); rail((0, -.1, 3.5), (0, -4.4, .5), .04, 'char'); rail((0, 10.4, .2), (0, 10.4, -4.6), .035, 'char')
        with K.at(0, 10.4, -5.0, rz=35): K.box(2.4, .1, 2.0, at=(0, 0, -2.0), col='signal', b=0); [K.box(*b, col='white', b=0) for b in ()]; rail((-1.1, 0, 0), (0, 0, .5), .03, 'char'); rail((1.1, 0, 0), (0, 0, .5), .03, 'char'); [K.box(.12, .16, 2.1, at=(x, 0, -2.05), col='white', b=0) for x in (-1.2, 0, 1.2)]; [K.box(2.5, .16, .12, at=(0, 0, z), col='white', b=0) for z in (-2.05, 0)]
    K.act('jib', 'swing', axis=(0, 0, 1), by=24, seconds=22)
with K.on(-24.2, -131.6, rz=20): 
    for i in range(3): P.parcel(K, 1.2, .8, .3, (0, 0, .3 * i), 4 * i, col='brick', tape='brick2', label=False)
for x, y in ((-39.4, -126.6), (-27.4, -126.6)):
    with K.on(x, y): K.box(.42, .42, .04, col='char', b=0); K.cyl(.17, .62, col='orange', r2=.04, n=10, b=0); K.cyl(.125, .14, at=(0, 0, .24), col='white', r2=.1, n=10, b=0)
with K.part('guard', -26.6, -129.6, ground(-26.6, -129.6), rz=160): K.figure(0, 0, 0, z=0, k=1.04, pose='halts', top='jacket', col='#ef6a2c', bands='#f6f3d2', trousers='#46557f', legs='wide', boots=1, shoes='#7a5238', gloves='#e8c46a', hat=('helmet', '#f7c531'), color='black', skin='tan')                   # steps back when the crane swings
K.act('guard', 'free')

# ------------------------------------------------------------------ the little wooden car: does not look at Wall Street
K.bring('valley', at=road_at(700, 1.6)[:2], only=('racer',), prefix='v_')
n = K.nodes['v_racer']; c = np.concatenate(n.C).reshape(-1, 3, 3).mean(1) ** (1 / 2.2) * 255; bear = np.zeros(len(c), bool)      # the seat is empty: the bear stays in the old island
for u in ((186, 126, 66), (162, 222, 252), (234, 186, 138), (42, 54, 78)): bear |= np.abs(c - u).max(1) < 11
for key in ('P', 'N', 'C', 'gloss', 'glow', 'mat', 'small'): setattr(n, key, [np.concatenate(getattr(n, key))[np.repeat(~bear, 3)]])
for n in [n for n in K.nodes if n.startswith('v_')]:                                     # its nose looks the other way than vehicles do here: turn the shape, not the path
    u = K.nodes[n]; u.P = [p * np.array([-1, -1, 1], 'f') for p in u.P]; u.N = [p * np.array([-1, -1, 1], 'f') for p in u.N]
    if u.parent: u.at = (-u.at[0], -u.at[1], u.at[2])
way = [road_at(s, 1.75)[:3] for s in range(697, 768, 7)] + [(-35.6, -121.6, ground(-35.6, -121.6)), (-31.8, -124.4, ground(-31.8, -124.4)), (-30.4, -127.9, ground(-30.4, -127.9))]
K.act('v_racer', 'keys', when='ring', wait=7.0, keys=[{'t': 0, 'show': 0}, {'t': .02, 'show': 1}])
K.act('v_racer', 'path', points=[(x, y, z + .06) for x, y, z in way], seconds=7.5, loop=False, when='ring', wait=7.0)

# ------------------------------------------------------------------ what a car bumps into. None on roads, lanes and pads, none in anything that moves away
def solids(x, y, rz, *S):
    with K.on(x, y, rz=rz):
        for sx, sy, w, d, h in S: K.solid(sx, sy, w, d, h=h)
solids(-12.5, -108.6, 0, (0, 0, 20.6, 8.6, 9), (0, 4.6, 6, 3.6, 7.6), (8.4, 5.0, 4.8, 3.6, 3.4)); solids(-25.4, -107.3, -14, (1.65, 0, 4.7, 8.4, 5))
solids(.6, -105.6, 0, (0, 0, 2.7, 2.7, 13)); solids(-13, -99.2, 0, (-9.6, 1.4, 3.3, 1.3, 1), (7.2, 1.4, 3.3, 1.3, 1), (-5.2, 2.0, 2, .8, .9)); solids(3.2, -92.2, 168, (.5, 0, 5.6, .9, 1.6))
for x, y, turn in ((-27.6, -81.9, 101), (-26.4, -95.6, 84)): solids(x, y, turn, (-1.7, .14, .4, 0, 4), (1.7, .14, .4, 0, 4))
solids(-41.5, -125.8, -145, (0, 0, 3.9, .4, 2)); solids(-83.2, -55.8, 55, (0, 0, 3.6, .4, 3.4)); solids(-20.8, -94.6, 0, (0, 0, .4, 0, 3.4))
solids(9, -104, 0, (-5.2, -2.6, 1.9, 4.4, 1.4), (2.9, -2.6, 1.9, 4.4, 1.4), (5.7, -2.5, 1.9, 4.4, 1.4)); solids(6.7, -100.6, 62, (0, 0, 2.1, 6.2, 2))
solids(-6.4, -77.2, 0, (0, 0, 2.0, 1.1, 1)); solids(-10.7, -80.5, -2, (0, 0, 6, .6, .7)); solids(-1.0, -80.15, 5.5, (0, 0, 7.2, .6, .7))
solids(-21.6, -137.6, 0, (0, 0, 3.4, 3.4, 16)); solids(-24.2, -131.6, 20, (0, 0, 1.3, .9, .9))

# ------------------------------------------------------------------ the rest of the plateau
def guard(s0, s1, side, step=4):
    P0 = None
    for s in range(s0, s1 + 1, step):
        x, y, h, t = road_at(s, side); h = max(ground(x, y), h - .5)
        with K.at(x, y, h, t): K.box(.12, .16, .95, at=(0, 0, -.25), col='steel', b=0)
        if P0: K.mesh([(P0[0], P0[1], P0[2] + .42), (x, y, h + .42), (x, y, h + .72), (P0[0], P0[1], P0[2] + .72)], [(0, 1, 2, 3)], col='silver', m='metal'); K.mesh([(P0[0], P0[1], P0[2] + .72), (x, y, h + .72), (x, y, h + .42), (P0[0], P0[1], P0[2] + .42)], [(0, 1, 2, 3)], col='silver', m='metal')
        P0 = (x, y, h)
guard(672, 700, 3.6); guard(792, 824, 4.2)
with K.along(806, 6.0, turn=0):                                                         # the next exit
    for x in (-1.2, 1.2): K.box(.14, .14, 3.4, at=(x, .12, -.3), col='steel', b=0)
    K.plate(3.6, 1.7, .1, .16, at=(0, 0, 2.3), col='white', b=0); K.plate(3.4, 1.5, .1, .12, at=(0, -.05, 2.3), col=GREEN, b=0); K.text('Texas', .86, .05, (-.4, -.13, 2.34), col='white', font='cond', space=1.05)
    with K.at(1.15, -.13, 2.2): K.box(.12, .05, .7, at=(0, 0, -.35), col='white', b=0); K.slab([(-.28, .2), (.28, .2), (0, .58)], .05, col='white', b=0)
K.scatter(['oak', 'oak', 'poplar'], -6, -116.5, 7, 6, away=3.4, seed=5); K.scatter('oak', 22, -97, 9, 6, away=5, seed=2); K.trees('oak', [(29, -89)]); K.trees('poplar', [(17.6, -99), (17.8, -103), (17.8, -107), (17.6, -111)])
K.scatter(['oak', 'bush', 'mesquite'], 8, -131, 10, 7, away=5, seed=8); K.trees('mesquite', [(22, -127.5), (16.6, -112.6), (26, -112.8)]); K.scatter('bush', -6, -133, 8, 4, away=5, seed=3)
K.save()
