"""The bones of the island: granite cliffs, smooth shore rocks, boulders, the bed of the stream and the islets.

    python places/rock.py                 writes build/rock.npz
    python places/rock.py west south      only some parts, for a quick look
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0] + '/places')
from stone import *

FAST = '--fast' in sys.argv                            # coarser rock, to try things out
ONLY = [a for a in sys.argv[1:] if not a.startswith('--')]
k = Kit('rock')

def granite(P):
    """The color of bare rock: gray to rose in broad patches."""
    t = np.clip(.5 + .5 * waves(*P.T, 9, 1), 0, 1)[:, None]; return (lin('#aaa39d') * (1 - t) + lin('#c2a598') * t) * (1 + .10 * waves(*P.T, 3.1, 2) + .06 * waves(*P.T, .9, 3))[:, None]

def winter(x, y): return sample(WINTER, x, y)

def carve(name, masses, lo, hi, budget, h=.08, snow=0, **kw):
    """Make one part of the rock, and let up to `snow` triangles of snow settle on it."""
    if ONLY and name not in ONLY: return
    V, F = sculpt(masses, lo, hi, h * (1.6 if FAST else 1), budget, name=name, **kw); P = V[F].reshape(-1, 3); triangles(k, P, corner_normals(V, F), granite(P))
    if snow:
        W, T = settle(V, F, lo[:2], hi[:2], winter, budget=snow); print(f'{name}: {len(T)} triangles of snow')
        if len(T): P = W[T].reshape(-1, 3); triangles(k, P, corner_normals(W, T, 70), np.tile(lin('snow'), (len(P), 1)), 'snow')

def step(x, y, w, d, z0, z1, turn=0, seed=0, **kw):
    """One big step of a cliff: middle in plan, size across and into the hill, foot and top."""
    return Mass((x, y, z0 - .6), (d, w, z1 - z0 + .6), turn, seed=seed, **kw)

# ---------- the west face of the hill: the backdrop of the picture across the river ----------
def west():
    M = [Bedrock((-16.5, -21), (-3, 17), 1.5, .3, .3, 11),
         step(-10.0, 8.2, 6.6, 7.2, 6.5, 17.7, 0, 3, top=9, toward=60, lean=4, crack=(3.4, 3.2, 2.9)), step(-12.4, 13.0, 5.2, 5.6, 6.5, 12.4, 4, 4, top=8, toward=200), step(-6.2, 13.4, 5.6, 5.0, 8.0, 14.2, -6, 5, top=10, toward=110),
         step(-12.2, 1.6, 6.4, 4.4, 5.5, 14.7, 3, 6, top=6, toward=230, lean=3, crack=(3, 3.4, 2.6)), step(-13.2, -3.2, 8.6, 4.6, 5.0, 11.1, -3, 7, top=7, toward=215, lean=4), step(-11.4, -5.2, 7.6, 3.6, 8.0, 15.3, 2, 8, top=5, toward=200, lean=3, crack=(3, 3.2, 3)),
         step(-13.0, -10.6, 7.2, 5.4, 4.0, 9.7, 5, 9, top=8, toward=235), step(-10.6, -11.6, 6.0, 3.8, 7.0, 14.5, -4, 10, top=6, toward=210, lean=4), step(-8.4, -17.0, 6.4, 5.0, 5.0, 12.6, 6, 12, top=8, toward=250), step(-12.2, -17.2, 5.0, 4.6, 3.6, 7.4, -8, 13, top=9, toward=220)]
    carve('west', M, (-18, -22, 3), (-2, 18, 19), 26000, .075, snow=9000)
west()
k.save()
