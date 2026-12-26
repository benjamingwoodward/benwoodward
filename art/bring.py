"""Takes the models of the chapters (chapters/build, made with chapters/place.py) onto the island.

    python art/bring.py harbor arctic       brings these, in addition to those that are here already
    python art/bring.py --out harbor        takes one out again
    python art/bring.py                     brings all that are here once more

What it does with a pack `<id>`: writes it as build/ch_<id> (a chapter may be called like a finished place, for example `market`), turns its list of trees into spots of the
engine's own trees, gives glass the name that the engine looks for, and puts finished places aside that the chapter has brought along itself.
Then it notes in build/occupied.npz where the chapters stand, so that no grass and no tree of the woods grows through them. build.sh does the rest."""
import json, os, re, shutil, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); BUILD = os.path.join(HERE, 'build'); WEB = os.environ.get('WEB') or os.path.join(HERE, 'build', 'world'); FROM = os.environ.get('FROM') or os.path.join(HERE, 'chapters', 'build'); ASIDE = os.path.join(BUILD, 'aside'); LIST = os.path.join(BUILD, 'chapters.json')
OLD = 'isles start child shed shop hack finish pure redo top valley town river market church west forest sauna bridge animals'.split()
MINE = 'isles town river market church west forest sauna bridge shed'.split()                                   # finished places that stand in this copy without a chapter
# what grows for the names of place.py: kind in the engine, its height for size 1, and which individuals (see look/trees/species.js)
KINDS = dict(pine=('tree_pine', 6.8, None), spruce=('tree_spruce', 7.4, None), birch=('tree_birch', 6.2, None), oak=('tree_oak', 5.4, None), palm=('tree_palm', 6.8, None), poplar=('tree_poplar', 7.6, None),
             mesquite=('tree_mesquite', 3.5, None), cherry=('tree_oak', 4.2, (3, 4)), bush=('bush_bush', 1.15, None))
CAMERAS = os.path.join(HERE, 'views.json')            # what fills the land between the chapters does not stand in front of the cameras that are listed here
FILLERS = ('between',)
SOLID = 2.4                                            # meters above the ground: what is higher than this lets something grow below it

def brought(id):
    """Finished places that a chapter has put onto the map itself."""
    J = json.load(open(os.path.join(FROM, id + '.json'))); found = {o for o in OLD if any(n.startswith(o + '_') for n in J['nodes'])}; src = os.path.join(FROM, '..', 'places', id + '.py')
    if os.path.exists(src): found |= {o for o in OLD if re.search(r"bring\(\s*['\"]%s['\"]" % o, open(src).read())} | ({o for o in OLD if o in open(src).read()} if re.search(r"for \w+ in .*bring\(", open(src).read(), re.S) and 'river' in open(src).read() else set())
    return found

def clear_sight(p, near=3.2, share=.1):
    """Takes rails and rocks away that stand right in front of a camera of the paintings (closer than `near` meters), or hide the middle or more than `share` of the picture on the first half of the way."""
    views = [v for v in json.load(open(CAMERAS))['paintings'] if v['eye'][2] <= 60]; d = p.data.get('static')
    if d is None or not views: return
    of, _ = p.bodies(d['P']); T = d['P'].reshape(-1, 3, 3).astype(float); w = [(a, b) for a in np.linspace(0, 1, 6) for b in np.linspace(0, 1 - a, 6)]; S = np.stack([T[:, 0] + a * (T[:, 1] - T[:, 0]) + b * (T[:, 2] - T[:, 0]) for a, b in w], 1); gone = {}
    for v in views:
        e, to = np.array(v['eye'], float), np.array(v['look'], float); f = to - e; far = np.linalg.norm(f); f /= far; r = np.cross(f, (0, 0, 1)); r /= max(np.linalg.norm(r), 1e-6); u = np.cross(r, f); k = 1 / np.tan(np.radians(v.get('fov', 40) / 2))
        q = S - e; z = q @ f; x, y = q @ r * k / np.maximum(z, .05), q @ u * k / np.maximum(z, .05); seen = (z > .05) & (abs(x) < 1) & (abs(y) < 1); touch = (seen & (np.linalg.norm(q, axis=2) < min(near, .3 * far))).any(1); before = seen & (z < .5 * far)
        for b in np.unique(of[touch]): gone.setdefault(int(b), []).append(v['out'].split('/')[-1][:-4])
        for b in np.unique(of[before.any(1)]):
            m = of == b; X, Y = np.clip(x[m][before[m]], -1, 1), np.clip(y[m][before[m]], -1, 1); cells = len(np.unique(((X + 1) * 12).astype(int) * 100 + ((Y + 1) * 12).astype(int))) / 576; middle = (np.hypot(X, Y) < .12).any()
            if cells > share or middle: gone.setdefault(int(b), []).append(v['out'].split('/')[-1][:-4])
    if gone:
        on = np.repeat(~np.isin(of, list(gone)), 3); p.data['static'] = {k: v[on] for k, v in d.items()}
        for b, who in sorted(gone.items(), key=lambda g: -np.ptp(d['P'].reshape(-1, 3, 3)[of == g[0]].reshape(-1, 3), axis=0).max())[:12]: q = d['P'].reshape(-1, 3, 3)[of == b].reshape(-1, 3); print('  out of the picture:', *q.mean(0).round(1), 'size', *np.ptp(q, axis=0).round(1), '|', ' '.join(dict.fromkeys(who)))
        print(f'  {len(gone)} pieces left out for the paintings')

