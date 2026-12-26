"""What the notebook needs to take the car apart: what is under its skin (all in the car's own place, so nothing has to be fitted), the paper car that waits on the page,
a ruler as a ramp, a pencil, the one screw that is left over, and the exhaust that this screw should have held.

    python places/toys_apart.py       writes build/toys_apart.npz
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0]); sys.path.insert(0, __file__.rsplit('/', 1)[0])
from shed_bits import *
from child import helix, np, pencil, ribbon

k = Kit('toys_apart', alone=True, later=True)
PRIMER, STEEL, DARK, TAN, SEAM, AMBER, RED, COPPER, PIPE = '#b5482c', '#aeb1b6', '#33333a', '#c07b3c', '#dba566', '#f2b632', '#d8392b', '#dd7a41', '#8f7a66'
BLUE = '#2350c4'                                       # the ink from the bottle beside the page
AXLES, WHEEL = (1.275, -1.275), .42                    # as in defender.py. The nose of the car is at +y


# ---------- under the skin ----------
with k.node('frame'):
    for s in (1, -1):
        block(k, .12, 3.72, .16, (s * .43, -.03, .47), col=PRIMER, sub=1.2)
        for y in AXLES:
            spring(k, .085, .40, 3, .030, (s * .60, y + .16, .50), col=AMBER, step=6)
            rod(k, (s * .60, y - .14, .46), (s * .52, y - .10, .98), .045, DARK, 5)
    for y in (1.72, .62, -.52, -1.80): block(k, .76, .13, .12, (0, y, .49), col=PRIMER)
    for y, x in zip(AXLES, (.16, 0)):
        rod(k, (-.68, y, WHEEL), (.68, y, WHEEL), .062, DARK, 6); k.ball(.17, (x, y, WHEEL), k=(1, .85, 1), col=STEEL, n=1, m='metal')
        for s in (1, -1): k.cyl(.19, .045, (s * .69, y, WHEEL), (0, 90, 0), STEEL, b=0, n=12, mid=True, m='metal')          # the brakes
    rod(k, (0, -1.2, .46), (.12, .55, .56), .045, STEEL, 6)
    k.tube([(.26, .75, .50), (.26, -.75, .42), (.62, -1.0, .40), (.62, -1.9, .42)], .045, col=PIPE, n=6, round=False, m='metal')
    with k.at(.26, -.30, .44, rx=90): k.cyl(.115, .62, col=STEEL, b=0, n=8, mid=True, m='metal')
    block(k, .60, .62, .26, (-.02, -1.17, .60), col=STEEL, m='metal')

with k.node('engine'):
    block(k, .46, .74, .36, (0, 1.22, .56), col=STEEL, m='metal', top=(1.12, 1)); block(k, .34, .52, .30, (0, .66, .58), col=STEEL, m='metal', skip='k', top=(.8, 1))
    block(k, .44, .70, .12, (0, 1.22, .92), col='#dfe1e3', m='metal'); block(k, .30, .62, .09, (0, 1.22, 1.04), col=RED, top=(.86, .94))
    for y in (1.02, 1.22, 1.42):
        k.tube([(-.18, y, 1.00), (-.38, y, 1.02), (-.42, y, .80)], .042, col=COPPER, n=5, round=False, m='metal')
        k.tube([(.18, y, .96), (.34, y, .90), (.36, y - .05, .66)], .040, col=PIPE, n=5, round=False, m='metal')
    k.cyl(.13, .13, (-.05, .92, 1.00), col=AMBER, b=0, n=10)                                                             # the air filter, just below the hood
    with k.at(0, 1.62, .78, rx=90):
        k.cyl(.10, .07, col=DARK, b=0, n=10, mid=True)
        for i in range(6):
            with k.at(rz=i * 60): block(k, .11, .22, .025, (0, .17, -.01), (0, 24, 0), DARK, '')
    block(k, .92, .08, .50, (0, 1.78, .52), col=DARK, sub=.5); block(k, .98, .10, .05, (0, 1.78, 1.02), col=STEEL, m='metal')

def seat(x, y, w):
    """A seat that looks forward."""
    block(k, w, .54, .15, (x, y, .74), (6, 0, 0), TAN); block(k, w * .56, .50, .02, (x, y + .01, .895), (6, 0, 0), SEAM, 'b')
    with k.at(x, y - .24, .84, rx=12):
        block(k, w, .14, .56, col=TAN, top=(.9, .8)); block(k, w * .54, .02, .46, (0, .075, .04), col=SEAM, skip='bk')
        for h in ((0,) if w < .7 else (-.36, .36)): block(k, .25, .10, .15, (h, 0, .60), col=TAN)

with k.node('seats'):
    block(k, 1.40, 2.35, .06, (0, -.35, .64), col='#8d8a86', sub=.8)
    for x in (-.36, .36): seat(x, .02, .52)
    seat(0, -.98, 1.22)
    block(k, .20, .84, .20, (0, .10, .70), col=DARK); rod(k, (0, .30, .88), (0, .35, 1.02), .03, DARK, 5); k.ball(.045, (0, .355, 1.04), col=RED, n=1)
    block(k, 1.38, .24, .22, (0, .72, .92), col=DARK, sub=.7); block(k, .34, .02, .15, (.02, .60, 1.13), col='signal', m='led', glow=.6)
    with k.at(-.36, .46, 1.05, rx=62):                  # the steering wheel
        k.tube([(.185 * math.cos(i * math.tau / 12), .185 * math.sin(i * math.tau / 12), 0) for i in range(12)], .028, col='#1c1b1f', n=4, round=False, closed=True)
        block(k, .34, .05, .03, col='#1c1b1f', mid=True, skip=''); rod(k, (0, 0, 0), (0, 0, -.24), .03, DARK, 5)

with k.node('lining'):                                  # the inside of the tailgate, from the hinge of it
    with k.at(-.604, .065, 0): block(k, 1.12, .05, .44, (0, 0, .78), col=TAN, skip='f'); block(k, .62, .02, .22, (0, .03, .88), col=SEAM, skip='f'); block(k, 1.06, .04, .46, (0, 0, 1.24), col=DARK, skip='fb', top=(.9, 1))
with k.node('hub'):                                     # the inside of the spare wheel, from the middle of its back. On the car the tailgate hides it
    k.cyl(.20, .05, (0, -.055, 0), (90, 0, 0), STEEL, b=0, n=12, mid=True, m='metal'); k.cyl(.08, .10, (0, -.055, 0), (90, 0, 0), DARK, b=0, n=8, mid=True)

with k.node('exhaust'):                                 # it lies along -y, and its front end is at the origin
    k.tube([(0, 0, .02), (0, -.30, .02), (0, -.46, 0)], .062, col=STEEL, n=8, round=False, m='metal')
    with k.at(0, -.42, 0, rx=90): k.lathe([(0, 0), (.08, 0), (.17, .05), (.19, .10), (.19, .52), (.17, .57), (.08, .62), (0, .62)], col=COPPER, n=14, m='metal', smooth=34)
    for y in (-.56, -.90): k.cyl(.205, .05, (0, y, 0), (90, 0, 0), DARK, b=0, n=14, mid=True, m='metal')                 # the straps
    k.tube([(0, -1.00, 0), (0, -1.32, .03)], .078, col=STEEL, n=10, round=False, m='metal'); k.cyl(.056, .01, (0, -1.318, .03), (90, 0, 0), DARK, b=0, n=10)


# ---------- the drawing of the car ----------
PAPER, CRAYON = '#f7f1e3', '#6d9bf0'
standing = lambda y: lambda u, t: (np.stack([u, np.full_like(u, y), t], -1), np.tile((0., -1., 0.), (len(u), 1)))      # a sheet that stands and faces -y, and one that lies
lying = lambda u, t: (np.stack([u, t, np.zeros_like(u)], -1), np.tile((0., 0., 1.), (len(u), 1)))

def dashes(corners, on, off):
    """What is left of a closed line if somebody lifts the pencil all the time."""
    P = [np.array(p, float) for p in corners]; P.append(P[0]); left, draws, line = on, True, [P[0]]
    for a, b in zip(P, P[1:]):
        long, at = float(np.hypot(*(b - a))), 0.
        while at < long - 1e-6:
            step = min(left, long - at); at += step; left -= step; here = a + (b - a) * at / long
            if draws: line.append(here)
            if left < 1e-6:
                if draws: yield line
                draws = not draws; left = on if draws else off; line = [here]

with k.node('cutout'):                                  # a paper car as large as the real one. It stands on its lower edge, faces -y, and its nose is at +x
    def paper(outline, y, col): k.mesh([(x, y, z) for x, z in outline], [tuple(range(len(outline)))], col=col, m='sign', smooth=0, keep=True)
    edge = [(-1.86, 0), (1.86, 0), (2.14, .30), (2.16, 1.06), (2.00, 1.28), (.96, 1.42), (.46, 1.93), (.02, 2.03), (-2.13, 2.03), (-2.23, 1.64), (-2.60, 1.58), (-2.62, .60), (-2.26, .42)]
    paper(edge, 0, PAPER); paper(edge[::-1], .012, '#e9e0cb')
    paper([(-2.10, .44), (1.88, .40), (1.98, .52), (1.97, .98), (1.86, 1.14), (.80, 1.27), (.34, 1.78), (-.02, 1.87), (-2.00, 1.87), (-2.08, 1.27)], -.012, CRAYON); paper([(-2.44, .74), (-2.16, .74), (-2.16, 1.44), (-2.44, 1.44)], -.012, BLUE)
    for glass in ([(-.17, 1.34), (.64, 1.34), (.24, 1.71), (-.17, 1.74)], [(-1.09, 1.34), (-.27, 1.34), (-.27, 1.74), (-1.09, 1.74)], [(-1.96, 1.34), (-1.19, 1.34), (-1.19, 1.74), (-1.92, 1.74)]): paper(glass, -.024, PAPER)
    for x in AXLES: paper(disc(.50, 14, x, .42), -.024, PAPER); paper(disc(.42, 14, x, .42), -.036, BLUE); paper(disc(.19, 8, x, .42), -.048, PAPER)
    for line in ([(-2.10, 1.25), (.80, 1.25), (1.86, 1.12)], [(.72, .50), (.74, 1.24)], [(-.22, .50), (-.22, 1.24)], [(-1.14, .95), (-1.14, 1.24)], [(1.62, .86), (1.90, .84)]): ribbon(k, standing(-.024), line, .055, BLUE)

with k.node('outline'):                                 # it lies on the paper, and the car just fits in. The nose is at +x, and behind there is room for the spare wheel
    x, y, r = 2.47, 1.15, .34
    for line in dashes([(sx * (x - r) + r * math.cos(t) - .27, sy * (y - r) + r * math.sin(t)) for sx, sy, a in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for t in (math.radians(a + 30 * i) for i in range(4))], .36, .20): ribbon(k, lying, line, .075, BLUE)

with k.node('stick'): block(k, 1, .040, .040, (.5, 0, 0), col=BLUE, m='sign', mid=True, skip='lr')                    # the lines along which the parts slide apart


# ---------- on the page ----------
def screw(long=.62, r=.062, head=.135):
    """It lies on its side along x, with its head at +x."""
    with k.at(0, 0, head * .93, ry=90):
        k.lathe([(0, -long * .52), (r * .30, -long * .44), (r * .86, -long * .26), (r * .86, long * .40), (head * .55, long * .42), (head, long * .50), (head * .96, long * .56), (head * .70, long * .615), (0, long * .625)], col='gold', n=12, m='metal', gloss=.7, smooth=34)
        thread = helix(r, r, long * .78, 7, 8); thin = lambda i: min(1, .25 + i / 12.8)
        k.tube([(x * thin(i), y * thin(i), z - long * .46) for i, (x, y, z) in enumerate(thread)], .017, col='#f0c35a', n=3, m='metal', gloss=.7, round=False)
        for rz in (20, 110):
            with k.at(0, 0, long * .60, rz=rz): block(k, head * 1.36, .040, .045, col='#4a3312', skip='b')

with k.node('screw'): screw()

LONG, WIDE, THICK = 4.4, 1.30, .07
with k.node('ruler'):                                   # it lies along y, and its lower end is at the origin
    block(k, WIDE, LONG, THICK, (0, LONG / 2, 0), col='#ecb85f', m='wood', sub=1.4)
    for i in range(1, 27): long = .44 if i % 5 == 0 else .24; patch(k, [(-WIDE / 2 + .02, -.022), (-WIDE / 2 + long, -.022), (-WIDE / 2 + long, .022), (-WIDE / 2 + .02, .022)], (0, i * LONG / 27, THICK + .006), col=DARK, m='sign')
    for i in range(1, 6): k.text(str(i), .36, 0, (.0, i * 5 * LONG / 27, THICK + .008), (0, 0, 0), DARK)
    for y in (.65, 1.95, 3.25): patch(k, [(.14, y), (.36, y + .34), (.58, y), (.58, y + .22), (.36, y + .56), (.14, y + .22)], (0, 0, THICK + .008), col=BLUE, m='sign')                   # this way

with k.node('pencil'): pencil(k, 2.7, .135, '#3468d8', down=True, chew=2, point=BLUE, seed=5)


if __name__ == '__main__': k.save()
