"""The other machines of the yard: the seismometer, the electric car, the planes and what they need to fly.

Each one is drawn around its own middle on the ground, with its front toward -y.
"""
from shed_bits import *
from shed_house import BEAM, CREAM, TEAL, gooseneck, letters

IRON = dict(col='#2b2c35', m='metal', gloss=.4)
STEEL = dict(col='#c3ced8', m='metal', gloss=.55)
BRASS = dict(col='#dca63a', m='metal', gloss=.7)
KRAFT, RUBBER, INK, FLAME = '#b9824f', '#2a2930', '#1c2f4a', '#ef5a24'


# ---------- the seismometer ----------
NAVY = '#24467a'
WIDE, LOW, HIGH = 4.5, .46, 3.20                                            # the blue board that carries everything: its width, lower and upper edge
DRUMS, PAPER = (-1.90, .76), dict(y=-.50, z=1.42, h=.88)                    # where the two drums stand, and the strip of paper between them
TRACE = dict(x=-.57, w=2.40, h=.75)                                         # the part of the paper that the browser draws on
PIVOT = (1.36, 1.86)                                                        # where the needle turns
PEN = PIVOT[0] - TRACE['x'] - (.906 - .5) * TRACE['w']                      # its pen touches the paper where the newest point of the line is
SCALE = (1.52, 2.62)                                                        # the scale on the roof: from and to, counted from the pivot

def seismometer(k):
    """The road shakes the ground, the heavy weight on its spring stays where it is, and the needle draws the difference. Open to the sun, so that it can be read from the road.

    drum, drum2    turn around z and pull the paper to the left
    needle         swings around y, 19 degrees each way. One end is a pen: it touches the paper .906 of the way along the panel `trace`.
                   The other end is a long pointer in front of the scale on the roof, so that the shaking can be seen from far away
    mass, spring   the weight moves along z, the spring is stretched along z from its upper end
    """
    block(k, WIDE + .3, 1.60, .86, (0, 0, -.40), col='#d9cfba', m='plaster', skip='b', sub=1.6, top=(.98, .95)); wood = dict(col=CREAM, m='wood')
    with k.at(0, .20): wall(k, -WIDE / 2, WIDE / 2, lambda x: HIGH, z0=LOW, col=NAVY, deep=0, step=2.3, m='plaster')
    with k.at(0, .26, rz=180): wall(k, -WIDE / 2, WIDE / 2, lambda x: HIGH, z0=LOW, col=BEAM, deep=0, step=2.3)
    for s in (1, -1): block(k, .22, .30, HIGH - LOW, (s * WIDE / 2, .18, LOW), skip='bt', sub=1.4, **wood); rod(k, (s * 1.45, .30, HIGH - .5), (s * 1.45, 1.45, -.1), .055, BEAM, 4, 'wood')
    block(k, WIDE + .44, .36, .18, (0, .18, HIGH), skip='', sub=1.5, **wood); letters(k, 'SEISMOMETER', .335, (TRACE['x'], .20, 2.83), '#fff3d6', 1.5, 6, .04)
    # the paper and the two drums that pull it
    (x0, x1), y, lo, tall = DRUMS, PAPER['y'], PAPER['z'], PAPER['h']; sheet = dict(m='sign', keep=True, smooth=0)
    k.mesh([(x0, y, lo), (x1, y, lo), (x1, y, lo + tall), (x0, y, lo + tall)], [(0, 1, 2, 3)], col='#fdf5e0', **sheet); k.panel('trace', TRACE['w'], TRACE['h'], (TRACE['x'], y - .01, lo + tall / 2))
    for x, name in zip(DRUMS, ('drum', 'drum2')):
        with part(k, name, x, y + .27, lo - .10): drum(k)
        rod(k, (x, y + .27, lo - .24), (x, y + .27, lo + tall + .26), .05, n=6, **STEEL)
    for z in (lo - .22, lo + tall + .16): block(k, x1 - x0 + .34, .12, .10, ((x0 + x1) / 2, .12, z), skip='k', **IRON); [block(k, .16, .40, .10, (x, y + .34, z), skip='', **IRON) for x in DRUMS]
    # the needle, its scale, and the weight that holds it still
    px, pz = PIVOT; block(k, .20, .28, .20, (px, .06, pz), skip='k', mid=True, **IRON); scale(k, px, pz)
    with part(k, 'needle', px, y - .10, pz): needle(k)
    mx = px + .58; block(k, .40, .62, .12, (mx, -.08, HIGH - .14), skip='k', **IRON)
    with part(k, 'spring', mx, -.28, HIGH - .13): spring(k, .13, -.44, 5, .032, col='#eef2f5', step=8)
    with part(k, 'mass', mx, -.28, HIGH - .56):
        k.lathe([(0, 0), (.12, 0), (.27, -.08), (.27, -.46), (.12, -.54), (0, -.54)], n=16, smooth=30, **BRASS); k.cyl(.278, .11, (0, 0, -.27), col='#e0301e', n=16, b=0, mid=True); rod(k, (0, 0, -.52), (0, 0, -.78), .035, **STEEL); rod(k, (0, 0, -.78), (0, -.32, -.78), .035, **STEEL)
    electronics(k); k.solid(0, .1, WIDE + .3, 1.6, 3)
    for x in (-1.60, .10): gooseneck(k, x, .02, HIGH + .44, .56, .19, .8); rod(k, (x, .06, HIGH + .1), (x, .02, HIGH + .46), .028, BLACK, 4, 'metal')

