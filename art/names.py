"""Prints the packs that stand on the island and are baked with it.

    python names.py               all of them         python names.py --missing      only those that are not baked, or not since they have changed
    python names.py --alone       the others: the car, animals, parcels and toys"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(HERE, 'build'); WEB = os.path.join(os.environ.get('WEB') or os.path.join(HERE, 'build', 'world'), 'models')
all_ = sorted(f[:-5] for f in os.listdir(B) if f.endswith('.json') and os.path.exists(os.path.join(B, f[:-5] + '.npz')) and bool(json.load(open(os.path.join(B, f))).get('alone')) == ('--alone' in sys.argv))
print(' '.join(n for n in all_ if '--missing' not in sys.argv or not os.path.exists(os.path.join(WEB, n + '.json')) or os.path.getmtime(os.path.join(B, n + '.npz')) > os.path.getmtime(os.path.join(WEB, n + '.json'))))
