"""What waits behind the end of the road: the pencil that draws it, the stick with which the umbrella of the lighthouse takes a car by its roof rack, and a gull.

    python places/toys_covered.py       writes build/toys_covered.npz

Where each of them turns: the pencil around its point, the stick around the spot on the roof that it stands on, the gull around its middle, a wing around its shoulder.
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0]); sys.path.insert(0, __file__.rsplit('/', 1)[0])
from shed_bits import *

k = Kit('toys_covered', alone=True, later=True)
INK, GREY, BEAK = '#2c3350', '#aab6c4', '#eaa92c'

with k.node('pencil'):                                                                     # six-sided and well used. It glows a little, because it stands against the light most of the time
    r, side = .43, [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)]; ring = lambda z, f=1.: [(r * f * math.cos(i * math.tau / 6), r * f * math.sin(i * math.tau / 6), z) for i in range(6)]
    k.mesh([(0, 0, 0)] + ring(.52, .38), [(0, 1 + (i + 1) % 6, 1 + i) for i in range(6)], col=INK, smooth=0, keep=True, gloss=.4)
    k.mesh(ring(.52, .38) + ring(1.42), side, col='#f0cd98', m='wood', smooth=0, keep=True, glow=.12)
    for n, col in ((0, '#ffc02c'), (1, '#f09a1e')): k.mesh(ring(1.42) + ring(5.45), side[n::2], col=col, m='wood', smooth=0, keep=True, glow=.24)
    k.cyl(r * 1.04, .42, (0, 0, 5.45), col='gold', m='metal', gloss=.6, n=10, b=0, glow=.05); k.cyl(r * .96, .73, (0, 0, 5.87), col='#ee8f8a', b=.13, seg=1, n=10, glow=.12)

with k.node('stick'):                                                                      # a bar over both rails of the roof, and the handle of an umbrella that has got hold of it
    block(k, 1.36, .09, .08, (0, -.24, .17), col='char', m='metal', skip='')
    for s in (1, -1): block(k, .10, .16, .20, (s * .62, -.24, .0), col='char', m='metal')
    bow = [(0, .24 * math.cos(a) - .24, .33 - .24 * math.sin(a)) for a in (math.radians(v) for v in range(0, 181, 30))]
    k.tube([(0, 0, .62), *bow, (0, -.48, .46)], .085, col='walnut', n=6, round=False, m='wood', gloss=.4)
    k.cyl(.11, .12, (0, 0, .58), col='gold', m='metal', gloss=.6, n=8, b=0); rod(k, (0, 0, .66), (0, 0, 2.78), .055, 'gold')

with k.node('gull'):                                                                       # white as morning: they are seen in front of a black car, and against the light
    ring = lambda y, z, w, h: [(w * math.cos(a), y, z + h * math.sin(a)) for a in (math.radians(v) for v in range(0, 360, 60))]
    loft(k, [ring(.50, .05, .13, .025), ring(.26, .03, .13, .10), ring(-.02, .0, .19, .18), ring(-.24, .03, .16, .16), ring(-.36, .13, .12, .13), ring(-.50, .18, .125, .125), ring(-.60, .17, .06, .06)], col='white', smooth=60, glow=.42)
    k.cyl(.052, .20, (0, -.57, .16), (90, 0, 0), BEAK, r2=.012, n=5, b=0, glow=.2)
    for s in (1, -1): k.ball(.034, (s * .105, -.53, .22), col=INK, n=1, gloss=.8)

with k.node('wing'):                                                                       # the same for both sides: turned round, it is the other one
    flat(k, [(0, -.17), (.42, -.18), (.80, -.12), (.80, .12), (.42, .18), (0, .17)], .05, (0, 0, -.025), col=GREY, glow=.3); flat(k, [(.78, -.13), (1.08, -.05), (1.08, .05), (.78, .13)], .052, (0, 0, -.026), col=INK)

if __name__ == '__main__': k.save()