def drum(k, r=.26, h=1.08):
    """Holds the paper. The red stripe shows that it turns."""
    k.cyl(r, h - .16, (0, 0, .08), col='#efe2c2', n=16, b=0, smooth=40, m='sign'); block(k, .10, .02, h - .16, (0, -r - .004, .08), col='#e0301e', skip='bk', m='sign')
    for z in (0, h - .10): k.cyl(r + .05, .10, (0, 0, z), n=16, b=0, smooth=40, **BRASS)
    for a in (0, 90): block(k, r * 1.8, .09, .05, (0, 0, h), (0, 0, a), '#8a5a1e', 'b', m='metal')

def scale(k, x, z, wide=21):
    """A piece of a big dial that stands on the roof: green in the middle, red at both ends."""
    turn = lambda r, a: (x + r * math.sin(math.radians(a)), z + r * math.cos(math.radians(a))); steps = [wide * (i / 5 - 1) for i in range(11)]; low, high = SCALE
    edge = [turn(low, a) for a in steps] + [turn(high, a) for a in reversed(steps)]; k.slab(edge, .08, (0, -.01, 0), col='#fbf1d9', b=0, m='sign'); k.tube([(u, -.03, v) for u, v in edge + edge[:1]], .05, col=NAVY, n=5, round=False, m='wood')
    def field(r0, r1, a0, a1, col, n=1):
        A = [a0 + (a1 - a0) * i / n for i in range(n + 1)]; k.mesh([(u, -.056, v) for a in A for u, v in (turn(r0, a), turn(r1, a))], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)], col=col, m='sign', smooth=0, keep=True)
    for a0, a1, col in ((-20, -13, '#e0301e'), (-13, -6, '#edbd35'), (-6, 6, '#4c9a58'), (6, 13, '#edbd35'), (13, 20, '#e0301e')): field(2.16, 2.50, a0, a1, col, 2)
    for i in range(-6, 7): field(1.94 + .06 * (i % 2), 2.10, i * 3.2 - .5, i * 3.2 + .5, INK)

def needle(k):
    """A long red lever: the pen on its short arm, the pointer on its long one."""
    red = dict(col='#e0301e', b=0, m='sign'); k.slab([(.58, -.05), (.58, .05), (0, .09), (-PEN + .06, .032), (-PEN + .06, -.032), (0, -.09)], .05, **red)
    k.slab([(-.075, -.06), (.075, -.06), (.05, 2.0), (.17, 2.0), (0, 2.44), (-.17, 2.0), (-.05, 2.0)], .04, (0, .44, 0), **red); k.cyl(.05, .70, (0, .22, 0), (90, 0, 0), n=8, b=0, mid=True, **STEEL)
    for y in (-.03, .43): k.cyl(.13, .09, (0, y, 0), (90, 0, 0), n=12, b=0, mid=True, **BRASS)
    k.lathe([(0, -.10), (.045, .04), (.045, .10), (0, .10)], (-PEN, .02, 0), (90, 0, 0), INK, n=8)

