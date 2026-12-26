"""The old town in winter: small painted timber houses along a cobbled lane, deep snow and a light in every window.

    python places/town.py          writes build/town.npz

The streets are the ones in island.py. The main lane is the story road from 305 to 345 meters.
town_house.py draws the houses. This file says where they stand and fills the street around them.
"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from town_house import *
from island import road, road_at

k = Kit('town')

# Old town paints, a little stronger than in the palette, so that neighbors stand apart in the blue hour and at sunset.
OCHRE, GOLD, PINK = blend('ochre', 'mustard', .35), blend('butter', 'ochre', .45), blend('rose', 'red', .18)
GREEN, MINT, BLUE = blend('mint', 'leaf', .38), blend('mint', 'teal', .12), blend('duck', 'blue', .35)
BLUE_TIN, GREEN_TIN = blend('slate', 'navy', .6), blend('teal', 'char', .4)      # the steep roofs that carry no snow


def beside(s, side, gap=.95, turn=0):
    """Where a front stands along the main lane: x, y and the turn that makes it face the road. side: 1 right, -1 left. gap: from the edge of the road."""
    half = road[int(min(s / .5, len(road) - 1)), 3]; x, y, _, a = road_at(s, side * (half + gap)); return x, y, a - 90 * side + turn


# ---------- round things from few faces ----------
def lump(at, r, col='snow', m='snow', turn=0, gloss=0):
    """A round thing with twenty faces: a snowball, a loaf, a ball of wool. r: one radius, or one for each direction."""
    r = np.broadcast_to(np.asarray(r, float), 3); a = math.radians(turn); R = np.array([(math.cos(a), -math.sin(a), 0), (math.sin(a), math.cos(a), 0), (0, 0, 1)])
    P = (BALL * r) @ R.T + np.asarray(at, float); N = (BALL / r) @ R.T; i = BALL_FACES.ravel(); emit(k, P[i], N[i], np.tile(rgb(col), (len(i), 1)), m, gloss)


# ---------- things in the street ----------
def tufts(P, r, n, seed, long):
    """Loose needles along a line of points, for spruce garlands: n for each meter."""
    q = random.Random(seed); F = Faces(); P = [Vector(p) for p in P]
    for A, B in zip(P, P[1:]):
        d = B - A; L = d.length; d.normalize(); u = d.cross(Vector((0, 0, 1))); u = u.normalized() if u.length > .1 else Vector((1, 0, 0)); v = d.cross(u)
        for _ in range(max(1, round(L * n))):
            t, g = q.random(), q.uniform(0, 6.283); o = u * math.cos(g) + v * math.sin(g); p = A.lerp(B, t) + o * r * .4; way = (o * q.uniform(.5, 1.) + d * q.choice((-1, 1)) * q.uniform(.4, 1.)).normalized(); s = way.cross(o).normalized() * long * .20
            F.tri(tuple(p - s), tuple(p + s), tuple(p + way * long * q.uniform(.7, 1.15)), blend('spruce', 'moss', q.uniform(0, .6)), tuple(o))
    return F

def swag(a, b, sag=.5, star=0, seed=0, at=.5, gap=.85):
    """A thick garland of spruce with warm bulbs across the street. star: how wide the paper star is that hangs from it, and at: where (0 to 1)."""
    a, b = Vector(a), Vector(b); L = (b - a).length; along = lambda t: a.lerp(b, t) - Vector((0, 0, sag * 4 * t * (1 - t))); n = max(6, round(L / .6)); P = [along(i / n) for i in range(n + 1)]
    k.tube([tuple(p) for p in P], .08, col='spruce', m='leaf', n=5, round=False); tufts(P, .09, 11, seed, .27).draw(k, 'leaf'); F = Faces(); m = max(4, round(L / gap))
    for i in range(m):
        t = (i + .5) / m; p = along(t)
        if not star or abs(t - at) * L > .4: F.bulb(p.x, p.y, p.z - .16, .09)
    F.draw(k, 'led', glow=1)
    for t in (.25, .75): p = along(t); k.lamp(p.x, p.y, p.z - .16, 5.4, p=.5, size=.09, halo=.5)
    if star:
        c = along(at); z = c.z - star * .5 - .28; turn = math.degrees(math.atan2(b.y - a.y, b.x - a.x)); k.tube([(c.x, c.y, c.z), (c.x, c.y, z + star * .4)], .02, m='metal', n=4, round=False)
        for t in (turn, turn + 180):
            with k.at(c.x, c.y, z, rz=t): paper_star(k, 0, 0, star / 2, 0, (HONEY, EMBER), 5, 1)
        k.lamp(c.x, c.y, z, 6, p=.6, size=.15)

def fairy(points, gap=.62, sag=.06, lamps=0, r=.065):
    """Warm bulbs along eaves and between houses."""
    F = Faces()
    for a, b in zip(points, points[1:]):
        a, b = Vector(a), Vector(b); L = (b - a).length; n = max(1, round(L / gap)); at = lambda t: a.lerp(b, t) - Vector((0, 0, sag * math.sin(math.pi * ((t * L / 1.3) % 1))))
        for i in range(n): F.bulb(*at((i + .5) / n), r)
        for i in range(lamps): p = at((i + .5) / lamps); k.lamp(p.x, p.y, p.z, 2.6, p=.22, size=.06, halo=.25)
    F.draw(k, 'led', glow=1)

def wall_board(id, w, h, x, z, seed=0):
    """A photo in a wooden case on a wall, with a small snowy roof and two lamps above it."""
    F, L = Faces(), Faces(); c, d = rgb('white'), rgb('walnut'); a, b, t = x - w / 2, x + w / 2, z + h
    F.board(a - .12, a, z - .10, t + .10, -.10, c, sides='l'); F.board(b, b + .12, z - .10, t + .10, -.10, c, sides='r'); F.board(a, b, t, t + .10, -.105, c, sides='none'); F.board(a, b, z - .10, z, -.105, c, sides='none')
    for u, s in ((a, 1), (b, -1)): F.quad((u, -.10, z), (u, -.10, t), (u, 0, t), (u, 0, z), c, (s, 0, 0))
    F.board(a - .18, b + .18, z - .17, z - .10, -.16, c, sides='lrb'); F.board(a - .24, b + .24, t + .10, t + .17, -.34, d, sides='lrb'); F.draw(k)
    pillow(k, x, -.17, t + .165, w + .48, .34, .16, seed); pillow(k, x, -.13, z - .105, w + .30, .09, .05, seed + 1); k.panel(id, w, h, (x, -.064, z + h / 2))
    for u in (-w * .27, w * .27):
        k.tube([(x + u, -.02, t + .20), (x + u, -.32, t + .36), (x + u, -.50, t + .28)], .018, m='metal', n=4, round=False); k.lathe([(.12, t + .12), (.07, t + .24), (.02, t + .29)], (x + u, -.50, 0), col='char', m='metal', n=6); L.bulb(x + u, -.50, t + .13, .06)
    L.draw(k, 'led', glow=1); k.lamp(x, -.55, t + .06, 3.6, p=.62, size=.07, halo=.4)

def kerb(s0, s1, side, seed=0):
    """A row of flat granite stones between the cobbles and the snow. Here and there the snow has swallowed one."""
    q = random.Random(seed); F = Faces(); s = s0
    while s < s1:
        a, b = s, s + q.uniform(.55, .95); s = b + .05
        if q.random() < .2: continue
        half = road[int(a / .5), 3] + q.uniform(.03, .07); r0, r1, h, c = side * half, side * (half + .30), q.uniform(.05, .08), blend('granite', 'stone2', q.random() * .6)
        def P(s_, r, z): x, y = road_at(s_, r)[:2]; return x, y, ground(x, y) + z
        F.quad(P(a, r0, h), P(b, r0, h), P(b, r1, h), P(a, r1, h), c, (0, 0, 1)); m, n = road_at(a, r0), road_at(a, r1)
        F.quad(P(a, r0, -.05), P(b, r0, -.05), P(b, r0, h), P(a, r0, h), c, (m[0] - n[0], m[1] - n[1], 0))
    F.draw(k, 'stone')

def swept(x, y, rz, w, doors, seed=0, wide=.48, high=.36, off=.40):
    """Snow that leans on the front of a house, open where its doors are. doors: (x, half width) in the wall's own measure."""
    a = math.radians(rz); at = lambda u, v: (x + u * math.cos(a) - v * math.sin(a), y + u * math.sin(a) + v * math.cos(a)); X = [-w / 2 + .1]
    for d, half in sorted(doors): X += [d - half, d + half]
    X.append(w / 2 - .1)
    for i in range(0, len(X), 2):
        if X[i + 1] - X[i] > .5: drift(k, [at(X[i] + (X[i + 1] - X[i]) * j / 4, -off) for j in range(5)], wide, high, seed + i, ground, AGAINST)

def gate(x, y, rz, w=1.4, h=1.85, col='walnut', seed=0, lamp=True):
    """A plank gate between two houses, with its own little snowy roof."""
    z = max(ground(x, y), min(ground(x + .5, y), ground(x - .5, y))); c = rgb(col); F = Faces()
    with k.at(x, y, z, rz=rz):
        cladding(k, Outline([(-w / 2, h - .18), (-w * .28, h - .03), (0, h), (w * .28, h - .03), (w / 2, h - .18)]), .05, h, col, 'boards', step=9)
        for e in (.35, h - .50): F.board(-w / 2 + .05, w / 2 - .05, e, e + .12, -.045, c * .75, sides='b')
        for s in (-1, 1): F.block(s * w / 2 - .08, s * w / 2 + .08, -.08, .08, -.15, h + .30, c * .85, 'fklr')
        F.block(-w / 2 - .16, w / 2 + .16, -.09, .09, h + .16, h + .30, c * .85, 'fkb'); F.draw(k)
        with k.at(rz=90): gable_roof(k, .46, h + .30, -w / 2 - .14, w / 2 + .14, 36, .14, .06, trim=col, snow=.19, hang=.10, seed=seed)
        if lamp: lantern(k, (0, -.20, h - .26), .85, 4, .5)

