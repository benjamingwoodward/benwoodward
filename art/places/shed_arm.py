"""The robot arm: blue drain pipe, black servos wrapped in tape, a white printed claw. Once as built, once as tall as a house.

The same drawing is used for both. Forward is -y, and the claw hangs beside the mast on the -x side, as on the real one.
Every piece is drawn around the joint it turns on:

    arm_base     the black foot        turns around z
    arm_lower    the mast              leans around x; + leans forward
    arm_upper    the bent boom         swings around x; 0 is straight up, + goes forward and down
    arm_wrist    the hand              tilts around x; -(lean + swing) keeps it upright
    claw_l/r     the two fingers       turn around y with the gears: 0 holds a crate, claw_l +OPEN and claw_r -OPEN let it go
"""
from shed_bits import *

PIPE, PIPE_DARK, PRINT, TAPE = '#2f96dc', '#2480c2', '#f6f1e6', '#26252b'
LEAN = (0, 0, .42)                                      # where the mast leans, above the foot
SHOULDER = (-.46, 0, 1.93)                              # on the mast
BEND, STRAIGHT, TOP = 26, 1.20, .80                     # the boom: straight for 1.2 m, then bent back by 26 degrees for .8 m
_b = math.radians(BEND)
WRIST = (-.55, TOP * math.sin(_b), STRAIGHT + TOP * math.cos(_b))            # on the boom
HAND = -.22                                             # the middle of the claw, sideways from the wrist
GEAR, BAR, PIVOT = (.115, -.17, -1.0), .70, (.02, 0, -.32)                   # claw: gear axis, length of the bars, second pivot below the first
GRIP = (HAND, -.12, -2.44)                              # what the claw holds, seen from the wrist
HOLD, OPEN = 48, 9                                      # how far the bars are spread around a crate, and how much further they turn to let it go
CRATE = .63                                             # the crate that fits between the fingers
REST = (8, -4, 30)                                      # yaw, lean, swing: as in the photo, with the claw hanging beside the mast


# ---------- the pieces, each around its own joint ----------
def foot(k, small):
    """The bottom of a big bottle, painted black: five lobes around a dome."""
    n, prof = (15 if small else 30), [(.52, 0, .3), (.52, .10, 1), (.42, .25, .7), (.30, .32, 0)]; V = [(r * (1 + .08 * lobe * math.cos(5 * a)) * math.cos(a), r * (1 + .08 * lobe * math.cos(5 * a)) * math.sin(a), z) for r, z, lobe in prof for a in (i * math.tau / n for i in range(n))]
    F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(3) for i in range(n)]; k.mesh(V, F + [tuple(3 * n + i for i in range(n))], col=TAPE, gloss=.55, smooth=50, keep=True)
    for s in (1, -1): k.slab([(-.19, .10), (.19, .10), (.13, .40), (.06, .52), (-.06, .52), (-.13, .40)], .08, (s * .30, 0, 0), (0, 0, 90), TAPE, 0, gloss=.5); k.cyl(.07, .06, (s * .33, 0, LEAN[2]), (0, 90 * s, 0), '#c3ced8', n=8, b=0, m='metal')
    servo(k, .42, .26, .30, (-.36, 0, LEAN[2]), (0, 90, 0), label=None if small else 'orange')

def mast(k, small):
    """A wide sleeve, sawn off at a slant, with a thinner pipe inside and a short piece of pipe across the top."""
    n = 8 if small else 14
    pipe(k, .245, 1.16, (0, 0, -.20), col=PIPE, low=(.05, 200), high=(.10, 160), n=n); pipe(k, .192, 1.62, (0, 0, .30), col=PIPE, high=(.02, 0), n=n); pipe(k, .165, .86, (-.10, 0, SHOULDER[2]), (0, 90, 0), PIPE, high=(.012, 40), n=n)
    block(k, .28, .40, .80, (-.235, 0, SHOULDER[2] - .45), col=TAPE, skip='', gloss=.5); k.cyl(.18, .10, (-.35, 0, SHOULDER[2]), (0, -90, 0), BLACK, n=12, b=0, gloss=.5)          # the shoulder servo, wrapped in tape
    if small: wires(k, [(-.25, -.18, 1.60), (-.10, -.38, 1.30), (.02, -.27, .90), (.05, -.29, .45), (.16, -.34, .02)], POWER, .030, fine=2); return
    wires(k, [(-.20, -.20, 1.58), (-.14, -.50, 1.46), (.05, -.50, 1.20), (.05, -.28, .98), (.04, -.28, .60), (.08, -.28, .25), (.12, -.32, -.02)], POWER, .021)
    wires(k, [(-.38, -.04, 1.93), (-.42, -.30, 1.80), (-.30, -.52, 1.58), (-.10, -.42, 1.32), (-.09, -.24, 1.08), (-.08, -.29, .70), (-.05, -.30, .30), (.0, -.34, .0)], SERVO, .021)
    for r, z in ((.255, .66), (.255, .24), (.205, 1.20)): k.cyl(r + .012, .06, (0, 0, z), col=BLACK, n=12, b=0, mid=True, gloss=.4)

