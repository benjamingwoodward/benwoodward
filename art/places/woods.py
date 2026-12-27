"""The woods of the island: spots for every tree and bush that belongs to no place. A quick scatter by climate, in groups with gaps, not yet a composition.

    python places/woods.py [--many 1500]          writes build/grove
"""
import json, math, os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import numpy as np
from collections import Counter
import island
from island import CLIMATES, FOOTPRINT, KINDS, LAKES, REGIONS, SIZE, from_road, from_shore, ground, inside_box, lanes, noise, plots, sample, to_old, BLOCK
import lay, sight
from pack import Pack

# per climate: trees and bushes with how often they come, and how dense the wood is (0 to 1)
GROW = dict(
    coast=(dict(birch=4, pine=5, oak=2, cherry=2), dict(grass=5, parsley=4, lupin=4, rose=2, bush=2), .45),
    spring=(dict(birch=6, oak=4, spruce=1), dict(lupin=5, parsley=5, grass=4, bush=3, rose=1), .62),
    summer=(dict(oak=5, birch=4, spruce=2), dict(fireweed=4, grass=5, rose=2, bush=3, sunflower=1), .55),
    winter=(dict(spruce=11, pine=2), dict(juniper=2, sapling=3), .75),
    alpine=(dict(spruce=9, pine=4), dict(juniper=3, heather=4, fern=3, grass=3, sapling=4), .62),
    campus=(dict(birch=5, oak=6, poplar=3), dict(heather=2, grass=4, fern=2, fireweed=2, bush=2), .5),
    desert=(dict(mesquite=6), dict(grass=12, juniper=1), .10),
    night=(dict(oak=4, birch=3, pine=3), dict(grass=4, bush=4, fern=3, juniper=1), .5),
    city=(dict(birch=3, oak=5, poplar=3), dict(grass=4, bush=4, rose=1, fern=1), .38),
    summit=(dict(pine=4), dict(juniper=5, heather=7, grass=3), .22))
MIDDLE = .5                                            # trees may frame a composed view, but not stand in the middle of it
WIDE = dict(spruce=1.3, pine=2.0, birch=1.7, bare=1.6, oak=2.3, mesquite=2.4, palm=1.7, poplar=1.2, cherry=1.8, juniper=.6, sapling=.5, bush=.9, rose=.8, thicket=.7, grass=.45, parsley=.5, lupin=.45, fireweed=.5, fern=.45, heather=.6, stalks=.5, sunflower=.5)
HIGH = dict(spruce=(5.2, 9.4), pine=(5.5, 9.4), birch=(5, 7.8), bare=(5, 7.4), oak=(4.8, 7), mesquite=(2.7, 4.2), palm=(5.4, 7.8), poplar=(6.2, 8.8), cherry=(3.4, 4.6), juniper=(1, 2.3), sapling=(.9, 2.6), bush=(1, 1.9), rose=(.9, 1.3), thicket=(1, 1.6), grass=(.55, .95), parsley=(.8, 1), lupin=(.65, .9), fireweed=(.95, 1.3), fern=(.45, .65), heather=(.26, .36), stalks=(.6, .95), sunflower=(1.7, 2.1))

def chapters(x, y):
    """Meters to the nearest thing of a chapter, and whether a tree here would stand in one of its composed views."""
    f = os.path.join(island.BUILD, 'occupied.npz'); far = sample(np.load(f)['far'], x, y) if os.path.exists(f) else np.full(len(x), 99.); seen = np.zeros(len(x), bool); g = os.path.join(island.BUILD, 'chapters.json')
    for id in (json.load(open(g)) if os.path.exists(g) else []):
        C = sight.chapters().get(id)
        if not C: continue
        views = [(s['eye'], s['look'], s.get('fov', 42)) for s in [C.get('ring', {})] + C.get('stills', []) if isinstance(s.get('eye'), list) and s.get('look')]
        for e, l, fov in views:
            dx, dy = l[0] - e[0], l[1] - e[1]; long = math.hypot(dx, dy)
            if long < 1: continue
            u = ((x - e[0]) * dx + (y - e[1]) * dy) / long; v = np.abs((x - e[0]) * dy - (y - e[1]) * dx) / long; high = np.asarray(ground(x, y)) + 6.5; line = e[2] + (l[2] - e[2]) * u / long
            seen |= (u > -2) & (u < long + 4) & (v < 1.5 + np.maximum(u, 0) * math.tan(math.radians(fov / 2)) * MIDDLE) & (high > line - np.maximum(u, 0) * math.tan(math.radians(fov / 2)) * .8)
    return far, seen

