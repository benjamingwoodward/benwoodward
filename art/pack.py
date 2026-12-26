"""Finished models as plain numbers: read them, move them, cut them, put them together and write them again. Without Blender, so it takes a second.

    p = Pack.read('/path/build/town')          the .npz and the .json that kit.py writes
    p.move(turn, by, about)                    turns it around the point `about` and carries that point to `by`
    p.keep(lambda x, y: ...)                   only bodies, lamps, spots... whose middle passes the test
    p.write('town')                            into build/
"""
import json, math, os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); BUILD = os.path.join(HERE, 'build'); KEYS = ('P', 'N', 'C', 'gloss', 'glow', 'mat', 'small'); LISTS = ('lamps', 'windows', 'panels', 'solids', 'spots', 'floors'); WAYS = ('ax', 'f', 'r', 'u', 'n')
def spin(turn): a = math.radians(turn); return np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1.]])

class Pack:
    def __init__(self, nodes=None, data=None, meta=None): self.nodes, self.data, self.meta = nodes or {}, data or {}, meta or {**{k: [] for k in LISTS}, 'alone': False, 'later': False}
    @classmethod
    def read(cls, path):
        J = json.load(open(path + '.json')); A = np.load(path + '.npz'); nodes = J.pop('nodes'); data = {n: {k: A[f'{n}/{k}'] for k in KEYS} for n in nodes if n + '/P' in A}; J = {**{k: [] for k in LISTS}, **J}; return cls(nodes, data, J)
    def count(self): return sum(len(d['P']) for d in self.data.values()) // 3
    def top(self, n):
        while self.nodes[n]['parent'] not in (None, 'static'): n = self.nodes[n]['parent']
        return n

    def move(self, turn=0, by=(0, 0, 0), about=(0, 0, 0), k=1.):
        R = spin(turn); by, about = np.array(by, float), np.array(about, float); M = np.eye(4); M[:3, :3] = R * k; M[:3, 3] = by - (R * k) @ about; place = lambda p: [round(float(v), 3) for v in M[:3, :3] @ np.array(p, float) + M[:3, 3]]
        for n, info in self.nodes.items():
            if n == 'static': continue
            info['rest'] = (M @ np.array(info['rest'], float)).tolist()
            if info['parent'] in (None, 'static'): info['at'] = [float(v) for v in M[:3, :3] @ np.array(info['at'], float) + M[:3, 3]]; info['rot'] = [info['rot'][0], info['rot'][1], info['rot'][2] + turn]
        if 'static' in self.data: d = self.data['static']; d['P'] = (d['P'] @ M[:3, :3].T + M[:3, 3]).astype('f4'); d['N'] = (d['N'] @ R.T).astype('f4')
        for key in LISTS:
            for q in self.meta[key]:
                if q.get('node', 'static') != 'static': continue
                q['at'] = place(q['at'])
                for w in WAYS:
                    if isinstance(q.get(w), (list, tuple)): q[w] = [round(float(v), 4) for v in R @ np.array(q[w], float)]
        return self

    def bodies(self, P):
        """Which connected body each triangle belongs to, and the middle of each body."""
        from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
        _, at = np.unique(np.round(P / .004).astype(np.int64), axis=0, return_inverse=True); C = at.ravel().reshape(-1, 3); n = C.max() + 1; of = connected_components(coo_matrix((np.ones(len(C) * 2), (np.r_[C[:, 0], C[:, 1]], np.r_[C[:, 1], C[:, 2]])), (n, n)), False)[1][C[:, 0]]; _, of = np.unique(of, return_inverse=True); of = of.ravel()
        T = P.reshape(-1, 3, 3).mean(1); m = of.max() + 1; middle = np.stack([np.bincount(of, T[:, i], m) for i in range(3)], 1) / np.bincount(of, minlength=m)[:, None]; return of, middle
    def keep(self, test):
        """test(x, y): arrays to a mask."""
        T = lambda p: bool(np.asarray(test(np.array([p[0]]), np.array([p[1]])))[0]); gone = {n for n in self.nodes if n != 'static' and not T(np.array(self.nodes[self.top(n)]['rest'])[:3, 3])}
        if 'static' in self.data:
            of, middle = self.bodies(self.data['static']['P']); on = np.repeat(np.asarray(test(middle[:, 0], middle[:, 1]))[of], 3); self.data['static'] = {k: v[on] for k, v in self.data['static'].items()}
            if not on.any(): del self.data['static']
        for n in gone: self.nodes.pop(n); self.data.pop(n, None)
        for key in LISTS: self.meta[key] = [q for q in self.meta[key] if (q.get('node', 'static') in self.nodes if q.get('node', 'static') != 'static' else T(q['at']))]
        return self

    def rename(self, name):
        """name(old) -> new, for all nodes but `static`."""
        new = {n: n if n == 'static' else name(n) for n in self.nodes}; self.nodes = {new[n]: dict(i, parent=new.get(i['parent'], i['parent'])) for n, i in self.nodes.items()}; self.data = {new.get(n, n): d for n, d in self.data.items()}
        for key in LISTS + ('acts',):
            for q in self.meta.get(key, []): q['node'] = new.get(q.get('node', 'static'), 'static') if key != 'acts' else new.get(q['node'], q['node'])
        return self
    def join(self, other, prefix=''):
        if prefix: other.rename(lambda n: prefix + n)
        for n, i in other.nodes.items():
            if n == 'static': self.nodes.setdefault('static', dict(at=[0, 0, 0], rot=[0, 0, 0], parent=None, rest=np.eye(4).tolist()))
            else: self.nodes[n] = i
        for n, d in other.data.items(): self.data[n] = {k: np.concatenate([self.data[n][k], d[k]]) for k in KEYS} if n in self.data else d
        for key in LISTS: self.meta[key] += other.meta[key]
        return self
    def add(self, P, N, C, mat, gloss=0, glow=0, small=False):
        """Triangles for the still part. P: corners (n, 3), N: normals, C: colors in linear light, mat: number of the material."""
        n = len(P); full = lambda v, t: np.full(n, v, t); d = dict(P=np.asarray(P, 'f4'), N=np.asarray(N, 'f4'), C=np.asarray(C, 'f4'), gloss=full(gloss, 'f4'), glow=full(glow, 'f4'), mat=full(mat, 'u1'), small=full(small, '?'))
        return self.join(Pack({'static': dict(at=[0, 0, 0], rot=[0, 0, 0], parent=None, rest=np.eye(4).tolist())}, {'static': d}))
    def spot(self, id, x, y, z, **more): self.meta['spots'].append(dict(id=id, node='static', at=[round(float(v), 3) for v in (x, y, z)], f=[0, 1, 0], **more)); return self

    def write(self, name, where=BUILD):
        os.makedirs(where, exist_ok=True); self.nodes.setdefault('static', dict(at=[0, 0, 0], rot=[0, 0, 0], parent=None, rest=np.eye(4).tolist()))
        np.savez(os.path.join(where, name + '.npz'), **{f'{n}/{k}': v for n, d in self.data.items() for k, v in d.items()}); json.dump(dict(nodes=self.nodes, **self.meta), open(os.path.join(where, name + '.json'), 'w'))
        print(f'{name}: {self.count()} triangles, {len(self.nodes)} nodes, ' + ', '.join(f'{len(self.meta[k])} {k}' for k in LISTS if self.meta[k]))
