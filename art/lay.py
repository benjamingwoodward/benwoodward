"""Reads a layout, checks it and draws it. Copy layout.json into a folder of its own for that, because the pictures land beside it.

    python lay.py my.json                    report, my.map.png, my.profile.png (about 5 seconds)
    python lay.py my.json --view summit      also my.view-summit.png. More views: opening, ring:<region>, or  x,y,eye height above ground,look x,look y,look z
    python lay.py my.json --grid             also my.land.json, the heights

Plan coordinates are meters: x east, y north, z up. The map covers -160..160 both ways.
"""
import json, math, os, sys
import numpy as np
from scipy import ndimage
from scipy.interpolate import RBFInterpolator
from scipy.spatial import cKDTree
from PIL import Image, ImageDraw, ImageFont

SIZE, N = 320., 640                                      # half a meter per cell: enough for a plan
ORDER = ['harbor', 'workshop', 'market', 'arctic', 'mountains', 'crossroads', 'desert', 'hackathon', 'city', 'observatory']
FOUND = ['bookshelf', 'garage', 'chapel', 'maproom', 'laboratory', 'expedition', 'skilift', 'warehouse', 'notebook', 'telescope', 'campfire', 'bridge']
CLIMATE = dict(coast=(150, 176, 104), spring=(132, 170, 90), summer=(176, 176, 96), winter=(236, 242, 250), alpine=(168, 186, 168), campus=(190, 164, 96), desert=(222, 180, 124), night=(116, 120, 146), city=(134, 140, 158), summit=(204, 206, 214))
FAR_APART = [('winter', 'desert', 30), ('winter', 'coast', 16), ('alpine', 'desert', 22), ('desert', 'coast', 14), ('desert', 'spring', 14)]            # meters between regions whose weather does not go together
CRUISE = 8.

def spline(P, step=.5, closed=False):
    P = np.asarray(P, float); n = len(P); out = []
    for i in range(n if closed else n - 1):
        a, b, c, d = (P[(i + j) % n] if closed else P[min(max(i + j, 0), n - 1)] for j in (-1, 0, 1, 2)); t = np.linspace(0, 1, 40, endpoint=False)[:, None]
        q = .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - 3 * c + d - a) * t ** 3); q[:, 2:] = b[2:] + (c[2:] - b[2:]) * (t * t * (3 - 2 * t)) if P.shape[1] > 2 else q[:, 2:]; out.append(q)
    out.append(P[:1] if closed else P[-1:]); Q = np.concatenate(out); s = np.r_[0, np.cumsum(np.hypot(*np.diff(Q[:, :2], axis=0).T))]; k = np.arange(0, s[-1], step); return np.stack([np.interp(k, s, Q[:, j]) for j in range(Q.shape[1])], 1), k
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return a + (b - a) * t
def blur(v, r): k = np.exp(-(np.arange(-3 * r, 3 * r + 1) / r) ** 2 / 2); k /= k.sum(); return np.convolve(np.pad(v, 3 * r, mode='edge'), k, 'valid')
def noise(x, y, scale, seed=0, octaves=3):
    r = np.random.RandomState(seed); out, amp = 0, 1
    for _ in range(octaves):
        g = r.rand(64, 64); u, v = x / scale + 100 + r.rand() * 9, y / scale + 100 + r.rand() * 9; i, j = np.floor(u).astype(int), np.floor(v).astype(int); a, b = u - i, v - j; a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b); G = lambda p, q: g[p % 64, q % 64]
        out = out + amp * (mix(mix(G(i, j), G(i + 1, j), a), mix(G(i, j + 1), G(i + 1, j + 1), a), b) * 2 - 1); scale /= 2.03; amp *= .5
    return out / 1.75
def box(X, Y, p, grow=0):
    a = math.radians(p.get('rz', 0)); dx, dy = X - p['at'][0], Y - p['at'][1]; u, v = dx * math.cos(a) + dy * math.sin(a), -dx * math.sin(a) + dy * math.cos(a)
    return np.hypot(np.maximum(np.abs(u) - p['w'] / 2 - grow, 0), np.maximum(np.abs(v) - p['d'] / 2 - grow, 0))