def main(many, seed=5):
    q = np.random.default_rng(seed); n = 60000; x, y = q.uniform(-154, 154, n), q.uniform(-154, 154, n); C = np.stack([sample(c, x, y) for c in island._load()['climate']]); kind = C.argmax(0)
    shore, edge, h = from_shore(x, y), from_road(x, y), ground(x, y); e = .5; slope = np.hypot(ground(x + e, y) - ground(x - e, y), ground(x, y + e) - ground(x, y - e)) / (2 * e); W = np.stack([sample(w, x, y) for w in island._load()['W']])
    lane = np.min([np.min(np.hypot(R[:, 0] - x[:, None], R[:, 1] - y[:, None]) - R[:, 3], 1) for R, _ in lanes.values()], 0) if lanes else np.full(n, 99.)
    pad = np.min([inside_box(x, y, p) for r in REGIONS for p in [r] + r.get('pads', [])], 0); lake = np.min([lay.lake(x, y, w) for w in LAKES], 0) if LAKES else np.full(n, 99.)
    ok = (shore > 2) & (edge > 1.4) & (lane > 1.2) & (pad > 1) & (lake > 1) & (slope < 1.1) & (h > .5)
    far, seen = chapters(x, y); ok &= far > .9; views = seen; most = np.zeros(n); most[ok] = sight.cap(x[ok], y[ok], h[ok]); meter, away = sight.meters(x, y, h); ok &= most > .3; north = (meter > sight.FINLAND[0]) & (meter < sight.FINLAND[1]) & (away < 40)
    rim, low = np.zeros((2, n), bool)                  # treetops and bushes that a view of Finland shows: only needles there
    for name, e, l, fov, _ in sight.stops():
        if name.startswith('arctic.') and e[2] < 60: rim[ok] |= sight.seen(e, l, fov, x[ok], y[ok], h[ok] + 6); low[ok] |= sight.seen(e, l, fov, x[ok], y[ok], h[ok] + 1.2)
    if BLOCK:                                          # the Finnish block has its own woods already
        import importlib; f = importlib.import_module('finland'); ok &= ~f.inside(*to_old(x, y))
    wood = noise(x, y, 19, 71) * .7 + noise(x, y, 7, 72) * .3; meadow = noise(x, y, 8, 73); p = Pack(); done = np.zeros((0, 3)); count = Counter(); q2 = np.random.default_rng(seed + 1); bushes = trees = 0; want_trees = int(many * .46)
    for i in np.flatnonzero(ok):
        texas = sight.TEXAS[0] <= meter[i] <= sight.TEXAS[1]; c = 'winter' if north[i] else 'desert' if texas else KINDS[kind[i]]; T, B, dense = GROW[c]; tree = False
        if c == 'campus' and not sight.PLATEAU[0] <= meter[i] <= sight.PLATEAU[1]: c = 'night'; T, B, dense = GROW[c]
        if trees < want_trees and most[i] > 4 and far[i] > 1.9 and not views[i] and edge[i] > 3.2 and lane[i] > 2 and pad[i] > 1.6 and shore[i] > 2.6 and slope[i] < .8 and wood[i] > .42 - dense * .85 and q2.random() < dense: tree = True
        elif bushes >= many - want_trees or q2.random() > (.42 if meadow[i] > .05 or edge[i] < 4 else .07) * (.5 + dense): continue
        K = T if tree else B; names = list(K); s = np.array(list(K.values()), float); name = names[int(q2.choice(len(names), p=s / s.sum()))]
        if W[7, i] > .6 and not (name in ('pine', 'juniper', 'heather', 'grass')) or W[3, i] + W[4, i] > .3: continue
        if low[i] and name in ('bush', 'rose'): name = 'juniper'
        if tree and rim[i] and meter[i] > 795 and meter[i] < sight.TEXAS[1]: continue             # no needles in Texas, and nothing round and olive on the rim of Finland
        if tree and rim[i] and name not in ('spruce', 'pine', 'bare'): name = 'pine' if q2.random() < .3 else 'spruce'
        r = WIDE[name]
        if tree and far[i] < r * 1.25: continue
        if len(done) and (np.hypot(done[:, 0] - x[i], done[:, 1] - y[i]) < (done[:, 2] + r) * (.72 if tree else .8)).any(): continue
        a, b = HIGH[name]; high = float(q2.uniform(a, b)) * (.82 if c in ('summit', 'desert') else 1)
        if high > most[i]:
            if a * .8 > most[i]: continue
            high = float(most[i])
        given = 'summer' if name in ('palm', 'mesquite') else 'late' if c == 'desert' else CLIMATES[c]['season']; p.spot(('tree_' if tree else 'bush_') + dict(cherry='oak').get(name, name), x[i], y[i], h[i] - (.05 if tree else 0), h=round(high, 2), **(dict(n=int(q2.integers(3, 5)), season='spring') if name == 'cherry' else dict(season=sight.season(name, x[i], y[i], h[i], given)))); done = np.vstack([done, (x[i], y[i], r)]); count[name] += 1
        trees += tree; bushes += not tree
        if len(done) >= many: break
    print(trees, 'trees', bushes, 'bushes', dict(count))
    snow = island._load()['W'][5]
    for s in p.meta['spots']:                          # dark cushions on snow look like holes. A young spruce wears a white cap
        if s['id'] in ('bush_juniper', 'bush_heather') and float(sample(snow, s['at'][0], s['at'][1])) > .4: s['id'] = 'bush_sapling'
    gone = sight.hiding(p.meta['spots']); p.meta['spots'] = [s for i, s in enumerate(p.meta['spots']) if i not in gone]; p.write('grove')
    # the Finnish woods of the first island stand on the map as they were. What hides a painting steps aside here, too
    f = os.path.join(island.BUILD, 'north.json')
    if os.path.exists(f):
        J = json.load(open(f)); every = J.setdefault('every', J['spots']); every = sight.thin(every, 'north'); out = sight.hiding(every); gone.update({f'north {i}': who for i, who in out.items()}); left = [s for i, s in enumerate(every) if i not in out]
        if left != J['spots']:
            J['spots'] = left; json.dump(J, open(f, 'w')); web = os.path.join(os.environ.get('WEB') or os.path.join(island.BUILD, 'world'), 'models', 'north')
            for e in ('.json', '.bin'): os.path.exists(web + e) and os.remove(web + e)          # so that build.sh bakes it again
    if gone: print('trees that stood in front of a painting:', gone)

if __name__ == '__main__': main(int(sys.argv[sys.argv.index('--many') + 1]) if '--many' in sys.argv else 1500)
