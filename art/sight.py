"""The cameras that need a free view (views.json), and what stands in front of them. Only for things that fill the land and belong to no chapter: they give way."""
import json, os
import numpy as np
VIEWS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'views.json'))); NARROW = ('spruce', 'pine', 'poplar', 'sapling')

def cameras(top=60):
    """name, eye, look, half of the picture's height as a tangent. Only cameras that stand on the island."""
    return [(os.path.basename(v['out'])[:-4], np.array(v['eye'], float), np.array(v['look'], float), np.tan(np.radians(v.get('fov', 40) / 2))) for v in VIEWS['paintings'] if v['eye'][2] <= top and '@' not in v['out']]

def hiding(spots, half=.5, share=.05):
    """Numbers of the trees that cover more than `share` of the middle of a picture (half its width, half its height) and stand before its subject, and which pictures those are."""
    trees = [(i, s) for i, s in enumerate(spots) if s['id'].startswith('tree_')]; out = {}
    for name, e, to, k in cameras():
        f = to - e; far = np.linalg.norm(f); f /= far; r = np.cross(f, (0, 0, 1)); r /= max(np.linalg.norm(r), 1e-6); u = np.cross(r, f)
        for i, s in trees:
            a = np.array(s['at'], float) - e; b = a + (0, 0, s.get('h', 1)); m = (a + b) / 2; z = m @ f
            if not .5 < z < far * .9: continue
            w = s.get('h', 1) * (.17 if s['id'][5:] in NARROW else .34); x, y0, y1 = m @ r / z / k, a @ u / z / k, b @ u / z / k; w = w / z / k
            if max(0, min(x + w, half) - max(x - w, -half)) * max(0, min(y1, half) - max(y0, -half)) > share * (2 * half) ** 2: out.setdefault(i, []).append(name)
    return out

# ---------- what the pictures need free: how high something may grow at a point ----------
LOW, NEAR, FREE = .6, 12., 99.            # meters: what hides nothing, how far in front of a ring nothing grows at all, no limit

def chapters():
    """What the chapters need free, { id: { bare, ring, stills } }."""
    return VIEWS['chapters']

def bare():
    """Circles in which nothing grows: x, y, radius. The field `bare` of the chapters."""
    return [tuple(map(float, c[:3])) for C in chapters().values() for c in C.get('bare') or []]

def stops():
    """Every place from where a picture is made: name, eye, look, picture height as an angle, and whether the visitor stands there (a ring)."""
    out = []
    for id, C in chapters().items():
        r = C.get('ring') or {}
        if isinstance(r.get('eye'), list) and r.get('look'): out.append((id + '.ring', r['eye'], r['look'], r.get('fov') or 42, True))
        if isinstance(r.get('eye2'), list): out.append((id + '.ring2', r['eye2'], r.get('look2') or r['look'], r.get('fov2') or r.get('fov') or 42, True))
        out += [(f"{id}.{s.get('id', '?')}", s['eye'], s['look'], s.get('fov') or 42, False) for s in C.get('stills', []) if isinstance(s.get('eye'), list) and isinstance(s.get('look'), list)]
    out += [(v['out'][:-4], v['eye'], v['look'], v.get('fov', 42), '.ring' in v['out']) for v in VIEWS['paintings']]
    return [(n, np.array(e, float), np.array(l, float), float(f), r) for n, e, l, f, r in out]

_road = {}
def meters(x, y, z):
    """The road meter that a point belongs to, and how far away the road is. Where the road runs on two levels, the one at the height of the point counts."""
    import island; from scipy.spatial import cKDTree
    if not _road: _road.update(R=island.road, S=island.road_s)
    x, y, z = (np.atleast_1d(np.asarray(v, float)) for v in (x, y, z)); best, at = np.full(len(x), 1e9), np.zeros(len(x))
    for low in range(-4, 60, 4):                       # by layers of height, each with a margin
        r = (_road['R'][:, 2] > low - 8) & (_road['R'][:, 2] < low + 12); p = (z >= low) & (z < low + 4)
        if r.any() and p.any(): d, i = cKDTree(_road['R'][r][:, :2]).query(np.stack([x[p], y[p]], 1)); best[p], at[p] = d, _road['S'][r][i]
    return at, best

