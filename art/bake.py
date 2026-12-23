"""Works out how light falls on everything and packs it for the browser.

    python bake.py porvoo shed          bake some places (the rest of the island still casts its shade on them)
    python bake.py ground               bake the ground
    python bake.py all                  everything
    options: --rays 128 (more is smoother), --ground 1024 (texels across the ground)

Two things are baked at every corner: how much open sky it sees, tinted by what stands around it,
and how much light the lamps and windows throw on it. The sun moves, so the browser adds it live.
"""
import gzip, json, os, sys, time
from multiprocessing import get_context
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); BUILD = os.path.join(HERE, 'build'); WEB = os.path.join(HERE, '..', 'public', 'world')
REACH = 6.                                             # things farther away than this no longer shade a corner
LAMP_MAX = 6.                                          # the brightest lamp light that can be stored
_g = {}


def packs(): return sorted(f[:-4] for f in os.listdir(BUILD) if f.endswith('.npz') and f not in ('island.npz', 'ground-mesh.npz', 'test.npz') and os.path.exists(os.path.join(BUILD, f[:-4] + '.json')))
def load(name): return dict(np.load(os.path.join(BUILD, name + '.npz'))), json.load(open(os.path.join(BUILD, name + '.json')))
def srgb(a): a = np.clip(a, 0, 1); return np.where(a <= .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)
def lin(a): a = np.asarray(a, float); return np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)

def world(alone=None):
    """Every triangle on the island, what color it is, and every light. alone: only this one thing, on a plain floor."""
    T, C, lights = [], [], []
    for name in [alone] if alone else packs():
        A, J = load(name)
        if J.get('alone') and not alone: continue
        for node, info in J['nodes'].items():
            if node + '/P' not in A or node.startswith('clear'): continue      # see-through glass throws no shade
            M = np.array(info['rest']); T.append((A[node + '/P'] @ M[:3, :3].T + M[:3, 3]).reshape(-1, 3, 3)); C.append(A[node + '/C'].reshape(-1, 3, 3).mean(1))
        rest = lambda q: np.array(J['nodes'].get(q['node'], dict(rest=np.eye(4)))['rest'])
        for l in J['lamps']:
            if l['p'] > 0: M = rest(l); lights.append((M[:3, :3] @ l['at'] + M[:3, 3], np.array(l['c']) * l['p'] * 2.1, l['r'], np.array([0, 0, -1.]) if l.get('down') else np.zeros(3), max(l.get('size', .1), .06)))
        for w in J['windows']:
            if w['spill'] <= 0 or w['room'] == 'dark': continue
            M = rest(w); n = M[:3, :3] @ np.cross(w['r'], w['u']); lights.append((M[:3, :3] @ w['at'] + M[:3, 3] + n * .10, np.array([1., .56, .24]) * w['spill'] * min(w['w'] * w['h'], 3) * 1.15 * (.4 + .6 * w['lit']), 5.5, n, .25))
    if alone: q = np.array([[-15, -15, 0], [15, -15, 0], [15, 15, 0], [-15, 15, 0]], 'f4'); T.append(q[[0, 1, 2, 0, 2, 3]].reshape(-1, 3, 3)); C.append(np.full((2, 3), .30)); return np.concatenate(T).astype('f4'), np.clip(np.concatenate(C), 0, 1).astype('f4'), lights
    ground = np.load(os.path.join(BUILD, 'ground-mesh.npz')); V, F = ground['V'], ground['T']; t = V[F]; T.append(t); from PIL import Image
    im = lin(np.asarray(Image.open(os.path.join(WEB, 'ground-color.webp')).convert('RGB'))[::-1] / 255.); c = t.mean(1); s = im.shape[0]; uv = np.clip(((c[:, :2] + 80) / 160 * s).astype(int), 0, s - 1); C.append(im[uv[:, 1], uv[:, 0]])
    extra = os.path.join(BUILD, 'occluders.npz')       # crowns and trunks of scattered trees, as simple shapes
    if os.path.exists(extra): e = np.load(extra); T.append(e['T']); C.append(e['C'])
    return np.concatenate(T).astype('f4'), np.clip(np.concatenate(C), 0, 1).astype('f4'), lights

