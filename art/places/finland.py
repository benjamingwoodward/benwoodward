"""The Finnish block of the first island on this one: town, river, market, church, west bank, forest, sauna, bridge, and the rocks, woods and roadside things that stand among them.

    python places/finland.py          reads first/build, writes build/<the same names>
"""
import json, os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import numpy as np
import island
from island import BLOCK, BRIDGE, FOOTPRINT, HERE, ground
from pack import Pack

OLD = os.path.join(HERE, 'first', 'build'); TURN = BLOCK.get('turn', 0); AT = (*BLOCK['at'], 0)
def inside(x, y):
    """Is a point of the old island in the part that comes along?"""
    x, y = np.asarray(x, float), np.asarray(y, float); c = np.zeros(x.shape, bool); P = FOOTPRINT
    for (ax, ay), (bx, by) in zip(P, P[1:] + P[:1]): cross = ((ay > y) != (by > y)); c ^= cross & (x < (bx - ax) * (y - ay) / np.where(by == ay, 1e-9, by - ay) + ax)
    return c
def bring(name, cut=False):
    p = Pack.read(os.path.join(OLD, name))
    if cut: p.keep(inside)
    p.move(TURN, AT, (*BRIDGE, 0)); return p

def open_view(p, far=21.5):
    """No boulder of the shore between the cameras at the cabin and its door."""
    import sight; d = p.data['static']; of, middle = p.bodies(d['P']); T = d['P'].reshape(-1, 3, 3); out = sight.before('arctic.ring', T, of, len(middle), far) | (np.abs(middle[:, 0] + 4.75) < 10) & (np.abs(middle[:, 1] + 42.5) < 13.5)      # and none where the ground has become lower
    print(f'  {out.sum()} of {len(middle)} rocks out of the picture'); on = np.repeat(~out[of], 3); p.data['static'] = {k: v[on] for k, v in d.items()}; return p

if __name__ == '__main__':
    for n in ('town', 'river', 'market', 'church', 'west', 'forest', 'sauna', 'bridge'): bring(n).write(n)
    for n in ('rock', 'way', 'grove'):
        p = bring(n, True)
        for q in p.meta['spots']:                      # plants stand on the new ground
            if q['id'].startswith(('tree_', 'bush_', 'flowers')): q['at'][2] = round(ground(*q['at'][:2]), 3)
        if n == 'rock': open_view(p)
        p.write({'grove': 'north'}.get(n, n))