def calm_rock(p, least=40, wide=5, light=.62, color=.7, most=60):
    """Rock that is modeled out of many leaning triangles: neighbors share their light and most of their color. Then the form is told by strokes and not by a pattern of triangles.
    light, color: how much of it is shared. Sharp ridges stay sharp. Only for bodies of more than `least` triangles that are more than `wide` meters large, and for triangles of less than `most` square meters."""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    d = p.data.get('static')
    if d is None: return
    T = d['P'].reshape(-1, 3, 3).astype(float); c = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); area = np.linalg.norm(c, axis=1) / 2; n = c / np.maximum(2 * area, 1e-9)[:, None]; mat = d['mat'][::3]
    on = np.flatnonzero(np.isin(mat, (5, 7, 14)) & (area > .05) & (area < most) & ~d['small'][::3].astype(bool))
    if len(on) < least: return
    _, at = np.unique(np.round(T[on].reshape(-1, 3) / .03).astype(np.int64), axis=0, return_inverse=True); at = at.ravel().reshape(-1, 3); m = at.max() + 1
    of = connected_components(coo_matrix((np.ones(len(at) * 2), (np.r_[at[:, 0], at[:, 0]], np.r_[at[:, 1], at[:, 2]])), (m, m)), False)[1][at[:, 0]]; good = np.zeros(len(on), bool)
    for b in np.flatnonzero(np.bincount(of) >= least):
        w = of == b; q = T[on[w]].reshape(-1, 3); ways = len(np.unique(np.round(n[on[w]] / .2), axis=0)); stone = area[on[w]][mat[on[w]] == 5].sum() / area[on[w]].sum()
        good[w] = np.ptp(q, axis=0).max() > wide and stone > .25 and ways > min(60, .3 * w.sum())                      # walls and terraces look only into a few directions, roofs under snow are no rock
    on, at = on[good], at[good]
    if not len(on): return
    N, A = n[on], area[on]; share = np.zeros((m, 3)); [np.add.at(share, at[:, k], N * A[:, None]) for k in range(3)]; share /= np.maximum(np.linalg.norm(share, axis=1), 1e-9)[:, None]
    new = N[:, None] * (1 - light) + share[at] * light * np.clip((np.einsum('ijk,ik->ij', share[at], N) - .35) / .4, 0, 1)[:, :, None]; new /= np.linalg.norm(new, axis=2)[:, :, None]; i = (on[:, None] * 3 + np.arange(3)).ravel(); out = {k: v.copy() for k, v in d.items()}; out['N'][i] = new.reshape(-1, 3)
    for kind in (5, 14):                               # snow is white anyway
        w = mat[on] == kind
        if not w.any(): continue
        C, a, q = d['C'][on[w] * 3].astype(float), A[w][:, None], at[w]
        for _ in range(2):
            total, weight = np.zeros((m, 3)), np.zeros((m, 1)); [(np.add.at(total, q[:, k], C * a), np.add.at(weight, q[:, k], a)) for k in range(3)]; C = C * (1 - color) + (total / np.maximum(weight, 1e-9))[q].mean(1) * color
        out['C'][(on[w][:, None] * 3 + np.arange(3)).ravel()] = np.repeat(C, 3, 0)
    p.data['static'] = out; print(f'  {len(on)} triangles of rock made calm')

