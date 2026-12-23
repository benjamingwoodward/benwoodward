"""The robot arm: blue drain pipe, black servos wrapped in tape, a white printed claw. Once as built, once as tall as a house.

The same drawing is used for both. Forward is -y, and the claw hangs beside the mast on the -x side, as on the real one.
Every piece is drawn around the joint it turns on:

    arm_base     the black foot        turns around z
    arm_lower    the mast              leans around x; + leans forward
    arm_upper    the bent boom         swings around x; 0 is straight up, + goes forward and down
    arm_wrist    the hand              tilts around x
    claw_l/r     gear and outer bar    turn around y, claw_l by +a and claw_r by -a. a = 48 holds a crate, a = 62 is open
    link_l/r     the inner bars        turn with their claw, by the same angle
    jaw_l/r      the fingers           ride on the end of the outer bars and turn back by a, so they stay upright
"""
from shed_bits import *

PIPE, PIPE_DARK, PRINT, TAPE = '#3f96c9', '#3787b8', '#ece8df', '#1f1e23'
LEAN = (0, 0, .42)                                      # where the mast leans, above the foot
SHOULDER = (-.46, 0, 1.93)                              # on the mast
BEND, STRAIGHT, TOP = 26, 1.20, .80                     # the boom: straight for 1.2 m, then bent back by 26 degrees for .8 m
_b = math.radians(BEND)
WRIST = (-.55, TOP * math.sin(_b), STRAIGHT + TOP * math.cos(_b))            # on the boom
HAND = -.22                                             # the middle of the claw, sideways from the wrist
GEAR, BAR, PIVOT, INNER = (.105, -.17, -1.0), .70, (.02, 0, -.30), .315      # claw: gear axis, length of the bars, second pivot below the first, reach of a finger
GRIP = (HAND, -.12, -2.44)                              # what the claw holds, seen from the wrist
HOLD, OPEN = 48, 62


# ---------- the pieces, each around its own joint ----------
def foot(k, lite=False):
    """The bottom of a big bottle, painted black: five lobes around a dome."""
    n, prof = (30 if lite else 50), [(.50, 0, 0), (.53, .03, .3), (.52, .10, 1), (.47, .19, 1), (.39, .27, .6), (.31, .31, .1), (.0, .32, 0)]; V, F = [], []
    for r, z, lobe in prof[:-1]: V += [(r * (1 + .075 * lobe * math.cos(5 * a)) * math.cos(a), r * (1 + .075 * lobe * math.cos(5 * a)) * math.sin(a), z) for a in (i * math.tau / n for i in range(n))]
    for j in range(len(prof) - 2): F += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)]
    F.append(tuple((len(prof) - 2) * n + i for i in range(n))); k.mesh(V, F, col=TAPE, m='plain', gloss=.55, smooth=50)
    # two cheeks hold the axle that the mast leans on, with a servo on the left
    for s in (1, -1): k.slab([(-.17, .10), (.17, .10), (.13, .36), (.06, .50), (-.06, .50), (-.13, .36)], .05, (s * .285, 0, 0), (0, 0, 90), TAPE, .008, 1, m='plain', gloss=.5); bolt(k, .05, .05, (s * .31, 0, LEAN[2]), (0, 90 * s, 0))
    servo(k, .40, .22, .30, (-.33, 0, LEAN[2]), (0, 90, 0), label=None if lite else 'orange')
    if not lite:
        glue(k, [(.24, -.18, .30), (-.10, -.30, .30), (.05, .31, .30), (-.28, .14, .30)])
        wires(k, [(.10, -.28, .42), (.16, -.42, .34), (.14, -.55, .16), (.10, -.62, .03)], POWER, .013)