def little_spruce(x, y, z, h=.85, seed=0, pot='terracotta'):
    """A small spruce in a pot, dusted with snow, with a few warm bulbs."""
    q = random.Random(seed); F, S, L = Faces(), Faces(), Faces(); r0 = h * .38; k.lathe([(.11, 0), (.17, .26), (0, .26)], (x, y, z), col=pot, m='stone', n=6)
    for l in range(5):
        t = l / 5; zz = z + .28 + h * t * .9; r = r0 * (1 - t) ** .85 + .05; n = 8 - l
        for i in range(n):
            a = math.tau * (i + .5 * (l % 2)) / n + q.uniform(-.15, .15); rr = r * q.uniform(.88, 1.15); e = math.pi / n * 1.2; o = (math.cos(a), math.sin(a), .6)
            tip = (x + rr * o[0], y + rr * o[1], zz - rr * .45); top = (x, y, zz + h * .27); s = [(x + rr * .62 * math.cos(a + d), y + rr * .62 * math.sin(a + d), zz - rr * .18) for d in (-e, e)]; c = blend('spruce', 'moss', q.uniform(0, .35))
            for p in s: F.tri(top, p, tip, c, o)
            if q.random() < .7: near = [tuple(tip[j] + (p[j] - tip[j]) * .75 + (.05 if j == 2 else 0) for j in (0, 1, 2)) for p in s]; S.tri((tip[0], tip[1], tip[2] + .02), *near, rgb('snow'), (0, 0, 1))
    for i in range(6): t = (i + .5) / 6; a = i * 2.4; r = r0 * (1 - t) ** .85 + .06; L.bulb(x + r * math.cos(a), y + r * math.sin(a), z + .30 + h * t * .85 - r * .25, .05)
    F.draw(k, 'leaf'); S.draw(k, 'snow'); L.draw(k, 'led', glow=1)

def snow_lantern(x, y, r=.32, seed=0):
    """Lumilyhty: a hollow cone of snowballs with a candle inside. Children build them by the door."""
    q = random.Random(seed); z = ground(x, y) - .02; b = r * .36
    for l, n in enumerate((8, 7, 5, 3)):
        rr = r * (1 - l * .27) * .95; [lump((x + rr * math.cos(a), y + rr * math.sin(a), z + b * .8 + l * b * 1.45), b * q.uniform(.88, 1.), turn=70 * i) for i, a in enumerate(math.tau * (i + .5 * (l % 2)) / n for i in range(n))]
    lump((x, y, z + b * .8 + 4 * b * 1.32), b); k.lathe([(r * .55, 0), (r * .45, b * 2), (r * .16, b * 4.4)], (x, y, z + .03), col='candle', n=6, m='led', glow=1); k.lamp(x, y, z + .20, 3.2, 'candle', .8, .05, .9)

def ice_lantern(x, y, z, r=.15, light=True):
    """Jäälyhty: a bucket of water left out in the frost, turned over, with a candle in the hollow. The ice is blue at its foot and glows near the flame."""
    k.lathe([(r * .92, -.06), (r, .09)], (x, y, z), col=blend('ice', HONEY, .25), m='ice', n=8, glow=.08); k.lathe([(r, .09), (r * .97, .25)], (x, y, z), col=blend('ice', HONEY, .8), m='ice', n=8, glow=.20)
    k.lathe([(r * .97, .25), (r * .82, .29), (r * .55, .28), (r * .45, .22)], (x, y, z), col='ice', m='ice', n=8, glow=.10); F = Faces(); F.bulb(x, y, z + .30, .062); F.draw(k, 'led', glow=1)
    if light: k.lamp(x, y, z + .36, 3.0, HONEY, .55, .07, .7)

def ice_lanterns(number, *places):
    """Ice lanterns in the snow along the front of a house, one for each place. They lead the way up the lane."""
    for i, u in enumerate(places): x, y = on(number, u, .27, 0)[:2]; ice_lantern(x, y, ground(x, y) + .15, light=i == 0)

def kicksled(x, y, rz):
    """Potkukelkka: a chair on long steel runners that you kick along. Half of Finland went to school on one."""
    with k.at(x, y, ground(x, y) + .02, rz=rz):
        F = Faces(); c = rgb('pine')
        for s in (-1, 1):
            k.tube([(s * .18, -.80, .22), (s * .18, -.70, .06), (s * .18, -.50, .02), (s * .18, .86, .02)], .022, col='steel', m='metal', n=4, round=False, gloss=.5)
            k.tube([(s * .18, -.42, .02), (s * .16, -.36, .38)], .024, col='pine', m='wood', n=4, round=False); k.tube([(s * .18, .02, .02), (s * .17, .10, .44), (s * .17, .18, .86)], .028, col='pine', m='wood', n=4, round=False)
        F.block(-.19, .19, -.40, .06, .36, .40, c, 'fklrt'); F.block(-.18, .18, .09, .13, .52, .68, c, 'fkt'); F.draw(k)
        k.tube([(-.30, .18, .86), (.30, .18, .86)], .028, col='walnut', m='wood', n=4, round=False); pillow(k, 0, -.17, .40, .36, .42, .08, 3)

def sled(x, y, rz, lean=0, col='red'):
    """A child's wooden sled. lean: degrees when it stands against a wall."""
    with k.at(x, y, ground(x, y) + .02, rz=rz), k.at(rx=lean):
        F = Faces()
        for s in (-1, 1):
            k.tube([(s * .18, -.60, .28), (s * .18, -.48, .08), (s * .18, -.34, .02), (s * .18, .44, .02)], .028, col='pine', m='wood', n=4, round=False)
            for v in (-.24, .24): F.block(s * .18 - .025, s * .18 + .025, v - .03, v + .03, .03, .18, rgb('pine'), 'fklr')
        F.block(-.23, .23, -.42, .40, .17, .21, rgb(col), 'fklrtb'); F.draw(k)

def skis(x, y, z, rz, h=1.6, col='red'):
    """A pair of wooden skis and poles, leaning on a wall."""
    with k.at(x, y, z, rz=rz):
        F = Faces()
        for u, d in ((-.12, .05), (.06, -.04)):
            P = [(u, -.32, 0), (u + d * .9, -.12, h * .9), (u + d, -.18, h)]
            for (xa, ya, za), (xb, yb, zb) in zip(P, P[1:]): F.quad((xa - .05, ya, za), (xa + .05, ya, za), (xb + .05, yb, zb), (xb - .05, yb, zb), rgb(col), (0, -1, .1))
        F.draw(k)
        for u, d in ((.22, -.05), (.30, .06)): k.tube([(u, -.28, 0), (u + d, -.03, h * .76)], .016, col='steel', m='metal', n=4, round=False)

def shovel(x, y, z, rz, col='signal', broom=False):
    """A snow shovel or a twig broom, left against the wall."""
    with k.at(x, y, z, rz=rz):
        k.tube([(0, -.26, .05), (.05, -.03, 1.15)], .022, col='pine', m='wood', n=4, round=False); F = Faces()
        if broom: F.quad((-.14, -.31, 0), (.14, -.31, 0), (.05, -.24, .38), (-.05, -.24, .38), rgb('bark'), (0, -1, .2)); F.draw(k, 'leaf')
        else: F.quad((-.20, -.44, .02), (.20, -.44, .02), (.19, -.25, .36), (-.19, -.25, .36), rgb(col), (0, -1, .5)); F.block(-.03, .13, -.06, -.02, 1.12, 1.18, rgb('pine')); F.draw(k, 'metal')

def firewood(x, y, z, rz, w=1.3, h=.85, deep=.36, seed=0):
    """Split birch, stacked to dry."""
    q = random.Random(seed); F = Faces(); r = .075
    with k.at(x, y, z, rz=rz):
        for j in range(max(1, int(h / (r * 1.78)))):
            for i in range(int(w / (2 * r)) - j % 2):
                u, v, s, a, m = -w / 2 + r + (j % 2) * r + i * 2 * r, r + j * r * 1.78, r * q.uniform(.82, 1.), q.uniform(0, 6), q.choice((3, 5)); c = blend('pine', 'cream', q.uniform(0, .6)); P = [(u + s * math.cos(a + e * math.tau / m), -deep / 2 - .03, v + s * math.sin(a + e * math.tau / m)) for e in range(m)]
                for e in range(1, m - 1): F.tri(P[0], P[e], P[e + 1], c, (0, -1, 0))
        F.board(-w / 2, w / 2, 0, h - .04, -deep / 2, rgb('bark') * .5, sides='none'); [F.quad((s * w / 2, -deep / 2, 0), (s * w / 2, deep / 2, 0), (s * w / 2, deep / 2, h * .94), (s * w / 2, -deep / 2, h * .94), rgb('bark'), (s, 0, 0)) for s in (-1, 1)]
        F.draw(k); pillow(k, 0, 0, h - .03, w + .06, deep + .10, .15, seed)

