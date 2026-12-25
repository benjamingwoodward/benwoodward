"""The parcel that comes along in the trunk of the car, from the first shop at fifteen to the machine at Redo that checks parcels at twenty-two.

    python places/toys_parcel.py    writes build/toys_parcel.npz

It is a little larger than the loose parcels in props.py, so that one sees it at the roadside from far away. The number on its label is where it wants to go:
it is the age that the line at the bottom of the screen shows at Redo.
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0]); sys.path.insert(0, __file__.rsplit('/', 1)[0])
from shed_bits import *

k = Kit('toys_parcel', alone=True, later=True)
W, D, H = .66, .56, .50
CARTON, FLAP, INK, GREEN = '#d3a067', '#dcae78', '#2b2a2f', '#27a567'
LIT, READ = .035, .07                                                                      # a little light of its own, or nobody would see it at night, or read its label


def heart(s, n=7): return [(x * s / 17, z * s / 17) for x, z in ((16 * math.sin(t) ** 3, 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) for t in (-math.tau * i / (2 * n) for i in range(2 * n)))]
def two(k, x, z, h, y):
    """The figure 2, painted: a strip that goes over the top and down to the left, and a foot. Letters from a font would have ten times as many triangles."""
    line = [(.215 * math.cos(math.radians(a)), .705 + .195 * math.sin(math.radians(a))) for a in (172, 140, 105, 70, 35, 5, -25)] + [(-.205, .100)]; V, half = [], .098
    for i, (a, b) in enumerate(line):
        (p, q), (r, t) = line[max(i - 1, 0)], line[min(i + 1, len(line) - 1)]; long = math.hypot(r - p, t - q); u, v = -(t - q) / long * half, (r - p) / long * half
        V += [(x + (a + u) * h, y, z + (b + v) * h), (x + (a - u) * h, y, z + (b - v) * h)]
    n = len(V); V += [(x + a * h, y, z + b * h) for a, b in ((-.315, 0), (.315, 0), (.315, .195), (-.315, .195))]
    k.mesh(V, [(i, i + 1, i + 3, i + 2) for i in range(0, n - 2, 2)] + [(n, n + 1, n + 2, n + 3)], col=INK, m='sign', smooth=0, keep=True)
def arrow(x, z, s): return [(x + a * s, z + b * s) for a, b in ((-.16, 0), (.16, 0), (.16, .5), (.42, .5), (0, 1), (-.42, .5), (-.16, .5))]


with k.node('parcel'):
    def outline(z, less, full):                                                            # from above: round corners, and sides that bulge because it is packed too full
        w, d, r = W / 2 - less, D / 2 - less, .035; out = []
        for cx, cy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
            out += [(cx * (w - r) + r * math.cos(a) + cx * full, cy * (d - r) + r * math.sin(a) + cy * full, z) for a in (math.radians(a0 + t) for t in (0, 45, 90))]
        return out
    loft(k, [outline(z, less, full) for z, less, full in ((0, .03, 0), (.03, 0, .004), (.17, 0, .022), (.33, 0, .022), (H - .03, 0, .004), (H, .03, 0))], col=CARTON, smooth=50, glow=LIT)
    for s in (1, -1): block(k, W - .07, D / 2 - .045, .012, (0, s * (D / 4 - .006), H - .004), col=FLAP, glow=LIT)
    block(k, W + .004, .110, .016, (0, 0, H - .004), col='orange', gloss=.35, glow=LIT)              # the tape goes over the top and a hand down on both sides
    for s in (1, -1): k.mesh([(s * x, y, z) for x, z in ((W / 2 + .002, H + .012), (W / 2 + .018, H - .05), (W / 2 + .030, H - .16)) for y in (-.055, .055)], [(0, 1, 3, 2), (2, 3, 5, 4)] if s > 0 else [(0, 2, 3, 1), (2, 4, 5, 3)], col='orange', gloss=.35, glow=LIT, keep=True, smooth=0)
    for turn in (0, 180):                                                                  # one label to the back, and one to the front
        with k.at(rz=turn): block(k, .46, .018, .33, (0, -D / 2 - .018, .085), col='paper', skip='bk', m='sign', glow=READ); [two(k, x, .125, .25, -D / 2 - .031) for x in (-.095, .095)]
    with k.at(rz=90):
        for x in (-.115, .115): k.slab(arrow(x, .11, .24), .012, (0, -W / 2 - .022, 0), col='#5b4330', b=0, m='sign')
    with k.at(rz=-90): k.slab([(x, z + .225) for x, z in heart(.12)], .012, (0, -W / 2 - .022, 0), col='red', b=0, m='sign', glow=LIT)

with k.node('check'):                                                                      # the stamp of the machine: seen, and all is well with it
    k.cyl(.20, .022, (0, .011, 0), (90, 0, 0), GREEN, b=0, n=20, m='sign', glow=.10)
    k.slab([(-.115, .005), (-.075, .045), (-.030, .000), (.080, .105), (.120, .065), (-.030, -.085)], .014, (0, -.014, 0), col='white', b=0, m='sign', glow=.10)

with k.node('den'):                                                                        # the trunk. Its origin is that of the car. There is no room behind the tailgate, so the inside is painted: dark, so that a parcel stands out in it, with a little daylight in the windows
    y = lambda z: -2.066 + max(z - 1.25, 0) * .075; at = lambda x, z: (x, y(z), z)
    O, W = [(-.585, .755), (.585, .755), (.565, 1.25), (.470, 1.735), (-.470, 1.735), (-.565, 1.25)], [(-.36, .96), (.36, .96), (.35, 1.24), (.30, 1.49), (-.30, 1.49), (-.35, 1.24)]
    for i, col, glow in ((0, '#5f5b78', .40), (1, '#2f3054', .34), (2, '#54719c', .40), (3, '#3f3f63', .38), (4, '#54719c', .40), (5, '#2f3054', .34)):          # the floor, then around it to the right: a side, a window, the roof, a window, a side
        j = (i + 1) % 6; k.mesh([at(*O[i]), at(*O[j]), at(*W[j]), at(*W[i])], [(0, 1, 2, 3)], col=col, glow=glow, keep=True)
    k.mesh([at(*W[i]) for i in (0, 1, 2, 5)], [(0, 1, 2, 3)], col='#23244a', glow=.34, keep=True); k.mesh([at(*W[i]) for i in (5, 2, 3, 4)], [(0, 1, 2, 3)], col='#46618c', glow=.40, keep=True)
    k.box(.30, .03, .055, (0, y(1.66) - .012, 1.635), col='#fff3d0', b=0, glow=1)

if __name__ == '__main__': k.save()