def mast(k, lite=False):
    """A wide sleeve, sawn off at a slant, with a thinner pipe inside and a short piece of pipe across the top."""
    n = 14 if lite else 24
    pipe(k, .235, 1.16, (0, 0, -.20), col=PIPE, low=(.05, 200), high=(.085, 160), n=n, wall=.018); pipe(k, .192, 1.62, (0, 0, .30), col=PIPE, high=(.02, 0), n=n, rings=4, wall=.016)
    pipe(k, .158, .84, (-.10, 0, SHOULDER[2]), (0, 90, 0), PIPE, high=(.012, 40), n=n, rings=2, wall=.016)
    k.cyl(.05, .74, (0, 0, 0), (0, 90, 0), 'steel', n=10, b=0, mid=True, m='metal', gloss=.6)                        # the axle
    # the shoulder servo, wrapped in tape
    k.box(.27, .36, .78, (-.235, 0, SHOULDER[2] - .44), col=TAPE, b=.03, seg=1 if lite else 2, gloss=.5, m='plain'); k.box(.15, .30, .22, (-.10, 0, SHOULDER[2] - .10), (0, 6, 0), TAPE, b=.03, seg=1, gloss=.5, mid=True)
    k.cyl(.10, .07, (-.37, 0, SHOULDER[2]), (0, -90, 0), BLACK, n=16, b=0, gloss=.5); k.cyl(.16, .035, (-.425, 0, SHOULDER[2]), (0, -90, 0), BLACK, n=20, b=.006, seg=1, gloss=.5)
    if lite: wires(k, [(-.25, -.18, 1.60), (-.10, -.36, 1.30), (.02, -.25, .90), (.05, -.27, .45), (.16, -.30, .02)], POWER, .016, n=3, fine=3); return
    with k.small():
        for z, a in ((.30, 4), (-.18, -5)): k.box(.285, .375, .045, (-.235, 0, SHOULDER[2] + z), (a, 0, 0), '#2c2b31', b=.004, seg=1, gloss=.6)      # ends of the tape
    glue(k, [(.10, -.15, 1.79), (.17, .06, 1.80), (-.03, -.20, 1.80), (.06, -.245, .90), (-.16, -.19, .92), (.20, .14, .90), (-.08, .16, 1.82)])
    wires(k, [(-.20, -.18, 1.58), (-.16, -.44, 1.48), (.03, -.46, 1.22), (.04, -.26, 1.02), (.03, -.255, .60), (.07, -.255, .25), (.10, -.28, 0)], POWER, .013)
    wires(k, [(-.36, -.02, 1.93), (-.40, -.24, 1.82), (-.28, -.42, 1.66), (-.06, -.34, 1.40), (-.05, -.215, 1.15), (-.03, -.255, .75), (0, -.262, .30), (.10, -.28, .02)], SERVO, .012)
    for r, z in ((.250, .70), (.250, .34), (.208, 1.12)): tie(k, r + .008, (0, 0, z), (0, 0, 14))