def cat(x, y, z, rz, col, chest='white'):
    """A cat that sits and watches the street."""
    with k.at(x, y, z, rz=rz, k=1.2):
        k.lathe([(.10, 0), (.11, .06), (.07, .18), (.04, .25)], (0, .03, 0), col=col, m='cloth', n=6, smooth=80); lump((0, -.02, .28), (.075, .07, .065), col, 'cloth'); lump((0, -.075, .13), (.045, .03, .09), chest, 'cloth'); F = Faces()
        for u in (-1, 1): F.tri((u * .02, -.05, .325), (u * .072, -.03, .305), (u * .055, -.04, .385), rgb(col), (0, -1, 0)); F.tri((u * .02, -.03, .325), (u * .072, -.01, .305), (u * .055, -.03, .385), rgb(col), (0, 1, 0))
        F.draw(k, 'cloth'); k.tube([(.05, .10, .03), (.14, .08, .03), (.15, -.04, .03), (.08, -.11, .03)], .024, col=col, m='cloth', n=4, round=False)

def hanging_lantern(x, y, z):
    """A lantern on a short chain."""
    k.tube([(x, y, z), (x, y, z - .12)], .015, m='metal', n=4, round=False); lantern(k, (x, y, z - .55), 1.15, 5.2, .6)

def table(x, y, r=.32):
    """A small cafe table with a candle lantern on it."""
    z = ground(x, y); k.cyl(.18, .04, (x, y, z), col='char', m='metal', n=8, b=0); k.cyl(.03, .62, (x, y, z), col='char', m='metal', n=4, b=0); k.cyl(r, .05, (x, y, z + .62), col='walnut', m='wood', n=12, b=0)
    sheet(k, [[(x + p * r * math.cos(a), y + p * r * math.sin(a), z + .665 + e) for a in (i * math.tau / 10 for i in range(11))] for p, e in ((1., 0), (.96, .06), (.55, .09), (0, .07))], loop=True); lantern(k, (x, y, z + .73), .8, 3.2, .5)

def chair(x, y, rz, col):
    """A folding chair, with a sheepskin to sit on."""
    with k.at(x, y, ground(x, y), rz=rz):
        for s in (-1, 1): k.tube([(s * .19, -.18, 0), (s * .19, .16, .42)], .020, m='metal', n=4, round=False); k.tube([(s * .19, .18, 0), (s * .19, -.16, .42), (s * .19, .20, .44), (s * .19, .28, .88)], .020, m='metal', n=4, round=False)
        F = Faces(); c = rgb(col); F.block(-.21, .21, -.20, .20, .41, .45, c, 'flrkt'); F.block(-.21, .21, .235, .27, .62, .84, c, 'fkt'); F.draw(k)
        sheet(k, [[(u * .20, v, e) for v, e in ((-.23, .34), (-.21, .47), (.17, .48), (.21, .62), (.25, .86), (.30, .84))] for u in (-1, 0, 1)], 'cream', 'cloth', (0, -.4, 1))

def menu_board(x, y, rz):
    """A folding board with a cup of something hot chalked on it."""
    with k.at(x, y, ground(x, y), rz=rz):
        for s in (1, -1):
            with k.at(rz=0 if s > 0 else 180), k.at(0, -.20, 0, rx=-12):
                F, C = Faces(), Faces(); w = rgb('white'); F.board(-.34, .34, .02, 1.02, 0, rgb('oak'), back=.04, sides='lrt'); F.board(-.27, .27, .11, .94, -.012, rgb('#26302b'), sides='none'); F.draw(k)
                C.cutout([(-.14, .54), (.14, .54), (.10, .28), (-.10, .28)], 0, -.02, w, edge=False); C.board(-.19, .19, .19, .24, -.02, w, sides='none')
                C.quad((.14, -.02, .50), (.22, -.02, .46), (.22, -.02, .40), (.13, -.02, .44), w, (0, -1, 0)); [C.quad((u - .025, -.02, .60), (u + .025, -.02, .60), (u + .055, -.02, .82), (u + .005, -.02, .82), w, (0, -1, 0)) for u in (-.07, .05)]; C.draw(k, 'sign')
        pillow(k, 0, 0, 1.0, .66, .20, .09)

def parcel_locker(x, y, z, rz, n=4):
    """Parcels wait here until you come home. The only new thing in the lane, and it hums."""
    w, h, d = .40 * n, 1.75, .45; q = random.Random(5); F, S = Faces(), Faces(); y0 = -d / 2
    with k.at(x, y, z, rz=rz):
        F.block(-w / 2 - .05, w / 2 + .05, y0, d / 2, 0, h + .10, rgb('char'), 'flrt')
        for i in range(n):
            e, u = .10, -w / 2 + .40 * i
            while e < h - .20:
                r = q.choice((.28, .28, .38, .52)); r = h - e if h - e - r < .25 else r
                if i == 1 and e < 1.45 and e + r > .95: r = max(.95 - e, 0); r > .15 and F.board(u + .02, u + .38, e + .015, e + r - .015, y0 - .025, rgb('cream'), back=y0); e = 1.45; continue
                F.board(u + .02, u + .38, e + .015, e + r - .015, y0 - .025, rgb('orange') if q.random() < .3 else rgb('cream'), back=y0); e += r
        F.draw(k, 'metal', gloss=.2); u = -w / 2 + .60; S.board(u - .15, u + .15, 1.02, 1.38, y0 - .03, rgb('signal'), sides='none'); S.draw(k, 'led', glow=.75); k.lamp(u, y0 - .25, 1.20, 2.2, 'signal', .25, .06, .3)
        k.tube([(-w / 2, y0 - .04, h + .05), (w / 2, y0 - .04, h + .05)], .020, col='signal', m='led', n=4, round=False, glow=1); pillow(k, 0, 0, h + .098, w + .14, d + .08, .20, 6)

def weather_station(x, y, z):
    """A mast with cups that turn in the wind (node `cups`), a vane and a small light that says it is measuring."""
    F, L = Faces(), Faces(); k.tube([(x, y, z - .5), (x, y, z + 1.05)], .024, col='silver', m='metal', n=4, round=False); k.tube([(x - .32, y, z + .92), (x + .32, y, z + .92)], .018, col='silver', m='metal', n=4, round=False)
    F.block(x - .10, x + .10, y - .08, y + .08, z + .38, z + .64, rgb('white'), 'fklrt'); F.quad((x + .24, y, z + .93), (x + .48, y, z + .93), (x + .52, y, z + 1.10), (x + .30, y, z + 1.04), rgb('char'), (0, -1, 0)); F.quad((x + .24, y + .01, z + .93), (x + .48, y + .01, z + .93), (x + .52, y + .01, z + 1.10), (x + .30, y + .01, z + 1.04), rgb('char'), (0, 1, 0)); F.draw(k, 'metal')
    L.bulb(x + .02, y - .11, z + .31, .05, 'signal'); L.draw(k, 'led', glow=1); k.lamp(x + .02, y - .2, z + .32, 1.6, 'signal', .14, .03, .5)
    with k.node('cups', (x - .32, y, z + .98)):
        k.cyl(.022, .08, (0, 0, -.06), col='silver', m='metal', n=4, b=0)
        for a in (0, 120, 240):
            with k.at(rz=a): k.tube([(0, 0, 0), (.13, 0, 0)], .012, col='silver', m='metal', n=4, round=False); lump((.16, 0, 0), .045, 'char', 'metal')

def finial(p, h=.8):
    """An iron spike on a gable, with a hook for the garland."""
    x, y, z = p; k.tube([(x, y, z - .3), (x, y, z + h)], .022, m='metal', n=4, round=False); lump((x, y, z + h), .06, 'gold', 'metal', gloss=.6); return x, y, z + h * .92


# ---------- shop signs ----------
def arm(x, z, reach=.76):
    """A forged bracket that sticks out from the wall. What hangs from it is drawn inside `with`, as seen by people who walk along the street."""
    k.tube([(x, 0, z), (x, -reach, z)], .022, m='metal', n=4, round=False); k.tube([(x, -.01, z - .42), (x, -.12, z - .19), (x, -.32, z - .07), (x, -reach * .74, z - .015)], .016, m='metal', n=4, round=False)
    return k.at(x, -reach * .58, z, rz=90)

def flat_sign(shape, y, col):
    """A sign cut from iron, painted on both sides. The material 'sign' keeps its shape crisp in every look."""
    F = Faces(); F.cutout(shape, 0, -y, rgb(col)); F.cutout(shape, 0, y, rgb(col)); F.draw(k, 'sign', gloss=.3)

def chains(w, z): [k.tube([(s * w, 0, 0), (s * w, 0, z)], .012, m='metal', n=4, round=False) for s in (-1, 1)]

def pretzel(s=1.12, col='gold'):
    P = [(.21, .02, -.17), (.12, .02, -.07), (.02, .025, .02), (-.08, .02, .11), (-.19, .0, .145), (-.285, .0, .09), (-.315, .0, -.02), (-.27, .0, -.14), (-.16, .0, -.235), (0, .0, -.27), (.16, .0, -.235), (.27, .0, -.14), (.315, .0, -.02), (.285, .0, .09), (.19, .0, .145), (.08, -.02, .11), (-.02, -.025, .02), (-.12, -.02, -.07), (-.21, -.02, -.17)]
    R = [.034, .036, .038, .042, .048, .054, .058, .064, .072, .076, .072, .064, .058, .054, .048, .042, .038, .036, .034]; k.tube([(x * s, y * s, z * s - .33 * s) for x, y, z in P], [r * s for r in R], col=col, m='sign', n=5, round=False, gloss=.65); chains(.17 * s, -.20 * s)