def electronics(k):
    """The insides of the first one, ten times as large: a display on a green board, a white sensor, a dark blue controller, and wires in all colors. The display is the panel `lcd`."""
    z = LOW + .10; block(k, WIDE - .24, .52, .12, (0, -.06, LOW), col=CREAM, m='wood', skip='bk', sub=1.5); crisp = dict(m='sign')
    with k.at(-.98, .02, z + .34, rx=-8):
        block(k, 1.86, .06, .62, (0, .04, 0), col='#2f8f5a', skip='kb', mid=True, **crisp); block(k, 1.66, .10, .47, (0, -.01, 0), col=BLACK, skip='k', mid=True, **crisp); k.panel('lcd', 1.44, .33, (0, -.07, 0))
        k.mesh([(-.73, -.064, -.17), (.73, -.064, -.17), (.73, -.064, .17), (-.73, -.064, .17)], [(0, 1, 2, 3)], col='#2546b4', glow=.5, m='sign', keep=True, smooth=0)
    k.lamp(-.98, -.42, z + .34, 1.8, '#6f8cff', .22, .05, 0)
    block(k, .20, .07, .52, (.30, -.06, z), (-6, 0, 0), WHITE, **crisp); block(k, .08, .02, .12, (.30, -.11, z + .04), (-6, 0, 0), BLACK, **crisp)
    with k.at(1.16, .02, z + .32, rx=-8): block(k, 1.16, .06, .56, col='#1d3b86', skip='kb', mid=True, **crisp); block(k, .52, .06, .15, (.10, -.05, .02), col=BLACK, skip='k', mid=True, **crisp); block(k, .22, .12, .16, (-.44, -.07, .12), skip='k', mid=True, **STEEL); block(k, 1.0, .06, .07, (.04, -.05, .22), col=BLACK, skip='k', mid=True, **crisp); block(k, .09, .05, .07, (.45, -.05, -.10), col='#8dffa6', skip='k', mid=True, glow=1, m='led')
    for i, c in enumerate(('red', 'orange', 'yellow', 'green', 'blue')): u = -1.50 + i * .17; k.tube([(u, -.10, z + .06), (u + .35, -.26 - i * .012, z + .06 + i * .008), (u + 1.4, -.30, z + .05 + i * .050), (.95 + i * .15, -.20, z + .06), (.86 + i * .17, -.05, z + .14)], .028, col=WIRE[c], n=4, gloss=.3)

def feeler(k, x, y, z, to=()):
    """A geophone, pushed into the ground beside the road: a coil and a magnet in an orange can. to: where its cable runs."""
    k.cyl(.15, .26, (x, y, z - .02), col='orange', n=8, b=0, gloss=.35); k.cyl(.07, .08, (x, y, z + .24), col=BLACK, n=6, b=0); k.tube([(x, y, z + .30), (x - .10, y + .04, z + .33), (x - .28, y + .08, z + .03), *to], .026, col=BLACK, n=3)


# ---------- the electric car ----------
AXLE, TRACK, WHEEL = .63, .50, .285                                         # half the wheelbase, half the width between the wheels, their radius (times the size)
TILT, HOLD, REACH = 17, (0, .72, .56), 1.10                                 # the cardboard beam: how steep, its lower end, its length
_t = math.radians(TILT); TIP = (0, HOLD[1] - REACH * math.cos(_t), HOLD[2] + REACH * math.sin(_t)); EYE = (0, TIP[1] - .10, TIP[2] + .50)

def ecar(k, size, steer=0, look=-34):
    """A buggy with a big battery, and a cardboard beam that carries the camera over its nose.

    ecar            the whole car, front toward -y
    ecar_wheel_..   fl, fr, rl, rr: roll around x, the front ones steer around z up to 28 degrees
    eye             the camera on its servo: looks along -y, turns around z, 75 degrees each way
    eye_head        the camera alone, in eye: nods around x, + is down (-25 to 35 degrees)
    """
    at = lambda *p: tuple(v * size for v in p)
    with part(k, 'ecar'), k.at(k=size): chassis(k); suspension(k); power(k); neck(k)
    for name, x, y in (('fl', -TRACK, -AXLE), ('fr', TRACK, -AXLE), ('rl', -TRACK, AXLE), ('rr', TRACK, AXLE)):
        with k.node('ecar_wheel_' + name, at(x, y, WHEEL), (0, 0, steer if name[0] == 'f' else 0), 'ecar'), k.at(k=size): buggy_wheel(k, 1 if x > 0 else -1)
    with k.node('eye', at(*EYE), (0, 0, look), 'ecar'), k.at(k=size): block(k, .30, .09, .035, (0, 0, -.045), col=WHITE, skip='t', gloss=.4)
    with k.node('eye_head', (0, 0, 0), (-9, 0, 0), 'eye'), k.at(k=size * 1.25): eye(k)

