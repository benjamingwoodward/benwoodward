"""The finish line of the Helsinki Marathon, set up for one night on the old church square: a steel gantry over the road, a clock,
a tape to run through, flags, barriers, and everything a runner needs after forty-two kilometers.

    python places/finish.py          writes build/finish.npz

Bright, exact event technology between crooked medieval walls. Places are given as road meters and meters beside the road (see road_at in island.py).
"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from market import *
from camp import ice_lantern

LINE = 345                                             # road meter of the finish line. The nose of the car crosses it when its middle is at 343
BLUE, SKY, ICE, STEEL, FLAME = '#1c3f8f', '#4f8fd6', '#eef2f7', '#c3cfdc', '#f4511e'

def beside(k, s, side, rz=0):
    """A space on the ground next to the road: x to the right of the driver, y ahead."""
    x, y, _, turn = road_at(s, side); return k.at(x, y, ground(x, y), turn + rz)

def low(k, x, y):
    """Height of the ground under a point, in the current space."""
    X, Y, Z = k.point(x, y, 0); return ground(X, Y) - Z


# ---------- the gantry ----------
def truss(k, a, b, u, v, w=.42, r=.045, step=.62):
    """A square lattice girder from a to b: four pipes and a zigzag between them. u, v: the two directions across it."""
    a, b, u, v = (Vector(p) for p in (a, b, u, v)); n = max(2, round((b - a).length / step)); C = [(u * i + v * j) * w / 2 for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for c, d in zip(C, C[1:] + C[:1]):
        pole(k, [a + c, b + c], r, STEEL)
        for i in range(n): p, q = (d, c) if i % 2 else (c, d); pole(k, [a.lerp(b, i / n) + p, a.lerp(b, (i + 1) / n) + q], r * .62, '#93a5b8')

def balloons(k, at, colors, seed=0):
    """A bunch of balloons on strings."""
    q = random.Random(seed); x, y, z = at
    for i, c in enumerate(colors):
        a, r = i * 2.4, .12 + .10 * i; X, Y, Z = x + r * math.cos(a), y + r * math.sin(a) * .8, z + 1.15 + .16 * (i * 2 % 5) + q.uniform(0, .08)
        k.lathe([(0, -.30), (.05, -.25), (.16, -.12), (.20, .02), (.17, .15), (.09, .22), (0, .24)], (X, Y, Z), col=c, n=9, m='metal', gloss=.6, smooth=180); k.tube([(x, y, z), (X * .7 + x * .3, Y * .7 + y * .3, z + .5), (X, Y, Z - .29)], .009, col=ICE, n=3, m='cloth', round=False)

def gantry(k):
    half, under, top = 3.10, 4.52, 5.42; mid = (under + top) / 2
    for s in (1, -1):
        g = low(k, s * half, 0); truss(k, (s * half, 0, g), (s * half, 0, top + .44), (1, 0, 0), (0, 1, 0)); block(k, .80, .95, .12, (s * half, 0, g - .04), col='#6d7f93', m='metal'); k.solid(s * half, 0, .55, .55, h=5)
        with k.at(s * half, 0, g + .10):                                                                                     # padding around the leg
            for a in range(4):
                with k.at(rz=90 * a):
                    faces(k, [[(-.29, -.29, 0), (.29, -.29, 0), (.29, -.29, 2.30), (-.29, -.29, 2.30)]], BLUE, 'cloth', 1.2); faces(k, [[(-.29, -.30, z), (.29, -.30, z), (.29, -.30, z + .14), (-.29, -.30, z + .14)] for z in (.04, 2.12)], FLAME, 'cloth')
                    if a % 2 == 0: letters(k, '42.195 KM', .30, (0, -.38, 1.16), ICE, rot=(90, -90, 0))
            faces(k, [[(-.29, -.29, 2.30), (.29, -.29, 2.30), (.29, .29, 2.30), (-.29, .29, 2.30)]], BLUE, 'cloth'); cap(k, .60, .60, .14, (0, 0, 2.29))
        balloons(k, (s * (half - .12), -.34, 2.5), (FLAME, ICE, SKY, BLUE, ICE)[::s], 3 + s)
    truss(k, (-half - .21, 0, top + .23), (half + .21, 0, top + .23), (0, 1, 0), (0, 0, 1), step=.70); [mantle(k, [(s * 1.05, 0, top + .46), (s * (half + .2), 0, top + .46)], .58, .17, 4 + s) for s in (1, -1)]
    # the banner: English for those who arrive, Finnish for those who look back
    k.panel('finish', 5.0, .80, (0, -.20, mid)); [faces(k, [[(-x, y, z0), (x, y, z0), (x, y, z1), (-x, y, z1)]], c, 'cloth', 1.3) for x, y, z0, z1, c in ((2.52, -.15, under + .04, top - .03, BLUE), (.86, -.155, top + .60, top + 1.06, '#141a2a'))]
    for sy in (-1, 1): [block(k, 5.24, .10, .06, (0, sy * .17, z), col=ICE, m='metal', hide='') for z in (under - .02, top - .03)]; [block(k, .10, .10, top - under, (s * 2.57, sy * .17, under), col=ICE, m='metal', hide='tu') for s in (1, -1)]
    with k.at(0, .15, rz=180): faces(k, [[(-2.52, 0, under + .04), (2.52, 0, under + .04), (2.52, 0, top - .03), (-2.52, 0, top - .03)]], BLUE, 'cloth', 1.3); letters(k, 'MAALI', .80, (0, -.10, mid), ICE, font='wide', space=1.25)
    faces(k, [[(2.52, -.12, under + .01), (-2.52, -.12, under + .01), (-2.52, .12, under + .01), (2.52, .12, under + .01)]], ICE, 'metal'); [k.tube([(-2.5, sy * .235, under - .01), (2.5, sy * .235, under - .01)], .030, col='signal', m='led', n=4, round=False, glow=1) for sy in (-1, 1)]
    # the clock counts, and stops at three and a half hours
    z = top + .47; block(k, 1.98, .30, .72, (0, 0, z), col='#2a3142', m='metal', hide='fu'); k.panel('clock', 1.70, .42, (0, -.17, z + .36)); cap(k, 2.02, .36, .17, (0, 0, z + .71))
    [block(k, 1.98, .06, .14, (0, -.15, z + a), col=ICE, m='metal', hide='b') for a in (0, .58)]; [block(k, .14, .06, .44, (s * .92, -.15, z + .14), col=ICE, m='metal', hide='tub') for s in (1, -1)]
    for x in (-1.7, 1.7): [k.lamp(x, sy * .9, under - .25, 8, '#dbe9ff', 1.3, .10, .4) for sy in (-1, 1)]
    k.lamp(0, -1.5, mid, 6, '#dbe9ff', .9, .05, 0); k.lamp(0, -.9, z + .3, 4, 'lamp', .7, .1, .6)
    for i, s in enumerate((-1, 1)): k.spot(f'confetti{i + 1}', s * half, -.2, top + .5)

def on_road(k, y0, y1, x0, x1, n, cols, lift=.07, m='cloth', **kw):
    """A strip across the road that follows its shape."""
    X = [x0 + (x1 - x0) * i / n for i in range(n + 1)]; p = lambda x, y: (x, y, low(k, x, y) + lift); faces(k, [[p(a, y0), p(b, y0), p(b, y1), p(a, y1)] for a, b in zip(X, X[1:])], cols, m, **kw)

def mat(k):
    """A mat that feels the runners' chips, a checkered line, and two thin lines of light."""
    for s in (-1, 1): on_road(k, *sorted((s * .46, s * 1.06)), -2.34, 2.34, 6, BLUE); on_road(k, s * .76 - .035, s * .76 + .035, -2.34, 2.34, 6, 'signal', .10, 'led', glow=1)
    for j in (0, 1): on_road(k, -.46 + .46 * j, .46 * j, -2.34, 2.34, 10, [(ICE, '#1a2136')[(i + j) % 2] for i in range(10)])

