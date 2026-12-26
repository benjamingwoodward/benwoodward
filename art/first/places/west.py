"""The lookout on the west bank, where you see the town across the river for the first time.

A fire by the water, a pier, and the instruments of somebody who measures and draws the town over there. Where the road turns to the bridge
stand two photo boards and a small red cottage with a deep porch, and far out on the point a wooden beacon shows boats the way in.
While the car drives along the river (road meters 238 to 272) the camera looks across the water at the town. So nothing between the road and
the river is higher than 1.3 m there, and nothing tall stands beside the road on the sea side, where the camera hangs.

    python art/places/west.py          writes build/west.npz
"""
from shore import *

GLOW = '#8fe9ff'                                                                               # the only cold light here: instruments that are switched on

def cottage(k):
    """A mökki. Its roof reaches far forward over the porch, and the path from the road ends at its step."""
    w, d, h, pitch, porch = 3.7, 3.0, 2.15, 44, 1.55; f = -d / 2
    base = 1.70
    with k.at(-58.6, -28.8, base, rz=166):
        walls(k, w, d, h, pitch, RED, dict(f=[(-1.02, -.12, 0, 1.86)]), low=.05); corner_boards(k, w, d, h, TRIM)
        roof(k, w, d, h, pitch, front=porch + .35, back=.40, over=.42, snow=.38, sag=.07, seed=31); footing(k, w, d, base, 'rlb', 32, bottom=0)
        k.solid(0, -.5, w + .3, d + 1.4, h)
        house_door(k, -.57, .88, 1.84, f, col='teal', step=0, seed=33); pane(k, .78, .62, .86, .98, y=f); pane(k, 0, 2.62, .56, .60, y=f, cap=False, snow=False); bracket_lantern(k, .06, f, 2.02, 1., .95, 6.5)
        with Shapes(k) as p:                                                                   # porch: floor, two posts with braces, a beam with a wreath of spruce
            n = 15
            [p.box(-w / 2 + w * i / n + .01, -w / 2 + w * (i + 1) / n - .01, f - porch, f, -.10, -.01, tone(TIMBER, .08), skip='bulr' if 0 < i < n - 1 else 'bu') for i in range(n)]
            p.box(-w / 2, w / 2, f - porch + .05, f, -.55, -.10, tone(POST, .05), skip='bu'); y = f - porch + .12
            for s in (-1, 1):
                p.beam((s * (w / 2 - .10), y, -.05), (s * (w / 2 - .10), y, h - .02), .15, .15, TRIM, caps=(0, 0))
                p.beam((s * (w / 2 - .10), y, h - .62), (s * (w / 2 - .68), y, h - .06), .09, .09, TRIM, caps=(0, 0))
                railing(p, [(s * (w / 2 - .06), f - .05, -.01), (s * (w / 2 - .06), y, -.01)], .80, 3 + s)
            p.beam((-w / 2 - .02, y, h + .04), (w / 2 + .02, y, h + .04), .15, .17, TRIM)
            p.box(-1.05, -.05, f - porch - .42, f - porch, -.50, -.28, tone(STONE, .05) * 1.2, 'stone', skip='bu')
            p.drift(-.85, f - porch - .2, -.29, .32, .36, .09, n=7)
            wreath = lambda a: (.06 + .20 * math.cos(a), y - .10, h - .16 + .20 * math.sin(a))
            [p.log(wreath(a), wreath(a + .85), .065, tone('spruce', .10), m='leaf', n=4) for a in (i * math.tau / 8 for i in range(8))]
            [p.box(x - .05, x + .05, y - .19, y - .14, h - .44, h - .30, RED, 'cloth', skip='b') for x in (.0, .12)]
            skis(p, 1.42, f, -.01, 4)
        with k.at(.95, f - .30, -.01): bench(k, 1.0, WORN, snow=False)
        with k.at(rz=-90): pane(k, .55, .66, .74, .94, y=-w / 2)                                # the side toward the bridge
        with k.at(rz=-90), k.at(-.72, -w / 2 - .46, g(-56.7, -28.5) - base): firewood(k, 1.15, 1.40, .44, 35)
        with k.at(rz=90): pane(k, 0, .66, .74, .92, y=-w / 2)
        chimney(k, .62, .35, 3.0, 2.0, .56, seed=3)
    with k.at(-60.7, -22.1, g(-60.7, -22.1), rz=165): letter_box(k); k.solid(0, 0, .3, h=1.2)
    for i, (x, y) in enumerate(((-59.7, -22.7), (-58.2, -23.1), (-59.3, -24.2))): snow_lantern(k, x, y, g(x, y), i); k.solid(x, y, .8, h=.6)
    with k.at(-60.5, -26.3, g(-60.5, -26.3), rz=35): kicksled(k, RED, 'mustard'); k.solid(-.1, 0, 1.3, .5, h=.9)

