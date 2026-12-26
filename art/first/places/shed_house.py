"""The workshop from outside: a timber hall with a saw-tooth roof, and two big doors folded back so that everybody can look in.

Drawn around the middle of its floor. The front faces -y, the road passes on the right (+x). What stands inside is in shed_inside.py.
"""
from shed_bits import *

W, D, EAVE, RIDGE, FLOOR = 9.4, 6.0, 3.5, 5.4, .16
TOOTH = W / 3; SLOPE = math.degrees(math.atan2(RIDGE - EAVE, TOOTH))        # the roof climbs toward the road, the upright side of each tooth is glass
DOOR = (-2.45, 2.25, 2.95)                                                  # from, to, height
HONEY, BEAM, CREAM, TEAL, ROOF, FLOORS = '#cf8c42', '#8a5630', '#f2e5c9', '#1f7a78', '#46536b', '#b67f49'
THICK = .17                                                                 # of the walls

def roofline(x):
    """Height of the front wall under the roof."""
    return EAVE + (RIDGE - EAVE) * min(1, max(0, (x + W / 2) % TOOTH / TOOTH))

VALLEYS = [-W / 2 + TOOTH * i for i in range(4)]
def pane(i):
    """The three-cornered window in the front of tooth i."""
    b = VALLEYS[i]; return b + 1.02, b + TOOTH - .30, EAVE + .22, lambda x: EAVE + (RIDGE - EAVE) * (x - b) / TOOTH - .30


# ---------- the hall ----------
def hall(k):
    """Floor, walls and roof."""
    block(k, W + .24, D + .24, .30 + FLOOR - .02, (0, 0, -.30), col='#8f887d', skip='bt', m='stone', sub=1.6); patch(k, [(-W / 2 - .12, -D / 2 - .12), (W / 2 + .12, -D / 2 - .12), (W / 2 + .12, -D / 2 + .2), (-W / 2 - .12, -D / 2 + .2)], (0, 0, FLOOR - .02), col='#8f887d', m='stone')
    boards(k, W - .1, D - .1, FLOOR, FLOORS)
    with k.at(0, -D / 2): front(k)
    outer = dict(col=HONEY)
    with k.at(-W / 2, 0, 0, rz=-90): wall(k, -D / 2, D / 2, lambda x: EAVE, **outer)
    with k.at(W / 2, 0, 0, rz=90): wall(k, -D / 2, D / 2, lambda x: EAVE, [(CAT[0] - CAT[2] / 2, CAT[0] + CAT[2] / 2, CAT[1], lambda x: CAT[1] + CAT[3])], reveal=CREAM, deep=THICK, **outer)
    with k.at(0, D / 2, 0, rz=180): wall(k, -W / 2, W / 2, lambda x: roofline(-x), cuts=VALLEYS, step=1.7, **outer)
    for sx in (1, -1):                                                      # corner boards
        for sy in (1, -1): block(k, .20, .20, EAVE - .05, (sx * (W / 2 - .06), sy * (D / 2 - .06), 0), col=CREAM, m='wood', skip='bt' + 'lr'[sx < 0] + 'k', sub=1.8)
    inner = dict(col='#dcb988', step=1.5)                                   # the same walls from inside
    with k.at(0, D / 2 - THICK): wall(k, -W / 2 + THICK, W / 2 - .01, lambda x: roofline(x) if x > -W / 2 + .2 else EAVE, cuts=VALLEYS[1:3], col='#efe0be', step=1.5, z0=FLOOR)
    with k.at(-W / 2 + THICK, 0, 0, rz=90): wall(k, -D / 2 + .1, D / 2 - THICK, lambda x: EAVE, z0=FLOOR, **inner)
    with k.at(W / 2 - THICK, 0, 0, rz=-90): wall(k, -D / 2 + THICK, D / 2 - .1, lambda x: EAVE, [(-CAT[0] - CAT[2] / 2, -CAT[0] + CAT[2] / 2, CAT[1], lambda x: CAT[1] + CAT[3])], z0=FLOOR, deep=0, **inner)
    with k.at(0, -D / 2 + THICK, 0, rz=180): wall(k, -W / 2 + .1, W / 2 - .1, lambda x: EAVE, [(-DOOR[1], -DOOR[0], 0, lambda x: DOOR[2])], z0=FLOOR, deep=0, **inner)
    frame(k); [tooth(k, i) for i in range(3)]
    # what a car bumps into. The doors are open, and there is room to roll in
    for x0, x1, y in ((-W / 2, W / 2, D / 2 - .1), (-W / 2, DOOR[0], .1 - D / 2), (DOOR[1], W / 2, .1 - D / 2)): k.solid((x0 + x1) / 2, y, x1 - x0, .2, EAVE)
    for s in (1, -1): k.solid(s * (W / 2 - .1), 0, .2, D, EAVE)
    k.floor(0, 0, FLOOR, W, D)

