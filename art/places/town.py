"""The old town in winter: small painted timber houses along a cobbled lane, deep snow and a light in every window.

    python places/town.py          writes build/town.npz

The streets are the ones in island.py. The main lane is the story road from 305 to 345 meters.
town_house.py draws the houses. This file says where they stand and fills the street around them.
"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from town_house import *
from island import from_road, road, road_at

k = Kit('town')


def beside(s, side, gap=.95, turn=0):
    """Where a front stands along the main lane: x, y and the turn that makes it face the road. side: 1 right, -1 left. gap: from the edge of the road."""
    half = road[int(min(s / .5, len(road) - 1)), 3]; x, y, _, a = road_at(s, side * (half + gap)); return x, y, a - 90 * side + turn


# ---------- things in the street ----------
def tufts(P, r, n, seed=0, a='spruce', b='moss', out=None, long=.13):
    """Loose needles along a line of points: spruce garlands and wreaths."""
    q = random.Random(seed); F = Faces(); P = [Vector(p) for p in P]
    for i in range(len(P) - 1):
        d = (P[i + 1] - P[i]); L = d.length; d.normalize(); u = d.cross(Vector((0, 0, 1))); u = u.normalized() if u.length > .1 else Vector((1, 0, 0)); v = d.cross(u)
        for _ in range(max(1, round(L * n))):
            t, g = q.random(), q.uniform(0, 6.283); o = u * math.cos(g) + v * math.sin(g); p = P[i].lerp(P[i + 1], t) + o * r * .4; way = (o * q.uniform(.5, 1.) + d * q.choice((-1, 1)) * q.uniform(.4, 1.)).normalized(); s = way.cross(o).normalized() * long * .16; e = p + way * long * q.uniform(.7, 1.15)
            F.tri(tuple(p - s), tuple(p + s), tuple(e), blend(a, b, q.uniform(0, .6)) * q.uniform(.6, 1.25), tuple(o))
    return F

def swag(a, b, sag=.5, spruce=True, lamps=2, star=0, seed=0, gap=.42):
    """A garland of spruce and warm bulbs across the street. star: how wide the star in its middle is."""
    a, b = Vector(a), Vector(b); L = (b - a).length; at = lambda t: a.lerp(b, t) - Vector((0, 0, sag * 4 * t * (1 - t))); n = max(6, round(L / .45)); P = [at(i / n) for i in range(n + 1)]
    if spruce: k.tube([tuple(p) for p in P], .034, col='spruce', m='leaf', n=5, round=False); tufts(P, .06, 40, seed).draw(k, 'leaf')
    else: k.tube([tuple(p) for p in P], .009, col='char', m='metal', n=4, round=False)
    m = max(4, round(L / gap))
    for i in range(1, m): p = at(i / m); k.ball(.042, (p.x, p.y, p.z - .06), k=(1, 1, 1.25), col='lamp', n=1, glow=1, m='led')
    for i in range(lamps): p = at((i + .5) / lamps); k.lamp(p.x, p.y, p.z - .12, 5.2, p=.42, size=.05, halo=.5)
    if star:
        c = at(.5); turn = math.degrees(math.atan2(b.y - a.y, b.x - a.x))
        with k.at(c.x, c.y, c.z - star * .62, rz=turn): k.tube([(0, 0, star * .5), (0, 0, star * .62)], .008, m='metal', n=4, round=False); [paper_star(k, 0, 0, star / 2, 0, 'lamp') for _ in (0,)]
        with k.at(c.x, c.y, c.z - star * .62, rz=turn + 180): paper_star(k, 0, 0, star / 2, 0, 'lamp')
        k.lamp(c.x, c.y, c.z - star * .62, 6, p=.55, size=.12)

def fairy(points, gap=.22, sag=.05, lamps=0, size=.022, col='lamp'):
    """Small bulbs on a thin wire, along eaves and around windows."""
    for a, b in zip(points, points[1:]):
        a, b = Vector(a), Vector(b); L = (b - a).length; n = max(1, round(L / gap)); at = lambda t: a.lerp(b, t) - Vector((0, 0, sag * math.sin(math.pi * ((t * L / .9) % 1))))
        with k.small():
            for i in range(n): k.ball(size, tuple(at((i + .5) / n)), col=col, n=1, glow=1, m='led')
        for i in range(lamps): p = at((i + .5) / lamps); k.lamp(p.x, p.y, p.z, 2.6, p=.22, size=.04, halo=.25)

def wall_board(id, w, h, x, z, seed=0):
    """A photo in a wooden case on a wall, with a small snowy roof and a lamp above it."""
    F = Faces(); c = rgb('white'); d = rgb('walnut'); F.plank(x - w / 2 - .02, x + w / 2 + .02, z - .02, z + h + .02, 0, -.055, d, 0)
    for a, b, e, f in ((x - w / 2 - .10, x - w / 2 + .012, z - .10, z + h + .10), (x + w / 2 - .012, x + w / 2 + .10, z - .10, z + h + .10), (x - w / 2 - .02, x + w / 2 + .02, z + h - .012, z + h + .10), (x - w / 2 - .02, x + w / 2 + .02, z - .10, z + .012)): F.plank(a, b, e, f, 0, -.10, c, .016)
    F.plank(x - w / 2 - .16, x + w / 2 + .16, z - .15, z - .09, 0, -.15, c, .016); F.plank(x - w / 2 - .20, x + w / 2 + .20, z + h + .10, z + h + .15, 0, -.30, d, .014); F.draw(k); pillow(k, x, -.15, z + h + .148, w + .38, .30, .12, seed); pillow(k, x, -.12, z - .092, w + .2, .07, .03, seed + 1); k.panel(id, w, h, (x, -.064, z + h / 2))
    for u in (-w * .27, w * .27): k.tube([(x + u, -.02, z + h + .20), (x + u, -.30, z + h + .32), (x + u, -.44, z + h + .24)], .011, m='metal', n=5, round=False); k.lathe([(.075, z + h + .10), (.05, z + h + .20), (.018, z + h + .24)], (x + u, -.44, 0), col='char', m='metal', n=8); k.ball(.03, (x + u, -.44, z + h + .12), col='lamp', n=1, m='led', glow=1)
    k.lamp(x, -.52, z + h + .06, 3.6, p=.62, size=.07, halo=.4)

def kerb(s0, s1, side, seed=0):
    """Rough granite stones between the cobbles and the snow."""
    q = random.Random(seed); F = Faces(); s = s0
    while s < s1:
        l = q.uniform(.45, .90); a, b = s, s + l - .03; w = q.uniform(.15, .20); half = road[int(s / .5), 3]; r0 = side * (half + .10 + q.uniform(-.02, .03)); r1 = r0 + side * w; h = q.uniform(.05, .085); P = lambda s_, r: road_at(s_, r)[:2]; c = blend('granite', 'stone2', q.random()) * q.uniform(.72, .98); e = .022
        g = [P(a, r0), P(b, r0), P(b, r1), P(a, r1)]; m = (sum(p[0] for p in g) / 4, sum(p[1] for p in g) / 4); z = [ground(*p) for p in g]; low = [(*p, u - .05) for p, u in zip(g, z)]; high = [(p[0] + (m[0] - p[0]) * e * 2.2, p[1] + (m[1] - p[1]) * e * 2.2, u + h) for p, u in zip(g, z)]; F.quad(*high, c, (0, 0, 1))
        for i in range(4): j = (i + 1) % 4; F.quad(low[i], low[j], high[j], high[i], c * .8, ((g[i][0] + g[j][0]) / 2 - m[0], (g[i][1] + g[j][1]) / 2 - m[1], 0))
        s += l
    F.draw(k, 'stone')

def swept(x, y, rz, w, doors, seed=0, wide=.30, high=.26, off=.20):
    """Snow shovelled against the front of a house, open where its doors are. doors: (x, half width) in the wall's own measure."""
    a = math.radians(rz); at = lambda u, v: (x + u * math.cos(a) - v * math.sin(a), y + u * math.sin(a) + v * math.cos(a)); X = [-w / 2 + .1]
    for d, half in sorted(doors): X += [d - half, d + half]
    X.append(w / 2 - .1)
    for i in range(0, len(X), 2):
        if X[i + 1] - X[i] > .5: drift(k, [at(X[i] + (X[i + 1] - X[i]) * j / 4, -off) for j in range(5)], wide, high, seed + i, ground)

def gate(x, y, rz, w=1.4, h=1.85, col='walnut', seed=0, lamp=True, roofed=True, ajar=0):
    """A plank gate between two houses, with its own little snowy roof."""
    z = max(ground(x, y), min(ground(x + .5, y), ground(x - .5, y))); q = random.Random(seed)
    with k.at(x, y, z, rz=rz):
        F = Faces(); c = rgb(col)
        for s in (-1, 1): k.box(.15, .15, h + .35, (s * (w / 2 + .02), 0, -.1), col=col, m='wood', b=.014, seg=1, j=.05)
        n = max(5, round(w / .15)); b = (w - .14) / n
        for i in range(n): u = -w / 2 + .07 + b * i; F.plank(u + .004, u + b - .004, .05 + q.uniform(0, .03), h - .10 + .10 * math.sin(math.pi * (i + .5) / n), .02, -.02 - q.uniform(0, .008), c * q.uniform(.8, 1.15), .006, .9)
        for e in (.35, h - .45): F.plank(-w / 2 + .08, w / 2 - .08, e, e + .10, -.02, -.05, c * .85, .008)
        F.plank(-.012, .012, .05, h, -.02, -.03, c * .5, 0); F.draw(k)
        with k.small(): k.tube([(.10, -.06, h * .5 - .06), (.10, -.10, h * .5 - .03), (.10, -.10, h * .5 + .05), (.10, -.06, h * .5 + .08)], .010, m='metal', n=4, round=False); [k.box(.32, .012, .035, (s * (w / 2 - .26), -.056, e + .032), col='char', m='metal', b=0) for s in (-1, 1) for e in (.35, h - .45)]
        if roofed:
            k.box(w + .34, .16, .13, (0, 0, h + .16), col=col, m='wood', b=.014, seg=1, sub=.7)
            with k.at(0, 0, 0, rz=90): gable_roof(k, .46, h + .30, -w / 2 - .10, w / 2 + .10, 36, .12, .06, trim=col, snow=.17, hang=.07, seed=seed)
        if lamp: lantern(k, (0, -.02, h - .24), .85, 4, .5)