def buggy_wheel(k, side, r=WHEEL, w=.25):
    """A wide knobby tire on a white five-spoke rim. side: where the outside is."""
    rub = dict(col=RUBBER, gloss=.12); k.lathe([(r * .60, -w * .46), (r * .82, -w * .50), (r * .93, -w * .34), (r * .93, w * .34), (r * .82, w * .50), (r * .60, w * .46)], rot=(0, 90, 0), n=18, smooth=50, **rub)
    for i in range(14):
        with k.at(rx=i * 360 / 14): block(k, w * .52, .055, .035, (w * .20 * (1 if i % 2 else -1), 0, r * .91), skip='b', **rub)
    rim = dict(col=WHITE, gloss=.4); k.lathe([(r * .62, w * .40), (r * .50, w * .40), (r * .50, -w * .10)], rot=(0, side * 90, 0), n=14, **rim); k.cyl(r * .46, .02, rot=(0, 90, 0), col='#4a4d57', n=12, b=0, mid=True)
    with k.at(side * w * .24):
        for i in range(5):
            with k.at(rx=i * 72): block(k, .05, .062, r * .56, skip='bt', **rim)
        k.cyl(.075, .08, rot=(0, 90, 0), n=8, b=0, mid=True, **rim); k.cyl(.045, .12, rot=(0, 90, 0), col='orange', n=6, b=0, mid=True)

def chassis(k):
    tub = dict(col='#3a3c49', gloss=.35); P = [(.11, -.88), (.18, -.74), (.18, -.44), (.29, -.34), (.29, .40), (.18, .50), (.18, .78), (.11, .86)]; flat(k, P + [(-x, y) for x, y in reversed(P)], .05, (0, 0, .16), **tub)
    for s in (1, -1): block(k, .05, .74, .11, (s * .29, .03, .19), (0, s * 14, 0), skip='b', **tub)
    k.tube([(-.13, -.82, .22), (-.32, -.94, .24), (-.22, -1.05, .25), (.22, -1.05, .25), (.32, -.94, .24), (.13, -.82, .22)], .032, col='orange', n=5, m='metal', gloss=.5, round=False); block(k, .38, .09, .12, (0, -.94, .18), col=BLACK, skip='')
    for s in (1, -1): k.cyl(.065, .07, (s * .12, -.97, .32), (90, 0, 0), BLACK, n=10, b=0); k.cyl(.052, .012, (s * .12, -1.04, .32), (90, 0, 0), '#fff1cf', n=10, b=0, glow=1, m='led')
    k.tube([(-.24, .72, .20), (-.25, .78, 1.10), (-.25, 1.00, 2.05)], .014, col=BLACK, n=4)                               # a whip with a flag, so that nobody steps on it
    V = [(-.25 + .02 * math.sin(i * 1.7) * i, .88 + .13 * i + (.10 * (v - 1.66) / .3 if i == 0 else .01), v + .03 * math.sin(i * 1.7)) for v in (1.68, 1.98) for i in range(4)]; k.mesh(V, [(i, i + 1, i + 5, i + 4) for i in range(3)], col='orange', m='cloth', smooth=60, mods=[thicken(.012)])

def suspension(k):
    arm = dict(col=BLACK, gloss=.35)
    for y, s_ in ((-AXLE, -1), (AXLE, 1)):
        k.slab([(-.11, 0), (.11, 0), (.21, .18), (.17, .29), (-.17, .29), (-.21, .18)], .04, (0, y + s_ * .07, .22), b=0, **arm); block(k, .22, .22, .16, (0, y, .19), col='#565968', gloss=.4)
        for s in (1, -1):
            for dy in (.09, -.09): rod(k, (s * .10, y + dy, .20), (s * .40, y + dy * .25, .25), .026, m='plain', **arm)
            rod(k, (s * .08, y, .29), (s * .42, y, .285), .022, **STEEL); a, b = Vector((s * .18, y + s_ * .12, .50)), Vector((s * .33, y + s_ * .09, .25)); d = b - a; tilt = math.degrees(math.atan2(-d.x, -d.z)) + 180
            with k.at(*a, ry=-tilt): k.cyl(.028, d.length, n=5, b=0, **BRASS); spring(k, .052, d.length * .86, 4, .016, (0, 0, d.length * .07), col='#e0301e', step=6, m='plain')

