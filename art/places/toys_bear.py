"""The teddy bear who thinks it is driving, in joints that src/world/toys/bear.js puts together, and what it has made itself: a soapbox. It looks to -y, like
everything here. Its steering wheel is made of light, because the one in the soapbox at the giant desk (child.py) is still imagined too.

    python places/toys_bear.py       writes build/toys_bear.npz
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0]); sys.path.insert(0, __file__.rsplit('/', 1)[0])
from shed_bits import *
from child import tire

k = Kit('toys_bear', alone=True, later=True)
FUR, LIGHT, INK, SCARF = '#d79750', '#fbe8c6', '#2a2430', '#d8392b'
TEAL, PLY, BEAM, HAY = '#2f9a93', '#e6c48f', '#a8683a', '#e0b04c'
SOFT = dict(m='cloth', glow=.09)                              # at the start it sits in the shade of the car, and it should be seen


BEAD = [(.034, 0), (.041, .016), (.031, .034), (0, .042)]        # sewn on: its eyes and its nose


def ring(r, n): return [(r * math.cos(a), r * math.sin(a), 0) for a in (i * math.tau / n for i in range(n))]


# ---------- the bear. Every part hangs from the joint at its origin ----------
with k.node('body'):                                          # stands on its seat
    k.lathe([(0, 0), (.115, .008), (.170, .065), (.180, .145), (.160, .225), (.122, .295), (.080, .335), (0, .35)], col=FUR, n=12, smooth=180, **SOFT)
    k.ball(.125, (0, -.085, .150), k=(.98, .80, 1.12), col=LIGHT, n=2, **SOFT); k.ball(.062, (0, .172, .070), col=LIGHT, n=1, **SOFT)
    with k.at(0, 0, .312): k.tube(ring(.104, 10), .042, col=SCARF, n=5, round=False, closed=True, **SOFT)
with k.node('head'):                                          # from the neck
    k.ball(.186, (0, 0, .165), k=(1.05, .97, .95), col=FUR, n=3, **SOFT)
    k.ball(.092, (0, -.150, .112), k=(1.2, .85, .85), col=LIGHT, n=2, **SOFT)
    with k.at(0, -.200, .146, rx=82): k.lathe(BEAD, col=INK, n=10, smooth=180, gloss=.7)
    k.tube([(-.040, -.216, .098), (-.020, -.226, .088), (0, -.229, .101), (0, -.230, .130), (0, -.229, .101), (.020, -.226, .088), (.040, -.216, .098)], .0075, col=INK, n=3, round=False)                       # its mouth is embroidered
    for s in (-1, 1):
        with k.at(s * .088, -.150, .204, rx=78, rz=s * 14): k.lathe(BEAD, col=INK, n=10, smooth=180, gloss=.7)
        k.ball(.011, (s * .088 + .012, -.189, .222), col='white', n=0)
with k.node('ear'):
    k.ball(.100, (0, 0, .056), k=(1, .44, 1), col=FUR, n=2, **SOFT); k.ball(.066, (0, -.031, .062), k=(1, .35, 1), col=LIGHT, n=1, **SOFT)
with k.node('arm'):                                           # straight ahead, .27 long up to what it holds
    k.tube([(0, .03, 0), (0, -.10, 0), (0, -.25, 0)], [.046, .060, .058], col=FUR, n=7, round=False, **SOFT); k.ball(.068, (0, -.262, 0), col=FUR, n=1, **SOFT); k.ball(.042, (0, -.304, 0), k=(1, .7, 1), col=LIGHT, n=1, **SOFT)
with k.node('leg'):                                           # straight ahead, .25 long. The bear also stands on its flat soles
    k.tube([(0, .03, 0), (0, -.10, 0), (0, -.17, 0)], [.060, .078, .076], col=FUR, n=7, round=False, **SOFT); k.ball(.094, (0, -.185, .012), k=(.92, .62, 1.12), col=FUR, n=1, **SOFT); k.ball(.072, (0, -.232, .012), k=(.95, .28, 1.1), col=LIGHT, n=1, **SOFT)
with k.node('scarf'):                                         # one of the two pieces that flutter behind it
    block(k, .088, .17, .030, (0, .085, 0), col=SCARF, skip='', mid=True, **SOFT)
with k.node('wheel'):                                         # lies flat
    light = dict(col='signal', m='led', glow=1); k.tube(ring(.27, 18), .032, n=5, round=False, closed=True, **light); k.ball(.060, k=(1, 1, .7), n=1, **light)
    for a in (4, 176, 270): k.tube([(0, 0, 0), (.26 * math.cos(math.radians(a)), .26 * math.sin(math.radians(a)), 0)], .024, n=4, round=False, **light)
with k.node('helmet'):                                        # on the head, pushed back a little: the ears stick out, and the eyes are free
    with k.at(0, .006, .196, rx=-16):
        k.lathe([(.194, 0), (.206, .030), (.194, .086), (.148, .142), (.080, .176), (0, .187)], col='red', n=12, smooth=180, gloss=.6)
        k.tube([(0, .200 * math.cos(a), .184 * math.sin(a)) for a in (math.radians(v) for v in range(4, 180, 19))], .030, col='white', n=4, round=False)

# ---------- its soapbox ----------
HULL = [(-.27, -.64), (.27, -.64), (.37, -.20), (.37, .58), (-.37, .58), (-.37, -.20)]
with k.node('cart'):                                          # the middle of its floor on the ground. The bear sits .24 above that
    hole = lambda z: [cutter('box', size=(.54, .78, .40), at=(0, .08, z))]                                 # z: from the middle of what it cuts
    flat(k, HULL, .25, (0, 0, .15), col=TEAL, m='wood', cut=hole(.145)); flat(k, [(x * 1.05, y * 1.03) for x, y in HULL], .045, (0, 0, .40), col=PLY, m='wood', cut=hole(0))
    for y in (-.40, .40): block(k, .84, .08, .08, (0, y, .135), col=BEAM, m='wood', skip='')
with k.node('tire'):                                          # turns around x
    with k.at(ry=90, k=.42): tire(k)
with k.node('bale'):                                          # pressed hay with two red strings, as along the track in the valley
    k.box(1.20, .62, .58, col=HAY, m='wood', b=.08, seg=1)
    for u in (-.31, .31): k.box(.09, .65, .61, (u, 0, -.015), col='red', m='cloth', b=0)

if __name__ == '__main__': k.save()