def blue_line(k):
    """Every marathon paints the shortest way on the road. It has led the runners through the whole town."""
    for i in range(12):
        s = LINE - 2.4 - i * 1.55; a, b = road_at(s - .55, .45), road_at(s + .55, .45); t = math.radians(road_at(s)[3]); u, v = .09 * math.cos(t), .09 * math.sin(t); q = [(p[0] + e * u, p[1] + e * v) for p, e in ((a, -1), (a, 1), (b, 1), (b, -1))]; faces(k, [[(*p, ground(*p) + .07) for p in q]], BLUE, 'sign')

def tape(k):
    """The ribbon across the road. It has a node of its own, because the car tears it."""
    at = k.point(0, -.42, 1.02)
    with k.node('tape', at, (0, 0, road_at(LINE)[3])):
        n = 12; X = [-2.80 + 5.60 * i / n for i in range(n + 1)]; dip = lambda x: -.10 * (1 - (x / 2.8) ** 2); wave = lambda x: .03 * math.sin(x * 4)
        for i, (a, b) in enumerate(zip(X, X[1:])): faces(k, both([(a, wave(a), dip(a) - .11), (b, wave(b), dip(b) - .11), (b, wave(b), dip(b) + .11), (a, wave(a), dip(a) + .11)]), ICE if i % 2 and i < n - 1 else FLAME, 'cloth')