def power(k):
    """Battery, motor, controller, and the wires that nobody has tidied up yet."""
    with k.at(.15, .0, .21): block(k, .20, .60, .15, col='#d92c20', skip='b', gloss=.45); block(k, .204, .26, .153, (0, .02, 0), col='#f3eee3', skip='b', gloss=.5); block(k, .208, .09, .156, (0, -.02, 0), col='#2f78c4', skip='b', gloss=.5)
    for i, (c, dx) in enumerate((('red', .05), ('black', -.02))): k.tube([(.15 + dx, .30, .30), (.18 + dx, .44, .43), (.05 + dx, .42, .54), (-.10 + dx, .26, .48), (-.17, .14 + i * .05, .34)], .022, col=WIRE[c], n=4, gloss=.4)
    block(k, .13, .15, .09, (.02, .37, .50), (0, 14, 32), WHITE, '', gloss=.4); k.cyl(.10, .24, (-.02, AXLE - .22, .30), (0, 90, 0), n=10, b=0, mid=True, **STEEL); [k.cyl(.12, .025, (-.08 + i * .05, AXLE - .22, .30), (0, 90, 0), col='#2f78c4', n=10, b=0, mid=True, m='metal') for i in range(3)]
    block(k, .20, .22, .11, (-.17, .15, .21), col=BLACK, skip='b', gloss=.4); block(k, .24, .30, .03, (-.15, -.16, .24), col='#2f8f5a', gloss=.4); block(k, .10, .10, .04, (-.13, -.18, .27), col=BLACK, skip='b'); block(k, .08, .09, .06, (-.21, -.07, .27), skip='b', **STEEL)
    for i, c in enumerate(('yellow', 'orange', 'white', 'red', 'green', 'yellow')): a = -.23 + i * .034; k.tube([(a, -.29, .27), (a - .02 + .015 * (i % 3), -.38 - .02 * (i % 2), .42), (.0 + .01 * i, -.20, .52 + .02 * (i % 3)), (-.05 + i * .02, .14, .57)], .016, col=WIRE[c], n=3)