def key(col='gold'):
    k.tube([(.12 * math.cos(a), 0, -.24 + .12 * math.sin(a)) for a in (i * math.tau / 8 for i in range(8))], .030, col=col, m='sign', n=4, round=False, closed=True, gloss=.6); k.tube([(0, 0, -.36), (0, 0, -.88)], .030, col=col, m='sign', n=4, round=False, gloss=.6)
    F = Faces(); F.block(0, .17, -.03, .03, -.88, -.80, rgb(col), 'fkrtb'); F.block(0, .12, -.03, .03, -.74, -.67, rgb(col), 'fkrtb'); F.draw(k, 'sign', gloss=.6); chains(.0, -.14)

def boot(col='walnut'):
    flat_sign([(-.12, -.12), (-.14, -.40), (-.16, -.52), (-.16, -.62), (.0, -.62), (.03, -.60), (.23, -.62), (.26, -.55), (.20, -.48), (.08, -.44), (.055, -.33), (.065, -.12)], .04, col); flat_sign([(-.14, -.09), (-.14, -.17), (.085, -.17), (.085, -.09)], .05, 'cream'); chains(.08, -.10)

def cup(col='white'):
    k.lathe([(0, -.62), (.09, -.62), (.16, -.50), (.19, -.32), (.15, -.32), (0, -.50)], col=col, m='sign', n=8, gloss=.5); k.lathe([(0, -.68), (.24, -.65), (.20, -.62), (0, -.64)], col=col, m='sign', n=8, gloss=.5); k.tube([(.17, 0, -.37), (.26, 0, -.38), (.27, 0, -.47), (.13, 0, -.54)], .024, col=col, m='sign', n=4, round=False)
    for u, h in ((-.06, .18), (.05, .24)): k.tube([(u, 0, -.30), (u + .03, 0, -.30 + h * .5), (u - .01, 0, -.30 + h)], .018, col='silver', m='metal', n=4, round=False)
    chains(.18, -.34)

def ball_of_wool(col='red'):
    k.ball(.23, (0, 0, -.40), col=col, n=2, m='cloth'); [k.tube([(s * (.33 - .63 * t), 0, -.72 + .62 * t) for t in (0, .3, .7, 1)], .026, col='gold', m='sign', n=4, round=False, gloss=.5) for s in (-1, 1)]; [lump((-s * .30, 0, -.10), .05, 'gold', 'sign') for s in (-1, 1)]; chains(.22, -.16)

def open_book():
    for s in (-1, 1): flat_sign([(0, -.20), (s * .13, -.15), (s * .34, -.18), (s * .34, -.62), (s * .13, -.60), (0, -.64)][::s], .03, 'cream'); flat_sign([(0, -.15), (s * .38, -.12), (s * .38, -.67), (0, -.71)][::s], .015, 'falu')
    F = Faces()
    for y in (-.036, .036):
        for u in (-1, 1): [F.board(min(u * .06, u * r), max(u * .06, u * r), z, z + .035, y, rgb('char'), sides='none') for z, r in ((-.29, .28), (-.38, .28), (-.47, .20))]
        F.quad((-.03, y, -.18), (.03, y, -.18), (.03, y, -.80), (-.03, y, -.76), rgb('red'), (0, y, 0))
    F.draw(k, 'sign'); chains(.22, -.15)


# ---------- what shop windows show ----------
def bread(w, deep):
    F = Faces()
    for x, e, d in ((-w * .30, .0, .20), (w * .02, .0, .20), (w * .33, .0, .20), (-w * .14, .16, .32), (w * .20, .16, .32)):
        F.block(x - .21, x + .21, d - .10, d + .10, e, e + .05, blend('oak', 'walnut', .3), 'flrt')
        for i in range(4): lump((x - .15 + i * .10, d + (.02 if i % 2 else -.02), e + .09), (.055, .08, .045) if e else (.05, .09, .045), ('plank', '#b0713a', '#8a5227')[(i + int(e * 10)) % 3], 'cloth', turn=25 * (i - 1.5))
    F.draw(k)
    for x in (-.55, 0, .5): k.tube([(x * w * .7, .26, .62), (x * w * .7, .26, .95)], .012, m='metal', n=3, round=False); paper_star(k, x * w * .7, .56, .10, .26, *((('red', 'falu'),) if x else ((HONEY, EMBER), 7, .9)))

def books(w, deep):
    q = random.Random(4); x = -w / 2 + .10; F = Faces()
    while x < w / 2 - .12:
        t = q.uniform(.05, .08); h = q.uniform(.26, .38); c = rgb(q.choice(('teal', 'falu', 'navy', 'ochre', 'cream', 'sage', 'plum', 'mustard')))
        if q.random() < .8: F.board(x, x + t, 0, h, .20, c, back=.34, sides='lrt')
        else: [F.board(x, x + .28, i * .06, i * .06 + .055, .18, rgb(q.choice(('teal', 'falu', 'navy', 'ochre', 'cream', 'sage'))), back=.34, sides='lr' if i < 2 else 'lrt') for i in range(3)]; t = .29
        x += t + .008
    F.draw(k, 'cloth'); lump((w * .36, .24, .52), .13, BLUE, 'plaster', gloss=.3); k.cyl(.03, .10, (w * .36, .24, .30), col='walnut', n=4, b=0, m='wood')

def cakes(w, deep):
    for i, x in enumerate((-w * .32, 0, w * .32)):
        z = .15 + i % 2 * .10; k.lathe([(.11, 0), (.02, .03), (.02, z - .02), (.19, z), (0, z)], (x, .22, 0), col='white', m='plaster', n=8, gloss=.4); k.cyl(.15, .12, (x, .22, z), col=('#8a5227', 'cream', 'rose')[i], n=8, b=0, m='cloth')
        k.lathe([(0, .13), (.15, .12), (.155, .08)], (x, .22, z), col=('white', 'falu', 'white')[i], n=8, m='snow'); lump((x, .22, z + .16), .035, ('red', 'gold', 'red')[i], 'cloth')

def yarn(w, deep):
    C = ('red', 'cream', 'teal', 'mustard', 'duck', 'rose', 'sage')
    for i in range(8): lump((-w * .40 + w * .80 * i / 7, .20 + .05 * (i % 2), .09), .095, C[i % 7], 'cloth', turn=40 * i)
    for i in range(3): lump((-w * .28 + i * w * .13, .24, .24), .095, C[(i * 3 + 1) % 7], 'cloth', turn=30 * i)
    with k.at(w * .27, .28, .16):                      # a sweater on a stand
        F = Faces(); F.cutout([(-.19, 0), (.19, 0), (.19, .32), (.32, .12), (.38, .18), (.22, .50), (.08, .53), (-.08, .53), (-.22, .50), (-.38, .18), (-.32, .12), (-.19, .32)], 0, -.03, rgb('red'), edge=False); [F.board(-.19, .19, z, z + .05, -.036, rgb('white'), sides='none') for z in (.24, .34)]; F.draw(k, 'cloth')


# ---------- small things on walls ----------
def mailbox(x, z=1.0, col='red'):
    """A letter box by the door."""
    F = Faces(); F.block(x - .16, x + .16, -.18, 0, z, z + .38, rgb(col), 'flrt'); F.draw(k, 'metal', gloss=.35); pillow(k, x, -.10, z + .375, .36, .20, .08)

def bunting(x0, x1, z, y=-.28, lamps=0): fairy([(x0, y, z), (x1, y, z)], sag=.05, lamps=lamps)

def garland_over(x, w, z, y=-.10):
    """Spruce along the top of a shop window or a door, with warm bulbs in it."""
    n = max(4, round(w / .3)); P = [(x - w / 2 + w * i / n, y, z + .035 * math.sin(i * 1.9)) for i in range(n + 1)]; P = [(P[0][0] - .04, y, z - .42)] + P + [(P[-1][0] + .04, y, z - .42)]
    k.tube(P, .06, col='spruce', m='leaf', n=4, round=False); tufts(P, .07, 11, 3, .21).draw(k, 'leaf'); F = Faces(); m = max(3, round(w / .5))
    for i in range(m): F.bulb(x - w / 2 + w * (i + .5) / m, y - .12, z - .02 + .035 * math.sin(i * 2.3), .06)
    F.draw(k, 'led', glow=1)


# ---------- the streets ----------
HOMES = {}                                             # where the front of each house stands, by house number

def home(number, x, y, z, rz, **kw): HOMES[number] = (x, y, z, rz); house(k, x, y, z, rz, **kw)

def on(number, u, v, h):
    """A point on a house: u along its front, v meters out from it, h above its floor."""
    x, y, z, rz = HOMES[number]; return (*front(x, y, rz)(u, v), z + h)

def front(x, y, rz):
    """Points measured from the front of a house: u along the wall, v meters out into the street."""
    a = math.radians(rz); return lambda u, v=0: (x + u * math.cos(a) + v * math.sin(a), y + u * math.sin(a) - v * math.cos(a))

def standing(at, u, v, thing, *a, turn=0, rz=0, **kw):
    """Puts a thing that stands on the ground in front of a house."""
    x, y = at(u, v); return thing(x, y, *a, rz=rz + turn, **kw)

def candle(at, u, v, z, s=1.2, r=3.8, p=.55): x, y = at(u, v); lantern(k, (x, y, z), s, r, p)

def fill(a, b, h=1.9, col='walnut', seed=0):
    """Boards that close the narrow gap between two houses."""
    a, b = Vector((*a, 0)), Vector((*b, 0)); L = (b - a).length; m = (a + b) / 2
    with k.at(m.x, m.y, ground(m.x, m.y), rz=math.degrees(math.atan2(b.y - a.y, b.x - a.x))):
        F = Faces(); F.board(-L / 2, L / 2, -.35, h, -.01, rgb(col), sides='none', cut=9); F.draw(k, 'boards'); pillow(k, 0, .03, h - .01, L + .04, .18, .15, seed)