def outward(p, least=.015):
    """Every facet is painted on one side only, as on the live island, and the page of the plan draws both. A facet that is turned the wrong way is a hole in the painting: one looks through it at the far wall or at the sky.
    So each one is asked how much of the sky its front sees and how much its back. If only the back sees any, it is turned around. The light on the snow in front of the cabin (spill) stays as it is: more of it looks like planks."""
    import bpy, island; from mathutils import Vector; from mathutils.bvhtree import BVHTree
    names = [n for n in p.data if len(p.data[n]['P']) and n != 'spill']; rest = {n: np.array(p.nodes[n]['rest'], float) if n in p.nodes and 'rest' in p.nodes[n] else np.eye(4) for n in names}
    T = np.concatenate([(p.data[n]['P'].astype(float) @ rest[n][:3, :3].T + rest[n][:3, 3]).reshape(-1, 3, 3) for n in names]); of = np.concatenate([np.full(len(p.data[n]['P']) // 3, i) for i, n in enumerate(names)]); at = np.concatenate([np.arange(len(p.data[n]['P']) // 3) for n in names])
    rock = np.concatenate([np.isin(p.data[n]['mat'][::3], (5, 7, 14)) & ~p.data[n]['small'][::3].astype(bool) for n in names]); N = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); a = np.linalg.norm(N, axis=1) / 2; N /= np.maximum(2 * a, 1e-12)[:, None]; C = T.mean(1)
    tree = BVHTree.FromPolygons(T.reshape(-1, 3).tolist(), np.arange(len(T) * 3).reshape(-1, 3).tolist(), all_triangles=True); q = np.random.default_rng(3); D = q.normal(size=(400, 3)); D /= np.linalg.norm(D, axis=1)[:, None]; D = D[D[:, 2] > -.15][:64]; far = np.array([.3, .8, 1.6, 3, 5, 8, 12, 18, 26, 40])[:, None]
    def sky(i, side, enough=1e9):
        """How many of the rays from this side of a facet reach the sky, and out of how many."""
        o = C[i] + N[i] * (.002 * side); up = D @ N[i] * side; n = free = 0
        for d in D[up > .05]:
            n += 1
            if tree.ray_cast(Vector(o), Vector(d), 120)[0] is not None: continue
            w = o + d * far
            if (np.asarray(island.ground(w[:, 0], w[:, 1])) > w[:, 2]).any(): continue
            free += 1
            if free >= enough: break
        return free / max(n, 1)
    wrong = []
    for i in np.flatnonzero(a > least):
        big = rock[i] and a[i] > .25; front = sky(i, 1, 1e9 if big else 1)
        if front > (.5 if big else 0): continue
        back = sky(i, -1)
        if back > (.12 if big else .3) and front < .4 * back: wrong.append(i)
    for k, n in enumerate(names):
        w = at[[i for i in wrong if of[i] == k]] if wrong else []
        if not len(w): continue
        d = p.data[n] = {key: v.copy() for key, v in p.data[n].items()}; two, three = w * 3 + 1, w * 3 + 2
        for v in d.values(): v[two], v[three] = v[three].copy(), v[two].copy()
        P = d['P'].reshape(-1, 3, 3)[w]; g = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); M = d['N'].reshape(-1, 3, 3)[w]; turn = np.einsum('ijk,ik->i', M, g) < 0; j = (w[turn][:, None] * 3 + np.arange(3)).ravel(); d['N'][j] = -d['N'][j]
    if wrong: print(f'  {len(wrong)} facets ({a[wrong].sum():.0f} m2) showed their back, turned around')

def rough_rock(p, long=3.2, deep=.6, clear=(1.2, 4.)):
    """The massif is modeled in facets of up to fifty square meters. From the summit such a facet is one flat piece of light or shade, so large facets of stone are cut into small ones
    and get ribs and gullies that run down, as on the walls of the canyon. Only inward (the snow on the ledges stays on top), not at the border of the stone and not close to anything that hangs on it."""
    from scipy.spatial import cKDTree
    d = p.data['static']; T = d['P'].reshape(-1, 3, 3).astype(float); mat, small = d['mat'][::3], d['small'][::3].astype(bool); area = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1) / 2
    of = np.flatnonzero((mat == 5) & ~small & (area > 2.5)); V = T[of]; q = np.random.default_rng(7)
    things = np.concatenate([T.mean(1)[~np.isin(mat, (5, 7, 14)) | small]] + [d2['P'][::3] @ np.array(p.nodes[n]['rest'])[:3, :3].T + np.array(p.nodes[n]['rest'])[:3, 3] for n, d2 in p.data.items() if n != 'static'])
    for _ in range(7):
        far = np.linalg.norm(V - np.roll(V, -1, 1), axis=2) > long; many = far.sum(1)
        if not many.any(): break
        out, src = [V[many == 0]], [of[many == 0]]
        for k in (1, 2, 3):
            w = np.flatnonzero(many == k)
            if not len(w): continue
            go = (np.argmax(far[w], 1) if k == 1 else (np.argmin(far[w], 1) + 1) % 3 if k == 2 else np.zeros(len(w), int)); A, B, C = (V[w, (go + j) % 3] for j in range(3)); AB, BC, CA = (A + B) / 2, (B + C) / 2, (C + A) / 2
            for tri in {1: [(A, AB, C), (AB, B, C)], 2: [(AB, B, BC), (A, AB, BC), (A, BC, C)], 3: [(A, AB, CA), (AB, B, BC), (CA, BC, C), (AB, BC, CA)]}[k]: out.append(np.stack(tri, 1)); src.append(of[w])
        V, of = np.concatenate(out), np.concatenate(src)
    _, at = np.unique(np.round(V.reshape(-1, 3) / .01).astype(np.int64), axis=0, return_inverse=True); at = at.ravel().reshape(-1, 3); m = at.max() + 1; X = np.zeros((m, 3)); X[at.ravel()] = V.reshape(-1, 3)
    faces = lambda V: np.cross(V[:, 1] - V[:, 0], V[:, 2] - V[:, 0])
    def shared(n):
        s = np.zeros((m, 3)); [np.add.at(s, at[:, k], n) for k in range(3)]; return s / np.maximum(np.linalg.norm(s, axis=1), 1e-9)[:, None]
    e = np.sort(np.stack([at, np.roll(at, -1, 1)], 2).reshape(-1, 2), 1); u, times = np.unique(e, axis=0, return_counts=True); free = np.ones(m); free[u[times == 1].ravel()] = 0
    way = np.linspace(0, np.pi, 9, False) + q.uniform(0, .3, 9); wave = np.r_[q.uniform(2.6, 4.2, 5), q.uniform(5, 9, 4)]; phase = q.uniform(0, 6.3, 9); lean = q.uniform(-.45, .45, 9)
    ribs = lambda X, on, more=0: sum(np.sin(6.283 / wave[i] * (X[:, 0] * np.cos(way[i]) + X[:, 1] * np.sin(way[i]) + X[:, 2] * lean[i]) + phase[i] + more) for i in on) / np.sqrt(len(on) / 2)
    away = np.clip((cKDTree(things).query(X)[0] - clear[0]) / (clear[1] - clear[0]), 0, 1); dent = np.clip(.62 * ribs(X, range(9)) - .55, -1.5, .1) * deep * free * away; X += shared(faces(V)) * dent[:, None]
    V = X[at]; n = faces(V); a = np.linalg.norm(n, axis=1); n /= np.maximum(a, 1e-9)[:, None]; N = n[:, None] * .6 + shared(n * a[:, None])[at] * .4; N /= np.linalg.norm(N, axis=2)[:, :, None]
    c = V.mean(1); tint = 1 + .20 * np.clip(ribs(c, range(5), 1.7), -1.2, 1.2) + q.uniform(-.09, .09, len(c)); warm = .10 * np.clip(ribs(c, range(5, 9), .6), -1, 1); hue = np.stack([1 + warm, np.ones(len(c)), 1 - warm], 1)
    keep = np.ones(len(T), bool); keep[of] = False; keep = np.repeat(keep, 3); i = np.repeat(of * 3, 3); new = {k: v[i] for k, v in d.items()}; new['P'] = V.reshape(-1, 3).astype('f4'); new['N'] = N.reshape(-1, 3).astype('f4'); new['C'] = np.clip(new['C'] * np.repeat(tint[:, None] * hue, 3, 0), 0, 1).astype(d['C'].dtype)
    p.data['static'] = {k: np.concatenate([v[keep], new[k]]) for k, v in d.items()}; print(f'  massif: {len(np.unique(of))} facets of stone became {len(of)}')