# ---------- along the road ----------
def barrier(k, s, side, words=None, col=BLUE, bells=0):
    """A steel fence with cloth over it, two meters long, standing just outside the road. bells: cowbells on its rail, to ring for the runners."""
    with beside(k, s, side * 2.70, -90 * side):        # its front looks across the road
        w, h = 2.0, 1.06; g = [low(k, sx * w / 2, 0) for sx in (-1, 1)]; at = lambda sx, z, y=0: (sx * w / 2, y, z + (g[0] + g[1]) / 2 + sx * (g[1] - g[0]) / 2); ink = BLUE if col == ICE else ICE; q = lambda a, b, y: [at(-.97, a, y), at(.97, a, y), at(.97, b, y), at(-.97, b, y)]
        for a, b in ((at(-1, .02), at(-1, h)), (at(1, .02), at(1, h)), (at(-1, h), at(1, h)), (at(-1, .22), at(1, .22))): pole(k, [a, b], .038, STEEL)
        for sx in (-.8, .8): pole(k, [at(sx, .06, -.30), at(sx, .06, .30)], .034, STEEL)
        faces(k, [q(.28, 1.02, -.05), q(.28, 1.02, .05)[::-1]], col, 'cloth', .8); faces(k, [q(.28, .42, -.055)], FLAME, 'cloth'); mantle(k, [at(-.98, h + .02), at(0, h + .02), at(.98, h + .02)], .13, .09, s)
        if words: letters(k, words, .36, (0, -.13, .72 + (g[0] + g[1]) / 2), ink, rot=(90, math.degrees(math.atan2(g[0] - g[1], w)), 0))
        for i in range(bells): k.lathe([(.035, 0), (.06, -.05), (.10, -.20), (.085, -.20), (0, -.10)], at(-.6 + i * .5, h - .02, -.13), (0, 0, 0), GOLD, n=7, m='metal', gloss=.6)
        k.solid(0, 0, w, .12, h=1.1)

def cheer(k, s, side, words, col, ink, tip):
    """A sign painted by hand. Somebody has pushed it into the snow behind the fence."""
    with beside(k, s, side, 6 * tip), k.at(ry=tip): pole(k, [(0, .04, -.2), (0, .04, 1.5)], .03, 'pine', 'wood'); block(k, .30 * len(words) + .14, .05, .58, (0, 0, 1.45), col=col, m='wood', hide=''); letters(k, words, .36, (0, -.10, 1.73), ink); mantle(k, [(-.13 * len(words), 0, 2.03), (.13 * len(words), 0, 2.03)], .12, .08, s)

def flag(k, i, s, side, kind, high=5.4):
    """A flag on a tall pole. The cloth has a node of its own and moves in the wind."""
    x, y, _, turn = road_at(s, side); z = ground(x, y); k.solid(x, y, .16, h=5)
    with k.at(x, y, z): k.lathe([(.075, -.1), (.060, high * .5), (.045, high)], col=ICE, n=6, m='metal', gloss=.3); k.ball(.09, (0, 0, high + .06), col=GOLD, n=1, m='metal'); cap(k, .5, .5, .16, (0, 0, -.03), round=True)
    with k.node(f'flag{i}', (x, y, z + high - .10), (0, 0, turn + 18)):
        X, Z = (.05, .52, .86, 1.72), (0, -.38, -.68, -1.06); wave = lambda x, z: (x, .10 * math.sin(x * 3.6) * min(1, x * 2), z - .10 * x)
        for a, b in zip(X, X[1:]):
            for c, d in zip(Z, Z[1:]): faces(k, both([wave(a, d), wave(b, d), wave(b, c), wave(a, c)]), kind if kind != 'finland' else BLUE if a == .52 or c == -.38 else ICE, 'cloth')