def start(rays, alone=None):
    import trimesh; from trimesh.ray.ray_pyembree import RayMeshIntersector
    T, C, lights = world(alone); mesh = trimesh.Trimesh(T.reshape(-1, 3), np.arange(len(T) * 3).reshape(-1, 3), process=False); _g.update(T=T, C=C, R=RayMeshIntersector(mesh), rays=rays)
    E = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]).astype('f4'); _g['N'] = E / (np.linalg.norm(E, axis=1)[:, None] + 1e-12); L = lights
    _g['L'] = dict(p=np.array([l[0] for l in L], 'f4').reshape(-1, 3), c=np.array([l[1] for l in L], 'f4').reshape(-1, 3), r=np.array([l[2] for l in L], 'f4'), n=np.array([l[3] for l in L], 'f4').reshape(-1, 3), s=np.array([l[4] for l in L], 'f4'))
    print(f'{len(T)} triangles, {len(L)} lights'); _g['bounce'] = np.zeros((len(T), 3), 'f4')
    if len(L):                                          # light that lamps throw on each triangle, so that walls pass it on
        c = T.mean(1); near = np.unique(np.concatenate([np.flatnonzero(((c - p) ** 2).sum(1) < r * r) for p, r in zip(_g['L']['p'], _g['L']['r'])])); _g['bounce'][near] = lamps(c[near] + _g['N'][near] * .02, _g['N'][near], 1) * C[near]

def lamps(P, N, soft=6):
    """Direct light from every lamp and lit window, with soft shadows."""
    L, R = _g['L'], _g['R']; out = np.zeros((len(P), 3), 'f4'); rr = np.random.RandomState(3)
    for p, c, r, n, s in zip(L['p'], L['c'], L['r'], L['n'], L['s']):
        near = np.flatnonzero(((P - p) ** 2).sum(1) < r * r)
        if not len(near): continue
        for _ in range(soft):
            q = p + rr.normal(size=(len(near), 3)) * s * .6 * (soft > 1); d = q - P[near]; D = np.linalg.norm(d, axis=1); d /= D[:, None] + 1e-6; f = np.maximum((d * N[near]).sum(1) * .92 + .08, 0) / (D * D + .35) * np.clip(1 - (D / r) ** 4, 0, 1) ** 2
            if n.any(): f = f * np.clip(-(d @ n) * 1.15 + (.12 if abs(n[2]) > .9 else 0), 0, 1)
            on = np.flatnonzero(f > 1e-4)
            if not len(on): continue
            o = P[near[on]] + N[near[on]] * .02; hit = R.intersects_first(o, d[on]); T = _g['T'][np.maximum(hit, 0)]; nn = _g['N'][np.maximum(hit, 0)]; den = (nn * d[on]).sum(1); t = ((T[:, 0] - o) * nn).sum(1) / np.where(np.abs(den) < 1e-6, 1e-6, den); free = (hit < 0) | (t > D[on] - .18 - s * .6)
            out[near[on]] += (f[on] * free)[:, None] * c / soft
    return out

def gather(job):
    """Sky and lamp light at some corners."""
    P, N, seed = job; rays, R, T, C, TN = _g['rays'], _g['R'], _g['T'], _g['C'], _g['N']; k = len(P); i = np.arange(rays) + .5; phi, z, r = i * 2.399963, np.sqrt(1 - i / rays), np.sqrt(i / rays); loc = np.stack([r * np.cos(phi), r * np.sin(phi), z], 1)
    a = np.where(np.abs(N[:, 2:3]) < .9, [[0, 0, 1.]], [[1., 0, 0]]); t = np.cross(a, N); t /= np.linalg.norm(t, axis=1)[:, None] + 1e-9; b = np.cross(N, t); ang = np.random.RandomState(seed).rand(k) * 6.283; ca, sa = np.cos(ang)[:, None], np.sin(ang)[:, None]; x, y = loc[None, :, 0] * ca - loc[None, :, 1] * sa, loc[None, :, 0] * sa + loc[None, :, 1] * ca
    d = (x[..., None] * t[:, None] + y[..., None] * b[:, None] + loc[None, :, 2, None] * N[:, None]).reshape(-1, 3).astype('f4'); o = np.repeat(P + N * .015, rays, 0).astype('f4'); f = R.intersects_first(o, d); hit = f >= 0; g = f[hit]; den = (TN[g] * d[hit]).sum(1); dist = np.abs(((T[g][:, 0] - o[hit]) * TN[g]).sum(1) / np.where(np.abs(den) < 1e-6, 1e-6, den))
    sky = np.ones((len(o), 3), 'f4'); w = np.clip(1 - dist / REACH, 0, 1)[:, None] ** .8; sky[hit] = 1 - w * (1 - C[g] * .66); sky[~hit & (d[:, 2] < 0)] = .55; bounce = np.zeros((len(o), 3), 'f4'); bounce[hit] = _g['bounce'][g]
    inside = np.zeros(len(o), bool); inside[hit] = (den > 0) & (dist < .25); buried = inside.reshape(k, rays).mean(1)              # corners that sit inside something else
    return sky.reshape(k, rays, 3).mean(1), bounce.reshape(k, rays, 3).mean(1) * 1.35 + (lamps(P, N) if len(_g['L']['p']) else 0), buried

