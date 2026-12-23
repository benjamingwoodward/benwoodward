"""The other machines of the yard: the seismometer, the electric car with its track, the planes and what they need to fly.

Each one is drawn around its own middle on the ground, with its front toward -y.
"""
from shed_bits import *
from shed_house import BEAM, CREAM, HONEY, ROOF, TEAL, boarding, lath, letters, worn

METAL = dict(col='steel', m='metal', gloss=.55)
DARK = dict(col='#2a2a30', m='metal', gloss=.4)
RAINBOW = ('red', 'orange', 'yellow', 'green', 'blue', 'purple', 'grey')


# ---------- the seismometer ----------
def seismometer(k, z):
    """The road shakes the ground, the heavy weight on its spring stays where it is, and the needle draws the difference.

    drum, drum2   turn around z and pull the paper to the left
    needle        swings around y, 16 degrees each way. Its pen touches the paper at .906 of the width of the panel `trace`
    mass, spring  the weight moves along z, the spring is stretched along z from its upper end
    """
    w, base, top = 3.05, .52, 2.62
    k.box(3.5, 1.62, .16, (0, 0, -.04), col='concrete', m='stone', b=.03, seg=1, sub=.7, grad=worn(z, .5, .12, '#6b6a58')); k.box(3.12, 1.24, base - .10, (0, 0, .10), col='#c6c1b7', m='stone', b=.045, seg=2, sub=.5, top=(.975, .94), grad=worn(z + .1, .42, .22, '#7d7a66'))
    with k.small():
        for i in range(9): k.cyl(.012, .006, (-1.35 + i * .335, -.595, .30), (90, 0, 0), '#8f8b80', n=6, b=0)                # holes of the formwork
    for sx in (1, -1):
        for sy in (1, -1): k.box(.115, .115, top - base - (.16 if sy > 0 else 0), (sx * 1.40, sy * .44, base), col=BEAM, b=.012, seg=1, m='wood', sub=.8); k.box(.19, .19, .05, (sx * 1.40, sy * .44, base), b=.006, seg=1, **DARK); [bolt(k, .016, .03, (sx * 1.40 + a * .07, sy * .44 - b * .07, base + .05)) for a, b in ((1, 1), (-1, 1))]
    with k.at(0, .46): boarding(k, -1.36, 1.36, lambda x: 2.36, z0=base + .02, cols=('#2f5e63', '#2b575c', '#33666b', '#2d5b60'), seed=5, d=.025, wide=(.19, .25))
    for x in (-1.40, 1.40): k.box(.09, .80, .09, (x, 0, 2.22), col=BEAM, b=.01, seg=1, m='wood'); k.box(.05, .78, .30, (x, 0, base + .02), col='#2b575c', b=.006, seg=1, m='boards')
    k.box(2.95, .10, .13, (0, -.44, top - .13), col=BEAM, b=.012, seg=1, m='wood', sub=.8)
    roof(k, 3.45, 1.55, (0, 0, top + .02), -9)
    # the paper
    x0, x1, y, lo = -1.17, .47, -.12, 1.30; mid = (x0 + x1) / 2
    k.box(x1 - x0, .004, .50, (mid, y - .200, lo + .05), col='#f3ecd8', b=0, sub=.3); k.box(x1 - x0, .004, .50, (mid, y + .200, lo + .05), col='#e9e0c8', b=0)
    k.panel('trace', 1.6, .5, (mid, y - .2055, lo + .30))
    for x, name in ((x0, 'drum'), (x1, 'drum2')):
        with part(k, name, x, y, lo): drum(k)
        for zz in (lo - .10, lo + .66): k.box(.12, .30, .05, (x, y, zz), b=.008, seg=1, **DARK); k.cyl(.045, .06, (x, y, zz - .005), **METAL, n=12, b=0)
        k.box(.05, .05, .82, (x, .16, lo - .12), b=.006, seg=1, **DARK); [k.box(.05, .30, .05, (x, .05, zz), b=.006, seg=1, **DARK) for zz in (lo - .10, lo + .66)]
    for zz in (lo - .10, lo + .69): k.box(2.62, .05, .05, (0, .16, zz), b=.006, seg=1, **DARK)
    k.box(1.50, .03, .025, (mid, y - .185, lo + .015), col='gold', b=0, m='metal', gloss=.7)                              # a rail that keeps the paper flat
    k.box(.16, .16, .15, (x0 + .33, y + .04, lo + .70), b=.012, seg=1, **DARK); k.cyl(.045, .03, (x0 + .33, y + .04, lo + .64), col='gold', n=10, b=0, m='metal'); k.box(.10, .005, .07, (x0 + .33, y - .044, lo + .74), col='orange', b=0)   # the motor that turns the first drum
    # the needle and the weight that holds it still
    px, pz = .98, lo + .30; k.box(.10, .16, .60, (px, .06, pz - .30), b=.012, seg=1, **DARK); k.cyl(.040, .26, (px, -.20, pz), (-90, 0, 0), n=12, b=0, **METAL); k.box(.05, .05, .5, (px, .16, pz - .62), b=0, **DARK)
    with part(k, 'needle', px, y - .24, pz): needle(k)
    mx = 1.20; k.box(.30, .30, .05, (mx - .02, -.06, 2.38), b=.008, seg=1, **DARK); k.cyl(.02, .07, (mx, -.06, 2.32), n=8, b=0, **METAL)
    with part(k, 'spring', mx, -.06, 2.34): spring(k, .055, -.42, 9, .010, col='silver', gloss=.8, step=8)
    with part(k, 'mass', mx, -.06, 1.92):
        k.cyl(.018, .09, (0, 0, -.06), n=8, b=0, **METAL); k.cyl(.115, .24, (0, 0, -.30), col='#b98a3c', b=.018, seg=2, n=20, m='metal', gloss=.75); k.cyl(.118, .02, (0, 0, -.15), col='#7d5c26', n=20, b=0, m='metal'); k.cyl(.012, .34, (0, 0, -.64), n=6, b=0, **METAL); k.cyl(.075, .012, (0, 0, -.64), n=12, b=0, **METAL)
        k.box(.16, .03, .02, (-.13, -.08, -.32), b=0, **METAL)
    k.lathe([(0, 0), (.115, 0), (.115, .26), (.104, .26), (.104, .02), (0, .02)], (mx, -.06, 1.14), col='#a9c4c0', n=16, gloss=.9, m='glass'); k.cyl(.100, .15, (mx, -.06, 1.155), col='#c98a2f', n=14, b=0, gloss=.9); k.box(.34, .34, .05, (mx - .02, -.04, 1.09), b=.008, seg=1, **DARK); k.box(.05, .05, .58, (mx, .10, base), b=0, **DARK)       # oil in a jar slows it down
    console(k, -1.30, .62, base + .06)
    # the name, and three feelers in the ground next to the road
    k.box(1.78, .05, .33, (-.12, -.80, top + .02), col=CREAM, b=.012, seg=1, m='wood', sub=.5); [lath(k, a, b, .04, .03, -.82, '#2f5e63') for a, b in (((-1.01, top + .02), (.77, top + .02)), ((-1.01, top + .35), (.77, top + .35)), ((-1.0, top + .02), (-1.0, top + .35)), ((.76, top + .02), (.76, top + .35)))]
    letters(k, 'SEISMOMETER', .235, (-.12, -.836, top + .185), '#2b2a2f', .02, 2, 6, .012, m='wood'); [k.box(.04, .20, .04, (x, -.74, top - .02), b=0, **DARK) for x in (-.80, .56)]
    k.cyl(.018, 1.9, (-.12 - .95, -.62, top - .15), (0, 90, 0), col='#ffd9a0', n=6, b=0, glow=.9, m='led'); k.box(1.96, .09, .03, (-.12, -.62, top - .115), b=.006, seg=1, **DARK); [k.lamp(x, -.60, top - .26, 2.6, 'lamp', .55, .06, .3, 1) for x in (-.80, .55)]
    k.solid(0, 0, 3.3, 1.5, 2.6)

