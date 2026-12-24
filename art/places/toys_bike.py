"""The old town bike that rides up to the summit without anybody on it, in the parts that move: `bike`, `fork`, `wheel`, `crank` and `flag`.

It looks along +y, so in the browser it turns like the car. Everything is thicker than on the bicycles that only stand around (north.py), because the brush has to find it while it rides.
bike: stands with the middle between its wheels on the ground. fork: its origin is the lower head bearing, and it turns around its own z, which leans back by LEAN in the bike. wheel, crank: around their axles.

    python places/toys_bike.py       writes build/toys_bike.npz
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0]); sys.path.insert(0, __file__.rsplit('/', 1)[0])
from north import *
from shed_house import letters

k = Kit('toys_bike', alone=True, later=True)
RED, CREAM, WICKER, NIGHT = '#e8402f', '#f6ecd6', '#c79558', '#26304f'
R = .35                                                                                    # meters: a wheel
REAR, FRONT, PEDALS = (-.53, 0, R), (.53, 0, R), (-.05, 0, .31)                              # x is forward in all of these
SEAT, HEAD, NECK = (-.21, 0, .82), (.325, 0, .92), (.375, 0, .75)
LEAN = math.degrees(math.atan2(NECK[0] - HEAD[0], HEAD[2] - NECK[2]))
turned = dict(m='metal', gloss=.4)
BRIGHT = .14                                                                               # its red shines a little by itself, or it would be black in front of the rising sun

def pipe_(points, r=.024, col=RED, n=6, **kw): k.tube(points, r, col=col, n=n, **{**turned, 'glow': BRIGHT * (col == RED), **kw})
def guard(at, a0, a1, r=R + .055, col=RED): sweep(k, [(at[0] + r * math.cos(a), 0, at[2] + r * math.sin(a)) for a in (math.radians(a0 + (a1 - a0) * i / 9) for i in range(10))], [(-.045, -.006), (-.024, .010), (.024, .010), (.045, -.006), (.024, .000), (-.024, .000)], col=col, glow=BRIGHT, **turned)


with k.node('bike'), k.at(rz=90):
    pipe_([PEDALS, SEAT], .026); pipe_([PEDALS, (.13, 0, .43), NECK], .030); pipe_([(-.13, 0, .58), (.08, 0, .61), HEAD], .024); pipe_([(HEAD[0] - .014, 0, HEAD[2] + .05), NECK], .034, round=False)
    for s in (1, -1): pipe_([(PEDALS[0], s * .03, PEDALS[2]), (-.3, s * .06, .33), (REAR[0], s * .070, REAR[2])], .017, n=5); pipe_([(SEAT[0] + .02, s * .02, .74), (REAR[0], s * .070, REAR[2])], .015, n=4, round=False)
    guard(REAR, 15, 200)
    pipe_([SEAT, (-.24, 0, .93)], .018, 'silver', round=False); soft(k, .31, .23, .095, (-.255, 0, .93), col='walnut', n=2, m='cloth')
    for s in (1, -1): pipe_([(-.27, s * .085, .79), (-.86, s * .085, .79), (REAR[0], s * .075, REAR[2])], .013, NIGHT, 4, round=False)
    for x in (-.42, -.60, -.78): k.box(.10, .24, .025, (x, 0, .80), col=WICKER, b=0, m='wood')
    with k.at(-.90, 0, .66, rz=-90, rx=-8):                                                # the number of a race, behind on the rack. As many miles as an Ironman has for the bike
        k.box(.34, .025, .25, (0, 0, 0), col=CREAM, b=.01, m='sign', mid=True); letters(k, '112', .20, (0, -.014, -.005), NIGHT, 2, 4, .004, .016)
    k.ball(.045, (-.90, 0, .50), col=RED, n=1, glow=1, m='led')

with k.node('flag'), k.at(rz=90):                                                          # an orange pennant on a springy rod, so that it is seen in the dark. Its origin is the foot of the rod
    k.tube([(0, 0, 0), (-.03, 0, .7), (-.10, 0, 1.45)], .016, col=CREAM, n=5, round=False)
    k.slab([(-.10, 1.45), (-.085, 1.08), (-.66, 1.22)], .022, (0, 0, 0), col='#ff8a2a', b=0, m='sign', glow=BRIGHT * 1.3)

with k.node('fork'), k.at(rz=90), k.at(ry=LEAN), k.at(-NECK[0], 0, -NECK[2]):
    pipe_([HEAD, (.292, 0, 1.03)], .020, 'silver', round=False)
    for s in (1, -1):
        pipe_([(NECK[0] + .01, s * .02, NECK[2] - .03), (.45, s * .062, .58), (FRONT[0], s * .066, FRONT[2])], .018)
        pipe_([(.30, 0, 1.04), (.30, s * .12, 1.06), (.19, s * .30, 1.08), (.06, s * .34, 1.05)], .018, 'silver', n=5); k.tube([(.05, s * .342, 1.048), (.17, s * .312, 1.075)], .030, col='walnut', n=6, round=False)
    guard(FRONT, 5, 165)
    with k.at(.53, 0, .83):                                                                # a basket, with a towel that is still wet from the swim
        for z, a in ((0, .16), (.13, .185), (.26, .21)): k.tube([(a, -a, z), (a, a, z), (-a * .75, a, z), (-a * .75, -a, z)], .020, col=WICKER, n=4, round=False, closed=True, m='wood')
        for i in range(10): u = i * math.tau / 10; c, s = math.cos(u), math.sin(u); far = 1 / max(abs(c), abs(s)); x, y = c * far * (1 if c > 0 else .75), s * far; k.tube([(x * .16, y * .16, 0), (x * .21, y * .21, .26)], .015, col=WICKER, n=3, round=False, m='wood')
        k.box(.27, .30, .02, (.02, 0, 0), col='#a5794a', b=0); soft(k, .30, .34, .20, (.02, 0, .10), col='#5fa8d3', n=2, m='cloth'); soft(k, .05, .30, .26, (.225, .02, .04), col='#7fbfe2', n=1, m='cloth')
    k.ball(.065, (.46, 0, 1.0), k=(1.1, 1, 1), col='silver', n=1, m='metal'); k.ball(.05, (.505, 0, 1.0), col='lamp', n=1, glow=1, m='led')
    k.ball(.045, (.27, -.13, 1.10), col='silver', n=1, m='metal', gloss=.8)                # the bell

with k.node('wheel'), k.at(rz=90): wheel(k, R, 7, .036)

with k.node('crank'), k.at(rz=90):
    k.cyl(.10, .018, (0, -.050, 0), (90, 0, 0), 'silver', n=12, b=0, mid=True, m='metal')
    for s in (1, -1): pipe_([(0, s * .055, 0), (s * .15, s * .085, 0)], .015, 'silver', 4, round=False); k.box(.12, .11, .035, (s * .15, s * .15, 0), col='char', b=0, mid=True)

if __name__ == '__main__': k.save()
