"""Redo (age 22): a parcel hall with an office on top, on a terrace high over the valley. Autumn, night.

One conveyor leaves the building, turns around the terrace and goes back in: a return, as a loop you can see from the road.
Three machines stand along it, one for each number of the story. Everything is drawn in the frame of the terrace:
+x is the way the road runs past, -y looks at the road, +y at the valley, and z = 0 is the terrace floor.
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0])
import re
from tech import *; from island import ground, road_at

k = Kit('redo')
OX, OY, TURN, FLOOR = 21.8, -15.4, 218, 13.05
GREEN, CONCRETE, WARM, AUTUMN = '#17463a', '#b5b0a8', '#ffdcae', ['#c9622b', '#d9902f', '#a8432a', '#e0b04a']
def world(x, y): a = math.radians(TURN); return OX + x * math.cos(a) - y * math.sin(a), OY + x * math.sin(a) + y * math.cos(a)
def land(x, y): return ground(*world(x, y)) - FLOOR


# ---------- the loop ----------
MID, BEND, WEST, EAST = .85, 2.3, -5.2, 1.9             # two straight runs and two half circles: the middle line, the radius, the centers
WALL = -1.5                                             # the concrete wall that the loop passes twice
SIDE, ARC = EAST - WEST, math.pi * BEND; ROUND = 2 * (SIDE + ARC); STEP = ROUND / round(ROUND / .15)

def loop_path():
    out = []
    for i in range(round(ROUND / STEP)):
        s = i * STEP
        if s < SIDE: out.append((WEST + s, MID - BEND))
        elif s < SIDE + ARC: a = (s - SIDE) / BEND - math.pi / 2; out.append((EAST + BEND * math.cos(a), MID + BEND * math.sin(a)))
        elif s < 2 * SIDE + ARC: out.append((EAST - (s - SIDE - ARC), MID + BEND))
        else: a = (s - 2 * SIDE - ARC) / BEND + math.pi / 2; out.append((WEST + BEND * math.cos(a), MID + BEND * math.sin(a)))
    # low in front, high at the back, so that the road sees the whole loop
    keys = [(0, 1.0), (3.7, .80), (SIDE, .84), (SIDE + ARC, 2.06), (SIDE + ARC + 3.4, 2.12), (2 * SIDE + ARC, 1.98), (ROUND, 1.0)]
    z = np.interp(np.arange(len(out)) * STEP, *zip(*keys)); w = round(1.1 / STEP); z = sum(np.roll(z, j) for j in range(-w, w + 1)) / (2 * w + 1)
    return [Vector((x, y, float(h))) for (x, y), h in zip(out, z)]

LOOP = loop_path(); FRAME = frames(LOOP, True)
AT_RING, AT_GATE = WALL - WEST, 2 * SIDE + 1.5 * ARC    # meters along the loop
def along(s): return FRAME[round(s / STEP) % len(LOOP)]

@contextmanager
def riding(name, s):
    """A node that lies on the conveyor, s meters along it. Its +y points the way it travels."""
    p, right, up = along(s); m = k.stack[-1] @ (Matrix.Translation(p) @ Matrix((right, up.cross(right), up)).transposed().to_4x4())
    with k.node(name, tuple(m.translation), tuple(math.degrees(a) for a in m.to_euler())): yield

def conveyor():
    V, F, n = [], [], 7
    for p, s, u in FRAME:                               # rollers
        f, b = u.cross(s), len(V)
        for e in (-.405, .405): V += [p + s * e - u * .045 + (f * math.cos(a) + u * math.sin(a)) * .045 for a in (math.tau * i / n for i in range(n))]
        F += [(b + i, b + (i + 1) % n, b + n + (i + 1) % n, b + n + i) for i in range(n)]
    k.mesh(V, F, col='silver', m='metal', gloss=.55, smooth=80); half = FRAME[::2]; path = [p for p, _, _ in half]
    sweep(k, path, bar(-.41, .41, -.17, -.145), closed=True, col='char', m='metal')
    for e in (1, -1):
        sweep(k, path, [(e * .42, -.20), (e * .485, -.20), (e * .485, .07), (e * .42, .07)], closed=True, col=CEDAR, m='wood', j=.04); line(k, [p + s * e * .493 - u * .135 for p, s, u in half], WARM, .011, closed=True)
        k.tube([p + s * e * .465 + u * .215 for p, s, u in half], .010, col='steel', m='metal', n=4, round=False, closed=True, gloss=.5)
    for i in range(round(ROUND / 1.43)):                # legs, and the posts of the guide rail
        s = i * 1.43 + .35; p, right, up = along(s)
        for e in (1, -1):
            a = p + right * e * .455; k.box(.035, .035, .18, (a.x, a.y, a.z + .05), col='steel', m='metal', b=0)
            if min(abs(s - AT_RING), abs(s - AT_GATE)) > .75 and abs(p.x - WALL) > .3: a = p + right * e * .37; k.box(.055, .055, p.z - .18, (a.x, a.y, 0), (0, 0, math.degrees(math.atan2(right.y, right.x))), 'char', m='metal', b=.008, seg=1); k.cyl(.07, .015, (a.x, a.y, 0), col='char', m='metal', n=8, b=0)
        if min(abs(s - AT_RING), abs(s - AT_GATE)) > .75 and abs(p.x - WALL) > .3: a, b = p + right * .37, p - right * .37; z = max(.18, p.z - .55); k.tube([(a.x, a.y, z), (b.x, b.y, z)], .018, col='char', m='metal', n=5, round=False)
    for s in (1.5, 8.6, 19.9, 27.4):                    # sensors that watch what passes
        p, right, up = along(s); a = p + right * .53; rz = math.degrees(math.atan2(right.y, right.x))
        k.box(.05, .09, .62, (a.x, a.y, a.z - .2), (0, 0, rz), 'char', m='metal', b=.01, seg=1); k.box(.12, .12, .09, (a.x, a.y, a.z + .40), (0, 0, rz), 'orange', m='metal', b=.018, seg=1); k.ball(.018, (a.x, a.y, a.z + .52), col='signal', m='led', glow=1, n=1)
    for i in range(20): p, right, up = along(AT_RING + i * ROUND / 20); f = up.cross(right); k.spot(f'loop_{i + 1:02d}', *p, rz=math.degrees(math.atan2(-f.x, f.y)))

def shop(w=.46, wall='cream', stripe='orange', roof=None, sign='char'):
    """A web store as a model: awning, lit window, sign. It rides the conveyor to be opened."""
    d, h = w * .74, w * .72; k.box(w * 1.10, d * 1.16, .03, col='char', m='plain', b=.008, seg=1); k.box(w, d, h, (0, 0, .03), col=wall, m='plaster', b=.008, seg=1)
    k.box(w * .46, .012, h * .44, (-w * .17, -d / 2, .03 + h * .16), col='#ffd592', m='led', b=0, glow=.8); k.box(w * .24, .012, h * .60, (w * .27, -d / 2, .03), col=sign, m='wood', b=0); k.box(w * .16, .008, h * .30, (w * .27, -d / 2 - .007, .03 + h * .24), col='#ffe3b0', m='led', b=0, glow=.7)
    n = 5; u = w * 1.04 / n
    for i in range(n): x = -w * .52 + (i + .5) * u; k.mesh([(x - u / 2, -d / 2, h * .92), (x + u / 2, -d / 2, h * .92), (x + u / 2, -d / 2 - w * .24, h * .70), (x - u / 2, -d / 2 - w * .24, h * .70)], [(0, 1, 2, 3)], col=stripe if i % 2 == 0 else 'white', m='cloth', mods=[thicken(.012)])
    if roof: k.slab([(-w * .56, h + .02), (w * .56, h + .02), (0, h + w * .40)], d * 1.12, col=roof, m='shingle', b=.008, seg=1)
    else: k.box(w * 1.04, d * 1.04, .035, (0, 0, h + .02), col=sign, m='metal', b=.006, seg=1); k.box(w * .62, .03, w * .17, (0, -d * .34, h + .05), col=stripe, m='plain', b=.008, seg=1); k.box(w * .44, .008, w * .05, (0, -d * .34 - .018, h + .10), col='white', m='led', b=0, glow=.5)

def freight():
    """What rides on the loop: parcels from the building, stores on their way to the gate."""
    size = [(.46, .40, .30, 'orange'), (.36, .44, .22, 'teal'), (.52, .36, .36, 'white'), (.30, .34, .26, 'orange'), (.44, .52, .18, 'gold'), (.40, .38, .38, 'teal'), (.34, .30, .20, 'white')]; where = [1.0, 2.55, AT_RING + .15, 6.1, 12.6, 15.7, 27.0]
    for i, ((w, d, h, tape), s) in enumerate(zip(size, where)):
        with riding(f'parcel{i + 1}', s): parcel(k, w, d, h, (0, 0, 0), (-1) ** i * 6, ['#c99f6b', '#b98d5c', '#d4ad7b'][i % 3], tape)
    for i, (s, kw) in enumerate(((AT_GATE, dict(wall='cream', stripe='orange', roof='slate')), (22.7, dict(wall='duck', stripe='falu', sign='navy')), (20.6, dict(wall='rose', stripe='teal', roof='falu')))):
        with riding(f'store{i + 1}', s): shop(**kw)


# ---------- the terrace ----------
def bow(y0, x0, x1, y1=5.3, n=30, corner=.5):
    """The plan of one layer, counterclockwise: a straight front at y0 that ends at x1, and the whole left end round, like the loop on top of it."""
    r, cy = (y1 - y0) / 2, (y1 + y0) / 2; arc = lambda x, y, r, a, b, m: [(x + r * math.cos(t), y + r * math.sin(t)) for t in (math.radians(a + (b - a) * i / m) for i in range(m + 1))]
    return arc(x1 - corner, y0 + corner, corner, -90, 0, 5) + [(x1, y1)] + arc(x0, cy, r, 90, 270, n)

def terrace():
    top, second, third = bow(-3.6, -5.2, 5.2), bow(-3.9, -5.35, 2.6, 5.15), bow(-4.25, -5.5, -1.0, 5.15)
    layer(k, top, [-.16, -.03], col=CONCRETE, m='stone', b=.02); layer(k, second, [-.34, -.19], col=CONCRETE, m='stone', b=.02, j=.02); layer(k, third, [-5.2, -4, -2.9, -1.9, -1.1, -.55, -.37], col=CONCRETE, m='stone', b=.02)
    sweep(k, [(x, y, 0) for x, y in top[6:] + [(5.2, -3.6)]], bar(-.30, 0, -.06, .012), col='#c4bfb6', m='stone')
    small = [(x, y) for x, y in bow(-3.36, -5.2, 5.2, 5.06)]; tiles(k, -9.5, WALL - .1, -3.4, 5.1, 0, 1.14, .56, col='#a8a39b', inside=small, seed=2); tiles(k, WALL - .1, 5.2, -3.4, -2.62, 0, 1.14, .56, col='#a8a39b', inside=small, seed=3)
    for plan, z, end in ((top, -.172, 5.0), (second, -.352, 2.5)): line(k, [(5.0 if end == 5.0 else end, plan[-1][1] + .05, z)] + [(x * .997, y + (.05 if y < .8 else -.05), z) for x, y in plan[:6:-1]], WARM, .012)
    k.box(11.9, .5, 5.0, (4.85, 4.90, -5.16), col=CONCRETE, m='stone', b=.02, seg=1, sub=1.1)       # the retaining wall over the valley
    for i in range(8): k.box(.022, .012, 4.9, (-.6 + i * 1.5, 5.153, -5.1), col='#8e8a83', b=0)
    tiles(k, 5.25, 10.8, -2.9, 5.1, -.09, .92, .92, col='#96918a', seed=5, shift=0); k.box(5.6, 8.0, .3, (8.02, 1.1, -.41), col=CONCRETE, m='stone', b=0, sub=1.2)
    edge = [p for p in bow(-3.48, -5.2, 5.2, 5.18)[6:]]; edge = [p for p in edge if p[1] > -1.7 or p[0] > 0]; rail(k, [(x, y, 0) for x, y in [(10.7, 5.0), (5.2, 5.0)]], post='char', m='metal'); rail(k, [(x, y, 0) for x, y in edge], post='char', m='metal')


# ---------- the building ----------
HALL, FLOOR2, CEIL2, ROOF = 3.0, 3.26, 5.46, 5.80
X0, X1, Y0, Y1 = WALL, 5.0, -2.6, 4.3                   # the hall
U0, U1, V0, V1 = -2.9, 5.15, -2.9, 5.0                  # the office on top, reaching out over the terrace

def hall():
    tiles(k, X0, X1, Y0, Y1, .004, 1.3, 1.15, col='#8f8b85', gloss=.45, seed=7, shift=0, vary=.04)
    # the concrete wall to the left: one round hole for the loop to go in, a slot for it to come out
    with k.at(WALL, MID, 0, rz=-90):
        W = dict(col=CONCRETE, m='stone', b=.012, seg=1, sub=.6, j=.03); slab = lambda a, b, z0, z1, **q: k.slab([(a + .006, z0 + .006), (b - .006, z0 + .006), (b - .006, z1), (a + .006, z1)], .24, **W, **q)
        slab(1.02, 3.45, 0, HALL, cut=[cutter('cyl', .99, 1, (BEND, 0, 1.2), (90, 0, 0), n=44)]); slab(-3.45, -1.15, 0, HALL, cut=[cutter('box', size=(1.16, 1, 1.0), at=(-BEND, 0, 2.38))])
        for a, b in ((-1.15, -.07), (-.07, 1.02)): slab(a, b, 0, 1.5); slab(a, b, 1.5, HALL)
        with k.small(): [k.cyl(.022, .012, (x, -.117, z), (90, 0, 0), '#7f7b75', n=7, b=0) for x in (-.95, -.27, .13, .82) for z in (.3, 1.2, 1.8, 2.7)]
        for x, w, h, z in ((-BEND - .60, .05, 1.0, 1.88), (-BEND + .60, .05, 1.0, 1.88), (-BEND, 1.25, .05, 2.88), (-BEND, 1.25, .05, 1.84)): k.box(w, .30, h, (x, 0, z), col='char', m='metal', b=.008, seg=1)
        for i in range(8): k.box(.125, .008, .46, (-BEND - .49 + i * .14, -.05 - .02 * (i % 2), 2.42), (4 * (i % 3 - 1), 0, 0), '#a9c3c9', m='glass', b=0, gloss=.8)
    # steel and cedar toward the road, glass toward the valley
    for x in (X0 - .02, 1.75, X1 - .04): k.box(.13, .13, HALL, (x, Y0 + .02, 0), col='char', m='metal', b=.012, seg=1, sub=1)
    k.box(X1 - X0 + .1, .16, .30, ((X0 + X1) / 2, Y0, HALL - .30), col='char', m='metal', b=.014, seg=1, sub=1.2); line(k, [(X0, Y0 - .087, HALL - .285), (X1, Y0 - .087, HALL - .285)], WARM, .009)
    for i in range(4): k.box(3.0, .52, .035, (.12, Y0 + .45 + i * .55, HALL - .34), col='#4c4d54', m='metal', b=.008, seg=1); k.box(2.7, .40, .010, (.12, Y0 + .45 + i * .55, HALL - .35), col='#22303a', m='glass', b=0, gloss=.9)
    k.box(X1 - X0, Y1 - Y0, .06, ((X0 + X1) / 2, (Y0 + Y1) / 2, HALL - .07), col='#c79a6b', m='boards', b=0, sub=.8); [k.box(.12, Y1 - Y0, .22, (x, (Y0 + Y1) / 2, HALL - .29), col=CEDAR, m='wood', b=.012, seg=1, sub=1.2) for x in (-.4, .9, 2.3, 3.6)]
    for x in (X0, .12, 1.75, 3.38, X1): k.box(.08, .12, HALL, (x, Y1, 0), col='char', m='metal', b=.010, seg=1)
    for z in (0, 1.05, HALL - .1): k.box(X1 - X0, .10, .08, ((X0 + X1) / 2, Y1, z), col='char', m='metal', b=.010, seg=1)
    with glass(k): sheet(k, [(X0, Y1, .08), (X1, Y1, .08), (X1, Y1, HALL - .1), (X0, Y1, HALL - .1)], [(0, 1, 2, 3)], both=True, col='#dff2f6', m='glass', gloss=1)
    # the right wall with the loading dock
    with k.at(X1, (Y0 + Y1) / 2, 0, rz=90):
        for a, b, z0, z1 in ((-3.45, -.05, 0, .62), (-3.45, -.05, 2.62, HALL), (-.05, 3.45, 0, HALL)): slats(k, b - a, z1 - z0, ((a + b) / 2, -.03, z0), pitch=.11, sw=.085, d=.04, back=CEDAR_DARK)
        for x in (-3.4, -2.85, -.55, -.08): k.box(.42 if abs(x + 1.7) > 1.2 and x in (-3.4, -.08) else .10, .12, 2.0, (x, -.02, .62), col='char', m='cloth', b=.03, seg=1)
        k.box(2.5, .20, .22, (-1.70, -.12, 2.52), col='char', m='cloth', b=.05, seg=2); k.box(2.2, .5, .1, (-1.70, -.2, .54), col='steel', m='metal', b=.02, seg=1)

def office():
    """The upper floor: one long cedar room behind glass, reaching out over the loop."""
    cx, cy, w, d = (U0 + U1) / 2, (V0 + V1) / 2, U1 - U0, V1 - V0
    k.box(w + .1, d + .1, .24, (cx, cy, HALL + .01), col='#2f3036', m='metal', b=.02, seg=1, sub=1.1, gloss=.3); k.box(w - .2, d - .2, .03, (cx, cy, HALL - .022), col=CEDAR, m='boards', b=0, sub=.8); k.box(w - .1, d - .1, .02, (cx, cy, FLOOR2 - .012), col='oak', m='boards', b=0, sub=.7)
    e = .062; line(k, [(U1, V0 - e, HALL + .03), (U0 - e, V0 - e, HALL + .03), (U0 - e, V1 + e, HALL + .03), (U1, V1 + e, HALL + .03)], WARM, .010)
    # the glazed corner: slim steel posts, cedar fins outside
    h = CEIL2 - FLOOR2
    for x, y in ((U0 + .07, V0 + .07), (2.55, V0 + .07), (U0 + .07, 1.75), (U0 + .07, V1 - .07), (U1 - .07, V0 + .07), (U1 - .07, V1 - .07)): k.box(.11, .11, h, (x, y, FLOOR2), col='char', m='metal', b=.010, seg=1)
    for i in range(1, 6): k.box(.045, .20, h, (U0 + .07 + i * .908, V0 + .02, FLOOR2), col=CEDAR, m='wood', b=.008, seg=1, sub=1)
    for i in range(1, 5): k.box(.20, .045, h, (U0 + .02, V0 + .07 + i * .916, FLOOR2), col=CEDAR, m='wood', b=.008, seg=1, sub=1)
    for z in (FLOOR2, CEIL2 - .08): k.box(5.5, .10, .08, (-.17, V0 + .07, z), col='char', m='metal', b=.010, seg=1); k.box(.10, 4.6, .08, (U0 + .07, -.55, z), col='char', m='metal', b=.010, seg=1)
    with glass(k): sheet(k, [(U0 + .05, V0 + .05, FLOOR2), (2.55, V0 + .05, FLOOR2), (2.55, V0 + .05, CEIL2), (U0 + .05, V0 + .05, CEIL2), (U0 + .05, 1.75, FLOOR2), (U0 + .05, 1.75, CEIL2)], [(0, 1, 2, 3), (4, 0, 3, 5)], col='#dff2f6', m='glass', gloss=1)
    # cedar slats around the rest
    with k.at((2.55 + U1) / 2, V0 + .12, FLOOR2): slats(k, U1 - 2.55 - .1, h, pitch=.105, sw=.06, d=.07, back=CEDAR_DARK); window(k, .15, .55, 1.25, 1.25, 2, 1, y=-.03, frame='char', room='office', fw=.06, sill=False)
    with k.at(U0 + .12, (1.75 + V1) / 2, FLOOR2, rz=-90): slats(k, V1 - 1.75 - .1, h, pitch=.105, sw=.06, d=.07, back=CEDAR_DARK); window(k, -.35, .55, 1.5, 1.25, 2, 1, y=-.03, frame='char', room='office', fw=.06, sill=False)
    with k.at(U1 - .10, cy, FLOOR2, rz=90): slats(k, d - .1, h, pitch=.14, sw=.10, d=.05, back=CEDAR_DARK); window(k, 1.6, .55, 1.4, 1.2, 2, 1, y=-.03, frame='char', room='office', fw=.06, sill=False)
    with k.at(cx, V1 - .10, FLOOR2, rz=180):
        k.box(w - .1, .10, h, (0, .05, 0), col=CEDAR, m='boards', b=.01, seg=1, sub=.7)
        for i in range(4): window(k, -2.9 + i * 1.92, .12, 1.62, 1.85, 2, 1, y=0, frame='char', room='office', fw=.06, sill=False)
    # the roof: a thin dark edge over a cedar ceiling
    k.box(w + .8, d + .55, .07, (cx - .05, cy - .02, CEIL2), col=CEDAR, m='boards', b=0, sub=.8); k.box(w + .95, d + .7, .24, (cx - .05, cy - .02, CEIL2 + .07), col='#2f3036', m='metal', b=.03, seg=2, sub=1.2, gloss=.3)

def hall_inside():
    q = random.Random(4)
    with k.at(1.15, .95, 0):                            # the packing table in the middle of the loop
        k.box(2.3, .85, .05, (0, 0, .80), col='oak', m='wood', b=.010, seg=1, sub=.7); [k.box(.06, .06, .80, (sx * 1.08, sy * .36, 0), col='char', m='metal', b=.008, seg=1) for sx in (1, -1) for sy in (1, -1)]; k.box(2.2, .75, .03, (0, 0, .28), col='#c79a6b', m='wood', b=.006, seg=1)
        parcel(k, .42, .34, .26, (-.62, .10, .85), 12); parcel(k, .30, .28, .18, (-.60, .08, 1.11), -8, tape='white'); parcel(k, .36, .30, .10, (.72, -.12, .85), -14, tape='teal'); k.cyl(.10, .70, (.28, .26, .97), (0, 90, 0), '#c8a57a', mid=True, n=14, b=.004, seg=1); [k.box(.03, .10, .24, (.28 + s * .38, .26, .85), col='char', m='metal', b=0) for s in (1, -1)]
        for i, x in enumerate((-.85, -.35, .2, .75)): parcel(k, q.uniform(.34, .46), .44, q.uniform(.2, .36), (x, 0, .31), q.uniform(-6, 6), tape=q.choice(['orange', 'teal', 'white']), label=False)
        screen(k, .40, .26, (.98, .16, .85), 28, seed=8); desk_lamp(k, (-.12, .28, .85), 10, 1.15, 'orange', p=.35, r=3.2); mug(k, (.30, -.24, .85), 'cream'); k.box(.10, .07, .09, (.02, -.2, .85), (0, 0, 30), 'orange', m='plain', b=.02, seg=1); k.lathe([(.05, 0), (.05, .04), (.03, .04), (.03, 0)], (-.15, -.26, .85), col='#d8b57f', n=12)
    for x in (.2, 2.35): k.cyl(.16, .05, (x, .22, .56), col='mustard' if x < 1 else 'duck', m='cloth', n=14, b=.014, seg=1); k.cyl(.02, .56, (x, .22, 0), col='steel', m='metal', n=6, b=0); k.cyl(.17, .02, (x, .22, 0), col='char', m='metal', n=12, b=0)
    # a long low shelf along the glass, under the high run of the loop
    for x in (-1.2, .35, 1.9, 3.45, 4.75): k.box(.05, .62, 1.62, (x, 3.82, 0), col='char', m='metal', b=.006, seg=1)
    for z in (.12, .62, 1.12, 1.62): k.box(6.0, .62, .03, (1.77, 3.82, z), col='#c79a6b', m='wood', b=.004, seg=1, sub=1)
    for z in (.15, .65, 1.15):
        x = -1.05
        while x < 4.45:
            w, h = q.uniform(.24, .46), q.uniform(.18, .38)
            if q.random() < .86: k.box(w, q.uniform(.3, .46), h, (x + w / 2, 3.74 + q.uniform(-.04, .04), z), (0, 0, q.uniform(-5, 5)), q.choice(['#c99f6b', '#b98d5c', '#d4ad7b', '#c99f6b', 'white', GREEN]), b=.008, seg=1, j=.06); k.box(.045, .01, h, (x + w / 2, 3.74 - .245, z), col=q.choice(['orange', 'white', 'teal']), b=0) if q.random() < .5 else None
            x += w + q.uniform(.02, .10)
    for x, y in ((-.55, 1.0), (1.1, .5), (2.75, 1.0)): pendant(k, (x, y, HALL - .1), .42, .21, GREEN, .75, 5.5)
    for x, y in ((.4, MID - BEND), (2.6, MID - BEND)): k.box(1.7, .07, .05, (x, y, HALL - .42), col='char', m='metal', b=.008, seg=1); line(k, [(x - .8, y, HALL - .43), (x + .8, y, HALL - .43)], WARM, .014); k.lamp(x, y, HALL - .55, 4.2, p=.42, size=.05, halo=.3)
    k.lamp(1.8, 3.1, HALL - .25, 4.6, p=.45, size=.05, halo=.2)
    # cables: a wire tray along the ceiling, dropping to the machines
    for y in (2.02, 2.32): k.tube([(X0 + .1, y, HALL - .46), (X1 - .1, y, HALL - .46)], .010, col='steel', n=4, round=False)
    for i in range(15): k.box(.012, .30, .008, (X0 + .3 + i * .43, 2.17, HALL - .47), col='steel', b=0)
    for i, c in enumerate(('orange', 'char', 'signal', 'white', 'char')): k.tube([(X0 + .1, 2.06 + i * .05, HALL - .44), (3.9, 2.06 + i * .05, HALL - .44), (4.25 + i * .03, 1.6, HALL - .45), (4.28 + i * .05, .2, HALL - .46), (4.28 + i * .05, -1.5, HALL - .48), (4.30 + i * .05, -1.72, HALL - .75), (4.30 + i * .05, -1.75, 2.0)], .013, col=c, m='plain', n=5)
    servers()

def servers():
    """A cabinet with a glass door: rows of small lights, the only cold light in the hall."""
    q = random.Random(12)
    with k.at(4.32, -1.95, 0, rz=-24):
        for s in (1, -1): k.box(.05, .72, 2.02, (s * .41, 0, 0), col='char', m='metal', b=.010, seg=1)
        k.box(.86, .72, .06, (0, 0, 1.96), col='char', m='metal', b=.010, seg=1); k.box(.86, .72, .09, col='char', m='metal', b=.010, seg=1); k.box(.80, .04, 1.9, (0, .33, .08), col='#15161a', m='metal', b=0)
        for i in range(17):
            z = .12 + i * .107; k.box(.74, .52, .092, (0, .06, z), col=['#23242a', '#2c2d34', '#1e1f24'][i % 3], m='metal', b=.005, seg=1)
            with k.small():
                for j in range(14):
                    if q.random() < .8: k.box(.011, .004, .011, (-.33 + j * .034, -.203, z + (.028 if (i + j) % 2 else .056)), col=q.choice(['signal', 'signal', 'signal', '#8ff0b8', '#8ff0b8', 'orange', 'white']), m='led', b=0, glow=1)
                k.box(.15, .004, .045, (.27, -.203, z + .024), col='#3a3b42', m='metal', b=0)
            if i % 3 == 1: k.tube([(.16, -.20, z + .05), (.14, -.25, z + .0), (.10, -.25, z - .10), (.12, -.20, z - .16)], .007, col=['orange', 'signal', 'gold'][i % 9 // 3], n=4)
        for s in (1, -1): line(k, [(s * .385, -.34, .12), (s * .385, -.34, 1.94)], 'signal', .008)
        with glass(k): sheet(k, [(-.38, -.36, .1), (.38, -.36, .1), (.38, -.36, 1.95), (-.38, -.36, 1.95)], [(0, 1, 2, 3)], col='#dff2f6', m='glass', gloss=1)
        k.lamp(0, -.55, 1.1, 2.8, 'signal', .30, .05, .4)

def office_inside():
    q = random.Random(9); f = FLOOR2
    k.box(5.3, .10, CEIL2 - f, (-.15, 1.72, f), col='#cfa577', m='boards', b=.008, seg=1, sub=.6); k.box(.10, 4.5, CEIL2 - f, (2.52, -.55, f), col='#cfa577', m='boards', b=.008, seg=1, sub=.6)
    # the whiteboard: a loop, boxes, arrows, notes
    with k.at(-.75, 1.655, f + 1.02):
        k.box(1.9, .03, 1.02, col='white', m='metal', b=.010, seg=1, gloss=.4); k.box(1.96, .05, .035, (0, -.01, -.03), col='steel', m='metal', b=.006, seg=1)
        k.tube([(-.42 + .30 * math.cos(a) * 1.25, -.022, .55 + .26 * math.sin(a)) for a in (math.radians(20 + i * 20) for i in range(17))], .011, col='orange', n=4, round=False); k.mesh([(-.10, -.022, .60), (-.02, -.022, .74), (.05, -.022, .58)], [(0, 1, 2)], col='orange', mods=[thicken(.008)])
        with k.small():
            for x, z, w in ((.42, .74, .26), (.76, .74, .22), (.42, .44, .26), (.76, .44, .22)): k.tube([(x - w / 2, -.02, z - .08), (x + w / 2, -.02, z - .08), (x + w / 2, -.02, z + .08), (x - w / 2, -.02, z + .08)], .006, col='navy', n=3, round=False, closed=True)
            for a, b in (((.55, .74), (.65, .74)), ((.55, .44), (.65, .44)), ((.42, .65), (.42, .53))): k.tube([(a[0], -.02, a[1]), (b[0], -.02, b[1])], .006, col='navy', n=3, round=False)
            for i in range(9): k.box(.085, .006, .085, (-.84 + (i % 3) * .10 + q.uniform(-.01, .01), -.02, .10 + (i // 3) * .10), (0, q.uniform(-6, 6), 0), q.choice(['mustard', 'rose', 'mint', 'orange']), b=0)
            for i in range(4): k.box(q.uniform(.16, .34), .004, .012, (.52, -.02, .10 + i * .045), col='char', b=0)
    # desks along the wall, one of them raised to stand at
    for i, (x, h, c) in enumerate(((-2.05, .74, 'duck'), (.72, 1.02, 'mustard'), (1.88, .74, 'falu'))):
        with k.at(x, 1.28, f):
            k.box(1.08, .62, .04, (0, 0, h), col='oak', m='wood', b=.010, seg=1); [k.box(.06, .06, h, (s * .44, .08, 0), col='white', m='metal', b=.008, seg=1) for s in (1, -1)]; [k.box(.07, .52, .03, (s * .44, 0, 0), col='white', m='metal', b=.008, seg=1) for s in (1, -1)]
            screen(k, .56, .34, (-.10, .12, h + .04), 6 - 6 * i, seed=20 + i); mug(k, (.30, -.10, h + .04), c); k.box(.36, .13, .012, (-.10, -.16, h + .04), col='white', b=.003, seg=1)
            if i != 1: books(k, 5, (.30, .16, h + .04), 0, .19, seed=i); k.cyl(.17, .06, (.0, -.52, .46), col=c, m='cloth', n=14, b=.016, seg=1); k.cyl(.02, .46, (0, -.52, 0), col='steel', m='metal', n=6, b=0); k.cyl(.18, .02, (0, -.52, 0), col='char', m='metal', n=10, b=0); k.plate(.34, .30, .04, .08, (0, -.72, .74), (6, 0, 0), c, m='cloth', b=.012, seg=1, n=3); k.box(.04, .03, .24, (0, -.70, .48), col='steel', m='metal', b=0)
            else: k.tube(circle(.085, 14, a0=0, a1=180), .014, (.36, -.02, h + .10), (90, 0, 20), 'char', n=5, round=False); [k.cyl(.035, .025, (.36 + s * .08, -.02 + s * .03, h + .06), (0, 90, 20), 'char', n=8, b=0) for s in (1, -1)]
    desk_lamp(k, (-2.45, 1.42, f + .78), 30, 1.1, 'orange', p=.30, r=3); desk_lamp(k, (2.22, 1.42, f + .78), -30, 1.1, 'white', p=.30, r=3)
    # books, plants and small things along the side wall
    with k.at(2.45, -.75, f, rz=90):
        for z in (.35, .75, 1.15, 1.55): k.box(2.6, .26, .03, (0, -.14, z), col=CEDAR, m='wood', b=.005, seg=1)
        for x in (-1.3, -.43, .43, 1.3): k.box(.03, .26, 1.72, (x, -.14, 0), col=CEDAR, m='wood', b=.005, seg=1)
        for i, (x, z) in enumerate(((-1.24, .38), (-.36, .78), (.50, .38), (.50, 1.18), (-1.24, 1.18), (-.38, 1.58))): books(k, 9 if i % 2 else 6, (x, -.14, z), 0, .24, seed=30 + i)
        pot(k, (-.05, -.15, 1.18), .08, .12, 'white', 'leaf', .30, 9, .05, seed=3); pot(k, (1.05, -.15, 1.58), .09, .13, 'terracotta', '#8fb35a', .34, 10, .05, seed=5, droop=1.2); pot(k, (-.95, -.15, .78), .07, .11, 'duck', 'moss', .22, 9, .04, seed=6); k.ball(.09, (.75, -.15, .87), col='orange', n=2); k.box(.26, .2, .2, (-.02, -.15, .38), col='#c99f6b', b=.01, seg=1)
    # by the glass: a sofa with a blanket, a round table, a tall plant in the corner
    with k.at(.95, -2.18, f, rz=180):
        k.box(1.7, .74, .22, (0, 0, .14), col=GREEN, m='cloth', b=.05, seg=2); k.box(1.7, .18, .46, (0, .30, .34), (-8, 0, 0), GREEN, m='cloth', b=.06, seg=2); [k.box(.18, .74, .34, (s * .80, 0, .20), col=GREEN, m='cloth', b=.05, seg=2) for s in (1, -1)]; [k.box(.72, .56, .13, (s * .37, -.05, .35), col='#1e5a4a', m='cloth', b=.045, seg=2) for s in (1, -1)]
        k.plate(.36, .36, .12, .09, (-.52, .10, .62), (-14, 8, 0), 'mustard', m='cloth', b=.04, seg=2, n=3); k.mesh([(.35, .42, .30), (.75, .42, .28), (.75, .40, .82), (.35, .40, .83), (.36, .18, .84), (.76, .18, .82), (.77, .06, .50), (.37, .06, .50), (.38, -.36, .50), (.78, -.36, .49)], [(0, 1, 2, 3), (3, 2, 5, 4), (4, 5, 6, 7), (7, 6, 9, 8)], col='cream', m='cloth', mods=[thicken(.03)], b=.01, seg=1)
    k.cyl(.36, .035, (-.55, -1.35, f + .52), col='oak', m='wood', n=20, b=.010, seg=1); k.cyl(.03, .52, (-.55, -1.35, f), col='char', m='metal', n=8, b=0); k.cyl(.20, .02, (-.55, -1.35, f), col='char', m='metal', n=14, b=0); k.box(.30, .21, .012, (-.60, -1.33, f + .556), (0, 0, 24), 'silver', m='metal', b=.004, seg=1); k.box(.30, .19, .010, (-.655, -1.21, f + .565), (72, 0, 24), 'silver', m='metal', b=.004, seg=1); mug(k, (-.36, -1.48, f + .556), 'orange')
    k.box(2.6, 1.7, .012, (-.3, -1.45, f), (0, 0, 4), '#b86a45', m='cloth', b=.004, seg=1); k.box(2.3, 1.4, .014, (-.3, -1.45, f + .001), (0, 0, 4), '#e2c79c', m='cloth', b=.004, seg=1)
    pot(k, (-2.42, -2.38, f), .20, .34, 'white', 'leaf', 1.25, 13, .20, seed=11, droop=.42); pot(k, (-2.45, .25, f), .17, .28, 'terracotta', 'moss', .95, 14, .10, seed=14, droop=.55)
    for i, (x, y) in enumerate(((-2.0, -1.0), (-.45, -.55), (1.35, -.95))): pendant(k, (x, y, CEIL2), .52 + .12 * (i % 2), .23, ['orange', 'cream', 'orange'][i], .72, 5.0)
    k.lamp(.4, .8, f + 1.75, 3.6, p=.35, size=.05, halo=.2)


# ---------- the roof ----------
def wordmark(h, d, **kw):
    """The four letters of the Redo logo as solid shapes, read from the drawing the site already uses. Stands on z = 0, centered, facing -y."""
    path = max(re.findall(r'd="([^"]+)"', open(HERE + '/../public/redo-logo-knockout.svg').read()), key=len); word = re.findall(r'[A-Za-z]|-?\d*\.?\d+', path); loops, i, cmd, x, y = [], 0, '', 0., 0.
    take = lambda n: [float(v) for v in word[i:i + n]]
    while i < len(word):
        if word[i].isalpha(): cmd = word[i]; i += 1
        if cmd in 'Zz': continue
        if cmd == 'M': (x, y), i = take(2), i + 2; loops.append([(x, y)]); cmd = 'L'; continue
        if cmd == 'H': (nx,), i = take(1), i + 1; new = [(nx, y)]
        elif cmd == 'V': (ny,), i = take(1), i + 1; new = [(x, ny)]
        elif cmd == 'L': n, i = take(2), i + 2; new = [tuple(n)]
        else: c, i = take(6), i + 6; new = [tuple((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * c[j] + 3 * (1 - t) * t * t * c[j + 2] + t ** 3 * c[j + 4] for j, a in enumerate((x, y))) for t in (.2, .4, .6, .8, 1)]
        loops[-1] += new; x, y = new[-1]
    top, low = min(p[1] for q in loops for p in q), max(p[1] for q in loops for p in q); left, right = min(p[0] for q in loops for p in q), max(p[0] for q in loops for p in q); s = h / (low - top)
    cu = bpy.data.curves.new('word', 'CURVE'); cu.dimensions, cu.fill_mode, cu.extrude, cu.bevel_depth, cu.bevel_resolution = '2D', 'BOTH', d / 2, .012, 0
    for q in loops:
        q = [p for j, p in enumerate(q) if math.dist(p, q[j - 1]) > .05]; sp = cu.splines.new('POLY'); sp.points.add(len(q) - 1); sp.use_cyclic_u = True
        for pt, (px, py) in zip(sp.points, q): pt.co = ((px - (left + right) / 2) * s, (low - py) * s, 0, 1)
    o = bpy.data.objects.new('word', cu); SCENE.collection.objects.link(o); put(o, (0, 0, 0), (90, 0, 0)); k.add(o, 'white', **kw); return (right - left) * s

def roof_garden():
    z = ROOF - .03; q = random.Random(3); planks(k, -1.2, 4.9, .3, 4.7, z + .05, w=.17, seed=4, col='#a88762')
    # the word stands on the corner, turned to the road, like the signs on the roofs of old factories
    with k.at(-1.45, -1.45, z, rz=-42):
        for x in (-1.5, -.5, .5, 1.5): k.box(.05, .05, .42, (x, .10, 0), col='char', m='metal', b=.006, seg=1); k.tube([(x, .12, .40), (x, .75, .02)], .018, col='char', m='metal', n=5, round=False); k.tube([(x, .12, 1.18), (x, .75, .02)], .014, col='char', m='metal', n=5, round=False); k.box(.04, .04, .85, (x, .12, .40), col='char', m='metal', b=0)
        for h in (.36, 1.15): k.box(3.5, .05, .05, (0, .10, h), col='char', m='metal', b=.006, seg=1)
        with k.at(0, 0, .42): wordmark(.86, .12, m='led', glow=.55)
        k.lamp(-.9, -.75, .75, 5, '#fff0d8', .40, .05, 0); k.lamp(.9, -.75, .75, 5, '#fff0d8', .40, .05, 0)
    # planters along the edges, grasses and two small maples
    for x, y, w, d, seed in ((-2.75, 1.7, .55, 3.2, 1), (1.35, -2.55, 2.7, .5, 2), (4.0, -2.55, 2.0, .5, 3), (4.85, .6, .5, 5.4, 4)):
        k.box(w, d, .42, (x, y, z), col='#54504b', m='metal', b=.02, seg=1, sub=1); k.box(w - .06, d - .06, .02, (x, y, z + .40), col='earth', b=0); n = round(max(w, d) / .34)
        for i in range(n):
            t = (i + .5) / n - .5; px, py = (x, y + t * d) if d > w else (x + t * w, y); r = q.random()
            if r < .62: tuft(k, (px, py, z + .40), .24, q.uniform(.45, .75), 13, .022, q.choice(['hay', '#cfa95a', '#b98d4a', 'moss']), seed=seed * 20 + i, droop=.55)
            else: crown(k, q.uniform(.17, .24), (px, py, z + .52), [q.choice(AUTUMN), q.choice(AUTUMN + ['moss'])], n=20, size=.08, seed=seed * 30 + i)
    maple(-2.35, 3.3, z + .40, 1.75, 5); maple(4.75, -1.0, z + .40, 1.45, 8)
    # a pergola with bulbs over a long table
    for x, y in ((.4, .9), (3.6, .9), (.4, 3.7), (3.6, 3.7)): k.box(.10, .10, 2.05, (x, y, z + .05), col=CEDAR, m='wood', b=.012, seg=1, sub=1)
    for y in (.9, 3.7): k.box(3.7, .08, .14, (2.0, y, z + 2.08), col=CEDAR, m='wood', b=.012, seg=1, sub=1.2)
    for i in range(7): k.box(.06, 3.3, .10, (.5 + i * .5, 2.3, z + 2.22), col=CEDAR, m='wood', b=.010, seg=1, sub=1.4)
    string_lights(k, (.4, .9, z + 2.0), (3.6, 3.7, z + 2.0), .28, 9, p=.14); string_lights(k, (3.6, .9, z + 2.0), (.4, 3.7, z + 2.0), .28, 9, p=.14, every=4)
    k.box(1.8, .75, .05, (2.0, 2.3, z + .72), col='oak', m='wood', b=.012, seg=1); [k.box(.06, .6, .68, (2.0 + s * .7, 2.3, z + .05), col=CEDAR_DARK, m='wood', b=.010, seg=1) for s in (1, -1)]
    for s in (1, -1): k.box(1.7, .28, .05, (2.0, 2.3 + s * .68, z + .44), col='oak', m='wood', b=.012, seg=1); [k.box(.05, .24, .40, (2.0 + e * .65, 2.3 + s * .68, z + .05), col=CEDAR_DARK, m='wood', b=.008, seg=1) for e in (1, -1)]
    k.tube([(4.6, 4.55, z), (4.6, 4.55, z + 2.6)], .022, col='steel', m='metal', n=6, round=False); k.lathe([(0, 0), (.10, .015), (.20, .07), (.21, .08), (.10, .035), (0, .02)], (4.56, 4.45, z + 1.9), (62, 0, -30), 'white', m='metal', n=16); k.ball(.03, (4.6, 4.55, z + 2.62), col='tail', m='led', glow=1, n=1)

def maple(x, y, z, h, seed):
    """A small tree in a planter, in its autumn colors."""
    q = random.Random(seed); k.tube([(x, y, z - .05), (x + .03, y, z + h * .30), (x - .02, y + .03, z + h * .62)], [.045, .036, .028], col='bark', m='wood', n=6, round=False)
    for i in range(4): a = i * 1.57 + q.uniform(-.4, .4); k.tube([(x, y, z + h * (.32 + .07 * i)), (x + .28 * math.cos(a), y + .28 * math.sin(a), z + h * (.62 + .05 * i))], .015, col='bark', m='wood', n=4, round=False); crown(k, q.uniform(.30, .40), (x + .30 * math.cos(a), y + .30 * math.sin(a), z + h * (.70 + .06 * i)), [AUTUMN[i % 4], AUTUMN[(i + 1) % 3]], n=34, size=.10, seed=seed * 10 + i)
    crown(k, .42, (x, y, z + h * .98), [AUTUMN[seed % 4], AUTUMN[(seed + 1) % 4]], n=44, size=.10, seed=seed)


# ---------- three machines, three numbers ----------
def flaps(id, at, rz=0):
    """A split-flap board, as in old railway stations. The browser turns the letters on the panel."""
    with k.at(*at, rz=rz):
        k.box(1.78, .20, .73, (0, .105, -.365), col='#26262b', m='metal', b=.035, seg=2, gloss=.35); k.panel(id, 1.6, .55, (0, -.004, 0))
        for s in (1, -1): k.box(.07, .05, .67, (s * .845, -.012, -.335), col='#3a3b42', m='metal', b=.012, seg=1, gloss=.4); k.box(1.76, .05, .055, (0, -.012, s * .315 - .027), col='#3a3b42', m='metal', b=.010, seg=1, gloss=.4); k.cyl(.05, .05, (s * .90, .10, 0), (0, s * 90, 0), COPPER, m='metal', n=12, b=.006, seg=1, gloss=.6)
        k.box(1.84, .20, .025, (0, -.03, .375), col='#26262b', m='metal', b=.008, seg=1); line(k, [(-.8, -.085, .366), (.8, -.085, .366)], WARM, .008); k.lamp(0, -.42, .30, 2.4, p=.16, size=.04, halo=0)

def gate():
    """Number one: stores come in, a stamp comes down, and they are open. Node press moves down by up to .28 m."""
    p, _, _ = along(AT_GATE); belt = p.z
    with k.at(p.x, p.y, 0):
        for s in (1, -1):
            k.box(.24, .60, 2.52, (s * .76, 0, 0), col='#2f3036', m='metal', b=.025, seg=2, sub=1, gloss=.3); slats(k, .56, 2.3, (s * .885, 0, .1), rz=s * 90, pitch=.093, sw=.062, d=.03); k.box(.34, .72, .06, (s * .76, 0, 0), col='char', m='metal', b=.014, seg=1); line(k, [(s * .632, -.303, .12), (s * .632, -.303, 2.42)], WARM, .009)
        k.box(1.96, .72, .34, (0, 0, 2.50), col='#2f3036', m='metal', b=.045, seg=2, sub=1, gloss=.3); k.box(1.4, .012, .10, (0, -.362, 2.62), col='orange', m='metal', b=.004, seg=1); k.box(1.02, .5, .03, (0, 0, 2.475), col='#fff0d8', m='led', b=0, glow=.55)
        for s in (1, -1): k.cyl(.035, .42, (s * .20, .06, 2.80), col='silver', m='metal', n=8, b=0, gloss=.7); k.cyl(.055, .14, (s * .20, .06, 2.84), col='char', m='metal', n=10, b=.008, seg=1)
        with moving(k, 'press', 0, 0, belt + .78):
            for s in (1, -1): k.cyl(.026, .62, (s * .20, .06, .06), col='silver', m='metal', n=8, b=0, gloss=.7)
            k.cyl(.05, .60, (0, 0, .10), col='silver', m='metal', n=10, b=0, gloss=.7); k.box(.62, .34, .05, (0, 0, .13), col='char', m='metal', b=.012, seg=1); k.cyl(.23, .10, (0, 0, .03), col='orange', m='metal', n=24, b=.018, seg=1, gloss=.4); k.cyl(.20, .035, (0, 0, 0), col='char', m='plain', n=24, b=.006, seg=1)
        # the clock with twenty minutes marked on it, and the calendar that nobody needs anymore
        with k.at(.76, -.305, 1.98): k.cyl(.105, .03, (0, 0, 0), (90, 0, 0), COPPER, m='metal', n=20, b=.006, seg=1, gloss=.6); k.cyl(.090, .006, (0, -.03, 0), (90, 0, 0), '#fff6e4', m='led', n=20, b=0, glow=.45); a = [math.radians(90 - 12 * i) for i in range(11)]; k.mesh([(0, -.039, 0)] + [(.078 * math.cos(t), -.039, .078 * math.sin(t)) for t in a], [(0, i + 1, i + 2) for i in range(10)], col='orange', m='led', glow=.4, mods=[thicken(.004)])
        with k.at(-.76, -.31, 1.80): k.box(.19, .02, .25, (0, 0, -.12), col='white', b=.004, seg=1); k.box(.19, .024, .06, (0, -.001, .075), col='falu', b=.003, seg=1); [k.box(.022, .004, .018, (-.06 + (i % 5) * .03, -.013, .035 - (i // 5) * .032), col='char', b=0) for i in range(15)]
        with k.at(-.95, -.72, 0): k.lathe([(0, .0), (.11, .0), (.15, .26), (.14, .26), (.10, .02), (0, .02)], col='steel', m='metal', n=12); [k.box(.13, .10, .012, (.04 * (i - 1), .02 * i, .22 + i * .02), (20 * (i - 1), 25 - 20 * i, 40 * i), 'paper', b=.002, seg=1) for i in range(3)]
        flaps('n1', (0, -.02, 3.24), -28); k.box(.10, .10, .12, (0, .1, 2.82), col='char', m='metal', b=.01, seg=1); k.lamp(0, -.05, belt + .74, 3.2, p=.42, size=.05, halo=.2, down=0); k.lamp(-.2, -.95, 1.9, 3.4, p=.30, size=.04, halo=0)

def vault():
    """Number two: a vault door in the wall. Every parcel passes through a turning ring of light."""
    with k.at(WALL, MID - BEND, 1.2, rz=-90):
        k.lathe([(.88, -.20), (.88, .20), (.93, .26), (1.10, .26), (1.18, .20), (1.21, .12), (1.21, 0), (1.0, 0), (1.0, -.20)], (0, -.02, 0), (90, 0, 0), '#5d6068', m='metal', n=48, gloss=.55, smooth=30); k.lathe([(1.13, .115), (1.245, .115), (1.245, .155), (1.13, .155)], (0, -.02, 0), (90, 0, 0), COPPER, m='metal', n=48, gloss=.6, smooth=30)
        with k.small(): [k.cyl(.032, .025, (1.015 * math.cos(a), -.275, 1.015 * math.sin(a)), (90, 0, 0), 'silver', m='metal', n=8, b=.004, seg=1, gloss=.7) for a in (math.tau * i / 18 for i in range(18))]
        hoop(k, .872, .014, (0, .10, 0), (90, 0, 0), n=44, col='signal', m='led', glow=.8)
        with moving(k, 'ring', 0, -.14, 0):
            hoop(k, .845, .018, (0, 0, 0), (90, 0, 0), n=44, col='signal', m='led', glow=1)
            for i in range(6): a = math.tau * i / 6; k.box(.17, .13, .055, (.842 * math.cos(a), 0, .842 * math.sin(a)), (0, 90 - math.degrees(a), 0), 'white', m='metal', b=.014, seg=1, mid=True, gloss=.5); k.box(.09, .135, .012, (.812 * math.cos(a), 0, .812 * math.sin(a)), (0, 90 - math.degrees(a), 0), 'signal', m='led', b=0, mid=True, glow=1)
        k.lamp(0, -.42, .45, 3.4, 'signal', .50, .06, .3)
    with k.at(WALL - .26, -.14, 1.2):                   # the door leaf stands open, its face to the road
        k.box(.20, .20, .75, (.10, .06, -.375), col='#4a4d55', m='metal', b=.03, seg=2, gloss=.4); [k.cyl(.075, .16, (.02, .0, z), col='#6d7078', m='metal', n=12, b=.012, seg=1, gloss=.5) for z in (-.32, .16)]
        with k.at(-1.0, 0, 0):
            k.lathe([(0, 0), (.84, 0), (.84, .10), (.90, .13), (.90, .20), (.86, .23), (.70, .23), (.66, .20), (0, .20)], (0, .12, 0), (90, 0, 0), '#6d7078', m='metal', n=44, gloss=.5, smooth=30); k.lathe([(.40, .195), (.40, .225), (.46, .225), (.46, .195)], (0, .12, 0), (90, 0, 0), COPPER, m='metal', n=36, gloss=.6)
            for i in range(10): a = math.tau * (i + .5) / 10; k.cyl(.042, .13, (.86 * math.cos(a), .06, .86 * math.sin(a)), (0, 90 - math.degrees(a), 0), 'silver', m='metal', n=8, b=.006, seg=1, gloss=.8); k.cyl(.03, .02, (.78 * math.cos(a), -.105, .78 * math.sin(a)), (90, 0, 0), 'silver', m='metal', n=7, b=0, gloss=.7)
            k.cyl(.05, .20, (0, -.07, 0), (90, 0, 0), 'char', m='metal', n=12, b=.008, seg=1); hoop(k, .25, .018, (0, -.24, 0), (90, 0, 0), n=28, sides=6, col=COPPER, m='metal', gloss=.7)
            for i in range(5): a = math.tau * i / 5 + .3; k.tube([(0, -.24, 0), (.32 * math.cos(a), -.24, .32 * math.sin(a))], .014, col=COPPER, m='metal', n=5, round=False, gloss=.7); k.ball(.026, (.32 * math.cos(a), -.24, .32 * math.sin(a)), col='char', n=1)
    for y in (-1.75, -.55): k.tube([(WALL - .72, y, 2.6), (WALL - .72, y, HALL)], .016, col='char', m='metal', n=5, round=False)
    flaps('n2', (WALL - .82, MID - BEND + .3, 2.70), -62)

def outbound():
    """Number three: letters go into the console and leave through glass tubes, out over the valley."""
    cx, cy, turn = -4.75, .95, -30
    with k.at(cx, cy, 0, rz=turn):
        k.box(1.72, .80, 1.05, (0, .04, 0), col='#2f3036', m='metal', b=.05, seg=2, sub=1, gloss=.3); slats(k, 1.56, .90, (0, -.375, .08), pitch=.098, sw=.066, d=.03); k.slab([(-.46, 0), (.40, 0), (.40, .20), (-.40, .06)], 1.62, (0, 0, 1.05), (0, 0, 90), 'white', m='metal', b=.02, seg=1, gloss=.4)
        for i in range(12): k.box(.055, .055, .025, (-.52 + (i % 6) * .105, -.26 + (i // 6) * .11, 1.105 + (i // 6) * .02), (9, 0, 0), ['cream', 'cream', 'orange', 'cream', 'signal', 'cream'][(i + i // 6) % 6], m='led', b=.006, seg=1, glow=.25)
        screen(k, .36, .22, (.45, -.02, 1.13), 0, stand=False, seed=17, bars=5); k.box(.34, .24, .16, (-.02, .16, 1.14), col=CEDAR, m='wood', b=.010, seg=1)
        with k.small(): [k.box(.25, .16, .008, (-.02 + .004 * (i % 3), .16, 1.29 + i * .010), (0, 0, 2 * (i % 5) - 4), 'white' if i % 4 else 'cream', b=0) for i in range(9)]
        k.lamp(0, -.45, 1.5, 3, p=.30, size=.04, halo=0); flaps('n3', (0, .22, 1.86), 0); [k.box(.05, .05, .5, (s * .6, .36, 1.05), col='char', m='metal', b=.006, seg=1) for s in (1, -1)]
    a = math.radians(turn); ends = (-1.9, -.2, 1.4)
    for i in range(3):
        ox, oy = (i - 1) * .48, .52; x, y = cx + ox * math.cos(a) - oy * math.sin(a), cy + ox * math.sin(a) + oy * math.cos(a); e = ends[i]; up = .22 * i
        path = [(x, y, .75), (x, y, 1.6), (x, y, 2.5), (x + e * .05, y + .14, 3.25 + up * .6), (x + e * .20, y + .85, 3.95 + up), (x + e * .48, y + 2.1, 4.35 + up), (x + e * .85, y + 4.0, 4.72 + up), (x + e * 1.2, y + 5.9, 5.25 + up)]; C = glass_tube(k, path, .15)
        k.lathe([(.17, 0), (.20, .04), (.20, .16), (.165, .20)], (x, y, 1.02), col=COPPER, m='metal', n=16, gloss=.6); p, t, s, u = C[-1]
        m = Matrix((s, u, t)).transposed(); bell = m.to_euler(); k.lathe([(.155, -.10), (.165, 0), (.19, .14), (.25, .27), (.34, .36), (.35, .37), (.33, .37), (.24, .28), (.17, .14), (.145, 0)], tuple(p), tuple(math.degrees(v) for v in bell), COPPER, m='metal', n=20, gloss=.65); hoop(k, .20, .010, tuple(p + t * .17), tuple(math.degrees(v) for v in bell), n=18, col='signal', m='led', glow=1)
        for j, c in enumerate(C[::7]): k.spot(f'mail{i + 1}_{j + 1:02d}', *c[0], rz=math.degrees(math.atan2(-c[1].x, c[1].y)))
        q = p + t * .4; k.spot(f'mail_out{i + 1}', *q, rz=math.degrees(math.atan2(-t.x, t.y)))
        p, t, s, u = C[round(len(C) * (.42 + .16 * i))]; m = k.stack[-1] @ (Matrix.Translation(p) @ Matrix((s, t, u)).transposed().to_4x4())
        with k.node(f'letter{i + 1}', tuple(m.translation), tuple(math.degrees(v) for v in m.to_euler())): k.box(.15, .24, .012, (0, 0, -.03), col='white', b=.002, seg=1); k.box(.045, .045, .006, (0, 0, -.017), (0, 0, 45), 'orange', b=0); k.mesh([(-.075, .12, -.016), (.075, .12, -.016), (0, .01, -.015)], [(0, 1, 2)], col='#e4dccb', mods=[thicken(.002)])
    with k.at(-5.0, 5.0, 0):                            # a mast at the edge carries the tubes
        k.box(.12, .12, 3.7, col='char', m='metal', b=.014, seg=1, sub=1.2); [k.tube([(0, 0, 3.0), (dx * .5, -.02, 3.75), (dx, -.02, z)], .028, col='char', m='metal', n=6) for dx, z in ((-1.15, 4.35), (.30, 4.55), (1.7, 4.75))]


# ---------- what drives, waits and grows ----------
def van():
    """A small round electric van, backed up to the dock."""
    side = [(-2.02, .34), (1.62, .34), (1.98, .46), (2.06, .80), (1.98, 1.08), (1.52, 1.86), (1.20, 2.08), (-1.86, 2.12), (-2.04, 1.96)]; low = [(x, z) for x, z in side if z <= 1.0] + [(-2.03, 1.0)]; low = [(-2.02, .34), (1.62, .34), (1.98, .46), (2.06, .80), (2.005, 1.02), (-2.03, 1.02)]; high = [(-2.03, 1.035), (2.0, 1.035), (1.52, 1.86), (1.20, 2.08), (-1.86, 2.12), (-2.04, 1.96)]
    with k.at(7.75, -.85, -.09):
        arches = lambda: [cutter('cyl', .40, 3, (x, 0, .33), (90, 0, 0), n=28) for x in (-1.22, 1.28)]
        k.slab(low, 1.72, col=GREEN, m='carpaint', b=.10, seg=3, sub=.8, cut=arches(), gloss=.5); k.slab(high, 1.66, col='cream', m='carpaint', b=.12, seg=3, sub=.8, gloss=.5); k.box(3.9, 1.5, .5, (-.05, 0, .40), col='black', b=0)
        for x in (-1.22, 1.28):
            for s in (1, -1): k.cyl(.335, .20, (x, s * .74, .335), (90, 0, 0), 'rubber', mid=True, n=26, b=.05, seg=2); k.lathe([(0, 0), (.06, .0), (.19, .015), (.215, -.01), (.215, -.05), (0, -.05)], (x, s * .845, .335), (90 * s, 0, 0), 'cream', m='metal', n=20, gloss=.5)
        k.box(.02, 1.36, .80, (1.775, 0, 1.49), (0, -30, 0), '#1b2733', m='glass', b=.004, seg=1, mid=True, gloss=.95)
        for s in (1, -1):
            k.slab([(.62, 1.16), (1.72, 1.16), (1.40, 1.72), (.62, 1.78)], .02, (0, s * .835, 0), col='#1b2733', m='glass', b=.004, seg=1, gloss=.95); [k.box(.012, .008, 1.55, (x, s * .863 if x < .5 else s * .863, .42), col='char', b=0) for x in (.50,)]; k.box(.16, .03, .03, (.36, s * .868, 1.10), col='silver', m='metal', b=.006, seg=1)
            k.box(.03, .10, .05, (1.50, s * .88, 1.30), col='char', b=0); k.box(.05, .12, .20, (1.52, s * .97, 1.24), col='char', m='plain', b=.02, seg=1); k.cyl(.105, .03, (2.02, s * .60, .78), (0, 90, 0), 'silver', m='metal', n=18, b=.006, seg=1); k.cyl(.085, .012, (2.05, s * .60, .78), (0, 90, 0), '#fff4dc', m='led', n=18, b=0, glow=.9); k.box(.012, .10, .22, (-2.045, s * .76, .92), col='tail', m='led', b=0, glow=.7)
        k.box(.10, 1.70, .15, (2.0, 0, .34), col='char', b=.04, seg=2); k.box(.012, .62, .05, (2.055, 0, .72), col='white', m='led', b=0, glow=.35); k.box(2.3, 1.2, .05, (-.55, 0, 2.12), col='char', m='metal', b=.02, seg=1); k.box(1.05, .9, .02, (-.9, 0, 2.17), col='#1d2c44', m='glass', b=.004, seg=1, gloss=.9)
        for s in (-1, 1):
            with k.at(-.80, s * .834, 1.28, rz=0 if s < 0 else 180): k.text('REDO', .52, .012, (0, 0, .16), col=GREEN, font='wide')
        k.solid(0, 0, 4.2, 1.8, h=2.2)
    k.lamp(5.35, -.85, 2.35, 3.6, p=.45, size=.05, halo=.3); k.lamp(10.15, -.85, .7, 4.0, '#fff0d8', .40, .05, .5)

def bot(name, x, y, rz, tint='white', load=None):
    """A small robot with two round eyes. It carries one box."""
    with moving(k, name, x, y, 0, rz):
        k.box(.50, .62, .20, (0, 0, .07), col=tint, m='metal', b=.07, seg=3, gloss=.45); k.box(.53, .65, .05, (0, 0, .09), col='char', b=.02, seg=1); k.box(.40, .50, .025, (0, .02, .265), col='char', m='plain', b=.010, seg=1); k.plate(.34, .11, .02, .05, (0, -.312, .205), col='#15161a', m='glass', b=.004, seg=1, n=4, gloss=.9); [k.cyl(.027, .008, (s * .075, -.320, .205), (90, 0, 0), 'signal', m='led', n=12, b=0, glow=1) for s in (1, -1)]
        for sx in (1, -1):
            for sy in (1, -1): k.cyl(.07, .05, (sx * .20, sy * .20, .07), (0, 90, 0), 'rubber', mid=True, n=12, b=.01, seg=1)
        k.tube([(.19, .24, .26), (.19, .25, .52)], .006, col='steel', n=4, round=False); k.ball(.024, (.19, .25, .54), col='orange', m='led', glow=.8, n=1); line(k, [(-.20, .318, .20), (.20, .318, .20)], 'tail', .008)
        if load: parcel(k, *load[:3], (-.02, .02, .29), 4, tape=load[3])

def robots():
    bot('bot1', -3.1, -2.75, 78, 'white', (.40, .38, .30, 'orange')); bot('bot2', 5.75, -2.35, -40, 'orange', (.36, .42, .24, 'white'))
    for i, (x, y) in enumerate(((-6.6, -2.55), (-5.0, -2.8), (-3.1, -2.75), (-1.2, -2.95), (.6, -3.05), (2.4, -2.95), (3.4, -2.2))): k.spot(f'bot1_{i + 1:02d}', x, y, 0)
    for i, (x, y) in enumerate(((5.75, -2.35), (7.2, -2.45), (8.8, -2.4), (10.0, -1.9), (10.3, .3), (9.2, 1.4), (7.0, 1.5))): k.spot(f'bot2_{i + 1:02d}', x, y, -.09)

def corner():
    """A bench with somebody's coffee, a bicycle, leaves nobody has swept."""
    bench(k, 1.5, (-6.0, -2.85, 0), -8, CEDAR); mug(k, (-6.45, -2.95, .465), 'orange'); books(k, 1, (-5.7, -2.9, .47), 60, .2, seed=2); lantern(k, (-6.95, -2.75, 0), 1.0, p=.40, r=4)
    with k.at(4.72, -3.02, 0, rz=176, ry=0):            # the bicycle leans on the last post of the hall
        for x in (-.42, .42): hoop(k, .27, .014, (x, 0, .285), (90, 0, 0), n=22, sides=5, col='rubber'); hoop(k, .25, .006, (x, 0, .285), (90, 0, 0), n=18, sides=4, col='silver', m='metal'); [k.tube([(x, 0, .285), (x + .25 * math.cos(a), 0, .285 + .25 * math.sin(a))], .002, col='silver', n=3, round=False) for a in (math.tau * i / 8 for i in range(8))]
        for a, b in (((-.42, .285), (-.10, .26)), ((-.42, .285), (-.16, .58)), ((-.10, .26), (-.19, .68)), ((-.10, .26), (.29, .58)), ((-.17, .58), (.28, .62)), ((.42, .285), (.27, .72))): k.tube([(a[0], 0, a[1]), (b[0], 0, b[1])], .014, col='orange', m='metal', n=6, round=False, gloss=.5)
        k.box(.20, .09, .035, (-.20, 0, .68), col='walnut', b=.014, seg=1); k.tube([(.27, -.22, .74), (.25, -.05, .74), (.25, .05, .74), (.27, .22, .74)], .010, col='char', n=5); k.box(.24, .20, .17, (.45, 0, .60), col=CEDAR, m='wood', b=.008, seg=1)
    for x, y, r, tall, s in ((-1.05, -3.18, .20, .8, 3), (5.05, -3.3, .16, .6, 6)): pot(k, (x, y, 0), r, r * 1.5, 'char' if s == 3 else 'terracotta', '#b98d4a', tall, 22, .025, seed=s, droop=.6)
    q = random.Random(8); V = {c: ([], []) for c in AUTUMN}
    def leaf(x, y, z): a, s = q.uniform(0, 6.3), q.uniform(.045, .085); vs, fs = V[q.choice(AUTUMN)]; b = len(vs); vs += [(x + s * math.cos(a + t) * w, y + s * math.sin(a + t) * w, z + .012 + q.uniform(0, .03)) for t, w in ((0, 1.2), (1.6, .7), (3.14, 1), (4.7, .7))]; fs.append((b, b + 1, b + 2, b + 3))
    for _ in range(110): t = q.random(); leaf(-9 + 14 * t, -3.45 + abs(q.gauss(0, .5)), 0)
    for _ in range(60): leaf(q.uniform(-8.4, -1.8), q.uniform(3.9, 4.95), 0)
    for _ in range(60): x, y = -7.55 + q.gauss(0, .45), -2.35 + q.gauss(0, .30); leaf(x, y, .16 * math.exp(-((x + 7.55) ** 2 / .3 + (y + 2.35) ** 2 / .15)))
    with k.small(): [sheet(k, vs, fs, both=True, col=c, m='leaf', j=.05) for c, (vs, fs) in V.items() if vs]