def light(P, N):
    """Bake unique corners in parallel. Corners hidden inside other parts borrow from their neighbors."""
    key = np.round(np.concatenate([P * 200, N * 20], 1)).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); p, n = P[first].astype('f4'), N[first].astype('f4'); n = n / (np.linalg.norm(n, axis=1)[:, None] + 1e-9); step = 12000
    jobs = [(p[i:i + step], n[i:i + step], i) for i in range(0, len(p), step)]
    if len(jobs) > 1:
        with get_context('fork').Pool(3) as pool: res = pool.map(gather, jobs, chunksize=1)
    else: res = [gather(j) for j in jobs]
    S, L, B = (np.concatenate([r[i] for r in res]) for i in range(3)); bad = B > .45
    if bad.any() and not bad.all(): from scipy.spatial import cKDTree; _, j = cKDTree(p[~bad]).query(p[bad], k=3); S[bad], L[bad] = S[~bad][j].mean(1), L[~bad][j].mean(1)
    return S[inv], L[inv]


# ---------- packing ----------
def zig(a): return np.where(a < 0, -2 * a - 1, 2 * a)
def planes16(a): d = zig(np.diff(a.astype(np.int32), prepend=0, axis=0).astype(np.int16).astype(np.int32)).astype(np.uint16); return (d & 255).astype('u1').T.tobytes() + (d >> 8).astype('u1').T.tobytes()
def planes8(a): return np.diff(a.astype(np.int16), prepend=0, axis=0).astype(np.uint8).T.tobytes()
def planes32(a): d = zig(np.diff(a.astype(np.int64), prepend=0)).astype(np.uint32); return b''.join(((d >> s) & 255).astype('u1').tobytes() for s in (0, 8, 16))
def flip(v): return [round(v[0], 4), round(v[2], 4), round(-v[1], 4)]