def little_spruce(x, y, z, h=.85, seed=0, pot='terracotta', bulbs=9):
    """A small spruce in a pot, dusted with snow, with a few warm bulbs."""
    q = random.Random(seed); F, S = Faces(), Faces(); r0 = h * .34; k.lathe([(0, 0), (.115, 0), (.155, .22), (.17, .22), (.17, .27), (0, .27)], (x, y, z), col=pot, m='stone', n=10); sheet(k, [[(x + r * math.cos(a), y + r * math.sin(a), z + e) for r, e in ((.165, .262), (.11, .31), (0, .33))] for a in (i * math.tau / 8 for i in range(9))])
    for l in range(7):
        t = l / 7; zz = z + .30 + h * t * .92; r = r0 * (1 - t) ** .85 + .03; n = 10 - l
        for i in range(n):
            a = math.tau * (i + .5 * (l % 2)) / n + q.uniform(-.15, .15); rr = r * q.uniform(.85, 1.15); w = .20 * (1 - t * .5); tip = (x + rr * math.cos(a), y + rr * math.sin(a), zz - rr * .42); up = (x, y, zz + h * .20); s = [(x + rr * .72 * math.cos(a + e), y + rr * .72 * math.sin(a + e), zz - rr * .20) for e in (-w * 1.9, w * 1.9)]; c = blend('spruce', 'moss', q.uniform(0, .35)) * q.uniform(.75, 1.2)
            F.tri(up, s[0], tip, c, (math.cos(a), math.sin(a), .6)); F.tri(up, s[1], tip, c * .85, (math.cos(a), math.sin(a), .6))
            if q.random() < .7: lift = lambda p, e=.016: (p[0], p[1], p[2] + e); m = tuple((s[0][j] + s[1][j]) / 2 for j in range(3)); S.tri(lift(tip), lift(tuple(m[j] * .4 + s[0][j] * .6 for j in range(3)), .035), lift(tuple(m[j] * .4 + s[1][j] * .6 for j in range(3)), .035), rgb('snow'), (0, 0, 1))
    F.draw(k, 'leaf'); S.draw(k, 'snow')
    for i in range(bulbs): t = (i + .5) / bulbs; a = i * 2.4; r = r0 * (1 - t) ** .85 + .01; k.ball(.024, (x + r * math.cos(a), y + r * math.sin(a), z + .30 + h * t * .85 - r * .25), col='lamp', n=1, m='led', glow=1)

def snow_lantern(x, y, r=.30, seed=0):
    """Lumilyhty: a hollow cone of snowballs with a candle inside. Children build them by the door."""
    q = random.Random(seed); z = ground(x, y) - .02; b = r * .36; ball = lambda px, py, pz, s=1.: k.lathe([(0, -b * s), (b * s * .72, -b * s * .70), (b * s, 0), (b * s * .72, b * s * .70), (0, b * s)], (px, py, pz), col='snow', m='snow', n=7, smooth=180)
    for l, n in enumerate((8, 7, 5, 3)):
        rr = r * (1 - l * .27) * .95; [ball(x + rr * math.cos(a), y + rr * math.sin(a), z + b * .8 + l * b * 1.45, q.uniform(.86, .98)) for a in (math.tau * (i + .5 * (l % 2)) / n for i in range(n))]
    ball(x, y, z + b * .8 + 4 * b * 1.32); k.lathe([(0, 0), (r * .50, 0), (r * .42, b * 2), (r * .18, b * 4.2), (0, b * 4.6)], (x, y, z + .03), col='candle', n=8, m='led', glow=.85); k.lamp(x, y, z + .20, 3.0, 'candle', .68, .05, .8)

def kicksled(x, y, rz, tip=0):
    """Potkukelkka: a chair on long steel runners that you kick along. Half of Finland went to school on one."""
    with k.at(x, y, ground(x, y) + .02, rz=rz, rx=tip):
        wood = dict(col='pine', m='wood', b=.006, seg=1)
        for s in (-1, 1):
            k.tube([(s * .17, -.74, .17), (s * .17, -.70, .06), (s * .17, -.55, .012), (s * .17, .82, .012)], .011, col='steel', m='metal', n=5, round=False, gloss=.5); k.tube([(s * .17, -.42, .012), (s * .155, -.36, .36)], .016, col='pine', m='wood', n=5, round=False)
            k.tube([(s * .17, .02, .012), (s * .16, .08, .42), (s * .16, .15, .80)], .017, col='pine', m='wood', n=5, round=False); k.tube([(s * .17, -.66, .035), (s * .155, -.38, .33)], .012, col='pine', m='wood', n=5, round=False)
        for i in range(5): k.box(.34, .075, .018, (0, -.36 + i * .088, .36), j=.06, **wood)
        for e in (.52, .62): k.box(.32, .018, .06, (0, .105 + (e - .52) * .16, e), (-10, 0, 0), j=.06, **wood)
        k.tube([(-.25, .15, .80), (.25, .15, .80)], .018, col='pine', m='wood', n=6, round=False); pillow(k, 0, -.18, .375, .32, .42, .055, 3); [k.tube([(s * .19, .15, .80), (s * .26, .15, .80)], .024, col='char', m='cloth', n=6, round=False) for s in (-1, 1)]

def sled(x, y, rz, lean=0, col='red', z=None):
    """A child's wooden sled with a rope. lean: degrees when it stands against a wall."""
    with k.at(x, y, (ground(x, y) if z is None else z) + .02, rz=rz):
        with k.at(rx=lean):
            for s in (-1, 1): k.tube([(s * .16, -.52, .20), (s * .16, -.46, .07), (s * .16, -.34, .02), (s * .16, .40, .02)], .020, col='pine', m='wood', n=5, round=False); [k.box(.03, .04, .14, (s * .16, v, .03), col='pine', m='wood', b=0) for v in (-.22, .22)]
            for i in range(4): k.box(.085, .78, .018, (-.145 + i * .097, -.04, .17), col=col, m='wood', b=.006, seg=1, j=.05)
            k.box(.40, .035, .035, (0, -.40, .15), col='pine', m='wood', b=0)
            with k.small(): k.tube([(-.16, -.50, .19), (-.10, -.66, .06), (.08, -.72, .03), (.16, -.50, .19)], .008, col='hay', m='cloth', n=4)

def skis(x, y, z, rz, h=1.55, col='red'):
    """A pair of wooden skis and poles against a wall that faces -y before turning."""
    with k.at(x, y, z, rz=rz):
        for i, (u, a) in enumerate(((-.09, 3), (.06, -2))): F = Faces(); P = [(0, 0, .02), (0, -.004, h * .5), (0, -.004, h * .86), (0, -.05, h * .97), (0, -.11, h)]; c = rgb(col if i == 0 else 'pine'); [F.quad((-w0, p[1] - .12 * (1 - p[2] / h), p[2]), (w0, p[1] - .12 * (1 - p[2] / h), p[2]), (w1, r[1] - .12 * (1 - r[2] / h), r[2]), (-w1, r[1] - .12 * (1 - r[2] / h), r[2]), rgb(col), (0, -1, 0)) for p, r, w0, w1 in ((P[0], P[1], .035, .035), (P[1], P[2], .035, .035), (P[2], P[3], .035, .030), (P[3], P[4], .030, .006))]; k.stack.append(k.stack[-1] @ Matrix.Translation((u, 0, 0)) @ Matrix.Rotation(math.radians(a), 4, 'Y')); F.draw(k); k.stack.pop()
        for u, a in ((.17, .05), (.22, .10)): k.tube([(u, -.16, 0), (u + a, -.02, h * .74)], .008, col='steel', m='metal', n=4, round=False); k.cyl(.035, .008, (u + a * .12, -.145, .10), col='char', n=8, b=0)

def shovel(x, y, z, rz, col='signal', broom=False):
    """A snow shovel or a twig broom, left against the wall."""
    with k.at(x, y, z, rz=rz):
        k.tube([(0, -.24, .06), (.05, -.02, 1.12)], .014, col='pine', m='wood', n=5, round=False)
        if broom: k.lathe([(.075, 0), (.06, .16), (.022, .34), (0, .36)], (0, -.27, -.02), (-10, 2, 0), col='walnut', m='leaf', n=7)
        else: k.mesh([(-.16, -.36, .02), (.16, -.36, .02), (.15, -.22, .30), (-.15, -.22, .30)], [(0, 1, 2, 3)], col=col, m='metal', mods=[thicken(.012)]); k.box(.12, .03, .03, (.05, -.02, 1.10), col='pine', m='wood', b=0)

