"""The old bridge between the west bank and the town: three short spans on two granite piers, planks, iron arches and white railings.

    python art/places/bridge.py         writes build/bridge.npz
"""
from shore import *

START, END = 279.9, 298.7                                                                      # road meters where the deck begins and ends. It crosses the west bank at a slant
WIDE, RAIL = 2.70, 2.56                                                                        # from the middle to the edge of the deck, and to the railing
PIERS, BANKS = (287.35, 293.05), (283.75, 296.55)
IRON, FOOT = '#2f5560', 1.40                                                                   # FOOT: the height where the arches stand on the piers
UP = Vector((0, 0, 1))

def deck_at(s, side=0., up=0.):
    """A point on the bridge, s road meters along and `side` to the driver's right. The deck has a slightly fuller hump than the road line."""
    x, y, z, _ = road_at(s, side); t = min(max((s - START) / (END - START), 0), 1); return Vector((x, y, z + .03 + .20 * math.sin(math.pi * t) ** 1.5 + up))

def along(side, up, n=12, s0=START, s1=END): return [deck_at(s0 + (s1 - s0) * i / n, side, up) for i in range(n + 1)]

def deck(k):
    """Planks across, and snow swept to both sides."""
    q = random.Random(21); n = round((END - START) / .30)
    with Shapes(k) as p:
        for i in range(n):
            # they overlap a little, so nothing shines through
            s0, s1 = START + (END - START) * i / n - .012, START + (END - START) * (i + 1) / n + .012; j = q.uniform(-.05, .05); X = [-WIDE + j, 0, WIDE + j]
            c = tone(TIMBER, .10, q); p.grid([[deck_at(s, v, .007 * (-1) ** i) for v in X] for s in (s0, s1)], c, 'wood')
            if i in (0, n - 1): e = s1 if i else s0; p.put([deck_at(e, v, h) for h in (-.14, .007 * (-1) ** i) for v in X[::-1 if i else 1]], [(0, 1, 4, 3), (1, 2, 5, 4)], c)     # the edge a wheel meets
            for v, o in ((X[0], 1), (X[2], -1)): p.put([deck_at(s0, v, -.08), deck_at(s0, v), deck_at(s1, v), deck_at(s1, v, -.08)][::o], [(0, 1, 2, 3)], c)
        for e in (-1, 1): p.bank(along(e * 2.16, -.01, 16), .74, .27, 5 + e, step=.55)
        # what the wind left lies in the seams between the planks: a fringe of thin tongues along the swept snow, and a few lines in the middle
        for i in range(2, n - 1):
            s = START + (END - START) * i / n
            for e in (-1, 1):
                long = .62 + .34 * math.sin(s * 1.9 + e) + .30 * math.sin(s * .8 + 2 * e) + q.uniform(-.25, .20); w = q.uniform(.10, .19)
                long = min(long, .95)
                if long > .15: p.put([deck_at(s + a * w, e * (1.86 - b * long), .020) for a, b in ((-.5, 0), (.5, 0), (.30, .5), (.09, 1), (-.07, 1), (-.24, .45))], [tuple(range(6))[::e]], 'snow', 'snow')
            if i % 5 == 1:
                a, long, w = q.uniform(-.55, .15), q.uniform(.45, .95), q.uniform(.035, .05)
                p.put([deck_at(s + u * w, a + v * long, .019) for u, v in ((0, 1), (1, .55), (0, 0), (-1, .45))], [(0, 1, 2, 3)], 'snow', 'snow')
        # its underside, and the dark between the planks
        p.grid([along(v, -.09, 8) for v in (WIDE, 0, -WIDE)][::-1], RAFTER, 'boards'); p.grid([along(v, -.03, 8) for v in (WIDE, 0, -WIDE)], RAFTER, 'boards')

def ironwork(k):
    """Timber beams under the deck, and below them iron arches with posts and braces."""
    with Shapes(k) as p:
        for e in (-1, 1): p.rail(along(e * (WIDE - .06), -.26), .16, .32, POST); p.rail(along(e * (WIDE + .03), -.13), .07, .14, TRIM, sides='tlru')
        for s0, s1 in zip(BANKS[:1] + PIERS, PIERS + BANKS[1:]):
            def arch(t, side): v = deck_at(s0 + (s1 - s0) * t, side, -.44); v.z = FOOT + .05 + (v.z - FOOT - .05) * (1 - abs(2 * t - 1) ** 2.1); return v
            for e in (-1, 0, 1):
                side = e * (WIDE - .10); p.rail([arch(i / 8, side) for i in range(9)], .12, .16, IRON, 'metal', gloss=.25)
                for t in (.10, .22, .78, .90) if e else (): p.beam(arch(t, side), deck_at(s0 + (s1 - s0) * t, side, -.38), .06, .06, IRON, 'metal', caps=(0, 0))
                for t0, t1 in ((.10, .22), (.90, .78)) if e else (): p.beam(arch(t0, side), deck_at(s0 + (s1 - s0) * t1, side, -.40), .045, .045, IRON, 'metal', caps=(0, 0))
            for t in (.25, .5, .75): p.beam(arch(t, .1 - WIDE), arch(t, WIDE - .1), .08, .10, IRON, 'metal', caps=(0, 0))