def letter_box(k):
    with Shapes(k) as p:
        p.log((0, 0, -.2), (0, 0, .92), .055, TIMBER, n=5); p.box(-.24, .24, -.17, .17, .90, 1.22, 'mustard', 'metal', skip='')
        p.box(-.17, .17, -.18, -.17, 1.08, 1.13, 'char', 'metal', skip='blrtu'); p.drift(0, 0, 1.21, .52, .40, .15, n=9, sharp=4)

def flagpole(k, x=-63.0, y=-25.6, h=7.6):
    """A white pole with a long pennant, as beside every Finnish cottage. The pennant is its own node, so that it can move in the wind."""
    z = g(x, y)
    with Shapes(k) as p:
        p.log((x, y, z - .3), (x, y, z + h), .075, TRIM, n=6, segs=3, k2=.5); p.log((x, y, z + h), (x, y, z + h + .16), .10, 'gold', m='metal', n=6)
        p.drift(x, y, z, .8, .7, .26, n=9); p.rope([(x + .10, y, z + 1.1), (x + .07, y, z + h - .1)], .013, TRIM, 3, curve=0)
    with k.node('pennant', (x + .06, y, z + h - .22), (0, 0, -62)), Shapes(k) as p:
        n, L = 9, 3.3; wave = lambda t: .16 * t * math.sin(t * 7.5); edge = lambda t, v: (L * t, wave(t), -.07 * L * t * t + (v - .5) * .46 * (1 - t))
        for v0, v1, c in ((0, .34, TRIM), (.34, .66, '#2f6fc4'), (.66, 1, TRIM)):
            R = [[edge(i / n, v) for i in range(n + 1)] for v in (v0, v1)]; p.grid(R, c, 'cloth', 60); p.grid([r[::-1] for r in R], c, 'cloth', 60)
    k.solid(x, y, .25, h=3)

def pier(k):
    """Out over the ice to the open water, with a crosspiece at its end."""
    steps(k, (-55.35, 2.68, 1.46), (-54.50, 2.80, .86), 1.35, 50, snow=False); jetty(k, (-54.6, 2.78), (-49.9, 3.5), 1.55, .84, 51, sag=.10)
    at = jetty(k, (-49.75, 1.5), (-49.25, 5.3), 1.45, .80, 52, {(0, 1), (2, 1), (2, -1)}, sag=.05); small_lantern(k, at(3.72, .80, .78), 1.15, .85, 7)
    with Shapes(k) as p:                                                                       # a lifebuoy on its post, where the pier begins
        x, y = -55.35, 1.72; z = g(x, y); p.beam((x, y, z - .3), (x, y, z + 1.22), .12, .12, TRIM)
        p.drift(x, y, z + 1.21, .2, .2, .12, n=7, sharp=3)
        with k.at(x, y, z, rz=-90), Shapes(k) as ring: lifebuoy(ring, 0, -.04, .82)                 # it faces the road
        # a ladder, a crate of hay, and a rod that somebody left with its line in the water
        ladder(p, (-48.55, 3.9, -.5), (-48.55, 3.9, 1.55), .42, seed=2); crate(p, -49.95, 1.95, .80, .62, .46, .34, 20, 'duck', 3, full='hay')
        rope_coil(p, -49.3, 2.6, .79, .24); v = at(1.2, .62); p.log(v, v + Vector((1.5, .30, .95)), .018, 'pine', n=3)
        p.log(v + Vector((1.5, .30, .95)), v + Vector((1.55, .30, -.78)), .012, TRIM, n=3)