def boom(k, lite=False):
    """From the shoulder up: a bent pipe with the biggest servo on its end."""
    n, x = (12 if lite else 20), -.17; s, c = math.sin(_b), math.cos(_b)
    k.cyl(.155, .05, (0, 0, 0), (0, -90, 0), BLACK, n=20, b=.008, seg=1, gloss=.5); k.box(.10, .24, .46, (-.075, 0, .02), col=TAPE, b=.02, seg=1, gloss=.5, mid=True)
    pipe(k, .135, STRAIGHT + .30, (x, 0, -.32), col=PIPE, high=(.135 * math.tan(_b / 2), 270), n=n, rings=4, wall=.014)
    with k.at(x, 0, STRAIGHT - .02, rx=-BEND): pipe(k, .134, TOP - .26, (0, 0, 0), col=PIPE, low=(.134 * math.tan(_b / 2), 90), n=n, rings=2, wall=.014); k.cyl(.143, .16, (0, 0, TOP - .42), col=TAPE, n=n, b=0, gloss=.5)
    k.cyl(.141, .10, (x, .004, STRAIGHT - .02), (-BEND / 2, 0, 0), PIPE_DARK, n=n, b=0, mid=True, gloss=.4)                                    # tape around the bend
    with k.at(x, WRIST[1], WRIST[2], rx=-BEND):
        k.box(.60, .60, .62, (0, 0, -.29), col=TAPE, b=.035, seg=1 if lite else 2, top=(.93, .90), shift=(.01, .02), gloss=.5, m='plain'); k.box(.12, .22, .06, (-.10, .05, .32), col=TAPE, b=.01, seg=1, gloss=.5)
        k.cyl(.09, .08, (-.29, 0, 0), (0, -90, 0), BLACK, n=14, b=0, gloss=.5)
        if not lite:
            with k.small(): k.box(.612, .612, .05, (0, 0, -.12), (3, 0, 0), '#2c2b31', b=.004, seg=1, gloss=.6); k.box(.05, .62, .60, (.12, .005, -.27), (0, 4, 0), '#2c2b31', b=.004, seg=1, gloss=.6); plate_label(k, .14, .09, (.08, -.302, -.12))
    if lite: wires(k, [(x + .27, .20, 1.75), (x + .34, .05, 1.35), (x + .17, -.10, .85), (x + .20, -.12, .30), (.02, -.05, .02)], POWER, .016, n=3, fine=3); return
    glue(k, [(x + .06, -.13, .16), (x - .10, -.11, -.10), (x + .02, .14, .20)])
    wires(k, [(x + .26, .22, 1.70), (x + .37, .14, 1.50), (x + .36, -.05, 1.20), (x + .20, -.13, .95), (x + .16, -.13, .60), (x + .22, -.16, .30), (x + .13, -.18, .10), (-.02, -.05, .0)], POWER, .013)
    wires(k, [(x - .24, .16, 1.62), (x - .27, -.05, 1.42), (x - .12, -.17, 1.18), (x + .02, -.155, .90), (x + .05, -.155, .50), (x - .10, -.21, .22), (x - .04, -.16, .04), (-.02, -.02, .0)], SERVO, .012)
    for z in (.42, 1.0): tie(k, .150, (x, 0, z), (0, 0, -8))

def hand(k, lite=False):
    """The wrist servo and the white bracket that carries the claw."""
    k.box(.035, .15, .46, (-.02, 0, .02), col=BLACK, b=.012, seg=1, mid=True, gloss=.5); bolt(k, .04, .03, (-.035, 0, 0), (0, -90, 0))
    servo(k, .30, .22, .40, (HAND, 0, -.42), (180, 0, 90), label=None if lite else 'orange'); k.box(.10, .16, .20, (-.07, 0, -.13), col=BLACK, b=.01, seg=1, mid=True, gloss=.45)
    x, y = HAND, -.10; w = dict(col=PRINT, m='plain', gloss=.22)
    k.plate(.80, .42, .09, .16, (x, .04, -.475), (90, 0, 0), b=.008, seg=1, n=3, **w)                                 # shelf under the servo
    k.slab([(-.25, 0), (.25, 0), (.25, -.40), (.16, -.62), (.135, -.86), (-.135, -.86), (-.16, -.62), (-.25, -.40)], .055, (x, y, -.50), b=.006, seg=1, **w)
    for s in (1, -1): k.slab([(-.10, 0), (.24, 0), (.24, -.16), (.08, -.44), (-.10, -.56)], .05, (x + s * .255, 0, -.50), (0, 0, 90), b=.006, seg=1, **w)
    k.box(.17, .06, .23, (x, y - .05, -.88), col=BLACK, b=.008, seg=1, gloss=.45); k.box(.20, .05, .035, (x, y - .045, -.70), col=BLACK, b=.006, seg=1, gloss=.45)
    k.box(.15, .004, .10, (x, y - .082, -.80), col='orange', b=0); k.box(.11, .005, .025, (x, y - .083, -.765), col='white', b=0)
    for s in (1, -1): screw(k, .040, (x + s * (GEAR[0] - PIVOT[0]), GEAR[1] - .055, GEAR[2] + PIVOT[2]), cross=not lite, washer=True); k.cyl(.034, .07, (x + s * (GEAR[0] - PIVOT[0]), GEAR[1] + .025, GEAR[2] + PIVOT[2]), (90, 0, 0), 'white', n=10, b=0, mid=True)
    if not lite:
        with k.small():
            for s in (1, -1): k.cyl(.02, .02, (x + s * .055, y - .072, -.685), (90, 0, 0), 'steel', n=8, b=0, m='metal')
            layers(k, .40, .40, (x, .04 - .212, -.475), n=4)
        wires(k, [(x - .02, .11, -.12), (x + .02, .26, -.02), (x + .14, .26, .16), (.0, .10, .22), (.02, .02, .05)], SERVO, .012); wires(k, [(x, y - .04, -.62), (x + .10, y - .16, -.52), (x + .24, y - .12, -.36), (x + .22, -.02, -.16), (.0, -.05, -.02)], SERVO, .011)

