"""The Arctic Circle: the finished Finnish town, and the few things the story adds to it.

New: the moment of nothing (only footprints), black ice that holds the sky, a station with a board of four phrases, somebody who walks to a door with a lantern,
photos in lit windows, a swept crosswalk that nobody expects, and the chapel on its ledge.
"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from place import *
import parts as P
K = Place('arctic')
q = random.Random(11)
b = next(p for p in json.load(open(island.LAYOUT))['road'] if isinstance(p, dict)); AT, TURN = b['at'], b.get('turn', 0)

# ---------------------------------------------------------------- the finished town, as one piece. Only the two photo boards and the flagpole in front of the cottage step aside
for n in ('town', 'river', 'market', 'church', 'forest', 'sauna', 'bridge'): K.bring(n, at=AT, turn=TURN)
K.bring('west', at=AT, turn=TURN, inside=(-80, -60, -40, -27.2), outside=(-66.6, -33.2, -61.7, -27.0))
K.bring('west', at=AT, turn=TURN, inside=(-80, -27.2, -40, 40), outside=(-66.6, -27.3, -60.3, -15.2))
def drop(*boxes):
    """Takes out of the finished town whatever lies in these boxes (x0, y0, x1, y1): rocks and heaps between the camera and the door."""
    inn = lambda x, y: any(a <= x <= c and b_ <= y <= d for a, b_, c, d in boxes); u = K.nodes['static']
    for i, V in enumerate(u.P):
        c = V.reshape(-1, 3, 3).mean(1); keep = np.ones(len(c), bool)
        for a, b_, x1, y1 in boxes: keep &= ~((c[:, 0] >= a) & (c[:, 0] <= x1) & (c[:, 1] >= b_) & (c[:, 1] <= y1))
        each = np.repeat(keep, 3)
        for key in ('P', 'N', 'C', 'gloss', 'glow', 'mat', 'small'): getattr(u, key)[i] = getattr(u, key)[i][each]
    K.meta['solids'] = [q_ for q_ in K.meta['solids'] if q_.get('node') != 'static' or not inn(*q_['at'][:2])]
def still(names):
    """Pieces that have come to rest become part of the place: one thing less that moves."""
    u = K.nodes['static']; todo = [n for n in K.nodes if any(n.startswith(m) for m in names)]
    for n in todo:
        M = np.array(K.rest(K.nodes[n])); w = K.nodes[n]
        for i in range(len(w.P)): u.P.append((w.P[i] @ M[:3, :3].T + M[:3, 3]).astype('f4')); u.N.append((w.N[i] @ M[:3, :3].T).astype('f4')); [getattr(u, k).append(getattr(w, k)[i]) for k in ('C', 'gloss', 'glow', 'mat', 'small')]
    for n in todo: del K.nodes[n]
    for key in ('lamps', 'windows', 'panels', 'solids', 'spots'): K.meta[key] = [q_ for q_ in K.meta[key] if q_.get('node') not in todo]
drop((-9.6, -43.6, -5.0, -40.2), (-3.2, -47.6, 1.2, -44.3), (-11.5, -49.0, -6.4, -44.6), (-12.5, -58, -5.2, -48.5))
OWN = len(K.nodes['static'].P)                                # from here on: what this chapter adds
NAMES = dict(roll='photo:rollerblades', temple='photo:temple', deer='photo:reindeer')
K.meta['panels'] = [dict(p, id=NAMES[p['id']]) for p in K.meta['panels'] if p['id'] in NAMES]
def deer(spot, kind='deer'):
    x, y, f = spot; K.bring('animals', at=(x, y), h=ground(x, y) + .06, turn=f, only=(kind + '_body',), prefix=f'a{len(K.nodes)}_')

smooth = lambda t: (lambda c: c * c * (3 - 2 * c))(max(0, min(1, t)))
def drift_at(x, y): return max(ground(x + a, y + b_) for a in (-.35, 0, .35) for b_ in (-.35, 0, .35)) + .13
def top(x, y): return drift_at(x, y) + .03 if y > 30 and x > 25 else ground(x, y) + .05

# ---------------------------------------------------------------- people and what they carry
def pair(name):
    """Two young men in dark overcoats with a lantern each, seen from behind, one half a step ahead. They look like everybody who goes from door to door in winter."""
    with K.part(name, 0, 0, 0), K.at(k=1.08):
        for x, y, coat, scarf, cap, lit in ((.25, .40, '#33425c', 'red', '#33425c', 1), (-.25, -.40, '#4a4152', 'candle', '#5b4636', 0)):
            with K.at(x, y, 0):
                for s, d in ((-1, .13), (1, -.11)): K.box(.15, .30, .13, at=(s * .11, d, 0), col='#3a2a2a', b=.03); K.tube([(s * .10, d - .06, .10), (s * .09, 0, .56)], .075, col='#26323f', n=6, m='cloth')
                K.lathe([(0, .46), (.28, .43), (.26, .80), (.22, 1.12), (.24, 1.32), (.13, 1.44), (0, 1.46)], col=coat, m='cloth', n=12)
                K.ball(.15, at=(0, .03, 1.58), k=(1, 1, 1.08), col='rose', n=2); K.ball(.165, at=(0, 0, 1.66), k=(1, 1.02, .82), col=cap, n=2, m='cloth')
                K.tube([(-.15, .03, 1.40), (0, .17, 1.35), (.15, .03, 1.40), (.02, -.18, 1.38), (-.15, .03, 1.40)], .08, col=scarf, n=6, m='cloth'); K.box(.15, .06, .46, at=(.07, -.23, .92), col=scarf, b=.02, m='cloth')
                far = 1 if lit else -1
                K.tube([(far * .19, .02, 1.26), (far * .33, .10, 1.06), (far * .44, .22, .98)], .065, col=coat, n=6, m='cloth'); K.tube([(far * -.20, .02, 1.26), (far * -.30, -.06, 1.00), (far * -.26, .06, .80)], .065, col=coat, n=6, m='cloth')
                with K.at(far * .48, .24, .36, k=1.5): lantern(lit=lit)
def lantern(p=1.0, lit=1):
    K.box(.20, .20, .05, col='char', b=0); K.box(.16, .16, .24, at=(0, 0, .05), col='candle', b=.02, glow=1, m='led'); K.box(.21, .21, .05, at=(0, 0, .29), col='char', b=0); K.tube([(-.08, 0, .33), (0, 0, .48), (.08, 0, .33)], .02, col='char', n=4)
    if lit: K.lamp(0, 0, .2, 12, 'candle', p * 2.4, .28, 2.4)
def fellow(x, y, z, rz, coat='#26303f', shirt=False, arm=0, skin='rose', hair=None):
    """One of the two: dark overcoat in winter, white shirt and tie in summer."""
    with K.at(x, y, z, rz=rz):
        if shirt:                                                  # on rollerblades: knees a little bent, one skate ahead, wheels one can count
            for s in (-1, 1):
                y1 = s * (.26 if arm else -.22); K.tube([(s * .10, 0, .92), (s * .12, y1 * .5 - .08, .56), (s * .11, y1, .20)], .085, col='#2a2d36' if not arm else '#8d7a58', n=7, m='cloth')
                K.box(.13, .22, .24, at=(s * .11, y1, .10), col='char', b=.03); K.box(.12, .36, .09, at=(s * .11, y1 - .04, .07), col='char', b=.02); K.box(.04, .42, .05, at=(s * .11, y1 - .04, .03), col='steel', b=0)
                for i in range(4): K.cyl(.055, .06, at=(s * .11 - .03, y1 - .22 + .12 * i, .01), rot=(0, 90, 0), col='signal', n=8, b=0)
            with K.at(0, 0, .90, rx=8):
                K.lathe([(0, 0), (.19, .01), (.21, .30), (.24, .50), (.10, .60), (0, .61)], col='white', m='cloth', n=10); K.tube([(0, -.21, .50), (.03, -.30, .28), (.07, -.42, .10)], .045, col='navy' if arm else 'red', n=5); K.box(.11, .03, .07, at=(.11, -.225, .36), col='char', b=0)
                for s in (-1, 1): K.tube([(s * .22, 0, .50), (s * .34, s * .10, .26), (s * .30, s * .30, .08)] if not arm else [(s * .22, 0, .50), (s * .44, -.02, .36), (s * .66, -.04, .42)], .058, col='white', n=6, m='cloth'); K.ball(.06, at=(s * .30, s * .30, .06) if not arm else (s * .70, -.04, .43), col='rose', n=1)
                K.ball(.135, at=(0, -.02, .76), col='rose', n=2); K.ball(.145, at=(0, .025, .80), k=(1, 1, .8), col='walnut' if arm else 'hay', n=2)
            return
        for s in (-1, 1): K.box(.15, .17, .84, at=(s * .10, 0, .04), col='#2a2d36', b=.03)
        K.lathe([(0, .42), (.29, .42), (.24, .95), (.26, 1.32), (.12, 1.46), (0, 1.47)], col=coat, m='cloth', n=10)
        for s in (-1, 1): K.tube([(s * .23, 0, 1.32), (s * .33, -.05, 1.05), (s * .28, -.12, .82)], .065, col=coat, n=6, m='cloth')
        K.ball(.135, at=(0, 0, 1.60), col=skin, n=2); K.ball(.145, at=(0, .03, 1.64), k=(1, 1, .8), col=hair or ('walnut' if coat != '#26303f' else 'hay'), n=2)

# ---------------------------------------------------------------- footprints
def print_(x, y, u, v):
    """One dent, .13 x .32 m: a sole and a heel, a little darker than the snow."""
    for (d0, a, l) in ((.06, .085, .125), (-.135, .068, .07)):
        cx_, cy_ = x + u * d0, y + v * d0; K.mesh([(cx_ + u * l * math.cos(t) - v * a * math.sin(t), cy_ + v * l * math.cos(t) + u * a * math.sin(t), snow_at(cx_, cy_) + .028) for t in (i / 7 * 2 * math.pi for i in range(7))], [tuple(range(7))], col='#5c74ad', m='snow')
def prints(P, step=.62, side=.11):
    """Pressed into fresh snow along a line of points, left and right in turn."""
    n = 0; carry = 0
    for (x0, y0), (x1, y1) in zip(P, P[1:]):
        d = math.hypot(x1 - x0, y1 - y0); u, v = (x1 - x0) / d, (y1 - y0) / d; t = carry
        while t < d:
            s = side if n % 2 else -side; x, y = x0 + u * t - v * s, y0 + v * t + u * s
            print_(x, y, u, v); t += step * q.uniform(.92, 1.08); n += 1
        carry = t - d

# ---------------------------------------------------------------- the cottage on the west bank gets a second door, toward the open snow
CX, CY, CR = AT[0] - 11.4, AT[1] - 6.4, 166                    # where the cottage stands
DOOR = lambda u, v: (CX + math.cos(math.radians(CR)) * u - math.sin(math.radians(CR)) * v, CY + math.sin(math.radians(CR)) * u + math.cos(math.radians(CR)) * v)      # its own frame: u toward the west wall, v toward its back
DX, DY = DOOR(0, 1.50); FLOOR = 1.62                          # in the blank gable, toward the water and the camera
WAY = [(-8.4, -31.0), (-8.3, -35.0), (-7.7, -39.0), (-6.9, -42.6), (-5.6, -45.4), (-3.9, -46.7), DOOR(1.55, 2.7)]     # round the house to the step
def off_way(x, y):
    best = 99
    for (x0, y0), (x1, y1) in zip(WAY[1:], WAY[2:]):
        l = (x1 - x0) ** 2 + (y1 - y0) ** 2; t = max(0, min(1, ((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / l)); best = min(best, math.hypot(x - x0 - t * (x1 - x0), y - y0 - t * (y1 - y0)))
    return best
def snow_at(x, y):
    """The snow as it lies around the red house: up to the step, flat where somebody walks, one broad white slope down to the water."""
    g = top(x, y)
    if not (-14 < x < 4.5 and -55 < y < -29.5): return g
    d = math.hypot(x - DX, y - DY); w = off_way(x, y); k = max(smooth((8.6 - d) / 6.6), .92 * smooth((4.2 - w) / 2.6)) * smooth((y + 55) / 3) * smooth((x + 14) / 2.5) * smooth((-29.5 - y) / 3); h = FLOOR - .20 - .075 * d
    return max(g, g * (1 - k) + h * k)
def apron():
    n0, m0 = 33, 45; xs, ys = [-14.2 + .57 * i for i in range(n0)], [-55.2 + .57 * i for i in range(m0)]; V = []; F = []
    for y in ys:
        for x in xs: r = snow_at(x, y) - top(x, y); V.append((x, y, snow_at(x, y) - .02 - .35 * smooth(1 - r / .12)))
    for j in range(m0 - 1):
        for i in range(n0 - 1):
            c = [V[j * n0 + i], V[j * n0 + i + 1], V[(j + 1) * n0 + i + 1], V[(j + 1) * n0 + i]]
            if min(from_road(*p[:2]) for p in c) > 2.75 and max(snow_at(*p[:2]) - top(*p[:2]) for p in c) > .02: F.append((j * n0 + i, j * n0 + i + 1, (j + 1) * n0 + i + 1, (j + 1) * n0 + i))
    K.mesh(V, F, col='snow', m='snow', smooth=180)
apron()
with K.at(DX, DY, FLOOR, rz=CR + 180):                         # front (-y) looks south over the water, away from the wall
    K.box(1.18, .10, 2.10, at=(0, .06, 0), col='white', b=.01, m='wood')
    K.box(.92, .06, 1.94, at=(0, .0, .03), col='#ffcf8a', b=0, m='led', glow=.9)                      # the lit room behind it
    K.box(1.34, .30, .10, at=(0, -.02, 2.10), col='white', b=.02, m='wood'); K.box(1.44, .46, .16, at=(0, -.06, 2.19), col='snow', b=.06, m='snow')
    K.box(1.3, .62, .14, at=(0, -.36, -.17), col='stone', b=.03, m='stone')
    with K.at(.86, -.02, 1.55): K.box(.05, .16, .05, at=(0, -.08, .30), col='char', b=0); K.box(.14, .14, .22, at=(0, -.16, .06), col='lamp', b=.02, glow=1, m='led'); K.lamp(0, -.2, .2, 4, 'lamp', .45, .1)
    with K.part('door', .47, -.07, .03):                       # the leaf, on its hinge, opens away from the camera
        K.box(.94, .055, 1.94, at=(-.47, 0, 0), col='teal', b=.01, m='boards')
        for z in (.18, 1.05): K.box(.62, .03, .62, at=(-.47, -.03, z), col='#3c7f7d', b=.01, m='wood')
        K.ball(.045, at=(-.84, -.07, .98), col='gold', n=1, m='metal')
    with K.part('spill', 0, -.15, -.12):                       # the light that falls out onto the snow
        o = Vector(K.nodes['spill'].at); R = Euler([math.radians(a) for a in K.nodes['spill'].rot]).to_matrix()
        for j, far in enumerate((4.3, 5.1, 5.7, 5.4, 6.0, 5.2, 4.5)):                   # seven strokes side by side, each as long as it likes
            V = []; u0, u1 = -1 + 2 * j / 7, -1 + 2 * (j + 1) / 7; n = 10
            for i in range(n + 1):
                t = i / n; d = .45 + far * t; w = .52 + .29 * d; thin = 1.02 - .62 * max(0, (t - .55) / .45) ** 1.6; m = (u0 + u1) / 2
                for u in (m - (u1 - u0) / 2 * thin, m + (u1 - u0) / 2 * thin): p = o + R @ Vector((u * w, -d, 0)); V.append((u * w, -d, snow_at(p.x, p.y) + .035 - o.z))
            K.mesh(V, [(i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1) for i in range(n)], col='#ffdca6', m='snow', glow=.34, smooth=180)
        K.lamp(0, -.5, 1.5, 10, 'lamp', 2.4, .02, 0)
    with K.part('host', 0, -.20, .02), K.at(k=.98):             # who lives there stands in front of the light, so they are dark from head to foot. A thick cardigan, wool socks, and both hands on a cup of coffee
        for s in (-1, 1): K.box(.16, .28, .12, at=(s * .11, -.04, 0), col='#8c5a3c', b=.04, m='cloth'); K.tube([(s * .11, 0, .08), (s * .10, 0, .80)], .085, col='#2a2d36', n=7, m='cloth')
        K.lathe([(0, .66), (.25, .68), (.27, .95), (.25, 1.25), (.13, 1.42), (0, 1.43)], col='#6b3f33', m='cloth', n=12)
        for s in (-1, 1): K.tube([(s * .22, 0, 1.28), (s * .32, -.10, 1.02), (s * .07, -.29, 1.02)], .07, col='#6b3f33', n=6, m='cloth')
        K.cyl(.05, .10, at=(0, -.31, .99), col='white', n=10, b=.01); K.ball(.14, at=(0, 0, 1.56), col='#a8643f', n=2); K.ball(.15, at=(0, .04, 1.61), k=(1, 1, .8), col='#b9b2a6', n=2)
K.solid(CX - .55, CY - .6, 3.0, 3.0, 3)
# the stop, second by second: 0 to 2.3 the wide view, they walk; 1.7 the latch, and the door opens by a hand; 2.3 to 3.5 the picture moves in; 3.3 they stand on the snow in front of it,
# and somebody looks at them for a moment; then it opens all the way; 4.9 they go in; it stays open while the camera is there
OPEN, IN = 1.7, 4.9
K.act('door', 'keys', when='ring', wait=OPEN, keys=[{'t': 0, 'rz': 0}, {'t': .35, 'rz': 24}, {'t': 1.75, 'rz': 27}, {'t': 2.75, 'rz': 112}, {'t': 12, 'rz': 112}, {'t': 13.4, 'rz': 0}])
K.act('spill', 'keys', when='ring', wait=OPEN + .05, keys=[{'t': 0, 'k': .02, 'show': 0, 'light': 0}, {'t': .1, 'show': 1, 'k': .08, 'light': .2}, {'t': .5, 'k': .28, 'light': .3, 'show': 1}, {'t': 1.7, 'k': .3, 'light': .3, 'show': 1}, {'t': 2.8, 'k': 1, 'light': 1, 'show': 1}, {'t': 12, 'k': 1, 'light': 1, 'show': 1}, {'t': 13.2, 'k': .05, 'light': 0, 'show': 1}, {'t': 13.3, 'k': .02, 'light': 0, 'show': 0}])
K.act('host', 'keys', when='ring', wait=OPEN, keys=[{'t': 0, 'at': (.12, .55, 0), 'show': 0}, {'t': .1, 'at': (.12, .45, 0), 'show': 1}, {'t': .6, 'at': (.12, 0, 0), 'show': 1}, {'t': 1.9, 'at': (.12, 0, 0), 'show': 1}, {'t': 3.0, 'at': (-.30, .55, 0), 'show': 1}, {'t': 3.5, 'at': (-.34, .85, 0), 'show': 1}, {'t': 12, 'at': (-.34, .85, 0), 'show': 0}])

# their way: out of the canyon, along the bank, always ahead of the car, and to that door
FAR = [road_at(s, 3.5)[:2] for s in range(312, 429, 3)]; NEAR = [(-8.0, -9.0), (-8.6, -14), (-8.9, -20), (-8.8, -26)] + WAY[:4]; LAST = WAY[3:]
FAR = [p for p in FAR if p[1] > -7.5] + [NEAR[0]]
back = lambda L: [(x - .75, y + .1) for x, y in reversed(L)]
three = lambda L: [(round(x, 2), round(y, 2), round(snow_at(x, y), 2)) for x, y in L]
STEP = [(*DOOR(1.55, 2.7), round(snow_at(*DOOR(1.55, 2.7)), 2)), (*DOOR(.4, 2.0), FLOOR - .04), (*DOOR(0, 1.0), FLOOR)]
pair('ahead'); K.act('ahead', 'path', when=316, seconds=16.2, loop=False, points=three(NEAR)); K.act('ahead', 'keys', when='ring', keys=[{'t': 0, 'show': 1, 'light': 1}, {'t': .03, 'show': 0, 'light': 0}])
pair('arrive'); K.act('arrive', 'path', when='ring', seconds=3.3, loop=False, points=three(LAST)); K.act('arrive', 'keys', when='ring', keys=[{'t': 0, 'show': 0, 'light': 0}, {'t': .03, 'show': 1, 'light': 1}, {'t': IN, 'show': 1, 'light': 1}, {'t': IN + .05, 'show': 0, 'light': 0}])
pair('enter'); K.act('enter', 'path', when='ring', wait=IN, seconds=1.5, loop=False, points=STEP); K.act('enter', 'keys', when='ring', wait=IN, keys=[{'t': 0, 'show': 0, 'light': 0}, {'t': .05, 'show': 1, 'light': 1}, {'t': 1.5, 'show': 1, 'light': 1}, {'t': 1.55, 'show': 0, 'light': 0}])
HOME = back(LAST)[:-1] + back(NEAR)[:-1] + [(x, y) for x, y in reversed(FAR) if True]
pair('return'); K.act('return', 'path', when=488, wait=9, seconds=118, loop=False, points=three([LAST[-1]] + HOME[1:])); K.act('return', 'keys', when=488, wait=9, keys=[{'t': 0, 'show': 0, 'light': 0}, {'t': .03, 'show': 1, 'light': 1}])
def beside(L, far):                                            # the same line, so many meters to the right of it
    out = []
    for i, (x, y) in enumerate(L):
        (x0, y0), (x1, y1) = L[max(i - 1, 0)], L[min(i + 1, len(L) - 1)]; d = math.hypot(x1 - x0, y1 - y0) or 1; out.append((x + (y1 - y0) / d * far, y - (x1 - x0) / d * far))
    return out
def upto(L, a, b_):                                            # a piece of a line, by its share of the length
    D = [0]; [D.append(D[-1] + math.dist(p, r)) for p, r in zip(L, L[1:])]; at = lambda t: next(tuple(p[i] + (r[i] - p[i]) * (t * D[-1] - d0) / (d1 - d0) for i in (0, 1)) for p, r, d0, d1 in zip(L, L[1:], D, D[1:]) if t * D[-1] <= d1 + 1e-6); return [at(a + (b_ - a) * i / 12) for i in range(13)]
for side in (-1, 1): prints(beside(FAR, side * .42))
for k, (way, start, secs, n) in enumerate(((NEAR, 316, 16.2, 3), (LAST, 'ring', 3.2, 1))):
    for i in range(n):
        with K.part(f'steps{k}{i}', 0, 0, 0): [prints(beside(upto(way, i / n, (i + 1) / n), side * .3)) for side in (-1, 1)]
        K.act(f'steps{k}{i}', 'keys', when=start, wait=secs * (i + .75) / n, keys=[{'t': 0, 'show': 0}, {'t': .05, 'show': 1}])

# ---------------------------------------------------------------- the snow closes in on both sides of the road: patches first, then everything white up to the walls
def drifts():
    """Laid on the ground in one sheet per side, from the edge of the road to the foot of the wall. In the first meters it is torn into patches."""
    on_lake = lambda x, y: (lambda u, v: (u / lk['rx']) ** 2 + (v / lk['ry']) ** 2 < 1.75)(*(lambda a, b_, c, s_: (a * c + b_ * s_, -a * s_ + b_ * c))(x - lk['at'][0], y - lk['at'][1], math.cos(math.radians(lk['rz'])), math.sin(math.radians(lk['rz']))))
    for side in (-1, 1):
        n, V, F = 7, [], []; S_ = [311 + 1.5 * j for j in range(42)]; wide = []
        for s in S_:                                              # how far it reaches: to where the rock begins to climb, or to the lake
            w, base = 2.6, ground(*road_at(s, side * 2.6)[:2])
            while w < 6.8:
                x, y = road_at(s, side * (w + .3))[:2]
                if ground(x, y) > base + 1.0 or ground(x, y) < base - .5 or on_lake(x, y): break
                w += .15
            wide.append(w)
        wide = [min(max(sum(wide[max(0, j - 2):j + 3]) / len(wide[max(0, j - 2):j + 3]), 2.75), 2.62 + 4.5 * smooth((S_[j] - 310) / 14)) for j in range(len(S_))]
        for s, w1 in zip(S_, wide):
            for i in range(n): x, y = road_at(s, side * (2.46 + (w1 - 2.46) * i / (n - 1)))[:2]; V.append((x, y, drift_at(x, y) - (.24 if i in (0, n - 1) else .05 if i in (1, n - 2) else 0)))
        F = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(len(S_) - 1) for i in range(n - 1)]
        f0 = F[60]; up = (V[f0[1]][0] - V[f0[0]][0]) * (V[f0[2]][1] - V[f0[0]][1]) - (V[f0[1]][1] - V[f0[0]][1]) * (V[f0[2]][0] - V[f0[0]][0]) > 0; K.mesh(V, F if up else [t[::-1] for t in F], col='snow', m='snow', smooth=180)
        for s, w, r in ((303, 3.3, .55), (306.5, 3.0, .7), (309, 3.7, .8)) if side < 0 else ((302, 3.1, .5), (305, 3.6, .75), (308.5, 3.1, .9)):       # the first patches
            x, y, _, a = road_at(s, side * w); m = 9; K.mesh([(x + r * (1.7 * math.cos(t) * math.cos(math.radians(a) + 1.57) - math.sin(t) * math.sin(math.radians(a) + 1.57)) * (1 + .18 * math.sin(t * 3 + s)), y + r * (1.7 * math.cos(t) * math.sin(math.radians(a) + 1.57) + math.sin(t) * math.cos(math.radians(a) + 1.57)) * (1 + .18 * math.sin(t * 3 + s)), drift_at(x, y) - .02) for t in (i / m * 2 * math.pi for i in range(m))], [tuple(range(m))], col='snow', m='snow')

# ---------------------------------------------------------------- black ice that holds the sky
lk = next(l for l in L['lakes'] if l['id'] == 'frozen')
drifts()
with K.at(*lk['at'], lk['h'] + .06, rz=lk['rz']):
    rx, ry = lk['rx'], lk['ry']; ring = lambda f, h, n=44, w=0: [(rx * f * math.cos(a) * (1 + w * math.sin(a * 5 + 1)), ry * f * math.sin(a) * (1 + w * math.sin(a * 5 + 1)), h) for a in (i / n * 2 * math.pi for i in range(n))]
    K.mesh(ring(.97, 0, w=.015), [tuple(range(44))], col='#0b1c40', m='ice', gloss=.95)
    A, B, C, D = ring(.93, .02, w=.03), ring(1.0, .24, w=.02), ring(1.10, .20, w=.03), ring(1.22, -.35, w=.02); V = A + B + C + D      # a soft rim of snow
    K.mesh(V, [(r * 44 + i, r * 44 + (i + 1) % 44, (r + 1) * 44 + (i + 1) % 44, (r + 1) * 44 + i) for r in range(3) for i in range(44)][::1], col='snow', m='snow', smooth=180)
    inside = lambda x, y, f=.88: (x / rx) ** 2 + (y / ry) ** 2 < f * f
    for band, (c0, shift, tall) in enumerate((('#2f9a86', 1.2, 4.6), ('#235f78', -3.4, 3.4))):                                  # northern lights upside down in the ice: strokes toward the road, of different length
        for i in range(40):
            y = -ry * .84 + i * ry * 1.68 / 39; x0 = shift + 1.5 * math.sin(y * .62 + band * 1.9) + .5 * math.sin(y * 1.7); l = tall * (.3 + .7 * abs(math.sin(y * 2.3 + band) * math.cos(y * .8)))
            P0 = [(x0, y - .085), (x0 + l, y - .03), (x0 + l, y + .03), (x0, y + .085)]
            if all(inside(*p) for p in P0): K.mesh([(u, v, .014 + .002 * band) for u, v in P0], [(0, 1, 2, 3)], col=c0, m='ice', gloss=.9)
    for i in range(80):
        a, d = q.uniform(0, 6.28), math.sqrt(q.random()) * .86; r = q.choice((.06, .06, .07, .10)); K.mesh([(rx * d * math.cos(a) + r * math.cos(t), ry * d * math.sin(a) + r * math.sin(t), .034) for t in (0, 1.05, 2.1, 3.14, 4.19, 5.24)], [tuple(range(6))], col='white', gloss=.9)
    def crack(x, y, a, l, w):
        while l > 0 and inside(x, y, .9):
            s = q.uniform(.7, 1.5); x1, y1 = x + math.cos(a) * s, y + math.sin(a) * s; K.mesh([(x - math.sin(a) * w, y + math.cos(a) * w, .02), (x + math.sin(a) * w, y - math.cos(a) * w, .02), (x1 + math.sin(a) * w * .8, y1 - math.cos(a) * w * .8, .02), (x1 - math.sin(a) * w * .8, y1 + math.cos(a) * w * .8, .02)], [(3, 2, 1, 0)][::1], col='ice', m='ice')
            if q.random() < .34 and w > .025: crack(x1, y1, a + q.choice((-1, 1)) * q.uniform(.6, 1.1), l * .5, w * .7)
            x, y, l, w, a = x1, y1, l - s, w * .93, a + q.uniform(-.35, .35)
    crack(8.6, -1.5, 2.7, 15, .05); crack(6.0, 3.2, 3.6, 9, .04); crack(-2, -5, 1.2, 6, .035)
    for a, r in ((.6, .55), (.75, .34), (2.7, .7), (3.9, .5), (4.05, .3)):
        K.rock(r, at=(rx * 1.07 * math.cos(a), ry * 1.07 * math.sin(a), .1), k=(1.2, 1, .7), col='slate', seed=int(a * 9)); K.ball(r * .85, at=(rx * 1.07 * math.cos(a), ry * 1.07 * math.sin(a), .1 + r * .45), k=(1.2, 1, .4), col='snow', n=2, m='snow')

# ---------------------------------------------------------------- the station: one lamp, one bench, rails that end in the snow
def station():
    W, D, H = 7.4, 3.5, 2.9
    K.box(13.6, 5.6, .55, at=(0, .2, -.2), col='stone2', b=.05, m='stone'); K.box(13.6, .34, .10, at=(0, -2.44, .32), col='granite', b=.02, m='stone'); K.box(13.3, 4.9, .14, at=(0, .45, .33), col='snow', b=.06, m='snow')
    with K.at(-1.3, 1.15, .42):
        with K.at(rz=90): P.gable(K, D, W, H, 38, col='#d9a94e', base='stone', trim='white'); P.roof(K, D, W, H, 38, over=(1.0, .45), col='char', snow=.26, seed=4, trim='white')
        for z in (.95, 2.86): K.box(W + .06, D + .06, .10, at=(0, 0, z), col='white', b=0, m='wood')
        with K.at(0, -D / 2, 0):
            P.door(K, 0, 1.0, 2.1, col='#6b4a34', glass=True, step=False); P.window(K, -2.3, 1.05, .85, 1.35, nx=2, nz=3, lit=1); P.window(K, 2.3, 1.05, .85, 1.35, nx=2, nz=3, lit=1)
            K.box(5.3, .10, .92, at=(0, -1.16, 2.18), col='white', b=.02); K.box(5.1, .05, .76, at=(0, -1.22, 2.26), col='navy', b=0); K.text('NAPAPIIRI', .56, d=.08, at=(0, -1.30, 2.42), col='#fff3d6', font='bold', space=1.1, glow=.6); K.lamp(0, -1.9, 3.0, 4, 'lamp', .5, .05, .2)
            with K.at(-1.05, -.75, 0): P.bench(K) if P.bench.__code__.co_argcount < 2 else P.bench(K, 1.2)
        for sx in (-1, 1):
            with K.at(sx * W / 2, 0, 0, rz=sx * 90): P.window(K, 0, 1.05, .85, 1.35, nx=2, nz=3, lit=.9 if sx < 0 else 0)
        P.chimney(K, 1.7, .3, 3.7, 1.5, .5, snow=.12, smoke='smoke')
        for x in (-3.3, -1.1, 1.1, 3.3): K.box(.12, .12, 2.45, at=(x, -D / 2 - .82, 0), col='white', b=.01, m='wood'); K.box(.09, .8, .09, at=(x, -D / 2 - .42, 2.42), col='white', b=0, m='wood')
    with K.at(4.9, -1.35, .42):                               # the one lamp, with a clock under it
        P.lamppost(K, 3.7, snow=True, r=14, p=1.9)
        for s in (0, 180):
            with K.at(0, 0, 2.55, rz=s + 25): K.cyl(.42, .10, at=(0, 0, 0), rot=(90, 0, 0), col='char', n=20, b=0); K.cyl(.36, .02, at=(0, -.10, 0), rot=(90, 0, 0), col='white', n=20, b=0); K.box(.04, .02, .27, at=(0, -.13, 0), col='char', b=0); K.box(.04, .02, .20, at=(.07, -.13, -.02), rot=(0, 110, 0), col='char', b=0)
    with K.at(5.6, .9, .42): K.box(.8, .5, .5, col='walnut', b=.05); K.box(.5, .36, .34, at=(.03, 0, .5), col='red', b=.05); K.box(.84, .54, .10, at=(0, 0, .82), col='snow', b=.05, m='snow')          # two suitcases that nobody has picked up
    for y in (-3.45, -4.45): K.box(17, .09, .13, at=(-1.2, y, .02), col='steel', b=0, m='metal')                                                                                                            # rails
    for i in range(22): K.box(.22, 1.7, .10, at=(-9.2 + i * .78, -3.95, -.04), col='bark', b=0, m='wood')
    with K.at(-9.4, -3.95, 0): [K.box(.16, .16, 1.1, at=(0, s * .55, -.1), col='bark', b=.01) for s in (-1, 1)]; K.box(.24, 1.9, .30, at=(.1, 0, .72), col='red', b=.03); K.box(.30, 1.96, .10, at=(.1, 0, 1.02), col='snow', b=.04, m='snow')
    with K.at(9.7, .9, -.42, rz=6):                           # the silent end of the harbor's joke: the white box for SOUTH AMERICA, half under snow
        K.box(5.8, 2.5, 2.6, col='ice', b=.03, m='metal'); K.solid(0, 0, 5.8, 2.5, 3)
        for q_ in (-1, 1): K.box(.16, .07, 2.4, at=(q_ * 2.75, -1.27, .1), col='white', b=0)
        for z in (.3, 2.1): K.box(5.4, .07, .12, at=(0, -1.27, z), col='white', b=0)
        K.text('SOUTH AMERICA', 1.0, .09, at=(0, -1.28, 1.42), col='navy', font='cond', space=1.06)
        K.box(6.1, 2.8, .34, at=(0, 0, 2.56), col='snow', b=.14, m='snow')
        for x, r, k_ in ((-2.7, .95, .7), (-1.3, .75, .55), (2.5, 1.15, .75), (1.2, .6, .5)): K.ball(r, at=(x, -1.55, -.02), k=(1.35, .8, k_), col='snow', n=2, m='snow')
    P.snow_heap(K, 1.0, at=(6.4, -4.3, -.32), kk=(1.5, 1.3, .6), seed=5); P.snow_heap(K, 1.0, at=(-10.6, -3.6, -.3), kk=(1.3, 1.4, .6), seed=8); P.snow_heap(K, .8, at=(6.9, 1.6, .1), seed=9)
with K.on(49.0, 23.9, rz=187): station(); K.solid(-1.3, 1.15, 7.6, 3.7, 4); K.solid(4.9, -1.35, .3); K.solid(-9.4, -3.95, .4, 2.0, 1.2)
# the board that says a whole evening in four lines. Finnish first, then it turns
LINES = (('HYVÄÄ ILTAA', 'GOOD EVENING'), ('EI KIITOS', 'NO, THANK YOU'), ('KIITOS', 'THANK YOU'), ('NÄKEMIIN', 'GOODBYE'))
bx, by = road_at(370, -4.9)[:2]; face = math.degrees(math.atan2(40 - by, 57 - bx)) + 90
with K.on(bx, by, rz=face):
    for s in (-1, 1): K.box(.16, .16, 3.95, at=(s * 2.28, .05, -.4), col='graph', b=.02, m='metal'); K.solid(s * 2.28, .05, .3)
    K.box(4.6, .10, 2.80, at=(0, .20, .74), col='navy', b=.03, m='metal'); K.box(4.8, .34, .10, at=(0, .06, 3.52), col='graph', b=.02, m='metal'); K.box(4.86, .46, .18, at=(0, .06, 3.60), col='snow', b=.08, m='snow')
    for i, (fi, en) in enumerate(LINES):
        with K.part(f'word{i}', 0, 0, 3.14 - i * .68):
            K.box(4.3, .07, .62, at=(0, 0, -.31), col='char', b=0); K.text(fi, .52, d=.09, at=(0, -.09, -.19), col='#fff3d6', font='bold', space=1.1, glow=.6)
            with K.at(rx=180): K.text(en, .52, d=.09, at=(0, -.09, -.19), col='#ffd08a', font='bold', space=1.1, glow=.6)
        K.act(f'word{i}', 'keys', when=341, wait=1.2 + i * .5, keys=[{'t': 0, 'rx': 0}, {'t': .45, 'rx': 180}])
    for x in (-1.4, 1.4): K.lamp(x, -.7, 3.4, 4.5, 'lamp', .6, .06, .3)
    for s in (-1, 1): K.ball(.42, at=(s * 2.28, 0, 0), k=(1, .9, .55), col='snow', n=2, m='snow')

# ---------------------------------------------------------------- reindeer: two stand in the wood, in no hurry
for s in ((25.3, 31.0, 40), (12.6, 11.2, 60)): deer(s)
deer((21.7, 31.3, 30), 'calf')
still([f'a{i}_' for i in range(400)])

# ---------------------------------------------------------------- photographs in lit windows across the river, and in the street
def photo_window(id, x, y, z, rz, w=1.5):
    h = w * 4 / 3
    with K.at(x, y, z, rz=rz):
        for s in (-1, 1): K.box(.13, .12, h + .26, at=(s * (w / 2 + .065), 0, -.13), col='white', b=.01, m='wood')
        for zz in (-.13, h): K.box(w + .26, .12, .13, at=(0, 0, zz), col='white', b=.01, m='wood')
        K.box(w, .04, h, at=(0, .02, 0), col='lamp', b=0, glow=.6); K.box(w + .5, .28, .10, at=(0, -.06, h + .13), col='snow', b=.04, m='snow'); K.photo(id, w - .10, h - .10, (0, -.03, h / 2)); K.lamp(0, -.8, h * .7, 4.5, 'lamp', .8, .05, .2)
photo_window('photo:snow', 14.90, -20.62, 2.95, -90, 1.5); photo_window('photo:tampere', 15.10, -11.75, 2.62, -91.5, 1.35)

# ---------------------------------------------------------------- the hidden one: a crosswalk swept clean, two white shirts, no snow on it
with K.on(30.5, -43.9, z=.12, rz=-48):
    K.box(8.6, 5.4, 1.5, at=(0, 0, -1.47), col='#5f8f3c', b=.03, m='plain')                                 # green grass all around, as if somebody had lifted the winter off
    K.box(7.2, 4.0, 1.5, at=(0, 0, -1.42), col='#8b8782', b=.02, m='plain')                                 # dry warm gray asphalt
    for i in range(4): K.box(1.05, .16, .03, at=(-2.6 + i * 1.74, 1.15, .08), col='gold', b=0)               # a yellow line
    for i in range(6): K.box(.46, 1.9, .03, at=(-2.35 + i * .94, -.55, .08), col='white', b=0)
    for s in (-1, 1): K.box(9.6, .62, 1.75, at=(0, s * 2.95, -1.5), col='snow', b=.16, m='snow') if s > 0 else [K.box(2.6, .55, 1.6, at=(q_ * 3.5, -2.95, -1.5), col='snow', b=.16, m='snow') for q_ in (-1, 1)]; K.box(.62, 6.4, 1.75, at=(s * 4.55, 0, -1.5), col='snow', b=.16, m='snow')
    for i in range(16): a = i * 2.4; x_, y_ = 3.95 * (1 if i % 2 else -1) * (1 - .1 * (i % 3)), 2.35 * math.sin(a); K.ball(.10, at=(x_, y_ if abs(x_) > 3.6 else 2.3, .16), k=(1, 1, .7), col='gold' if i % 3 else 'white', n=1)
    with K.at(0, 2.35, 0): P.lamppost(K, 3.9, snow=False, r=11, p=2.4); K.solid(0, 0, .3)
    K.lamp(0, -.2, 3.4, 9, 'lamp', 1.8, .02, 0)
    c = K.point(0, 0, .14)
with K.part('skates', *c): fellow(-.55, .30, .0, 180, shirt=True, arm=1); fellow(.50, -.62, .0, 180, shirt=True)
with K.at(*c, rz=-48): K.act('skates', 'path', seconds=10, points=[K.point(1.9 * math.cos(a), .5 * math.sin(a), 0) for a in (i / 12 * 2 * math.pi for i in range(12))])

# ---------------------------------------------------------------- the chapel on its ledge: black boards, one tall window, a door that stands open by a hand's width
def chapel():
    W, D, H, PITCH = 4.6, 7.4, 2.5, 56; rise = math.tan(math.radians(PITCH)) * W / 2
    K.box(W + 1.5, D + 1.9, .5, at=(0, 0, -.34), col='concrete', b=.03, m='stone')
    with K.at(0, 0, .14):
        P.gable(K, W, D, H, PITCH, col='#3a3433', base=None); P.roof(K, W, D, H, PITCH, over=(.12, .18), col='char', m='metal', snow=.14, seed=2, bare=.22)
        f = -D / 2
        for x in [-2.15 + .215 * i for i in range(21)]:          # upright battens, so that the front reads as wood
            h = H + (W / 2 - abs(x)) * math.tan(math.radians(PITCH)) - .16
            if not (-1.62 < x < -.32) and not (.28 < x < 1.12): K.box(.055, .05, h, at=(x, f - .02, .02), col='#4a4341', b=0, m='wood')
        K.window(.70, .12, .72, 3.62, f - .05, 'church', 1, spill=2.4)
        for s in (-1, 1): K.box(.09, .22, 3.8, at=(.70 + s * .405, f - .08, .05), col='pine', b=0, m='wood')
        for z in (.03, 3.76): K.box(.90, .24, .09, at=(.70, f - .08, z), col='pine', b=0, m='wood')
        for z in (1.3, 2.5): K.box(.72, .06, .05, at=(.70, f - .08, z), col='pine', b=0, m='wood')
        K.box(1.06, .06, 2.22, at=(-.97, f - .02, .04), col='#ffcf8a', b=0, glow=.9, m='led')                                     # light behind the door
        for s in (-1, 1): K.box(.10, .20, 2.32, at=(-.97 + s * .58, f - .06, .02), col='pine', b=0, m='wood')
        K.box(1.26, .22, .10, at=(-.97, f - .06, 2.32), col='pine', b=0, m='wood')
        with K.at(-1.50, f - .09, .05, rz=-22): K.box(1.05, .07, 2.18, at=(.525, 0, 0), col='pine', b=.01, m='boards'); K.box(.05, .10, .8, at=(.93, -.05, .72), col='char', b=0, m='metal')
        K.box(1.5, .8, .06, at=(-.97, f - .40, 2.62), col='char', b=.01, m='metal'); K.box(1.5, .8, .12, at=(-.97, f - .40, 2.68), col='snow', b=.05, m='snow'); K.box(.16, .16, .16, at=(-.97, f - .40, 2.44), col='lamp', b=.02, glow=1, m='led'); K.lamp(-.97, f - .5, 2.36, 7.5, 'lamp', 1.7, .1, .9); K.lamp(.70, f - 1.0, 1.6, 6, 'lamp', 1.0, .02, 0)
        with K.at(-W / 2, 0, 0, rz=-90): K.window(-.9, 1.0, 2.7, .95, -.03, 'church', 1, spill=1.4); [K.box(2.9, .16, .08, at=(-.9, -.05, z), col='pine', b=0, m='wood') for z in (.92, 1.95)]; [K.box(.08, .16, 1.1, at=(-.9 + s * 1.40, -.05, .92), col='pine', b=0, m='wood') for s in (-1, 1)]   # the long low window toward the bay and the town
        with K.at(-W / 2, 0, 0, rz=-90): K.box(3.0, .42, .08, at=(-.9, -.42, .42), col='pine', b=.02, m='wood'); [K.box(.10, .36, .5, at=(-.9 + s * 1.3, -.42, -.06), col='concrete', b=0) for s in (-1, 1)]
    for i in range(3): K.box(2.4 - .1 * i, .42, .16, at=(-.6, -D / 2 - 1.15 - .40 * (2 - i) + .1, -.34 + .16 * i), col='concrete', b=.02, m='stone')
cx, cy = -52.2, 20.7
with K.at(cx, cy, 15.12, rz=97): chapel(); K.solid(0, 0, 5.0, 7.8, 6)
def ledge_at(x, y): return ground(x, y)
snow_low = snow_at; path = [lane_at('chapel', s, 1.15)[:2] for s in range(5, 88, 2)] + [(-46.2, 21.0), (-47.2, 21.3)]
prints(path)
with K.on(-45.4, 20.6, z=.05):                                 # a cleared patch instead of a circle: here one stops
    n = 40; R0 = [(2.7 * math.cos(i / n * 2 * math.pi), 2.7 * math.sin(i / n * 2 * math.pi)) for i in range(n)]
    for i, (x, y) in enumerate(R0):
        if x > 2.2 or x < -2.45: continue
        K.ball(.36 + .06 * math.sin(i * 2.3), at=(x * 1.06, y * 1.06, .0), k=(1, 1, .55), col='snow', n=2, m='snow')
for x, y, k in ((-57.6, 24.6, .9), (-54.6, 26.4, 1.0), (-51.6, 26.6, .7)): K.tree('spruce', x, y, k)

# ---------------------------------------------------------------- snow poles on the bank, trees where the land needs them, a low wall of firs that hides what comes later
for s in range(364, 420, 8):
    x, y = road_at(s, 3.05)[:2]
    K.cyl(.045, 1.5, at=(x, y, ground(x, y) - .1), col='red', n=6, b=0); K.cyl(.05, .22, at=(x, y, ground(x, y) + 1.0), col='white', n=6, b=0)
for x, y, r, n, seed in ((40, 65, 7, 8, 2), (30, 60, 7, 7, 3), (52, 66, 5, 5, 4)): K.scatter('spruce', x, y, r, n, seed=seed, k=.95)
K.meta['trees'] = [t for t in K.meta['trees'] if not (25 < t[1] < 32 and 63 < t[2] < 67)]                # from the city one looks through here to the first shop
for x, y, r, n, seed in ((63, 34, 7, 8, 5), (71, 41, 6, 6, 6), (41, 17, 5, 5, 7), (56, 17, 4, 3, 8)): K.scatter('spruce', x, y, r, n, seed=seed, k=.92)
K.scatter('spruce', 20, 52, 9, 7, seed=9, k=.8)
# ---------------------------------------------------------------- what no camera and nobody on a road or lane ever sees stays away: the backs of the town, and crumbs that are too small from where one stands
def seen(town=.025, own=.009):                                # share of the distance: how small a thing may be. Letters and everything new stay whole
    J_ = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'views.json')))['chapters']['arctic']; E = [(*road_at(s, d)[:2], road_at(s, 0)[2] + z) for s in range(296, 545, 3) for d, z in ((0, 3.4), (-3.5, 1.7), (3.5, 1.7))]

    for n in ('river', 'chapel'):
        try: E += [(*lane_at(n, s, 0)[:2], lane_at(n, s, 0)[2] + z) for s in range(0, int(lane_length(n)), 3) for z in (1.6, 3.2)]
        except Exception: pass
    E += [tuple(v[k]) for v in J_['stills'] + [J_['ring']] for k in ('eye', 'eye2') if isinstance(v.get(k), list)] + [(x, y, 3.0) for x, y in ((57, 54), (45, 50), (36, 52), (24, -50), (26, -46), (34, -49), (-9, -49), (-13, -40))]; E = np.array(E, 'f4'); u = K.nodes['static']
    from mathutils.bvhtree import BVHTree
    P_ = np.concatenate(u.P).reshape(-1, 3, 3); c = P_.mean(1); n = np.cross(P_[:, 1] - P_[:, 0], P_[:, 2] - P_[:, 0]); n /= np.linalg.norm(n, axis=1)[:, None] + 1e-9; size = np.sqrt(((P_ - np.roll(P_, 1, 1)) ** 2).sum(2).max(1)); glow = np.concatenate(u.glow).reshape(len(c), -1)[:, 0] > .25
    limit = np.concatenate([np.full(len(V) // 3, town if i < OWN else own) for i, V in enumerate(u.P)]); limit[glow] = np.minimum(limit[glow], .011)
    big = size > .75; far = np.full((len(E), len(c)), 1e9, 'f4')                        # large faces always stay: a house is a house from all sides, only its trimmings go
    for k, e in enumerate(E): r = e - c; d = np.linalg.norm(r, axis=1); ok = ((r * n).sum(1) > -.02 * d) & (size > limit * d); far[k][ok] = d[ok]
    keep = big | (glow & (far.min(0) < 1e8)); W_ = P_[size > .45]; tree = BVHTree.FromPolygons([Vector(v) for v in W_.reshape(-1, 3)], [(3 * i, 3 * i + 1, 3 * i + 2) for i in range(len(W_))]); order = np.argsort(far, 0)[:14]; todo = np.flatnonzero(~keep & (far.min(0) < 1e8))
    pick = [0, 1, 3, 6, 9, 13]
    for t in todo:
        o = Vector(c[t] + n[t] * .04)
        for k in pick:
            e = order[k, t]
            if far[e, t] > 1e8: break
            r = Vector(E[e]) - o; l = r.length
            if tree.ray_cast(o + r * (.12 / l), r / l, l - .3)[0] is None: keep[t] = True; break
    at = 0; gone = int((~keep).sum())
    for i, V in enumerate(u.P):
        m = len(V) // 3; each = np.repeat(keep[at:at + m], 3); at += m
        for key in ('P', 'N', 'C', 'gloss', 'glow', 'mat', 'small'): getattr(u, key)[i] = getattr(u, key)[i][each]
    print('never seen, left out:', gone, 'triangles, left', int(keep.sum()))
seen()
K.save()
