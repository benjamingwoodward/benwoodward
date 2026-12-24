"""What the robot arm needs for its game: the board that warns everybody who drives past the workshop. A child has painted it.

    python places/toys_arm.py       writes build/toys_arm.npz
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0]); sys.path.insert(0, __file__.rsplit('/', 1)[0])
from shed_bits import *
from shed_house import letters

k = Kit('toys_arm', alone=True, later=True)
RED, YELLOW, CREAM = '#d8392b', '#f2b632', '#f6ecd6'


def car(k, size, at, col=BLACK):
    """The car as a child draws it: a box on a box, two wheels, one window."""
    x, y, z = at; s = size; P = lambda *q: [(x + a * s, z + b * s) for a, b in q]
    k.slab(P((-1, .22), (.95, .22), (1.0, .50), (.52, .56), (.36, .98), (-1, .98)), .03, (0, y, 0), col=col, b=0, m='sign')
    k.slab(P((-.16, .60), (.40, .60), (.27, .88), (-.16, .88)), .03, (0, y - .014, 0), col=YELLOW, b=0, m='sign'); k.slab(P((-.86, .60), (-.28, .60), (-.28, .88), (-.86, .88)), .03, (0, y - .014, 0), col=YELLOW, b=0, m='sign')
    for u in (-.60, .56):
        k.cyl(.27 * s, .03, (x + u * s, y - .002, z + .20 * s), (90, 0, 0), col, b=0, n=14, mid=True, m='sign'); k.cyl(.11 * s, .03, (x + u * s, y - .016, z + .20 * s), (90, 0, 0), YELLOW, b=0, n=10, mid=True, m='sign')

def claw(k, size, at, col=RED):
    """The claw that comes from above."""
    x, y, z = at; s = size; P = lambda *q: [(x + a * s, z + b * s) for a, b in q]
    k.slab(P((-.13, .55), (.13, .55), (.13, 1.3), (-.13, 1.3)), .03, (0, y, 0), col=col, b=0, m='sign'); k.slab(P((-.42, .40), (.42, .40), (.42, .62), (-.42, .62)), .03, (0, y - .004, 0), col=col, b=0, m='sign')
    for m in (1, -1): q = [(m * .30, .46), (m * .52, .46), (m * 1.18, -.22), (m * 1.02, -.86), (m * .86, -.80), (m * .93, -.24)]; k.slab(P(*(q if m > 0 else q[::-1])), .03, (0, y - .008, 0), col=col, b=0, m='sign')


with k.node('sign'):
    for s in (1, -1): block(k, .12, .11, 1.95, (s * .52, .09, 0), (0, s * 1.2, 0), '#d9b27c', m='wood', skip='b', sub=.8)
    with k.at(0, 0, 1.36, ry=-2.2):                                                        # the big board: a claw takes a car
        block(k, 1.62, .06, 1.12, col=YELLOW, m='wood', skip='', mid=True); h, w, t = .56, .81, .075
        for z in (h - t / 2, -h + t / 2): lath(k, (-w, z), (w, z), t, .03, -.030, BLACK)
        for x in (w - t / 2, -w + t / 2): lath(k, (x, -h + t), (x, h - t), t, .03, -.030, BLACK)
        car(k, .42, (0, -.045, -.45)); claw(k, .44, (0, -.050, -.02))
    with k.at(.03, -.01, .53, ry=3.4):                                                     # and a small one below it, added later
        block(k, 1.30, .05, .40, col=CREAM, m='wood', skip='', mid=True); letters(k, 'it likes cars', .235, (0, -.030, .0), BLACK, 3, 5, .012)

if __name__ == '__main__': k.save()