def pack(name):
    """One file per place: each node's corners as separate streams, which squeeze well."""
    A, J = load(name); head, buf = {}, []
    P = {n: A[n + '/P'] for n in J['nodes'] if n + '/P' in A}; Pw, Nw = [], []
    for n in P: M = np.array(J['nodes'][n]['rest']); Pw.append(P[n] @ M[:3, :3].T + M[:3, 3]); Nw.append(A[n + '/N'] @ np.linalg.inv(M[:3, :3]))
    t = time.time(); S, L = light(np.concatenate(Pw), np.concatenate(Nw)) if P else (np.zeros((0, 3)),) * 2; k = 0
    for n, info in J['nodes'].items():
        h = dict(at=flip(info['at']), rot=info['rot'], parent=info['parent'])
        if n in P:
            m = len(P[n]); s, l = S[k:k + m], L[k:k + m]; k += m; order = np.argsort(A[n + '/small'][::3], kind='stable'); ix = (order[:, None] * 3 + np.arange(3)).ravel(); far = int((~A[n + '/small'][::3]).sum()) * 3
            Q, N = P[n][ix][:, [0, 2, 1]] * [1, 1, -1], A[n + '/N'][ix][:, [0, 2, 1]] * [1, 1, -1]; lo, hi = Q.min(0), Q.max(0); span = np.maximum(hi - lo, 1e-5); u8 = lambda a: np.round(np.clip(a, 0, 1) * 255).astype('u1')
            rec = np.zeros(m, dtype=[('p', '<u2', 3), ('x', 'u1', 18)]); rec['p'] = np.round((Q - lo) / span * 65535); rec['x'] = np.concatenate([u8(A[n + '/gloss'][ix])[:, None], u8(A[n + '/glow'][ix])[:, None], (np.round(N * 127).astype('i1')).view('u1'), A[n + '/mat'][ix][:, None], u8(srgb(A[n + '/C'][ix])), np.zeros((m, 1), 'u1'), u8(s[ix]), np.zeros((m, 1), 'u1'), u8(np.sqrt(l[ix] / LAMP_MAX)), np.zeros((m, 1), 'u1')], 1)[:, :18]
            uq, first, inv = np.unique(rec, return_index=True, return_inverse=True); seen = np.empty(len(uq), int); seen[np.argsort(first)] = np.arange(len(uq)); uq = uq[np.argsort(first)]; I = seen[inv.ravel()]; vb = planes16(uq['p']) + planes8(uq['x']); ib = planes32(I); h.update(nv=len(uq), ni=len(I), far=far, lo=[round(float(v), 4) for v in lo], span=[round(float(v), 5) for v in span], off=sum(map(len, buf))); buf += [vb, ib]
        head[n] = h
    c = lambda q, *ks: {**q, **{x: flip(q[x]) for x in ks}}; meta = dict(lamps=[c(q, 'at') for q in J['lamps']], windows=[c(q, 'at', 'r', 'u') for q in J['windows']], panels=[c(q, 'at', 'r', 'u', 'n') for q in J['panels']], solids=[c(q, 'at', 'ax') for q in J['solids']], spots=[c(q, 'at', 'f') for q in J['spots']], floors=[c(q, 'at', 'ax') for q in J['floors']])
    raw = b''.join(buf); os.makedirs(os.path.join(WEB, 'models'), exist_ok=True); z = gzip.compress(raw, 9); open(os.path.join(WEB, 'models', name + '.bin'), 'wb').write(z); json.dump(dict(nodes=head, **meta), open(os.path.join(WEB, 'models', name + '.json'), 'w'), separators=(',', ':'))
    print(f'{name}: {sum(h.get("ni", 0) for h in head.values()) // 3} triangles, {sum(h.get("nv", 0) for h in head.values())} corners, {len(z) // 1024} KB, {time.time() - t:.0f} s')

def ground(M):
    """The same two kinds of light, as pictures laid over the ground."""
    from PIL import Image; sys.path.insert(0, HERE); import island; G = island._load(); c = (np.arange(M) + .5) / M * island.SIZE - island.SIZE / 2; X, Y = np.meshgrid(c, c); h = island.sample(G['h'], X, Y); on = island.sample(G['shore'], X, Y) > -2; gy, gx = np.gradient(h, island.SIZE / M); N = np.stack([-gx, -gy, np.ones_like(h)], -1); N /= np.linalg.norm(N, axis=-1)[..., None]
    t = time.time(); S, L = np.ones((M, M, 3), 'f4'), np.zeros((M, M, 3), 'f4'); s, l = light(np.stack([X, Y, h + .03], -1)[on], N[on]); S[on], L[on] = s, l; from scipy.ndimage import gaussian_filter as g; soft = M / 1024 * .55; S, L = (np.stack([g(a[..., i], soft) for i in range(3)], -1) for a in (S, L))
    for a, f in ((S, 'shade'), (np.sqrt(np.clip(L / LAMP_MAX, 0, 1)), 'lamps')): Image.fromarray(np.round(np.clip(a, 0, 1) * 255).astype('u1')[::-1]).save(os.path.join(WEB, f'ground-{f}.webp'), quality=88, method=6)
    print(f'ground: {on.sum()} texels, {time.time() - t:.0f} s')

if __name__ == '__main__':
    arg = [a for a in sys.argv[1:] if not a.startswith('--')]; opt = lambda k, d: int(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d; arg = [a for a in arg if not a.isdigit()]; names = packs() + ['ground'] if arg == ['all'] else arg
    alone = [n for n in names if n != 'ground' and load(n)[1].get('alone')]; rest = [n for n in names if n not in alone]
    if rest: start(opt('--rays', 96))
    for n in rest: ground(opt('--ground', 768)) if n == 'ground' else pack(n)
    for n in alone: start(opt('--rays', 96), n); pack(n)
