"""The first shop at fifteen as the marketplace shows it: the house without its yard, the frame under the ridge, the straight red slide. The same house stands again in the city, finished: the first dollar hangs in its frame."""
import math, json
import numpy as np
RED = '#d8321f'
def first_shop(K, sx, sy, z, sturn):
    """sx, sy, sturn: origin and turn of its yard. z: height of the yard."""
    old = {k: list(K.meta.get(k, [])) for k in ('panels', 'solids', 'spots', 'lamps', 'windows', 'floors', 'acts')}; nodes = set(K.nodes)
    K.bring('shop', at=(sx, sy), h=z, turn=sturn - 37, skip=('drone', 'rotor', 'slider', 'rider', 'cat', 'printer', 'bell'))
    a = math.radians(sturn); c, s = math.cos(a), math.sin(a)
    def yard(p): d = np.asarray(p, 'f8')[..., :2] - (sx, sy); return d[..., 0] * c + d[..., 1] * s, -d[..., 0] * s + d[..., 1] * c
    def house(p):
        x, y = yard(p); h = np.asarray(p, 'f8')[..., 2] - z; body = (x > -.35) & (x < 6.15) & (y > -.12) & (y < 6.4); awn = (x > .15) & (x < 3.8) & (y > -.95) & (y <= -.12) & (h > 1.95) & (h < 3.3)
        return (body & ~((x > 3.3) & (y < .36) & (h > 1.5) & (h < 3.9)) & ~((x > 5.72) & (h < 3.0))) | awn
    st = K.nodes['static']; keep = np.repeat(house(st.P[-1].reshape(-1, 3, 3).mean(1)), 3)
    for key in ('P', 'N', 'C', 'gloss', 'glow', 'mat', 'small'): getattr(st, key)[-1] = getattr(st, key)[-1][keep]
    for n in [n for n in K.nodes if n not in nodes]: del K.nodes[n]
    for k in ('lamps', 'windows', 'floors'): K.meta[k] = old[k] + [l for l in K.meta.get(k, [])[len(old[k]):] if l.get('node', 'static') == 'static' and (house(np.array(l['at'])) or (k == 'lamps' and -.8 < yard(l['at'])[1] < 6.6 and yard(l['at'])[0] < 6))]
    for k in ('panels', 'solids'): K.meta[k] = old[k]
    K.meta['spots'] = old['spots'] + [q for q in K.meta.get('spots', [])[len(old['spots']):] if q['id'].startswith('smoke')]; K.meta['acts'] = [q for q in K.meta.get('acts', []) if q in old['acts'] or q['node'] in K.nodes]
    with K.at(sx, sy, z, rz=sturn):
        K.solid(2.9, 3.0, 5.6, 5.4)
        K.box(1.74, .1, .86, at=(2.9, .30, 4.56), col='char', b=0); K.box(1.5, .06, .64, at=(2.9, .22, 4.67), col='#f7edc9', b=0, glow=.35, m='led'); K.text('$1', .5, .05, (2.9, .17, 4.99), col='#256b40', font='wide'); K.lamp(2.9, -.62, 5.1, r=4, p=.7)
        # the slide: from the door in the gable toward the road
        top, foot = np.array((4.004, .364, 3.12)), np.array((7.12, -4.24, .42)); run = math.hypot(*(foot - top)[:2]); drop = top[2] - foot[2]; long = math.hypot(run, drop); head = math.degrees(math.atan2(foot[1] - top[1], foot[0] - top[0])) + 90
        with K.at(*top, rz=head):
            K.box(1.3, 1.1, .12, at=(0, .5, -.12), col=RED, b=0)
            with K.at(rx=math.degrees(math.atan2(drop, run))):
                K.box(1.3, long, .12, at=(0, -long / 2, -.12), col=RED, gloss=.4, b=0)
                for q in (-1, 1): K.box(.1, long + .1, .34, at=(q * .68, -long / 2, -.14), col='#f4e3c4', gloss=.3, b=0)
            K.box(1.3, .9, .12, at=(0, -run - .4, -drop - .12), col=RED, b=0)
            for q in (-1, 1): K.box(.1, .9, .3, at=(q * .68, -run - .4, -drop - .14), col='#f4e3c4', b=0)
            for t in (.36, .78):
                for q in (-1, 1): K.box(.1, .1, drop * (1 - t) + .3, at=(q * .6, -run * t, -drop - .42), col='white', b=0)
            with K.at(0, -run - .35, -drop, rz=8): K.box(.98, .9, .86, col='#fffdf8', b=.03, seg=1); K.box(.16, .92, .88, at=(0, 0, -.005), col='orange', b=0)       # one white parcel, like the first
