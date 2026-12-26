"""The Defender in one piece, to judge sizes in the quick pictures of look.py."""
import json, os, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); B, OUT = os.path.join(HERE, '..', '..', 'first', 'build') + '/', os.path.join(HERE, '..', 'build'); J, A = json.load(open(B + 'defender.json')), np.load(B + 'defender.npz'); spots = {s['id']: s['at'] for s in J['spots']}; nodes, arrays = {}, {}
def put(name, src, m): nodes[name] = dict(at=[0, 0, 0], rot=[0, 0, 0], parent=None, rest=m.tolist()); arrays.update({f'{name}/{k}': A[f'{src}/{k}'] for k in ('P', 'N', 'C', 'gloss', 'glow', 'mat', 'small')})
for n in ('static', 'tailgate', 'spare'): put(n, n, np.array(J['nodes'][n]['rest'], float))
for w in ('fr', 'fl', 'rr', 'rl'): m = np.eye(4); m[:3, 3] = spots['wheel_' + w]; m[0, 0] = 1 if w.endswith('r') else -1; put('wheel_' + w, 'wheel', m)
for k in list(arrays):
    if k.endswith('/small'): arrays[k] = arrays[k] * 0
np.savez(os.path.join(OUT, 'car.npz'), **arrays); json.dump(dict(nodes=nodes, alone=True, lamps=[], windows=[], panels=[], solids=[], spots=[], floors=[]), open(os.path.join(OUT, 'car.json'), 'w'))