def firewood(x, y, z, rz, w=1.3, h=.85, deep=.36, seed=0):
    """Split birch, stacked to dry."""
    q = random.Random(seed); F = Faces(); r = .062; rows = int(h / (r * 1.78))
    with k.at(x, y, z, rz=rz):
        for j in range(rows):
            n = int(w / (2 * r)) - j % 2
            for i in range(n):
                u = -w / 2 + r + (j % 2) * r + i * 2 * r + q.uniform(-.008, .008); v = r + j * r * 1.78; s = r * q.uniform(.82, 1.04); a0 = q.uniform(0, 6); out = -deep / 2 - q.uniform(0, .05); c = blend('pine', 'cream', q.uniform(0, .5)) * q.uniform(.7, 1.05); bark = blend('white', 'bark', q.uniform(.1, .7)); m = 6 if q.random() < .5 else 3; P = [(u + s * math.cos(a0 + e * math.tau / m), v + s * math.sin(a0 + e * math.tau / m)) for e in range(m)]
                for e in range(m): p, g = P[e], P[(e + 1) % m]; F.tri((u, out, v), (p[0], out, p[1]), (g[0], out, g[1]), c, (0, -1, 0)); F.quad((p[0], out, p[1]), (g[0], out, g[1]), (g[0], out + .12, g[1]), (p[0], out + .12, p[1]), bark, (p[0] + g[0] - 2 * u, 0, p[1] + g[1] - 2 * v))
        F.quad((-w / 2, -deep / 2 + .04, 0), (w / 2, -deep / 2 + .04, 0), (w / 2, -deep / 2 + .04, h), (-w / 2, -deep / 2 + .04, h), rgb('bark', .25), (0, -1, 0))
        for s in (-1, 1): F.quad((s * w / 2, -deep / 2, 0), (s * w / 2, deep / 2, 0), (s * w / 2, deep / 2, h * .94), (s * w / 2, -deep / 2, h * .94), rgb('bark', .6), (s, 0, 0))
        F.draw(k); pillow(k, 0, 0, h - .03, w + .06, deep + .10, .12, seed)

def cat(x, y, z, rz, col='#3a3638', chest='white', s=1):
    """A cat that sits and watches the street."""
    with k.at(x, y, z, rz=rz, k=s):
        fur = dict(col=col, m='cloth'); k.lathe([(0, 0), (.085, .005), (.095, .05), (.082, .12), (.058, .19), (.045, .225), (0, .235)], (0, .02, 0), n=9, smooth=80, **fur); k.ball(.058, (0, -.015, .265), k=(1.05, .95, .9), n=2, **fur); k.ball(.045, (0, -.045, .13), k=(.8, .7, 1.5), n=1, col=chest, m='cloth')
        for u in (-1, 1): k.cyl(.022, .042, (u * .034, -.008, .300), (0, u * 14, 0), r2=.002, n=4, b=0, **fur); k.cyl(.018, .12, (u * .032, -.062, 0), n=6, b=0, **fur); k.ball(.009, (u * .021, -.068, .272), col='gold', n=1, m='led', glow=.5)
        k.tube([(.05, .08, .02), (.12, .06, .02), (.13, -.03, .022), (.08, -.09, .02)], .018, n=5, **fur)

def table(x, y, r=.30, seed=0):
    """A small cafe table with a candle lantern on it."""
    z = ground(x, y); k.cyl(.17, .03, (x, y, z), col='char', m='metal', n=10, b=0); k.cyl(.022, .66, (x, y, z), col='char', m='metal', n=6, b=0); k.cyl(r, .03, (x, y, z + .66), col='walnut', m='wood', n=16, b=.008, seg=1)
    sheet(k, [[(x + p * r * math.cos(a), y + p * r * math.sin(a), z + .69 + e) for p, e in ((.98, 0), (.92, .035), (.62, .05), (.40, .02), (0, .0))] for a in (i * math.tau / 12 for i in range(13))]); lantern(k, (x, y, z + .69), .8, 3.2, .5)

def stool(x, y, rz=0, col='sage', fur=True):
    """A folding chair with a sheepskin on it."""
    with k.at(x, y, ground(x, y), rz=rz):
        for s in (-1, 1): k.tube([(s * .17, -.18, 0), (s * .17, .16, .42)], .013, m='metal', n=4, round=False); k.tube([(s * .17, .18, 0), (s * .17, -.16, .42), (s * .17, .20, .44), (s * .17, .27, .84)], .013, m='metal', n=4, round=False)
        for i in range(4): k.box(.36, .075, .016, (0, -.14 + i * .092, .42), col=col, m='wood', b=0, j=.05)
        for e in (.62, .74): k.box(.36, .014, .07, (0, .235 + (e - .62) * .16, e), (-10, 0, 0), col, m='wood', b=0, j=.05)
        if fur: sheet(k, [[(u * .19, v, e) for v, e in ((-.21, .36), (-.19, .455), (0, .462), (.17, .47), (.215, .60), (.25, .80), (.285, .80), (.29, .60))] for u in (-1, -.55, 0, .55, 1)], 'cream', 'cloth', (0, -.4, 1), vary=.05)

def menu_board(x, y, rz, words=('GLÖGI',)):
    """A folding board with today's hot drink chalked on it."""
    with k.at(x, y, ground(x, y), rz=rz):
        for s in (-1, 1):
            with k.at(rz=0 if s < 0 else 180), k.at(0, -.17, 0, rx=-11): k.box(.50, .03, .82, (0, 0, .03), col='oak', m='wood', b=.008, seg=1); k.box(.42, .012, .66, (0, -.014, .13), col='#26302b', b=0, m='plain'); s < 0 and [k.text(t, .115, .006, (0, -.023, .62 - i * .17), col='white', font='cond') for i, t in enumerate(words)]; s < 0 and k.box(.24, .006, .010, (0, -.022, .40), col='white', b=0); s < 0 and k.lathe([(.05, .20), (.055, .30), (.05, .30), (.045, .22)], (0, -.03, 0), col='white', n=6)
        pillow(k, 0, 0, .83, .50, .12, .06)

