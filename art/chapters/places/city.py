"""The city: a dark campus on the rim that wakes up building by building, because the robot from the childhood drawing lays one parcel on the belt.

East to west, on the driver's left: the first shop (a pack of the first island), the warehouse with a saw-tooth roof and the blue robot arm on its plinth, the tower,
the free gap into the bowl, three market stalls under the long concrete beam, the financial slabs behind them, and at the end of the belt the first shop again,
twice as large, in the same mint green. On the right: the long onboarding hall, seven bays, one for each day of a week. Behind the large shop: the glass laboratory (discovery).
One clock for everything: seconds since the car stands on the ring. The robot begins 2.9 s before that (negative times), because the trunk passes it while the car still rolls.
Before 0: only the first shop, the robot's own lamps and one bedroom window. .6: the parcel lies on the belt. 1.9: it reaches the large shop. 2.4: everything is awake.
"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import blocks
from place import *
import parts as P
K = Place('city')
H, T = 32.6, 33.2                                        # height of the lower pads and of the terrace
CON, CON2, DARK, PAVE = '#cfcac1', 'granite', 'slate', 'stone2'          # light walls: they are what the moon shows before anything is on
MINT, ROOF = '#93c6b4', '#6d5552'                        # walls and roof of the first shop, and of the large one
RAD = math.radians
W_ = dict(m='plaster', sub=1.6)                           # a wall that lamplight can climb

@contextmanager
def lit(name):
    """What wakes at the same moment is one part, wherever it stands: its origin is the origin of the island."""
    M = K.stack[-1].copy()
    with K.node(name): K.stack[0] = M; yield
# four groups follow the parcel: 'first_light' warehouse and the first half of the week, 'east' the belt up to the tower, 'middle' tower, stalls, bank and the rest of the week, 'west' the end of the belt
def wake(name, wait, seconds=.5): K.act(name, 'keys', when='ring', wait=wait, keys=[{'t': 0, 'light': 0}, {'t': seconds * .3, 'light': .7}, {'t': seconds * .45, 'light': .25}, {'t': seconds, 'light': 1}])
def mast_light(x, y, z, turn=0, h=5.0):
    """A street light of this place: one square post, one flat arm."""
    with K.at(x, y, z, turn): K.box(.14, .14, h, col=DARK, b=0); K.box(.16, 1.9, .10, (0, -.85, h), col=DARK, b=0); K.box(.10, .8, .03, (0, -1.3, h - .03), col='lamp', glow=1, m='led', b=0); K.lamp(0, -1.3, h - .15, 8, p=.8)
def birch_bed(x, y, z, w=2.0): K.box(w, w, .42, (x, y, z), col=CON2, b=.02); K.box(w - .3, w - .3, .06, (x, y, z + .40), col='moss', b=0); K.tree('birch', x, y, .8, z=z + .4)

# ------------------------------------------------------------------ the ground: large calm slabs of concrete
K.box(31.6, 17.4, .5, (-28, 52.4, T - .44), col=PAVE, b=.02)
for x in (-40, -34, -28, -22, -16): K.box(.07, 17.2, .01, (x, 52.4, T + .06), col=DARK, b=0)
K.box(25.6, 11.0, .5, (5, 56.6, H - .44), col=PAVE, b=.02)
K.box(20.4, 7.4, .5, (-13, 76.2, 32.4 - .44), col=PAVE, b=.02)

# ------------------------------------------------------------------ the first shop: the same house as in the marketplace
from firstshop import first_shop; first_shop(K, 13.6, 58.4, H, 195)

# ------------------------------------------------------------------ the warehouse: a saw-tooth roof like the workshop at home, open to the road
WX, WY, WW, WD, WH = -.2, 54.4, 10.4, 7.4, 4.3
with K.at(WX, WY, H):
    for s in (1, -1): K.box(.4, WD, WH, (s * (WW / 2 - .2), 0, 0), col=CON, b=.03, **W_)
    K.box(WW, .4, WH, (0, -WD / 2 + .2, 0), col=CON, b=.03); K.box(WW, .5, 1.05, (0, WD / 2 - .25, WH - 1.05), col=CON, b=.03, **W_); K.box(WW, WD, .2, (0, 0, WH), col=DARK, b=0)
    K.box(5.4, .46, WH - 1.05, (-WW / 2 + 2.7, WD / 2 - .25, 0), col=CON, b=0, **W_)      # the light wall behind the robot: blue pipe against pale concrete
    for i in range(4): K.slab([(-1.3, 0), (1.3, 0), (1.3, 1.5)], WD, at=(-WW / 2 + (i + .5) * WW / 4, 0, WH + .2), col=CON2, b=.02, m='plaster')
    for x in (1.5, 3.8):                                 # shelves full of parcels
        for z in (.1, 1.35, 2.6):
            K.box(2.2, .9, .07, (x, -WD / 2 + 1.1, z), col=DARK, b=0)
            for j in range(3): K.box(.56, .5, .46 + .14 * ((j + int(z)) % 3), (x - .72 + j * .72, -WD / 2 + 1.15, z + .07), col=('#d9b27c', 'white', '#c99f6b')[(j + int(x * 2)) % 3], b=0)
        for s in (-1, 1): K.box(.07, .9, 3.4, (x + s * 1.1, -WD / 2 + 1.1, 0), col=DARK, b=0)
    with lit('first_light'):
        for i in range(4):
            with K.at(-WW / 2 + (i + 1) * WW / 4 + .03, 0, WH + .3, rz=90): K.window(0, 0, WD - .6, 1.1, 0, 'shed', .9, spill=.3)
        for x in (.8, 3.4): K.box(1.7, .12, .08, (x, .6, WH - .3), col='lamp', m='led', glow=1, b=0); K.lamp(x, .2, WH - 1.0, 9, p=1.1)
        K.lamp(2.4, WD / 2 + 1.6, 2.4, 8, p=.6)
        with K.at(2.3, WD / 2 + .06, WH - .52, rz=180): K.text('REDO', .82, .10, (0, 0, 0), col='white', font='wide', space=1.12, m='led', glow=.5)
    K.solid(0, -WD / 2 + .8, WW, 2.0, h=6); K.solid(-WW / 2 + 2.7, WD / 2 - .25, 5.4, .6, h=6); K.solid(WW / 2 - .2, 0, .5, WD, h=6); K.solid(-WW / 2 + .2, 0, .5, WD, h=6)
with K.at(WX + WW / 2 + .02, WY + .6, H + 2.3, rz=90): K.box(2.9, .06, 2.24, (0, 0, -1.12), col='white', b=0); K.photo('photo:robot-arm', 2.6, 1.94, (0, -.05, 0)); K.box(1.6, .1, .08, (0, -.35, 1.35), col='lamp', m='led', glow=1, b=0); K.lamp(0, -.9, 1.1, 5, p=.7)

# ------------------------------------------------------------------ the robot from the childhood drawing on its plinth
RX, RY, RZ = .5, 63.9, H + 1.15
K.box(2.7, 2.7, 1.5, (RX, RY, H - .35), col=CON, b=.03, m='plaster', sub=.7); K.box(3.0, 3.0, .12, (RX, RY, H + .03), col=DARK, b=.01); K.solid(RX, RY, 2.9, 2.9, h=5)
at, turn, up_ = np.array([-22.8 + 28, 59.45 - 51]), 24, .93
K.bring('shed', at=(RX - at[0], RY - at[1]), h=RZ - up_, only=('arm_base',), prefix='')
for n in ('arm_base', 'arm_lower', 'arm_upper', 'arm_wrist'):                                    # at night its black servos were holes: the same arm, blue pipe and white claw, servos in light steel
    for C in K.nodes[n].C:
        for a, b in (('#26252b', '#7d8796'), ('#2f96dc', '#3fb2f7'), ('#2480c2', '#3fb2f7')): C[np.abs(C - lin(a)).max(1) < .004] = lin(b)
# its own lamps, the only ones that are on before the parcel lies on the belt: one high above the hand, one on a stand toward the road, one at the foot that washes the wall behind
with K.at(-5.6, 63.1, H): K.box(.20, .20, 7.6, col='steel', b=0); K.box(2.9, .16, .16, (1.4, 0, 7.5), col='steel', b=0); K.box(1.0, .42, .14, (2.5, 0, 7.36), col='lamp', m='led', glow=1, b=0); K.lamp(2.5, 0, 7.0, 9, p=1.7, down=1); K.solid(0, 0, .4, h=7)
with K.at(3.0, 65.0, H): K.box(.10, .10, 1.7, col=DARK, b=0); K.box(.52, .22, .36, (0, 0, 1.6), (0, 0, 40), 'lamp', m='led', glow=1, b=0); K.lamp(-.15, .25, 2.1, 8, p=1.5)
K.box(1.2, .22, .16, (-1.9, 59.6, H + .04), col='lamp', m='led', glow=1, b=0); K.lamp(-1.9, 59.7, H + .7, 6.5, p=1.1)

def hand(yaw, lean, swing, S=1.4):
    l, s = RAD(lean), RAD(lean + swing); y = -1.93 * math.sin(l) + .3507 * math.cos(s) - 1.919 * math.sin(s) - .12; z = .42 + 1.93 * math.cos(l) + .3507 * math.sin(s) + 1.919 * math.cos(s) - 2.44; x = -.46 - .55 - .22; w = RAD(yaw)
    return RX + S * (x * math.cos(w) - y * math.sin(w)), RY + S * (x * math.sin(w) + y * math.cos(w)), RZ + S * z
def reach(x, y, z, near=0):
    """The three angles that bring the claw to a point."""
    best = None
    for lean in range(-20, 66, 3):
        for swing in range(10, 125, 3):
            r0 = hand(0, lean, swing); d = math.hypot(r0[0] - RX, r0[1] - RY); e = abs(d - math.hypot(x - RX, y - RY)) + abs(r0[2] - z)
            if best is None or e < best[0]: best = (e, lean, swing, math.degrees(math.atan2(y - RY, x - RX) - math.atan2(r0[1] - RY, r0[0] - RX)))
    e, lean, swing, yaw = best; yaw = (yaw - near + 180) % 360 - 180 + near; print('robot', (round(x, 1), round(y, 1), round(z, 1)), 'off by', round(e, 2), 'yaw', round(yaw), 'lean', lean, 'swing', swing); return yaw, lean, swing
BELT0 = (-1.6, 61.2)                                     # where the belt begins, 1.9 m above the ground
over, grab, up, hold, lay, away = reach(1.6, 67.0, H + 4.0, 170), reach(1.7, 67.4, H + 2.7, 170), reach(.2, 67.0, H + 3.8, 170), reach(-2.9, 64.3, H + 3.75, 240), reach(*BELT0, H + 2.85, 290), reach(-1.0, 61.3, H + 4.2, 290)
def pose(joint, moves):
    """Turns from the pack's own rest: yaw 24, lean -4, swing 30, wrist -26."""
    f = dict(arm_base=lambda a: {'rz': a[0] - 24}, arm_lower=lambda a: {'rx': a[1] + 4}, arm_upper=lambda a: {'rx': a[2] - 30}, arm_wrist=lambda a: {'rx': 26 - a[1] - a[2]})[joint]; return [{'t': t, **f(a)} for t, a in moves]