def roof(k, w, d, at, tilt, n=None):
    """Corrugated iron on two battens. tilt: how much it falls toward the back, in degrees."""
    n = n or round(w / .115); V, F, m = [], [], n * 4
    for i in range(m + 1):
        x, z = -w / 2 + w * i / m, .022 * math.cos(i * math.pi / 2)
        V += [(x, -d / 2, z), (x, d / 2, z)]
    F = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(m)]
    with k.at(*at, rx=tilt):
        rust = lambda P, C: C + (lin('#8a5a3c') - C) * (.55 * np.clip(np.sin(P[:, 0:1] * 5.3 + 1.2 * np.sin(P[:, 1:2] * 2.1)) - .55, 0, 1) / .45 * .8)
        k.mesh(V, F, (0, 0, .05), col='#8d9a9c', m='metal', gloss=.4, smooth=60, mods=[thicken(.010)], grad=rust)
        for y in (-d / 2 + .16, d / 2 - .22): k.box(w - .10, .07, .07, (0, y, -.045), col=BEAM, b=0, m='wood')
        with k.small(): [k.cyl(.016, .02, (-w / 2 + .2 + i * (w - .4) / 5, y, .072), col='#5a4030', n=6, b=0, m='metal') for i in range(6) for y in (-d / 2 + .16, d / 2 - .22)]

