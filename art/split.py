"""Turns finished packs into what the browser downloads.

    python split.py            after bake.py and ground.py, for everything; takes a few seconds
    python split.py river      only this place (the others stay as they are)

A pack from bake.py holds a whole place in one file. The first picture needs only the big shapes, so every place becomes
two files: the big shapes, and the small detail that the browser fetches later and draws only near the camera.
Large nodes are cut into pieces of about 14 m, so that the browser can leave out what is out of sight.

A file is a table with one row per corner, written column by column. Neighbors are alike, so every number is stored as the
difference from the one before it, which gzip squeezes well. Positions come in steps of 2 mm and baked light in 64 steps:
the eye cannot tell, and the files get a third smaller.

Writes into build/world: places.json, places/<name>.big.bin, places/<name>.fine.bin and land.bin.
"""
import hashlib, gzip, json, os, sys, zlib
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); BUILD = os.path.join(HERE, 'build'); WEB = os.environ.get('WEB') or os.path.join(HERE, 'build', 'world')
STEP, CLOSE_STEP = .002, .0005                          # positions are multiples of this, in meters. The second is for the car, which is seen from very close
LIGHT = 63                                              # steps of baked light
REACH, FULL = 14., 30000                                # a piece is not larger than this many meters or triangles
WIDE, FEW = 130., 6000                                  # unless it has only a few triangles, like the rocks along the road: every piece costs a call to the graphics card


# ---------- reading a pack ----------
def unzig(v): return (v >> 1) ^ -(v & 1)