def lines():
    """The sight lines that the layout keeps free (see layout.py): name, from, to (x, y), half their width at both ends, how high something may grow there."""
    import island; R = lambda s, side=0: island.road_at(s, side)[:2]; rock = tuple(island.L['summit'][:2]); out = []
    out += [('quay', R(s), (-124, 134), 2, 12, 2.5) for s in (0, 20, 40, 60)] + [('bay', (-80, 109), (-88, 121), 2, 6, LOW)]
    out += [('chapel', R(s), (-51, 20), 2, 6, 1.) for s in range(315, 360, 5)] + [('church', (-2.4, -27.2), (29, 7), 2, 7, LOW), ('church', (-14, -52.5), (29, 7), 2, 7, LOW)]
    out += [('towers', R(s), (-50, -96), 3, 8, 1.) for s in (695, 705, 715)] + [('billboard', R(s), (122, 44), 6, 8, 0.) for s in range(905, 1050, 10)]
    out += [('summit rock', R(s), rock, 3, 7, 2.) for s in (1121, 1140, 1160, 1180, 1200)] + [('gap', (-10, 76), (-10, 28), 3.5, 3.5, 1.)]; return out

def cap(x, y, z):
    """How high a plant may be at some points of the ground, in meters. 0: nothing grows there."""
    import island; x, y, z = (np.asarray(v, float) for v in (x, y, z)); out = np.full(len(x), FREE); s, d = meters(x, y, z); P = np.stack([x, y, z], 1)
    def limit(where, high): np.minimum(out, np.where(where, high, FREE), out=out)
    def wedge(a, b, w0, w1): a, b = np.array(a[:2], float), np.array(b[:2], float); D = b - a; far = max(np.hypot(*D), 1e-6); D /= far; u = (x - a[0]) * D[0] + (y - a[1]) * D[1]; v = np.abs((x - a[0]) * D[1] - (y - a[1]) * D[0]); return (u > 0) & (u < far) & (v < w0 + (w1 - w0) * np.clip(u / far, 0, 1)), u / far
    for name, e, l, fov, ring in stops():
        if e[2] > 75: continue                         # from the air nothing is in the way
        D = l - e; far = np.linalg.norm(D); f = D / far; k = np.tan(np.radians(fov / 2)); inside, u = wedge(e, l, 1.5, max(1.5, .5 * k * far)); line = e[2] + (l[2] - 2.5 - e[2]) * u
        limit(inside & (e[2] - z < 9), LOW); limit(inside & (e[2] - z >= 9), np.maximum(line - z, LOW))
        if ring:
            r = np.cross(f, (0, 0, 1)); r /= max(np.linalg.norm(r), 1e-6); up = np.cross(r, f); q = P + (0, 0, .5) - e; w = q @ f; limit((np.linalg.norm(q, axis=1) < NEAR) & (w > 0) & (np.abs(q @ r) < w * k * 1.25 + .8) & (q @ up > -w * k * 1.2 - .8), 0.)
    for name, a, b, w0, w1, high in lines(): limit(wedge(a, b, w0, w1)[0], high)
    limit((s > 265) & (s < 350) & (d < 12), 0.); limit((s > 925) & (s < 1060) & (d < 14.6), 0.)                       # the canyon and the highway: nothing at all. d counts from the middle of the road
    side = np.zeros(len(x)); R = island.road; i = np.clip(np.searchsorted(island.road_s, s), 2, len(R) - 3); t = R[i + 2, :2] - R[i - 2, :2]; side = (x - R[i, 0]) * t[:, 1] - (y - R[i, 1]) * t[:, 0]                # above 0: on the right
    limit((s > 605) & (s < 690) & (d < 16) & (side > 0), 1.); limit((s > 1121) & (s < 1200) & (d < 16) & (side > 0), 1.)
    top = island.ground(-67., 55.) + 2.2; far = np.hypot(x + 67, y - 55); a = np.degrees(np.arctan2(y - 55, x + 67)); limit((a > -75) & (a < 3) & (far < 130) & (far > 1), np.maximum(top - 1.2 - .045 * far - z, LOW))       # from the deck over the whole theater
    for cx, cy, r in bare(): limit(np.hypot(x - cx, y - cy) < r + .4, 0.)
    return out