def drum(k, r=.198, h=.60):
    """Holds the paper. The holes in its rims show that it turns."""
    k.cyl(r, h - .08, (0, 0, .04), col='#efe6cf', n=26, b=0, sub=.3)
    for z in (0, h - .04): k.cyl(r + .035, .035, (0, 0, z), col='#c39a4a', n=26, b=.006, seg=1, m='metal', gloss=.7)
    for i in range(6): a = i * math.tau / 6; k.cyl(.035, .012, (.13 * math.cos(a), .13 * math.sin(a), h - .008), col='#4a3a1c', n=8, b=0)
    k.cyl(.03, .10, (0, 0, h - .02), n=8, b=0, **METAL); k.box(.012, .10, .012, (0, .16, h + .0), col='red', b=0)

def needle(k, L=.68):
    """A long, light arm with a pen at its end, and a brass weight that balances it."""
    k.slab([(.05, -.022), (-L + .06, -.007), (-L + .06, .007), (.05, .022)], .014, col='#e8452a', b=0, m='metal', gloss=.5); k.cyl(.034, .05, (0, 0, 0), (90, 0, 0), 'gold', n=14, b=.004, seg=1, mid=True, m='metal', gloss=.8); screw(k, .018, (0, -.024, 0))
    k.box(.19, .014, .020, (.12, 0, 0), b=0, mid=True, **METAL); k.cyl(.036, .05, (.20, 0, 0), (0, 90, 0), 'gold', n=12, b=.006, seg=1, mid=True, m='metal', gloss=.8)
    k.box(.055, .045, .045, (-L + .03, .004, 0), col='#24242a', b=.006, seg=1, mid=True); k.cyl(.014, .05, (-L, .030, 0), (90, 0, 0), '#3b74b8', n=8, b=0); k.tube([(-L + .05, .0, .015), (-L + .20, .01, .055), (-.10, .012, .035), (.02, .02, .02)], .006, col='#3b74b8', n=4)