def read(u, n):
    """One node of a pack: positions in meters, 18 bytes per corner (see bake.py), triangles, and which of them are small."""
    nv, ni, off = n['nv'], n['ni'], n['off']; table = lambda at, k, rows: u[at:at + k * rows].reshape(rows, k).astype(np.int64)
    p = np.cumsum(unzig(table(off, nv, 3) | table(off + nv * 3, nv, 3) << 8), 1) & 65535
    x = np.cumsum(table(off + nv * 6, nv, 18), 1) & 255
    i = table(off + nv * 24, ni, 3); i = np.cumsum(unzig(i[0] | i[1] << 8 | i[2] << 16))
    return np.array(n['lo']) + p.T / 65535 * np.array(n['span']), x.T, i.reshape(-1, 3), np.arange(ni // 3) >= n['far'] // 3


# ---------- cutting ----------
def middles(P, T, most):
    """The point by which each triangle is sorted into a piece: the middle of the body that it belongs to, so that no roof or wall is torn in two. Only bodies larger than `most` are cut, by their triangles."""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    _, at = np.unique(np.round(P / STEP).astype(np.int64), axis=0, return_inverse=True); C = at.ravel()[T]; n = C.max() + 1
    body = connected_components(coo_matrix((np.ones(len(C) * 2), (np.r_[C[:, 0], C[:, 1]], np.r_[C[:, 1], C[:, 2]])), (n, n)), False)[1][C[:, 0]]; q = P[T].reshape(len(T), 9); m = body.max() + 1
    lo, hi = np.full((m, 3), 1e9), np.full((m, 3), -1e9)
    for k in range(3): np.minimum.at(lo, body, P[T[:, k]]); np.maximum.at(hi, body, P[T[:, k]])
    whole = (hi - lo).max(1) <= most; return np.where(whole[body][:, None], (lo + hi)[body] / 2, P[T].mean(1))

def pieces(center, reach):
    """Cut a cloud of triangles in two until every part is small enough. Returns lists of triangle numbers, in their old order."""
    todo, done = [np.arange(len(center))], []
    while todo:
        t = todo.pop(); c = center[t]; size = c.max(0) - c.min(0); k = int(np.argmax(size))
        if len(t) <= FULL and size[k] <= (reach if len(t) > FEW else max(reach, WIDE)): done.append(t); continue
        left = c[:, k] < (np.median(c[:, k]) if len(t) > FULL else (c[:, k].min() + c[:, k].max()) / 2)       # by number, or by size
        if left.all() or not left.any(): done.append(t); continue
        todo += [t[~left], t[left]]
    return done


# ---------- writing ----------
def zig(a): return np.where(a < 0, -2 * a - 1, 2 * a)
def split_bytes(a, count): return [((a >> 8 * k) & 255).astype(np.uint8).tobytes() for k in range(count)]
def differences(a): return np.diff(a, prepend=0)

def columns(P, X, F, step):
    """One piece as columns of bytes (21 for the corners, 3 for the triangles), and its entry in places.json."""
    corners, first = np.unique(F.ravel(), return_index=True); used = corners[np.argsort(first)]; new = np.empty(len(P), np.int64); new[used] = np.arange(len(used)); P, X, F = P[used], X[used], new[F]
    lo = np.floor(P.min(0) / step) * step; q = np.round((P - lo) / step).astype(np.int64); assert q.max() < 65536, 'a piece is too large for its step'
    out = [b for k in range(3) for b in split_bytes(zig(((differences(q[:, k]) + 32768) & 65535) - 32768), 2)]
    out += [b for k in range(9) for b in split_bytes(differences(X[:, k]), 1)]                           # gloss, glow, normal, material, color
    for k in (10, 14):                                  # light from the sky and from lamps: green, then how red and blue differ from it
        c = np.round(X[:, k:k + 3] / 255 * LIGHT).astype(np.int64); out += split_bytes(differences(c[:, 1]), 1) + split_bytes(c[:, 0] - c[:, 1], 1) + split_bytes(c[:, 2] - c[:, 1], 1)
    r = lambda v: [round(float(a), 4) for a in v]; return out + split_bytes(zig(differences(F.ravel())), 3), dict(nv=len(P), ni=F.size, lo=r(lo), hi=r(P.max(0))), used

def write(name, data):
    """The old file stays until the new one is complete, because somebody may read it at any moment."""
    f = os.path.join(WEB, name); os.makedirs(os.path.dirname(f), exist_ok=True)
    with open(f + '.new', 'wb') as new: new.write(data)
    os.replace(f + '.new', f)

def save(name, cols):
    """Gzip with a fresh start for every column, because each has its own statistics."""
    z = zlib.compressobj(9, zlib.DEFLATED, 31, 9); data = b''.join(part for c in cols for part in (z.compress(c), z.flush(zlib.Z_BLOCK))) + z.flush(); write(name, data)
    return dict(file=f'{name}?{hashlib.sha256(data).hexdigest()[:8]}', bytes=len(data))                 # a changed file gets a new address, so browsers may keep the old one forever

def alone(name):
    """Is this something that is moved or repeated (the car, animals, parcels), and not a place on the island?"""
    f = os.path.join(BUILD, name + '.json'); return os.path.exists(f) and bool(json.load(open(f)).get('alone'))

def later(name):
    """Does the page load this only when something asks for it?"""
    f = os.path.join(BUILD, name + '.json'); return os.path.exists(f) and bool(json.load(open(f)).get('later'))

def place(name, step=None):
    J = json.load(open(os.path.join(WEB, 'models', name + '.json'))); u = np.frombuffer(gzip.decompress(open(os.path.join(WEB, 'models', name + '.bin'), 'rb').read()), np.uint8)
    step = step or (CLOSE_STEP if name == 'defender' else STEP); nodes = {}; found = dict(big=[], fine=[])
    f = os.path.join(WEB, 'models', name + '.sw.npz'); S = dict(np.load(f)) if os.path.exists(f) else {}; can = {}
    def share(id, part, k, used):                       # the light that can go out (see shares in bake.py), with the numbers that the corners have in this piece. For state.py
        if not len(S.get(id + '|at', ())): return
        new = np.full(max(used.max(), S[id + '|at'].max()) + 1, -1, np.int64); new[used] = np.arange(len(used)); a, b = new[S[id + '|at']], new[S[id + '|row']]
        if (a >= 0).any(): can.update({f'{part}|{k}|at': a[a >= 0], f'{part}|{k}|base': S[id + '|base'][a >= 0], f'{part}|{k}|row': b[b >= 0], f'{part}|{k}|grp': S[id + '|grp'][b >= 0], f'{part}|{k}|rgb': S[id + '|rgb'][b >= 0]})
    for id, n in J['nodes'].items():
        nodes[id] = {k: n[k] for k in ('at', 'rot', 'parent')}
        if not n.get('nv'): continue
        P, X, F, small = read(u, n)
        if alone(name) and name != 'defender': small[:] = False                                          # small things are always seen from close by
        for part, on in (('big', ~small), ('fine', small)):
            if not on.any(): continue
            T = F[on]; nodes[id][part] = []; whole = id != 'static' or alone(name)                        # what moves stays in one piece
            for t in pieces(P[T].mean(1) if whole else middles(P, T, REACH), 1e9 if whole else REACH): cols, head, used = columns(P, X, T[t], step); share(id, part, len(found[part]), used); nodes[id][part].append(len(found[part])); found[part].append((cols, head))
    out = dict(step=step, nodes=nodes, **(dict(alone=True) if alone(name) else {}), **(dict(later=True) if later(name) else {}))
    for part, list_ in found.items():
        if list_: out[part] = dict(save(f'places/{name}.{part}.bin', [b''.join(c) for c in zip(*(cols for cols, _ in list_))]), pieces=[head for _, head in list_])
    os.makedirs(os.path.join(WEB, 'places'), exist_ok=True); np.savez(os.path.join(WEB, 'places', name + '.sw.npz'), groups=S.get('groups', np.array([], str)), **can)
    say = lambda part: f"{part} {sum(p['ni'] for p in out[part]['pieces']) // 3:7d} triangles in {len(out[part]['pieces']):2d} pieces, {out[part]['bytes'] // 1024:4d} KB" if part in out else f'no {part}'
    print(f"{name:10s} {say('big')}   {say('fine')}"); return dict(out, **{k: J[k] for k in ('windows', 'lamps', 'panels', 'solids', 'spots', 'floors')}, **(dict(acts=J['acts']) if J.get('acts') else {}))

def curve(x, y, bits=10):
    """Numbers along a Hilbert curve: neighbors on the ground become neighbors in the file."""
    x, y, d, s = x.copy(), y.copy(), np.zeros(len(x), np.int64), 1 << bits - 1
    while s:
        rx, ry = (x & s) > 0, (y & s) > 0; d += s * s * ((3 * rx) ^ ry); turn = ~ry; back = turn & rx
        x[back], y[back] = 2 * s - 1 - x[back], 2 * s - 1 - y[back]; x[turn], y[turn] = y[turn], x[turn].copy(); x &= s - 1; y &= s - 1; s >>= 1
    return d

def land():
    """The ground mesh in a better order, and the height map as differences from what its neighbors suggest."""
    J = json.load(open(os.path.join(WEB, 'island.json'))); nv, nt, n = J['verts'], J['tris'], J['n']; load = lambda f: gzip.decompress(open(os.path.join(WEB, f), 'rb').read()); raw = load('ground.bin')
    lo, hi = (np.array(v) for v in J['box']); V = lo + np.frombuffer(raw, '<u2', nv * 4).reshape(-1, 4)[:, :3] / 65535 * (hi - lo); F = np.frombuffer(raw, '<u4', nt * 3, nv * 8).reshape(-1, 3).astype(np.int64)
    c = ((V[F].mean(1)[:, :2] / J['size'] + .5) * 1023).astype(np.int64); F = F[np.argsort(curve(c[:, 0], c[:, 1]), kind='stable')]
    _, first = np.unique(F.ravel(), return_index=True); used = F.ravel()[np.sort(first)]; new = np.empty(nv, np.int64); new[used] = np.arange(len(used)); F = new[F]
    r = F.argmin(1); F = np.stack([F[np.arange(nt), (r + k) % 3] for k in range(3)], 1); step = np.array([.01, .01, .004]); q = np.round((V[used] - lo) / step).astype(np.int64)
    cols = [b for k in range(3) for b in split_bytes(zig(differences(q[:, k])), 2)] + split_bytes(zig(differences(F.ravel())), 3)
    h = np.cumsum(np.frombuffer(load('height.bin'), '<u2').reshape(n, n).astype(np.int64), 1) & 65535; h >>= 1                    # 15 bits, and the lowest one says whether something covers the ground there, see ground() in bake.py. That leaves steps of 4 mm
    cover = os.path.join(BUILD, 'covered.npz'); h &= ~1; h |= np.load(cover)['covered'] if os.path.exists(cover) else False
    d = h.copy(); d[:, 1:] -= h[:, :-1]; e = d.copy(); e[1:] -= d[:-1]; cols += split_bytes(zig(e).ravel(), 2)
    f = save('land.bin', cols); print(f"land       {nt} triangles and {n} x {n} heights, {f['bytes'] // 1024} KB"); return dict(f, verts=len(used), lo=[round(float(v), 4) for v in lo], step=step.tolist())


def attempt(name):
    """A broken pack must not stop the others: the island also runs without it."""
    try: return place(name)
    except AssertionError: pass                                                                          # something longer than 131 m, for example the road to the next island: coarser steps carry it
    try: return place(name, STEP * 8)
    except Exception as problem: print(f'{name:10s} LEFT OUT, it cannot be read: {problem!r}')

def finished():
    """The places that are in places.json now."""
    f = os.path.join(WEB, 'places.json'); return json.load(open(f))['places'] if os.path.exists(f) else {}

def main(names):
    """names: the places to do again, all of them if the list is empty."""
    have = sorted(f[:-5] for f in os.listdir(os.path.join(WEB, 'models')) if f.endswith('.json')); old = finished()
    new = {n: attempt(n) for n in have if not names or n in names or n not in old}; ground = land()
    places = {**finished(), **new}; places = {n: places[n] for n in have if places.get(n)}               # read again, because somebody else may have finished a place in the meantime
    index = json.dumps(dict(land=ground, places=places), separators=(',', ':')).encode(); write('places.json', index)
    total = lambda part: sum(p[part]['bytes'] for p in places.values() if part in p) // 1024
    print(f"places.json {len(index) // 1024} KB, big shapes {total('big')} KB, fine detail {total('fine')} KB")


if __name__ == '__main__': main(sys.argv[1:])