# ---------- the square behind the line ----------
def snow_bank(k, a, b, side=-3.25):
    """What the plough has left along the square, with ice lanterns on it. A car slides along it and does not get caught between the things behind."""
    P = [road_at(s, side)[:2] for s in np.linspace(a, b, max(3, round((b - a) / .7) + 1))]; mantle(k, [(x, y, ground(x, y) - .06) for x, y in P], .80, .52, round(a))
    for p, q in zip(P, P[1:]):
        with k.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, ground(*p), math.degrees(math.atan2(q[1] - p[1], q[0] - p[0]))): k.solid(0, 0, math.dist(p, q) + .06, .62, h=.5)
    for t in (.16, .84): x, y = road_at(a + (b - a) * t, side)[:2]; ice_lantern(k, (x, y, ground(x, y) + .40), .9, .55, 4.)

def photo_board(k, w=1.28, h=1.70):
    """The picture of the day, under a small roof."""
    z0 = .74; b = w / 2 + .11; top = z0 + h + .12; k.panel('run', w, h, (0, -.10, z0 + h / 2))
    for s in (1, -1): block(k, .16, .16, top + .2, (s * b, 0, -.1), col='#7a4326', m='wood', hide='tu', sub=1.3)
    for z in (z0 - .13, z0 + h): block(k, 2 * b - .16, .13, .13, (0, 0, z), col='#7a4326', m='wood', hide='lrb')
    faces(k, both([(-b, .02, z0 - .1), (b, .02, z0 - .1), (b, .02, top), (-b, .02, top)]), WARM, 'boards', 1.2); snowy_roof(k, 2 * b + .55, -.38, .32, top + .02, .56, .22); k.mesh([(-b - .1, -.10, top), (b + .1, -.10, top), (0, -.10, top + .52)], [(0, 1, 2)], col=WARM, m='boards', keep=True, smooth=0)
    for s in (1, -1): k.ball(.06, (s * .34, -.36, top + .02), col='lamp', n=1, m='led', glow=1)
    k.lamp(0, -.95, top - .35, 5, 'lamp', 1.5, .08, .5); cap(k, 2.0, 1.0, .16, (0, .05, -.04), round=True); k.solid(0, 0, 2 * b + .1, .3, h=2)

def medal_rack(k):
    """Medals for everybody who arrives. Each hangs in a node of its own and swings when somebody crosses the line."""
    w, h = 2.1, 1.62; turn = math.degrees(k.stack[-1].to_euler().z)
    for s in (1, -1): z = low(k, s * w / 2, 0); pole(k, [(s * w / 2, 0, z), (s * w / 2, 0, h)], .045, ICE); pole(k, [(s * w / 2, -.34, z + .03), (s * w / 2, .34, z + .03)], .045, ICE)
    pole(k, [(-w / 2 - .06, 0, h), (w / 2 + .06, 0, h)], .045, ICE); sign(k, 'WELL RUN', .25, 1.72, .36, (0, 0, h + .04), BLUE, ICE); mantle(k, [(-.86, 0, h + .40), (.86, 0, h + .40)], .14, .10, 2)
    for i in range(6):
        with k.node(f'medal{i + 1}', k.point(-.80 + i * .32, -.05, h), (0, 0, turn)):
            faces(k, [[(-.012, 0, -.62), (.012, 0, -.62), (.085, 0, -.02), (.02, 0, -.02)], [(-.012, -.008, -.62), (.012, -.008, -.62), (-.02, -.008, -.02), (-.085, -.008, -.02)]], (BLUE, FLAME)[i % 2], 'cloth'); k.cyl(.125, .035, (0, .012, -.71), (90, 0, 0), GOLD, n=12, b=0, m='metal', gloss=.7); k.slab(star(.068, 5, .5), .02, (0, -.055, -.71), col='#fff0b8', b=0, m='sign')
    k.lamp(0, -.7, 1.7, 4.5, 'lamp', 1.0, .06, .3); k.solid(0, 0, w, .3, h=1.6)