def boards(k, w, d, z, col, step=1.4):
    """A floor in one piece."""
    nx, ny = math.ceil(w / step), math.ceil(d / step); V = [(-w / 2 + w * i / nx, -d / 2 + d * j / ny, z) for j in range(ny + 1) for i in range(nx + 1)]; k.mesh(V, [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)], col=col, m='boards', smooth=0, keep=True)

def front(k):
    """The wall with the big opening, and a three-cornered window in every tooth."""
    wall(k, -W / 2, W / 2, lambda x: roofline(min(max(x, -W / 2), W / 2 - 1e-6)), [(DOOR[0], DOOR[1], 0, lambda x: DOOR[2])] + [pane(i) for i in range(3)], VALLEYS, col=HONEY, deep=THICK, reveal=CREAM)
    for i in range(3):
        a, b, lo, hi = pane(i); P = [(a, lo), (b, lo), (b, hi(b)), (a, hi(a))]
        for p, q in zip(P, P[1:] + P[:1]): lath(k, p, q, .12, .07, 0, CREAM, over=.10)
        x = (a + b) / 2 + .18; block(k, .07, .07, hi(x) - lo, (x, .06, lo), col=CREAM, m='wood', skip='btk')
    for x in (DOOR[0] - .11, DOOR[1] + .11): block(k, .24, .36, DOOR[2], (x, .04, 0), col=BEAM, m='wood', skip='bt', sub=1.5)
    block(k, DOOR[1] - DOOR[0] + .95, .38, .22, ((DOOR[0] + DOOR[1]) / 2, .03, DOOR[2] - .01), col=BEAM, m='wood', skip='k', sub=1.6)
    for x, s in ((DOOR[0], 1), (DOOR[1], -1)): k.slab([(0, 0), (0, -.80), (s * .15, -.74), (s * .74, -.15), (s * .80, 0)], .14, (x, .02, DOOR[2]), col=BEAM, b=0, m='wood')

def frame(k):
    """What holds it up, seen from inside: posts, tie beams, braces."""
    s = dict(col=BEAM, m='wood')
    for x in VALLEYS[1:3]: block(k, .20, D - .3, .26, (x, 0, EAVE - .26), skip='t', sub=1.6, **s)
    for y in (-.95, 1.25):
        block(k, W - .3, .16, .22, (0, y, EAVE - .24), skip='t', sub=1.6, **s)
        for sx in (1, -1): block(k, .14, .14, EAVE - FLOOR - .1, (sx * (W / 2 - THICK - .07), y, FLOOR), skip='bt', sub=1.6, **s); rod(k, (sx * (W / 2 - .28), y, EAVE - 1.0), (sx * (W / 2 - 1.08), y, EAVE - .2), .065, BEAM, 4, 'wood')

def tooth(k, i):
    """One saw tooth: a dark metal slope with raised seams, a thick cream edge that draws the zigzag, and the glazed side."""
    L = TOOTH / math.cos(math.radians(SLOPE)); a, b = (-.45 if i == 0 else 0), L + .36; front_, back = -D / 2 - .55, D / 2 + .32; deep, y = back - front_, (front_ + back) / 2; long, x = b - a, (a + b) / 2
    with k.at(VALLEYS[i], 0, EAVE, ry=-SLOPE):
        block(k, long, deep, .07, (x, y, 0), col=ROOF, m='metal', gloss=.35, skip='bfk' + ('l' if i else ''), sub=1.2); k.mesh([(a, front_, 0), (b, front_, 0), (b, back, 0), (a, back, 0)], [(3, 2, 1, 0)], col='#c08d55', m='boards', keep=True, smooth=0)
        for q in range(8): block(k, long, .055, .06, (x, front_ + .10 + q * (deep - .20) / 7, .07), col='#55647f', m='metal', gloss=.35, skip='bfk' + ('l' if i else ''))
        for yy in (front_, back): block(k, long + .08, .09, .26, (x, yy, -.14), col=CREAM, m='wood', skip='l' if i else '', sub=1.8)
        block(k, .08, deep + .1, .20, (b + .02, y, -.10), col=CREAM, m='wood', skip='', sub=1.8)
        if i < 2: solar(k, L * .50 + (.08 if i else -.05), (-.15 if i else .55), .15, 3 if i else 4)
    with k.at(VALLEYS[i + 1], 0, 0, rz=90): glazing(k, i)