wave = lambda q: (over[0] + q, over[1] - 6, over[2] - 20)
for j in ('arm_base', 'arm_lower', 'arm_upper', 'arm_wrist'): K.act(j, 'keys', when='ring', keys=pose(j, [(-4.4, over), (-3.4, over), (-2.9, grab), (-2.75, grab), (-2.1, up), (-1.2, hold), (.2, hold), (.55, lay), (.7, lay), (1.6, away), (2.8, wave(0)), (3.3, wave(16)), (3.9, wave(-16)), (4.5, wave(16)), (5.2, wave(0))]))
def parcel(s=1.0): K.box(s * 1.25, s, s * .86, (0, 0, -s * .43), col='white', b=.02, m='led', glow=.10); K.box(.24 * s, s + .03, s * .86 + .03, (0, 0, -s * .43 - .015), col='orange', b=0, m='led', glow=.45); K.box(s * 1.25 + .03, .24 * s, s * .86 + .03, (0, 0, -s * .43 - .015), col='orange', b=0, m='led', glow=.45)
with K.node('held', (-.308, -.168, -3.52), (0, 0, 0), 'arm_wrist'): parcel()
K.act('held', 'keys', when='ring', keys=[{'t': -2.86, 'show': 0}, {'t': -2.8, 'show': 1}, {'t': .58, 'show': 1}, {'t': .6, 'show': 0}])

