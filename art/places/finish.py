"""The finish line of the Helsinki Marathon, set up for one night on the old church square: a steel gantry over the road, a clock,
a tape to run through, flags, barriers, and everything a runner needs after forty-two kilometers.

    python places/finish.py          writes build/finish.npz

Bright, exact event technology between crooked medieval walls. Everything is placed along the road (see road_at in island.py):
x to the right of the driver, y ahead, and the line itself at y = 0.
"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from market import *

LINE = 344                                             # road meter of the finish line
BLUE, ICE, STEEL, FLAME = '#1c3f8f', '#eef2f7', '#c3cfdc', '#f4511e'

def low(k, x, y):
    """Height of the ground under a point, in the current space."""
    X, Y, Z = k.point(x, y, 0); return ground(X, Y) - Z


# ---------- the gantry ----------
def truss(k, a, b, u, v, w=.42, r=.045, step=.62):
    """A square lattice girder from a to b: four pipes and a zigzag between them. u, v: the two directions across it."""
    a, b, u, v = (Vector(p) for p in (a, b, u, v)); n = max(2, round((b - a).length / step)); C = [(u * i + v * j) * w / 2 for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for q, c in enumerate(C): d = C[(q + 1) % 4]; pole(k, [a + c, b + c], r, STEEL); [pole(k, [a.lerp(b, i / n) + (d if i % 2 else c), a.lerp(b, (i + 1) / n) + (c if i % 2 else d)], r * .62, '#93a5b8') for i in range(n)]

def balloons(k, at, colors, seed=0):
    """A bunch of balloons on strings."""
    q = random.Random(seed); x, y, z = at
    for i, c in enumerate(colors): a = i * 2.4; r = .12 + .10 * i; p = (x + r * math.cos(a), y + r * math.sin(a) * .8, z + 1.15 + .16 * ((i * 2) % 5) + q.uniform(0, .08)); k.lathe([(0, -.30), (.05, -.25), (.16, -.12), (.20, .02), (.17, .15), (.09, .22), (0, .24)], p, col=c, n=9, m='metal', gloss=.6, smooth=180); k.tube([(x, y, z), (p[0] * .7 + x * .3, p[1] * .7 + y * .3, z + .5), (p[0], p[1], p[2] - .29)], .009, col=ICE, n=3, m='cloth', round=False)

def gantry(k):
    half, under, top = 3.06, 4.52, 5.42
    for s in (1, -1):
        g = low(k, s * half, 0); truss(k, (s * half, 0, g), (s * half, 0, top + .44), (1, 0, 0), (0, 1, 0)); block(k, .95, .95, .12, (s * half, 0, g - .04), col='#6d7f93', m='metal'); k.solid(s * half, 0, .55, .55, h=5)
        with k.at(s * half, 0, g + .10):                                                                                     # padding around the legs
            for a in range(4):
                with k.at(rz=90 * a): faces(k, [[(-.29, -.29, 0), (.29, -.29, 0), (.29, -.29, 2.30), (-.29, -.29, 2.30)]], BLUE, 'cloth', 1.2); faces(k, [[(-.29, -.30, z), (.29, -.30, z), (.29, -.30, z + .14), (-.29, -.30, z + .14)] for z in (.04, 2.12)], FLAME, 'cloth'); a % 2 or letters(k, '42.195 KM', .30, (0, -.38, 1.16), ICE, rot=(90, -90, 0))
            faces(k, [[(-.29, -.29, 2.30), (.29, -.29, 2.30), (.29, .29, 2.30), (-.29, .29, 2.30)]], BLUE, 'cloth'); cap(k, .60, .60, .14, (0, 0, 2.29))
        balloons(k, (s * half - s * .12, -.34, 2.5), (FLAME, ICE, '#4f8fd6', BLUE, ICE)[::s], 3 + s)
    truss(k, (-half - .21, 0, top + .23), (half + .21, 0, top + .23), (0, 1, 0), (0, 0, 1), step=.70); mantle(k, [(-half - .2, 0, top + .46), (-1.05, 0, top + .46)], .58, .17, 4); mantle(k, [(1.05, 0, top + .46), (half + .2, 0, top + .46)], .58, .17, 5)
    # the banner: lettering for those who arrive, and the Finnish word for those who look back
    mid = (under + top) / 2; k.panel('finish', 5.0, .80, (0, -.20, mid))
    for sy in (-1, 1): [block(k, 5.24, .10, .06, (0, sy * .17, z), col=ICE, m='metal', hide='') for z in (under - .02, top - .03)]; [block(k, .10, .10, top - under, (s * 2.57, sy * .17, under), col=ICE, m='metal', hide='tu') for s in (1, -1)]
    with k.at(0, .15, rz=180): faces(k, [[(-2.52, 0, under + .04), (2.52, 0, under + .04), (2.52, 0, top - .03), (-2.52, 0, top - .03)]], BLUE, 'cloth', 1.3); letters(k, 'MAALI', .80, (0, -.10, mid), ICE, font='wide', space=1.25)
    faces(k, [[(2.52, -.12, under + .01), (-2.52, -.12, under + .01), (-2.52, .12, under + .01), (2.52, .12, under + .01)]], ICE, 'metal'); [k.tube([(-2.5, sy * .235, under - .01), (2.5, sy * .235, under - .01)], .030, col='signal', m='led', n=4, round=False, glow=1) for sy in (-1, 1)]
    # the clock counts, and stops at three and a half hours
    z = top + .47; block(k, 1.98, .30, .72, (0, 0, z), col='#2a3142', m='metal', hide='fu'); k.panel('clock', 1.70, .42, (0, -.17, z + .36)); [block(k, 1.98, .06, h, (0, -.15, z + a), col=ICE, m='metal', hide='b') for a, h in ((0, .14), (.58, .14))]; [block(k, .14, .06, .44, (s * .92, -.15, z + .14), col=ICE, m='metal', hide='tub') for s in (1, -1)]; cap(k, 2.02, .36, .17, (0, 0, z + .71))
    for x in (-1.7, 1.7): [k.lamp(x, sy * .9, under - .25, 8, '#dbe9ff', 1.3, .10, .4) for sy in (-1, 1)]
    k.lamp(0, -1.5, mid, 6, '#dbe9ff', .9, .05, 0); k.lamp(0, -.9, z + .3, 4, 'lamp', .7, .1, .6)
    for i, s in enumerate((-1, 1)): k.spot(f'confetti{i + 1}', s * half, -.2, top + .5)

def mat(k):
    """On the road: a mat that feels the runners' chips, a checkered line, and two thin lines of light."""
    def strip(y0, y1, n, cols, lift, m='cloth', **kw): X = [-2.34 + 4.68 * i / n for i in range(n + 1)]; p = lambda x, y: (x, y, low(k, x, y) + lift); faces(k, [[p(a, y0), p(b, y0), p(b, y1), p(a, y1)] for a, b in zip(X, X[1:])], cols, m, **kw)
    strip(-1.06, -.46, 6, [BLUE] * 6, .05); strip(.46, 1.06, 6, [BLUE] * 6, .05); [strip(-.46 + .46 * j, .46 * j, 10, [(ICE, '#1a2136')[(i + j) % 2] for i in range(10)], .05) for j in (0, 1)]
    for y in (-.76, .76): strip(y - .035, y + .035, 6, ['signal'] * 6, .09, 'led', glow=1)