def solar(k, x, y, z, n, w=1.16, h=1.90):
    """Solar panels in a row, a hand's width above the roof."""
    for i in range(n):
        yy = y + (i - (n - 1) / 2) * (w + .06); block(k, h, w, .05, (x, yy, z), col='#c9d2dc', skip='b', m='metal', gloss=.55); block(k, h - .12, w - .12, .015, (x, yy, z + .05), col='#17397d', skip='b', m='metal', gloss=.9)
        for u in (-h / 6, h / 6): block(k, .035, w - .12, .012, (x + u, yy, z + .065), col='#7f9cc9', skip='b')

def glazing(k, i):
    """The upright side of a tooth, four sashes wide. One stands open."""
    lo, hi, n = EAVE + .10, RIDGE - .14, 4; block(k, D - .04, .14, .18, (0, 0, lo - .16), col=CREAM, m='wood', skip='b', sub=1.6); block(k, D - .04, .14, .16, (0, 0, hi - .02), col=CREAM, m='wood', skip='t', sub=1.6)
    for q in range(n + 1): block(k, .13, .13, hi - lo, (-D / 2 + .08 + (D - .16) * q / n, 0, lo), col=CREAM, m='wood', skip='bt')
    s, h = (D - .16) / n - .15, hi - lo - .02
    for q in range(n):
        tilt = 26 if (i, q) in ((2, 1), (1, 2)) else 0
        with k.at(-D / 2 + .08 + (D - .16) * (q + .5) / n, -.03, hi, rx=-tilt):
            for sx in ((0, 1, -1) if tilt else (0,)): block(k, .07, .06, h, (sx * (s / 2 - .03), 0, -h), col='#e4d2ac', skip='bt', m='wood')
            for zz in ((-.07, -h) if tilt else ()): block(k, s, .06, .07, (0, 0, zz), col='#e4d2ac', skip='', m='wood')
            if not tilt: block(k, s, .06, .07, (0, 0, -h * .52), col='#e4d2ac', skip='', m='wood')

def glass(k, at, rz):
    """Panes for everything that has only a frame above. A separate, see-through piece."""
    with k.node('clear_shed', at, (0, 0, rz)):
        for i in range(3):
            a, b, lo, hi = pane(i); y = -D / 2 + .10; k.mesh([(a, y, lo), (b, y, lo), (b, y, hi(b)), (a, y, hi(a))], [(0, 1, 2, 3)], col='#dfeef0', m='glass', gloss=1, keep=True, smooth=0)
            x, lo, hi = VALLEYS[i + 1] - .02, EAVE + .1, RIDGE - .16; k.mesh([(x, -D / 2 + .08, lo), (x, D / 2 - .08, lo), (x, D / 2 - .08, hi), (x, -D / 2 + .08, hi)], [(0, 1, 2, 3)], col='#dfeef0', m='glass', gloss=1, keep=True, smooth=0)


# ---------- the doors, folded back ----------
def leaf(k, side, angle):
    """A door as wide as half the opening, drawn from its hinge. side -1 is the left one. What we see is its inner face."""
    w, h = (DOOR[1] - DOOR[0]) / 2 - .03, DOOR[2] - .06; s = side
    with k.at(DOOR[0] - .06 if s < 0 else DOOR[1] + .06, -D / 2 - .18, .05, rz=s * angle), k.at(rz=180):        # the inner face looks at -y
        block(k, w, .07, h, (s * w / 2, 0, 0), col=TEAL, m='boards', skip='b', sub=1.2); f = dict(y=-.035, col=CREAM, d=.045)
        for z in (.12, h * .50, h - .12): lath(k, (s * .02, z), (s * (w - .02), z), .19, **f)
        for a, b in ((.22, h * .5 - .10), (h * .5 + .10, h - .22)): lath(k, (s * .12, a + .06), (s * (w - .12), b - .06), .16, **f)
        for z in (.30, h - .32): block(k, .05, .16, .22, (-s * .02, .02, z), col='iron', skip='')
        with k.at(0, -.09): (plan_board if s < 0 else photo_and_cable)(k, s, w, h)
        k.solid(s * w / 2, 0, w, .2, h)