# ------------------------------------------------------------------ the beam: one long concrete line on thin fins, with a lit slot in which the parcels run
BY, B0, B1, BZ, BW = 59.7, -5.4, -23.6, H + 3.3, 1.9     # its middle line, east end, west end, top of the belt, how wide
def belt_lights(name, a, b):
    with lit(name):
        K.box(a - b, .05, .10, ((a + b) / 2, BY + BW / 2 - .22, BZ + 1.42), col='lamp', m='led', glow=1, b=0); K.box(a - b, .04, .9, ((a + b) / 2, BY - BW / 2 + .22, BZ + .35), col='candle', m='led', glow=.4, b=0)
        for i in range(round((a - b) / 3.4)): K.lamp(a - 1.7 - i * 3.4, BY + 1.1, BZ + .9, 6.5, p=.75)
mid = (B0 + B1) / 2; long = B0 - B1
K.box(long, BW, .55, (mid, BY, BZ - .6), col=CON, b=.03, m='plaster'); K.box(long, .2, 1.6, (mid, BY - BW / 2 + .1, BZ - .1), col=CON, b=0, **W_); K.box(long + .3, BW + .3, .42, (mid, BY, BZ + 1.5), col=CON, b=.03, m='plaster'); K.box(long, BW - .5, .06, (mid, BY + .1, BZ - .05), col='rubber', b=0)
for x in (-7.0, -12.9, -18.4, -23.3): K.solid(x, BY, .5, BW, h=3); K.box(.34, BW, BZ - .6 - H + .3, (x, BY, H - .3), col=CON, b=.02); K.box(.16, .16, 1.55, (x, BY + BW / 2 - .1, BZ - .05), col=DARK, b=0)
belt_lights('east', B0, -14.4); belt_lights('west', -14.4, B1)
SX, SY, ST = -32.6, 58.8, 142                             # the large shop. The last piece of the belt is open and runs into its side, a car fits below
HATCH = (SX - 5.4 * math.cos(RAD(ST)) + 1.2 * math.sin(RAD(ST)), SY - 5.4 * math.sin(RAD(ST)) - 1.2 * math.cos(RAD(ST)))
a, b = Vector((B1 + .1, BY + .1, BZ - .1)), Vector((*HATCH, BZ - .1)); d = b - a; K.box(d.length + .6, 1.3, .22, tuple((a + b) / 2), (0, 0, math.degrees(math.atan2(d.y, d.x))), 'rubber', b=0, mid=True)
for s in (-1, 1): n = Vector((-d.y, d.x, 0)).normalized() * .7 * s; K.tube([tuple(a + n + Vector((0, 0, .2))), tuple(b + n + Vector((0, 0, .2)))], .07, col='white', n=5)
with K.at(0, 0, 0):                                      # the open ramp from the robot up into the beam
    a, b = Vector((*BELT0, H + 1.9)), Vector((B0 - .1, BY + .1, BZ)); d = b - a; K.box(d.length, 1.3, .16, tuple((a + b) / 2 - Vector((0, 0, .1))), (0, -math.degrees(math.asin(d.z / d.length)), math.degrees(math.atan2(d.y, d.x))), 'rubber', b=0, mid=True)
    for s in (-1, 1): K.tube([(a.x, a.y + s * .7, a.z + .12), (b.x, b.y + s * .7, b.z + .12)], .06, col='white', n=5)
    for t in (.06, .55): p = a.lerp(b, t); K.box(.14, 1.2, p.z - H - .2, (p.x, p.y, H), col=DARK, b=0)