def bakery():
    """It closes the view when you come from the square, and smells of cardamom."""
    x, y, rz = -21.9, -13.2, -92; z = 4.0; at = front(x, y, rz)
    def signs():
        with arm(-.71, 3.42, .90): pretzel()
        wall_lamp(k, -.55, 2.02, r=5, p=.8); garland_over(.86, 2.3, 2.40, -.22); bunting(-2.4, 2.4, 4.68, lamps=2)
        with k.at(2.4, 2.25, 0, rz=90): firewood_shelter(.75, 1.55)
        k.solid(1.3, -.65, 2.2, 1.3, h=.8)
    home(12, x, y, z, rz, w=4.8, d=4.5, h=4.75, ridge='across', pitch=46, paint=MINT, clad=[(0, 2.55, 'wood'), (2.55, 4.75, 'wood'), (4.75, 99, 'boards')], side_clad=[(0, 2.55, 'wood'), (2.55, 99, 'wood')],
         front=[entry(-1.42, col='falu', wreath=True, room='shop', glazed=True, stairs=dict(rail=-1)), shop(.86, w=1.95, trim='teal', name='LEIPOMO', letters='butter', show=bread), win(-1.42, 3.0, .78, 1.22, head='crown', deco='star'), win(0, 3.0, .78, 1.22, head='crown', deco='bow'), win(1.42, 3.0, .78, 1.22, head='crown', deco='star'), win(0, 5.25, .80, 1.05, head='gable', deco='star')],
         right=[win(-1.3), win(-1.1, 3.0), win(.9, 3.0, deco='star', lit=0)], rich='front right', chimneys=[(-1.0, 2.9, .75)], lean=.006, sag=.05, seed=11, extra=signs, bank=.45)
    for i, (u, v, h) in enumerate(((-2.32, .42, .90), (-.12, .52, .72), (2.05, .52, .85))): gx, gy = at(u, v); little_spruce(gx, gy, ground(gx, gy), h, i + 1)
    candle(at, -.78, .42, z - .02 - .165); sx, sy = at(1.55, 1.05); snow_lantern(sx, sy, .32, 1); swept(x, y, rz, 4.8, [(-1.42, 1.0)], 3); standing(at, .45, 1.12, kicksled, turn=rz + 74)

def firewood_shelter(x, w):
    """A lean-to roof on two posts, with split birch under it."""
    g = ground(*k.point(x, -.3)[:2]) - k.point(x, 0)[2]; firewood(x, -.26, g, 0, w - .16, 1.05, .40); F = Faces(); c = rgb('walnut'); a, b = (g + 1.78, 0), (g + 1.46, -.66)
    for s in (-1, 1): F.block(x + s * (w / 2 - .02) - .05, x + s * (w / 2 - .02) + .05, -.58, -.48, g - .1, g + 1.48, c, 'fklr')
    F.quad((x - w / 2 - .1, a[1], a[0]), (x + w / 2 + .1, a[1], a[0]), (x + w / 2 + .1, b[1], b[0]), (x - w / 2 - .1, b[1], b[0]), c, (0, 0, 1)); F.quad((x - w / 2 - .1, a[1], a[0] - .06), (x + w / 2 + .1, a[1], a[0] - .06), (x + w / 2 + .1, b[1], b[0] - .06), (x - w / 2 - .1, b[1], b[0] - .06), c * .7, (0, 0, -1)); F.board(x - w / 2 - .1, x + w / 2 + .1, b[0] - .08, b[0] + .01, b[1] - .01, c * 1.1, back=b[1] + .02); F.draw(k)
    n = 4; sheet(k, [[(x - w / 2 - .12 + (w + .24) * i / n, y, zz + t * (.8 + .3 * math.sin(i * 1.7)) * (0 if i in (0, n) else 1)) for y, zz, t in ((-.72, b[0] - .02, 0), (-.76, b[0] + .02, .09), (-.62, b[0] + .06, .19), (-.02, a[0], .18))] for i in range(n + 1)])

def fire_basket(x, y):
    """Birch logs burning in an iron basket, to warm your hands at."""
    z = ground(x, y); q = random.Random(8); F = Faces()
    for i in range(8): a = i * math.tau / 8; k.tube([(x + .15 * math.cos(a), y + .15 * math.sin(a), z + .22), (x + .22 * math.cos(a), y + .22 * math.sin(a), z + .62)], .016, m='metal', n=4, round=False)
    for r, e in ((.155, .23), (.22, .60)): k.tube([(x + r * math.cos(a), y + r * math.sin(a), z + e) for a in (i * math.tau / 8 for i in range(8))], .018, m='metal', n=4, round=False, closed=True)
    for a in (0, 2.1, 4.2): k.tube([(x + .13 * math.cos(a), y + .13 * math.sin(a), z + .24), (x + .22 * math.cos(a), y + .22 * math.sin(a), z)], .020, m='metal', n=4, round=False)
    for i in range(4): a = q.uniform(0, 6.3); k.cyl(.045, .36, (x - .10 * math.cos(a), y - .10 * math.sin(a), z + .26 + i * .05), (0, q.uniform(24, 44), math.degrees(a)), col='bark' if i % 2 else 'pine', m='wood', n=5, b=0)
    for i in range(6):                                  # flames
        a = i * 2.4; r = .02 + .014 * i; h = .42 - .035 * i; c = rgb(('lamp', 'orange', 'candle')[i % 3]); p = (x + r * math.cos(a), y + r * math.sin(a), z + .42)
        for j in range(3): b, d = a + j * math.tau / 3, a + (j + 1) * math.tau / 3; F.tri((p[0] + .07 * math.cos(b), p[1] + .07 * math.sin(b), p[2]), (p[0] + .07 * math.cos(d), p[1] + .07 * math.sin(d), p[2]), (p[0], p[1], p[2] + h), c, (math.cos((b + d) / 2), math.sin((b + d) / 2), 0))
    F.draw(k, 'led', glow=1); k.lamp(x, y, z + .75, 6.2, 'candle', 1.15, .10, .8)

def cafe():
    """The corner between the two lanes, with its door cut across the corner."""
    x, y, z = -31.65, -13.2, 3.52; P = [(-2.15, 0), (1.22, 0), (2.15, .93), (2.15, 4.1), (-2.15, 4.1)]
    sides = [[shop(0, w=1.95, trim='falu2', name='KAHVILA', show=cakes), win(-.95, 3.0, .76, 1.2, head='gable', deco='bow'), win(.60, 3.0, .76, 1.2, head='gable', deco='star')],
             [entry(0, w=.94, leaves=1, col='falu', room='shop', hood=None, glazed=True, wreath=True)],
             [win(-.62, .72, 1.0, 1.28, nx=3, room='shop', deco='star'), win(.72, .72, 1.0, 1.28, nx=3, room='shop', deco='bow'), win(-.62, 3.0, .76, 1.2, head='gable', deco='star'), win(.72, 3.0, .76, 1.2, head='gable', deco='bow')],
             [], [win(-1.2, deco='star'), win(0, deco='bow'), win(1.2), win(-1.2, 3.0), win(0, 3.0, deco='star'), win(1.2, 3.0, deco='bow')]]
    def details():
        with k.at(1.685, .465, 0, rz=45): oriel(k, 1.44, .46, 3.0, 6.35, OCHRE, col=BLUE_TIN, deco=('bow', 'star', None, None), seed=55); hanging_lantern(0, -.24, 2.80)      # everybody can see from the bridge where the coffee is
        with k.at(2.15, 2.5, 0, rz=90):
            with arm(-1.42, 3.05, .84): cup()
            wall_lamp(k, .05, 2.05, r=5, p=.75); bunting(-1.3, 1.6, 4.28, -.40, lamps=1)
        wall_lamp(k, -1.42, 2.05, r=5, p=.75); bunting(-2.1, .75, 4.28, -.40, lamps=1); garland_over(0, 2.3, 2.40, -.22)
    dormers = [dict(at=(-.45, 0), turn=0, w=1.2, h=1.0, z=4.62, y=.10, deco='star'), dict(at=(2.15, 2.55), turn=90, w=1.2, h=1.0, z=4.62, y=.10, deco='star')]
    corner_house(k, x, y, z, P, 4.52, sides, OCHRE, roof=BLUE_TIN, clad=[(0, 2.55, 'wood'), (2.55, 99, 'wood')], dormers=dormers, chimneys=[(-.9, 2.5, .55)], sag=.03, seed=51, solids=[(-.45, 2.0, 3.5, 4.5), (1.2, 2.5, 2.1, 3.2)], extra=details)
    candle(front(x + 1.68, y + .46, 45), .72, .30, ground(x + 2.4, y + .2) + .02)
    # the terrace: two tables, sheepskins, a fire
    for tx, ty in ((-28.75, -11.3), (-28.35, -9.75)): table(tx, ty, .33)
    for cx, cy, turn in ((-28.95, -10.72, 4), (-28.68, -11.95, 172), (-27.90, -9.32, -48), (-28.95, -9.42, 58)): chair(cx, cy, turn, GREEN if turn > 0 else 'falu')
    with k.at(-28.62, -10.80, ground(-28.6, -10.8), rz=-24.4): k.solid(0, 0, 1.5, 4.0, h=.9)
    fire_basket(-27.95, -10.70); menu_board(-28.95, -12.45, 26); [little_spruce(u, v, ground(u, v), h, i + 5) for i, (u, v, h) in enumerate(((-30.72, -13.62, .85),))]