def tape(k):
    """The ribbon across the road. It has a node of its own, because the car tears it."""
    x, y, z, turn = road_at(LINE); at = k.point(0, -.42, 1.02)
    with k.node('tape', at, (0, 0, turn)):
        n = 12; X = [-2.76 + 5.52 * i / n for i in range(n + 1)]; dip = lambda x: -.10 * (1 - (x / 2.76) ** 2); wave = lambda x: .03 * math.sin(x * 4)
        for i, (a, b) in enumerate(zip(X, X[1:])): q = [(a, wave(a), dip(a) - .11), (b, wave(b), dip(b) - .11), (b, wave(b), dip(b) + .11), (a, wave(a), dip(a) + .11)]; faces(k, [q, q[::-1]], (FLAME, ICE)[i % 2 if 0 < i < n - 1 else 0], 'cloth')


# ---------- along the road ----------
def barrier(k, s, side, words=None, col=BLUE, band_=FLAME):
    """A steel fence with cloth over it, two meters long, standing just outside the road."""
    x, y, _, turn = road_at(s, side * 2.68)
    with k.at(x, y, ground(x, y), turn - 90 * side):   # its front looks across the road
        w, h = 2.0, 1.06; tilt = [low(k, sx * w / 2, 0) for sx in (-1, 1)]; at = lambda sx, z: (sx * w / 2, 0, z + (tilt[0] + tilt[1]) / 2 + sx * (tilt[1] - tilt[0]) / 2)
        for a, b in ((at(-1, .02), at(-1, h)), (at(1, .02), at(1, h)), (at(-1, h), at(1, h)), (at(-1, .22), at(1, .22))): pole(k, [a, b], .038, STEEL)
        for sx in (-1, 1): p = at(sx * .8, .06); pole(k, [(p[0], -.30, p[2]), (p[0], .30, p[2])], .034, STEEL)
        q = lambda a, b, y: [(at(-.97, a)[0], y, at(-.97, a)[2]), (at(.97, a)[0], y, at(.97, a)[2]), (at(.97, b)[0], y, at(.97, b)[2]), (at(-.97, b)[0], y, at(-.97, b)[2])]
        faces(k, [q(.28, 1.02, -.05), q(.28, 1.02, .05)[::-1]], col, 'cloth', .8); faces(k, [q(.28, .42, -.055)], band_, 'cloth'); mantle(k, [at(-.98, h + .02), at(0, h + .02), at(.98, h + .02)], .13, .09, s)
        if words: letters(k, words, .36, (0, -.13, .72 + (tilt[0] + tilt[1]) / 2), ICE if col != ICE else BLUE, rot=(90, math.degrees(math.atan2(tilt[0] - tilt[1], w)), 0))
        k.solid(0, 0, w, .12, h=1.1)