def niche():
    """Parcel lockers in the rock on the inner side of the road, turned to whoever comes up."""
    x, y, z, t = road_at(420.5, 4.75); t = math.radians(t); f, r = (-math.sin(t), math.cos(t)), (math.cos(t), math.sin(t)); a = math.radians(24); n = (-r[0] * math.cos(a) - f[0] * math.sin(a), -r[1] * math.cos(a) - f[1] * math.sin(a)); q = random.Random(6)
    with k.at(x, y, road_at(420.5)[2] + .05, rz=math.degrees(math.atan2(n[0], -n[1]))):
        for s in (1, -1): k.box(.22, 1.5, 2.45, (s * 1.62, .55, -.3), col=CONCRETE, m='stone', b=.02, seg=1, sub=.8)
        k.box(3.7, 1.75, .24, (0, .45, 2.12), col=CONCRETE, m='stone', b=.03, seg=1, sub=.8); k.box(3.46, 1.4, .5, (0, .6, -.45), col=CONCRETE, m='stone', b=.02, seg=1, sub=.8); k.box(3.1, .10, 2.1, (0, .62, .03), col='char', m='metal', b=0)
        cols, rows, w, h = 7, 5, .43, .385
        for i in range(cols):
            for j in range(rows):
                px, pz = (i - 3) * w, .10 + j * h
                if (i, j) == (3, 3): k.box(w - .02, .06, h - .02, (px, .56, pz), col='#1d2c34', m='led', b=.006, seg=1, glow=.35); k.box(.22, .01, .03, (px, .525, pz + .20), col='signal', m='led', b=0, glow=.8); continue
                if (i, j) == (5, 2): k.box(w - .02, .04, h - .02, (px + .19, .36, pz), (0, 0, 78), GREEN, m='metal', b=.008, seg=1); parcel(k, .28, .24, .20, (px, .50, pz + .01), 8); k.lamp(px, .42, pz + .33, 1.4, p=.14, size=.02, halo=0); continue
                k.box(w - .02, .06, h - .02, (px, .56, pz), col=GREEN if (i * 3 + j * 2) % 7 else 'orange', m='metal', b=.010, seg=1, gloss=.35, j=.05); k.box(.012, .008, .07, (px + .15, .526, pz + .15), col='silver', b=0); k.box(.014, .006, .014, (px + .15, .526, pz + .27), col='#8ff0b8' if q.random() < .7 else 'tail', m='led', b=0, glow=1)
        line(k, [(-1.48, .10, 2.09), (1.48, .10, 2.09)], WARM, .012); line(k, [(-1.49, .10, .06), (-1.49, .10, 2.09)], WARM, .010); line(k, [(1.49, .10, .06), (1.49, .10, 2.09)], WARM, .010); k.lamp(-.8, -.1, 1.85, 3.6, p=.45, size=.04, halo=.2); k.lamp(.8, -.1, 1.85, 3.6, p=.45, size=.04, halo=.2)
        for i, (px, py, rr) in enumerate(((-2.05, .5, .6), (-2.6, 1.1, .75), (2.1, .5, .55), (2.6, 1.0, .8), (-1.4, 1.5, .5), (.6, 1.6, .55))): boulder(k, rr, (px, py, .15 if abs(px) > 2 else 2.35), (1.1, .9, .95), 'stone2', seed=60 + i)
        for i in range(9): tuft(k, (-1.7 + i * .42, .15 + .1 * (i % 3), 2.33), .22, .42, 11, .03, q.choice(['hay', 'moss', '#b98d4a', AUTUMN[0]]), seed=i + 70, droop=1.0)
        k.solid(0, .6, 3.8, 1.6, h=3)