def right_side():
    """Two storeys and pointed gables, their backs against the rock."""
    x, y, rz = beside(320.7, 1); z = 4.62; at = front(x, y, rz)
    def details(): wall_lamp(k, -.30, 2.0, p=.7); downpipe(k, 1.72, 4.4); mailbox(-.36, .78, 'red')
    home(14, x, y, z, rz, w=3.6, d=3.9, h=4.45, pitch=45, paint=GOLD, clad=[(0, 2.45, 'wood'), (2.45, 99, 'boards')], front=[entry(-1.0, w=.96, leaves=1, col='duck', stairs=dict(rail=-1)), win(.28, w=.72, deco='bow'), win(1.22, w=.72, deco='tree'), win(-1.15, 2.88, blind='blind1'), win(.02, 2.88, deco='star'), win(1.18, 2.88)],
         right=[win(.8, 2.88)], rich='front', dormers=[dict(x=0, w=1.4, h=1.15, z=4.5, y=.02, head='gable', deco='star')], chimneys=[(1.0, 2.3, .6)], lean=-.008, tilt=.006, sag=.05, seed=12, extra=details, ice=[(1.0, 1.0)])
    swept(x, y, rz, 3.6, [(-1.0, .85)], 7); shovel(*at(.02, .06), ground(*at(.02, .2)), rz); candle(at, -.42, .55, ground(*at(-.42, .55)) + .02); ice_lanterns(14, .72, 1.55)

    x, y, rz = beside(326.3, 1); z = 5.62; at = front(x, y, rz)
    def details():
        arm(-.52, 3.05, .78)
        with hinged(k, 'sign', -.52, -.45, 3.05, rz=90): open_book()      # swings when the car passes
        wall_lamp(k, -.50, 2.0, p=.7); garland_over(.80, 2.15, 2.40, -.22); cat(1.42, -.32, .53, 15, '#2f2b2e')
    home(16, x, y, z, rz, w=4.7, d=3.9, h=3.7, ridge='across', pitch=53, paint='falu', clad=[(0, 2.6, 'wood'), (2.6, 99, 'boards')], front=[entry(-1.45, col='#31507f', hood='gable', room='shop', glazed=True, stairs=dict(rail=-1)), shop(.80, w=1.80, trim='white', name='KIRJAT', letters='char', show=books), win(-.72, 3.35, .74, 1.12, deco='star'), win(.72, 3.35, .74, 1.12, deco='bow'), win(0, 5.0, .58, .72, head='gable', nz=2, deco='star', lit=0)],
         right=[win(-.9), win(.9, lit=0)], rich='front right', chimneys=[(.9, 2.6, .55)], lean=.010, sag=.05, seed=13, extra=details)
    swept(x, y, rz, 4.7, [(-1.45, .95)], 9); bx, by = at(1.02, .42); bench(k, 1.3, (bx, by, ground(bx, by)), rz, 'oak', snow=.07); candle(at, -.62, .55, ground(*at(-.62, .55)) + .02); ice_lanterns(16, 2.12)

    x, y, rz = beside(330.75, 1); z = 6.22; at = front(x, y, rz)
    def details():
        with arm(-.36, 2.52, .74): boot()
    home(18, x, y, z, rz, w=3.6, d=3.9, h=2.62, kind='mansard', pitch=28, paint=PINK, roof=GREEN_TIN, clad=[(0, 99, 'wood')], front=[entry(-1.05, w=.96, leaves=1, col='teal', wreath=True, room='shop', glazed=True, stairs={}), win(.22, w=.72, deco='cat'), win(1.18, w=.72, deco='bow')], dormers=[dict(x=-.85, w=1.15, h=1.06, z=2.79, y=.12, deco='star'), dict(x=.85, w=1.15, h=1.06, z=2.79, y=.12, deco='bow', lit=0)],
         rich='front', chimneys=[(.3, 2.5, .6)], lean=-.006, sag=.04, seed=14, extra=details, ice=[(.62, .9)])
    swept(x, y, rz, 3.6, [(-1.05, .8)], 11); standing(at, .72, .62, kicksled, turn=rz + 100); skis(*at(.70, .03), ground(*at(.7, .1)), rz, 1.6, 'red'); ice_lanterns(18, -.32, 1.55)

    x, y, rz = beside(334.75, 1, 1.0, 3); z = 7.0; at = front(x, y, rz)
    def details(): wall_lamp(k, -.42, 2.0, p=.7); downpipe(k, 1.82, 4.3)
    home(20, x, y, z, rz, w=3.8, d=3.9, h=4.35, ridge='across', pitch=52, paint=GREEN, clad=[(0, 2.45, 'wood'), (2.45, 4.35, 'wood'), (4.35, 99, 'boards')], front=[entry(-1.1, w=1.0, col='falu2', stairs={}), win(.24, w=.72, deco='tree'), win(1.20, w=.72, deco='lamp'), win(-1.12, 2.92, deco='star'), win(.02, 2.92, blind='blind4'), win(1.16, 2.92), win(0, 4.72, .66, .95, head='crown', deco='star')],
         left=[win(.6, far=True), win(.6, 2.92, far=True)], rich='front', chimneys=[(-.8, 2.4, .6)], lean=.008, sag=.05, seed=15, extra=details)
    swept(x, y, rz, 3.8, [(-1.1, .85)], 13); candle(at, -.40, .50, ground(*at(-.4, .5)) + .02); sx, sy = at(.95, .75); snow_lantern(sx, sy, .30, 2); ice_lanterns(20, 1.62)

    x, y, rz = beside(342.3, 1, .9); z = 7.98; at = front(x, y, rz)
    def details(): wall_lamp(k, 1.74, 2.0, p=.7)
    home(24, x, y, z, rz, w=3.6, d=2.8, h=2.62, pitch=46, paint=OCHRE, clad=[(0, 99, 'boards')], front=[entry(-1.0, w=.96, leaves=1, col='teal', stairs={}), win(.24, w=.72, deco='tree'), win(1.18, w=.72, deco='bow')], right=[win(0, deco='bow', lit=0)], left=[win(0)], chimneys=[(.6, 1.6, .55)], lean=.006, sag=.05, seed=16, extra=details, ice=[(1.2, .8), (-1.5, .4)])
    swept(x, y, rz, 3.6, [(-1.0, .85)], 15); sx, sy = at(.7, .55); sled(sx, sy, rz + 65, col='falu'); ice_lanterns(24, -1.62, .10)

def left_side():
    """Low houses with their backs to the river, seen from the lane and from the far bank."""
    x, y, rz = beside(319.35, -1); z = 4.45; at = front(x, y, rz)
    def details():
        with k.at(-1.85, 0, 0, rz=-90): wall_board('roll', 1.0, 1.5, .92 - 1.5, .28, 7)
        wall_lamp(k, .28, 2.0, p=.65)
    home(11, x, y, z, rz, w=3.7, d=3.0, h=2.72, ridge='across', pitch=50, paint='falu', front=[entry(1.05, w=1.0, col='mustard', wreath=True, stairs=dict(rail=1)), win(-.12, w=.72, deco='bow'), win(-1.12, w=.72, deco='lamp'), win(0, 3.12, .70, .95, head='gable', deco='star')], back=[win(-.8, far=True), win(.8, far=True, lit=0), win(0, 3.0, .66, .9, far=True)],
         rich='front left', chimneys=[(.7, 1.7, .55)], lean=-.008, sag=.05, seed=21, extra=details)
    swept(x, y, rz, 3.7, [(1.05, .9)], 17); standing(at, -.75, .62, sled, turn=rz + 78, col='red'); candle(at, .36, .52, ground(*at(.36, .52)) + .02); ice_lanterns(11, -1.45)

    x, y, rz = beside(325.2, -1); z = 5.32; at = front(x, y, rz)
    def details():
        with arm(.52, 2.52, .74): ball_of_wool()
        garland_over(-.72, 2.15, 2.36, -.22)
    home(13, x, y, z, rz, w=4.4, d=3.3, h=2.6, kind='mansard', pitch=28, paint='cream', trim='sage', roof='falu2', clad=[(0, 99, 'wood')], front=[entry(1.42, col='teal', room='shop', glazed=True, stairs={}), shop(-.72, w=1.75, h=1.28, trim='teal', name='LANKA', letters='cream', show=yarn)], back=[win(-1.3, far=True), win(0, far=True), win(1.3, far=True)], dormers=[dict(x=-1.05, w=1.15, h=1.0, z=2.76, y=.10, blind='blind2'), dict(x=1.05, w=1.15, h=1.0, z=2.76, y=.10, deco='star')],
         rich='front', chimneys=[(0, 1.9, .65)], lean=.006, sag=.05, seed=22, extra=details, ice=[(1.75, .7)])
    swept(x, y, rz, 4.4, [(1.42, .95)], 19); little_spruce(*at(.42, .42), ground(*at(.42, .42)), .75, 9); ice_lanterns(13, -.30, -1.75)

    x, y, rz = beside(329.5, -1); z = 5.95; at = front(x, y, rz)
    def details():
        with arm(.42, 2.95, .74): key()
        wall_lamp(k, .30, 1.98, p=.7); downpipe(k, -1.70, 3.5)
    home(15, x, y, z, rz, w=3.6, d=3.2, h=3.55, ridge='across', pitch=49, paint=OCHRE, clad=[(0, 2.45, 'wood'), (2.45, 99, 'boards')], front=[entry(1.02, w=1.0, col='falu2', stairs={}), win(-.14, w=.72, deco='cat'), win(-1.08, w=.72, deco='bow'), win(-.62, 2.86, deco='star'), win(.62, 2.86, blind='blind3')], back=[win(-.8, far=True, lit=0), win(.8, far=True), win(-.6, 2.86, far=True), win(.6, 2.86, far=True)],
         rich='front', chimneys=[(-.7, 1.9, .55)], lean=-.010, sag=.04, seed=23, extra=details)
    swept(x, y, rz, 3.6, [(1.02, .85)], 21); shovel(*at(-.62, .05), ground(*at(-.6, .2)), rz, broom=True); ice_lanterns(15, .22, -1.40); weather_station(*on(15, .95, -2.6, 5.4))

    x, y, rz = beside(333.65, -1); z = 6.62; at = front(x, y, rz)
    def details(): wall_lamp(k, .52, 1.98, p=.7); mailbox(.50, .72, 'mustard')
    home(17, x, y, z, rz, w=3.9, d=3.1, h=2.62, pitch=45, paint=BLUE, clad=[(0, 99, 'boards')], front=[entry(1.22, w=.96, leaves=1, col='falu', stairs={}), win(-1.25, deco='tree'), win(-.16, deco='cat')], back=[win(-1.1, far=True), win(.4, far=True)], right=[win(0), win(0, 2.95, .56, .75, lit=0)],
         rich='front right', chimneys=[(-.4, 1.8, .6)], lean=.008, sag=.06, seed=24, extra=details, ice=[(-.75, 1.0), (1.7, .4)])
    swept(x, y, rz, 3.9, [(1.22, .85)], 23); standing(at, -.70, .30, sled, turn=rz, lean=-68, col='duck'); ice_lanterns(17, .34, -1.60)