def flag(k, i, s, side, off, kind, high=5.4):
    """A flag on a tall pole. The cloth has a node of its own and moves in the wind."""
    x, y, _, turn = road_at(s, side * off); z = ground(x, y); k.solid(x, y, .16, h=5)
    with k.at(x, y, z): k.lathe([(.075, -.1), (.060, high * .5), (.045, high)], col=ICE, n=6, m='metal', gloss=.3); k.ball(.09, (0, 0, high + .06), col=GOLD, n=1, m='metal'); cap(k, .5, .5, .16, (0, 0, -.03), round=True)
    with k.node(f'flag{i}', (x, y, z + high - .10), (0, 0, turn + 18)):
        X, Z, wave = (.05, .52, .86, 1.72), (0, -.38, -.68, -1.06), lambda x: .10 * math.sin(x * 3.6) * min(1, x * 2)
        for a, b in zip(X, X[1:]):
            for c, d in zip(Z, Z[1:]): blue = kind == 'finland' and (a == .52 or c == -.38); col = BLUE if blue else ICE if kind == 'finland' else kind; q = [(a, wave(a), d - .10 * a), (b, wave(b), d - .10 * b), (b, wave(b), c - .10 * b), (a, wave(a), c - .10 * a)]; faces(k, [q, q[::-1]], col, 'cloth')


# ---------- the square behind the line ----------
def photo_board(k, x, y, rz):
    """The picture of the day, under a small roof."""
    with k.at(x, y, low(k, x, y), rz):
        w, h, z0 = 1.0, 1.33, .78; k.panel('run', w, h, (0, -.10, z0 + h / 2))
        for s in (1, -1): block(k, .15, .15, 2.36, (s * .60, 0, -.1), col='#7a4326', m='wood', hide='tu', sub=1.2)
        for z in (z0 - .12, z0 + h): block(k, 1.06, .12, .12, (0, 0, z), col='#7a4326', m='wood', hide='lrb')
        faces(k, [[(.55, .05, z0 - .1), (-.55, .05, z0 - .1), (-.55, .05, z0 + h + .1), (.55, .05, z0 + h + .1)]], WARM, 'boards'); snowy_roof(k, 1.72, -.36, .30, 2.24, .52, .20); k.mesh([(-.72, -.10, 2.24), (.72, -.10, 2.24), (0, -.10, 2.70)], [(0, 1, 2)], col=WARM, m='boards', keep=True, smooth=0)
        k.lamp(0, -.75, 2.05, 4.5, 'lamp', 1.3, .08, .5); k.ball(.07, (0, -.34, 2.18), col='lamp', n=1, m='led', glow=1); cap(k, 1.6, .9, .16, (0, .05, -.04), round=True); k.solid(0, 0, 1.4, .3, h=2)