def neck(k):
    """The cardboard beam, open in front, and on it one servo that nods and one that turns."""
    w, h, t = .28, .24, .022
    with k.at(*HOLD, rx=-TILT):
        block(k, w, REACH, h, (0, -REACH / 2, 0), col=KRAFT, skip='f', mid=True, sub=.6); V = [(sx * (w / 2 - t * i), -REACH + .24 * i, sz * (h / 2 - t * i)) for i in (0, 1) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; k.mesh(V, [(4 + i, 4 + (i + 1) % 4, (i + 1) % 4, i) for i in range(4)] + [(4, 5, 6, 7)], col='#5b3a22', smooth=0, keep=True)
        for s in (1, -1): block(k, t + .02, .03, h + .02, (s * w / 2, -REACH, 0), col='#f0e2c4', skip='', mid=True); block(k, w + .02, .03, t + .02, (0, -REACH, s * h / 2), col='#f0e2c4', skip='', mid=True)
        for yy in (-.24, -.76): block(k, w + .016, .075, h + .016, (0, yy, 0), (0, 0, 3), '#e8cf94', '', mid=True, gloss=.35)                                                     # parcel tape
        block(k, .12, .20, .06, (.03, -.48, h / 2), (0, 0, 6), '#dfe5ea', gloss=.5)                                      # the radio on top
    for s in (1, -1): rod(k, (s * .10, AXLE + .08, .46), (s * .09, .64, .56), .024, **STEEL); rod(k, (s * .16, -.02, .20), (s * .11, .08, .68), .022, **STEEL)
    _, y, z = TIP; block(k, .12, .18, .18, (0, y - .02, z + .02), skip='', mid=True, **IRON); servo(k, .27, .14, .25, (.09, y - .11, z + .10), (0, 90, 0), label=None); block(k, .035, .16, .32, (.125, y - .11, z + .07), skip='', **IRON); block(k, .27, .16, .035, (0, y - .11, z + .22), skip='', **IRON)     # nods
    servo(k, .25, .15, .22, (0, EYE[1], z + .455), (0, 0, 90), label='#d8d2cc'); k.cyl(.06, .05, (0, EYE[1], z + .44), n=8, b=0, **STEEL)                                                                                                       # turns
    wires(k, [(.0, y - .18, z + .27), (-.14, y - .24, z + .14), (-.17, y - .08, z - .04), (-.02, y + .14, z - .05)], ('brown', 'red', 'yellow'), .015)
    for i, (c, a) in enumerate((('yellow', .03), ('red', .08), ('orange', .13))): k.tube([(-.04 + i * .05, y + .20, z - .05), (.0 + i * .04, y - .06, z + .02 + .03 * i), (.08 + a, y - .08, z + .16 + a), (.17 + a, y + .06, z + .30 + a), (.17, y + .12, z + .44), (.08, EYE[1] + .22, z + .52)], .018, col=WIRE[c], n=3, gloss=.4)
    with k.at(.24, y + .13, z + .40, rz=22, ry=-30): block(k, .26, .02, .24, col=BLACK, skip='', mid=True, gloss=.6)      # black tape around a joint of the cable

def eye(k):
    """A flat black box with a round lens in front."""
    b = dict(col='#24232a', gloss=.45); block(k, .40, .46, .13, (0, .05, 0), skip='', **b); block(k, .32, .38, .03, (0, .05, .13), col='#3c3b47', gloss=.4)
    for x, y in ((-.08, -.04), (.10, .08)): block(k, .11, .08, .04, (x, y, .155), skip='b', **b)
    with k.at(0, -.18, .065):
        k.lathe([(.05, 0), (.105, 0), (.105, .10), (.085, .13), (.07, .13), (.055, .07), (0, .07)], rot=(90, 0, 0), col='#24232a', n=14, gloss=.6); k.lathe([(.075, .132), (.10, .118), (.108, .10), (.118, .10), (.112, .128), (.08, .145)], rot=(90, 0, 0), col='signal', n=14, glow=1, m='led')
        k.ball(.058, (0, -.075, 0), k=(1, .6, 1), col='#2f56a8', n=1, gloss=1, m='metal'); k.ball(.018, (-.022, -.115, .024), col='white', n=1, glow=.8, m='led')
    V = [(sx * .05, y, z) for y, z in ((-.20, .0), (-.25, -.07), (-.20, -.13), (-.10, -.10), (-.06, -.01)) for sx in (1, -1)]; k.mesh(V, [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(4)], col='#f07f22', smooth=60, mods=[thicken(.012)], gloss=.5)       # the ribbon cable


# ---------- the planes ----------
def plane(k, at, rot, span=3.6):
    """The finished one: it circles over the yard with its nose toward -y.

    plane   the whole plane; tilts around y in a turn
    prop    turns around y, inside `plane`
    """
    with k.node('plane', at, rot): airframe(k, span)
    with k.node('prop', (0, -1.34, .0), (0, 24, 0), 'plane'):
        k.lathe([(0, -.17), (.075, -.10), (.115, .0), (.115, .05), (0, .05)], rot=(-90, 0, 0), col='orange', n=10, gloss=.5)
        for s in (1, -1): k.slab([(.05, -.03), (.10, -.075), (.40, -.07), (.60, -.02), (.60, .04), (.40, .05), (.05, .04)], .04, rot=(0, 90 - 90 * s, 0), col='#7a4524', b=0, m='wood', gloss=.4)

def airframe(k, span):
    cream, blue = '#fbeed0', '#2a6fc0'
    def ring(y, w, lo, hi): m = (lo + hi) / 2; u, v = w * .62, (hi - lo) * .30; return [(-u, y, lo), (u, y, lo), (w, y, m - v), (w, y, m + v), (u, y, hi), (-u, y, hi), (-w, y, m + v), (-w, y, m - v)]
    loft(k, [ring(*s) for s in ((-1.24, .13, -.13, .12), (-1.12, .21, -.22, .18), (-.72, .235, -.26, .21))], col=blue, m='carpaint', smooth=40, gloss=.4)
    loft(k, [ring(*s) for s in ((-.72, .23, -.255, .205), (-.50, .23, -.26, .24), (-.20, .215, -.26, .50), (.48, .20, -.24, .48), (.82, .16, -.19, .24), (1.95, .045, -.02, .12))], col=cream, m='cloth', smooth=40)
    for s in (1, -1): k.mesh([(s * .238, -.60, -.10), (s * .218, .56, -.08), (s * .100, 1.60, .02), (s * .108, 1.60, .08), (s * .226, .56, .03), (s * .245, -.60, .02)], [(0, 1, 2, 3, 4, 5) if s > 0 else (5, 4, 3, 2, 1, 0)], col=blue, smooth=0); k.mesh([(s * .238, -.36, .10), (s * .216, .40, .10), (s * .19, .36, .38), (s * .205, -.18, .38)], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], col='#1c3350', m='metal', gloss=.9, smooth=0)
    k.mesh([(-.15, -.50, .265), (.15, -.50, .265), (.14, -.22, .49), (-.14, -.22, .49)], [(0, 1, 2, 3)], col='#1c3350', m='metal', gloss=.9, smooth=0)
    h = span / 2; chord, z = .66, .50; rise = lambda x: z + .10 * abs(x) / h; foil = ((0, .01), (.10, .075), (.42, .085), (1, .0), (.42, -.02), (.10, -.03))
    def rib(x, c, front): return [(x, front + c * t, rise(x) + v) for t, v in foil]
    front = -.34; loft(k, [rib(x, chord, front) for x in (-h * .74, 0, h * .74)], col=cream, m='cloth', smooth=40)
    for s in (1, -1): loft(k, [rib(s * u, c, front + d) for u, c, d in ((h * .74, chord, 0), (h * .94, chord * .92, .02), (h, chord * .52, .12))][::s], col='orange', m='cloth', smooth=40); rod(k, (s * .20, -.06, -.20), (s * h * .52, .02, rise(h * .52)), .028, blue, 4); rod(k, (s * .20, .10, -.20), (s * h * .52, .28, rise(h * .52)), .024, blue, 4)
    for c, x in (('B', -.62), ('E', 0), ('N', .62)): k.text(c, .60, .02, (-x, front + .32, rise(x) - .075 if x else z - .06), (180, 0, 180), INK)         # readable from the ground
    flat(k, [(-.62, 1.62), (-.52, 1.52), (.52, 1.52), (.62, 1.62), (.60, 1.96), (-.60, 1.96)], .035, (0, 0, .07), col='orange', m='cloth'); k.slab([(1.42, .10), (1.96, .10), (2.06, .62), (1.90, .70), (1.74, .60)], .035, rot=(0, 0, 90), col='orange', b=0, m='cloth')
    for s in (1, -1): rod(k, (s * .14, -.62, -.22), (s * .42, -.70, -.56), .028, **STEEL); rod(k, (s * .14, -.36, -.24), (s * .42, -.70, -.56), .022, **STEEL); k.cyl(.145, .085, (s * .46, -.70, -.58), (0, 90, 0), RUBBER, n=12, b=0, mid=True); k.cyl(.07, .10, (s * .46, -.70, -.58), (0, 90, 0), 'orange', n=8, b=0, mid=True)
    rod(k, (-.42, -.70, -.57), (.42, -.70, -.57), .020, **STEEL); block(k, .15, .20, .15, (0, -1.02, .16), skip='b', **IRON); rod(k, (0, 1.86, .0), (0, 1.94, -.16), .02, **STEEL); k.ball(.055, (0, 1.95, -.18), col=RUBBER, n=1)