def river_lane():
    """Homes on the lower lane, opposite the warehouses."""
    def lamp_and(x, *more): return lambda: (wall_lamp(k, x, 2.0, r=5, p=.75), [f() for f in more])
    home(3, -33.9, -6.8, 2.86, -90, w=4.0, d=3.3, h=2.6, paint='white', trim='duck', clad=[(0, 99, 'wood')], front=[win(-1.45, w=.70, deco='star', lit=0), win(-.45, w=.70, deco='bow'), entry(.72, col='teal', stairs={}), win(1.66, w=.38, nx=1)], dormers=[dict(x=-.1, w=1.5, h=1.1, z=2.62, y=.04, head='gable', deco='star')], rich='front', chimneys=[(1.1, 1.9, .6)], lean=.008, sag=.05, seed=31, extra=lamp_and(.02), ice=[(-1.0, .9)])
    home(5, -33.95, -1.65, 2.98, -90, w=3.6, d=3.6, h=2.85, ridge='across', pitch=50, paint=BLUE, clad=[(0, 99, 'boards')], front=[entry(-1.0, w=.98, leaves=1, col='falu', wreath=True, stairs={}), win(.24, w=.72, deco='bow', lit=0), win(1.18, w=.72, deco='star'), win(0, 3.25, .74, 1.0, head='crown', deco='bow')], rich='front', chimneys=[(.8, 2.2, .55)], lean=-.008, sag=.05, seed=32, extra=lamp_and(-.33, lambda: downpipe(k, 1.70, 2.8)))
    home(7, -33.6, 2.35, 3.2, -94, w=3.9, d=3.4, h=2.6, kind='mansard', pitch=28, paint='falu', roof=BLUE_TIN, clad=[(0, 99, 'wood')], front=[win(1.35, w=.72, deco='star'), win(.40, w=.72, deco='lamp'), entry(-.95, col='char', stairs={})], dormers=[dict(x=-.95, w=1.12, h=1.0, z=2.76, y=.10, deco='star'), dict(x=.95, w=1.12, h=1.0, z=2.76, y=.10, deco='bow', lit=0)], rich='front', chimneys=[(0, 2., .6)], lean=.006, sag=.05, seed=33, extra=lamp_and(-.18), ice=[(.9, .9)])
    home(9, -32.55, 6.75, 3.95, -112, w=3.2, d=2.6, h=2.6, ridge='across', pitch=49, paint=GOLD, front=[entry(-.85, w=.94, leaves=1, col='teal', stairs={}), win(.55, w=.85, deco='bow'), win(0, 2.95, .62, .85, head='gable', deco='star')], left=[win(0, lit=0)], rich='front left', chimneys=[(.6, 1.6, .5)], lean=-.01, sag=.04, seed=34, extra=lamp_and(-.15))
    for x, y, rz, w, doors, seed in ((-33.9, -6.8, -90, 4.0, [(.72, .9)], 31), (-33.95, -1.65, -90, 3.6, [(-1.0, .85)], 33), (-33.6, 2.35, -94, 3.9, [(-.95, .9)], 35), (-32.55, 6.75, -112, 3.2, [(-.85, .8)], 37)): swept(x, y, rz, w, doors, seed, .32, .30, .26)

def square():
    """The south edge of the market square."""
    home(2, -23.97, -26.45, 3.0, -148.3, w=4.4, d=3.8, h=2.65, paint=PINK, clad=[(0, 99, 'wood')], front=[win(-1.6, w=.72, deco='bow', lit=0), win(-.62, w=.72, deco='star'), entry(.62, col='falu', wreath=True, stairs={}), win(1.80, w=.42, nx=1)], right=[win(-.9), win(.9), win(0, 3.0, .6, .85)], dormers=[dict(x=0, w=1.6, h=1.15, z=2.66, y=.04, head='gable', deco='bow')], rich='front right', chimneys=[(1.2, 2.2, .6)], lean=.006, sag=.05, seed=41, extra=lambda: wall_lamp(k, 1.42, 2.0, r=5, p=.75))
    home(1, -33.2, -29.2, 2.45, -168, w=4.8, d=3.8, h=2.6, paint=GREEN, front=[win(-1.8, w=.72, deco='star', lit=0), win(-.85, w=.72, deco='bow'), entry(.45, col='falu2', stairs={}), win(1.65, deco='star')], left=[win(0), win(0, 3.0, .6, .85, deco='star')], right=[win(0), win(0, 3.0, .6, .85)], back=[win(-1.45, w=.72, deco='tree'), win(1.40, w=.72)], chimneys=[(-1.0, 2.2, .6)], lean=-.006, sag=.06, seed=42, extra=lambda: wall_lamp(k, -.18, 2.0, r=5, p=.75))
    at = front(-33.2, -29.2, -168); swept(*at(0, -3.8), 12, 4.8, [(0, .8)], 45); u, v = at(0, -4.02); firewood(u, v, ground(u, v), 12, 1.35, 1.05, seed=6)      # what you see of it when you come up from the south
    home(4, -22.0, -32.6, 2.45, -58.3, w=4.0, d=3.4, h=2.6, ridge='across', pitch=48, paint=GOLD, front=[entry(-.95, w=1., col='teal', stairs={}), win(.75, w=.9, deco='bow'), win(0, 3.0, .7, .95, deco='star')], right=[win(0, deco='star', lit=0)], rich='front right', chimneys=[(.8, 2.0, .6)], lean=.008, sag=.05, seed=43, extra=lambda: wall_lamp(k, -.16, 2.0, r=5, p=.7))

def garlands():
    """Spruce and bulbs from house to house, with a star in each. The stars hang so that the driver sees two or three of them behind each other,
    and high enough for the camera that follows the car."""
    swag(finial(on(11, 0, .16, 5.02), .85), on(14, -.05, .14, 6.28), .35, 1.15, 2, .54); swag(on(13, 0, -1.6, 5.35), on(16, 0, .12, 6.5), .55, 1.0, 3, .36); swag(finial(on(15, 0, .16, 5.42), .75), on(20, 0, .14, 6.1), .60, .95, 4, .62)

def passage():
    """Lit steps between numbers 14 and 16 up to a landing under the rock, where the parcels wait."""
    x, y, rz, z = -17.85, -5.30, -96, 5.78; a = front(x, y, rz)
    with k.at(x, y, z, rz=rz):
        steps(k, 0, 1.25, -.86, .30, 5, led_line=True); F = Faces(); c = rgb('granite'); F.block(-.95, .95, -.01, 1.7, -.52, -.02, c, 'lrt')
        for s in (-1, 1): F.block(s * .92 - .16, s * .92 + .16, -1.85, .45, -.95, .12, rgb('stone2'), 'fklrt'); pillow(k, s * .92, -.70, .11, .38, 2.3, .16, 3 + s)
        F.draw(k, 'stone')
    px, py = a(0, -1.32); parcel_locker(px, py, z - .02, rz); k.solid(-18.6, -5.2, 1.6, h=3)
    for u, v, turn in ((-.72, 2.86, 12), (-.08, 3.0, -24)): px, py = a(u, v); k.spot('prop_parcel', px, py, ground(px, py), turn)      # two that were too big for it
    fairy([on(14, 1.6, .05, 3.9), on(16, 2.1, .05, 3.1)], .34, .10); fairy([(-18.4, -6.35, 8.0), (-18.4, -4.35, 7.9)], .34, .10)

def yard():
    """A small garden between the last two houses: a birch, a swing and a cat on the fence, nose to nose with the snowman outside."""
    A, B = on(20, -1.95, -.25, 0)[:2], on(24, 1.85, -.25, 0)[:2]; pickets(A, B, .90, 'white', open_at=.19)
    along = lambda t, out=0: (A[0] + (B[0] - A[0]) * t - .843 * out, A[1] + (B[1] - A[1]) * t + .543 * out)
    x, y = along(.45); cat(x, y, ground(x, y) + .92, -165, '#c9823f', 'cream'); x, y = along(.68, .46); snowman(x, y, -48); k.solid(x, y, .5, h=1); sheaf(*along(.88, .04))
    for t, out, up in ((.12, .70, 0), (.40, .72, 0), (.26, .71, .50)): x, y = along(t, out); k.spot('prop_snowball', x, y, ground(x, y) + up)      # the next one has only been begun, and the car may knock it over
    swing(-17.45, 9.12, -118); k.spot('tree_birch', -16.5, 8.95, ground(-16.5, 8.95)); drift(k, [(-16.4, 8.25), (-17.4, 8.35), (-18.4, 8.5)], .35, .3, 41, ground)