# Trees that came along with places of the first island and stand in the middle of a new picture: chapter, x, y, and where to instead (None: gone)
STEPS = [('arctic', -3.8, -45.0, None),               # the birch in front of the open door
         ('arctic', -7.0, -44.0, None),               # the spruce in front of a lantern
         ('arctic', -9.5, -31.2, None), ('arctic', -8.7, -34.6, None)]            # and two beside the way to it: the snow is empty there
# What a single picture has to do without gets a node of its own: chapter, name, x0, x1, y0, y1. See WITHOUT in paint/acts.mjs
APART = [('market', 'stall', 41.4, 45.8, 95.2, 99.8)]  # the roof of this stall lies right below the camera of the ring
# Light that only the painting needs: chapter, x, y, z, how far it reaches, its color, how strong
LIGHTS = [('city', 1.2, 67.6, 38.2, 9.5, '#e6ecff', 1.5), ('city', 4.6, 66.4, 35.4, 7.5, '#ffe6c4', .9)]            # the robot is the subject: one soft light from the road
def apart(id, p):
    for who, name, x0, x1, y0, y1 in APART:
        if who != id: continue
        d = p.data['static']; of, m = p.bodies(d['P']); on = (m[:, 0] > x0) & (m[:, 0] < x1) & (m[:, 1] > y0) & (m[:, 1] < y1) & (np.bincount(of, minlength=len(m)) < 3000); on = np.repeat(on[of], 3)
        p.data[name] = {k: v[on] for k, v in d.items()}; p.data['static'] = {k: v[~on] for k, v in d.items()}; p.nodes[name] = dict(at=[0, 0, 0], rot=[0, 0, 0], parent=None, rest=np.eye(4).tolist()); print(f'  {name}: {on.sum() // 3} triangles apart')
    for who, x, y, z, r, col, k in LIGHTS:
        if who == id: p.meta['lamps'].append(dict(node='static', at=[x, y, z], r=r, c=[round(float(v), 4) for v in lin(col)], p=k, size=.01, halo=0, down=0))
