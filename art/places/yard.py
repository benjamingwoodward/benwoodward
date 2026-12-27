"""What only those need who come closer in the workshop (src/world/toys/yard.js): what is under the skin of the car, for the outline in front of the garage where it slides apart, the one screw that
is left over, and the eraser that belongs to the big sheet, with its crumbs.

    python places/yard.py    writes build/yard
"""
import os, sys; ART = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path[:0] = [ART, os.path.join(ART, 'first', 'places')]
from kit import *
import child, toys_apart as under, toys_drawing as desk             # models of the first island. They build themselves when they are read, but only what is saved here goes onto this one
from shed_bits import loft

k = Kit('yard', alone=True, later=True)
for name in ('frame', 'engine', 'seats', 'lining', 'hub', 'screw'): k.nodes[name] = under.k.nodes[name]
k.nodes['crumb'] = desk.k.nodes['crumb']
with k.node('stick'): under.block(k, 1, .036, .036, (.5, 0, 0), col='#fff6e2', m='sign', mid=True, skip='lr')                       # the lines along which the parts slide, in the same chalk as the outline below

with k.node('eraser'):                                  # as wide as the car, its front is where that pushes it. What it says is from the child's own page
    desk.k = k; h, d = desk.HIGH, desk.DEEP / 2
    loft(k, [desk.ring(*r) for r in ((-1.15, d - .10, .10, h - .10), (-1.10, d - .02, .02, h - .02), (-1.02, d, 0, h), (.30, d, 0, h), (.62, d, 0, h - .005), (.80, d - .01, .01, h - .03), (.95, d - .05, .05, h - .09), (1.07, d - .13, .11, h - .19),
                                      (1.14, d - .25, .19, h - .31))], col=desk.PINK, m='sign', smooth=60, grad=desk.stained)
    for a, b, col in ((-.80, -.62, desk.BLUE), (-.62, .30, desk.CARD), (.30, .40, desk.BLUE)): desk.band(a, b, col)
    lying = lambda u, t: (np.stack([u, t, np.full_like(u, h + .03)], -1), np.broadcast_to((0., 0., 1.), np.shape(u) + (3,)))
    desk.script(('probnot',), .74, (-.16, .02), .05, lying); desk.script(('probnot',), .66, (-.16, .30), .045, child.wall(-d - .03))

if __name__ == '__main__': k.save()