def bar(k, side, lite=False, geared=False):
    """One bar of the claw, hanging straight down from its pivot. The outer one ends in a gear."""
    w = dict(col=PRINT, m='plain', gloss=.22)
    for y in ((0,) if lite else (-.012, .072)): k.plate(.092, BAR + .092, .022, .045, (0, y, -BAR / 2), b=0, n=3, **w)
    if geared: gear(k, GEAR[0], .06, 14, (0, .02, 0), phase=.25 if side > 0 else .75, **w)
    else: k.cyl(.052, .06, (0, .02, 0), (90, 0, 0), n=12, b=0, mid=True, **w)
    k.box(.030, .05, BAR - .16, (0, .03, -BAR / 2), b=0, mid=True, **w)
    for z in ((0, -BAR) if geared else (-BAR,)): screw(k, .040, (0, -.03, z), cross=not lite, washer=True)

def finger(k, side, lite=False):
    """A printed finger with ribs inside a rim. Drawn for the left (-x) side; the right one is its mirror."""
    out = [(-.07, .04), (.055, .06), (.085, -.34), (.235, -.43), (INNER, -.50), (INNER, -.58), (.255, -.64), (.255, -.74), (INNER, -.80), (INNER, -1.14), (.24, -1.21), (.02, -.52), (-.06, -.30)]; m = -1 if side > 0 else 1
    P = [(x * m, z) for x, z in out]; w = dict(col=PRINT, m='plain', gloss=.22); y0, d = .075, .20
    k.slab(P, .035, (0, y0 + .02, 0), b=0, **w)                                                                      # the closed back
    c = (sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P))
    for (x0, z0), (x1, z1) in zip(P, P[1:] + P[:1]):                                                                 # the rim
        L = math.hypot(x1 - x0, z1 - z0); a = math.degrees(math.atan2(z1 - z0, x1 - x0)); mx, mz = (x0 + x1) / 2, (z0 + z1) / 2; nx, nz = -(z1 - z0) / L, (x1 - x0) / L; q = 1 if (c[0] - mx) * nx + (c[1] - mz) * nz > 0 else -1
        k.box(L, d, .030, (mx + nx * .015 * q, y0 - .06, mz + nz * .015 * q), (0, -a, 0), b=0, mid=True, **w)
    for a, b in (((.07, -.36), (.23, -.62)), ((.0, -.42), (.255, -.44)), ((.05, -.60), (.25, -.70)), ((.10, -.76), (.29, -.80)), ((.13, -.86), (.30, -1.02)), ((.20, -1.04), (.30, -.86))):
        L = math.hypot(b[0] - a[0], b[1] - a[1]); k.box(L, .10, .022, ((a[0] + b[0]) / 2 * m, y0 - .045, (a[1] + b[1]) / 2), (0, -math.degrees(math.atan2(b[1] - a[1], (b[0] - a[0]) * m)), 0), b=0, mid=True, **w)
    if not lite:
        with k.small():                                                                                              # the lines a 3D printer leaves
            for i in range(11): k.box(.006, d * .99, .012, (m * (INNER + .002), y0 - .06, -.83 - i * .028), b=0, col='#dcd7cc', mid=True)
    screw(k, .040, (PIVOT[0] * m, -.045, PIVOT[2]), cross=not lite, washer=True)

def layers(k, w, d, at, n=4):
    x, y, z = at
    for i in range(n): k.box(w * 1.9, .004, .008, (x, y, z - .030 + i * .02), col='#dcd7cc', b=0, mid=True)