def boom(k, small):
    """From the shoulder up: a bent pipe with the biggest servo on its end."""
    n, x = (8 if small else 12), -.17
    k.cyl(.17, .08, (0, 0, 0), (0, -90, 0), BLACK, n=12, b=0, gloss=.5); block(k, .11, .27, .50, (-.085, 0, .02), col=TAPE, skip='', gloss=.5, mid=True)
    pipe(k, .140, STRAIGHT + .30, (x, 0, -.32), col=PIPE, high=(.140 * math.tan(_b / 2), 270), n=n)
    with k.at(x, 0, STRAIGHT - .02, rx=-BEND): pipe(k, .139, TOP - .24, col=PIPE, low=(.139 * math.tan(_b / 2), 90), n=n); k.cyl(.155, .18, (0, 0, TOP - .44), col=TAPE, n=n, b=0, gloss=.5)
    k.cyl(.150, .13, (x, .004, STRAIGHT - .02), (-BEND / 2, 0, 0), PIPE_DARK, n=n, b=0, mid=True, gloss=.4)                                    # tape around the bend
    with k.at(x, WRIST[1], WRIST[2], rx=-BEND): block(k, .60, .60, .62, (0, 0, -.29), col=TAPE, skip='', top=(.93, .90), shift=(.01, .02), gloss=.5); block(k, .16, .26, .08, (-.10, .05, .32), col=TAPE, gloss=.5); k.cyl(.11, .10, (-.27, 0, 0), (0, -90, 0), BLACK, n=10, b=0, gloss=.5)
    if small: wires(k, [(x + .27, .20, 1.75), (x + .36, .05, 1.35), (x + .19, -.12, .85), (x + .22, -.14, .30), (.02, -.05, .02)], SERVO, .030, fine=2); return
    wires(k, [(x + .28, .24, 1.66), (x + .44, .14, 1.46), (x + .40, -.08, 1.18), (x + .20, -.16, .92), (x + .16, -.16, .58), (x + .24, -.20, .30), (x + .13, -.20, .08), (-.02, -.05, .0)], POWER, .021)
    wires(k, [(x - .26, .16, 1.62), (x - .32, -.08, 1.40), (x - .14, -.21, 1.14), (x + .02, -.18, .86), (x + .03, -.18, .48), (x - .12, -.24, .20), (x - .04, -.18, .04), (-.02, -.02, .0)], SERVO, .021)
    for z in (.42, .98): k.cyl(.152, .06, (x, 0, z), col=BLACK, n=n, b=0, mid=True, gloss=.4)

def hand(k, small):
    """The wrist servo and the white bracket that carries the claw."""
    block(k, .07, .19, .48, (-.03, 0, .02), col=BLACK, skip='', mid=True, gloss=.5); servo(k, .30, .24, .42, (HAND, 0, -.42), (180, 0, 90), label=None if small else 'orange'); block(k, .14, .18, .22, (-.08, 0, -.13), col=BLACK, skip='', mid=True, gloss=.45)
    x, y = HAND, -.10; w = dict(col=PRINT, gloss=.22, b=0)
    flat(k, [(-.42, .10), (-.34, .23), (.34, .23), (.42, .10), (.42, -.12), (.34, -.23), (-.34, -.23), (-.42, -.12)], .10, (x, .04, -.525), col=PRINT, gloss=.22)                    # shelf under the servo
    k.slab([(-.26, 0), (.26, 0), (.26, -.38), (.17, -.62), (.15, -.90), (-.15, -.90), (-.17, -.62), (-.26, -.38)], .07, (x, y, -.52), **w)
    for s in (1, -1): k.slab([(-.10, 0), (.25, 0), (.25, -.16), (.08, -.44), (-.10, -.56)], .06, (x + s * .26, 0, -.52), (0, 0, 90), **w)
    block(k, .22, .08, .25, (x, y - .06, -.90), col=BLACK, skip='k', gloss=.45); block(k, .20, .02, .12, (x, y - .105, -.80), col='orange', skip='k')
    for s in (1, -1): stud(k, (x + s * (GEAR[0] - PIVOT[0]), GEAR[1] - .045, GEAR[2] + PIVOT[2]))
    if not small: wires(k, [(x - .02, .13, -.12), (x + .02, .32, .0), (x + .16, .32, .18), (.0, .12, .24), (.02, .02, .05)], SERVO, .019); wires(k, [(x, y - .06, -.62), (x + .12, y - .24, -.50), (x + .30, y - .18, -.32), (x + .26, -.04, -.14), (.0, -.05, -.02)], SERVO, .019)

def stud(k, at, r=.062):
    """The head of a big silver screw."""
    k.cyl(r, .05, at, (90, 0, 0), '#d5dde4', n=8, b=0, m='metal', gloss=.7)

