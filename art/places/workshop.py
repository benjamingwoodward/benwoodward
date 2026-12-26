"""The workshop of the first island on its new spot, with its yard.

    python places/workshop.py [ground]          writes build/shed. ground: only build/plots/shed.json, before island.py
"""
import json, os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import numpy as np
from island import HERE, old, region
from pack import Pack, spin

def moved_plots(name, turn, by, about):
    """The pads and surfaces of a place of the first island, moved with it."""
    J = json.load(open(os.path.join(HERE, 'first', 'plots', name + '.json'))); R = spin(turn)
    for key in ('pads', 'surfaces'):
        for q in J.get(key, []):
            v = R @ (np.array([*q['at'], 0]) - np.array([*about[:2], 0])); q['at'] = [round(float(by[0] + v[0]), 3), round(float(by[1] + v[1]), 3)]
            if 'w' in q: q['rz'] = q.get('rz', 0) + turn
            if 'h' in q: q['h'] = round(q['h'] + by[2] - about[2], 3)
    os.makedirs(os.path.join(HERE, 'build', 'plots'), exist_ok=True); json.dump(J, open(os.path.join(HERE, 'build', 'plots', name + '.json'), 'w')); print('plots/' + name)

r, o = region('workshop'), old('shed'); turn, by, about = r.get('rz', 0) - o['rz'], (*r['at'], r['h']), (*o['at'], o['h'])
moved_plots('shed', turn, by, about)
if 'ground' not in sys.argv: Pack.read(os.path.join(HERE, 'first', 'build', 'shed')).move(turn, by, about).write('shed')