W0 = [(a.x, a.y, a.z + .92), (-3.4, 60.5, H + 3.3), (B0, BY + .1, BZ + .9), (-12, BY + .1, BZ + .9), (-18, BY + .1, BZ + .9), (B1 + .3, BY + .1, BZ + .9), (*HATCH, BZ + .9)]
with K.part('first', *W0[0]): parcel()
K.act('first', 'path', points=W0, seconds=6.0, loop=False, when='ring', wait=.6); K.act('first', 'keys', when='ring', wait=.6, keys=[{'t': 0, 'show': 0}, {'t': .02, 'show': 1}, {'t': 5.96, 'show': 1}, {'t': 6.0, 'show': 0}])
with K.part('stream', 0, 0, 0):                          # after the first one: many
    for i in range(5):
        with K.at(B0 - 1.4 - i * 3.4, BY + .1, BZ + .62 + .1 * (i % 3), rz=(i * 7) % 11 - 5): parcel(.7 + .1 * (i % 3))
K.act('stream', 'keys', loop=1.7, keys=[{'t': 0, 'at': (0, 0, 0)}, {'t': 1.7, 'at': (-3.4, 0, 0)}]); K.act('stream', 'keys', when='ring', wait=6.9, keys=[{'t': 0, 'show': 0}, {'t': .1, 'show': 1}])

# ------------------------------------------------------------------ 1 onboarding: a long low hall on the right with seven deep windows, one for each day it used to take
OX, OY, OW = -14.9, 77.0, 17.0
with K.at(OX, OY, 32.4):
    K.box(OW, 4.6, 4.6, (0, .1, 0), col=CON2, b=.03, **W_); K.box(OW + .6, 5.8, .95, (0, -.1, 4.5), col=CON, b=.03, m='plaster'); K.box(OW, 1.0, .35, (0, -2.7, 0), col=CON, b=.02); K.solid(0, -.2, OW, 5.4, h=5)
    for i in range(8): K.box(.40, .55, 4.5, (-OW / 2 + .23 + i * (OW - .46) / 7, -2.45, 0), col=CON, b=.02, m='plaster')
    for n, group in enumerate(((6, 5, 4), (3, 2, 1, 0))):
        with lit(('first_light', 'middle')[n]):
            for i in group: x = -OW / 2 + .23 + (i + .5) * (OW - .46) / 7; K.window(x, .45, 1.95, 3.75, -2.24, 'office', 1, spill=1); K.box(.05, .05, 3.7, (x + .35, -2.3, .45), col=DARK, b=0); K.box(1.95, .05, .05, (x, -2.3, 2.9), col=DARK, b=0); K.lamp(x, -3.5, 2.6, 6, p=.6)
            for i in group:                              # the week it used to take, readable from the road: Monday is where the car comes from
                with K.at(-OW / 2 + .23 + (i + .5) * (OW - .46) / 7, -3.05, 4.98): K.text(('SUN', 'SAT', 'FRI', 'THU', 'WED', 'TUE', 'MON')[i], .62, .08, (0, 0, 0), col='white', font='wide', space=1.05, m='led', glow=.7)
            if n == 0:                                   # three narrow slots in the end that the arriving car sees
                with K.at(OW / 2 + .02, .4, 0, 90):
                    for x in (-1.5, 0, 1.5): K.window(x, .6, .62, 3.4, -.02, 'office', 1, spill=.4)
                    K.lamp(0, -1.4, 2.4, 6, p=.6)