def finger(k, side, small):
    """One half of the claw, drawn around its gear: gear, two parallel bars, and a finger with ribs inside a rim."""
    w = dict(col=PRINT, gloss=.22); a = math.radians(HOLD); ex, ez = side * BAR * math.sin(a), -BAR * math.cos(a)
    gear(k, GEAR[0], .08, 12, (0, .02, 0), col=PRINT, phase=.25 if side > 0 else .75); stud(k, (0, -.04, 0))
    for x, z in ((0, 0), (-side * PIVOT[0], PIVOT[2])): lath(k, (x, z), (x + ex, z + ez), .105, .10, .06, PRINT, over=.10, m='plain', gloss=.22)
    with k.at(ex, 0, ez):
        out = [(-.08, .06), (.06, .08), (.09, -.34), (.235, -.43), (.315, -.50), (.315, -.58), (.255, -.64), (.255, -.74), (.315, -.80), (.315, -1.14), (.24, -1.24), (.01, -.52), (-.08, -.30)]; m = -side; P = [(x * m, z) for x, z in out]; y0, d = .10, .24
        k.slab(P, .05, (0, y0, 0), b=0, **w)                                                                            # the closed back
        for p, q in zip(P, P[1:] + P[:1]): lath(k, p, q, .055, d, y0, PRINT, m='plain', gloss=.22)                       # the rim
        for p, q in (((.07, -.36), (.24, -.64)), ((.05, -.60), (.25, -.72)), ((.12, -.82), (.30, -1.02)), ((.19, -1.02), (.30, -.86))): lath(k, (p[0] * m, p[1]), (q[0] * m, q[1]), .035, .13, y0, PRINT, m='plain', gloss=.22)
        stud(k, (0, -.14, 0)); stud(k, (PIVOT[0] * m, -.14, PIVOT[2]))


# ---------- put together ----------
def big(k, at, size, yaw, lean, swing, tilt=None, a=0):
    """The tall one, as nodes that move. The angles say where it rests; the hand hangs straight down unless told otherwise."""
    tilt = -(lean + swing) if tilt is None else tilt; S = lambda p: tuple(v * size for v in p)
    with k.node('arm_base', at, (0, 0, yaw)), k.at(k=size): foot(k, False)
    with k.node('arm_lower', S(LEAN), (lean, 0, 0), 'arm_base'), k.at(k=size): mast(k, False)
    with k.node('arm_upper', S(SHOULDER), (swing, 0, 0), 'arm_lower'), k.at(k=size): boom(k, False)
    with k.node('arm_wrist', S(WRIST), (tilt, 0, 0), 'arm_upper'), k.at(k=size): hand(k, False)
    for name, s in (('claw_l', -1), ('claw_r', 1)):
        with k.node(name, S((HAND + s * GEAR[0], GEAR[1], GEAR[2])), (0, -s * a, 0), 'arm_wrist'), k.at(k=size): finger(k, s, False)

def small(k, at, scale, yaw=0, lean=0, swing=30, a=0):
    """The real one, on the bench. It does not move."""
    with k.at(*at, rz=yaw, k=scale):
        foot(k, True)
        with k.at(*LEAN, rx=lean):
            mast(k, True)
            with k.at(*SHOULDER, rx=swing):
                boom(k, True)
                with k.at(*WRIST, rx=-(lean + swing)):
                    hand(k, True)
                    for s in (-1, 1):
                        with k.at(HAND + s * GEAR[0], GEAR[1], GEAR[2], ry=-s * a): finger(k, s, True)


# ---------- where the hand ends up ----------
def reach(at, size, yaw, lean, swing):
    """The point that the claw holds, in plan coordinates, when the hand hangs straight down."""
    l, s = math.radians(lean), math.radians(lean + swing); y = -SHOULDER[2] * math.sin(l) + WRIST[1] * math.cos(s) - WRIST[2] * math.sin(s) + GRIP[1]; z = LEAN[2] + SHOULDER[2] * math.cos(l) + WRIST[1] * math.sin(s) + WRIST[2] * math.cos(s) + GRIP[2]
    x = SHOULDER[0] + WRIST[0] + GRIP[0]; w = math.radians(yaw); return at[0] + size * (x * math.cos(w) - y * math.sin(w)), at[1] + size * (x * math.sin(w) + y * math.cos(w)), at[2] + size * z

def solve(at, size, target):
    """Angles (miss, yaw, lean, swing) that bring the claw to a point. It leans the mast only as far as it has to."""
    dx, dy, dz = ((t - a) / size for t, a in zip(target, at)); side = -(SHOULDER[0] + WRIST[0] + GRIP[0]); far = math.sqrt(max(dx * dx + dy * dy - side * side, 0)); yaw = math.degrees(math.atan2(dy, dx)) + 90 + math.degrees(math.atan2(side, far)); best = None
    R, off = math.hypot(WRIST[1], WRIST[2]), math.atan2(WRIST[1], WRIST[2])
    for lean in (v * .5 for v in range(-60, 61)):
        a = math.radians(lean); up = (dz - LEAN[2] - SHOULDER[2] * math.cos(a) - GRIP[2]) / R
        if abs(up) > 1: continue
        s = math.acos(up) + off; y = -SHOULDER[2] * math.sin(a) + WRIST[1] * math.cos(s) - WRIST[2] * math.sin(s) + GRIP[1]; miss = abs(y + far) * size + abs(lean) * .0004
        if best is None or miss < best[0]: best = (miss, yaw, lean, math.degrees(s) - lean)
    return best
