"""The old bridge between the west bank and the town: three short spans on two granite piers, planks, iron arches and white railings.

    python art/places/bridge.py         writes build/bridge.npz
"""
from shore import *

START, END = 279.9, 298.7                                                                      # road meters where the deck begins and ends. It crosses the west bank at a slant
WIDE, RAIL = 2.70, 2.56                                                                        # from the middle to the edge of the deck, and to the railing
RAMP = 2.1                                                                                     # so many meters at both ends rise a little steeper
PIERS, BANKS = (287.35, 293.05), (283.75, 296.55)
IRON, FOOT = '#2f5560', 1.40                                                                   # FOOT: the height where the arches stand on the piers
UP = Vector((0, 0, 1))

def deck_at(s, side=0., up=0.):
    """A point on the bridge, s road meters along and `side` to the driver's right. A short ramp lifts the deck out of the snow, then it has a slightly fuller hump than the road line."""
    x, y, z, _ = road_at(s, side); t = min(max((s - START) / (END - START), 0), 1); ramp = min(t, 1 - t, RAMP / (END - START)) * (END - START) / RAMP
    return Vector((x, y, z + .02 + .08 * ramp * ramp * (3 - 2 * ramp) + .18 * math.sin(math.pi * t) ** 1.5 + up))

def along(side, up, n=12): return [deck_at(START + (END - START) * i / n, side, up) for i in range(n + 1)]

def deck(k):
    """Planks across, and snow swept to both sides."""
    q = random.Random(21); n = round((END - START) / .30)
    with Shapes(k) as p:
        for i in range(n):
            # they overlap a little and their edges are closed, so nothing shines through
            s0, s1 = START + (END - START) * i / n - .012, START + (END - START) * (i + 1) / n + .012; j = q.uniform(-.05, .05); X = [-WIDE + j, 0, WIDE + j]
            c = tone(TIMBER, .10, q); p.grid([[deck_at(s, v, .007 * (-1) ** i) for v in X] for s in (s0, s1)], c, 'wood')
            for s, o, end in ((s0, 1, i == 0), (s1, -1, i == n - 1)):                             # its long edges, and the first and the last one is what a wheel meets
                p.put([deck_at(s, v, h) for h in (-.14 if end else -.03, .007 * (-1) ** i) for v in X[::o]], [(0, 1, 4, 3), (1, 2, 5, 4)], c * (1 if end else .75))
            for v, o in ((X[0], 1), (X[2], -1)): p.put([deck_at(s0, v, -.08), deck_at(s0, v), deck_at(s1, v), deck_at(s1, v, -.08)][::o], [(0, 1, 2, 3)], c)
        for e in (-1, 1): p.bank(along(e * 2.16, -.01, 16), .74, .27, 5 + e)
        # what the wind left: a thin wavy hem along the swept snow, and here and there a line of it in a seam between two planks
        for e in (-1, 1):
            hem = lambda s: 1.66 + .17 * math.sin(s * 1.3 + e) + .13 * math.sin(s * 2.7 + 2 * e) + .04 * math.sin(s * 6.1 + e)      # how far from the middle it begins
            p.grid([[deck_at(s, e * v, up) for v, up in ((2.12, .03), (hem(s) + .14, .026), (hem(s), .010))][::-e] for s in np.linspace(START, END, 72)], 'snow', 'snow')
        for i in range(3, n - 2):
            if q.random() < .30:
                s, side, long, w = START + (END - START) * i / n, q.choice((-1, 1)), q.uniform(.35, .95), q.uniform(.030, .045); a = side * q.choice((q.uniform(0, .5), 1.62))
                p.put([deck_at(s + u * w, a - side * v * long, .019) for u, v in ((0, 0), (1, .45), (0, 1), (-1, .55))][::side], [(0, 1, 2, 3)], 'snow', 'snow')
        p.grid([along(v, -.22) for v in (.13 - WIDE, 0, WIDE - .13)], RAFTER, 'boards')                  # seen from the water. It ends inside the long beams and keeps its distance from the planks, or its strokes would come through

def ironwork(k):
    """Timber beams under the deck, and below them iron arches with posts and braces."""
    with Shapes(k) as p:
        for e in (-1, 1): p.rail(along(e * (WIDE - .06), -.31), .16, .22, POST); p.rail(along(e * (WIDE + .03), -.13), .07, .14, TRIM, sides='tlru')      # the dark beam ends where the white one begins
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
            railing(p, [deck_at(s, e * RAIL) for s in S], .96, 7 + e, gap=1.4, cross=True, post=.13); p.rail([deck_at(s, e * RAIL, .14) for s in S], .06, .09, TRIM, sides='tlr')
            for i in tall: v = deck_at(S[i], e * RAIL); p.beam(v - UP * .30, v + UP * 1.70, .17, .17, TRIM); p.beam(v + UP * 1.66, v + UP * 1.73, .26, .26, TRIM)
            for s0, s1 in zip(S, S[1:]): p.icicles(deck_at(s0, e * (WIDE + .03), -.42), deck_at(s1, e * (WIDE + .03), -.42), 3.2, .62, int(s0 * 7) + e)
        for i in tall: small_lantern(k, deck_at(S[i], e * RAIL, 1.73), 1.1, .85)
        for i, j in zip(tall, tall[1:]): lights_on_a_line(k, deck_at(S[i], e * RAIL, 1.62), deck_at(S[j], e * RAIL, 1.62), .34, 9, every=99)

def drivable(k):
    """What the car stands on, and what stops it at the sides."""
    ends = (-.3, .6, 1.35, RAMP); S = [START + u for u in ends] + [START + RAMP + (END - START - 2 * RAMP) * i / 7 for i in range(1, 7)] + [END - u for u in ends[::-1]]      # shorter pieces where it bends more
    P = [deck_at(s) for s in S]; turn = [math.degrees(math.atan2(v.y - u.y, v.x - u.x)) for u, v in zip(P, P[1:])]
    for i, (u, v) in enumerate(zip(P, P[1:])):
        c, d = (u + v) / 2, v - u; L = d.to_2d().length; bend = max(abs(t - turn[i]) for t in turn[max(i - 1, 0):i + 2])
        k.floor(c.x, c.y, c.z, 5.0, round(L + .06 + 2.5 * math.radians(bend), 3), turn[i] - 90, round(d.z / L, 4))                 # so long that they also meet on the outside of the bend
    m = 9
    for i in range(m):
        s0, s1 = (START - .3 + (END - START + .6) * j / m for j in (i, i + 1))
        for e in (-1, 1):
            u, v = deck_at(s0, e * RAIL), deck_at(s1, e * RAIL); c, d = (u + v) / 2, v - u
            with k.at(c.x, c.y, c.z, rz=math.degrees(math.atan2(d.y, d.x)) - 90): k.solid(0, 0, .16, d.to_2d().length + .05, 1.0)

PARTS = (deck, ironwork, stones, railings, drivable)
if __name__ == '__main__':
    k = Kit('bridge')
    for draw in PARTS: draw(k)
    peel(k, seen_from); k.save()
