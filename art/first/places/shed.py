"""The workshop (ages 8 to 15): a timber hall with a saw-tooth roof and wide open doors. Beside it, next to the road, the big robot arm.
In front of them an electric car on a chalk track and a garden, behind them a seismometer, and on the beach a ramp for planes.

Whoever drives past looks to the left, first from the south, then from the east. So everything that matters stands on that side.

    python places/shed.py          writes build/shed.npz
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0])
from parts import *
from island import ground, road_at
import shed_arm as arm, shed_bits as bits, shed_house as house, shed_inside as inside, shed_machines as machines, shed_yard as yard

k = Kit('shed')
HOME = (44.0, 2.5, 2.4); TURN = 28                                          # the middle of the workshop, and how far its front is turned toward the road
PAD, LIFT = (52.7, 3.45, 16), .30                                           # what the big arm stands on: middle, which way it faces, height
SIZE = 1.40; DRUM = .62; ARM = (*PAD[:2], ground(*PAD[:2]) + LIFT + DRUM)    # how much taller than the drawing the arm is, its cable drum, and where it stands
CRATE = arm.CRATE * SIZE; PALLET = .15; PILES = dict(pile_a=(-1.95, -2.75), pile_b=(1.15, -3.0))     # seen from the arm

def on(x, y, rz=0): return k.at(x, y, ground(x, y), rz=rz)

# the hall and what is in it
with k.at(*HOME, rz=TURN):
    house.hall(k); house.sign(k); house.leaf(k, -1, 167); house.leaf(k, 1, 160)
    house.cat_window(k); house.lean_to(k); house.gutter(k); house.rain_barrel(k); house.ladder(k, (-6.35, -1.7, 0), (-5.05, -1.7, 3.95)); house.stovepipe(k); house.antenna(k)
    inside.furnish(k)
    with k.at(3.24, -4.04, 0, rz=-20, rx=-9): yard.bicycle(k)               # leans against the right door
house.glass(k, HOME, TURN)

# the big arm: it has just picked up the first crate
with on(*PAD): yard.pad(k, 3.1, LIFT); yard.turntable(k, LIFT, 1.22, DRUM)
rest = (PAD[2] + arm.REST[0], *arm.REST[1:]); arm.big(k, ARM, SIZE, *rest)
with k.node('arm_base'): yard.big_gear(k, 1.04, 22, (0, 0, .01))
hx, hy, hz = arm.reach(ARM, SIZE, *rest); k.solid(hx, hy, 1.8, h=2.7, z=hz - CRATE / 2)                         # the car drives under the hand, but the camera behind the car keeps clear of it
stacks = {}
for name, (u, v) in PILES.items():
    a = math.radians(PAD[2]); x, y = PAD[0] + u * math.cos(a) - v * math.sin(a), PAD[1] + u * math.sin(a) + v * math.cos(a)
    with on(x, y, PAD[2]): yard.pallet(k); k.solid(0, 0, CRATE + .1, CRATE + .1, PALLET + CRATE); k.spot(name, 0, 0, PALLET); stacks[name] = k.point(0, 0, PALLET + CRATE / 2)
(ax, ay, az), (bx, by, bz) = stacks.values()
for i, (at, rz, paint) in enumerate(((arm.reach(ARM, SIZE, *rest), rest[0], '#ef5a24'), ((ax, ay, az), 20, '#1f7a78'), ((bx, by, bz), 6, '#edbd35'), ((bx + .03, by, bz + CRATE), 19, '#2f78c4'))):
    with k.node(f'crate{i + 1}', at, (0, 0, rz)): yard.crate(k, CRATE, i + 1, paint)
with on(*PAD):
    with k.at(-2.88, -1.49, rz=-31): yard.controls(k)
    with k.at(-1.05, -2.05, .03, rz=70): inside.lost_spanner(k)
    for x, y, aim in ((2.25, -.7, -60), (-1.9, 1.5, 130)): yard.floodlight(k, (x, y, 0), aim); k.lamp(x * .8, y * .8 - .4, 1.4, 7, 'lamp', .8, .1, .4)
with k.at(51.6, -4.3, ground(51.6, -4.3) + 1.45, rz=32, k=1.25): yard.warning(k)                  # in the yard before the arm: from the ring it is whole in every window, clear of the words and the crates

# the other machines
with on(53.4, 7.9, 26): machines.seismometer(k)
for x, y, *way in ((56.5, 2.2, (56.2, 3.6), (55.8, 6.0)), (56.4, 5.2, (56.1, 6.0), (55.9, 7.0)), (55.4, 10.6, (55.2, 10.0), (55.4, 9.2))): machines.feeler(k, x, y, ground(x, y), [(u, v, ground(u, v) + .02) for u, v in way] + [(55.0, 7.9, ground(55.0, 7.9) + .10)])
with on(51.5, -10.6, -20): yard.track(k)
with on(51.4, -10.7, 70): machines.ecar(k, 1.35, -14, -48)
with on(47.6, -9.3, 60): yard.charger(k)
with on(66.6, -4.2, 82): machines.ramp(k)
with on(42.9, -5.6, 30): yard.bench(k)
with k.at(42.9, -5.6, ground(42.9, -5.6) + .84, rz=30): machines.tunnel(k)
with on(66.8, 3.2, -30): machines.mast(k)
machines.plane(k, (54.0, 4.0, 12.0), (4, -16, 20))      # from here its circle keeps clear of the trees on the hill and 7 m away from the camera on the road

# a photo of the real thing next to each of them. The one of the arm hangs on the right door
for id, x, y, rz, w, h, col in (('seis', 54.3, 11.3, 34, 1.1, 1.07, '#24467a'), ('ecar', 48.4, -12.7, 16, 1.1, 1.1, '#1f7a78')):
    with on(x, y, rz): yard.easel(k, id, w, h, col)

# garden, hens, lights, odds and ends
yard.garden(k, 47.2, -15.9, 8, -40)
yard.hen(k, 'hen1', (50.2, -4.4, ground(50.2, -4.4)), 120, '#fbf3e4'); yard.hen(k, 'hen2', (51.1, -5.2, ground(51.1, -5.2)), -150, '#b5602f')
with k.at(*HOME, rz=TURN): yard.oil_drum(k, (5.30, -1.75, 0), '#2f78c4', '#f3eee3'); yard.oil_drum(k, (5.45, -1.05, 0), '#e0301e', '#f3eee3', 40); left, right = k.point(-4.9, -3.4, 3.35), k.point(4.85, 3.1, 5.1)
near, west, east = yard.pole(k, 44.6, -9.4, 3.9), yard.pole(k, 51.2, 11.0, 6.9), yard.pole(k, 65.0, 16.0, 7.4)
# the last string spans the road like a gate. Its poles stand so far apart that neither is ever in front of the shop behind it, or of the camera when the car stops at the shop
yard.garland(k, near, left, .45, 9, (3,)); yard.garland(k, right, west, .35, 7, (3,)); yard.garland(k, west, east, .6, 16, (5, 11))

# loose things and plants that others draw
for i in range(6): row = (0, 0, 0, 1, 1, 2)[i]; x, y = 64.0 + ((0, 1, 2, 0, 1, 0)[i] + row / 2 - 1) * .68, -16.0; k.spot('prop_crate', x, y, ground(64, -16) + row * .61, 4 * i)
k.spot('prop_crate', 64.2, -1.0, ground(64.2, -1.0), 50)
for x, y in ((55.3, -9.9), (54.9, -8.4)): k.spot('prop_cone', x, y, ground(x, y))
for x, y in ((41.6, -11.4), (41.0, 9.6)): k.spot('tree_oak', x, y, ground(x, y))
for x, y in ((47.6, 11.6), (40.2, -14.8)): k.spot('tree_birch', x, y, ground(x, y))
for x, y in ((41.2, -3.4), (46.6, -11.9), (53.5, 14.4), (50.6, -16.4), (53.4, -16.8), (45.4, -7.6), (64.1, 1.0), (63.9, 3.4), (56.0, -7.2), (65.8, -13.0)): k.spot('flowers', x, y, ground(x, y))
# take away what nobody sees: from the road, and from an arc in front of the doors into the hall
with k.at(*HOME, rz=TURN): eyes = [k.point(r * math.sin(math.radians(a)), -r * math.cos(math.radians(a)) - 2, h) for r, h in ((5, 1.6), (9, 3.6), (15, 5.5)) for a in range(-48, 49, 12)]
for s in range(48, 108, 4): x, y, z, _ = road_at(s, 4.4); eyes.append((x, y, z + 3.7))
bits.peel_seen(k, ground, eyes)
k.save()