def console(k, x0, x1, z, d=.40, h=.58):
    """The electronics, in a case made of see-through roofing sheet. The display is the panel `lcd`."""
    w, x, y = x1 - x0, (x0 + x1) / 2, -.36
    k.box(w, d, .025, (x, y + d / 2, z), col='#d9d2c0', b=0); k.box(w, .02, h, (x, y + d - .01, z), col='#cfc7b2', b=0, sub=.5); tilt = -14
    with k.at(x0 + .62, y + .10, z + .33, rx=tilt):                                                                      # the display on its green board
        k.box(1.06, .02, .40, (0, .02, 0), col='#2f8a5c', b=0, mid=True, gloss=.4); k.box(.92, .045, .29, (0, -.004, 0), col='#141418', b=.008, seg=1, mid=True, gloss=.7); k.box(.80, .004, .205, (0, -.0275, 0), col='#24409c', b=0, mid=True, glow=.55, gloss=.8, m='led'); k.panel('lcd', .78, .2, (0, -.031, 0))
        for sx in (1, -1): [k.cyl(.020, .01, (sx * .498, .012, sz * .165), (90, 0, 0), 'gold', n=10, b=0, m='metal') for sz in (1, -1)]
        k.box(.62, .03, .022, (-.14, .02, .180), col='black', b=0, mid=True); [k.box(.008, .05, .008, (-.42 + i * .037, -.01, .180), col='gold', b=0, mid=True, m='metal') for i in range(16)]
    k.lamp(x0 + .62, y - .10, z + .34, 1.1, '#6f8cff', .16, .05, 0)
    with k.at(x0 + 1.42, y + .17, z + .03):                                                                              # the board that does the thinking
        k.box(.62, .30, .02, (0, 0, 0), (24, 0, 0), '#1f3f7a', b=0, gloss=.4)
        with k.at(0, 0, .02, rx=24): k.box(.20, .07, .025, (.05, -.04, 0), col='black', b=0); k.box(.11, .09, .055, (-.27, .07, 0), b=0, **METAL); k.box(.10, .07, .05, (-.26, -.09, 0), col='black', b=0); k.box(.50, .025, .04, (.05, .125, 0), col='black', b=0); k.box(.44, .025, .04, (.07, -.125, 0), col='black', b=0); k.box(.03, .02, .012, (.20, .04, 0), col='#7dff9a', b=0, glow=1, m='led')
    k.box(.56, .17, .035, (x0 + .40, y + .16, z + .025), (0, 0, 3), '#f3efe4', b=.004, seg=1); [k.box(.52, .004, .002, (x0 + .40, y + .16 + s * .07, z + .061), (0, 0, 3), ('red', '#3b74b8')[s > 0], b=0) for s in (1, -1)]
    k.slab([(-.05, 0), (.05, 0), (.05, .28), (-.05, .28)], .02, (x0 + 1.20, y + .06, z + .10), (-14, 0, 0), '#f3efe4', 0)        # the slotted piece
    for i, c in enumerate(RAINBOW): a = x0 + .20 + i * .03; k.tube([(a, y + .14, z + .06), (a + .10, y + .07 - i * .006, z + .13 - i * .008), (x0 + .80 + i * .02, y + .05 + i * .004, z + .05 + i * .007), (x0 + 1.22 + i * .055, y + .06, z + .08)], .0075, col=WIRE[c], n=4, gloss=.4)
    for i, c in enumerate(('red', 'black', 'green')): k.tube([(x0 + 1.00, y + .12, z + .44), (x0 + 1.14 + i * .05, y + .10, z + .53 - i * .02), (x0 + 1.34 + i * .05, y + .20, z + .30), (x0 + 1.44 + i * .05, y + .28, z + .13)], .0075, col=WIRE[c], n=4, gloss=.4)
    edge = dict(col='#dfe8e4', b=0, gloss=.8)
    for zz in (z + .02, z + h): k.box(w + .02, .012, .012, (x, y - .012, zz), **edge); k.box(w + .02, d, .008, (x, y + d / 2, zz), **edge) if zz > z + .1 else None
    n = round(w / .075); [k.box(.005, .010, h - .03, (x0 + w * i / n, y - .010, z + .03), **edge) for i in range(n + 1)]; [k.box(.008, d, h, (xx, y + d / 2, z), **edge) for xx in (x0,)]
    with part(k, 'clear_case', x, y - .012, z + .02): k.box(w, .004, h - .02, col='#eaf4f1', b=0, m='glass', gloss=1)

def feeler(k, x, y, z, rz=0, to=()):
    """A geophone: a coil and a magnet in an orange can, pushed into the ground. to: where its cable runs."""
    with k.at(x, y, z, rz=rz): k.cyl(.085, .13, (0, 0, .02), col='orange', b=.016, seg=2, n=16, gloss=.35); k.cyl(.030, .05, (0, 0, .15), col='black', n=10, b=0); k.cyl(.10, .02, (0, 0, .01), col='black', n=16, b=0); k.cyl(.012, .10, (0, 0, -.08), n=6, b=0, r2=.03, **METAL); k.box(.07, .003, .05, (0, -.086, .06), col='white', b=0)
    if to: k.tube([(x, y, z + .19), (x + .02, y + .05, z + .22), *to], .012, col='black', n=4)


# ---------- the electric car ----------
AXLE, TRACK, WHEEL = .63, .49, .275                                         # half the wheelbase, half the width between the wheels, their radius

def ecar(k, z=0):
    """A buggy chassis with a big battery, and a cardboard beam that carries the camera over its nose.

    ecar            the whole car, front toward -y
    ecar_wheel_..   fl, fr, rl, rr: roll around x, the front ones steer around z up to 28 degrees
    eye             the camera: looks along -y, turns around z (75 degrees each way) and nods around x (-25 to 35 degrees)
    """
    with part(k, 'ecar', 0, 0, z): chassis(k); suspension(k); power(k); neck(k)
    for name, x, y in (('fl', -TRACK, -AXLE), ('fr', TRACK, -AXLE), ('rl', -TRACK, AXLE), ('rr', TRACK, AXLE)):
        with k.node('ecar_wheel_' + name, (x, y, WHEEL), (0, 0, 0), 'ecar'): buggy_wheel(k, 1 if x > 0 else -1)
    with k.node('eye', EYE, (6, 0, -34), 'ecar'): eye(k)