def stones(k):
    """Two piers with pointed noses against the ice, and the walls where the deck meets the land."""
    with Shapes(k) as p:
        for i, s in enumerate(PIERS):
            x, y, _, turn = road_at(s); t = math.radians(turn)
            at = lambda u, v, z=0.: Vector((x + u * math.cos(t) - v * math.sin(t), y + u * math.sin(t) + v * math.cos(t), z))
            O = ((-3.75, 0), (-2.90, -.56), (2.90, -.56), (3.75, 0), (2.90, .56), (-2.90, .56))
            for j, (a, b) in enumerate(zip(O, O[1:] + O[:1])): stonework(p, at(*a), at(*b), -.8, FOOT - .16, 30 + 6 * i + j, rocks=.7)
            n = len(O)
            p.put([at(u * 1.05, v * 1.18, z) for z in (FOOT - .18, FOOT) for u, v in O], [(j, (j + 1) % n, (j + 1) % n + n, j + n) for j in range(n)] + [tuple(range(n, 2 * n))], tone(STONE, .03) * 1.25, 'stone')
            for u in (-3.05, 3.05): v = at(u, 0); p.drift(v.x, v.y, FOOT - .02, 1.05, .98, .32, turn, i, 10, 2.3)
            v = at(0, 0); p.drift(v.x, v.y, -.01, 8.4, 2.0, .06, turn, i + 4, 16, 2.6, col='ice', m='ice', thin=True)
            for e in (-1, 1): p.beam(at(e * (WIDE - .1), 0, FOOT), deck_at(s, e * (WIDE - .1), -.40), .18, .18, IRON, 'metal', caps=(0, 0))
        for s, first in ((BANKS[0], True), (BANKS[1], False)):                                 # the land walls and their wings
            L, R = deck_at(s, -3.05), deck_at(s, 3.05); lines = ((R, L), (L, (-54.7, L.y + 1.95))) if first else ((L, R), ((-41.0, -18.95), L), (R, (-40.35, R.y - 1.9)))
            for i, (a, b) in enumerate(lines):
                stonework(p, a, b, -.8, 2.34 - .03 * i, 60 + 10 * first + i); a, b = Vector((*a[:2], 2.30)), Vector((*b[:2], 2.30))
                i and p.ridge([a.lerp(b, f) for f in (0, .3, .65, 1)], .55, .24, i)
        # the back of the wing that one sees from the west bank
        a, b = deck_at(BANKS[0], -3.05).to_2d(), Vector((-54.7, deck_at(BANKS[0], -3.05).y + 1.95)); d = (b - a).normalized(); o = Vector((-d.y, d.x)) * .3
        V = [a + o, b + o, b]; p.put([(*v, z) for z in (.9, 2.3) for v in V], [(1, 0, 3, 4), (2, 1, 4, 5)], STONE, 'stone')
        # snow between the deck and the wing on the west bank
        n = 4; edge = [Vector((*Vector((-54.9, -16.5)).lerp(deck_at(BANKS[0], -3.0).to_2d(), i / n), 2.38)) for i in range(n + 1)]
        p.grid([[deck_at(START + (BANKS[0] - START) * i / n, -2.3, -.10) for i in range(n + 1)], edge], 'snow')

def railings(k):
    """Posts, a rail to lean on, crosses between, and lanterns on the tallest posts with small lights strung from one to the next."""
    n = 12; S = [START + .28 + (END - START - .56) * i / n for i in range(n + 1)]; tall = (0, 4, 8, 12)
    for e in (-1, 1):
        with Shapes(k) as p:
            railing(p, [deck_at(s, e * RAIL) for s in S], .96, TRIM, 7 + e, gap=1.4, cross=True, post=.13); p.rail([deck_at(s, e * RAIL, .14) for s in S], .06, .09, TRIM, sides='tlr')
            for i in tall: v = deck_at(S[i], e * RAIL); p.beam(v - UP * .30, v + UP * 1.70, .17, .17, TRIM); p.beam(v + UP * 1.66, v + UP * 1.73, .26, .26, TRIM)
            for s0, s1 in zip(S, S[1:]): p.icicles(deck_at(s0, e * (WIDE + .03), -.42), deck_at(s1, e * (WIDE + .03), -.42), 3.2, .62, int(s0 * 7) + e)
        for i in tall: small_lantern(k, deck_at(S[i], e * RAIL, 1.73), 1.1, .85)
        for i, j in zip(tall, tall[1:]): lights_on_a_line(k, deck_at(S[i], e * RAIL, 1.62), deck_at(S[j], e * RAIL, 1.62), .34, 9, every=99)

def drivable(k):
    """What the car stands on, and what stops it at the sides."""
    m = 9
    for i in range(m):
        s0, s1 = (START - .3 + (END - START + .6) * j / m for j in (i, i + 1)); u, v = deck_at(s0), deck_at(s1); c, d = (u + v) / 2, v - u; L = d.to_2d().length
        k.floor(c.x, c.y, c.z, 5.0, round(L + .12, 3), math.degrees(math.atan2(d.y, d.x)) - 90, round(d.z / L, 4))
        for e in (-1, 1):
            u, v = deck_at(s0, e * RAIL), deck_at(s1, e * RAIL); c, d = (u + v) / 2, v - u
            with k.at(c.x, c.y, c.z, rz=math.degrees(math.atan2(d.y, d.x)) - 90): k.solid(0, 0, .16, d.to_2d().length + .05, 1.0)

PARTS = (deck, ironwork, stones, railings, drivable)
if __name__ == '__main__':
    k = Kit('bridge')
    for draw in PARTS: draw(k)
    peel(k, seen_from); k.save()
