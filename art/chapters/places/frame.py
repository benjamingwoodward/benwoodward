"""The start: driveway, the little wooden car, the road in chalk, the first signpost, the garden behind. The Defender itself is drawn by the viewer at road meter 3."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from place import *
import parts as P
FROM = 3

def woodcar(k, x, y, z, turn, name='woodcar'):
    """The wooden car after the photo: the model of the first island (pack valley, node racer) without the bear that sits in it. Middle at a plan point, nose along `turn` (0 = north, like +y of K.along).
    A part with two axles as parts of its own (<name>_f, <name>_b), so it can roll. For every chapter in which the wooden car appears."""
    A = np.load(os.path.join(OLD_BUILD, 'valley.npz')); flip = np.array([-1, -1, 1], 'f4')
    def put_in(src):
        C = A[src + '/C'].reshape(-1, 3, 3)[:, 0]; keep = np.ones(len(C), bool)
        if src == 'racer':
            for bear in ((.485, .191, .050), (.025, .033, .080), (.814, .527, .254)): keep &= np.abs(C - bear).max(1) > .012
        each = np.repeat(keep, 3); u = k.cur; u.P.append(A[src + '/P'][each] * flip); u.N.append(A[src + '/N'][each] * flip)
        for key in ('C', 'gloss', 'glow', 'mat', 'small'): getattr(u, key).append(A[f'{src}/{key}'][each])
    with k.at(x, y, z, turn):
        with k.part(name):
            put_in('racer'); k.box(.62, .5, .10, at=(0, -.28, .56), col='pine', b=0); k.box(.62, .09, .62, at=(0, -.55, .56), rot=(12, 0, 0), col='pine', b=0)      # the empty seat
            for end, y_ in (('f', .85), ('b', -.85)):
                with k.part(f'{name}_{end}', 0, y_, .336): put_in('wheels_' + end)

def fingerpost(k, boards, h=3.2):
    """A post with boards that end in a point. boards: (words, height, turn, which way it points). A board faces -y before it is turned."""
    k.box(.17, .17, h, col='walnut', b=0); k.box(.27, .27, .08, at=(0, 0, h), col='graph', b=0)
    for words, z, turn, way in boards:
        l = len(words) * .45 + .95
        with k.at(0, 0, z, turn): k.slab([(-.25 * way, -.42), (-.25 * way, .42), (way * (l - .5), .42), (way * l, 0), (way * (l - .5), -.42)], .07, at=(0, -.13, 0), col='white', b=0); k.text(words, .64, d=.05, at=(way * (l - .6) / 2, -.18, 0), col='navy', font='bold')

def build():
    K = Place('frame'); z0, t0 = road_at(FROM)[2:]
    with K.along(FROM, 0, level=True):                                # +y: down the road (west), +x: the sea side, z = 0: the road
        K.box(10.4, 14.6, .5, at=(-.3, -1.9, -.44), col='#8d8993', m='plaster', b=0)                            # the level driveway: calm and darker than chalk
        K.box(10.4, .4, .16, at=(-.3, -9.3, -.02), col='stone', b=0)
        q = random.Random(4)                                                                                    # dry stone wall that holds it on the sea side and around the front corner, low enough to look over: long stones, three courses
        for c in range(4):
            y = -9.3 - .5 * (c % 2); tone = ['stone', 'granite', 'stone', 'granite'][c]
            while y < 5.5:
                w = min(q.uniform(1.7, 2.9), 5.75 - y); K.box(.56 - .05 * (c % 2), w - .05, .46, at=(5.1, y + w / 2, -1.62 + c * .46), col=tone if q.random() < .82 else 'stone2', m='stone', b=0, j=.04); y += w
            K.box(2.6 - .3 * (c % 2), .5, .46 if c < 3 else .27, at=(3.75 + .15 * (c % 2), 5.5, -1.62 + c * .46), col=tone, m='stone', b=0)
        K.solid(5.1, -1.9, .6, 15, h=1.2, z=-.6)
        # the chalk: a battery of 7.5 volts, a line that leaves it, and the road that the line becomes. The wooden car stands on it
        def chalk(p, w=.16):
            for a, b in zip(p, p[1:]):
                l = math.hypot(b[0] - a[0], b[1] - a[1]); K.box(w, l + .04, .05, at=((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, .05), rot=(0, 0, math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])) - 90), col='white', b=0)
        chalk([(2.05, -8.75), (4.5, -8.65), (4.46, -6.62), (2.1, -6.7), (2.05, -8.75)]); chalk([(2.6, -6.6), (2.6, -6.3)], .34); K.text('7.5 V', .95, d=.05, at=(3.28, -7.68, .09), rot=(0, 0, 0), col='white', font='bold')
        chalk([(3.5, -6.6), (3.52, -5.6), (3.42, -4.6), (3.5, -4.0)])
        for s in (1, -1): chalk([(3.5, -4.0), (3.5 + s * .4, -3.5), (3.5 + s * .82, -2.7), (3.5 + s * .85, 0)] + ([(4.12, 1.5), (3.6, 3.4), (2.75, 5.0)] if s > 0 else []))
        for i in range(6): u = max(0, i - 3); chalk([(3.5 - .09 * u * u, -3.0 + i), (3.5 - .09 * (u + .45) ** 2, -2.55 + i)])
        K.box(.14, .34, .09, at=(4.42, -5.6, .06), rot=(0, 0, 30), col='white', b=0); K.box(.12, .3, .09, at=(4.5, -5.2, .06), rot=(0, 0, -50), col='rose', b=0)       # the chalk that is left
    # the wooden car. When the Defender leaves it rolls after it to the end of the driveway
    a = road_at(FROM - .2, 3.5); woodcar(K, a[0], a[1], z0 + .06, t0)
    K.act('woodcar', 'keys', when=FROM + .4, keys=[{'t': 0, 'at': (0, 0, 0), 'rz': 0}, *[{'t': t, 'at': (-math.sin(math.radians(t0)) * v + math.cos(math.radians(t0)) * u, math.cos(math.radians(t0)) * v + math.sin(math.radians(t0)) * u, -.01 * v), 'rz': r} for t, u, v, r in ((1.0, -.08, .7, 6), (2.0, -.42, 2.1, 15), (3.1, -1.1, 3.9, 20), (4.4, -1.7, 5.2, 14), (120, -1.7, 5.2, 14))], {'t': 120.1, 'at': (0, 0, 0), 'rz': 0}])
    K.act('woodcar', 'keys', when=92, keys=[{'t': 0, 'show': 1}, {'t': .1, 'show': 0}])                                                  # from the harbor on it is ahead of the Defender: at the workshop, at the crossroads, at the summit
    for e in 'fb': K.act('woodcar_' + e, 'keys', when=FROM + .4, keys=[{'t': 0, 'rx': 0}, {'t': 4.4, 'rx': -887}, {'t': 120, 'rx': -887}, {'t': 120.1, 'rx': 0}])
    # home, and everywhere else
    with K.along(20, -7.8, turn=0): K.solid(0, 0, .5, h=3); fingerpost(K, [('HOME', 3.0, 14, -1), ('ELSEWHERE', 2.0, -10, 1)], h=3.55)
    # the garden behind the driveway: fence, washing line, two apple trees. Nothing behind the car for 12 m
    fx = [(17.5, 131.6), (20.5, 130.6), (23.5, 129), (26, 126.6), (27.4, 123.6), (27.8, 120.4)]
    for (ax, ay), (bx, by) in zip(fx, fx[1:]):
        l, t = math.hypot(bx - ax, by - ay), math.degrees(math.atan2(by - ay, bx - ax)); mid = ((ax + bx) / 2, (ay + by) / 2); g = min(ground(ax, ay), ground(bx, by))
        with K.at(*mid, g, t):
            K.solid(0, 0, l, .2, h=1.2)
            for z in (.35, .75): K.box(l, .05, .1, at=(0, 0, z), col='white', b=0)
            for i in range(5): K.box(.1, .07, 1.05, at=(-l / 2 + (i + .5) * l / 5, 0, -.1), col='white', b=0)
    for x, y, k in ((24.4, 121.5, .8), (23.6, 125.6, .7)): K.tree('cherry', x, y, k)
    for x, y in ((29, 118), (31, 121.5), (30, 114.5), (33.5, 124)): K.tree('birch', x, y, 1.05)
    for x, y in ((14, 134.6), (17, 134.2), (-8.5, 139), (-13, 139.6), (-19, 139)): K.tree('bush', x, y, .8)
    K.save()
if __name__ == '__main__': build()