def corners(p):
    a = math.radians(p.get('rz', 0)); return [(p['at'][0] + u * p['w'] / 2 * math.cos(a) - v * p['d'] / 2 * math.sin(a), p['at'][1] + u * p['w'] / 2 * math.sin(a) + v * p['d'] / 2 * math.cos(a)) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
def lake(X, Y, p):
    """Meters outside a lake, roughly (negative inside)."""
    a = math.radians(p.get('rz', 0)); dx, dy = X - p['at'][0], Y - p['at'][1]; u, v = dx * math.cos(a) + dy * math.sin(a), -dx * math.sin(a) + dy * math.cos(a); r = np.hypot(u / p['rx'], v / p['ry']); return (r - 1) * min(p['rx'], p['ry'])

def expand(L):
    """Puts the points of finished blocks (blocks.json) where a layout says {"block": name, "at": [x, y], "turn": degrees}."""
    B = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'blocks.json'))); done = {}
    for p in L['road']:
        if isinstance(p, dict): done[p['block']] = (B[p['block']], p['at'], p.get('turn', 0))
    def move(p, at, turn): a = math.radians(turn); return [round(at[0] + p[0] * math.cos(a) - p[1] * math.sin(a), 2), round(at[1] + p[0] * math.sin(a) + p[1] * math.cos(a), 2)] + list(p[2:])
    def fill(P, key): out = []; [out.extend([move(q, p.get('at') or done[p['block']][1], p.get('turn', done[p['block']][2])) for q in B[p['block']][key]] if isinstance(p, dict) else [p]) for p in P]; return out
    L['road'], L['coast'] = fill(L['road'], 'road'), fill(L['coast'], 'coast')
    for name, (b, at, turn) in done.items():
        for k, v in b['lanes'].items(): L.setdefault('lanes', {})[k] = [move(p, at, turn) for p in v]
        home = next((r for r in L['regions'] if r['id'] == 'arctic'), None)
        if home is not None: home.setdefault('pads', []).extend(dict(p, at=move(p['at'], at, turn), rz=p['rz'] + turn, block=True) for p in b['pads']); home.setdefault('ring', move(b['ring'], at, turn))
    return L