def glue(k, points, r=.030):
    """Blobs of hot glue."""
    q = random.Random(len(points))
    with k.small():
        for p in points: k.ball(r * q.uniform(.7, 1.3), p, (q.uniform(0, 90), 0, q.uniform(0, 90)), (1.5, .8, .7), '#e9e3d2', n=1, gloss=.8, m='plain')


# ---------- put together ----------
def big(k, at, yaw, lean=0, swing=58, tilt=None, a=HOLD):
    """The tall one, as nodes that move. swing and lean are where it rests; the hand hangs straight down unless told otherwise."""
    tilt = -(lean + swing) if tilt is None else tilt; x, y, z = at
    with k.node('arm_base', (x, y, z), (0, 0, yaw)): foot(k)
    with k.node('arm_lower', LEAN, (lean, 0, 0), 'arm_base'): mast(k)
    with k.node('arm_upper', SHOULDER, (swing, 0, 0), 'arm_lower'): boom(k)
    with k.node('arm_wrist', WRIST, (tilt, 0, 0), 'arm_upper'): hand(k)
    for name, s in (('l', -1), ('r', 1)):
        turn = -s * a; gx = HAND + s * GEAR[0]
        with k.node('claw_' + name, (gx, GEAR[1], GEAR[2]), (0, turn, 0), 'arm_wrist'): bar(k, s, geared=True)
        with k.node('link_' + name, (gx - s * PIVOT[0], GEAR[1], GEAR[2] + PIVOT[2]), (0, turn, 0), 'arm_wrist'): bar(k, s)
        with k.node('jaw_' + name, (0, 0, -BAR), (0, -turn, 0), 'claw_' + name): finger(k, s)

def small(k, at, scale, yaw=0, lean=0, swing=30, a=40):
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
                        gx = HAND + s * GEAR[0]
                        with k.at(gx, GEAR[1], GEAR[2], ry=-s * a):
                            bar(k, s, True, True)
                            with k.at(0, 0, -BAR, ry=s * a): finger(k, s, True)
                        with k.at(gx - s * PIVOT[0], GEAR[1], GEAR[2] + PIVOT[2], ry=-s * a): bar(k, s, True)


# ---------- where the hand ends up ----------
def reach(at, yaw, lean, swing):
    """The point that the claw holds, in plan coordinates, when the hand hangs straight down."""
    l, s = math.radians(lean), math.radians(lean + swing); y = -SHOULDER[2] * math.sin(l) + WRIST[1] * math.cos(s) - WRIST[2] * math.sin(s) + GRIP[1]; z = LEAN[2] + SHOULDER[2] * math.cos(l) + WRIST[1] * math.sin(s) + WRIST[2] * math.cos(s) + GRIP[2]
    x = SHOULDER[0] + WRIST[0] + GRIP[0]; w = math.radians(yaw); return at[0] + x * math.cos(w) - y * math.sin(w), at[1] + x * math.sin(w) + y * math.cos(w), at[2] + z

def solve(at, target, lean=None):
    """Angles (yaw, lean, swing, tilt) that bring the claw to a point. It leans the mast only as far as it has to."""
    side = -(SHOULDER[0] + WRIST[0] + GRIP[0]); dx, dy = target[0] - at[0], target[1] - at[1]; far = math.sqrt(max(dx * dx + dy * dy - side * side, 0)); yaw = math.degrees(math.atan2(dy, dx)) + 90 + math.degrees(math.atan2(side, far)); best = None
    for l in ([lean] if lean is not None else [v * .5 for v in range(-60, 61)]):
        for i in range(2):
            a, R, off = math.radians(l), math.hypot(WRIST[1], WRIST[2]), math.atan2(WRIST[1], WRIST[2]); need_z = target[2] - at[2] - LEAN[2] - SHOULDER[2] * math.cos(a) - GRIP[2]
            if abs(need_z) > R: continue
            s = math.acos(need_z / R) + off; swing = math.degrees(s) - l; y = -SHOULDER[2] * math.sin(a) + WRIST[1] * math.cos(s) - WRIST[2] * math.sin(s) + GRIP[1]; miss = abs(y + far) + abs(l) * .0004
            if best is None or miss < best[0]: best = (miss, yaw, l, swing, -(l + swing))
    return best