# ------------------------------------------------------------------ 2 the advertising tower: a slender shaft, the light climbs it; three experiments hang on it
TX, TY, TH = -13.5, 61.95, 14.1
K.solid(TX, TY, 2.9, 2.7, h=14)
with K.at(TX, TY, T - .1):
    for s in (1, -1): K.box(.42, 2.7, TH, (s * 1.25, 0, 0), col=CON, b=.03, **W_)
    K.box(2.2, 2.0, TH - .5, (0, -.1, 0), col=DARK, b=0)
    for i in range(8): K.box(2.2, 2.5, .16, (0, 0, .2 + i * 1.95 - (i == 7) * .1), col=CON, b=0)
    for n, floors in enumerate((range(3), range(3, 7))):
        with lit(('east', 'middle')[n]):
            for i in floors:
                for rz in (0, 180):
                    with K.at(0, 0, .42 + i * 1.95, rz): K.window(0, 0, 2.0, 1.6, -1.12 if rz else -1.13, 'office', .97, spill=.5)
            K.lamp(0, 2.0, 2.6 + n * 6.4, 7, p=.7)
            for q in ((0,), (1, 2))[n]: K.box(.34, 1.8, .10, (2.0, 0, 6.0 + q * 3.3), col='lamp', m='led', glow=1, b=0); K.lamp(2.5, 0, 5.7 + q * 3.3, 5, p=.9)      # a lamp over every poster
            if n: K.box(2.0, .1, .14, (0, 1.28, TH - .2), col='lamp', m='led', glow=1, b=0)
    for i, (c, q) in enumerate((('orange', 0), ('#4aa9e0', 1), ('mustard', 2))):    # the experiments: the same poster in three versions, to the arriving car
        with K.at(1.50, 0, 3.1 + i * 3.3, rz=90): K.box(2.3, .10, 2.6, (0, 0, 0), col='white', b=.01); K.box(1.9, .04, 1.3, (0, -.06, 1.1), col=c, b=0); K.box((1.7, 1.1, .7)[q], .04, .22, (0, -.06, .72), col=DARK, b=0); K.box(.9, .04, .34, ((-.5, 0, .5)[q], -.06, .2), col='orange', b=0)

# ------------------------------------------------------------------ 3 the marketplace: three stalls under the beam
K.solid(-19.6, BY, 7.0, 1.7, h=2.6)
with lit('middle'):
    for i, (c, name) in enumerate((('orange', 'pine'), ('teal', 'white'), ('mustard', 'cream'))):
        with K.at(-17.2 - i * 2.4, BY, T, rz=180):
            K.box(2.2, 1.7, 2.5, (0, .1, .05), col=name, b=.02); K.window(0, .75, 1.8, 1.25, -.76, 'shop', 1, spill=1); K.box(2.1, .3, .5, (0, -.85, .2), col='oak', b=.01); P.awning(K, 2.2, .8, .3, (0, -.78, 2.42), a=c, b_='white', n=6); K.lamp(0, -1.5, 1.9, 5, p=.7)