def buggy_wheel(k, side, r=WHEEL, w=.225):
    """A wide knobby tire on a white five-spoke rim. side: where the outside is."""
    rub = dict(col='#26252a', gloss=.12)
    k.lathe([(r * .60, -w * .46), (r * .80, -w * .50), (r * .93, -w * .43), (r * .955, -w * .20), (r * .955, w * .20), (r * .93, w * .43), (r * .80, w * .50), (r * .60, w * .46)], rot=(0, 90, 0), n=24, smooth=50, **rub)
    for row, (x, tilt, m) in enumerate(((-w * .36, 16, 15), (0, 0, 15), (w * .36, -16, 15))):
        for i in range(m):
            with k.at(rx=(i + .5 * (row % 2)) * 360 / m): k.box(w * .25, .040, .030, (x, 0, r * .94), (0, -tilt, 0), b=0, **rub)
    for s in (1, -1):
        for i in range(15):
            with k.at(rx=(i + .25) * 24): k.box(.018, .026, .050, (s * w * .49, 0, r * .80), (0, s * 12, 0), b=0, **rub)
    rim = dict(col='#ece6d8', gloss=.4); k.lathe([(r * .60, -w * .44), (r * .60, w * .44), (r * .55, w * .44), (r * .52, 0), (r * .55, -w * .44), (r * .60, -w * .44)], rot=(0, 90, 0), n=20, **rim)
    with k.at(side * w * .20):
        for i in range(5):
            with k.at(rx=i * 72): k.slab([(-.036, .02), (.036, .02), (.026, r * .57), (-.026, r * .57)], .026, rot=(0, 0, 90), b=.004, seg=1, **rim)
        k.cyl(.050, .05, (0, 0, 0), (0, 90, 0), n=14, b=.006, seg=1, mid=True, **rim); bolt(k, .026, .04, (side * .02, 0, 0), (0, 90 * side, 0), 'orange')
    k.cyl(r * .34, .012, (-side * w * .16, 0, 0), (0, 90, 0), n=16, b=0, mid=True, **METAL)

def chassis(k):
    tub = dict(col='#303138', gloss=.35, m='plain'); P = [(.10, -.86), (.17, -.74), (.17, -.44), (.27, -.34), (.27, .40), (.17, .50), (.17, .76), (.10, .84)]; out = P + [(-x, y) for x, y in reversed(P)]
    flat(k, out, .032, (0, 0, .165), b=.008, seg=1, **tub)
    for s in (1, -1):
        k.box(.022, .76, .095, (s * .268, .03, .185), (0, s * 14, 0), b=.006, seg=1, **tub)
        for i in range(4): k.box(.026, .10, .045, (s * .273, -.24 + i * .18, .215), (0, s * 14, 0), 'black', b=0)
    k.box(.30, .03, .10, (0, -.36, .19), b=.006, seg=1, **tub); k.box(.30, .03, .10, (0, .42, .19), b=.006, seg=1, **tub)
    # a bent pipe as bumper, foam behind it, and two lights
    k.tube([(-.13, -.80, .20), (-.30, -.93, .22), (-.20, -1.02, .235), (0, -1.045, .24), (.20, -1.02, .235), (.30, -.93, .22), (.13, -.80, .20)], .018, col='orange', n=6, m='metal', gloss=.5)
    k.box(.36, .09, .10, (0, -.93, .18), col='#24242a', b=.03, seg=2)
    for s in (1, -1): k.cyl(.044, .05, (s * .105, -.985, .275), (90, 0, 0), 'black', n=14, b=0); k.cyl(.034, .008, (s * .105, -1.033, .275), (90, 0, 0), '#fff1cf', n=12, b=0, glow=1, m='led')
    k.slab([(-.13, 0), (.13, 0), (.10, .05), (-.10, .05)], .16, (0, -.90, .165), col='#24242a', b=0)
    # a whip with a flag, so that nobody steps on it
    k.tube([(-.21, .70, .22), (-.215, .74, .80), (-.22, .84, 1.42), (-.22, .97, 1.86)], .007, col='char', n=4); k.cyl(.02, .08, (-.21, .70, .19), n=8, b=0, **METAL)
    V = [(-.22, .84 + .115 * i + (.13 * (v - 1.45) / .4 if i == 0 else .01), v + .025 * math.sin(i * 1.7) * (i / 3)) for v in (1.60, 1.84) for i in range(4)]; k.mesh(V, [(i, i + 1, i + 5, i + 4) for i in range(3)], col='orange', m='cloth', smooth=60, mods=[thicken(.004)])