def ramp(k, L=3.8, tilt=17):
    """A launch ramp: two rails on a trestle, a rubber cord and a sled. The plane on it waits for wind from the sea. It shoots toward -y."""
    rail = lambda s, y: (s * .21, y, .42 + (L / 2 - y) * math.tan(math.radians(tilt))); a, b = L / 2, -L / 2; pole = dict(col='#f2e5c9', n=4, m='wood')
    for s in (1, -1): rod(k, rail(s, a), rail(s, b), .055, FLAME, 4, 'wood')
    k.solid(0, 0, .75, L, 1.6)
    for i in range(5): y = a - .10 - i * (L - .2) / 4; p, q = rail(1, y), rail(-1, y); rod(k, p, q, .035, **pole); [rod(k, (s * .21, y, r[2]), (s * (.21 + .16 * r[2] / 1.6), y, -.10), .045, **pole) for s, r in ((1, p), (-1, q))]
    for i in range(4):
        y0, y1 = a - .10 - i * (L - .2) / 4, a - .10 - (i + 1) * (L - .2) / 4
        for s in (1, -1): z0, z1 = rail(s, y0)[2], rail(s, y1)[2]; rod(k, (s * .24, y0, z0 * .22), (s * .24, y1, z1 * .84), .026, **pole)
    with k.at(0, L * .22, rail(1, L * .22)[2] + .05, rx=-tilt):
        block(k, .50, .34, .08, col=TEAL, m='wood', skip='b'); [rod(k, (s * .20, -.10, .04), (s * .15, -L * .66, .03), .018, '#e0301e', 3, 'plain') for s in (1, -1)]
        with k.at(0, 0, .20): glider(k)

def glider(k, span=1.9):
    """A small white one with a red nose."""
    loft(k, [[(x * w, y, z * h) for x, z in ((-1, 0), (0, -1), (1, 0), (0, 1))] for y, w, h in ((-.62, .03, .03), (-.42, .08, .09), (.10, .06, .07), (.80, .02, .02))], col='#fbf6e8', m='cloth', smooth=40); k.ball(.07, (0, -.52, 0), k=(.9, 1.5, 1), col='#e0301e', n=1)
    for s in (1, -1): k.mesh([(0, -.24, .08), (0, .12, .08), (s * span * .36, .08, .12), (s * span / 2, .02, .24), (s * span / 2, -.10, .24), (s * span * .36, -.20, .12)], [(0, 1, 2, 5), (5, 2, 3, 4)] if s < 0 else [(5, 2, 1, 0), (4, 3, 2, 5)], col='#fbf6e8', m='cloth', smooth=0, mods=[thicken(.02)])
    flat(k, [(-.30, .62), (.30, .62), (.28, .78), (-.28, .78)], .02, (0, 0, .03), col='#e0301e', m='cloth'); k.slab([(.58, .02), (.80, .02), (.84, .26), (.72, .28)], .02, rot=(0, 0, 90), col='#e0301e', b=0, m='cloth')

