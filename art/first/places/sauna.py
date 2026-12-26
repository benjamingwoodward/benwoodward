"""The sauna by the frozen sea. Dark logs, one amber window, steam over a wooden tub, and a hole in the ice for the brave.

Its porch looks north-west, toward the bridge and toward everyone who comes down the lane from the town.
"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from camp import *
import island

LOG, LOG2, DECK, CEDAR = '#4b352c', '#5d4234', '#a9794f', '#b5723f'
k = Kit('sauna'); q = random.Random(12); ORIGIN, TURN, YARD, SEA, PIER = (-23, -45), -35, 1.62, .05, .80      # heights: the deck, the ice, the jetty
C, S = math.cos(math.radians(TURN)), math.sin(math.radians(TURN))
def world(x, y): return ORIGIN[0] + C * x - S * y, ORIGIN[1] + S * x + C * y
def yard(x, y): return C * (x - ORIGIN[0]) + S * (y - ORIGIN[1]), C * (y - ORIGIN[1]) - S * (x - ORIGIN[0])


# ---------- the snow. The yard is planned with x along the shore and y away from the sea ----------
land = area([world(*p) for p in ((-9.2, 1.5), (-8.6, 4.4), (-4, 5.4), (2, 5.3), (7.2, 5.4), (8.8, 2), (8.6, -3), (7.4, -6), (2, -6.4), (-4, -6.4), (-8.4, -6.2), (-9.4, -3))])
snow = Blanket(island.ground, land, lambda x, y, size, seed: island.noise(x, y, size, seed + 20, 2), deep=.32, least=.18)
for x, y, r, high, long, rz in ((6.6, 3.4, 1.8, .55, 1.3, 20), (6.4, -2.2, 1.7, .5, 1.3, -70), (-5.4, -3.3, 1.2, .40, 1.4, -10), (1.6, -4.4, 1.4, .35, 1.7, 0)): snow.heap(*world(x, y), r, high, long, rz + TURN)
for x, y, r in ((-1.8, -.4, 1.9), (-1.8, 1.2, 1.7), (2.4, .4, 2.4), (-2.8, -3.6, 1.0), (-3.4, 3.0, .9), (.6, 3.6, 1.0)): snow.level(*world(x, y), r, 1.50, .6)
snow.press([world(.3, 6.0), world(.5, 4.6), world(.4, 3.4)], .42, .16)
@contextmanager
def at(x, y, rz=0, up=None, z=None):
    """Draw in the yard: on the snow, or at the height z."""
    wx, wy = world(x, y)
    with k.at(wx, wy, (snow(wx, wy) + (up or 0)) if z is None else z, rz=TURN + rz): yield


# ---------- the house ----------
def log_wall(a, b, z, rows, r=.135, over=.24, every=.235, half=False, col=None):
    """Round logs on top of each other from a to b. half: start half a log higher, so that they lock with the next wall at the corner."""
    a, b = Vector((*a, 0)), Vector((*b, 0)); d = (b - a).normalized() * over
    for i in range(rows): h = Vector((0, 0, z + r + i * every + (every / 2 if half else 0))); log(k, a - d + h, b + d + h, r, col or (LOG if i % 2 else LOG2), '#c0925f', 8, 1)

def whisk(k, seed=1):
    """Leafy birch twigs tied together, to beat the heat into the skin."""
    k.cyl(.034, .24, (0, 0, -.24), col='#d8bb8c', n=6, b=0, m='wood'); r = random.Random(seed)
    for i in range(9): a, f, l = i * 2.4, (.35 + .65 * (i % 3) / 2) * .17, r.uniform(.64, .80) - .06 * (i % 3); x, y = math.cos(a) * f, math.sin(a) * f; branch(k, [(x * .15, y * .15, -.20), (x * .75, y * .75, -.44), (x * 1.15, y * 1.15, -l)], [.030, .068, .010], 2, col=r.choice(('#6f8f3e', '#587a35', '#86a24a')), m='leaf', n=4)

def towel(k, w, a, b, col, stripe, R=.10):
    """A towel over a rail of radius R: it hangs down by a in front and by b behind."""
    path = [(-R, -a), (-R, -a * .5), (-R, 0), (0, R * .8), (R, 0), (R, -b)]; k.mesh([(x * w / 2, y, z) for y, z in path for x in (-1, 1)], [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(len(path) - 1)], col=col, m='cloth', mods=[thicken(.035)], smooth=50)
    for t in (.24, .40): k.box(w + .012, .05, .055, (0, -R, -a + t * a * .6), col=stripe, m='cloth', b=0)

def house():
    """Drawn with the porch toward -y. Its right side looks at the sea, its left side at the lane."""
    W, front, room, back, eaves, pitch = 1.72, -2.3, -.78, 2.2, 2.05, 34; z = .12
    k.box(2 * W + .5, back - front + .5, .5, (0, (back + front) / 2, -.42), col='#6b6f80', m='stone', b=.04, seg=1); k.box(2 * W + .1, room - front + .1, .10, (0, (front + room) / 2, .06), col=DECK, m='boards', b=0)
    for s in (1, -1): log_wall((s * W, room), (s * W, back), z, 8)
    log_wall((-W, back), (W, back), z, 8, half=True); log_wall((-W, room), (W, room), z, 8, half=True)
    for s in (1, -1):
        log_wall((s * W, front + .1), (s * W, room - .3), z, 2, over=.16); k.cyl(.135, eaves - z + .10, (s * W, front + .10, z), col=LOG2, n=9, b=0, m='wood'); k.tube([(s * W, front + .12, 1.42), (s * (W - .5), front + .12, eaves + .02)], .06, col=LOG2, m='wood', n=6, round=False)
        log(k, (s * W, front - .42, eaves + .10), (s * W, back + .42, eaves + .10), .14, LOG2, '#c0925f', 9, 1)                                  # the beams that carry the roof
    log(k, (-W - .22, front + .10, eaves + .02), (W + .22, front + .10, eaves + .02), .13, LOG2, '#c0925f', 9, 1); rise = W * math.tan(math.radians(pitch))
    for y in (front + .16, back - .02): k.slab([(-W, eaves + .10), (W, eaves + .10), (0, eaves + rise + .08)], .06, (0, y, 0), col='#6e4a36', m='boards', b=0)
    k.box(1.56, .07, .42, (0, front - .06, eaves + .22), col='#7f2f22', m='wood', b=.015, seg=1); k.text('SAUNA', .32, .05, (0, front - .11, eaves + .43), col='cream', space=1.12, m='sign')
    with k.at(0, (front + back) / 2, 0): roof(k, 2 * W, back - front, eaves + .10, pitch=pitch, over=(.62, .46), col='#33292a', m='boards', snow=.27, th=.09, trim='#7c4f30', seed=3)
    # the door, the one amber window
    y = room - .15; k.box(.80, .08, 1.72, (-.62, y, z), col='#a8402c', m='boards', b=.01, seg=1); k.box(1.02, .12, .11, (-.62, y - .01, z + 1.72), col='cream', m='wood', b=.01, seg=1); [k.box(.11, .12, 1.72, (-.62 + s * .455, y - .01, z), col='cream', m='wood', b=.01, seg=1) for s in (1, -1)]
    k.tube([(-.34, y - .06, z + .72), (-.34, y - .12, z + .78), (-.34, y - .12, z + 1.02), (-.34, y - .06, z + 1.08)], .022, col='#e3c08a', m='wood', n=5, round=False); window(k, .72, 1.02, .82, .72, 2, 1, y=y + .02, frame='cream', lit=1, fw=.10, sill=False, spill=1.6)
    # the porch: a bench with a bucket, birch whisks, towels, a lantern
    log(k, (.10, room - .52, z + .38), (1.42, room - .52, z + .38), .13, '#8a5f43', CUT, 8, 1); [k.cyl(.10, .30, (x, room - .52, z), col=LOG2, n=7, b=0, m='wood') for x in (.35, 1.2)]
    k.lathe([(.12, .50), (.155, .78), (.135, .78), (.11, .56), (0, .56)], (.42, room - .52, z), col='#c98a4c', m='wood', n=11, smooth=40); k.tube([(.28, room - .52, z + .76), (.30, room - .52, z + .95), (.42, room - .52, z + 1.0), (.54, room - .52, z + .95), (.56, room - .52, z + .76)], .016, col='char', n=4); k.tube([(.44, room - .54, z + .64), (.60, room - .60, z + 1.02)], .020, col='#e3c08a', m='wood', n=5, round=False)
    for x in (-1.46, -1.16, 1.46):
        with k.at(x, front + .10, eaves - .06, rz=x * 200): whisk(k, round(x * 9))
    k.tube([(.04, front + .10, eaves - .08), (.04, front + .10, 1.80)], .014, col='char', n=4, round=False); lantern(k, (.04, front + .10, 1.44), 1.35, r=5.5, p=1.15)
    with k.at(W, -1.55, .66, rz=90): towel(k, .52, .42, .3, 'cream', '#c8372c', .16)
    with k.at(-W - .42, .72, .02, rz=-90): wood_stack(k, 2.5, 1.25, .46, 5); pillow(k, 2.5, .34, .10, (0, -.06, 1.20), seed=8, nx=8, ny=3)
    chimney(k, .62, 1.05, eaves + rise - .62, 1.35, .52, col='#8d5244', cap='#5a5d6d', smoke='smoke', snow=.13)
    k.solid(0, .7, 2 * W + .5, 3.2, h=4); [k.solid(s * W, -1.6, .3, 1.5, h=3) for s in (1, -1)]
with at(2.45, .45, -90, z=1.5): house()


# ---------- the deck, the tub, the way to the water ----------
def deck(w, d, col=DECK, h=.14):
    """Boards along y, with a darker beam around them."""
    k.box(w, d, h, (0, 0, -h), col=col, m='boards', b=0); [k.box(.10, d + .06, h + .05, (s * (w / 2 + .03), 0, -h - .04), col='#7c5236', m='wood', b=.01, seg=1) for s in (1, -1)]; [k.box(w + .16, .10, h + .05, (0, s * (d / 2 + .02), -h - .04), col='#7c5236', m='wood', b=.01, seg=1) for s in (1, -1)]
def tub(k, R=.95, h=.84):
    """A wooden hot tub with its own stove. The water glows from below."""
    k.lathe([(R * .96, 0), (R, h - .06)], col=CEDAR, m='boards', n=18, smooth=30); [k.lathe([(R * f + .008, z), (R * f + .03, z + .035), (R * f + .008, z + .07)], col='char', m='metal', n=18, smooth=60) for z, f in ((.14, .97), (.54, .99))]
    k.lathe([(R + .05, h - .07), (R + .06, h), (R - .13, h), (R - .13, h - .30)], col='#e0b27a', m='wood', n=18, smooth=30)
    k.lathe([(R - .13, h - .17), (R * .4, h - .17), (0, h - .17)], col='#3f9aa6', m='glass', n=18, gloss=.95, smooth=180); shine(k, lambda P: .55 - .28 * np.hypot(P[:, 0], P[:, 1])); k.lamp(0, 0, h + .35, 6.5, '#ffb866', 1.7, .3, 1.1); k.spot('steam', 0, 0, h - .1)
    k.tube([turn(a, R + .045, .71) for a in range(0, 360, 20)], .034, col='lamp', m='led', n=5, round=False, closed=True, glow=1)
    k.box(.70, .30, .40, (0, -R - .20, 0), col='#c08a58', m='wood', b=.015, seg=1); k.box(.70, .30, .20, (0, -R - .48, 0), col='#c08a58', m='wood', b=.015, seg=1)
    k.tube([(R * .62, R * .62, h - .1), (R * .72, R * .72, 1.05), (R * .72, R * .72, 2.0)], .075, col='#2c2a30', m='metal', n=8, round=False); k.lathe([(.15, 2.0), (.16, 2.04), (.02, 2.16), (0, 2.16)], (R * .72, R * .72, 0), col='#2c2a30', m='metal', n=8); k.lathe([(.15, 2.05), (.08, 2.17), (0, 2.2)], (R * .72, R * .72, 0), col='snow', m='snow', n=8); k.solid(0, 0, 2 * R + .1, h=1.2)
turn = lambda a, r=1, z=0: (r * math.cos(math.radians(a)), r * math.sin(math.radians(a)), z)
with at(-1.72, -.1, z=YARD):
    deck(3.4, 5.0); k.floor(0, 0, 0, 3.5, 5.1)
    with k.at(.15, -1.15, 0, rz=-30): tub(k)
    with k.at(-1.35, 2.15): k.tube([(-.1, 0, 0), (-.1, 0, 1.15)], .035, col='#7c5236', m='wood', n=6, round=False); k.tube([(.95, 0, 0), (.95, 0, 1.15)], .035, col='#7c5236', m='wood', n=6, round=False); k.tube([(-.2, 0, 1.12), (1.05, 0, 1.12)], .04, col='#7c5236', m='wood', n=6, round=False)
    for x, col, stripe in ((-1.18, '#2f6b8f', 'cream'), (-.68, 'cream', '#2f6b8f')):
        with k.at(x, 2.15, 1.12): towel(k, .42, .62, .4, col, stripe, .06)
def planks(points, w, z0, z1, gap=.23):
    """A boardwalk: one board after the other along a line."""
    P = ease([Vector((*p, 0)) for p in points], k=6); L = sum((b - a).length for a, b in zip(P, P[1:])); s = done = 0
    for a, b in zip(P, P[1:]):
        d = b - a; l = d.length; turn_ = math.degrees(math.atan2(d.y, d.x))
        while s < done + l: c = a + d * ((s - done) / l); wx, wy = world(c.x, c.y); k.box(gap - .025, w * q.uniform(.96, 1.04), .06, (wx, wy, z0 + (z1 - z0) * s / L - .06), (0, 0, TURN + turn_ + q.uniform(-1.5, 1.5)), DECK, m='wood', b=0, j=.07); s += gap
        done += l
planks([(-5.4, 6.3), (-4.6, 4.6), (-3.2, 3.2), (-2.6, 2.6)], 1.15, 1.86, YARD)
planks([(-2.75, -2.75), (-2.75, -4.5)], 1.45, YARD, YARD)
for i in range(4): wx, wy = world(-2.75, -4.72 - i * .32); k.box(1.35, .34, .07, (wx, wy, YARD - .20 * (i + 1) - .02), (0, 0, TURN), DECK, m='wood', b=.01, seg=1, j=.05); k.box(1.25, .28, .5, (wx, wy, YARD - .20 * (i + 1) - .52), (0, 0, TURN), '#7c5236', m='wood', b=0)
planks([(-2.75, -5.95), (-2.75, -9.7)], 1.55, PIER, PIER); wx, wy = world(-2.75, -7.9); k.floor(wx, wy, PIER, 1.6, 3.8, TURN)
for y in (-6.1, -7.9, -9.7):
    for s in (1, -1):
        wx, wy = world(-2.75 + s * .80, y); tall = .62 if (y == -9.7 or s < 0) else .16; k.cyl(.11, PIER + tall + .9, (wx, wy, -.9), col='#5a4032', n=8, b=0, m='wood'); k.lathe([(.12, 0), (.15, .05), (.11, .13), (0, .17)], (wx, wy, PIER + tall - .02), col='snow', m='snow', n=9, smooth=70)
for s in (1, -1): a, b = world(-2.75 + s * .70, -5.9), world(-2.75 + s * .70, -9.8); k.tube([(*a, PIER - .14), (*b, PIER - .14)], .075, col='#7c5236', m='wood', n=6, round=False)


# ---------- the ice, and the hole in it ----------
HOLE, HALF = (-2.75, -10.85), .80; edge = [(-10.6, -4.6), (-11.6, -8.6), (-9.6, -13.0), (-5.4, -14.9), (-1.6, -14.4), (2.4, -14.0), (5.6, -11.4), (6.2, -7.6), (6.8, -4.4), (0, -4.2), (-6, -4.2)]
def around(P, n=32):
    """The outline as seen from the hole: one point for each of n directions."""
    P = np.array([p[:2] for p in ease([Vector((*p, 0)) for p in P], True, 5)]) - HOLE; a = np.arctan2(P[:, 1], P[:, 0]); o = np.argsort(a); a, r = a[o], np.hypot(*P[o].T); t = np.arange(n) * math.tau / n - math.pi + 1e-3; r = np.interp(t, np.r_[a - math.tau, a, a + math.tau], np.r_[r, r, r]); return np.stack([np.cos(t) * r, np.sin(t) * r], 1)
out = around(edge); square = out / np.abs(out).max(1)[:, None] * HALF; up = lambda P, z: [(*world(x + HOLE[0], y + HOLE[1]), z) for x, y in np.r_[P, P[:1]]]; mix = lambda t: square + (out - square) * t
def ice():
    """In two halves. split.py cuts what is longer than 14 m, and from the air that cut would be a line with stairs. This one is straight and lies under the jetty.
    One half is lower by the thickness of a card, because what shares its corners counts as one."""
    for half, z in ((range(8, 25), SEA - .004), (range(24, 41), SEA)): sheet(k, [[(*world(x + HOLE[0], y + HOLE[1]), z) for x, y in mix(t)[np.array(half) % 32]] for t in (1, .72, .46, .24, .09, 0)], col='#a5cfe4', m='ice', gloss=.55)
sheet(k, [up(square, SEA), up(square, -.30)], (*world(*HOLE), -.1), col='#d5eef8', m='ice', gloss=.6, smooth=30)
sheet(k, [up(square * t, -.10) for t in (1, .6, .2, .01)], col='#16707f', m='glass', gloss=.95); GLOW = np.array([*world(HOLE[0] + .35, HOLE[1] - .3), 0]); shine(k, lambda P: .10 + .75 * np.exp(-(np.linalg.norm((P - GLOW)[:, :2], axis=1) / .55) ** 2)); k.lamp(*GLOW[:2], .06, 3.6, '#7fe3f0', 1.1, .12, .8)
with at(HOLE[0], HOLE[1] + HALF, z=0):                                                                                                                                   # the ladder
    for s in (1, -1): k.tube([(s * .24, -.10, -.5), (s * .24, -.10, PIER + .50), (s * .24, .04, PIER + .62), (s * .24, .34, PIER + .60), (s * .24, .40, PIER)], .034, col='#d9b27c', m='wood', n=6, round=False)
    for z in (-.02, .24, .50, .76): k.tube([(-.24, -.10, z), (.24, -.10, z)], .030, col='#d9b27c', m='wood', n=5, round=False)
for x, y, w, d, h, rz, seed in ((-1.4, -11.2, .9, .7, .26, 20, 1), (-4.2, -10.8, .8, 1.0, .24, -10, 2), (-3.4, -12.3, 1.1, .6, .20, 8, 3)):
    with at(x, y, rz, z=SEA - .02): pillow(k, w, d, h, seed=seed)                                                                                                        # what was sawn out and shovelled away
for x, y, r, long, rz, seed in ((-7.4, -7.4, 1.5, 1.6, 15, 4), (2.0, -9.4, 1.3, 1.8, -20, 5), (-6.0, -12.2, 1.0, 1.7, 40, 6), (3.6, -6.4, 1.2, 1.5, 0, 7)):
    with at(x, y, rz, z=SEA): sheet(k, [[(math.cos(a) * r * long * t * (1 + .12 * math.sin(3 * a + seed)), math.sin(a) * r * t * (1 + .12 * math.sin(2 * a + seed * 2)), h) for a in np.linspace(0, math.tau, 17)] for t, h in ((1, -.01), (.86, .06), (.5, .10), (.02, .11))], col='snow', m='snow', smooth=80)
for x, y, r, seed in ((-12.6, -11.0, 1.1, 1), (-9.6, -15.6, 1.3, 2), (-5.6, -16.9, .8, 3), (-.6, -16.2, 1.2, 4), (4.8, -14.2, 1.0, 5), (8.0, -10.6, 1.2, 6), (-13.4, -7.2, .8, 7)):                 # floes that broke off
    r2 = random.Random(seed); n = 6; P = [(math.cos(a) * r * s, math.sin(a) * r * s) for a, s in ((i * math.tau / n + r2.uniform(-.25, .25), r2.uniform(.75, 1.1)) for i in range(n))]
    with at(x, y, seed * 40, z=0): k.mesh([(a, b, -.14) for a, b in P] + [(a * .97, b * .97, .07) for a, b in P], [tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], col='#cfe6f2', m='ice', gloss=.4, smooth=0)


# ---------- lanterns, a boat, a chopping block, boulders ----------
for x, y, z in ((-5.35, 4.3, None), (-3.0, 4.2, None)):
    with at(x, y, 200 if x < -4 else -20, -.05, z): hung_lantern(k, 1.7, p=.85, r=5.5)
for x, y in ((-3.55, -6.1), (-3.55, -9.7)): wx, wy = world(x, y); lantern(k, (wx, wy, PIER + .72), 1.35, r=5.5, p=1.0)
with at(-3.3, -2.35, z=YARD): ice_lantern(k, s=1.05, p=.7, r=4)
with at(-6.9, -1.3, -62, .10):
    L, W_ = 1.75, .66; ring = lambda t, up_: [(W_ * max(0, 1 - abs(t) ** 2.6) ** .62 * math.cos(a) * (1 + up_ * .6), t * L * (1 + up_ * .3), .10 + .12 * t * t + (.50 + .10 * t * t) * max(0, math.sin(a)) ** .72 + up_ * (max(0, math.sin(a)) > .3)) for a in np.linspace(0, math.pi, 9)]     # a rowing boat sleeps upside down until spring
    T_ = np.linspace(-1, 1, 11); sheet(k, [ring(t, 0) for t in T_], (0, 0, 9), col='#2c7a86', m='boards', smooth=40)
    for s in (1, -1): k.tube([(s * (W_ * max(0, 1 - abs(t) ** 2.6) ** .62 + .01), t * L, .10 + .12 * t * t) for t in T_], .035, col='cream', m='wood', n=5, round=False)
    sheet(k, [ring(t * .97, .13)[2:7] for t in T_], (0, 0, 9), col='snow', m='snow', smooth=80); [log(k, (-.75, y, -.02), (.75, y, -.02), .09, n=7) for y in (-.95, .95)]; k.solid(0, 0, 1.3, 3.4, h=.7)
with at(1.9, 3.75, 30, -.02):
    stump(k, .30, .44, snow=0, seed=6); k.tube([(.05, 0, .50), (-.10, .02, .95), (-.16, .02, 1.18)], .026, col='#d9a866', m='wood', n=6, round=False); k.mesh([(-.02, -.03, .44), (.26, -.012, .42), (.28, -.012, .60), (-.02, -.03, .56), (-.02, .03, .44), (.26, .012, .42), (.28, .012, .60), (-.02, .03, .56)], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], col='#c8372c', m='metal'); k.solid(0, 0, .6, h=.6)
    for x, y, rz in ((.62, -.25, 20), (.50, .34, 75), (-.52, -.42, -30)): log(k, *[tuple(Vector((x, y, .06)) + Vector((math.cos(math.radians(rz)), math.sin(math.radians(rz)), 0)) * s * .20) for s in (1, -1)], .075, BIRCH, CUT, 6)
for x, y, r, kk, rz, seed, line in ((-8.6, 4.6, .72, (1.2, 1, .85), 20, 3, .5), (7.6, 1.0, .80, (1.1, 1, .9), 60, 7, .45), (6.2, -4.6, .62, (1.2, 1, .8), 0, 9, .5), (-8.2, -4.0, .66, (1.3, 1, .8), 30, 11, .45), (4.2, -4.9, .45, (1.2, 1, .8), 80, 13, .4)):
    wx, wy = world(x, y)
    with k.at(wx, wy, max(snow(wx, wy) - .12, -.1), rz=TURN): boulder(k, r, kk=kk, seed=seed, line=line, rz=rz, snow=.20); k.solid(0, 0, 1.8 * r, h=r)


# ---------- the snow, in pieces ----------
lamps = np.array([l['at'] + [l['r']] for l in k.meta['lamps'] if l['p'] > .3])
def fine(x, y): d = np.min(np.hypot(x[:, None] - lamps[:, 0], y[:, None] - lamps[:, 1]) / lamps[:, 3], 1); return .45 + 1.1 * ramp((d - .42) / .5)
step = .13
for i in range(2):
    for j in range(2): u, v = np.meshgrid(-9.6 + (i * 72 + np.arange(73)) * step, -6.6 + (j * 47 + np.arange(48)) * step, indexing='ij'); x, y = world(u, v); snow.mesh(k, x, y, int(16 * (land(x.ravel(), y.ravel()) > 0).sum() * step * step / 2.2) + 4, fine)

for name, x, y, z, look in (('husky1', -.55, 1.85, YARD, 60), ('perch1', -1.95, -9.7, PIER + .78, 200), ('seal1', -10.8, -17.2, 0, 150)): wx, wy = world(x, y); k.spot(name, wx, wy, z, TURN + look)
for kind, x, y, h in (('birch', 8.0, -1.0, 6.4), ('spruce', 7.6, -2.8, 8), ('spruce', 8.8, 2.7, 3.8), ('spruce', 10.2, 1.0, 4.4)):                  # the low ones: from the air one sees the soapbox track behind them
    wx, wy = world(x, y); k.spot('tree_' + kind, wx, wy, island.ground(wx, wy)); k.meta['spots'][-1]['h'] = h

def core():
    """A plain room inside the log walls. Nobody sees it, and as a `sign` it gets no brush strokes. But from the air only big bodies are drawn with lines (bodies.js), and a wall of single logs is none."""
    w, a, b = 1.66, -.74, 2.16; P = [(-w, a), (w, a), (w, b), (-w, b)]
    with at(2.45, .45, -90, z=1.5): k.mesh([(x, y, z) for z in (.10, 1.68) for x, y in P], [(i, (i + 1) % 4, (i + 1) % 4 + 4, i + 4) for i in range(4)], m='sign', smooth=0, keep=True)
peel(k, island.ground); ice(); core(); k.save()        # these two come last: peel takes away what is hidden, and would leave teeth where the ice goes under the shore