def around():
    for kind, x, y in (('tree_birch', -10.9, -2.4), ('tree_birch', 11.6, 3.4), ('tree_birch', 12.2, -.6), ('tree_spruce', -11.6, 3.5), ('flowers', -8.6, -4.6), ('flowers', -6.2, -4.75), ('flowers', 11.2, -2.4), ('flowers', -10.2, -3.6)): k.spot(kind, x, y, land(x, y))
    k.solid(-5.2, .85, 8.9); k.solid(0, .85, 10.4, 8.9)
    # small lights where the light lines are, so that they really light the stone and the wood next to them
    for x, y, z in ((-9.0, -2.3, -.1), (-6.8, -4.05, -.1), (-3.6, -4.1, -.12), (-.4, -3.85, -.1), (2.8, -3.8, -.05)): k.lamp(x, y, z, 2.6, p=.16, size=.03, halo=.12)
    for s in (.6, 19.4, 22.4, 26.6): p, right, up = along(s); a = p + right * .62; k.lamp(a.x, a.y, a.z - .2, 3.0, p=.22, size=.03, halo=.12)
    k.lamp(-2.1, .8, HALL - .15, 4.4, p=.40, size=.05, halo=.2); k.lamp(1.8, 5.35, HALL - .1, 4.0, p=.25, size=.04, halo=.15)


with k.at(OX, OY, FLOOR, rz=TURN):
    terrace(); conveyor(); freight(); hall(); hall_inside(); office(); office_inside(); roof_garden(); gate(); vault(); outbound(); van(); robots(); corner(); around()
niche(); k.save()