def tunnel(k):
    """A small wind tunnel for the bench: a wide mouth, a see-through middle with a piece of wing on a scale, and a fan that pulls the air (`fan`, turns around x). 2.4 m long."""
    z = .52; ring = lambda x, s: [(x, y * s, z + v * s) for y, v in ((-.5, -.36), (-.36, -.5), (.36, -.5), (.5, -.36), (.5, .36), (.36, .5), (-.36, .5), (-.5, .36))]
    tube = lambda col, *S, **kw: loft(k, [ring(*s) for s in S], False, col=col, keep=True, **kw)            # rings in the direction of +x make an outside, the other way round an inside
    tube('#f5ecd6', (-1.20, .94), (-1.14, .98), (-.62, .56), gloss=.3); tube(TEAL, (-.57, .52), (-1.15, .92), (-1.20, .94)); tube('#f5ecd6', (.46, .56), (1.02, .92), (1.20, .92), gloss=.3); tube(BLACK, (1.20, .92), (1.19, .86), (.98, .86), (.48, .52))
    for x in (-.60, .44): tube(FLAME, (x - .04, .50), (x - .04, .62), (x + .04, .62), (x + .04, .50))
    for y, v in ((-.29, -.29), (.29, -.29), (.29, .29), (-.29, .29)): rod(k, (-.58, y, z + v), (.44, y, z + v), .020, WHITE, 4, 'plain')
    for x in (-.78, .72): block(k, .10, .60, .30, (x, 0, 0), col=BEAM, m='wood', skip='b')
    with k.at(-.12, 0, z + .02, ry=11): k.mesh([(x, y, v) for y in (-.24, .24) for x, v in ((-.22, 0), (-.14, .05), (.02, .055), (.24, .0), (.0, -.02))], [(0, 1, 6, 5), (1, 2, 7, 6), (2, 3, 8, 7), (3, 4, 9, 8), (4, 0, 5, 9), (4, 3, 2, 1, 0), (5, 6, 7, 8, 9)], col='#e0301e', smooth=30)
    rod(k, (-.10, 0, z), (-.10, 0, .10), .022, **STEEL); block(k, .34, .40, .12, (-.10, -.10, 0), col=INK, skip='b'); block(k, .22, .02, .07, (-.10, -.305, .03), col='#ff8a3c', skip='kb', glow=.9, m='led')
    with part(k, 'fan', 1.06, 0, z):
        k.lathe([(0, -.12), (.09, -.02), (.09, .08), (0, .08)], rot=(0, 90, 0), col='orange', n=8)
        for i in range(5):
            with k.at(rx=i * 72): k.mesh([(-.05, -.03, .06), (.04, .04, .06), (.05, .12, .38), (-.05, -.10, .38)], [(0, 1, 2, 3)], col='#f3eee3', smooth=0, mods=[thicken(.015)])
    rod(k, (1.0, 0, z), (1.0, 0, .02), .03, n=4, **IRON)
    with part(k, 'clear_tunnel', 0, 0, z): loft(k, [ring(*s) for s in ((-.58, .53), (.42, .53))], False, at=(0, 0, -z), col='#dfeef0', m='glass', gloss=1)

def mast(k, h=6.2):
    """A tall pole with a striped windsock. `sock` turns around z with the wind; it hangs toward its own -y."""
    k.cyl(.075, h, col=WHITE, n=6, b=0, r2=.05, sub=2.0); [k.cyl(.082, .36, (0, 0, z), col='#e0301e', n=6, b=0) for z in (1.6, 3.0, 4.4)]; k.ball(.10, (0, 0, h + .06), col=BRASS['col'], n=1, m='metal', gloss=.7); k.solid(0, 0, .15, h=h)
    with part(k, 'sock', 0, 0, h - .28):
        rod(k, (0, 0, 0), (0, -.40, 0), .025, **IRON); S = [(.28, 0, .30), (.66, -.05, .27), (1.04, -.16, .235), (1.42, -.34, .20), (1.80, -.58, .165), (2.14, -.86, .13)]; n = 9
        def hoop(s): y, z, r = s; return [(r * math.cos(i * math.tau / n), -y - r * math.sin(i * math.tau / n) * .30 * (y > .4), z + r * math.sin(i * math.tau / n)) for i in range(n)]
        for i, (a, b) in enumerate(zip(S, S[1:])): loft(k, [hoop(b), hoop(a)], False, col=(FLAME, '#fbf3e4')[i % 2], m='cloth', smooth=50, mods=[thicken(.02)])