def plan_board(k, s, w, h):
    """A blackboard with the plan of the arm hangs on the left door."""
    x, z = s * w * .52, h * .56
    block(k, 1.72, .05, 1.26, (x, -.03, z), col='#21403c', skip='k', mid=True, m='sign')
    for a, b in (((-.90, -.66), (.90, -.66)), ((-.90, .66), (.90, .66)), ((-.87, -.66), (-.87, .66)), ((.87, -.66), (.87, .66))): lath(k, (x + a[0], z + a[1]), (x + b[0], z + b[1]), .09, .08, .01, '#c99a5e')
    def line(P, w=.050, col='#f2eee2'): [lath(k, (x + a[0], z + a[1]), (x + b[0], z + b[1]), w, .010, -.056, col, over=w * .6, m='sign') for a, b in zip(P, P[1:])]
    line([(-.46, -.40), (-.10, -.40)]); line([(-.36, -.38), (-.38, .06)]); line([(-.22, -.38), (-.20, .06)]); line([(-.38, .06), (-.20, .06), (-.20, .20), (-.38, .20), (-.38, .06)]); line([(-.30, .20), (.02, .48)]); line([(-.18, .14), (.12, .40)]); line([(.0, .50), (.14, .38)])
    line([(.08, .42), (.08, .24)]); line([(.08, .24), (-.04, .04), (.02, -.16)]); line([(.08, .24), (.22, .04), (.16, -.16)]); line([(.0, -.18), (.18, -.18), (.18, -.36), (.0, -.36), (.0, -.18)], col='#ffb45c')
    line([(-.70, -.40), (-.70, .48)], .030, '#8fc4de'); [line([(-.76, v), (-.64, v)], .030, '#8fc4de') for v in (-.40, .48)]; [line([(.40, .42 - i * .15), (.40 + u, .42 - i * .15)], .040, c) for i, (u, c) in enumerate(((.34, '#ffb45c'), (.26, '#f2eee2'), (.36, '#f2eee2'), (.20, '#f2eee2')))]; line([(.44, -.30), (.52, -.40), (.70, -.16)], .05, '#ffb45c')

def photo_and_cable(k, s, w, h, r=.24):
    """The right door shows a photo of the first arm (panel `arm`), right next to the big one, and a coil of cable. Below them is room for a bicycle."""
    with k.at(s * w * .40, .0, 1.97): framed(k, 'arm', 1.0, 1.26, '#ef5a24')
    x, z = s * w * .86, h * .74; block(k, .07, .16, .06, (x, -.05, z), col='iron'); k.lathe([(r + .06 * math.cos(a), .06 * math.sin(a)) for a in (i * math.tau / 5 - .6 for i in range(6))], (x, -.07, z - r * .80), (90, 0, 0), 'orange', n=14)


# ---------- on the front ----------
def letters(k, words, size, at, col, crooked=2, seed=3, gap=.02, d=.022):
    """A line of separate letters, each a little crooked. They lie flat on a board: `at` is the middle of the line on its face."""
    from PIL import ImageFont
    font = ImageFont.truetype(os.path.join(HERE, 'font', 'archivo-bold.ttf'), 200); step = [font.getlength(c) / 200 * size + gap for c in words]; q = random.Random(seed); x = at[0] - sum(step) / 2
    for c, w in zip(words, step):
        if c != ' ': k.text(c, size, d, (x + w / 2, at[1] - d / 2, at[2] + q.uniform(-.012, .012)), (90, q.uniform(-crooked, crooked), 0), col)
        x += w