class Island:
    def __init__(self, path):
        self.path = path; self.L = L = expand(json.load(open(path))); self.problems, self.notes = [], []
        nums = lambda P: [(p[0], p[1], p[2], p[3] if len(p) > 3 else 2.6) for p in P]
        self.road, self.s = spline(nums(L['road'])); self.road[:, 2] = blur(self.road[:, 2], 9); self.kind = [p[4] if len(p) > 4 else 'asphalt' for p in L['road']]
        self.lanes = {k: spline(nums(v))[0] for k, v in L.get('lanes', {}).items()}
        for R in self.lanes.values(): R[:, 2] = blur(R[:, 2], 7)
        self.coast, _ = spline([c[:2] for c in L['coast']], .5, True); self.regions = L['regions']; self.found = L.get('discoveries', []); self.lakes = L.get('lakes', [])
        c = (np.arange(N) + .5) / N * SIZE - SIZE / 2; self.X, self.Y = np.meshgrid(c, c); self.land()
    def near(self, x, y): i = int(np.argmin(np.hypot(self.road[:, 0] - x, self.road[:, 1] - y))); return float(self.s[i]), float(math.hypot(self.road[i, 0] - x, self.road[i, 1] - y))
    def pads(self):
        for r in self.regions:
            yield r['id'], r
            for q in r.get('pads', []): yield r['id'], q
    def land(self):
        X, Y, L = self.X, self.Y, self.L; k = 3; im = Image.new('L', (N * k, N * k)); ImageDraw.Draw(im).polygon([((x + SIZE / 2) / SIZE * N * k, (y + SIZE / 2) / SIZE * N * k) for x, y in self.coast], fill=255); m = np.array(im) > 127
        d = (ndimage.distance_transform_edt(m) - ndimage.distance_transform_edt(~m)) * SIZE / N / k; self.shore = shore = d.reshape(N, k, N, k).mean((1, 3))
        P = [tuple(p[:3]) for p in L.get('heights', [])]; P += [tuple(p[:3]) for p in self.road[::14]]
        for R in self.lanes.values(): P += [tuple(p[:3]) for p in R[::14]]
        for _, p in self.pads(): P += [(x, y, p['h']) for x, y in corners(p)] + [(p['at'][0], p['at'][1], p['h'])]
        for p in self.found: P.append((p['at'][0], p['at'][1], p['h'])) if 'h' in p else None
        for w in self.lakes: a = np.linspace(0, 2 * np.pi, 9)[:-1]; t = math.radians(w.get('rz', 0)); P += [(w['at'][0] + 1.1 * (w['rx'] * math.cos(q) * math.cos(t) - w['ry'] * math.sin(q) * math.sin(t)), w['at'][1] + 1.1 * (w['rx'] * math.cos(q) * math.sin(t) + w['ry'] * math.sin(q) * math.cos(t)), w['h'] + .4) for q in a]
        C = self.coast[::16]; hs = [(c[0], c[1], self.edge_height(c[0], c[1])) for c in C]; self.edge = hs; P += [(x, y, h) for x, y, h in hs]
        P = np.array(P, float); q = 2.5; _, i = np.unique(np.round(P[:, :2] / q), axis=0, return_index=True); P = P[np.sort(i)]
        g = 4; cx = np.arange(0, N, g); gx, gy = X[np.ix_(cx, cx)] + SIZE / N * (g - 1) / 2, Y[np.ix_(cx, cx)] + SIZE / N * (g - 1) / 2
        f = RBFInterpolator(P[:, :2], P[:, 2], kernel='linear', smoothing=1.5, neighbors=min(90, len(P)))(np.stack([gx.ravel(), gy.ravel()], 1)).reshape(gx.shape); f = ndimage.gaussian_filter(f, .8); h = ndimage.zoom(f, g, order=1, mode='nearest', grid_mode=True)[:N, :N]
        t, i = cKDTree(np.array(hs)[:, :2]).query(np.stack([X.ravel(), Y.ravel()], 1)); eh = np.array(hs)[i, 2].reshape(N, N); eh = ndimage.gaussian_filter(eh, 6)
        gentle = np.interp(shore, [-12, -4, 0, 5, 11], [-4.5, -1.2, -.05, .5, 1]); hard = np.interp(shore, [-6, -1, 0, 1.4, 2.6], [-4.5, -2.6, -.4, .92, 1]); ramp = mix(gentle, hard, smooth(1.6, 3.4, eh)); h = np.where(ramp > 0, np.maximum(h, .35) * np.clip(ramp, 0, 1), ramp)
        h += noise(X, Y, 11, 2) * .5 * smooth(3, 12, shore)
        for _, p in self.pads(): h = mix(h, p['h'], smooth(p.get('soft', 4), 0, box(X, Y, p)) * smooth(-.6, 1.4, shore))
        for w in self.lakes: o = lake(X, Y, w); h = np.where(o < 3, mix(np.maximum(h, w['h'] + .15), w['h'] - 1.2, smooth(1.2, -2, o)), h)
        self.raw = h.copy()
        spans = [(b, self.span(b)) for b in L.get('bridges', [])]
        def carve(h, R, soft, skip=None):
            D, i = cKDTree(R[:, :2]).query(np.stack([X.ravel(), Y.ravel()], 1), distance_upper_bound=16); ok = np.isfinite(D); i = np.where(ok, i, 0); D = np.where(ok, D, 99.).reshape(N, N); i = i.reshape(N, N); edge = D - R[i, 3]; t = smooth(soft, .25, edge)
            if skip is not None: t = np.where(skip[i], 0, t)
            return mix(h, R[i, 2], t), edge
        for name, R in self.lanes.items():
            skip = np.zeros(len(R), bool)
            for b, (a, z) in spans:
                if b['on'] == name: skip[a:z] = True
            h, _ = carve(h, R, 3.4, skip)
        skip = np.zeros(len(self.road), bool)
        for b, (a, z) in spans:
            if b['on'] == 'road': skip[a:z] = True
        self.h, self.from_road = carve(h, self.road, 5.4, skip); self.skip = skip
        gy, gx = np.gradient(ndimage.gaussian_filter(self.h, 1), SIZE / N); self.gx, self.gy, self.slope = gx, gy, np.hypot(gx, gy)
    def span(self, b):
        R = self.road if b['on'] == 'road' else self.lanes[b['on']]; i, j = (int(np.argmin(np.hypot(R[:, 0] - b[k][0], R[:, 1] - b[k][1]))) for k in ('from', 'to')); return min(i, j), max(i, j) + 1
    def edge_height(self, x, y):
        best = None
        for c in self.L.get('shore', []):
            d = math.hypot(c['at'][0] - x, c['at'][1] - y) / c.get('r', 20)
            if d < 1 and (best is None or d < best[0]): best = (d, c['h'])
        return best[1] if best else 1.1
    def at(self, x, y, a=None):
        a = self.h if a is None else a; u, v = np.clip((np.asarray(x, float) + SIZE / 2) / SIZE * N - .5, 0, N - 1.001), np.clip((np.asarray(y, float) + SIZE / 2) / SIZE * N - .5, 0, N - 1.001); i, j = u.astype(int), v.astype(int); f, g = u - i, v - j
        return (a[j, i] * (1 - f) + a[j, i + 1] * f) * (1 - g) + (a[j + 1, i] * (1 - f) + a[j + 1, i + 1] * f) * g
    def region(self, id): return next((r for r in self.regions if r['id'] == id), None)
    def clear(self, eye, to):
        """How far above (+) or below (-) the ground the line from eye to a point passes at its closest."""
        t = np.linspace(.03, .97, 400); x, y, z = (eye[k] + (to[k] - eye[k]) * t for k in range(3)); return float((z - self.at(x, y)).min())
    def summit(self):
        x, y = self.L['summit']; return x, y, float(self.at(x, y)) + 4.5
    def check(self):
        bad, say, L = self.problems.append, self.notes.append, self.L; R, s = self.road, self.s; end = float(s[-1])
        # the road
        P = R[:, :2]; d = np.gradient(P, axis=0); dd = np.gradient(d, axis=0); k = np.convolve((d[:, 0] * dd[:, 1] - d[:, 1] * dd[:, 0]) / (np.hypot(*d.T) ** 3 + 1e-9), np.ones(9) / 9, 'same'); g = np.convolve(np.gradient(R[:, 2], s), np.ones(13) / 13, 'same')
        i = int(np.argmax(np.abs(k[8:-8]))) + 8; r = 1 / max(abs(k[i]), 1e-6); j = int(np.argmax(np.abs(g[8:-8]))) + 8; steep = 100 * abs(g[j]); say(f'main road {end:.0f} m ({end / CRUISE:.0f} s at {CRUISE:.0f} m/s without stops), climbs from {R[0, 2]:.1f} to {R[-1, 2]:.1f} m, tightest curve {r:.1f} m at s={s[i]:.0f}, steepest {steep:.0f}% at s={s[j]:.0f}')
        if not 1150 <= end <= 1650: bad(f'the main road is {end:.0f} m long, it should be 1150 to 1650')
        if r < 6.5: bad(f'a curve of the main road is too tight: radius {r:.1f} m at s={s[i]:.0f} ({R[i, 0]:.0f}, {R[i, 1]:.0f}), at least 6.5')
        if steep > 18: bad(f'the main road is too steep: {steep:.0f}% at s={s[j]:.0f} ({R[j, 0]:.0f}, {R[j, 1]:.0f}), at most 18')
        fall = float(np.maximum(0, np.maximum.accumulate(R[:, 2]) - R[:, 2]).max()); say(f'deepest dip below a height it had before: {fall:.1f} m'); bad(f'the road should climb: it falls {fall:.1f} m below a height it had before, at most 6') if fall > 6 else None
        if R[-1, 2] < 32: bad(f'the summit is only {R[-1, 2]:.0f} m high, at least 32')
        t = cKDTree(P); worst = None
        for i in range(0, len(P), 3):
            q = np.array(t.query_ball_point(P[i], 26)); q = q[np.abs(q - i) > 110]
            for j in q[::3]:
                a, dz = float(np.hypot(*(P[j] - P[i]))), abs(R[j, 2] - R[i, 2]); need = 26 - 1.1 * min(dz, 11)
                if a < need and (worst is None or need - a > worst[0]) and not (self.skip[i] or self.skip[j]): worst = (need - a, a, dz, s[i], s[j])
        if worst: bad(f'the road runs {worst[1]:.0f} m beside itself with only {worst[2]:.1f} m of height between (s={worst[3]:.0f} and s={worst[4]:.0f}): it needs {worst[1] + worst[0]:.0f} m there')
        for x, y in P[::4]:
            if float(self.at(x, y, self.shore)) < 1.2 and not self.skip[int(np.argmin(np.hypot(P[:, 0] - x, P[:, 1] - y)))]: bad(f'the road touches the water at ({x:.0f}, {y:.0f})'); break
        cut = np.abs(self.at(P[:, 0], P[:, 1], self.raw) - R[:, 2]); cut[self.skip] = 0; i = int(np.argmax(cut)); say(f'deepest cut or dam under the road: {cut[i]:.1f} m at s={s[i]:.0f}')
        # lanes
        for name, Q in self.lanes.items():
            q = np.r_[0, np.cumsum(np.hypot(*np.diff(Q[:, :2], axis=0).T))]; d = np.gradient(Q[:, :2], axis=0); dd = np.gradient(d, axis=0); k = np.convolve((d[:, 0] * dd[:, 1] - d[:, 1] * dd[:, 0]) / (np.hypot(*d.T) ** 3 + 1e-9), np.ones(9) / 9, 'same'); rr = 1 / max(np.abs(k[8:-8]).max(), 1e-6) if len(Q) > 20 else 99; gg = 100 * np.abs(np.convolve(np.gradient(Q[:, 2], np.maximum(q, 1e-9) if False else q), np.ones(13) / 13, 'same')[8:-8]).max() if len(Q) > 20 else 0
            a, b = self.near(*Q[0, :2]), self.near(*Q[-1, :2]); say(f'lane {name}: {q[-1]:.0f} m, from s={a[0]:.0f} ({a[1]:.1f} m off the road) to s={b[0]:.0f} ({b[1]:.1f} m off), tightest {rr:.1f} m, steepest {gg:.0f}%')
            joins = min(a[1], b[1], *[min(np.hypot(O[:, 0] - Q[e, 0], O[:, 1] - Q[e, 1]).min() for e in (0, -1)) for n2, O in self.lanes.items() if n2 != name] or [99])
            if joins > 4: bad(f'lane {name} does not begin at the road')
            if name == 'river': continue
            if rr < 5: bad(f'lane {name} is too tight: {rr:.1f} m, at least 5')
            most = 48 if name.startswith(('snowboard', 'jump')) else 24
            if gg > most: bad(f'lane {name} is too steep: {gg:.0f}%, at most {most}')
        # regions
        ids = [r['id'] for r in self.regions]; [bad(f'region {i} is missing') for i in ORDER if i not in ids]; [bad(f'discovery {i} is missing') for i in FOUND if i not in [f['id'] for f in self.found]]
        rings = {}
        for r in self.regions:
            if 'ring' not in r: bad(f'region {r["id"]} has no ring'); continue
            a, off = self.near(*r['ring']); rings[r['id']] = a
            if off > 1.5: bad(f'the ring of {r["id"]} is {off:.1f} m off the road')
        rr = [rings[i] for i in ORDER if i in rings]
        if rr != sorted(rr): bad('the rings are not in the order of the chapters: ' + ', '.join(f'{i} {rings[i]:.0f}' for i in ORDER if i in rings))
        gaps = np.diff([0] + rr); say('rings at s = ' + ', '.join(f'{i} {rings[i]:.0f}' for i in ORDER if i in rings))
        for i, gap in zip([i for i in ORDER if i in rings], gaps):
            if i != 'harbor' and gap < 70: bad(f'only {gap:.0f} m of road before the ring of {i}, at least 70')
            if gap > 260: bad(f'{gap:.0f} m of road before the ring of {i}, at most 260')
        for id, p in self.pads():
            if (g := box(P[:, 0], P[:, 1], p)).min() < .5 and not p.get('road') and not p.get('block'): bad(f'the main road runs over a pad of {id} at ({p["at"][0]:.0f}, {p["at"][1]:.0f}). Say "road": true if it is a square, otherwise move it')
            c = [float(self.at(x, y, self.shore)) for x, y in corners(p)]
            if min(c) < (-1 if id == 'harbor' else 2) and not p.get('quay') and not p.get('block'): bad(f'a pad of {id} at ({p["at"][0]:.0f}, {p["at"][1]:.0f}) hangs over the water ({min(c):.0f} m)')
            e = [float(self.at(x, y, self.raw)) for x, y in corners(p)]
        allp = list(self.pads())
        for a in range(len(allp)):
            for b in range(a + 1, len(allp)):
                if allp[a][0] == allp[b][0]: continue
                p, q = allp[a][1], allp[b][1]; u = min(float(box(x, y, q)) for x, y in corners(p) + [tuple(p['at'])]); v = min(float(box(x, y, p)) for x, y in corners(q) + [tuple(q['at'])]); gap = min(u, v)
                if gap < 5 and abs(p['h'] - q['h']) < 5: bad(f'{allp[a][0]} and {allp[b][0]} are only {gap:.0f} m apart at about the same height')
                ca, cb = self.region(allp[a][0]).get('climate'), self.region(allp[b][0]).get('climate')
                for x, y, need in FAR_APART:
                    if {ca, cb} == {x, y} and gap < need and abs(p['h'] - q['h']) < 9: bad(f'{x} ({allp[a][0] if ca == x else allp[b][0]}) lies {gap:.0f} m from {y} ({allp[b][0] if cb == y else allp[a][0]}) with {abs(p["h"] - q["h"]):.0f} m of height between: it needs {need} m or 9 m of height')
        # discoveries
        for f in self.found:
            a, off = self.near(*f['at']); lane = min([(float(np.hypot(Q[:, 0] - f['at'][0], Q[:, 1] - f['at'][1]).min()), n) for n, Q in self.lanes.items()] or [(99, None)]); say(f'discovery {f["id"]}: {off:.0f} m from the road at s={a:.0f}' + (f', {lane[0]:.0f} m from lane {lane[1]}' if lane[0] < 15 else ''))
            if float(self.at(*f['at'], self.shore)) < 0 and f['id'] != 'bridge': bad(f'discovery {f["id"]} lies in the water')
        # what driving needs (section 16 of LAYOUT.md, settled in systems/explore.md)
        import os.path as _o
        if _o.basename(self.path).startswith(('final', 'mine')):
            def bend(Q, closed=False):
                p = np.concatenate([Q[-12:-1], Q, Q[1:12]]) if closed else Q; d = np.gradient(p[:, :2], axis=0); dd = np.gradient(d, axis=0); k = np.convolve((d[:, 0] * dd[:, 1] - d[:, 1] * dd[:, 0]) / (np.hypot(*d.T) ** 3 + 1e-9), np.ones(9) / 9, 'same')[8:-8]; return 1 / max(float(np.abs(k).max()), 1e-6)
            long = lambda Q: float(np.hypot(*np.diff(Q[:, :2], axis=0).T).sum()); T = self.lanes.get('track'); G = self.lanes.get('loop'); J = self.lanes.get('jump'); C = next((f for f in self.found if f['id'] == 'campfire'), None)
            if T is None: bad('there is no lane "track"')
            else:
                if math.dist(T[0, :2], T[-1, :2]) > 1.5: bad('the track is not a closed ring')
                n = long(T); r = bend(T, True); say(f'track: {n:.0f} m around, tightest {r:.1f} m, height differs by {np.ptp(T[:, 2]):.1f} m')
                if not 58 <= n <= 74: bad(f'the track is {n:.0f} m around: 60 to 72 m, so that 52 laps take seven to eight minutes')
                if r < 8.8: bad(f'the track has a curve of {r:.1f} m radius: the car flies off below 9 m')
                if np.ptp(T[:, 2]) > .6: bad('the track is not flat')
                m, _ = min((self.near(x, y) for x, y in T[:, :2]), key=lambda q: q[1])
                if 'mountains' in rings and rings['mountains'] > m + 6: bad(f'the ring of the mountains (s={rings["mountains"]:.0f}) lies behind the track (s={m:.0f}): "I decided to run a marathon" has to come before the lap')
            if G is None: bad('there is no lane "loop"')
            else:
                n, r = long(G), bend(G)
                if r < 8.8: bad(f'the loop has a curve of {r:.1f} m radius, at least 9')
                if not 135 <= n <= 220: bad(f'the loop is {n:.0f} m long, 140 to 215')
            if J is None: bad('there is no lane "jump"')
            else:
                hi = J[0] if J[0, 2] > J[-1, 2] and self.near(*J[0, :2])[1] > self.near(*J[-1, :2])[1] else J[-1]; far_ = max((J[0], J[-1]), key=lambda q: self.near(*q[:2])[1]); n = long(J)
                if n < 35: bad(f'the run-up of the jump is {n:.0f} m, at least 35')
                if not 13 <= far_[2] <= 24: bad(f'the edge of the jump is {far_[2]:.0f} m high, 14 to 20 (22 at most)')
                if C is not None and math.dist(far_[:2], C['at']) > 150: bad(f'the campfire is {math.dist(far_[:2], C["at"]):.0f} m from the edge of the jump: its beach should be within about 120 m by water')
            a = self.region('arctic')
        # views
        eye = self.summit(); far = {}
        for r in self.regions:
            if r['id'] == 'observatory': continue
            best = max(self.clear(eye, (*q, p['h'] + 4)) for i, p in self.pads() if i == r['id'] for q in [p['at']]); far[r['id']] = (math.dist(eye[:2], r['at']), best)
        hidden = [i for i, (_, c) in far.items() if c < 0]; say('from the summit: ' + ', '.join(f'{i} {a:.0f} m away ' + ('seen' if c >= 0 else f'HIDDEN by {-c:.1f} m') for i, (a, c) in far.items()))
        if hidden: bad('the summit does not see ' + ', '.join(hidden) + ' (4 m above their ground): "The visitor sees everywhere they have been"')
        back = [i for i in ORDER[:-1] if i in rings and self.clear((*self.region(i)['ring'], float(self.at(*self.region(i)['ring'])) + 3), (eye[0], eye[1], eye[2] + 5)) >= 0]; say('the summit can be seen from the rings of: ' + (', '.join(back) or 'none'))
        sx, sy = L['start']; a, off = self.near(sx, sy); w = self.region('workshop'); say(f'the start is at s={a:.0f}, {off:.1f} m off the road, {math.dist((sx, sy), w["at"]):.0f} m from the middle of the workshop')
        if a > 20: bad(f'the start is at s={a:.0f}: the road begins where the car stands')
        if min(float(box(sx, sy, p)) for i, p in self.pads() if i == 'workshop') > 14: bad('the car does not stand beside the workshop at the start (structure 03: the camera descends toward the workshop, the Defender beside the little wooden car)')
        m = self.shore > 0; area = m.sum() * (SIZE / N) ** 2; say(f'land {area:.0f} m2, highest {self.h.max():.1f} m, average slope {100 * self.slope[m].mean():.0f}%, steeper than 45 degrees: {100 * (self.slope[m] > 1).mean():.0f}% of the land')
        if area > 64000: bad(f'{area:.0f} m2 of land: more than phones can hold, at most 64000')
        if np.abs(self.coast).max() > 152: bad('the coast comes too close to the edge of the map (152 m at most)')
        for w in self.lakes: say(f'lake {w["id"]}: {w["rx"] * 2:.0f} x {w["ry"] * 2:.0f} m at {w["h"]} m, {self.near(*w["at"])[1] - min(w["rx"], w["ry"]):.0f} m from the road')
        return self
    def color(self):
        X, Y = self.X, self.Y; C = np.zeros((N, N, 3)); W = np.zeros((N, N)); near = []
        for id, p in self.pads(): near.append((box(X, Y, p), self.region(id).get('climate', 'spring')))
        s_of = [(self.near(*r['ring'])[0], r) for r in self.regions if 'ring' in r]; s_of.sort(key=lambda t: t[0]); D, i = cKDTree(self.road[:, :2]).query(np.stack([X.ravel(), Y.ravel()], 1)); D, S = D.reshape(N, N), self.s[i].reshape(N, N)
        if s_of:
            cuts = [(a[0] + b[0]) / 2 for a, b in zip(s_of, s_of[1:])]; idx = np.searchsorted(cuts, S)
            for n, (_, r) in enumerate(s_of): near.append((np.where(idx == n, D + 5, 999), r.get('climate', 'spring')))
        for o, c in near: w = np.exp(-(o + noise(X, Y, 14, 5) * 3) / 6.5); C += w[..., None] * np.array(CLIMATE.get(c, (150, 160, 120)), float); W += w
        C /= W[..., None] + 1e-9; rock = smooth(.6, .95, self.slope)[..., None]; C = mix(C, np.array([146., 140, 138]), rock); snow = smooth(self.h.max() * .8, self.h.max() * .97, self.h)[..., None]; C = mix(C, np.array([238., 240, 246]), snow * .6); beach = (smooth(4, 1.5, self.shore) * (self.h < 2.2))[..., None]; C = mix(C, np.array([226., 208, 168]), beach * .8)
        for w in self.lakes: C = np.where((lake(X, Y, w) < 0)[..., None], np.array([190., 214, 236] if w.get('frozen') else [96., 150, 178]), C)
        light = np.clip(.84 + (-self.gx * .6 + self.gy * .5) * .5, .4, 1.3); C = C * light[..., None]; sea = np.stack([np.interp(self.shore, [-30, 0], v) for v in ((58, 108), (96, 152), (138, 176))], -1); return np.where((self.shore > 0)[..., None], C, sea)
    def draw(self):
        k = 4; W = N * k; im = Image.fromarray(np.clip(self.color(), 0, 255).astype('u1')[::-1]).resize((W, W), Image.BICUBIC); g = ImageDraw.Draw(im); q = lambda x, y: ((x + SIZE / 2) / SIZE * W, (SIZE / 2 - y) / SIZE * W); m = W / SIZE
        try: F = lambda z: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', z); F(10)
        except OSError: F = lambda z: ImageFont.load_default()
        for id, p in self.pads(): g.polygon([q(*c) for c in corners(p)], outline=(40, 40, 60), width=3)
        for R in self.lanes.values(): g.line([q(x, y) for x, y in R[:, :2]], fill=(236, 226, 206), width=int(R[0, 3] * 2 * m), joint='curve'); g.line([q(x, y) for x, y in R[:, :2]], fill=(140, 120, 90), width=2)
        g.line([q(x, y) for x, y in self.road[:, :2]], fill=(66, 66, 78), width=int(5.2 * m), joint='curve'); g.line([q(x, y) for x, y in self.road[:, :2]], fill=(250, 236, 180), width=3)
        for s in range(0, int(self.s[-1]), 50): i = int(s / .5); a, b = q(*self.road[i, :2]); g.ellipse((a - 7, b - 7, a + 7, b + 7), fill=(255, 79, 31)); g.text((a + 10, b - 12), f'{s}', fill=(20, 20, 20), font=F(20))
        for r in self.regions:
            if 'ring' in r: a, b = q(*r['ring']); g.ellipse((a - 20, b - 20, a + 20, b + 20), outline=(255, 255, 255), width=6)
            a, b = q(*r['at']); t = f'{ORDER.index(r["id"]) + 1 if r["id"] in ORDER else "?"} {r["id"]} ({r["h"]:.0f} m)'; b0 = g.textbbox((a, b), t, font=F(34), anchor='mm'); g.rectangle((b0[0] - 8, b0[1] - 6, b0[2] + 8, b0[3] + 6), fill=(255, 255, 255)); g.text((a, b), t, fill=(20, 48, 111), font=F(34), anchor='mm')
        for f in self.found: a, b = q(*f['at']); g.polygon([(a, b - 14), (a + 14, b), (a, b + 14), (a - 14, b)], fill=(255, 220, 90), outline=(60, 40, 0)); g.text((a + 18, b - 12), f['id'], fill=(60, 30, 0), font=F(24))
        for n, R in self.lanes.items(): x, y = R[len(R) // 2, :2]; a, b = q(x, y); g.text((a + 8, b + 8), n, fill=(110, 60, 20), font=F(20))
        a, b = q(*self.L['start']); g.rectangle((a - 16, b - 16, a + 16, b + 16), fill=(15, 15, 18)); g.text((a + 22, b - 14), 'START', fill=(0, 0, 0), font=F(28)); base = os.path.splitext(self.path)[0]; im.resize((1600, 1600), Image.LANCZOS).save(base + '.map.png')
        w, hh = 1800, 420; im = Image.new('RGB', (w, hh), (250, 250, 252)); g = ImageDraw.Draw(im); X = lambda s: 40 + s / self.s[-1] * (w - 80); Y = lambda z: hh - 50 - z / 50 * (hh - 110)
        for z in range(0, 51, 10): g.line((40, Y(z), w - 40, Y(z)), fill=(215, 220, 232)); g.text((6, Y(z) - 8), f'{z}', fill=(90, 90, 110), font=F(14))
        g.line([(X(a), Y(b)) for a, b in zip(self.s, self.at(self.road[:, 0], self.road[:, 1], self.raw))], fill=(170, 190, 160), width=2); g.line([(X(a), Y(b)) for a, b in zip(self.s, self.road[:, 2])], fill=(20, 48, 111), width=4)
        for r in self.regions:
            if 'ring' in r: a = X(self.near(*r['ring'])[0]); g.line((a, 30, a, hh - 40), fill=(255, 79, 31), width=2); g.text((a + 4, 24 + 16 * (ORDER.index(r['id']) % 3 if r['id'] in ORDER else 0)), r['id'], fill=(20, 20, 30), font=F(14))
        im.save(base + '.profile.png')
    def view(self, what):
        """A quick look over the land from one point, by marching rays outward. Pins mark the regions."""
        if what == 'summit': x, y, _ = self.summit(); eye = self.summit(); w = self.region('workshop')['at']; look = (w[0], w[1], 3)
        elif what == 'opening': o = self.L['opening']; eye, look = o['eye'], o['look']
        elif what.startswith('ring:'): r = self.region(what[5:]); eye = (*r['ring'], float(self.at(*r['ring'])) + 3); look = (*r['at'], r['h'] + 3)
        else: v = [float(a) for a in what.split(',')]; eye = (v[0], v[1], float(self.at(v[0], v[1])) + v[2]); look = v[3:6]
        W, H, fov = 1200, 640, 62; f = W / 2 / math.tan(math.radians(fov / 2)); dx, dy = look[0] - eye[0], look[1] - eye[1]; yaw = math.atan2(dy, dx); hor = H / 2 - (eye[2] - look[2]) / math.hypot(dx, dy) * f if True else 0; hor = H / 2 - math.tan(math.atan2(eye[2] - look[2], math.hypot(dx, dy))) * f
        cols = np.arange(W); ang = (cols - W / 2) / f; col = self.color(); img = np.zeros((H, W, 3)); sky = np.linspace(0, 1, H)[:, None]; img[:] = (np.array([112, 152, 208]) * (1 - sky) + np.array([238, 224, 212]) * sky)[:, None, :]; low = np.full(W, H, float); depth = np.full((H, W), 1e9); t = 1.5; cy, sy = math.cos(yaw), math.sin(yaw)
        while t < 460:
            x, y = eye[0] + t * (cy + ang * sy), eye[1] + t * (sy - ang * cy); z = np.where((np.abs(x) < SIZE / 2 - 1) & (np.abs(y) < SIZE / 2 - 1), np.maximum(self.at(x, y), 0), 0); v = hor + (eye[2] - z) / t * f; i, j = np.clip(((x + SIZE / 2) / SIZE * N).astype(int), 0, N - 1), np.clip(((y + SIZE / 2) / SIZE * N).astype(int), 0, N - 1); c = col[j, i]; sea = np.array([72, 118, 160.]); c = np.where(((np.abs(x) >= SIZE / 2 - 1) | (np.abs(y) >= SIZE / 2 - 1))[:, None], sea, c); on = self.from_road[j, i] < 0; c = np.where(on[:, None], np.array([70, 70, 84.]), c); haze = 1 - math.exp(-t / 420); c = c * (1 - haze) + np.array([200, 210, 226]) * haze
            top = np.clip(v, 0, H).astype(int)
            for q in np.nonzero(top < low)[0]: a, b = top[q], int(low[q]); img[a:b, q] = c[q]; depth[a:b, q] = t; low[q] = a
            t += max(.35, t * .006)
        im = Image.fromarray(np.clip(img, 0, 255).astype('u1')); g = ImageDraw.Draw(im); F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 16) if os.path.exists('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf') else ImageFont.load_default()
        for r in self.regions + [dict(f, h=float(self.at(*f['at'])), small=1) for f in self.found]:
            px, py = r['at'][0] - eye[0], r['at'][1] - eye[1]; fw, rt = px * cy + py * sy, px * sy - py * cy
            if fw < 4: continue
            u = W / 2 + rt / fw * f; a, b = (hor + (eye[2] - z) / fw * f for z in (r['h'] + (3 if r.get('small') else 9), r['h'] + 1))
            if not 0 <= u < W or not 0 <= b < H + 200: continue
            seen = depth[int(np.clip(b, 0, H - 1)), int(u)] >= fw * .9; c = (255, 79, 31) if seen else (150, 150, 160)
            if r.get('small') and not seen: continue
            g.line((u, a, u, min(b, H)), fill=c, width=1 if r.get('small') else 3); g.text((u + 4, a - 8), r['id'] + ('' if seen else ' (behind)'), fill=(255, 255, 255) if seen else (225, 225, 230), font=F, stroke_width=2, stroke_fill=(20, 30, 60))
        im.save(os.path.splitext(self.path)[0] + '.view-' + what.replace(':', '-').replace(',', '_') + '.png')
    def grid(self):
        q = 256; k = ndimage.zoom(self.h, q / N, order=1); base = os.path.splitext(self.path)[0]; json.dump(dict(size=SIZE, n=q, h=[round(float(v), 2) for v in k.ravel()]), open(base + '.land.json', 'w'), separators=(',', ':'))

if __name__ == '__main__':
    path = sys.argv[1]; I = Island(path).check(); I.draw()
    for i, a in enumerate(sys.argv):
        if a == '--view': I.view(sys.argv[i + 1])
        if a == '--grid': I.grid()
    print(I.L.get('name', path)); print('\n'.join('  ' + n for n in I.notes)); print('PROBLEMS: ' + (str(len(I.problems)) if I.problems else 'none')); print('\n'.join('  - ' + n for n in I.problems))
    json.dump(dict(notes=I.notes, problems=I.problems), open(os.path.splitext(path)[0] + '.report.json', 'w'), indent=1)