lin = lambda c: [v / 12.92 if (v := int(c[i:i + 2], 16) / 255) <= .04045 else ((v + .055) / 1.055) ** 2.4 for i in (1, 3, 5)]
def warm_line(p, top='#ffa27d', side='#ff8c58', lamp='#ffb866', step=4.5):
    """The line of light along the road: almost white (#fff3de) where it is brightest, the color of lit windows (#ffd292) on its sides, and a soft glow on the snow and the road beside it.
    What shines comes out much lighter and yellower than its paint, so the paint is redder than that."""
    import island; S = {c['id']: (c['from'], c['to']) for c in island.L['chapters']}; ways = {n: np.array(p.nodes[n]['at'][:2]) for n in p.nodes if n.startswith('way_')}
    for n in ways:
        d = p.data[n]; up = d['N'][:, 2:3] > .45; d['C'][:] = np.where(up, lin(top), lin(side))
        for l in p.meta['lamps']:
            if l['node'] == n: l.update(c=[round(v, 4) for v in lin(lamp)], p=l['p'] * 1.25)
    for s in np.arange(4, 1337, step):
        id = next((k for k, (a, b) in S.items() if a <= s < b), None); mine = [n for n in ways if n[4:].rstrip('2') == {'workshop': 'home', 'market': 'home'}.get(id, id)]
        if not mine: continue
        x, y, z, _ = island.road_at(float(s)); n = min(mine, key=lambda k: np.hypot(*(ways[k] - (x, y)))); at = p.nodes[n]['at']
        p.meta['lamps'].append(dict(node=n, at=[round(float(v), 3) for v in (x - at[0], y - at[1], z + 1.7 - at[2])], r=8.5, c=[round(v, 4) for v in lin(lamp)], p=2.4, size=.01, halo=0, down=0))