def sign(k):
    """The name over the door, lit by three gooseneck lamps. They stand high and close to it, so that their morning shadows miss the letters."""
    with k.at((DOOR[0] + DOOR[1]) / 2, -D / 2 - .66, DOOR[2] + .14):                 # in front of the roof's edge, so that nothing cuts the letters
        block(k, 5.6, .08, .70, (0, 0, 0), col=CREAM, m='wood', skip='k', sub=1.5)
        for a, b in (((-2.86, 0), (2.86, 0)), ((-2.86, .70), (2.86, .70)), ((-2.82, 0), (-2.82, .70)), ((2.82, 0), (2.82, .70))): lath(k, a, b, .10, .06, -.02, TEAL)
        letters(k, "BEN'S WORKSHOP", .54, (0, -.04, .35), '#1c2f4a')
        for x in (-1.9, 0, 1.9): gooseneck(k, x, .03, .98, .40); rod(k, (x, .03, .70), (x, .03, .99), .028, BLACK, 4, 'metal'); block(k, .10, .62, .10, (x, .34, .30), col='#26252b', m='metal', skip='fk')

def gooseneck(k, x, y, z, reach=.72, r=.20, p=.6):
    """A lamp on a bent arm that shines back at what is below it."""
    k.tube([(x, y, z), (x, y - reach * .30, z + .20), (x, y - reach * .72, z + .22), (x, y - reach, z + .02)], .028, col='#26252b', n=4, m='metal')
    with k.at(x, y - reach, z, rx=-22): k.lathe([(.04, .05), (r, -.13), (r * .94, -.13), (.03, .02)], col=TEAL, m='metal', n=12, gloss=.4); k.ball(.065, (0, 0, -.09), col='lamp', n=1, glow=1, m='led')
    k.lamp(x, y - reach + .06, z - .16, 3.4, 'lamp', p, .06, .5)


def framed(k, id, w, h, col, back=False):
    """A photo in a deep frame, lit from above. Its middle is where we are, its back at y = 0. The browser hangs the picture in front of a sheet of paper, so that the frame is never empty while it loads."""
    k.panel(id, w, h, (0, -.12, 0)); u, v = w / 2 + .06, h / 2 + .06
    for p, q in (((-u - .07, -v), (u + .07, -v)), ((-u - .07, v), (u + .07, v)), ((-u, -v + .07), (-u, v - .07)), ((u, -v + .07), (u, v - .07))): lath(k, p, q, .14, .14, 0, col)
    sheet = lambda y: [(-u, y, -v), (u, y, -v), (u, y, v), (-u, y, v)]; k.mesh(sheet(-.09), [(0, 1, 2, 3)], col='#f3e6c8', m='sign', keep=True, smooth=0)
    if back: k.mesh(sheet(-.02), [(3, 2, 1, 0)], col='#d9a55c', m='boards', keep=True, smooth=0)
    gooseneck(k, 0, -.02, v + .20, .62, .17, .75)


# ---------- on the side toward the road ----------
CAT = (-1.35, 1.12, 1.30, 1.25)                                             # the open window: middle along the wall, sill, width, height

def cat_window(k):
    """Two sashes stand open. Somebody sits on the sill and watches the road."""
    x, z, w, h = CAT
    with k.at(W / 2, 0, 0, rz=90):
        for s in (1, -1):
            block(k, .14, .12, h + .16, (x + s * (w / 2 + .07), -.05, z - .02), col=CREAM, m='wood', skip='bk')
            with k.at(x + s * (w / 2 + .10), -.12, z + .02, rz=s * 14 + (180 if s < 0 else 0)):                  # the sashes lie nearly flat against the wall
                u = w / 2 + .02; t = .09
                for q in (t / 2, u - t / 2): block(k, t, .06, h - .04, (q, 0, 0), col=TEAL, m='wood', skip='b')
                for q in (0, h * .5 - .06, h - .04 - t): block(k, u, .055, t, (u / 2, 0, q), col=TEAL, m='wood', skip='')
        block(k, w + .46, .20, .14, (x, -.06, z + h), col=CREAM, m='wood', skip='k'); block(k, w + .56, .50, .09, (x, -.19, z - .08), col=CREAM, m='wood', skip='k')
        flower_box(k, (x, -.30, z - .50), w + .30)
        cat(k, (x - .20, -.16, z + .01), 1.62); pot(k, (x + .40, -.16, z + .01), .13, 'red')