def suspension(k):
    arm = dict(col='#222227', gloss=.35)
    for y, s_ in ((-AXLE, -1), (AXLE, 1)):
        k.slab([(-.10, 0), (.10, 0), (.185, .16), (.16, .25), (.08, .27), (-.08, .27), (-.16, .25), (-.185, .16)], .022, (0, y + s_ * .075, .22), b=.004, seg=1, **arm)            # shock tower
        k.box(.19, .19, .13, (0, y, .19), col='#3a3b43', b=.02, seg=1, gloss=.4)                                         # gearbox
        for s in (1, -1):
            for dy in (.085, -.085): k.tube([(s * .10, y + dy, .200), (s * .36, y + dy * .25, .235)], .016, n=5, round=False, **arm)
            k.box(.20, .10, .014, (s * .23, y, .212), (0, -s * 7, 0), b=0, **arm); k.tube([(s * .11, y + s_ * .04, .335), (s * .37, y + s_ * .02, .325)], .009, n=5, round=False, **METAL); k.tube([(s * .08, y, .265), (s * .40, y, .272)], .011, n=6, round=False, **METAL)
            k.box(.035, .10, .15, (s * .385, y, .20), b=.01, seg=1, **arm)
            a, b = Vector((s * .165, y + s_ * .105, .465)), Vector((s * .285, y + s_ * .09, .235)); d = b - a; L = d.length; tilt = math.degrees(math.atan2(-d.x, -d.z)) + 180
            with k.at(*a, ry=-tilt + 0): k.cyl(.020, L * .55, (0, 0, L * .02), col='#c39a4a', n=8, b=0, m='metal', gloss=.7); k.cyl(.009, L, (0, 0, 0), n=6, b=0, **METAL); spring(k, .036, L * .86, 6, .0065, (0, 0, L * .06), col='red', step=7, n=3, m='plain', gloss=.4)
    k.tube([(-.36, -AXLE + .10, .27), (0, -AXLE + .13, .29), (.36, -AXLE + .10, .27)], .008, n=5, round=False, **METAL)
    k.cyl(.012, 2 * AXLE - .2, (0, AXLE - .1, .235), (90, 0, 0), n=8, b=0, **METAL)

def power(k):
    """Battery, motor, controller and all the wires that nobody has tidied up yet."""
    with k.at(.135, .02, .20, rz=1):
        k.box(.165, .56, .125, col='#c8322a', b=.022, seg=2, gloss=.45); k.box(.167, .30, .127, (0, .03, -.001), col='#e9e4d6', b=.022, seg=1, gloss=.5); k.box(.169, .11, .129, (0, .02, -.002), col='#2f6fb0', b=.02, seg=1, gloss=.5)
        for y in (-.20, .20): k.box(.190, .045, .140, (0, y, -.005), col='#24242a', b=.02, seg=1, m='cloth')
    for i, (c, dx) in enumerate((('red', .03), ('black', -.02))): k.tube([(.135 + dx, .30, .26), (.15 + dx, .42, .38), (.06 + dx, .40, .46), (-.06 + dx, .24, .42), (-.13, .16 + i * .03, .32)], .014, col=WIRE[c], n=6, gloss=.4)
    k.box(.075, .10, .055, (.02, .335, .435), (0, 14, 32), '#f0ebe0', b=.008, seg=1, gloss=.4)                                # the white connector
    k.cyl(.080, .22, (-.02, AXLE - .20, .275), (0, 90, 0), n=18, b=.010, seg=1, mid=True, col='#b9bbbf', m='metal', gloss=.75)
    for i in range(7): k.cyl(.094, .010, (-.10 + i * .028, AXLE - .20, .275), (0, 90, 0), col='#3f78a8', n=16, b=0, mid=True, m='metal', gloss=.6)
    gear(k, .078, .016, 18, (.155, AXLE - .09, .275), (0, 0, 90), 'white', hub=False); gear(k, .030, .02, 9, (.155, AXLE - .195, .275), (0, 0, 90), 'gold', hub=False, m='metal')
    k.box(.15, .19, .075, (-.165, .15, .20), col='#22222a', b=.01, seg=1, gloss=.4); [k.box(.014, .16, .045, (-.215 + i * .025, .15, .272), col='#3f78a8', b=0, m='metal', gloss=.5) for i in range(5)]
    k.box(.22, .28, .014, (-.14, -.14, .235), col='#2f7a55', b=0, gloss=.4); [k.cyl(.008, .045, (-.14 + a * .09, -.14 + b * .12, .195), col='gold', n=6, b=0, m='metal') for a in (1, -1) for b in (1, -1)]
    k.box(.09, .09, .018, (-.13, -.16, .249), col='black', b=0); k.box(.05, .07, .035, (-.20, -.04, .249), b=0, **METAL); k.box(.18, .022, .035, (-.14, -.262, .249), col='black', b=0); k.box(.018, .012, .010, (-.06, -.06, .249), col='#7dff9a', b=0, glow=1, m='led'); k.box(.018, .012, .010, (-.09, -.06, .249), col='#ff6a3c', b=0, glow=1, m='led')
    q = random.Random(3)
    for i, c in enumerate(('yellow', 'orange', 'white', 'yellow', 'brown', 'red', 'white', 'green')):                     # wires from the board up into the beam
        a, b = -.22 + i * .023, q.uniform(-.03, .03); k.tube([(a, -.262, .275), (a + b, -.32 + b, .42 + .03 * math.sin(i * 2)), (.02 + b, -.16 + b, .50 + .02 * (i % 3)), (-.03 + i * .010, .10, .515), (-.03 + i * .010, .30, .56)], .008, col=WIRE[c], n=4, gloss=.35)

