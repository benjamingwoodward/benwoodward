"""The first parcel that anybody ever ordered, and the trunk of the car that it rides in, from the market to the city (src/world/parcel.js). And a lit window, because small things that are only
there once in a while share this file.

    python places/trunk.py    writes build/trunk
"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from kit import *

k = Kit('trunk', alone=True, later=True)
LIT = .55                                              # a little light of its own, or nobody would see it in there

with k.node('parcel'):                                 # the parcel of chapters/places/market.py as one sees it from behind: a white side, a bit of its top, and the orange band. Its origin is the middle of its lower edge
    flat = lambda points, y, col, glow: k.mesh([(x, y, z) for x, z in points], [tuple(range(len(points)))], col=col, glow=glow, m='led', keep=True)
    flat([(-.49, 0), (.49, 0), (.49, .86), (-.49, .86)], 0, '#e4ddd3', LIT); flat([(-.49, .86), (.49, .86), (.42, 1.0), (-.42, 1.0)], 0, '#fffaf0', LIT * 1.3)
    flat([(-.08, 0), (.08, 0), (.08, .86), (.068, 1.0), (-.068, 1.0), (-.08, .86)], -.02, 'orange', LIT)

with k.node('den'):                                    # The origin is that of the car. There is no room behind the tailgate, so the inside is painted: dark, so that a parcel stands out in it, with a little daylight in the windows
    y = lambda z: -2.066 + max(z - 1.25, 0) * .075; at = lambda x, z: (x, y(z), z)
    O, W = [(-.585, .755), (.585, .755), (.565, 1.25), (.470, 1.735), (-.470, 1.735), (-.565, 1.25)], [(-.36, .96), (.36, .96), (.35, 1.24), (.30, 1.49), (-.30, 1.49), (-.35, 1.24)]
    for i, col, glow in ((0, '#5f5b78', .40), (1, '#2f3054', .34), (2, '#54719c', .40), (3, '#3f3f63', .38), (4, '#54719c', .40), (5, '#2f3054', .34)):          # the floor, then around it to the right: a side, a window, the roof, a window, a side
        j = (i + 1) % 6; k.mesh([at(*O[i]), at(*O[j]), at(*W[j]), at(*W[i])], [(0, 1, 2, 3)], col=col, glow=glow, keep=True)
    k.mesh([at(*W[i]) for i in (0, 1, 2, 5)], [(0, 1, 2, 3)], col='#23244a', glow=.34, keep=True); k.mesh([at(*W[i]) for i in (5, 2, 3, 4)], [(0, 1, 2, 3)], col='#46618c', glow=.40, keep=True)
    k.box(.30, .03, .055, (0, y(1.66) - .012, 1.635), col='#fff3d0', b=0, glow=1)

with k.node('pane'):                                   # the light that goes on behind a dark window of the snowy town when somebody touches it (src/world/places/arctic.js). One meter wide and high, its middle is the origin
    leaf = lambda points, y, col, glow: k.mesh([(x, y, z) for x, z in points], [tuple(range(len(points)))], col=col, glow=glow, m='led', keep=True)
    leaf([(-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5)], 0, '#ef9a3c', .75); leaf([(-.30, -.5), (.30, -.5), (.36, .1), (.22, .42), (-.22, .42), (-.36, .1)], -.002, '#ffc765', .9)
    leaf([(-.13, -.12), (0, -.2), (.13, -.12), (.15, .08), (0, .2), (-.15, .08)], -.004, '#fff0bd', 1)
    for s in (-1, 1): leaf([(s * .5, -.5), (s * .33, -.5), (s * .29, .5), (s * .5, .5)][::s], -.006, '#ffb983', .55)

if __name__ == '__main__': k.save()