# ------------------------------------------------------------------ 4 the financial district: dark slabs, close together; one round door
with lit('middle'):
    for x, y, w, d, h, nx, nz in ((-15.2, 50.6, 3.4, 5.0, 7.4, 3, 6), (-18.9, 49.2, 2.6, 5.6, 6.0, 2, 5), (-22.0, 50.4, 2.4, 4.4, 8.0, 2, 7), (-16.6, 45.2, 5.4, 3.0, 5.0, 4, 4), (-21.6, 45.6, 3.0, 3.4, 5.8, 2, 4)):
        with K.at(x, y, T): K.box(w, d, h, col='#8d93a3', b=.03, m='plaster'); K.box(w + .14, d + .14, .22, (0, 0, h), col=CON, b=0)
        for rz, W, D in ((180, w, d), (90, d, w), (-90, d, w), (0, w, d)):
            with K.at(x, y, T, rz):
                for i in range(nx if W == w else round(W / 1.1)):
                    n = nx if W == w else round(W / 1.1)
                    for j in range(nz):
                        if (i * 7 + j * 3 + rz // 90) % 5: K.window(-W / 2 + (i + .5) * W / n, .75 + j * (h - .9) / nz, W / n * .52, (h - .9) / nz * .62, -D / 2 - .02, 'office', .9, spill=.15)
    K.lamp(-17, 54.4, T + 2, 8, p=.5)
for x, y, w, d in ((-15.2, 50.6, 3.4, 5.0), (-18.9, 49.2, 2.6, 5.6), (-22.0, 50.4, 2.4, 4.4), (-16.6, 45.2, 5.4, 3.0), (-21.6, 45.6, 3.0, 3.4)): K.solid(x, y, w, d)
with K.at(-15.2, 53.12, T, 180): K.cyl(1.05, .22, (0, .02, 1.5), (90, 0, 0), 'silver', n=24, b=.02); K.cyl(.32, .16, (0, -.18, 1.5), (90, 0, 0), DARK, n=12, b=0); [K.box(1.5, .06, .08, (0, -.26, 1.46), (0, a, 0), DARK, b=0) for a in (0, 60, 120)]

# ------------------------------------------------------------------ 5 the first shop again, twice as large in every direction: STOREFRONT
with K.at(SX, SY, T, ST):
    W2, E2, D2 = 5.4, 6.8, 6.0; RI = E2 + math.tan(RAD(48)) * W2; WALL = dict(m='boards', sub=1.8)
    K.solid(0, 0, 2 * W2, D2, h=13)
    K.slab([(-W2, 0), (W2, 0), (W2, E2), (0, RI), (-W2, E2)], D2 - 1.5, at=(0, .75, 0), col=MINT, b=.03, **WALL)
    x0, x1, z0, z1 = -4.9, 1.5, 1.3, 5.2                 # the opening of the great shop window. No glass: one looks straight in
    f = lambda pts, col=MINT: K.slab(pts, 1.5, at=(0, -D2 / 2 + .75, 0), col=col, b=.02, **WALL)
    f([(-W2, 0), (x0, 0), (x0, z1), (-W2, z1)]); f([(x0, 0), (x1, 0), (x1, z0), (x0, z0)]); f([(x1, 0), (W2, 0), (W2, z1), (x1, z1)]); f([(-W2, z1), (W2, z1), (W2, E2), (0, RI), (-W2, E2)])
    for s in (0, 180):                                   # the roof: brown as on the first shop, with standing seams
        with K.at(0, 0, RI + .05, s), K.at(ry=48):
            L = (W2 + .75) / math.cos(RAD(48)); K.box(L, D2 + .9, .2, (L / 2, 0, 0), col=ROOF, b=.02)
            for i in range(9): K.box(L, .06, .10, (L / 2, -D2 / 2 - .4 + i * (D2 + .8) / 8, .2), col='#54413f', b=0)
            K.box(L + .02, .12, .42, (L / 2, -D2 / 2 - .5, -.22), col='white', b=0)
    K.box(1.1, 1.1, 3.6, (3.2, 1.2, RI - 3.4), col='brick', b=.02); K.box(1.35, 1.35, .22, (3.2, 1.2, RI + .2), col=DARK, b=0)
    for x in (x0 - .12, x1 + .12): K.box(.26, .2, z1 - z0 + .3, (x, -D2 / 2 - .06, z0 - .15), col='white', b=0)
    K.box(x1 - x0 + .5, .5, .26, ((x0 + x1) / 2, -D2 / 2 - .1, z0 - .26), col='white', b=.01)
    P.awning(K, 7.0, 1.9, .75, ((x0 + x1) / 2, -D2 / 2 - .06, z1 + .5), n=11)
    K.box(1.9, .16, 3.6, (3.55, -D2 / 2 - .04, 0), col='teal', b=.02); K.box(2.3, .12, 3.8, (3.55, -D2 / 2 - .0, 0), col='white', b=0)
    K.box(1.9, .10, 1.15, (3.55, -D2 / 2 - .05, 4.25), col='oak', b=.02); K.box(1.62, .06, .87, (3.55, -D2 / 2 - .10, 4.39), col='#cfe0b4', b=0); K.text('$1', .62, .06, (3.55, -D2 / 2 - .16, 4.82), col='teal', font='wide')      # the first dollar, framed, as over the rollers in the market
    # a shop window full of shops: eight small ones on two shelves, each with its own roof, awning and lit window, against a dark warm wall
    HY = -D2 / 2 + .78
    K.box(x1 - x0, .06, z1 - z0, ((x0 + x1) / 2, -D2 / 2 + 1.46, z0), col='walnut', b=0); K.box(x1 - x0, 1.2, .12, ((x0 + x1) / 2, HY, (z0 + z1) / 2 - .06), col='oak', b=0)
    for i in range(8):
        c, w = (('orange', 'white'), ('teal', 'butter'), ('mustard', '#7fc0dd'), ('red', 'white'), ('#3f78c8', 'cream'), ('plum', 'mint'), ('moss', 'white'), ('orange', '#7fc0dd'))[i]
        with K.at(x0 + (i % 4 + .5) * (x1 - x0) / 4, HY, z0 + .06 + (i // 4) * (z1 - z0) / 2):
            h = (.92, 1.12, .86, 1.04)[(i * 3) % 4]; K.box(1.26, .7, h, col=w, b=0); K.box(1.36, .34, .09, (0, -.46, h * .70), (18, 0, 0), c, b=0)
            if i % 2 == 0: K.slab([(-.70, 0), (.70, 0), (0, .56)], .78, at=(0, 0, h), col=c, b=0)
            else: K.box(1.36, .78, .16, (0, 0, h), col=c, b=0)
    with K.part('display'):
        for i in range(8):
            with K.at(x0 + (i % 4 + .5) * (x1 - x0) / 4, HY, z0 + .06 + (i // 4) * (z1 - z0) / 2): K.box(.92, .03, .46, (0, -.36, .1), col='lamp', m='led', glow=.8, b=0)
        for x in (-4.1, -2.5, -.9, .7):
            for z in (z0 + 1.62, z1 - .12): K.box(1.2, .06, .06, (x, -D2 / 2 + .12, z), col='lamp', m='led', glow=1, b=0); K.lamp(x, -D2 / 2 + .05, z - .15, 3.6, p=.8)
        for x in (-4, -1.8, .4): K.lamp(x, -D2 / 2 - 1.7, 3.4, 11, p=1.0)
        K.lamp(-1.8, -D2 / 2 - 3.4, 1.2, 11, p=.7); K.box(1.1, .05, 1.3, (3.55, -D2 / 2 - .14, 1.95), col='lamp', m='led', glow=.8, b=0); K.box(.5, .3, .16, (3.55, -D2 / 2 - .5, 5.75), col='lamp', m='led', glow=1, b=0); K.lamp(3.55, -D2 / 2 - 1.1, 5.4, 6, p=.9)
    with K.part('sign'):
        K.text('STOREFRONT', 1.0, .14, (0, -D2 / 2 - .1, 6.75), col='white', font='wide', space=1.04, m='led', glow=.8)
        for x in (-3.6, 0, 3.6): K.box(.7, .16, .14, (x, -D2 / 2 - .55, 6.0), col='lamp', m='led', glow=1, b=0); K.lamp(x, -D2 / 2 - 1.3, 6.3, 7.5, p=1.0)      # they wash the whole gable: the large house turns mint green
    # the one thing that did not grow: the bedroom window with the laptop that is always on
    K.window(0, 8.75, 1.2, 1.05, -D2 / 2 - .03, 'home', 1, spill=.8); [K.box(1.5, .14, .12, (0, -D2 / 2 - .06, z), col='white', b=0) for z in (8.62, 9.82)]; [K.box(.12, .14, 1.2, (s * .68, -D2 / 2 - .06, 8.7), col='white', b=0) for s in (-1, 1)]; K.box(.05, .06, 1.05, (0, -D2 / 2 - .06, 8.75), col='white', b=0); K.lamp(0, -D2 / 2 - .6, 9.2, 4.5, p=.7)
wake('first_light', .7, .5); wake('east', 1.9, .5); wake('middle', 3.5, .5); wake('west', 5.0, .4); wake('display', 6.7, .45); wake('sign', 7.3, .5)

# ------------------------------------------------------------------ the laboratory (discovery): a glass box under a floating slab at the edge above the bay
LX, LY = -39.0, 46.0
K.solid(LX - 3.8, LY, .5, 6.2, h=4); K.solid(LX, LY - 2.7, 7.6, .8, h=4); K.solid(LX + .2, LY - .4, 5.4, 1.15, h=1)
K.box(9.0, 7.2, .34, (LX, LY, T + 3.9), col=CON, b=.03); K.box(8.0, 6.2, .22, (LX, LY, T + .02), col=CON2, b=.02); K.box(.3, 6.2, 3.7, (LX - 3.8, LY, T + .2), col=CON, b=0)
for x, y in [(3.7, q) for q in (-2.8, 0, 2.8)] + [(q, s) for q in (-1.2, 1.25) for s in (-2.8, 2.8)]: K.box(.12, .12, 3.7, (LX + x, LY + y, T + .2), col=DARK, b=0)
K.box(5.4, 1.15, .12, (LX + .2, LY - .4, T + 1.05), col='oak', b=.02); [K.box(.1, 1.0, .85, (LX + .2 + s * 2.4, LY - .4, T + .2), col=DARK, b=0) for s in (-1, 1)]; K.box(6.6, .7, .9, (LX + .2, LY - 2.5, T + .2), col=CON2, b=.01)
K.cyl(.36, 1.5, (LX + 2.7, LY - 2.45, T + 1.1), col='signal', n=16, b=0, m='led', glow=.6); K.cyl(.42, .12, (LX + 2.7, LY - 2.45, T + 2.6), col='white', n=16, b=0)       # Pureflow, finished, in the window
for i, (c, h) in enumerate((('white', .34), ('orange', .5), ('blue', .28), ('silver', .62))): K.box(.5, .42, h, (LX - 2.4 + i * 1.05, LY - 2.45, T + 1.1), col=c, b=.01)
with K.at(LX - .9, LY - .4, T + 1.17, -35):               # the small twin of the robot arm, as Ben built it: blue pipe, white claw
    K.cyl(.26, .14, col=DARK, n=12, b=0); K.tube([(0, 0, .1), (0, 0, .85)], .07, col='#2f96dc', n=7); K.tube([(0, 0, .85), (0, -.5, 1.35)], .06, col='#2f96dc', n=7); K.tube([(0, -.5, 1.35), (0, -.85, 1.05)], .05, col='#2f96dc', n=7); K.box(.2, .16, .16, (0, 0, .78), col=DARK, b=0); K.box(.18, .15, .15, (0, -.5, 1.28), col=DARK, b=0); [K.box(.04, .08, .3, (s * .09, -.88, .78), (0, s * 14, 0), 'white', b=0) for s in (-1, 1)]
K.box(.95, .7, .02, (LX + 1.2, LY - .4, T + 1.18), (0, 0, 8), 'paper', b=0); K.box(.5, .02, .34, (LX + 2.2, LY - .3, T + 1.2), (-15, 0, 0), 'signal', b=0, m='led', glow=.8); K.box(.5, .34, .03, (LX + 2.2, LY - .5, T + 1.17), col='silver', b=0)
with K.at(LX - 3.62, LY, T, 90): [K.box(4.6, .02, .018, (0, -.03, 1.15 + i * .3), col='sky', b=0) for i in range(8)]; [K.box(.018, .02, 2.5, (-2.1 + i * .3, -.03, .95), col='sky', b=0) for i in range(15)]; K.tube([(-1.5, -.05, 1.6), (-.6, -.05, 2.5), (.3, -.05, 1.9), (1.5, -.05, 2.9)], .03, col='orange', n=4)
for x in (-1.6, .2, 2.0): K.box(.03, .03, 1.0, (LX + x, LY - .4, T + 2.9), col=DARK, b=0); K.cyl(.26, .16, (LX + x, LY - .4, T + 2.75), col=DARK, r2=.06, n=12, b=0)
K.cyl(.22, .06, (LX + .9, LY + .7, T + .8), col='oak', n=12, b=0); K.cyl(.03, .6, (LX + .9, LY + .7, T + .2), col=DARK, n=6, b=0)
for n, c in enumerate(('candle', 'signal')):
    with K.part(f'lab{n}'):
        K.box(.03, 4.6, 2.5, (LX - 3.63, LY, T + .95), col='paper' if n == 0 else c, m='led', glow=.55, b=0); K.box(7.4, .10, .10, (LX, LY + 3.45, T + 3.85), col=c, m='led', glow=1, b=0); K.box(.10, 6.8, .10, (LX + 4.35, LY, T + 3.85), col=c, m='led', glow=1, b=0); [K.lamp(LX + x, LY - .3, T + 2.6, 9, color='lamp' if n == 0 else 'signal', p=.9) for x in (-1.6, .2, 2.0)]
    K.act(f'lab{n}', 'keys', loop=9, keys=[{'t': 0, 'light': 1 - n, 'show': 1 - n}, {'t': 3.9, 'light': 1 - n, 'show': 1 - n}, {'t': 4.5, 'light': n, 'show': n}, {'t': 8.4, 'light': n, 'show': n}, {'t': 9, 'light': 1 - n, 'show': 1 - n}])
cable = [(-22.4, BY - .8, T + .10), (-25.2, 57.4, T + .10), (-27.0, 52.6, T + .10), (-30.5, 49.6, T + .10), (LX + 3.9, LY + 2.4, T + .12)]; K.tube([tuple(p) for p in ease([Vector(p) for p in cable])], .055, col='orange', n=5)
with K.part('drone', LX + 4, LY + 5, T + 6): K.box(.5, .5, .14, col='white', b=.03); [K.cyl(.26, .03, (a * .42, b * .42, .12), col=DARK, n=10, b=0) for a in (-1, 1) for b in (-1, 1)]; K.lamp(0, 0, -.1, 4, 'signal', .5)
K.act('drone', 'path', points=[(LX + 3.6, LY + 3.4, T + 2.2), (-28, 51, T + 6.5), (-19.6, 56.5, T + 9.4), (-11, 64, T + 8.2), (-24, 53.6, T + 9.6), (-33, 49.4, T + 5)], seconds=16)

# ------------------------------------------------------------------ what one drives past: lights, birches, a low wall, one electric van, the rock gate
for s, side, group in ((1163, -4.3, 'first_light'), (1186, -4.4, 'first_light'), (1233, -4.3, 'west')):          # the street sleeps, too, until the parcel lies on the belt
    x, y, h, t = road_at(s, side); K.solid(x, y, .3, h=4)
    with lit(group): mast_light(x, y, ground(x, y), t + (90 if side > 0 else -90))
for x, y, z in ((-10.4, 54.6, H), (-25.0, 42.6, T)): birch_bed(x, y, z); K.solid(x, y, 2.0, 2.0, h=3)
for s in range(1160, 1172, 4): x, y, h, t = road_at(s, 3.6); K.box(.35, 3.8, .75, (x, y, ground(x, y) - .1), (0, 0, t), CON, b=.02)
for s in range(1225, 1240, 4): x, y, h, t = road_at(s, 3.7); K.box(.35, 3.8, .75, (x, y, ground(x, y) - .1), (0, 0, t), CON, b=.02)
K.solid(-26.6, 76.6, 4.4, 2.0, h=2)
with K.at(-26.6, 76.6, 32.4, 88): K.box(1.9, 4.4, 1.9, (0, 0, .45), col='white', b=.12); K.box(1.7, 1.0, .75, (0, 1.75, 1.35), col='glass', b=.05); K.box(1.92, 4.0, .12, (0, 0, .95), col='orange', b=0); [K.cyl(.36, .24, (sx * .86, sy * 1.35, .36), (0, 90, 0), 'rubber', n=14, b=0) for sx in (-1, 1) for sy in (-1, 1)]
K.trees('pine', [(-45.5, 65.5), (-47.5, 67)])
K.figure(-27.0, 63.4, 142 + 180 - 14, z=T, pose='looks', **{**blocks.YOU, 'top': 'jacket', 'trousers': '#46557f'})              # you, in front of the window full of shops
K.figure(-21.4, 63.5, 148, z=T, pose='sells', top='coat', col='#c65a46', trousers='#5a5168', shoes='#6b4430', hair='bob', color='black', skin='tan', scarf='#f0e2c4', holds=[('bag', -1, dict(col='#ef7f3a', w=.18)), ('bag', 1, dict(col='#f4efe6'))]); K.figure(-20.3, 64.5, 322, z=T, pose='gives', top='parka', col='#4f8a9c', trousers='#4a5168', hair='curls', color='red', skin='fair', holds=[('parcel', 1, dict(size=(.34, .26, .16)))])      # and two who show each other what they have bought
K.save()
