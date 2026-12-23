"""The workshop (ages 8 to 15). On the left a timber hall with a saw-tooth roof and wide open doors, on the right, over the beach,
the big robot arm on its deck. Between them the yard: an electric car on a chalk track, a seismometer, planes, a garden.

    python places/shed.py          writes build/shed.npz
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0])
from parts import *
from island import ground, road_at
import shed_house as house

k = Kit('shed')
HOME = (50.2, 3.0, 2.4); TURN = 26                                          # the middle of the workshop, and how far its front is turned toward the road

with k.at(*HOME, rz=TURN):
    house.hall(k); house.sign(k); house.leaf(k, -1, 167); house.leaf(k, 1, 160)
    house.cat_window(k); house.lean_to(k); house.gutter(k); house.rain_barrel(k); house.ladder(k, (-6.35, -1.7, 0), (-5.05, -1.7, 3.95)); house.stovepipe(k); house.antenna(k)
house.glass(k, HOME, TURN)
k.save()