def medal_rack(k, x, y, rz):
    """Medals for everybody who arrives. Each hangs in a node of its own and swings when a car passes."""
    with k.at(x, y, low(k, x, y), rz):
        w, h = 2.1, 1.62
        for s in (1, -1): pole(k, [(s * w / 2, 0, 0), (s * w / 2, 0, h)], .045, ICE); pole(k, [(s * w / 2, -.34, .03), (s * w / 2, .34, .03)], .045, ICE)
        pole(k, [(-w / 2 - .06, 0, h), (w / 2 + .06, 0, h)], .045, ICE); sign(k, 'WELL RUN', .22, 1.50, .32, (0, 0, h + .04), BLUE, ICE); mantle(k, [(-.75, 0, h + .36), (.75, 0, h + .36)], .14, .10, 2); turn = k.stack[-1].to_euler().z
        for i in range(6):
            with k.node(f'medal{i + 1}', k.point(-.80 + i * .32, -.05, h), (0, 0, math.degrees(turn))): faces(k, [[(-.012, 0, -.62), (.012, 0, -.62), (.085, 0, -.02), (.02, 0, -.02)], [(-.012, -.008, -.62), (.012, -.008, -.62), (-.02, -.008, -.02), (-.085, -.008, -.02)]], (BLUE, FLAME)[i % 2], 'cloth'); k.cyl(.115, .035, (0, .012, -.70), (90, 0, 0), GOLD, n=12, b=0, m='metal', gloss=.7); k.slab(star(.062, 5, .5), .02, (0, -.055, -.70), col='#fff0b8', b=0, m='sign')
        k.lamp(0, -.7, 1.7, 4.5, 'lamp', 1.0, .06, .3); k.solid(0, 0, w, .3, h=1.6)

def podium(k, x, y, rz):
    """Three steps for the winners. Anybody may stand on it for a photo."""
    with k.at(x, y, low(k, x, y) - .05, rz):
        for px, h, n, c in ((0, .92, '1', FLAME), (-.86, .66, '2', BLUE), (.86, .48, '3', BLUE)): block(k, .84, .84, h, (px, 0, 0), col=c, m='wood', sub=.8); block(k, .88, .88, .07, (px, 0, h - .01), col=ICE, m='wood', hide=''); letters(k, n, .40, (px, -.50, h * .5), ICE); cap(k, .34, .74, .10, (px + .22, 0, h + .05))
        k.solid(0, 0, 2.6, .9, h=1); k.lamp(0, -1.2, 1.3, 5, '#dbe9ff', .9, .06, 0)

def table(k, x, y, rz):
    """Water and bananas."""
    q = random.Random(5)
    with k.at(x, y, low(k, x, y), rz):
        w, d, h = 2.0, .74, .84; block(k, w + .06, d + .06, h, col=ICE, m='cloth', sub=.7); faces(k, [[(-w / 2 - .035, -d / 2 - .035, z), (w / 2 + .035, -d / 2 - .035, z), (w / 2 + .035, -d / 2 - .035, z + .13), (-w / 2 - .035, -d / 2 - .035, z + .13)] for z in (.10, .62)], '#4f8fd6', 'cloth')
        cup = capture(k, lambda: (k.lathe([(.048, 0), (.066, .15), (.052, .15), (.050, .12)], col='white', n=7, m='metal'), k.lathe([(0, .125), (.053, .122)], col='#7fc0ea', n=7, m='ice', gloss=.7))); stamp(k, cup, [turned((-.84 + i * .165 + q.uniform(-.015, .015), -.24 + j * .17, h)) for i in range(6) for j in range(3) if (i, j) not in ((2, 0), (4, 0))])
        for b, (bx, by, a) in enumerate(((.34, -.10, 20), (.66, .08, -30), (.52, -.20, 75))):                                  # bananas
            for j in range(4): k.tube([(-.17, 0, .02), (-.08, -.06, .03), (.05, -.07, .035), (.16, -.02, .05)], [.022, .040, .040, .018], (bx, by, h + .02), (0, 0, a + (j - 1.5) * 17), '#f6c927' if j else '#e8b21c', n=5, m='plain', round=False)
        k.cyl(.17, .40, (.82, .18, h), col='#4f8fd6', n=10, b=0, m='metal', gloss=.5); k.cyl(.18, .06, (.82, .18, h + .40), col=ICE, n=10, b=0, m='metal'); k.solid(0, 0, w, d, h=.9); k.lamp(0, -.3, 1.9, 5, 'lamp', 1.1, .08, .5)