def pot(k, at, r=.14, plant='red', seed=1, col='#c9683f'):
    """A clay pot with something that grows."""
    k.lathe([(r * .70, 0), (r * .95, r * 1.6), (r * 1.12, r * 1.6), (r * 1.12, r * 2.0), (0, r * 2.0)], at, col=col, m='plaster', n=10, smooth=30); leaves(k, (at[0], at[1], at[2] + r * 2.2), (r * .9, r * .9, r * 1.3), 7, r * .60, seed=seed)
    if plant: blossoms(k, (at[0], at[1], at[2] + r * 3.2), (r * 1.0, r * 1.0, r * .9), 6, r * .42, dict(red='#e0382b', gold='#f6bb35', white='#fbf3e4', pink='#ef6f7f')[plant], seed)

def blossoms(k, at, size, n, r, col, seed=1):
    q = random.Random(seed + 40)
    for i in range(n): a, d = i * 2.4 + .8, ((i + .5) / n) ** .5; k.ball(r * q.uniform(.8, 1.2), (at[0] + size[0] * d * math.cos(a), at[1] + size[1] * d * math.sin(a), at[2] + size[2] * (1 - d) * q.uniform(.4, 1)), col=col, n=1, m='leaf', j=.05)

def flower_box(k, at, w):
    """A wooden box with geraniums that hang over its edge."""
    x, y, z = at; block(k, w, .28, .26, (x, y, z), col='#a8693a', m='wood', skip='kt', sub=.9)
    for i in range(5): u = x + (i - 2) * w / 5.2; leaves(k, (u, y - .03, z + .27), (.17, .15, .16), 6, .095, seed=i); blossoms(k, (u, y - .07, z + .36), (.17, .15, .10), 5, .062, ('#e0382b', '#ef6f5a')[i % 2], i)

def cat(k, at, size):
    """A ginger cat that sits in the window. Its head and its tail are pieces of their own: the head follows cars, the tail swings."""
    from sculpt import Clay, flesh, near
    place = k.stack[-1]; fur, dark, white = '#e08a3c', '#a8561f', '#fbf0de'; world = lambda p: tuple(k.point(at[0] + p[0] * size, at[1] + p[1] * size, at[2] + p[2] * size)); turn = math.degrees(math.atan2(place[1][0], place[0][0]))
    neck, root = (0, -.045, .262), (.075, .085, .045)
    body = Clay(floor=0).limb([(0, .055, .085, .092, .105), (0, .030, .150, .084, .086), (0, -.015, .215, .060, .062), (0, -.045, .262, .046, .048)], 0).egg((.072, .010, .060), (.046, .085, .060), melt=.03, both=True).limb([(.032, -.050, .190, .032), (.036, -.078, .095, .025), (.036, -.086, .030, .024), (.036, -.106, .018, .024)], .02, both=True)
    with k.at(*at, k=size): flesh(k, body, *body.mesh(430, .012), fur, [(dark, lambda P: np.abs((P[:, 2] + .4 * P[:, 1] + 1) % .085 - .042) - .012 + 2 * np.maximum(-.02 - P[:, 1], 0), .012), (white, near((0, -.095, .185), (.050, .05, .070)), .02), (white, lambda P: P[:, 2] - .030 + 4 * np.maximum(P[:, 1] + .05, 0), .01)])
    head = Clay().egg((0, 0, .058), (.070, .062, .057)).egg((0, -.050, .040), (.036, .030, .025), melt=.02).limb([(.040, .0, .096, .028, .014), (.056, .002, .150, .006, .004)], .008, both=True)
    with k.node('cat_head', world(neck), (0, 0, turn - 10)), k.at(k=size):
        flesh(k, head, *head.mesh(300, .008), fur, [(dark, lambda P: .100 - P[:, 2] + 1.1 * np.abs(P[:, 0]), .015), (white, near((0, -.066, .034), (.042, .034, .028)), .010)])
        for s in (1, -1): k.ball(.0155, (s * .029, -.053, .066), k=(1, .6, 1.1), col='#2a3a22', n=1, gloss=.9)
        k.ball(.009, (0, -.080, .050), k=(1.2, .7, .8), col='#d4685e', n=1)
    tail = Clay().limb([(0, 0, 0, .030), (.060, .020, .005, .029), (.110, -.045, -.010, .028), (.120, -.130, -.050, .027), (.118, -.165, -.150, .025), (.135, -.160, -.235, .020)], 0)
    with k.node('cat_tail', world(root), (0, 0, turn)), k.at(k=size): flesh(k, tail, *tail.mesh(210, .010), fur, [(dark, lambda P: np.abs((P[:, 2] + 1) % .09 - .045) - .016, .012), (white, lambda P: P[:, 2] + .205, .015)])