def table(k):
    """Water and bananas."""
    q = random.Random(5); w, d, h = 2.0, .74, .84; block(k, w + .06, d + .06, h, col=ICE, m='cloth', sub=.7); faces(k, [[(-w / 2 - .035, -d / 2 - .035, z), (w / 2 + .035, -d / 2 - .035, z), (w / 2 + .035, -d / 2 - .035, z + .13), (-w / 2 - .035, -d / 2 - .035, z + .13)] for z in (.10, .62)], SKY, 'cloth')
    cup = capture(k, lambda: (k.lathe([(.048, 0), (.066, .15), (.052, .15), (.050, .12)], col='white', n=7, m='metal'), k.lathe([(0, .125), (.053, .122)], col='#7fc0ea', n=7, m='ice', gloss=.7))); stamp(k, cup, [turned((-.84 + i * .165 + q.uniform(-.015, .015), -.24 + j * .17, h)) for i in range(6) for j in range(3) if (i, j) not in ((2, 0), (4, 0))])
    for x, y, a in ((.34, -.10, 20), (.66, .08, -30), (.52, -.20, 75)):
        for j in range(4): k.tube([(-.17, 0, .02), (-.08, -.06, .03), (.05, -.07, .035), (.16, -.02, .05)], [.022, .040, .040, .018], (x, y, h + .02), (0, 0, a + (j - 1.5) * 17), '#f6c927' if j else '#e8b21c', n=5, m='plain', round=False)
    k.cyl(.17, .40, (.82, .18, h), col=SKY, n=10, b=0, m='metal', gloss=.5); k.cyl(.18, .06, (.82, .18, h + .40), col=ICE, n=10, b=0, m='metal'); k.solid(0, 0, w, d, h=.9); k.lamp(0, -.3, 1.9, 5, 'lamp', 1.1, .08, .5)

def rest_place(k):
    """A chair with a warming blanket of blue foil, and a pair of shoes that has seen forty-two kilometers."""
    for s in (1, -1): pole(k, [(s * .24, -.24, 0), (s * .24, -.24, .46)], .028, 'pine', 'wood'); pole(k, [(s * .24, .22, 0), (s * .22, .30, 1.02)], .028, 'pine', 'wood')
    n = 6; block(k, .56, .54, .05, (0, 0, .45), col='pine', m='wood'); P = [(.34, 1.02), (.27, 1.10), (.18, .92), (.10, .56), (-.18, .53), (-.33, .50), (-.38, .30), (-.36, .06)]; sheet(k, [(-.30 + .60 * j / (n - 1) + .03 * math.sin(i * 1.7 + j), y, z + .025 * math.sin(j * 2.3 + i)) for i, (y, z) in enumerate(P) for j in range(n)], n, '#3f86d8', 'metal', gloss=.65)
    for x, y, a in ((.46, -.46, 12), (.68, -.38, -18)):
        with k.at(x, y, 0, a, k=1.35): k.slab([(-.15, .02), (.14, .02), (.17, .05), (.15, .09), (.04, .11), (-.03, .17), (-.13, .18), (-.16, .10)], .10, col=FLAME, m='cloth', b=0, rot=(0, 0, 90)); k.slab([(-.165, 0), (.16, 0), (.18, .035), (-.165, .035)], .115, col=ICE, m='wood', b=0, rot=(0, 0, 90))
    k.solid(0, 0, .6, .6, h=1)


if __name__ == '__main__':
    k = Kit('finish'); blue_line(k)
    with k.at(*road_at(LINE)): gantry(k); mat(k); tape(k)
    for draw, s, side, rz in ((rest_place, 347.3, -4.3, 40), (photo_board, 349.7, -3.6, 34), (table, 349.4, -6.4, 52), (medal_rack, 352.9, -4.55, 34)):
        with beside(k, s, side, rz): draw(k)
    for i, s in enumerate((346.9, 349.0, 351.1, 353.2)): barrier(k, s, 1, (None, 'HELSINKI')[i % 2], (ICE, BLUE)[i % 2], (3, 0, 2, 0)[i])
    barrier(k, 336.8, -1, 'HELSINKI'); cheer(k, 346.8, 3.3, 'HYVÄ', 'mustard', '#7a1b28', -7); cheer(k, 351.2, 3.4, 'JAKSAA', ICE, BLUE, 6)
    for i, (s, side, kind) in enumerate(((346.4, 3.15, 'finland'), (347.95, 3.15, FLAME), (349.5, 3.2, 'finland'), (350.2, -7.3, BLUE), (351.6, -7.0, 'finland'))): flag(k, i + 1, s, side, kind)       # none further on: the camera comes through there
    snow_bank(k, 345.6, 348.35); snow_bank(k, 349.25, 352.0)
    peel(k, ground); k.save()