def rest_place(k, x, y, rz):
    """A chair with a warming blanket of blue foil, and a pair of shoes that has seen forty-two kilometers."""
    with k.at(x, y, low(k, x, y), rz):
        for sx in (1, -1): pole(k, [(sx * .24, -.24, 0), (sx * .24, -.24, .46)], .028, 'pine', 'wood'); pole(k, [(sx * .24, .22, 0), (sx * .22, .30, 1.02)], .028, 'pine', 'wood')
        block(k, .56, .54, .05, (0, 0, .45), col='pine', m='wood'); n = 6; P = [(.34, 1.02), (.27, 1.10), (.18, .92), (.10, .56), (-.18, .53), (-.33, .50), (-.38, .30), (-.36, .06)]; sheet(k, [(-.30 + .60 * j / (n - 1) + .03 * math.sin(i * 1.7 + j), a, b + .025 * math.sin(j * 2.3 + i)) for i, (a, b) in enumerate(P) for j in range(n)], n, '#3f86d8', 'metal', gloss=.65)
        for s, (sx, sy, a) in enumerate(((.46, -.46, 12), (.68, -.38, -18))):
            with k.at(sx, sy, .0, a, k=1.35): k.slab([(-.15, .02), (.14, .02), (.17, .05), (.15, .09), (.04, .11), (-.03, .17), (-.13, .18), (-.16, .10)], .10, col=FLAME, m='cloth', b=0, rot=(0, 0, 90)); k.slab([(-.165, 0), (.16, 0), (.18, .035), (-.165, .035)], .115, col=ICE, m='wood', b=0, rot=(0, 0, 90))
        k.solid(0, 0, .6, .6, h=1)

def marker(k, s, side):
    """The last of the forty-two."""
    x, y, _, turn = road_at(s, side * 2.95)
    with k.at(x, y, ground(x, y), turn - 10 * side): pole(k, [(0, .05, -.1), (0, .05, 1.5)], .045, ICE); block(k, .98, .08, .98, (0, 0, 1.18), col=BLUE, m='wood', hide=''); letters(k, '42', .58, (0, -.12, 1.76), ICE); letters(k, 'KM', .26, (0, -.12, 1.35), '#ffd9a0'); cap(k, 1.02, .16, .12, (0, 0, 2.15)); k.solid(0, 0, .5, .2, h=2)


if __name__ == '__main__':
    k = Kit('finish')
    with k.at(*road_at(LINE)): gantry(k); mat(k); tape(k); photo_board(k, -3.95, 5.4, 14); medal_rack(k, -5.35, 2.7, 24); podium(k, -6.6, 6.4, 24); table(k, -7.1, 3.9, 34); rest_place(k, -4.6, 4.2, 30)
    for i, s in enumerate((335.4, 337.5, 339.6, 341.7, 346.4, 348.5, 350.6)): barrier(k, s, 1, ('HELSINKI', None)[i % 2], (BLUE, ICE)[i % 2])
    for i, s in enumerate((335.6, 337.7)): barrier(k, s, -1, (None, 'HELSINKI')[i], (ICE, BLUE)[i])
    for i, (s, side, off, kind) in enumerate(((338.6, 1, 3.6, 'finland'), (342.6, 1, 3.7, FLAME), (347.4, 1, 3.7, 'finland'), (351.4, 1, 3.7, BLUE), (349.6, -1, 4.3, 'finland'), (352.0, -1, 4.2, FLAME))): flag(k, i + 1, s, side, off, kind)
    marker(k, 333.6, 1); [k.spot('prop_cone', *road_at(s, side * 2.9)[:3]) for s, side in ((334.0, -1), (352.3, 1), (353.6, 1))]; peel(k, ground); k.save()