TILT = 17                                                                   # the beam climbs toward the front
_t = math.radians(TILT); HOLD = (0, .70, .56)                               # its lower end
BEAM_L = 1.06; TIP = (0, HOLD[1] - BEAM_L * math.cos(_t), HOLD[2] + BEAM_L * math.sin(_t))
EYE = (0, TIP[1] - .105, TIP[2] + .47)

def neck(k):
    """The cardboard beam, open in front, and on it one servo that nods and one that turns."""
    kraft, w, h, t = '#a8754c', .24, .20, .012; q = random.Random(2)
    with k.at(*HOLD, rx=-TILT):
        shade = lambda P, C: C * (.82 + .30 * np.random.RandomState(1).rand(len(P) // 3, 1).repeat(3, 0))
        for s in (1, -1): k.box(t, BEAM_L, h, (s * (w - t) / 2, -BEAM_L / 2, 0), col=kraft, b=0, mid=True, sub=.22, m='plain'); k.box(w - 2 * t, BEAM_L, t, (0, -BEAM_L / 2, s * (h - t) / 2), col=('#9c6b45', '#b58055')[s > 0], b=0, mid=True, sub=.22, m='plain')
        k.box(w - .02, .006, h - .02, (0, -.02, 0), col='#5e4129', b=0, mid=True); k.box(w - .03, .006, h - .03, (0, -BEAM_L + .30, 0), col='#3a2a1d', b=0, mid=True)
        for s in (1, -1): k.box(t + .004, .014, h + .006, (s * (w - t) / 2, -BEAM_L - .002, 0), col='#e9e2d2', b=0, mid=True); k.box(w, .014, t + .004, (0, -BEAM_L - .002, s * (h - t) / 2), col='#e9e2d2', b=0, mid=True)
        for yy, a in ((-.24, 3), (-.72, -2)): k.box(w + .010, .055, h + .010, (0, yy, 0), (0, 0, a), '#d8c08e', b=0, mid=True, gloss=.35)           # parcel tape
        k.cyl(.075, .004, (w / 2 + .001, -.48, 0), (0, 90, 0), CREAM, n=20, b=0); k.text('3', .115, .003, (w / 2 + .006, -.48, 0), (90, 0, 90), 'char'); k.cyl(.075, .004, (-w / 2 - .001, -.48, 0), (0, -90, 0), CREAM, n=20, b=0); k.text('3', .115, .003, (-w / 2 - .006, -.48, 0), (90, 0, -90), 'char')
        k.box(.09, .15, .035, (.03, -.30, h / 2), (0, 0, 6), '#cfd3d6', b=.006, seg=1, gloss=.5); k.box(.012, .012, .006, (.05, -.26, h / 2 + .035), col='#7dff9a', b=0, glow=1, m='led')       # the radio on top
    for s in (1, -1): k.tube([(s * .10, AXLE + .08, .44), (s * .085, .62, .57)], .012, n=6, round=False, **METAL); k.tube([(s * .15, -.02, .20), (s * .10, .06, .665)], .011, n=6, round=False, **METAL)
    x, y, z = TIP
    k.box(.10, .16, .16, (0, y - .01, z + .02), col='#2a2a30', b=.01, seg=1, mid=True); servo(k, .23, .115, .21, (.07, y - .10, z + .085), (0, 90, 0), label=None); k.cyl(.052, .016, (.082, y - .10, z + .085), (0, 90, 0), 'white', n=14, b=0)      # nods
    k.box(.018, .13, .26, (.098, y - .10, z + .055), b=.004, seg=1, **DARK); k.box(.22, .13, .016, (0, y - .10, z + .20), b=.004, seg=1, **DARK)
    servo(k, .21, .115, .20, (0, EYE[1], z + .425), (0, 0, 90), label='#9a8f88'); k.cyl(.050, .035, (0, EYE[1], z + .42), col='#3a3a42', n=16, b=0, m='metal', gloss=.7)                         # turns
    wires(k, [(.0, y - .16, z + .24), (-.09, y - .20, z + .15), (-.11, y - .08, z - .02), (-.02, y + .06, z - .02), (0, y + .20, z - .06)], ('brown', 'red', 'yellow'), .008)
    for i, (c, a) in enumerate((('yellow', .02), ('red', .05), ('brown', -.02), ('orange', .08))): k.tube([(-.04 + i * .03, y + .20, z - .05), (-.03 + i * .03, y - .05 - .02 * i, z - .03 + .03 * i), (.05 + a, y - .06, z + .12 + a), (.14 + a, y + .06, z + .24 + a), (.13, y + .10, z + .38)], .010, col=WIRE[c], n=5, gloss=.4)
    with k.at(.15, y + .12, z + .32, rz=22, ry=-30): k.box(.19, .008, .17, (.03, 0, 0), col='#1b1a1f', b=0, mid=True, gloss=.6); k.box(.05, .022, .12, (-.06, 0, .02), (0, 20, 0), '#1b1a1f', b=0, mid=True, gloss=.6)          # black tape around a joint of the cable
    wires(k, [(.13, y + .08, z + .38), (.12, y + .02, z + .50), (.07, EYE[1] + .16, EYE[2] + .02)], ('black', 'red', 'yellow'), .007)

def eye(k):
    """A flat black box with a round lens in front. It looks along -y."""
    b = dict(col='#1f1e23', gloss=.45)
    k.cyl(.044, .03, (0, 0, -.03), col='white', n=14, b=0); k.box(.33, .40, .085, (0, .035, 0), b=.012, seg=2, **b); k.box(.29, .36, .012, (0, .035, .082), col='#2d2c33', b=.004, seg=1, gloss=.4)
    for x, y in ((-.07, -.06), (.09, .04)): k.box(.08, .055, .022, (x, y + .02, .092), b=.006, seg=1, **b)
    with k.small(): [screw(k, .011, (sx * .135, .035 + sy * .165, .094), (0, 0, 0), cross=False) for sx in (1, -1) for sy in (1, -1)]
    with k.at(0, -.16, .045):
        k.box(.15, .06, .115, (0, 0, 0), b=.014, seg=1, mid=True, **b); k.lathe([(.040, 0), (.074, .0), (.074, .075), (.064, .095), (.052, .095), (.044, .045), (0, .045)], (0, -.02, 0), (90, 0, 0), '#19181c', n=20, gloss=.6)
        k.lathe([(.060, .096), (.070, .090), (.072, .080), (.075, .080), (.075, .094), (.062, .100)], (0, -.02, 0), (90, 0, 0), 'signal', n=20, glow=1, m='led'); k.ball(.043, (0, -.058, 0), k=(1, .55, 1), col='#22335c', n=2, gloss=1, m='glass'); k.ball(.010, (-.014, -.082, .016), col='white', n=1, glow=.8, m='led')
    k.tube([(.0, -.17, -.005), (.0, -.195, -.045), (-.0, -.165, -.075), (.0, -.10, -.055), (0, -.07, -.004)], .004, col='#d9762f', n=4); V = [(sx * .035, y, z) for y, z in ((-.17, -.01), (-.196, -.045), (-.168, -.078), (-.11, -.06), (-.07, -.004)) for sx in (1, -1)]; k.mesh(V, [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(4)], col='#d9762f', smooth=60, mods=[thicken(.003)], gloss=.5)       # the ribbon cable