def before(names, P, of, count, far, wide=1.05):
    """Which bodies stand in one of these pictures (views whose names begin so) nearer than `far` meters. P: triangles (n, 3, 3), of: the body of each."""
    hit = np.zeros(count, bool); A = P.reshape(-1, 3)
    for eye, look, fov in {(tuple(e), tuple(l), f) for n, e, l, f, _ in stops() if n.startswith(names)}:
        e, f = np.array(eye), np.array(look) - np.array(eye); f /= np.linalg.norm(f); r = np.cross(f, (0, 0, 1)); r /= np.linalg.norm(r); u = np.cross(r, f); q = A - e; w = q @ f; k = np.tan(np.radians(fov / 2)) * wide
        on = (w > .2) & (w < far) & (np.abs(q @ r) < w * k) & (np.abs(q @ u) < w * k); hit |= np.bincount(np.repeat(of, 3), on, count) > 0
    return hit

def seen(eye, look, fov, x, y, top):
    """Which treetops a picture shows: inside its frame, and no hill in between."""
    import island; e, l = np.array(eye, float), np.array(look, float); f = (l - e) / np.linalg.norm(l - e); r = np.cross(f, (0, 0, 1)); r /= max(np.linalg.norm(r), 1e-6); up = np.cross(r, f); q = np.stack([x, y, top], 1) - e; w = q @ f; k = np.tan(np.radians(fov / 2)) * 1.15; ok = (w > 1) & (np.abs(q @ r) < w * k) & (np.abs(q @ up) < w * k)
    for t in np.linspace(.04, .96, 48): p = e + q * t; ok &= np.asarray(island.ground(p[:, 0], p[:, 1])) < p[:, 2] + .4
    return ok

PLATEAU = (672, 826); FINLAND = (296, 527); TEXAS = (820, 932); RED = ('oak', 'birch', 'cherry', 'bush', 'rose', 'poplar')
def season(kind, x, y, z, given):
    """Red and yellow trees belong to the plateau of the crossroads and end there."""
    s, _ = meters(x, y, z); return given if given not in ('autumn', 'late') or PLATEAU[0] <= s[0] <= PLATEAU[1] or kind not in RED else 'summer'

def thin(spots, name=''):
    """Of a list of spots: what may stay. Plants that are too high for their place are left out, and leaf trees that a view of Finland shows on its rim."""
    import island; plants = [i for i, s in enumerate(spots) if s['id'].startswith(('tree_', 'bush_')) or s['id'] == 'flowers']
    if not plants: return spots
    A = np.array([spots[i]['at'] for i in plants], float); h = np.array([spots[i].get('h') or (6. if spots[i]['id'].startswith('tree_') else .7) for i in plants]); z = np.asarray(island.ground(A[:, 0], A[:, 1])); most = cap(A[:, 0], A[:, 1], z); s, d = meters(A[:, 0], A[:, 1], A[:, 2]); off = h > most
    kind = [spots[i]['id'].split('_')[-1] for i in plants]; leaf = np.array([k in ('oak', 'birch', 'cherry', 'poplar', 'palm', 'mesquite') for k in kind]); green = np.array([k in ('grass', 'flowers', 'parsley', 'lupin', 'fireweed', 'fern', 'sunflower', 'heather', 'rose', 'bush') for k in kind])
    if name == 'north': off |= np.array([k in ('stalks', 'reeds') for k in kind])                                     # dry grass is grass, too
    else: off |= (s > FINLAND[0]) & (s < FINLAND[1]) & (d < 40) & (leaf | green)
    gone = {plants[i] for i in np.flatnonzero(off)}; print(f"{name or 'spots'}: {len(gone)} of {len(plants)} plants step aside for the pictures"); return [q for i, q in enumerate(spots) if i not in gone]


if __name__ == '__main__':
    for n in ('north', 'grove', 'ch_between'):
        S = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build', n + '.json')))['spots']
        for i, who in hiding(S).items(): print(n.ljust(11), S[i]['id'].ljust(13), 'h', S[i].get('h'), 'at', [round(v, 1) for v in S[i]['at']], ' '.join(who))