def logs(k, at, n, rows, gap=.215, seed=2, keep=lambda i, r: True):
    """Firewood, stacked with its ends toward you."""
    q = random.Random(seed); V, F, C = [], [], []
    for r in range(rows):
        for i in range(n):
            if not keep(i, r): continue
            x, z, s, y = (i + .5 * (r % 2) - n / 2 + .25) * gap + q.uniform(-.012, .012), (r + .5) * gap * .87, gap * q.uniform(.50, .56), q.uniform(-.05, .03); a0, b, m = q.uniform(0, 6), len(V), 6
            ring = [(x + s * math.cos(a0 + j * math.tau / m), z + s * math.sin(a0 + j * math.tau / m)) for j in range(m)]; V += [(u, y, v) for u, v in ring] + [(u, y + .3, v) for u, v in ring]
            F += [tuple(b + j for j in range(m))] + [(b + j, b + m + j, b + m + (j + 1) % m, b + (j + 1) % m) for j in range(m)]
            core, bark = lin(q.choice(('#ecc283', '#dfae6c', '#f0cf98', '#d49b58'))), lin(q.choice(('#6d4a34', '#7d5a41', '#5a4032'))); C += [np.tile(core, (3, 1))] * (m - 2) + [np.tile(bark, (3, 1))] * (2 * m)
    C = np.concatenate(C); k.mesh([(x, y, z) for x, y, z in V], F, at, col='oak', m='wood', smooth=0, keep=True, grad=lambda P, _: C)

def lean_to(k):
    """A narrow roof along the back half of the wall, with the wood for the winter under it."""
    with k.at(W / 2, 0, 0, rz=90):
        x0, x1, deep = .35, 2.90, .60; mid = (x0 + x1) / 2
        for x in (x0 + .07, x1 - .07): block(k, .14, .14, 1.52, (x, -deep + .07, 0), col=BEAM, m='wood', skip='bt', sub=1.0)
        block(k, x1 - x0 + .16, .13, .13, (mid, -deep + .07, 1.50), col=BEAM, m='wood', skip='k')
        with k.at(mid, 0, 1.95, rx=24): block(k, x1 - x0 + .4, .90, .07, (0, -.45, 0), col=ROOF, m='metal', gloss=.35, skip='k'); [block(k, .055, .90, .05, ((i - 2) * .70, -.45, .07), col='#55647f', m='metal', skip='bk') for i in range(5)]
        block(k, x1 - x0 - .1, .2, 1.40, (mid, -.20, .05), col='#4a3528', m='wood', skip='bkt'); logs(k, (mid, -.50, .06), 11, 7, .22, keep=lambda i, r: r < 5 or i > 3 + (r - 5) * 3)
        with k.at(x0 - .50, -.72): k.cyl(.27, .44, col='#7d5a41', n=9, b=0, m='wood'); patch(k, disc(.25, 9), (0, 0, .445), col='#ecc283', m='wood'); axe(k, (.02, .02, .46)); k.solid(0, 0, .6, 0, .5)
        k.solid(mid, -deep / 2, x1 - x0 + .1, deep, 1.6)

def axe(k, at):
    """It sticks in the chopping block."""
    with k.at(*at, rx=-38, rz=24): rod(k, (0, 0, .02), (0, -.02, .78), .032, '#d99a55', 5, 'wood'); k.slab([(-.20, -.06), (-.19, .09), (.0, .05), (.08, .06), (.08, -.03), (0, -.03)], .06, (0, 0, 0), (0, 0, 90), '#aeb9c4', 0, m='metal', gloss=.6)


# ---------- the shady side, and on the roof ----------
BARREL = (-W / 2 - .40, -D / 2 - .50)

