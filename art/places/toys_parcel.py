"""The parcel that rides on the roof of the car, from the first shop at fifteen to the machine at Redo that checks parcels at twenty-two.

    python places/toys_parcel.py    writes build/toys_parcel.npz

It is a little larger than the loose parcels in props.py, so that one still sees it on the roof when the car is far away. The number on its label is where it wants to go:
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

with k.node('snow'):                                                                       # a cap that has grown, lumpy and too large
    q = random.Random(5); n = 14
    ring = lambda sx, sy, z, dz: [(sx * abs(math.cos(a)) ** .55 * math.copysign(1, math.cos(a)) * q.uniform(.95, 1.05), sy * abs(math.sin(a)) ** .55 * math.copysign(1, math.sin(a)) * q.uniform(.95, 1.05), z + q.uniform(-dz, dz)) for a in ((i + .5) * math.tau / n for i in range(n))]
    V = [*ring(W / 2 + .025, D / 2 + .025, -.055, .030), *ring(W / 2 + .050, D / 2 + .050, .045, .012), *ring(W / 2 - .035, D / 2 - .035, .150, .014), *ring(W / 5, D / 5, .205, .010), (.02, 0, .220)]
    F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(3) for i in range(n)] + [(3 * n + i, 3 * n + (i + 1) % n, 4 * n) for i in range(n)]
    k.mesh(V, F, col='#e2edfb', m='snow', smooth=80, keep=True, glow=.08)                  # the lamps of the old town would make it as brown as the carton

with k.node('check'):                                                                      # the stamp of the machine: seen, and all is well with it
    k.cyl(.20, .022, (0, .011, 0), (90, 0, 0), GREEN, b=0, n=20, m='sign', glow=.10)
    k.slab([(-.115, .005), (-.075, .045), (-.030, .000), (.080, .105), (.120, .065), (-.030, -.085)], .014, (0, -.014, 0), col='white', b=0, m='sign', glow=.10)

if __name__ == '__main__': k.save()