def parcel_locker(x, y, z, rz, n=5, rows=6):
    """Parcels wait here until you come home. The only new thing in the lane, and it hums."""
    w, h, d = .30 * n, 1.62, .42
    with k.at(x, y, z, rz=rz):
        k.box(w + .06, d, h + .10, (0, 0, 0), col='char', m='metal', b=.018, seg=1, gloss=.2, sub=.6); F, G = Faces(), Faces(); q = random.Random(5); y0 = -d / 2
        for i in range(n):
            e = .08
            while e < h - .05:
                if i == n // 2 and .80 < e + .05 < 1.40: e = 1.40; continue
                r = q.choice((.24, .24, .32, .46)); r = h - e if h - e - r < .20 else r; r = min(r, .80 - e) if i == n // 2 and e < .80 else r
                if r > .1: F.plank(-w / 2 + .30 * i + .012, -w / 2 + .30 * (i + 1) - .012, e + .010, e + r - .010, y0, y0 - .016, rgb('orange', q.uniform(.86, 1.)) if q.random() < .3 else blend('cream', 'stone', .25) * q.uniform(.9, 1.), .006, 9); G.plank(-w / 2 + .30 * (i + 1) - .055, -w / 2 + .30 * (i + 1) - .035, e + r / 2 - .03, e + r / 2 + .03, y0 - .016, y0 - .024, rgb('char'), 0, 9)
                e += r
        F.draw(k, 'metal', gloss=.2); G.draw(k, 'metal'); u = -w / 2 + .30 * (n // 2) + .15; k.box(.24, .03, .40, (u, y0, .92), (-8, 0, 0), 'black', b=.01, seg=1, m='metal'); k.box(.19, .006, .15, (u, y0 - .032, 1.12), (-8, 0, 0), 'signal', b=0, m='led', glow=.75); k.lamp(u, y0 - .25, 1.15, 2., 'signal', .22, .06, .3)
        led(k, [(-w / 2, y0 - .02, h + .075), (w / 2, y0 - .02, h + .075)], r=.012, p=.20, reach=2.4, every=1.5, halo=.2); pillow(k, 0, 0, h + .098, w + .10, d + .06, .17, 6)

def weather_station(x, y, z):
    """A mast with cups that turn in the wind (node `cups`), a vane and a small light that says it is measuring."""
    k.tube([(x, y, z - .5), (x, y, z + 1.05)], .018, col='silver', m='metal', n=6, round=False); k.tube([(x - .30, y, z + .92), (x + .30, y, z + .92)], .011, col='silver', m='metal', n=5, round=False); k.lathe([(0, 0), (.07, 0), (.075, .02), (.045, .035), (.075, .05), (.045, .065), (.075, .08), (.045, .095), (.07, .11), (0, .125)], (x, y, z + .45), col='white', m='plaster', n=9); k.box(.13, .07, .17, (x + .02, y - .05, z + .16), col='white', m='metal', b=.012, seg=1); k.ball(.012, (x + .05, y - .09, z + .28), col='signal', n=1, m='led', glow=1); k.lamp(x + .05, y - .14, z + .28, 1.4, 'signal', .10, .03, .5)
    k.mesh([(x + .30, y, z + .93), (x + .18, y, z + 1.02), (x + .44, y, z + 1.00), (x + .46, y, z + 1.08), (x + .33, y, z + 1.03)], [(0, 1, 4), (0, 4, 2), (4, 3, 2)], col='char', m='metal', mods=[thicken(.008)])
    with k.node('cups', (x - .30, y, z + .98)):
        k.cyl(.016, .07, (0, 0, -.05), col='silver', m='metal', n=6, b=0)
        for a in (0, 120, 240):
            with k.at(rz=a): k.tube([(0, 0, 0), (.12, 0, 0)], .006, col='silver', m='metal', n=4, round=False); k.lathe([(0, -.02), (.028, -.012), (.036, .014), (.030, .014), (0, -.012)], (.135, 0, 0), (90, 0, 0), col='char', m='metal', n=7)

def roof_ladder(x, y0, z0, y1, z1, w=.26):
    """The ladder a chimney sweep needs. Most of it is under the snow."""
    for s in (-1, 1): k.tube([(x + s * w / 2, y0, z0), (x + s * w / 2, y1, z1)], .017, col='char', m='metal', n=4, round=False)
    n = max(3, round(math.hypot(y1 - y0, z1 - z0) / .24))
    for i in range(1, n): t = i / n; k.tube([(x - w / 2, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t), (x + w / 2, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t)], .011, col='char', m='metal', n=4, round=False)


# ---------- shop signs ----------
def arm(x, z, reach=.72):
    """A forged bracket that sticks out from the wall. What hangs from it is drawn inside `with`, as seen by people who walk along the street."""
    k.tube([(x, 0, z), (x, -reach, z)], .014, m='metal', n=5, round=False); k.tube([(x, -.01, z - .34), (x, -.10, z - .16), (x, -.30, z - .07), (x, -reach * .72, z - .012)], .010, m='metal', n=4, round=False); k.box(.045, .02, .46, (x, -.01, z - .38), col='char', m='metal', b=0); k.tube([(x, -reach - .02, z), (x, -reach - .07, z + .04), (x, -reach - .03, z + .08), (x, -reach + .02, z + .05)], .010, m='metal', n=4, round=False)
    return k.at(x, -reach * .60, z, rz=90)

def both(shape, y, col, m='metal', gloss=.4, rim=None):
    """A flat sign cut from iron, painted on both sides."""
    F = Faces(); F.cutout(shape, 0, -y, rgb(col)); F.cutout(shape, 0, y, rgb(col)); F.draw(k, m, gloss=gloss)

def chains(w, z): [k.tube([(s * w, 0, 0), (s * w, 0, z)], .006, m='metal', n=4, round=False) for s in (-1, 1)]

def pretzel(s=1., col='gold'):
    P = [(.21, .02, -.17), (.12, .02, -.07), (.02, .025, .02), (-.08, .02, .11), (-.19, .0, .145), (-.285, .0, .09), (-.315, .0, -.02), (-.27, .0, -.14), (-.16, .0, -.235), (0, .0, -.27), (.16, .0, -.235), (.27, .0, -.14), (.315, .0, -.02), (.285, .0, .09), (.19, .0, .145), (.08, -.02, .11), (-.02, -.025, .02), (-.12, -.02, -.07), (-.21, -.02, -.17)]
    R = [.026, .030, .032, .036, .042, .046, .050, .056, .064, .068, .064, .056, .050, .046, .042, .036, .032, .030, .026]; k.tube([(x * s, y * s, z * s - .33 * s) for x, y, z in P], [r * s for r in R], col=col, m='metal', n=7, round=False, gloss=.65); chains(.17 * s, -.20 * s)

def key(col='gold'):
    k.tube([(.10 * math.cos(a), 0, -.20 + .10 * math.sin(a)) for a in (i * math.tau / 10 for i in range(10))], .020, col=col, m='metal', n=5, round=False, closed=True, gloss=.6); k.tube([(0, 0, -.30), (0, 0, -.72)], .019, col=col, m='metal', n=6, round=False, gloss=.6); k.box(.13, .03, .06, (.07, 0, -.71), col=col, m='metal', b=.006, seg=1, gloss=.6); k.box(.09, .03, .05, (.05, 0, -.61), col=col, m='metal', b=.006, seg=1, gloss=.6); k.tube([(0, 0, 0), (0, 0, -.10)], .006, m='metal', n=4, round=False)

def boot(col='walnut'): both([(-.10, -.10), (-.115, -.34), (-.13, -.44), (-.13, -.52), (.0, -.52), (.03, -.505), (.19, -.52), (.215, -.46), (.17, -.40), (.07, -.365), (.045, -.28), (.055, -.10)], .035, col, 'metal', .3); both([(-.115, -.08), (-.115, -.13), (.07, -.13), (.07, -.08)], .045, 'cream', 'cloth', 0); chains(.07, -.09)

def cup(col='white'):
    k.lathe([(0, -.52), (.075, -.52), (.09, -.50), (.13, -.42), (.155, -.29), (.158, -.27), (.142, -.27), (.12, -.38), (0, -.44)], col=col, m='plaster', n=12, gloss=.5); k.lathe([(0, -.55), (.15, -.545), (.20, -.52), (.195, -.51), (.14, -.53), (0, -.535)], col=col, m='plaster', n=12, gloss=.5); k.tube([(.14, 0, -.31), (.21, 0, -.31), (.225, 0, -.38), (.16, 0, -.44), (.11, 0, -.44)], .014, col=col, m='plaster', n=5, round=False)
    for u, h in ((-.05, .16), (.04, .20)): k.tube([(u, 0, -.27), (u + .025, 0, -.27 + h * .33), (u - .02, 0, -.27 + h * .66), (u + .015, 0, -.27 + h)], .008, col='silver', m='metal', n=4, round=False)
    chains(.155, -.28)


# ---------- what shop windows show ----------
def bread(w, deep):
    q = random.Random(2); F = Faces()
    for x, e, d in ((-w * .30, .0, .20), (w * .02, .0, .20), (w * .33, .0, .20), (-w * .14, .16, .32), (w * .20, .16, .32)):
        F.plank(x - .19, x + .19, e, e + .05, d + .09, d - .09, blend('oak', 'walnut', .3), .01, 9)
        for i in range(5): u = x - .14 + i * .07; t = i % 5; k.ball(.055, (u, d + q.uniform(-.03, .03), e + .075), k=(1.25, .8, .72) if e else (.8, 1.35, .75), rot=(0, 0, q.uniform(-30, 30)), col=('plank', '#b0713a', '#8a5227')[(i + int(e * 10)) % 3], n=1, m='cloth')
    F.draw(k)
    with k.at(w * .38, .24, .16): k.box(.17, .13, .12, col='#8a5227', b=0); k.slab([(-.11, .12), (.11, .12), (0, .235)], .17, col='#7a4520', b=0); [k.box(.225 * .74, .19, .012, (s * .058, 0, .175), (0, s * 46, 0), 'white', b=0, mid=True) for s in (-1, 1)]
    for x in (-.55, 0, .5): k.tube([(x * w * .7, .26, .62), (x * w * .7, .26, .90)], .004, m='metal', n=3, round=False); paper_star(k, x * w * .7, .56, .075, .26, 'red' if x else 'lamp')

def books(w, deep):
    q = random.Random(4); x = -w / 2 + .10; F = Faces()
    while x < w / 2 - .10:
        t = q.uniform(.03, .055); h = q.uniform(.20, .30); a = q.random(); c = rgb(q.choice(('teal', 'falu', 'navy', 'ochre', 'cream', 'sage', 'plum', 'mustard')), q.uniform(.7, 1.1))
        if a < .78: F.plank(x, x + t, 0, h, .34, .20, c, .004, 9)
        else: [F.plank(x, x + .24, i * .042, i * .042 + .038, .34, .16, rgb(q.choice(('teal', 'falu', 'navy', 'ochre', 'cream', 'sage')), .9), .004, 9) for i in range(q.randint(2, 5))]; t = .25
        x += t + .005
    for x, c in ((-w * .26, 'falu'), (w * .05, 'teal'), (w * .30, 'mustard')): F.plank(x - .08, x + .08, 0, .23, .14, .12, rgb(c), .006, 9); F.plank(x - .05, x + .05, .13, .18, .12, .116, rgb('cream'), 0, 9)
    F.draw(k, 'cloth'); k.ball(.10, (w * .36, .24, .46), col='duck', n=2, m='plaster', gloss=.3); k.cyl(.05, .06, (w * .36, .24, .30), col='walnut', n=8, b=0, m='wood')

def cakes(w, deep):
    for i, x in enumerate((-w * .32, 0, w * .32)): k.lathe([(0, 0), (.09, 0), (.015, .02), (.015, .12 + i % 2 * .08), (.15, .13 + i % 2 * .08), (.15, .145 + i % 2 * .08), (0, .145 + i % 2 * .08)], (x, .22, 0), col='white', m='plaster', n=12, gloss=.4); z = .145 + i % 2 * .08; k.cyl(.11, .09, (x, .22, z), col=('#8a5227', 'cream', 'rose')[i], n=12, b=.015, seg=1, m='cloth'); k.lathe([(0, .092), (.112, .09), (.115, .075)], (x, .22, z), col=('white', 'falu', 'white')[i], n=12, m='snow')
    for x in (-w * .16, w * .17): k.cyl(.035, .06, (x, .14, 0), col='white', n=8, b=0, m='plaster', gloss=.5); k.cyl(.065, .008, (x, .14, 0), col='white', n=8, b=0, m='plaster')

def yarn(w, deep):
    q = random.Random(6); C = ('red', 'cream', 'teal', 'mustard', 'duck', 'rose', 'sage')
    for i in range(8): u = -w * .40 + w * .80 * i / 7; k.ball(.085, (u, .20 + .05 * (i % 2), .08), k=(1, 1, .92), rot=(0, 0, 40 * i), col=C[i % 7], n=2, m='cloth')
    for i in range(3): k.ball(.085, (-w * .28 + i * w * .13, .24, .215), k=(1, 1, .92), col=C[(i * 3 + 1) % 7], n=2, m='cloth')
    with k.at(w * .27, .28, .16):                      # a sweater on a stand
        F = Faces(); F.cutout([(-.17, 0), (.17, 0), (.17, .30), (.30, .10), (.35, .16), (.20, .47), (.07, .50), (-.07, .50), (-.20, .47), (-.35, .16), (-.30, .10), (-.17, .30)], .03, -.03, rgb('red')); [F.plank(-.17, .17, z, z + .025, -.03, -.036, rgb('white'), 0) for z in (.26, .33)]; [F.plank(x - .012, x + .012, .285, .33, -.03, -.036, rgb('white'), 0) for x in (-.12, -.06, 0, .06, .12)]; F.draw(k, 'cloth')

def ball_of_wool(col='red'):
    k.ball(.17, (0, 0, -.34), col=col, n=2, m='cloth')
    for a in (0, 50, 105): k.tube([(.172 * math.cos(t) * math.cos(math.radians(a)), .172 * math.cos(t) * math.sin(math.radians(a)), -.34 + .172 * math.sin(t)) for t in (i * math.tau / 12 for i in range(12))], .009, col='cream', m='cloth', n=4, round=False, closed=True)
    for s in (-1, 1): k.tube([(s * .24, 0, -.58), (-s * .20, 0, -.13)], .010, col='gold', m='metal', n=5, round=False, gloss=.5); k.ball(.024, (-s * .205, 0, -.125), col='gold', n=1, m='metal', gloss=.5)
    chains(.20, -.13)

def open_book():
    for s in (-1, 1): both([(0, -.18), (s * .10, -.145), (s * .25, -.165), (s * .25, -.50), (s * .10, -.48), (0, -.515)][::s], .018, 'cream', 'cloth', 0); both([(0, -.15), (s * .27, -.145), (s * .27, -.53), (0, -.55)][::s], .010, 'falu', 'metal', .3)
    F = Faces(); [F.plank(s * .065 + (0 if s > 0 else -.15), s * .065 + (.15 if s > 0 else 0), z, z + .010, y * .018, y * .021, rgb('char'), 0) for s in (-1, 1) for z in (-.24, -.29, -.34, -.39) for y in (-1, 1)]; F.draw(k); chains(.16, -.15)


# ---------- small things on walls ----------
def mailbox(x, z=1.0, col='red'):
    """A letter box by the door."""
    k.box(.27, .13, .34, (x, -.105, z), col=col, m='metal', b=.02, seg=1, gloss=.35); k.box(.17, .012, .025, (x, -.172, z + .25), col='char', b=0); pillow(k, x, -.11, z + .338, .30, .16, .06)

DIGITS = {'0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'gfabcd'}
STROKES = dict(a=((0, 2), (1, 2)), b=((1, 2), (1, 1)), c=((1, 1), (1, 0)), d=((0, 0), (1, 0)), e=((0, 0), (0, 1)), f=((0, 1), (0, 2)), g=((0, 1), (1, 1)))

def number(n, x, z):
    """An enamel house number: white strokes on a blue plate."""
    F, W = Faces(), Faces(); F.plank(x - .09, x + .09, z, z + .14, -.045, -.065, rgb('navy'), .008); word = str(n); u = x - .034 * len(word) + .012
    for i, ch in enumerate(word):
        for (a, b), (c, d) in (STROKES[e] for e in DIGITS[ch]): x0, x1 = sorted((u + i * .068 + a * .040, u + i * .068 + c * .040)); z0, z1 = sorted((z + .030 + b * .040, z + .030 + d * .040)); W.quad((x0 - .006, -.0665, z0 - .006), (x1 + .006, -.0665, z0 - .006), (x1 + .006, -.0665, z1 + .006), (x0 - .006, -.0665, z1 + .006), rgb('white'), (0, -1, 0))
    F.draw(k, 'metal', gloss=.5); W.draw(k, 'plain')

def bunting(x0, x1, z, y=-.16, gap=.24, lamps=0): fairy([k.point(x0 + (x1 - x0) * i / 4, y, z) for i in range(5)], gap, .03, lamps)

def garland_over(x, w, z, y=-.10):
    """Spruce along the top of a shop window or a door, with a few bulbs in it."""
    n = max(4, round(w / .3)); P = [(x - w / 2 + w * i / n, y, z + .035 * math.sin(i * 1.9)) for i in range(n + 1)]; P = [(P[0][0] - .02, y, z - .34)] + P + [(P[-1][0] + .02, y, z - .34)]; tufts(P, .05, 46, 3, long=.12).draw(k, 'leaf')
    with k.small(): [k.ball(.024, (x - w / 2 + w * (i + .5) / (2 * n), y - .07, z - .02 + .03 * math.sin(i * 2.3)), col='lamp', n=1, m='led', glow=1) for i in range(2 * n)]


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

def candle(at, u, v, z, s=.9, r=3.4, p=.5): x, y = at(u, v); lantern(k, (x, y, z), s, r, p)

def fill(a, b, h=1.9, col='walnut', seed=0):
    """Boards that close the narrow gap between two houses."""
    a, b = Vector((*a, 0)), Vector((*b, 0)); L = (b - a).length; q = random.Random(seed); m = (a + b) / 2; z = ground(m.x, m.y)
    with k.at(m.x, m.y, z, rz=math.degrees(math.atan2(b.y - a.y, b.x - a.x))):
        F = Faces(); n = max(2, round(L / .14))
        for i in range(n): F.plank(-L / 2 + L * i / n + .004, -L / 2 + L * (i + 1) / n - .004, -.35, h + q.uniform(-.04, .04), .03, -.01 - q.uniform(0, .01), rgb(col) * q.uniform(.75, 1.15), .006, 1.2)
        F.draw(k); pillow(k, 0, .01, h - .01, L + .02, .16, .13, seed)

def bakery():
    """It closes the view when you come from the square, and smells of cardamom."""
    x, y, rz = -21.9, -13.2, -92; z = 4.0; at = front(x, y, rz)
    def signs():
        with arm(-.71, 3.42, .86): pretzel()
        wall_lamp(k, -.55, 2.02, r=5, p=.8); garland_over(.86, 2.3, 2.28, -.20); bunting(-2.4, 2.4, 4.70, -.28, .22, 2); number(12, -.62, 1.35)
        with k.at(2.4, 2.25, 0, rz=90): firewood_shelter(.75, 1.55)
    home(12, x, y, z, rz, w=4.8, d=4.5, h=4.75, ridge='across', pitch=46, paint='mint', clad=[(0, 2.55, 'lap'), (2.55, 4.75, 'lap'), (4.75, 99, 'batten')], side_clad=[(0, 2.55, 'lap'), (2.55, 99, 'lap')],
          front=[entry(-1.42, col='falu', wreath=True, room='shop', stairs=dict(rail=-1)), shop(.86, w=1.95, trim='teal', name='LEIPOMO', show=bread), win(-1.42, 3.0, .78, 1.22, head='crown', deco='star'), win(0, 3.0, .78, 1.22, head='crown', deco='bow'), win(1.42, 3.0, .78, 1.22, head='crown', deco='star'), win(0, 5.25, .80, 1.05, head='gable', deco='star')],
          right=[win(-1.3), win(-1.1, 3.0), win(.9, 3.0)], rich='front right', chimneys=[(-1.0, 2.9, .75)], lean=.006, sag=.05, seed=11, extra=signs)
    gx, gy = at(-2.55, .62); little_spruce(gx, gy, ground(gx, gy), .95, 1); gx, gy = at(-.12, .50); little_spruce(gx, gy, ground(gx, gy), .72, 2); gx, gy = at(2.05, .50); little_spruce(gx, gy, ground(gx, gy), .85, 3)
    candle(at, -.78, .42, z - .02 - .165); sx, sy = at(1.55, 1.05); snow_lantern(sx, sy, .30, 1); swept(x, y, rz, 4.8, [(-1.42, 1.0)], 3); standing(at, .45, 1.12, kicksled, turn=rz + 74)

def firewood_shelter(x, w):
    """A lean-to roof on two posts, with split birch under it."""
    g = ground(*k.point(x, -.3)[:2]) - k.point(x, 0)[2]; firewood(x, -.26, g, 0, w - .16, 1.05, .40)
    for s in (-1, 1): k.box(.07, .07, 1.62, (x + s * (w / 2 - .02), -.52, g - .1), col='walnut', m='wood', b=.008, seg=1)
    F = Faces(); c = rgb('walnut'); a, b = (g + 1.78, 0), (g + 1.46, -.66); F.quad((x - w / 2 - .1, a[1], a[0]), (x + w / 2 + .1, a[1], a[0]), (x + w / 2 + .1, b[1], b[0]), (x - w / 2 - .1, b[1], b[0]), c, (0, 0, 1)); F.quad((x - w / 2 - .1, a[1], a[0] - .05), (x + w / 2 + .1, a[1], a[0] - .05), (x + w / 2 + .1, b[1], b[0] - .05), (x - w / 2 - .1, b[1], b[0] - .05), c * .7, (0, 0, -1)); F.plank(x - w / 2 - .1, x + w / 2 + .1, b[0] - .07, b[0] + .02, b[1] + .02, b[1] - .02, c * 1.1, .006); F.draw(k)
    n = 6; sheet(k, [[(x - w / 2 - .12 + (w + .24) * i / n, y, zz + t * (.8 + .3 * math.sin(i * 1.7)) * (0 if i in (0, n) else 1)) for y, zz, t in ((-.70, b[0] - .02, 0), (-.72, b[0] + .02, .07), (-.62, b[0] + .06, .15), (-.33, g + 1.62, .17), (-.02, a[0], .15))] for i in range(n + 1)])

def fire_basket(x, y):
    """Birch logs burning in an iron basket, to warm your hands at."""
    z = ground(x, y); q = random.Random(8)
    for i in range(10): a = i * math.tau / 10; k.tube([(x + .13 * math.cos(a), y + .13 * math.sin(a), z + .22), (x + .19 * math.cos(a), y + .19 * math.sin(a), z + .60)], .009, m='metal', n=4, round=False)
    for r, e in ((.135, .23), (.165, .42), (.19, .59)): k.tube([(x + r * math.cos(a), y + r * math.sin(a), z + e) for a in (i * math.tau / 12 for i in range(12))], .010, m='metal', n=4, round=False, closed=True)
    for a in (0, 2.1, 4.2): k.tube([(x + .12 * math.cos(a), y + .12 * math.sin(a), z + .24), (x + .20 * math.cos(a), y + .20 * math.sin(a), z)], .012, m='metal', n=4, round=False)
    for i in range(5): a = q.uniform(0, 6.3); k.cyl(.034, .34, (x - .10 * math.cos(a), y - .10 * math.sin(a), z + .25 + i * .03), (0, q.uniform(24, 44), math.degrees(a)), col='bark' if i % 2 else 'pine', m='wood', n=6, b=0)
    for i in range(7): a = i * 2.4; r = .02 + .010 * i; h = .30 - .022 * i; k.lathe([(0, 0), (.045, .05), (.035, h * .5), (0, h)], (x + r * math.cos(a), y + r * math.sin(a), z + .42), col=('lamp', 'orange', 'candle')[i % 3], n=5, m='led', glow=1)
    k.lamp(x, y, z + .72, 6.2, 'candle', 1.15, .10, .8); k.solid(x, y, .45, h=.7)

def cafe():
    """The corner between the two lanes, with its door cut across the corner."""
    x, y, z = -31.65, -13.2, 3.52; P = [(-2.15, 0), (1.22, 0), (2.15, .93), (2.15, 4.1), (-2.15, 4.1)]
    sides = [[shop(0, w=1.95, trim='falu2', name='KAHVILA', show=cakes), win(-.95, 3.0, .76, 1.2, head='gable', deco='bow'), win(.60, 3.0, .76, 1.2, head='gable', deco='star')],
             [entry(0, w=.92, leaves=2, col='falu2', wreath=False, room='shop', hood='cap'), win(0, 3.0, .66, 1.2, head='gable', deco='star')],
             [win(-.62, .72, 1.0, 1.28, nx=3, room='shop', deco='star'), win(.72, .72, 1.0, 1.28, nx=3, room='shop', deco='bow'), win(-.62, 3.0, .76, 1.2, head='gable', deco='star'), win(.72, 3.0, .76, 1.2, head='gable', deco='bow')],
             None, [win(-1.2, far=True), win(0, far=True), win(1.2, far=True), win(-1.2, 3.0, far=True), win(0, 3.0, far=True), win(1.2, 3.0, far=True)]]
    dormers = [dict(at=(-.45, 0), turn=0, w=1.15, h=1.0, z=4.62, y=.10, head='plain', deco='star'), dict(at=(2.15, 2.55), turn=90, w=1.15, h=1.0, z=4.62, y=.10, head='plain', deco='star')]
    corner_house(k, x, y, z, P, 4.52, sides, 'ochre', clad=[(0, 2.55, 'lap'), (2.55, 99, 'lap')], dormers=dormers, chimneys=[(-.9, 2.5, .55)], sag=.03, seed=51, solids=[(-.45, 2.0, 3.5, 4.5), (1.2, 2.5, 2.1, 3.2)])
    with k.at(x + 2.15, y + 2.5, z, rz=90):
        with arm(-1.42, 3.05, .80): cup()
        wall_lamp(k, .05, 2.05, r=5, p=.75); bunting(-1.6, 1.6, 4.46, -.26, .22, 1)
    with k.at(x, y, z): wall_lamp(k, -1.42, 2.05, r=5, p=.75); bunting(-2.1, 1.25, 4.46, -.26, .22, 1); garland_over(0, 2.3, 2.28, -.20)
    candle(front(x + 1.68, y + .46, 45), .72, .30, ground(x + 2.4, y + .2) + .02, .95)
    # the terrace: two tables, sheepskins, a fire
    for tx, ty, seed in ((-28.75, -11.3, 1), (-28.35, -9.75, 2)): table(tx, ty, .31, seed)
    for cx, cy, turn in ((-28.95, -10.72, 4), (-28.68, -11.95, 172), (-27.90, -9.32, -48), (-28.95, -9.42, 58)): stool(cx, cy, turn, 'sage' if turn > 0 else 'falu')
    fire_basket(-27.95, -10.70); menu_board(-29.12, -13.02, 24, ('GLÖGI', 'PULLA')); [little_spruce(u, v, ground(u, v), h, i + 5) for i, (u, v, h) in enumerate(((-29.15, -12.55, .8), (-32.9, -13.55, .85), (-30.72, -13.62, .75)))]

def right_side():
    """Two storeys and pointed gables, their backs against the rock."""
    x, y, rz = beside(320.7, 1); z = 4.62; at = front(x, y, rz)
    def details(): wall_lamp(k, -.30, 2.0, r=4.6, p=.7); number(14, -.36, 1.3); downpipe(k, 1.72, 0, -.45, 4.4); mailbox(-.36, .78, 'red')
    home(14, x, y, z, rz, w=3.6, d=3.9, h=4.45, pitch=45, paint='rose', clad=[(0, 2.45, 'lap'), (2.45, 99, 'batten')], front=[entry(-1.0, w=.96, leaves=1, col='white', hood='gable', stairs=dict(rail=-1)), win(.28, w=.72, deco='bow'), win(1.22, w=.72), win(-1.15, 2.88), win(.02, 2.88, deco='star'), win(1.18, 2.88)],
          right=[win(-1.0), win(.8, 2.88)], rich='front right', dormers=[dict(x=0, w=1.35, h=1.1, z=4.5, y=.02, head='plain', deco='star')], chimneys=[(1.0, 2.3, .6)], lean=-.008, tilt=.006, sag=.05, seed=12, extra=details)
    swept(x, y, rz, 3.6, [(-1.0, .85)], 7); sx, sy = at(.75, .40); shovel(*at(.02, .06), ground(*at(.02, .2)), rz); candle(at, -.42, .55, ground(*at(-.42, .55)) + .02)

    x, y, rz = beside(326.3, 1); z = 5.62; at = front(x, y, rz)
    def details():
        with arm(-.52, 3.0, .74): open_book()
        wall_lamp(k, -.50, 2.0, r=4.6, p=.7); garland_over(.80, 2.15, 2.28, -.20); cat(1.35, .30, .53, 15, '#2f2b2e')
    home(16, x, y, z, rz, w=4.7, d=3.9, h=3.3, ridge='across', pitch=50, paint='falu', clad=[(0, 2.6, 'lap'), (2.6, 99, 'batten')], front=[entry(-1.45, col='char', stairs=dict(rail=-1)), shop(.80, w=1.80, trim='white', name='KIRJAT', letters='char', show=books), win(-.72, 3.28, .74, 1.12, deco='star'), win(.72, 3.28, .74, 1.12, deco='bow')],
          right=[win(-.9), win(.9)], rich='front right', chimneys=[(.9, 2.6, .55)], lean=.010, sag=.05, seed=13, extra=details)
    swept(x, y, rz, 4.7, [(-1.45, .95)], 9); bx, by_ = at(1.02, .42); bench(k, 1.3, (bx, by_, ground(bx, by_)), rz, 'oak', snow=.07); candle(at, -.62, .55, ground(*at(-.62, .55)) + .02)

    x, y, rz = beside(330.75, 1); z = 6.22; at = front(x, y, rz)
    def details():
        with arm(-.36, 2.52, .70): boot()
        number(18, -.38, 1.35)
    home(18, x, y, z, rz, w=3.6, d=3.9, h=2.55, kind='mansard', pitch=28, paint='butter', clad=[(0, 99, 'lap')], front=[entry(-1.05, w=.96, leaves=1, col='teal', wreath=True, stairs={}), win(.22, w=.72), win(1.18, w=.72, deco='bow')], dormers=[dict(x=u, w=1.12, h=1.06, z=2.72, y=.12, head='plain', deco=e) for u, e in ((-.85, 'star'), (.85, None))],
          rich='front', chimneys=[(.3, 2.5, .6)], lean=-.006, sag=.04, seed=14, extra=details)
    swept(x, y, rz, 3.6, [(-1.05, .8)], 11); standing(at, .72, .62, kicksled, turn=rz + 100); skis(*at(.70, .03), ground(*at(.7, .1)), rz, 1.6, 'red')

    x, y, rz = beside(334.75, 1, 1.0, 3); z = 7.0; at = front(x, y, rz)
    def details(): wall_lamp(k, -.42, 2.0, r=4.6, p=.7); number(20, -.46, 1.35); downpipe(k, 1.82, 0, -.7, 4.3); bunting(-1.85, 1.85, 4.30, -.26, .22)
    home(20, x, y, z, rz, w=3.8, d=3.9, h=4.35, ridge='across', pitch=52, paint='duck', clad=[(0, 2.45, 'lap'), (2.45, 4.35, 'lap'), (4.35, 99, 'batten')], front=[entry(-1.1, w=1.0, col='falu2', stairs={}), win(.24, w=.72, deco='bow'), win(1.20, w=.72), win(-1.12, 2.92, deco='star'), win(.02, 2.92), win(1.16, 2.92), win(0, 4.72, .66, .95, head='crown', deco='star')],
          left=[win(.6, far=True), win(.6, 2.92, far=True)], rich='front', chimneys=[(-.8, 2.4, .6)], lean=.008, sag=.05, seed=15, extra=details)
    swept(x, y, rz, 3.8, [(-1.1, .85)], 13); candle(at, -.40, .50, ground(*at(-.4, .5)) + .02); sx, sy = at(.95, .75); snow_lantern(sx, sy, .28, 2)

    x, y, rz = beside(341.9, 1, .9); z = 7.95; at = front(x, y, rz)
    def details(): wall_lamp(k, -.40, 2.0, r=4.6, p=.7); number(24, -.42, 1.35)
    home(24, x, y, z, rz, w=3.6, d=2.8, h=2.42, pitch=46, paint='ochre', clad=[(0, 99, 'lap')], front=[entry(-1.0, w=.96, leaves=1, col='duck', stairs={}), win(.24, w=.72, deco='both'), win(1.18, w=.72)], right=[win(0)], left=[win(0)], chimneys=[(.6, 1.6, .55)], lean=.006, sag=.05, seed=16, extra=details)
    swept(x, y, rz, 3.6, [(-1.0, .85)], 15); sx, sy = at(.7, .55); sled(sx, sy, rz + 65, col='falu')

def left_side():
    """Low houses with their backs to the river, seen from the lane and from the far bank."""
    x, y, rz = beside(319.35, -1); z = 4.45; at = front(x, y, rz)
    def details():
        with k.at(-1.85, 0, 0, rz=-90): wall_board('roll', 1.0, 1.5, .92 - 1.5, .28, 7)
        wall_lamp(k, .28, 2.0, r=4.6, p=.65); number(11, .30, 1.35)
    home(11, x, y, z, rz, w=3.7, d=3.0, h=2.72, ridge='across', pitch=50, paint='falu', front=[entry(1.05, w=1.0, col='white', wreath=True, stairs=dict(rail=1)), win(-.12, w=.72, deco='bow'), win(-1.12, w=.72), win(0, 3.12, .70, .95, head='gable', deco='star')], back=[win(-.8, far=True), win(.8, far=True), win(0, 3.0, .66, .9, far=True)],
          rich='front left', chimneys=[(.7, 1.7, .55)], lean=-.008, sag=.05, seed=21, extra=details)
    swept(x, y, rz, 3.7, [(1.05, .9)], 17); standing(at, -.75, .62, sled, turn=rz + 78, col='red'); candle(at, .36, .52, ground(*at(.36, .52)) + .02)

    x, y, rz = beside(325.2, -1); z = 5.32; at = front(x, y, rz)
    def details():
        with arm(.52, 2.52, .70): ball_of_wool()
        garland_over(-.72, 2.15, 2.24, -.20); number(13, .56, 1.35)
    home(13, x, y, z, rz, w=4.4, d=3.3, h=2.6, kind='mansard', pitch=28, paint='white', trim='sage', clad=[(0, 99, 'lap')], front=[entry(1.42, col='sage', stairs={}), shop(-.72, w=1.75, h=1.28, trim='sage', name='LANKA', letters='cream', show=yarn)], back=[win(-1.3, far=True), win(0, far=True), win(1.3, far=True)], dormers=[dict(x=u, w=1.12, h=1.0, z=2.76, y=.10, head='plain', deco=e) for u, e in ((-1.05, None), (1.05, 'star'))],
          rich='front left', chimneys=[(0, 1.9, .65)], lean=.006, sag=.05, seed=22, extra=details)
    swept(x, y, rz, 4.4, [(1.42, .95)], 19); little_spruce(*at(.42, .42), ground(*at(.42, .42)), .7, 9); candle(at, .62, .55, ground(*at(.62, .55)) + .02)

    x, y, rz = beside(329.5, -1); z = 5.95; at = front(x, y, rz)
    def details():
        with arm(.42, 2.86, .70): key()
        wall_lamp(k, .30, 1.98, r=4.6, p=.7); downpipe(k, -1.70, 0, -.8, 3.5); weather_station(.95, 2.6, 5.4)
    home(15, x, y, z, rz, w=3.6, d=3.2, h=3.55, ridge='across', pitch=49, paint='sage', trim='cream', clad=[(0, 2.45, 'lap'), (2.45, 99, 'batten')], front=[entry(1.02, w=1.0, col='walnut', stairs={}), win(-.14, w=.72), win(-1.08, w=.72, deco='bow'), win(-.62, 2.86, deco='star'), win(.62, 2.86)], back=[win(-.8, far=True), win(.8, far=True), win(-.6, 2.86, far=True), win(.6, 2.86, far=True)],
          rich='front left', chimneys=[(-.7, 1.9, .55)], lean=-.010, sag=.04, seed=23, extra=details)
    swept(x, y, rz, 3.6, [(1.02, .85)], 21); shovel(*at(-.62, .05), ground(*at(-.6, .2)), rz, broom=True)

    x, y, rz = beside(333.65, -1); z = 6.62; at = front(x, y, rz)
    def details(): wall_lamp(k, .52, 1.98, r=4.6, p=.7); mailbox(.50, .72, 'mustard')
    home(17, x, y, z, rz, w=3.9, d=3.1, h=2.40, pitch=45, paint='butter', clad=[(0, 99, 'lap')], front=[entry(1.22, w=.96, leaves=1, col='falu', hood='gable', stairs={}), win(-1.25, deco='star'), win(-.16, deco='bow')], back=[win(-1.1, far=True), win(.4, far=True)], right=[win(0), win(0, 2.75, .56, .75)],
          rich='front left right', chimneys=[(-.4, 1.8, .6)], lean=.008, sag=.06, seed=24, extra=details)
    swept(x, y, rz, 3.9, [(1.22, .85)], 23); standing(at, -.70, .30, sled, turn=rz, lean=-68, col='duck')

def river_lane():
    """Homes on the lower lane, opposite the warehouses."""
    def lamp_and(n, x, *more):
        def details(): wall_lamp(k, x, 2.0, r=5, p=.75); number(n, x, 1.35); [f() for f in more]
        return details
    home(3, -33.9, -6.8, 2.86, -90, w=4.0, d=3.3, h=2.6, paint='putty', clad=[(0, 99, 'lap')], front=[win(-1.45, w=.70), win(-.45, w=.70, deco='bow'), entry(.72, col='teal', stairs={}), win(1.66, w=.38)], dormers=[dict(x=-.1, w=1.5, h=1.1, z=2.62, y=.04, head='gable', deco='star')], rich='front', chimneys=[(1.1, 1.9, .6)], lean=.008, sag=.05, seed=31, extra=lamp_and(3, .02))
    home(5, -33.95, -1.65, 2.98, -90, w=3.6, d=3.6, h=2.85, ridge='across', pitch=50, paint='duck', front=[entry(-1.0, w=.98, leaves=1, col='falu', wreath=True, stairs={}), win(.24, w=.72), win(1.18, w=.72, deco='star'), win(0, 3.25, .74, 1.0, head='crown', deco='bow')], rich='front', chimneys=[(.8, 2.2, .55)], lean=-.008, sag=.05, seed=32, extra=lamp_and(5, -.33, lambda: downpipe(k, 1.70, 0, -.3, 2.8)))
    home(7, -33.6, 2.35, 3.2, -94, w=3.9, d=3.4, h=2.5, kind='mansard', pitch=28, paint='rose', clad=[(0, 99, 'lap')], front=[win(1.35, w=.72, deco='star'), win(.40, w=.72), entry(-.95, col='char', stairs={})], dormers=[dict(x=u, w=1.1, h=1.0, z=2.66, y=.10, head='plain', deco=e) for u, e in ((-.95, 'star'), (.95, None))], rich='front', chimneys=[(0, 2., .6)], lean=.006, sag=.05, seed=33, extra=lamp_and(7, -.18))
    home(9, -32.55, 6.75, 3.95, -112, w=3.2, d=2.6, h=2.35, ridge='across', pitch=49, paint='butter', front=[entry(-.85, w=.94, leaves=1, col='teal', stairs={}), win(.55, w=.85, deco='bow'), win(0, 2.75, .62, .85, head='gable', deco='star')], left=[win(0)], rich='front left', chimneys=[(.6, 1.6, .5)], lean=-.01, sag=.04, seed=34, extra=lamp_and(9, -.15))
    for x, y, rz, w, doors, seed in ((-33.9, -6.8, -90, 4.0, [(.72, .9)], 31), (-33.95, -1.65, -90, 3.6, [(-1.0, .85)], 33), (-33.6, 2.35, -94, 3.9, [(-.95, .9)], 35), (-32.55, 6.75, -112, 3.2, [(-.85, .8)], 37)): swept(x, y, rz, w, doors, seed, .26, .22, .16)

def square():
    """The south edge of the market square."""
    def details(): wall_lamp(k, 1.42, 2.0, r=5, p=.75); number(2, -.12, 1.35)
    home(2, -23.97, -26.45, 3.0, -148.3, w=4.4, d=3.8, h=2.65, paint='rose', clad=[(0, 99, 'lap')], front=[win(-1.6, w=.72), win(-.62, w=.72, deco='star'), entry(.62, col='falu', wreath=True, stairs={}), win(1.80, w=.42)], right=[win(-.9), win(.9), win(0, 3.0, .6, .85)], dormers=[dict(x=0, w=1.6, h=1.15, z=2.66, y=.04, head='gable', deco='bow')], rich='front right', chimneys=[(1.2, 2.2, .6)], lean=.006, sag=.05, seed=41, extra=details)
    def details(): wall_lamp(k, -.18, 2.0, r=5, p=.75); number(1, 1.12, 1.35)
    home(1, -33.2, -29.2, 2.45, -168, w=4.8, d=3.8, h=2.6, paint='falu', front=[win(-1.8, w=.72), win(-.85, w=.72, deco='bow'), entry(.45, col='white', stairs={}), win(1.65, deco='star')], left=[win(0), win(0, 3.0, .6, .85, deco='star')], right=[win(0), win(0, 3.0, .6, .85)], chimneys=[(-1.0, 2.2, .6)], lean=-.006, sag=.06, seed=42, extra=details)
    def details(): wall_lamp(k, -.16, 2.0, r=5, p=.7)
    home(4, -22.0, -32.6, 2.45, -58.3, w=4.0, d=3.4, h=2.6, ridge='across', pitch=48, paint='sage', trim='cream', front=[entry(-.95, w=1., col='ochre', stairs={}), win(.75, w=.9, deco='bow'), win(0, 3.0, .7, .95, deco='star')], right=[win(0)], left=[win(0)], chimneys=[(.8, 2.0, .6)], lean=.008, sag=.05, seed=43, extra=details)

def finial(p, h=.8):
    """An iron spike on a gable, with a hook for the garland."""
    x, y, z = p; k.tube([(x, y, z - .3), (x, y, z + h)], .016, m='metal', n=5, round=False); k.ball(.045, (x, y, z + h), col='gold', n=1, m='metal', gloss=.6); k.ball(.035, (x, y, z + h * .45), m='metal', n=1, col='char'); return x, y, z + h * .92

def garlands():
    """Spruce and bulbs from house to house, high enough for the camera that follows the car."""
    swag((-29.62, -10.72, 9.62), on(12, .95, .05, 5.92), .55, star=0, seed=1); red = finial(on(11, 0, .16, 5.02), .85); swag(red, on(14, -.05, .14, 6.28), .45, seed=2)
    swag(on(15, 0, .05, 5.25), on(16, .10, .05, 5.60), .42, seed=3); swag(on(15, 0, .05, 5.25), on(20, 0, .05, 6.15), .5, seed=4)

def passage():
    """Lit steps between numbers 14 and 16 up to a landing under the rock, where the parcels wait."""
    x, y, rz, z = -17.85, -5.30, -96, 5.78
    with k.at(x, y, z, rz=rz):
        steps(k, 0, 1.25, -.86, .30, 5, led_line=True); k.box(1.9, 1.7, .5, (0, .84, -.52), col='granite', m='stone', b=.03, sub=.7)
        for s in (-1, 1): k.box(.30, 2.3, .75, (s * .92, -.70, -.62), (-24, 0, 0), col='stone2', m='stone', b=.05, sub=.6); pillow(k, s * .92, .40, -.02, .34, .7, .12, 3 + s)
    a = front(x, y, rz); px, py = a(0, -1.32); parcel_locker(px, py, z - .02, rz); k.solid(-18.6, -5.2, 1.6, h=3)
    fairy([on(14, 1.6, .05, 3.9), on(16, 2.1, .05, 3.1)], .24, .10); fairy([(-18.4, -6.35, 8.0), (-18.4, -4.35, 7.9)], .24, .10)

def yard():
    """A small garden between the last two houses: a birch, a swing and a cat that owns the fence."""
    A, B = on(20, -1.95, -.25, 0)[:2], on(24, 1.85, -.25, 0)[:2]; pickets(A, B, .85, 'white', open_at=.70); m = (A[0] * .3 + B[0] * .7, A[1] * .3 + B[1] * .7); cat(A[0] * .72 + B[0] * .28, A[1] * .72 + B[1] * .28, ground(A[0] * .72 + B[0] * .28, A[1] * .72 + B[1] * .28) + .93, -118, '#c9823f', 'cream')
    swing(-17.55, 9.0, -118); k.spot('tree_birch', -16.6, 8.85, ground(-16.6, 8.85)); drift(k, [(-16.4, 8.25), (-17.4, 8.35), (-18.4, 8.5)], .35, .3, 41, ground)

def pickets(a, b, h=.85, col='white', open_at=None, seed=4):
    """A picket fence with snow on every point. open_at: where along it a little gate stands ajar (0 to 1)."""
    L = math.dist(a, b); rz = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])); q = random.Random(seed); at = lambda t: (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
    def panel(n, w, z0, z1, F):
        for i in range(n): u = -w / 2 + w * (i + .5) / n; e = z0 + (z1 - z0) * (i + .5) / n; t = h + q.uniform(-.02, .02); c = rgb(col, q.uniform(.86, 1.)); F.plank(u - .035, u + .035, e + .08, e + t - .05, -.02, -.045, c, .006, 1.2); F.tri((u - .035, -.045, e + t - .05), (u + .035, -.045, e + t - .05), (u, -.045, e + t), c, (0, -1, 0)); pillow(k, u, -.03, e + t - .035, .09, .07, .05, i)
        for r in (.24, .62): F.quad((-w / 2, -.02, z0 + r), (w / 2, -.02, z1 + r), (w / 2, -.02, z1 + r + .07), (-w / 2, -.02, z0 + r + .07), rgb(col, .8), (0, -1, 0)); F.quad((-w / 2, .02, z0 + r), (w / 2, .02, z1 + r), (w / 2, .02, z1 + r + .07), (-w / 2, .02, z0 + r + .07), rgb(col, .8), (0, 1, 0)); F.quad((-w / 2, .02, z0 + r + .07), (w / 2, .02, z1 + r + .07), (w / 2, -.02, z1 + r + .07), (-w / 2, -.02, z0 + r + .07), rgb(col, .9), (0, 0, 1))
    cuts = [(0, 1, 0)] if open_at is None else [(0, open_at - .36 / L, 0), (open_at - .36 / L, open_at + .36 / L, 48), (open_at + .36 / L, 1, 0)]
    for t0, t1, turn in cuts:
        w = (t1 - t0) * L; p, r = at(t0), at(t1); z0, z1 = ground(*p), ground(*r); F = Faces()
        if w < .08: continue
        if turn:
            with k.at(*p, z0, rz=rz + turn), k.at(w / 2): panel(max(2, round(w / .115)), w - .04, 0, 0, F); F.draw(k)
        else:
            with k.at(*at((t0 + t1) / 2), 0, rz=rz): panel(max(1, round(w / .115)), w, z0, z1, F); F.draw(k)
        for x, y, z in ((*p, z0), (*r, z1)): k.box(.09, .09, h + .32, (x, y, z - .2), (0, 0, rz), col, m='wood', b=.01, seg=1); pillow(k, x, y, z + h + .115, .14, .14, .07, 2)
    m = at(.5); k.solid(*m, .3, h=1)

def swing(x, y, rz):
    """Two legs, a beam and a board on ropes. Nobody has sat on it since the snow came."""
    with k.at(x, y, ground(x, y), rz=rz):
        for s in (-1, 1):
            for v in (-1, 1): k.tube([(s * .66, v * .42, -.15), (s * .58, 0, 1.62)], .035, col='driftwood', m='wood', n=5, round=False)
        k.tube([(-.74, 0, 1.64), (.74, 0, 1.64)], .042, col='driftwood', m='wood', n=6, round=False); pillow(k, 0, 0, 1.67, 1.44, .10, .08, 2)
        for s in (-1, 1): k.tube([(s * .19, 0, 1.62), (s * .19, -.03, .44)], .009, col='hay', m='cloth', n=4, round=False)
        k.box(.46, .19, .03, (0, -.03, .42), (0, 2, 0), col='oak', m='wood', b=.006, seg=1); pillow(k, 0, -.03, .445, .42, .18, .09, 5)

def temple_board():
    """Stands where the lane bends, straight ahead as you drive up."""
    x, y, rz = -23.75, 12.08, 14; z = ground(x, y)
    with k.at(x, y, z, rz=rz):
        for s in (-1, 1): k.box(.12, .12, 2.55, (s * .66, .07, -.35), col='walnut', m='wood', b=.014, seg=1, j=.05); pillow(k, s * .66, .02, -.03, .5, .45, .14, 4 + s)
        wall_board('temple', 1.0, 1.33, 0, .62, 5); k.box(1.2, .03, 1.5, (0, .012, .55), col='walnut', m='wood', b=0)
    k.solid(x, y, 1.5, .3, h=2.4)

def between():
    """Gates, fences and trees between the houses, stones along the lane."""
    kerb(316, 340, 1, 2); kerb(317, 337, -1, 3); garlands(); passage(); yard(); temple_board()
    gate(-21.45, -10.2, -98, .98, 1.75, 'falu2', 1); gate(-26.35, -5.1, 78, .72, 1.7, 'teal', 2, lamp=False); gate(-33.45, -4.12, -90, 1.0, 1.75, 'walnut', 3); gate(-33.2, 4.85, -104, .72, 1.7, 'duck', 4, lamp=False)
    fill(on(13, 2.22, -.12, 0), on(15, -1.82, -.12, 0), 2., 'sage', 1); fill(on(15, 1.82, -.12, 0), on(17, -1.97, -.12, 0), 1.9, 'walnut', 2); fill(on(18, 1.82, -.12, 0), on(16, -2.37, -.12, 0), 2.1, 'falu', 3); fill((-29.52, -9.2), (-29.72, -8.5), 1.9, 'walnut', 4); fill(on(7, 1.97, -.2, 0), on(5, -1.82, -.2, 0), 1.9, 'walnut', 5)
    for kind, x, y in (('spruce', -20.3, -25.3), ('spruce', -18.9, -30.4), ('spruce', -16.8, -27.2), ('spruce', -36.9, -31.6), ('bare', -36.7, -28.9), ('bare', -29.75, -4.2), ('birch', -28.95, 8.25), ('birch', -17.4, -33.8), ('spruce', -15.6, -30.6), ('spruce', -16.3, -17.4), ('bare', -26.6, -33.6)): k.spot('tree_' + kind, x, y, ground(x, y))


if __name__ == '__main__':
    for part in (bakery, cafe, right_side, left_side, river_lane, square, between): part()
    k.save()