def pickets(a, b, h=.90, col='white', open_at=None):
    """A picket fence. open_at: where along it a little gate stands ajar (0 to 1)."""
    L = math.dist(a, b); rz = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])); at = lambda t: (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); c = rgb(col)
    def panel(w, z0, z1):                              # pointed boards on two rails, following the ground from z0 to z1
        F = Faces(); n = max(2, round(w / .17))
        for i in range(n): u = -w / 2 + w * (i + .5) / n; e = z0 + (z1 - z0) * (i + .5) / n; [F.cutout([(u - .05, e + .06), (u + .05, e + .06), (u + .05, e + h - .10), (u, e + h), (u - .05, e + h - .10)], 0, y, c, edge=False) for y in (-.045, .045)]
        F.draw(k)
        for r in (.26, .64): k.tube([(-w / 2, 0, z0 + r), (w / 2, 0, z1 + r)], .035, col=col, m='wood', n=4, round=False)
    cuts = [(0, 1, 0)] if open_at is None else [(0, open_at - .40 / L, 0), (open_at - .40 / L, open_at + .40 / L, 48), (open_at + .40 / L, 1, 0)]
    for t0, t1, turn in cuts:
        w = (t1 - t0) * L; p, r = at(t0), at(t1); z0, z1 = ground(*p), ground(*r); F = Faces()
        if w < .08: continue
        if turn:
            with k.at(*p, z0, rz=rz + turn), k.at(w / 2): panel(w - .06, 0, 0)
        else:
            with k.at(*at((t0 + t1) / 2), 0, rz=rz): panel(w, z0, z1)
        for x, y, z in ((*p, z0), (*r, z1)): F.block(x - .06, x + .06, y - .06, y + .06, z - .2, z + h + .12, c, 'fklrt'); pillow(k, x, y, z + h + .115, .18, .18, .10, 2)
        F.draw(k)
    k.solid(*at(.5), .3, h=1)

def swing(x, y, rz):
    """Two legs, a beam and a board on ropes. Nobody has sat on it since the snow came."""
    with k.at(x, y, ground(x, y), rz=rz):
        for s in (-1, 1):
            for v in (-1, 1): k.tube([(s * .72, v * .46, -.15), (s * .62, 0, 1.75)], .045, col='driftwood', m='wood', n=4, round=False)
            k.tube([(s * .20, 0, 1.76), (s * .20, -.03, .46)], .015, col='hay', m='cloth', n=4, round=False)
        k.tube([(-.82, 0, 1.78), (.82, 0, 1.78)], .055, col='driftwood', m='wood', n=4, round=False); pillow(k, 0, 0, 1.82, 1.6, .14, .12, 2); F = Faces(); F.block(-.25, .25, -.13, .07, .42, .46, rgb('oak'), 'fklrt'); F.draw(k); pillow(k, 0, -.03, .455, .46, .20, .12, 5)

def snowman(x, y, rz):
    """Watches the lane, with a scarf and a pot for a hat."""
    with k.at(x, y, ground(x, y), rz=rz):
        lump((0, 0, .30), (.40, .38, .36)); lump((.02, 0, .82), (.29, .28, .27)); lump((0, -.01, 1.20), .20); F = Faces()
        for u, v, z in ((-.07, -.19, 1.26), (.07, -.19, 1.26), (.02, -.28, .92), (.03, -.27, .76)): lump((u, v, z), .034, 'char', 'sign')
        F.tri((-.035, -.18, 1.20), (.035, -.18, 1.20), (.02, -.40, 1.17), rgb('orange'), (0, -.3, 1)); F.tri((-.035, -.18, 1.20), (.02, -.40, 1.17), (.0, -.18, 1.13), rgb('orange'), (-1, 0, 0)); F.tri((.035, -.18, 1.20), (.0, -.18, 1.13), (.02, -.40, 1.17), rgb('orange'), (1, 0, 0)); F.draw(k, 'sign')
        k.lathe([(.21, 1.33), (.20, 1.35), (.15, 1.35), (.15, 1.52), (0, 1.53)], col='char', m='metal', n=8); pillow(k, 0, 0, 1.52, .24, .24, .07, 2)
        k.tube([(.17 * math.cos(a), .17 * math.sin(a), 1.03) for a in (i * math.tau / 8 for i in range(8))], .05, col='red', m='cloth', n=5, round=False, closed=True); k.tube([(.10, -.17, 1.03), (.16, -.27, .92), (.17, -.29, .66)], .045, col='red', m='cloth', n=4, round=False)
        for d in (-1, 1): k.tube([(d * .24, 0, .88), (d * .52, -.08, 1.06), (d * .66, -.06, 1.24)], .022, col='bark', m='wood', n=4, round=False)

def bullfinch(x, y, z, rz):
    """Punatulkku, the red bird on every Finnish Christmas card."""
    with k.at(x, y, z, rz=rz): lump((0, 0, .09), (.065, .08, .08), 'red', 'sign'); lump((0, .035, .10), (.062, .08, .075), 'graph', 'sign'); lump((0, -.02, .185), .05, 'black', 'sign'); k.tube([(0, .08, .08), (0, .20, .03)], .02, col='black', m='sign', n=4, round=False)

def sheaf(x, y, h=1.9):
    """Lyhde: a sheaf of oats on a pole, put out for the birds before Christmas."""
    z = ground(x, y); q = random.Random(9); F = Faces(); k.tube([(x, y, z - .2), (x, y, z + h)], .035, col='driftwood', m='wood', n=4, round=False)
    for i in range(26):
        a = i * 2.4; t = q.random(); c = blend('hay', 'ochre', q.random() * .6); foot = (x + .05 * math.cos(a), y + .05 * math.sin(a), z + h - .05); r = .16 + .16 * t; tip = (x + r * math.cos(a), y + r * math.sin(a), z + h + .62 - .5 * t); s = (-.045 * math.sin(a), .045 * math.cos(a), 0)
        F.tri((foot[0] - s[0] * .4, foot[1] - s[1] * .4, foot[2]), (tip[0] + s[0], tip[1] + s[1], tip[2]), (tip[0] - s[0], tip[1] - s[1], tip[2]), c, (math.cos(a), math.sin(a), .3)); low = (x + (.10 + .06 * t) * math.cos(a), y + (.10 + .06 * t) * math.sin(a), z + h - .42 + .1 * t); F.tri(foot, (low[0] + s[0], low[1] + s[1], low[2]), (low[0] - s[0], low[1] - s[1], low[2]), c, (math.cos(a), math.sin(a), .3))
    F.draw(k, 'leaf'); k.tube([(x + .06 * math.cos(a), y + .06 * math.sin(a), z + h - .02) for a in (i * math.tau / 6 for i in range(6))], .03, col='red', m='cloth', n=4, round=False, closed=True)
    bullfinch(x - .22, y - .12, z + h + .16, 40); bullfinch(x + .10, y - .22, z + h + .02, -30)

def temple_board():
    """Stands where the lane bends, straight ahead as you drive up."""
    x, y, rz = -23.75, 12.08, 14; F = Faces(); c = rgb('walnut')
    with k.at(x, y, ground(x, y), rz=rz):
        for s in (-1, 1): F.block(s * .68 - .07, s * .68 + .07, .02, .16, -.35, 2.2, c, 'fklrt'); pillow(k, s * .68, .02, -.03, .55, .5, .18, 4 + s)
        F.board(-.62, .62, .52, 2.05, .05, c, back=.12, sides='all'); F.draw(k); wall_board('temple', 1.0, 1.33, 0, .62, 5)
    k.solid(x, y, 1.5, .3, h=2.4)

def between():
    """Gates, fences and trees between the houses, stones along the lane."""
    kerb(316, 340, 1, 2); kerb(317, 337, -1, 3); garlands(); passage(); yard(); temple_board()
    gate(-21.45, -10.2, -98, .98, 1.75, 'falu2', 1); gate(-26.35, -5.1, 78, .72, 1.7, 'teal', 2, lamp=False); gate(-33.45, -4.12, -90, 1.0, 1.75, 'walnut', 3); gate(-33.2, 4.85, -104, .72, 1.7, 'duck', 4, lamp=False)
    fill(on(13, 2.22, -.12, 0), on(15, -1.82, -.12, 0), 2., 'sage', 1); fill(on(15, 1.82, -.12, 0), on(17, -1.97, -.12, 0), 1.9, 'walnut', 2); fill(on(18, 1.82, -.12, 0), on(16, -2.37, -.12, 0), 2.1, 'falu', 3); fill((-29.52, -9.2), (-29.72, -8.5), 1.9, 'walnut', 4); fill(on(7, 1.97, -.2, 0), on(5, -1.82, -.2, 0), 1.9, 'walnut', 5)
    for kind, x, y in (('spruce', -20.3, -25.3), ('spruce', -18.9, -30.4), ('spruce', -16.8, -27.2), ('bare', -36.7, -28.9), ('bare', -29.75, -4.2), ('birch', -28.95, 8.25), ('birch', -17.4, -33.8), ('spruce', -15.6, -30.6), ('spruce', -16.3, -17.4), ('spruce', -15.8, -11.6), ('spruce', -15.7, -8.2), ('spruce', -15.6, -4.9), ('spruce', -15.0, 1.4), ('spruce', -14.7, 4.6)): k.spot('tree_' + kind, x, y, ground(x, y))


if __name__ == '__main__':
    for part in (bakery, cafe, right_side, left_side, river_lane, square, between): part()
    peel(k, ground); k.save()
