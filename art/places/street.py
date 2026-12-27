"""Small things of the street in Texas: those that come in numbers, and those that the car can knock over. src/world/places/texas.js sets them, and moves them.

    python places/street.py    writes build/street
"""
import math, os, random, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from kit import *

k = Kit('street', alone=True, later=True)
def bx(w, d, h, at=(0, 0, 0), col='cream', rot=(0, 0, 0), b=0, **kw): k.box(w, d, h, at, rot, col, b=b, seg=1, **kw)
bow = lambda r, a, b, n=9: [(0, -r * math.cos(math.radians(a + (b - a) * i / n)), r * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + 1)]

with k.node('mailbox'):                                        # its door looks to the road. It stands in the ground at the origin, and tips over around it
    bx(.11, .11, 1.02, col='pine'); bx(.3, .09, .09, (0, -.12, .84), 'pine', rot=(0, 0, 90))
    k.slab([(-.15, 0), (.15, 0), (.15, .17)] + [(.15 * math.cos(a), .17 + .15 * math.sin(a)) for a in (i * math.pi / 7 for i in range(1, 7))] + [(-.15, .17)], .56, at=(0, 0, 1.02), col='graph', b=0, m='metal')
    k.slab([(-.12, 0), (.12, 0), (.12, .16)] + [(.12 * math.cos(a), .16 + .12 * math.sin(a)) for a in (i * math.pi / 6 for i in range(1, 6))] + [(-.12, .16)], .03, at=(0, -.29, 1.04), col='silver', b=0)
with k.node('flag'): bx(.03, .05, .34, col='falu'); bx(.03, .2, .15, (0, .08, .2), 'falu')          # up: there is something in it
with k.node('rings'): [k.tube(bow(1.0 + i * .75, 14 + i * 3, 88 - i * 3), .11, col='paper', n=4, round=False, glow=1, m='led') for i in range(3)]          # the marks of a phone that rings, seen from both ends of the street
with k.node('sold'):                                           # booked
    for s in (1, -1): bx(.06, .06, .95, (s * .5, 0, -.4), 'graph')
    bx(1.56, .07, 1.06, (0, 0, .5), 'paper'); bx(1.56, .1, .25, (0, 0, 1.31), 'falu')
    for a in (0, 180):
        with k.at(rz=a): bx(.16, .06, .38, (-.25, -.05, .9), 'teal', rot=(0, -45, 0), mid=True); bx(.16, .06, .78, (.12, -.05, 1.0), 'teal', rot=(0, 40, 0), mid=True)
with k.node('no'):                                             # the house where one should not even try
    for s in (1, -1): bx(.07, .07, .9, (s * .6, 0, 0), 'pine')
    bx(1.62, .07, .84, (0, 0, .6), 'paper'); [bx(1.62, .1, .06, (0, 0, z), 'graph') for z in (.58, 1.4)]
    for a in (0, 180):
        with k.at(rz=a): k.text('NO', .34, .02, (0, -.05, 1.2), col='char', font='bold'); k.text('SOLICITING', .31, .02, (0, -.05, .84), col='falu', font='cond')
with k.node('bar'): bx(.19, .05, 1, (0, 0, -.5), 'orange', glow=.7, m='led')                      # one line of a voice, a meter high
with k.node('spark'): k.ball(.15, col='candle', n=2, glow=1, m='led')
with k.node('weed'):                                           # a tumbleweed: dry twigs around nothing
    r = random.Random(7)
    for i in range(13):
        R = r.uniform(.30, .52); n = 9
        with k.at(0, 0, 0, r.uniform(0, 180), r.uniform(0, 180), r.uniform(0, 180)): k.tube([(R * math.cos(j * math.tau / n) * r.uniform(.8, 1.1), R * math.sin(j * math.tau / n) * r.uniform(.8, 1.1), r.uniform(-.14, .14)) for j in range(n)], .028, col=('#a98a55', '#8f7347', '#c4a56b')[i % 3], n=3, round=False, closed=True)

if __name__ == '__main__': k.save()
