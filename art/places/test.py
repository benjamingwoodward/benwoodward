import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0])
from parts import *; from island import ground
k = Kit('test')
def shore_house(x, y, w, d, h, col='falu', seed=0):
    with k.at(x, y, ground(x + 2, y) + .1, rz=-90):
        gable(k, w, d, h, 42, col, trim='white'); roof(k, w, d, h, 42, snow=.2, trim='white', seed=seed, bare=.05); double_door(k, 0, y=-d / 2 - .01); window(k, 0, h + .35, .6, .7, y=-d / 2, snow=True); icicles(k, w, (0, -d / 2 - .3, h + .2), seed=seed)
        for s in (1, -1):
            with k.at(rz=90 * s): window(k, 0, 1.0, .7, .8, y=-w / 2, snow=True)
        k.lamp(0, -d / 2 - .4, h, 6, p=.8); chimney(k, w * .2, d * .15, h + 1.0, 1.3, .45, snow=.1)
for i, (w, c) in enumerate(((3.6, 'falu'), (4.0, 'falu'), (3.4, 'ochre'), (3.9, 'falu2'), (3.6, 'falu'))): shore_house(-38, -14 + i * 4.7, w, 5, 2.6 + (i % 2) * .5, c, i)
with k.at(-33, -12, ground(-33, -12)): lamppost(k, snow=True)
with k.at(-33, 0, ground(-33, 0)): lamppost(k, snow=True); snow_heap(k, .9, (1.2, .3, 0)); parcel(k, at=(.8, -1, 0))
string_lights(k, (-35, -12, 5.4), (-31, -3, 5.6)); k.save()
