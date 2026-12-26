"""The horizon: the islets of the first island pushed outward so that they stand around the larger island, and a second, thinner circle of them behind.

    python places/far.py          reads first/build/isles, writes build/isles
"""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import numpy as np
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
from island import HERE
from pack import KEYS, LISTS, Pack
import copy

OLD = Pack.read(os.path.join(HERE, 'first', 'build', 'isles')); LINK = 9.
of, middle = OLD.bodies(OLD.data['static']['P']); D = np.hypot(middle[:, None, 0] - middle[None, :, 0], middle[:, None, 1] - middle[None, :, 1]); group = connected_components(coo_matrix(D < LINK), False)[1]; n = group.max() + 1
center = np.stack([np.bincount(group, middle[:, i], n) / np.bincount(group, minlength=n) for i in (0, 1)], 1); print(n, 'islets')

FACES = OLD.data['static']['P'].reshape(-1, 3, 3).mean(1)[:, :2]

def ring(out, turn, stretch=1., low=1.):
    """All islets, each moved `out` meters farther from the middle, after the whole circle was turned."""
    p = copy.deepcopy(OLD); r = np.hypot(*center.T); goal = center * ((r * stretch + out) / r)[:, None]; shift = goal - center; d = p.data['static']; d['P'] = d['P'].copy(); g = np.repeat(group[of], 3); d['P'][:, :2] += shift[g].astype('f4'); d['P'][:, 2] *= low
    nearest = lambda q: int(group[of[np.argmin(np.hypot(*(FACES - np.array(q[:2])).T))]])                 # the islet whose surface is closest, not whose middle is: trees on the tip of a long one stood in the sea
    for name, i in p.nodes.items():
        if name == 'static': continue
        s = shift[nearest(np.array(i['rest'])[:3, 3])]; i['at'] = [i['at'][0] + s[0], i['at'][1] + s[1], i['at'][2]]; m = np.array(i['rest'], float); m[:2, 3] += s; i['rest'] = m.tolist()
    for key in LISTS:
        for q in p.meta[key]:
            if q.get('node', 'static') == 'static': s = shift[nearest(q['at'])]; q['at'] = [q['at'][0] + float(s[0]), q['at'][1] + float(s[1]), q['at'][2] * low]
    return p.move(turn) if turn else p

one, two = ring(88, 0), ring(150, 143, 1.15)
for k in LISTS: two.meta[k] = [q for q in two.meta[k] if q.get('node', 'static') == 'static' and k == 'spots' and q['id'].startswith('tree_')]
two.nodes = {'static': two.nodes['static']}; two.data = {'static': two.data['static']}
P = one.data['static']['P']; print('from', np.hypot(P[:, 0], P[:, 1]).min(), 'to', np.hypot(P[:, 0], P[:, 1]).max()); one.join(two).write('isles')