# A chapter that is a whole town comes in two halves. From afar the browser draws a place as one shape (see sight.js), so while the car is in one half, the other half costs hardly anything.
# there: which bodies belong to the second one (its name). parts: how its moving parts begin that rest nowhere in particular. stay: points that belong to the first one wherever they are
HALVES = {'arctic': dict(name='snowtown', there=lambda x, y: (y < 12.6) & (x > 9) | (x > 3) & (y < -30.4) & (y > -39), parts=('skate',), stay=('husky',))}
def halve(id, p):
    import copy; two = HALVES[id]; there = two['there']; q = copy.deepcopy(p); acts = p.meta.get('acts', []); at = lambda n: np.array(p.nodes[p.top(n)]['rest'])[:3, 3]
    second = {n for n in p.nodes if n != 'static' and (n.startswith(two['parts']) or np.hypot(*at(n)[:2]) > .01 and bool(there(*at(n)[:2])))}
    for one, mine, yes in ((p, set(p.nodes) - second, False), (q, second | {'static'}, True)):
        for n in set(one.nodes) - mine: one.nodes.pop(n); one.data.pop(n, None)
        d = one.data['static']; of, middle = one.bodies(d['P']); on = np.repeat((there(middle[:, 0], middle[:, 1]) == yes)[of], 3); one.data['static'] = {k: v[on] for k, v in d.items()}
        def here(t): n = t.get('node', 'static'); return n in mine if n != 'static' else (bool(there(*t['at'][:2])) and not str(t.get('id', '')).startswith(two['stay'])) == yes
        for key in ('lamps', 'windows', 'panels', 'solids', 'spots', 'floors'): one.meta[key] = [t for t in one.meta[key] if here(t)]
    p.meta['acts'] = [a for a in acts if a['node'] not in second]; q.meta['acts'] = [{**a, 'when': id if a.get('when') == 'ring' else a.get('when')} for a in acts if a['node'] in second]      # its stop is that of the chapter
    return two['name'], q

def aside(id, spots):
    import island; out = []
    for s in spots:
        go = next((a for a in STEPS if a[0] == id and s['id'].startswith('tree_') and abs(s['at'][0] - a[1]) + abs(s['at'][1] - a[2]) < .4), 0)
        if go: print('  steps aside:', s['id'], [round(v, 1) for v in s['at']], '->', go[3])
        if go and go[3] is None: continue
        if go: x, y = go[3]; s = {**s, 'at': [x, y, s['at'][2] + float(island.ground(x, y)) - float(island.ground(*s['at'][:2]))]}
        out.append(s)
    return out

def convert(id):
    from pack import Pack; import island, sight
    p = Pack.read(os.path.join(FROM, id)); p.rename(lambda n: re.sub(r'^(\w+?)_clear', r'clear_\1', n) if '_clear' in n else n); q = np.random.default_rng(sum(map(ord, id))); missing = {}
    if id in FILLERS: clear_sight(p)
    outward(p); calm_rock(p, **(dict(light=.88, color=.85, most=3000) if id == 'mountains' else {})); apart(id, p); id == 'mountains' and (rough_rock(p), outward(p)); id == 'observatory' and warm_line(p); p.meta['spots'] = aside(id, p.meta.get('spots', []))
    for kind, x, y, z, k, turn in p.meta.pop('trees', []):
        if kind not in KINDS: missing[kind] = missing.get(kind, 0) + 1; continue
        name, high, some = KINDS[kind]; more = dict(n=int(q.choice(some)), season='spring') if some else dict(season=sight.season(kind, x, y, z, island.season_at(x, y))); more = {**more, 'season': 'summer'} if kind in ('palm', 'mesquite', 'poplar') else more
        h = float(island.ground(x, y)); p.spot(name, x, y, max(h, z if z - h < 6 else h) - (.05 if name[0] == 't' else 0), h=round(high * k * float(q.uniform(.93, 1.07)), 2), turn=round(float(turn), 2), **more)
    if missing: print('  no such trees here:', missing)
    if id in FILLERS: p.meta['spots'] = sight.thin(p.meta['spots'], id); gone = sight.hiding(p.meta['spots']); p.meta['spots'] = [s for i, s in enumerate(p.meta['spots']) if i not in gone]; gone and print('  trees out of the picture:', gone)
    for w in p.meta.get('windows', []): w['lit'] = 1 if w['lit'] >= .95 else w['lit']                            # a single dark pane in a small house is a mistake, in a tower it is life
    p.meta.pop('later', None); p.meta['later'] = False
    if id in HALVES: name, q = halve(id, p); q.write('ch_' + name)
    p.write('ch_' + id); off = [n for n in p.nodes if n != 'static']; print(f'  {len(off)} parts that move, {len(p.meta.get("acts", []))} acts')