def campfire(k, x=-56.48, y=6.86):
    """A fire that has burned down to embers, a kettle over it, and logs to sit on."""
    z = g(x, y); q = random.Random(6); fire = ('#ff7a24', '#ffb03a', '#ff4d1a')
    with Shapes(k) as p:
        p.drift(x, y, z, 1.5, 1.4, .08, col='#4a3a44', m='stone', n=11, sharp=2)
        for i in range(8): a = i * math.tau / 8; boulder(p, x + .60 * math.cos(a), y + .56 * math.sin(a), z + .06, .19, i, snow=i % 3 == 0)
        for i in range(6): a = i * math.tau / 6 + .3; p.log((x + .40 * math.cos(a), y + .40 * math.sin(a), z + .08), (x + .04 * math.cos(a), y + .04 * math.sin(a), z + .46), .055, '#3a2a30', '#ff7a24', n=5)
        for i in range(9):
            a, r = q.uniform(0, 6.28), q.uniform(.02, .30)
            p.log((x + r * math.cos(a), y + r * math.sin(a), z + .07), (x + r * .6 * math.cos(a), y + r * .6 * math.sin(a), z + .15), .07, fire[i % 3], m='led', n=5, caps=(0, 1), glow=1)
        for i, h in enumerate((.62, .46, .40, .34)):
            a = i * 2.2; b = Vector((x + .11 * math.cos(a), y + .11 * math.sin(a), z + .12))
            p.log(b, b + Vector((.05 * math.cos(a * 2), .05, h)), .085, fire[(i + 1) % 3], m='led', n=4, k2=.08, caps=(0, 0), glow=1)
        for i in range(3): a = i * math.tau / 3 + .9; p.log((x + .78 * math.cos(a), y + .78 * math.sin(a), z), (x - .05 * math.cos(a), y - .05 * math.sin(a), z + 1.27), .030, 'bark', n=4)
        p.log((x, y, z + 1.22), (x, y, z + .96), .014, 'char', m='metal', n=3)
        ring = lambda r, h: [(x + r * math.cos(i * math.tau / 8), y + r * math.sin(i * math.tau / 8), z + h) for i in range(8)]
        p.grid([ring(.13, .68), ring(.17, .76), ring(.13, .88), ring(.05, .94)], '#3b4660', 'metal', 50, True, gloss=.4)
        p.put(ring(.13, .68), [tuple(range(8))[::-1]], '#3b4660', 'metal'); p.log((x + .14, y, z + .78), (x + .30, y, z + .90), .025, '#3b4660', m='metal', n=4)
        for a, l in ((200, 1.5), (292, 1.5), (112, 1.5)):                                      # logs on short feet, around the side away from the water
            c = Vector((x + 1.38 * math.cos(math.radians(a)), y + 1.38 * math.sin(math.radians(a)), 0))
            with k.at(c.x, c.y, g(c.x, c.y), rz=a + 90): k.solid(0, 0, l, .38, h=.5)
            t = Vector((-math.sin(math.radians(a)), math.cos(math.radians(a)), 0)); A, B = c - t * l / 2, c + t * l / 2; A.z, B.z = (g(v.x, v.y) + .30 for v in (A, B))
            p.log(A, B, .19, tone('bark', .08, q), tone('pine', .06, q), n=7, caps=(1, 1))
            p.drift((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2 + .15, l * .62, .30, .10, math.degrees(math.atan2(t.y, t.x)), a, 9, 3.5)
            for v in (A.lerp(B, .2), A.lerp(B, .8)): p.log((v.x, v.y, v.z - .5), (v.x, v.y, v.z - .1), .13, tone('bark', .08, q), n=5, caps=(0, 0))
    k.lamp(x, y, z + .55, 7.5, 'ember', 1.7, .22, 1.2); k.solid(x, y, 1.1, h=.8); k.spot('fire', x, y, z + .10); k.spot('smoke-fire', x, y, z + 1.3)

def surveyor(k):
    """Somebody is measuring the town across the river and drawing it: a level on its tripod, a drawing board, a staff in the snow."""
    def tripod(p, x, y, z, h, turn, col, spread=.52):
        for i in range(3):
            a = math.radians(turn + i * 120); u, v = x + spread * math.cos(a), y + spread * math.sin(a)
            p.beam((u, v, g(u, v) - .05), (x + .06 * math.cos(a), y + .06 * math.sin(a), z + h), .055, .055, col)
            p.log((u, v, g(u, v) + .02), (u, v, g(u, v) + .16), .045, 'char', m='metal', n=4)
        p.log((x, y, z + h - .03), (x, y, z + h + .04), .11, 'char', m='metal', n=7)
    x, y = -56.5, -3.1; z = g(x, y); u, v = -57.05, -1.45; b = g(u, v); k.solid(x, y, .8, h=1.2); k.solid(u, v, .8, h=1.0)
    with Shapes(k) as p:
        tripod(p, x, y, z, 1.02, 80, '#e2a23c'); tripod(p, u, v, b, .86, 20, TIMBER, .46); p.drift(u - .75, v + .55, g(u - .7, v + .5) - .02, .5, .42, .16, n=8)
        # the staff, red and white
        for i in range(6):
            p.log((-55.55, -4.35, g(-55.55, -4.35) - .1 + i * .22), (-55.53, -4.34, g(-55.55, -4.35) + .12 + i * .22), .045, (RED, TRIM)[i % 2], n=4, caps=(0, 1))
    with k.at(x, y, z + 1.06, rz=6, k=1.25), Shapes(k) as p:                                   # the level looks at the town, its small screen at the road
        yellow = '#ffc02c'; p.box(-.14, .13, -.12, .12, 0, .14, yellow, 'plain'); p.box(-.17, .13, -.09, .09, .14, .26, yellow, 'plain', skip='')
        p.log((-.23, 0, .20), (.26, 0, .20), .062, 'char', m='metal', n=7, caps=(1, 1)); p.put([(.264, .055 * math.cos(a), .20 + .055 * math.sin(a)) for a in (i * math.tau / 7 for i in range(7))], [tuple(range(7))], GLOW, 'led', glow=.8)
        p.put([(-.143, .085, .025), (-.143, -.085, .025), (-.143, -.085, .115), (-.143, .085, .115)], [(0, 1, 2, 3)], GLOW, 'led', glow=.9)
    with k.at(u, v, b + .92, rz=-84, rx=14), Shapes(k) as p:                                   # the sheet is a blueprint: the row of houses in a few glowing lines
        p.box(-.46, .46, -.33, .33, -.04, 0, TIMBER, skip=''); p.box(-.41, .41, -.28, .28, 0, .012, '#1d3f7a', 'cloth', skip='u')
        house = lambda a, b, h: [(a, -.10), (a, h), ((a + b) / 2, h + (b - a) * .42), (b, h), (b, -.10)]
        for line in (house(-.33, -.09, .02), house(.01, .31, .06), [(.12, -.10), (.12, .0), (.20, .0), (.20, -.10)], [(-.38, -.10), (.38, -.10)], [(-.33, -.23), (-.33, -.17), (-.33, -.20), (.31, -.20), (.31, -.17), (.31, -.23)]):
            p.rope([(a, c, .022) for a, c in line], .013, GLOW, 3, 'led', 0, glow=.8)

def photo_board(k, id, x, y, rz, seed=0):
    """A board with a small snowy roof. The browser puts the picture `id` on it."""
    w, h, z0 = 1.0, 1.33, .78; q = random.Random(seed); T = math.tan(math.radians(34))
    with k.at(x, y, g(x, y), rz=rz):
        k.panel(id, w, h, (0, -.045, z0 + h / 2)); k.solid(0, 0, w + .4, .3, h=2.4)
        with Shapes(k) as p:
            for s in (-1, 1):
                p.beam((s * (w / 2 + .16), .04, -.6), (s * (w / 2 + .16), .04, z0 + h + .30), .13, .13, tone(POST, .05, q), caps=(0, 0))
                p.board((s * (w / 2 + .045), 0, z0 - .09), (s * (w / 2 + .045), 0, z0 + h + .09), .10, .08, (0, -1, 0), tone(TRIM, .02, q), ends=(0, 0))
            for v in (z0 - .045, z0 + h + .045): p.board((-w / 2 - .09, 0, v), (w / 2 + .09, 0, v), .10, .085, (0, -1, 0), tone(TRIM, .02, q))
            p.box(-w / 2 - .10, w / 2 + .10, 0, .05, z0 - .09, z0 + h + .09, RED, 'boards', skip='flru'); a = z0 + h + .22; X = w / 2 + .42
            p.put([(-w / 2 - .06, 0, z0 - .06), (w / 2 + .06, 0, z0 - .06), (w / 2 + .06, 0, z0 + h + .06), (-w / 2 - .06, 0, z0 + h + .06)], [(0, 1, 2, 3)], 'paper', 'cloth')     # paper behind the photo, which has ragged edges
            for s in (-1, 1):
                p.put([(-X, 0, a + .30), (X, 0, a + .30), (X, s * .44, a + .30 - .44 * T), (-X, s * .44, a + .30 - .44 * T)], [(3, 2, 1, 0) if s > 0 else (0, 1, 2, 3)], RAFTER, 'boards')
                p.board((-X, s * .44, a + .29 - .44 * T), (X, s * .44, a + .29 - .44 * T), .10, .04, (0, s, 0), TRIM, edges='lrb')
            for s in (-1, 1): p.put([(s * X, -.44, a + .27 - .44 * T), (s * X, .44, a + .27 - .44 * T), (s * X, 0, a + .29)], [(0, 1, 2)[::s]], RED, 'boards')
            n = 5; cap = ((-.38, -.03), (-.47, -.04), (-.54, .08), (-.40, .24), (0, .46), (.40, .24), (.54, .08), (.47, -.04), (.38, -.03))
            p.grid([[(-X - .04 + (2 * X + .08) * i / n, v, a + c + .015 * math.sin(i * 2 + seed)) for i in range(n + 1)] for v, c in cap], 'snow')
            [p.put([(s * (X + .04), v, a + c) for v, c in cap[1:-1]][::-s], [tuple(range(7))], 'snow', 'snow') for s in (-1, 1)]
            slope = lambda u, v: (lambda w: g(w.x, w.y) - w.z)(k.stack[-1] @ Vector((u, v, 0)))
            for u, s in ((-w / 2 - .10, .70), (w / 2 + .10, .62)): p.drift(u, 0, 0, s, .5, .30 * s, n=8, seed=seed + s, on=slope)
        barn_lamp(k, 0, -.03, z0 + h + .16, .40, .75, 3.6, 'teal')

def pole_fence(k, points, seed=0):
    """The old fence of the north: pairs of stakes, and long thin poles that lean between them."""
    h = 1.12; q = random.Random(seed); P = [Vector((x, y, 0)) for x, y in points]
    with Shapes(k) as p:
        for a, b in zip(P, P[1:]):
            L = (b - a).length; t = (b - a) / L; s = Vector((t.y, -t.x, 0)) * .075; n = max(1, round(L / 1.05)); c = (a + b) / 2
            with k.at(c.x, c.y, 0, rz=math.degrees(math.atan2(t.y, t.x))): k.solid(0, 0, L, .16, h=h)
            at = lambda u, z, o=0: Vector((*(a + t * u + s * o).xy, g(*(a + t * u).xy) + z))
            for i in range(n + 1): u = L * i / n; [p.log(at(u, -.15, o), at(u + q.uniform(-.05, .05), h + q.uniform(0, .16), o), .036, tone('driftwood', .10, q), n=4, k2=.8) for o in (-1, 1)]
            u = -1.0
            while u < L - .3:
                u0, u1, h0, h1 = u, u + 2.5, .08, h - .10
                if u0 < 0: h0 += (h1 - h0) * -u0 / 2.5; u0 = 0
                if u1 > L: h1 -= (h1 - h0) * (u1 - L) / (u1 - u0); u1 = L
                p.log(at(u0, h0 + q.uniform(-.03, .03)), at(u1, h1 + q.uniform(-.04, .04)), .038, tone('driftwood', .12, q), tone('pine', .08, q), n=4); u += q.uniform(.34, .46)
            p.ridge([at(L * i / 6, h - .13 + .03 * math.sin(i * 2.1)) for i in range(7)], .12, .08, seed)

def ice_fishing(k, x=-49.2, y=16.2):
    """A hole in the thick ice at the head of the river, a stool, and a rod that waits."""
    with Shapes(k) as p:
        ring = lambda r, z: [(x + r * math.cos(i * math.tau / 9), y + r * math.sin(i * math.tau / 9), z) for i in range(9)]
        p.grid([ring(.50, .09), ring(.36, .17), ring(.24, .10)], 'snow', wrap=True); p.put(ring(.24, .105), [tuple(range(9))], '#1d3350', 'ice', gloss=.9)
        p.box(x - .98, x - .58, y - .20, y + .20, .40, .47, RED, skip='')
        [p.beam((x - .78 + a * .16, y + b * .16, .09), (x - .78 + a * .12, y + b * .12, .41), .05, .05, TIMBER) for a in (-1, 1) for b in (-1, 1)]
        p.log((x - .42, y - .30, .12), (x - .02, y - .02, .62), .022, 'pine', n=4); p.log((x - .02, y - .02, .62), (x, y, .10), .012, TRIM, n=3)
        barrel(p, x - .85, y + .75, .09, .18, .32, '#5f86b5', snow=False)
        [p.log((x + .5 + i * .16, y - .55, .13), (x + .72 + i * .16, y - .68, .13), .05, '#9fb2c8', m='metal', n=4) for i in range(2)]
    small_lantern(k, (x - .35, y + .62, .09), .9, .7, 5)

def beacon(k, x=-60.6, y=-39.6):
    """A wooden sea mark on the point: white with a red band, a light that boats can see from far out."""
    z = g(x, y) - .1; ring = lambda r, h: [(r * math.cos((i + .5) * math.tau / 6), r * math.sin((i + .5) * math.tau / 6), h) for i in range(6)]
    with k.at(x, y, z, rz=12):
        with Shapes(k) as p:
            for h0, h1, c in ((0, 1.55, TRIM), (1.55, 2.60, RED), (2.60, 3.9, TRIM)): r = lambda v: 1.05 - .115 * v; p.grid([ring(r(h0), h0), ring(r(h1), h1)], c, 'boards', 20, True)
            p.put(ring(1.02, 3.9), [tuple(range(6))[::-1]], POST); p.grid([ring(1.02, 3.9), ring(1.02, 4.02)], TRIM, 'wood', 20, True)
            p.put(ring(1.02, 4.02), [tuple(range(6))], TIMBER); railing(p, ring(.94, 4.02) + ring(.94, 4.02)[:1], .56, 4, 2, snow=False, post=.08)
            p.grid([ring(.40, 4.02), ring(.40, 4.62)], '#ffd98a', 'led', 20, True, glow=1)
            [p.beam((*ring(.42, 0)[i][:2], 4.02), (*ring(.42, 0)[i][:2], 4.64), .06, .06, RED, caps=(0, 0)) for i in range(6)]
            p.grid([ring(.60, 4.60), ring(.42, 4.80), ring(.05, 5.14)], RED, 'metal', 20, True); p.drift(0, 0, 4.76, .86, .86, .36, n=9, sharp=2)
            p.log((0, 0, 5.1), (0, 0, 5.75), .03, 'char', m='metal', n=4)
        with k.at(rz=150), k.at(0, -.905, .10, rx=-5.7): plank_door(k, 0, 0, .62, 1.24, 0, DEEP, brace=False)
        with k.at(rz=210), k.at(0, -.697, 1.90, rx=-5.7): pane(k, 0, 0, .34, .44, 1, 1, 0, cap=False, snow=False, sill=False)
        k.lamp(0, 0, 4.35, 11, 'lamp', 1.5, .3, 1.6); k.solid(0, 0, 2.0, h=4)
    with Shapes(k) as p:
        [boulder(p, x + u, y + v, g(x + u, y + v) + .02, r, i) for i, (u, v, r) in enumerate(((-1.7, .6, .55), (-1.2, -1.5, .75), (1.5, -1.1, .5), (.9, 1.7, .38), (2.0, .7, .6), (.2, -2.4, .6)))]

def shore_things(k):
    """Boulders the ice age left behind, a boat pulled up for the winter, and the fences."""
    stones = ((-55.0, 8.9, .42), (-54.6, 9.7, .62), (-55.3, .6, .40), (-54.8, -1.0, .55), (-54.9, -5.2, .62), (-54.75, -6.1, .36), (-54.6, 11.9, .60), (-65.4, 7.6, .50), (-66.2, 6.9, .80),
              (-70.2, 2.6, .8), (-70.5, 3.8, .5), (-64.6, -28.6, .85), (-63.7, -29.4, .50), (-58.1, -33.0, .7), (-65.4, -33.8, .8), (-52.6, 17.6, .6), (-69.9, 19.0, .7))
    with Shapes(k) as p:
        for i, (x, y, r) in enumerate(stones): boulder(p, x, y, g(x, y) + r * .10, r, i + 3); k.solid(x, y, 1.7 * r, h=.75 * r)
    with k.at(-56.25, -8.3, g(-56.25, -8.3) - .04, rz=74, rx=9): k.solid(0, 0, 3.4, 1.2, h=.6); rowing_boat(k, Hull(3.5, 1.36, .52), [(0, .42, TAR), (.42, .82, 'mustard'), (.82, 1, TRIM)], seed=9)
    pole_fence(k, ((-70.1, 7.6), (-70.2, 1.6), (-70.0, -4.6)), seed=1); pole_fence(k, ((-56.3, -11.3), (-55.3, -13.9), (-54.65, -16.45)), seed=2); pole_fence(k, ((-54.6, 15.2), (-55.2, 11.0)), seed=3)
    photo_board(k, 'river', -64.7, -16.7, 163, seed=1); photo_board(k, 'snow', -63.9, -19.2, 150, seed=2)
    for i, (x, y) in enumerate(((-57.9, 5.1), (-55.95, 3.75))): snow_lantern(k, x, y, g(x, y), i + 3); k.solid(x, y, .8, h=.6)
    # somebody's stock of snowballs
    for x, y, up in ((0, 0, 0), (.60, 0, 0), (.30, .52, 0), (.30, .17, .48), (1.05, .75, 0), (1.35, -.45, 0)):
        k.spot('prop_snowball', -57.3 + x, 10.6 + y, g(-57.3 + x, 10.6 + y) + up)

PARTS = (cottage, flagpole, pier, campfire, surveyor, shore_things, ice_fishing, beacon)
if __name__ == '__main__':
    k = Kit('west')
    for draw in PARTS: draw(k)
    peel(k, seen_from); k.save()
