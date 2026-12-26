"""The bridge that carries the main road over the canyon, high above the place where the road has already been. One arch, columns, a deck, a railing. No lamps: from below it is only a dark shape.

    python places/spans.py          for every bridge of the layout outside the Finnish town"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from kit import *
import island
from island import bridges, ground, road_at

K = Kit('spans'); STONE, LIGHT, DARK, ASPHALT, RAIL = '#8d8798', '#b3acb4', '#6d687c', '#5b5868', '#4a4c60'
HALF = 2.6                                             # half the width of the road, as in the layout
g = lambda x, y: float(ground(x, y))

def at(s, side, z):
    """A point beside the middle of the road, so high above the sea."""
    x, y, _, _ = road_at(s, side); return (x, y, z)

def before_hall(p):
    """Does this point stand in a picture of the hall?"""
    import sight; return bool(sight.before('hackathon.ring', np.array([[p, p, p]], float), np.zeros(1, int), 1, 24, 1.12)[0])

def sweep(rows, col, m='plain', close=False, **kw):
    """A beam: rows of the same number of points, each a closed outline across it."""
    n = len(rows[0]); V = [p for r in rows for p in r]; F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(rows) - 1) for j in range(n)]
    K.mesh(V, F + [tuple(reversed(range(n))), tuple(range(len(V) - n, len(V)))], col=col, m=m, smooth=30, **kw)

def span(s0, s1):
    level = lambda s: road_at(s, 0)[2]; low = min(g(*road_at(s, 0)[:2]) for s in np.arange(s0, s1, .5)); mid = (s0 + s1) / 2; print(f'bridge from {s0:.1f} to {s1:.1f}, {level(mid) - low:.1f} m above the ground')
    a, b = s0 - 2.2, s1 + 2.0; S = np.arange(a, b + .01, (b - a) / round((b - a) / 1.5))
    # deck: asphalt between two stone edges, beams below
    sweep([[at(s, -HALF, level(s) + .03), at(s, HALF, level(s) + .03), at(s, HALF, level(s) - .30), at(s, -HALF, level(s) - .30)][::-1] for s in S], ASPHALT)
    for q in (-1, 1):
        o, i = q * (HALF + .62), q * (HALF - .02); box = lambda s, u, v, lo, hi: [at(s, u, level(s) + hi), at(s, v, level(s) + hi), at(s, v, level(s) + lo), at(s, u, level(s) + lo)]
        flip = (lambda r: r) if q > 0 else (lambda r: r[::-1])
        sweep([flip(box(s, o, i, -.42, .20)) for s in S], LIGHT, 'plaster')                                   # the walkway with its curb
        sweep([flip(box(s, q * 2.55, q * 1.75, -1.10, -.42)) for s in S], STONE, 'plaster')                   # the beam that rests on the columns
        # railing: posts and three rails
        P = np.arange(s0 - 1.4, s1 + 1.41, (s1 - s0 + 2.8) / round((s1 - s0 + 2.8) / 1.9)); r = q * (HALF + .46)
        P = P[max([i + 1 for i, s in enumerate(P[:8]) if before_hall(at(s, r, level(s) + .7))], default=0):]             # nothing between the cameras and the open hall
        for s in P: x, y, z = at(s, r, level(s) + .20); K.cyl(.045, 1.06, (x, y, z), col=RAIL, m='metal', b=0, n=8)
        for h, w in ((1.24, .042), (.92, .020), (.60, .020)): K.tube([at(s, r, level(s) + h) for s in P], w, col=RAIL, m='metal', n=6)
        for s in (P[0], P[-1]): x, y, z = at(s, r, level(s) - .3); K.box(.5, .5, 1.75, (x, y, z), (0, 0, road_at(s, 0)[3]), col=STONE, m='stone', b=.03); K.box(.62, .62, .12, (x, y, z + 1.75), (0, 0, road_at(s, 0)[3]), col=LIGHT, m='stone', b=.02)
    # the arch: two ribs that spring from the rock, as deep as the canyon allows
    foot = max(low + 7.5, level(mid) - 15.2); crown = level(mid) - 1.45; inside = [s for s in np.arange(s0, s1, .25) if g(*road_at(s, 0)[:2]) < foot + .5]; f0, f1 = inside[0] - 2.2, inside[-1] + 2.2; c = (f0 + f1) / 2; half = (f1 - f0) / 2
    line = lambda s: foot + (crown - foot) * (1 - abs((s - c) / half) ** 2.15); thick = lambda s: .62 + .5 * abs((s - c) / half) ** 2; A = np.linspace(f0, f1, 25)
    for q in (-1, 1):
        u, v = q * 2.60, q * 1.70; flip = (lambda r: r) if q > 0 else (lambda r: r[::-1]); sweep([flip([at(s, u, line(s)), at(s, v, line(s)), at(s, v, line(s) - thick(s)), at(s, u, line(s) - thick(s))]) for s in A], STONE, 'plaster')
    # columns from the arch, or from the rock beside it, up to the beam
    for s in np.linspace(s0 - .2, s1 + .2, round((s1 - s0) / 3.1) + 1):
        top = level(s) - 1.05; on = line(s) - .2 if f0 < s < f1 else -99
        if top - on < 1.0 and on > -90: continue
        for q in (-1, 1):
            x, y, _ = at(s, q * 2.15, 0); base = max(on, g(x, y) - .8)
            if top - base > .4: K.box(.52, .52, top - base, (x, y, base), (0, 0, road_at(s, 0)[3]), col=STONE, m='plaster', b=.02, sub=2)
        if on > -90 and top - on > 1.4: x, y, _ = at(s, 0, 0); K.box(3.9, .42, .45, (x, y, top - .45), (0, 0, road_at(s, 0)[3]), col=DARK, m='plaster', b=.02)
    # what the car drives on
    for s in np.arange(a, b, 1.5): x, y, z, turn = road_at(s + .75, 0); K.floor(x, y, z + .03, 2 * HALF + 1.2, 1.62, turn, (level(s + 1.25) - level(s + .25)))
    for s in np.arange(s0 - 1, s1 + 1, 1.6):
        for q in (-1, 1): x, y, z = at(s, q * (HALF + .46), level(s)); K.solid(x, y, .3, h=1.3, z=z)

for name, i, j in bridges():
    if name == 'road': span(i / 2, j / 2)                                                                    # the line of the road has a point every half meter
K.save()