def halves(ids): return [k for id in ids for k in ((id, HALVES[id]['name']) if id in HALVES else (id,))]
def occupied(ids):
    """How much of the ground is under a chapter: 1 where something stands or lies, on the grid of the island."""
    import island; from PIL import Image, ImageDraw; from scipy.ndimage import distance_transform_edt
    N, S = island.N, island.SIZE; im = Image.new('L', (N, N)); pen = ImageDraw.Draw(im); at = lambda v: (v + S / 2) / S * N
    for id in halves(ids):
        A, J = np.load(os.path.join(BUILD, f'ch_{id}.npz')), json.load(open(os.path.join(BUILD, f'ch_{id}.json')))
        for n, info in J['nodes'].items():
            if n + '/P' not in A or n.startswith('clear'): continue
            M = np.array(info['rest']); T = (A[n + '/P'] @ M[:3, :3].T + M[:3, 3]).reshape(-1, 3, 3); m = T.mean(1); h = np.asarray(island.ground(m[:, 0], m[:, 1])); near = (T[:, :, 2].min(1) - h < SOLID) & (T[:, :, 2].max(1) - h > .015); up = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); flat = np.abs(up[:, 2]) > 1e-5
            for t in at(T[near & flat][:, :, :2]): pen.polygon([tuple(c) for c in t], fill=255)
    on = np.array(im) > 127; far = distance_transform_edt(~on) * S / N; np.savez(os.path.join(BUILD, 'occupied.npz'), far=far.astype('f4')); print(f'{on.mean() * S * S:.0f} m2 of ground lie under chapters')

if __name__ == '__main__':
    arg = [a for a in sys.argv[1:] if not a.startswith('--')]; now = json.load(open(LIST)) if os.path.exists(LIST) else []; os.makedirs(ASIDE, exist_ok=True)
    if '--out' in sys.argv:
        for id in halves(arg):
            for f in (f'ch_{id}.npz', f'ch_{id}.json'): os.path.exists(os.path.join(BUILD, f)) and os.remove(os.path.join(BUILD, f))
            for f in (f'ch_{id}.bin', f'ch_{id}.json'): g = os.path.join(WEB, 'models', f); os.path.exists(g) and os.remove(g)
        now = [n for n in now if n not in arg]
    else: now = sorted(set(now) | set(arg)); [(print(id), convert(id)) for id in (arg or now)]
    gone = set().union(*[brought(id) for id in now]) if now else set()
    for name in MINE:                                  # a finished place stands on the map once: with its chapter, or by itself
        a, b = (os.path.join(d, name) for d in (BUILD, ASIDE)); src, to = (a, b) if name in gone else (b, a); web = os.path.join(WEB, 'models', name)
        for e in ('.npz', '.json'):
            if os.path.exists(src + e): shutil.move(src + e, to + e)
        if name in gone: [os.remove(web + e) for e in ('.bin', '.json') if os.path.exists(web + e)]
    json.dump(now, open(LIST, 'w')); print('here now:', ', '.join(now) or 'no chapter', '| put aside:', ', '.join(n for n in MINE if n in gone) or 'nothing'); occupied(now)