def gutter(k):
    """Rain from the roof runs into a barrel at the front corner."""
    x, z, y0, y1, r = -W / 2 - .48, EAVE - .30, -D / 2 - .55, D / 2 + .32, .09; cop = dict(col='#c26a35', m='metal', gloss=.45); n = 5
    V = [(x + r * math.cos(math.pi + math.pi * i / (n - 1)), y, z + r * math.sin(math.pi + math.pi * i / (n - 1))) for y in (y0, y1) for i in range(n)]; k.mesh(V, [(i, i + 1, i + 1 + n, i + n) for i in range(n - 1)], mods=[thicken(.02)], **cop)
    bx, by = BARREL; k.tube([(x, y0 + .12, z - .06), (x + .02, y0 + .16, z - .34), (x + .16, y0 + .24, z - .62), (x + .16, y0 + .24, 1.80), (bx + .02, by + .02, 1.44)], .055, n=6, round=False, **cop)

def rain_barrel(k):
    x, y = BARREL; [block(k, .16, .60, .13, (x + s * .22, y, 0), col='#8f887d', m='stone') for s in (1, -1)]
    k.lathe([(.37, .13), (.44, .66), (.37, 1.20), (.31, 1.20), (.31, 1.12), (0, 1.12)], (x, y, 0), col='#a8693a', m='wood', n=14, smooth=30); [k.lathe([(r, z - .05), (r + .025, z - .05), (r + .025, z + .05), (r, z + .05)], (x, y, 0), col='#3a4350', m='metal', n=14, smooth=30) for r, z in ((.395, .30), (.395, 1.02))]
    patch(k, disc(.31, 12), (x, y, 1.13), col='#2f6f8c', m='metal', gloss=.95); rod(k, (x - .02, y - .38, .44), (x - .02, y - .60, .40), .035, 'gold'); k.solid(x, y, .9, 0, 1.2)

def ladder(k, foot, head, n=9, w=.52, col='#dba45f'):
    """Leaned against the eave: somebody still works on the panels."""
    k.solid(foot[0] + .3, foot[1], .7, w, 1.8)
    a, b = Vector(foot), Vector(head); s = (b - a).cross(Vector((0, 0, 1))).normalized() * w / 2
    for q in (1, -1): rod(k, tuple(a + s * q), tuple(b + s * q * .86), .042, col, 4, 'wood')
    for i in range(n): t = (i + .6) / n; p, u = a.lerp(b, t), s * (1 - .14 * t); rod(k, tuple(p + u), tuple(p - u), .030, col, 4, 'wood')

def stovepipe(k, x=-1.98, y=1.55):
    """The pipe of the stove leaves the roof near the first ridge."""
    z = roofline(x); g = dict(col='#33343c', m='metal', gloss=.35); top = RIDGE + .75
    k.lathe([(.30, -.12), (.17, .12), (.15, .34)], (x, y, z), col='#55647f', m='metal', n=10, gloss=.35); k.cyl(.125, top - z + .3, (x, y, z - .3), n=10, b=0, **g); k.cyl(.15, .09, (x, y, top - .16), n=10, b=0, **g)
    for a in (30, 150, 270): rod(k, (x + .11 * math.cos(math.radians(a)), y + .11 * math.sin(math.radians(a)), top - .05), (x + .13 * math.cos(math.radians(a)), y + .13 * math.sin(math.radians(a)), top + .18), .02, '#33343c', 4)
    k.lathe([(0, .02), (.26, 0), (.24, .04), (.05, .20), (0, .21)], (x, y, top + .16), n=10, **g); k.spot('smoke', x, y, top + .42)

def antenna(k, x=2.30, y=2.2):
    """A mast with a homemade directional antenna."""
    z0, z1 = EAVE + .6, RIDGE + 2.25; c = '#dfe6ec'; rod(k, (x, y, z0), (x, y, z1), .042, c, 6)
    with k.at(x, y, z1 - .28, rz=62):
        rod(k, (-.80, 0, 0), (1.0, 0, 0), .034, c, 4)
        for i, L in enumerate((1.15, 1.02, .88, .78, .70)): u = -.70 + i * .40; rod(k, (u, -L / 2, .04), (u, L / 2, .04), .024, c, 4)
        block(k, .16, .16, .18, (-.36, 0, -.20), col='orange', skip='')
    k.ball(.065, (x, y, z1 + .05), col='tail', n=1, glow=1, m='led')
    for a in (110, 230, 345): u, v = x + 1.25 * math.cos(math.radians(a)), y + 1.0 * math.sin(math.radians(a)); v = min(3.2, v); rod(k, (x, y, z1 - .75), (u, v, roofline(min(u, 4.69)) + .10), .012, '#9fb0c0', 3)
