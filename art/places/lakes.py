"""The surfaces of the lakes. The engine only knows one level of water, the sea, so a lake above it is a sheet of painted water or ice for now.

    python places/lakes.py          writes build/lakes
"""
import math, os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import numpy as np
from island import LAKES, noise
from pack import Pack

lin = lambda c: np.array([((int(c[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (1, 3, 5)])
p = Pack()
for w in LAKES:
    a = math.radians(w.get('rz', 0)); n = 48; t = np.arange(n) * 2 * np.pi / n; rings = (0, .3, .55, .78, .95, 1.22); V = [np.zeros((1, 2))]
    for r in rings[1:]: grow = r + (0 if r < 1 else 0) ; V.append(np.stack([np.cos(t) * w['rx'] * grow, np.sin(t) * w['ry'] * grow], 1))
    V = np.concatenate(V); F = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]
    for k in range(len(rings) - 2): o, q = 1 + k * n, 1 + (k + 1) * n; F += [f for i in range(n) for f in ((o + i, q + i, q + (i + 1) % n), (o + i, q + (i + 1) % n, o + (i + 1) % n))]
    R = np.r_[0, np.repeat(rings[1:], n)]; frozen = w.get('frozen'); deep, mid, pale = (map(lin, ('#9fc4dc', '#bfd9ea', '#e6f0f8')) if frozen else map(lin, ('#1f6f8c', '#3f9fb0', '#a7dcd2')))
    k = noise(V[:, 0] + w['at'][0], V[:, 1] + w['at'][1], 5, 9)[:, None] * .35; s = np.clip(R[:, None] + k, 0, 1.1); C = np.where(s < .7, deep + (mid - deep) * (s / .7), mid + (pale - mid) * ((s - .7) / .4)); C = np.clip(C, 0, 1)
    X = np.stack([w['at'][0] + V[:, 0] * math.cos(a) - V[:, 1] * math.sin(a), w['at'][1] + V[:, 0] * math.sin(a) + V[:, 1] * math.cos(a), np.full(len(V), w['h'])], 1); F = np.array(F).ravel(); p.add(X[F], np.tile((0, 0, 1.), (len(F), 1)), C[F], 14, gloss=.45 if frozen else .8)
p.write('lakes')
