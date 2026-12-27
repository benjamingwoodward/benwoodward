"""A place on the island: the modelling kit, plus everything that stood on the first island, plus trees and other things that are always needed.

    from place import *                      Place, ground, road_at, lane_at, region, found, near, ring_s ... and all helpers of kit.py
    K = Place('harbor')                      writes build/harbor.npz and build/harbor.json with K.save()

    K.bring('shed', at=(x, y), turn=30)      puts a finished model of the first island here. `at` is where the middle of its old spot goes, h the height (the ground there if left out),
                                             turn how far it is turned from how it stands today. K.bring('top', ..., inside=(x0, y0, x1, y1)) takes only what lies in that box of OLD plan coordinates,
                                             outside=(...) everything else. skip=('plane', ...) leaves moving parts out, only=(...) takes just these parts
    with K.on(x, y, rz=30):                  draw with the ground under (x, y) as z = 0. K.along(s, side, turn=0) the same beside the main road, turned so that +y points along the road.
                                             A front faces -y: K.along(s, side=8, turn=90) looks back at the road from its right side, side=-8 with turn=-90 from its left
    K.tree('pine', x, y, k=1)                pine spruce birch oak palm poplar mesquite cherry bush. K.trees('spruce', [(x, y), ...]) many of them, each a little different
    K.scatter('spruce', x, y, r, n, away=3)  n trees in a circle, never on a road, a pad of a region or in the water
    K.figure(x, y, turn, pose='stand', top='coat', ...)   somebody, see art/people.py. wave='name': with an arm that can be raised
    K.soil('sand', x, y, r)                  what the ground is made of there, with a soft edge
    K.photo('photo:marathon', w, h, at, rz)  a panel for a photo. Names in ../../src/data/photos.ts
"""
import math, random
import numpy as np
from kit import *
from kit import BUILD as _B
import island, people
from island import L, LENGTH, found, from_road, from_shore, ground, lane_at, lane_length, lanes, near, old, region, ring_s, road_at, sample
import lay as _lay

OLD_BUILD = os.path.join(os.path.dirname(_B), '..', 'first', 'build')
_rng = random.Random(3)

def _clear(x, y, away):
    """Is there room for a tree?"""
    if from_road(x, y) < away or from_shore(x, y) < 2.2: return False
    for R, _ in lanes.values():
        if np.min(np.hypot(R[:, 0] - x, R[:, 1] - y) - R[:, 3]) < away - .6: return False
    for r in L['regions']:
        for p in [r] + r.get('pads', []):
            if float(_lay.box(x, y, p)) < .8: return False
    for w in L.get('lakes', []):
        if float(_lay.lake(x, y, w)) < 1.2: return False
    return True

WALKS = dict(hip=(0, 0, .885), pelvis=(0, 0, 0), feet=((-.085, .03, .02, -4, 4), (.085, .03, .02, 4, 4)))                 # legs that are about to be swung
def facing(x, y, tx, ty): return math.degrees(math.atan2(ty - y, tx - x)) + 90          # the turn that makes a front at x, y look at tx, ty

class Place(Kit):
    def __init__(self, *args, **kw): super().__init__(*args, **kw); self.soils = []
    @contextmanager
    def on(self, x, y, z=0, rz=0, k=1):
        with self.at(x, y, ground(x, y) + z, rz, k=k): yield self
    @contextmanager
    def along(self, s, side=0, z=0, turn=0, level=False):
        x, y, h, t = road_at(s, side)
        with self.at(x, y, (h if level else ground(x, y)) + z, t + turn): yield self

    def bring(self, name, at=None, h=None, turn=0, only=None, skip=(), inside=None, outside=None, prefix=None):
        o = old(name); at = at or o['at']; h = (ground(*at) if h is None else h) if o['h'] or name not in ('town', 'river', 'market', 'church', 'west', 'forest', 'sauna', 'bridge') else 0
        J = json.load(open(os.path.join(OLD_BUILD, name + '.json'))); A = np.load(os.path.join(OLD_BUILD, name + '.npz')); pre = name + '_' if prefix is None else prefix
        M = self.stack[-1] @ Matrix.Translation((at[0], at[1], h)) @ Euler((0, 0, math.radians(turn))).to_matrix().to_4x4() @ Matrix.Translation((-o['at'][0], -o['at'][1], -o['h'])); m = np.array(M); lin3 = m[:3, :3]
        def ok(p):
            for b, want in ((inside, True), (outside, False)):
                if b is not None and (b[0] <= p[0] <= b[2] and b[1] <= p[1] <= b[3]) != want: return False
            return True
        def chosen(n):
            if n == 'static': return only is None or 'static' in only
            top = n
            while J['nodes'][top]['parent']: top = J['nodes'][top]['parent']
            if top == 'static' : return chosen('static')
            if any(top.startswith(s) or n.startswith(s) for s in skip) or (only is not None and not any(top == s or n == s for s in only)): return False
            return ok(J['nodes'][top]['rest'][0][3:4] + J['nodes'][top]['rest'][1][3:4])
        names = {n: (pre + n) for n in J['nodes'] if n != 'static' and chosen(n)}; count = 0
        for n, info in J['nodes'].items():
            still = n == 'static'
            if not (chosen(n) if still else n in names): continue
            if still: u = self.nodes['static']
            else:
                base = info['parent'] in (None, 'static')
                if base: r = M @ Matrix(info['rest']) if info['parent'] is None else M @ Matrix(info['rest']); e = r.to_3x3().normalized().to_euler(); a_, rot, parent = tuple(r.translation), tuple(math.degrees(v) for v in e), None
                else: a_, rot, parent = info['at'], info['rot'], names[info['parent']]
                u = self.nodes.setdefault(names[n], Node(names[n], a_, rot, parent))
            if n + '/P' not in A: continue
            P, Nn = A[n + '/P'], A[n + '/N']; pick = np.ones(len(P) // 3, bool)
            if still and (inside is not None or outside is not None):
                c = P.reshape(-1, 3, 3).mean(1)
                if inside is not None: pick &= (c[:, 0] >= inside[0]) & (c[:, 0] <= inside[2]) & (c[:, 1] >= inside[1]) & (c[:, 1] <= inside[3])
                if outside is not None: pick &= ~((c[:, 0] >= outside[0]) & (c[:, 0] <= outside[2]) & (c[:, 1] >= outside[1]) & (c[:, 1] <= outside[3]))
            each = np.repeat(pick, 3); count += int(pick.sum())
            if still: P = P @ lin3.T + m[:3, 3]; Nn = Nn @ np.linalg.inv(lin3); Nn = Nn / (np.linalg.norm(Nn, axis=1)[:, None] + 1e-9)
            u.P.append(P[each].astype('f4')); u.N.append(Nn[each].astype('f4'))
            for key in ('C', 'gloss', 'glow', 'mat', 'small'): getattr(u, key).append(A[f'{n}/{key}'][each])
        for key in ('lamps', 'windows', 'panels', 'solids', 'spots', 'floors'):
            for q in J[key]:
                n = q.get('node', 'static')
                if n == 'static':
                    if not chosen('static') or not ok(q['at']): continue
                    v = M @ Vector(q['at']); d = dict(q, at=[round(c, 3) for c in v])
                    for a_ in ('ax', 'f', 'r', 'u', 'n'):
                        if isinstance(q.get(a_), (list, tuple)): w = (M.to_3x3() @ Vector(q[a_])).normalized(); d[a_] = [round(c, 4) for c in w]
                    if key in ('solids', 'floors', 'panels'):                                   # a model that comes smaller brings smaller walls
                        for size in ('w', 'd', 'h'):
                            if size in d: d[size] = round(d[size] * M.to_scale().x, 3)
                elif n in names: d = dict(q, node=names[n])
                else: continue
                self.meta[key].append(d)
        print(f'{self.name}: brought {name}, {count} triangles'); return self

    # ---------- things that move ----------
    @contextmanager
    def part(self, name, x=0, y=0, z=0, rz=0):
        """A piece that moves: drawn around its own origin, which stands at (x, y, z) of the frame you are in. A part inside a part hangs on it. Vehicles are drawn driving toward +y."""
        M = self.stack[-1] @ Matrix.Translation((x, y, z)) @ Euler((0, 0, math.radians(rz))).to_matrix().to_4x4(); k = self.scale(); e = M.to_3x3().normalized().to_euler(); parent = None if self.cur.name == 'static' else self.cur.name
        with self.node(name, tuple(M.translation), tuple(math.degrees(v) for v in e), parent):
            with Kit.at(self, k=k): yield self
    def act(self, name, do, when=None, wait=0, **how):
        """What a part does. name: a part, a moving part of a brought model (its pack's name + '_' + its own name), or 'static' for everything that does not move.
        when: None = always, a road meter = as soon as the car passes it, 'ring' = as soon as the car stands on this chapter's ring, or the id of another chapter = when it stands there. wait: seconds later.
          'spin'   axis=(0, 0, 1), seconds=8, turns=1             turns round and round, so many times in these seconds
          'swing'  axis=(1, 0, 0), by=20, seconds=3, phase=0      swings between -by and +by degrees
          'path'   points=[(x, y, z), ...], seconds=20, loop=True follows these points of the island, nose first (loop=False: once, then it stays there). z above sea level
          'keys'   keys=[{'t': 0, 'at': (0, 0, 0)}, {'t': 2, 'at': (0, 0, 3)}], loop=0     states in time. Each may have at (offset in the part's own frame), rz, rx, ry (degrees), k (size), show (0 or 1), light (0 to 1: its lamps and windows), dark (0 to 1), aurora (0 to 1, only for 'static': how strong the northern lights are), ink (0 to 1: how many of its triangles are drawn, in the order in which they were made). flow=1: from this key on it goes evenly to the next one, without a stop. loop: seconds after which it begins again
          'count'  start=0, end=2500, seconds=4, before='', after=''   for K.counter(name, ...)
          'free'   reach=1                                         stands still until src/world/places moves it, by so many meters at most
        until: with a road meter as `when`: from there to here it goes along with the car, forward and back.
        still: what somebody sees who prefers less motion. Without it, how things end. 'first': how they begin. A number: how they are so many seconds after the stop.
        shadow: False for a part that throws no shadow, like letters on a board and lights: every shadow that moves costs a phone another drawing."""
        assert do in ('spin', 'swing', 'path', 'keys', 'count', 'free'), do; self.meta.setdefault('acts', []).append(dict(node=name, do=do, when=when, wait=wait, **how))
    def counter(self, name, w, h, at, rz=0): self.panel('num:' + name, w, h, at, rz=rz)

    # ---------- things that are always needed ----------
    def tree(self, kind, x, y, k=1, z=None, seed=None):
        """Only remembered here. Every kind is drawn once (places/treelib.py) and set many times."""
        r = random.Random(seed if seed is not None else round(x * 10) * 7919 + round(y * 10)); self.meta.setdefault('trees', []).append([kind, round(float(x), 2), round(float(y), 2), round(float(ground(x, y) if z is None else z), 2), round(k * r.uniform(.86, 1.16), 3), round(r.uniform(0, 6.28), 2)])
    def tree_shape(self, kind):
        if True:
            if kind in ('pine', 'spruce'):
                self.cyl(.16, 1.2, col='bark', n=6, b=0); h = 6.4 if kind == 'spruce' else 5.4; w = 1.35 if kind == 'spruce' else 1.75
                for i in range(3): t = i / 3; self.cyl(w * (1 - t * .62), h * .44, at=(0, 0, .8 + h * .29 * i), col='spruce', n=8, r2=.05, b=0, m='leaf', j=.06)
            elif kind == 'birch':
                self.cyl(.11, 3.0, col='white', n=6, b=0); self.ball(1.25, at=(0, 0, 4.1), k=(1, 1, 1.35), col='leaf', n=2, m='leaf', j=.08)
            elif kind == 'poplar': self.cyl(.12, 1.2, col='bark', n=6, b=0); self.ball(1.05, at=(0, 0, 4.0), k=(1, 1, 3.0), col='moss', n=2, m='leaf', j=.06)
            elif kind == 'cherry':
                self.cyl(.14, 1.9, col='bark', n=6, b=0)
                for i in range(3): a = i * 2.1; self.ball(1.0, at=(math.cos(a) * .7, math.sin(a) * .7, 2.8 + .3 * i), col='rose', n=2, m='leaf', j=.08)
            elif kind == 'palm':
                self.tube([(0, 0, 0), (.15, 0, 2), (.45, 0, 4), (.95, 0, 6.2)], .15, col='driftwood', n=6)
                for i in range(7): a = i / 7 * 2 * math.pi; self.mesh([(.95, 0, 6.2), (.95 + math.cos(a - .2) * 1.2, math.sin(a - .2) * 1.2, 6.65), (.95 + math.cos(a) * 2.4, math.sin(a) * 2.4, 5.7), (.95 + math.cos(a + .2) * 1.2, math.sin(a + .2) * 1.2, 6.65)], [(0, 1, 2, 3)], col='leaf', m='leaf')
            elif kind == 'mesquite':
                self.tube([(0, 0, 0), (.2, .1, .9), (-.1, .2, 1.7)], .15, col='bark', n=6); self.ball(1.7, at=(.1, .1, 2.5), k=(1.25, 1.1, .5), col='sage', n=2, m='leaf', j=.08)
            elif kind == 'bush': self.ball(.6, at=(0, 0, .35), k=(1.2, 1, .8), col='moss', n=2, m='leaf', j=.1)
            else:                                                     # oak
                self.cyl(.2, 1.9, col='bark', n=6, b=0, r2=.15)
                for i in range(3): a = i * 2.2 + .4; self.ball(1.35, at=(math.cos(a) * .8, math.sin(a) * .8, 3.0 + .5 * (i == 1)), col='leaf', n=2, m='leaf', j=.08)
    def trees(self, kind, points, k=1): [self.tree(kind, x, y, k) for x, y in points]
    def scatter(self, kind, x, y, r, n, away=3, k=1, seed=1, apart=2.2):
        q = random.Random(seed); done = []
        for _ in range(n * 30):
            if len(done) >= n: break
            a, d = q.uniform(0, 2 * math.pi), r * math.sqrt(q.random()); px, py = x + math.cos(a) * d, y + math.sin(a) * d
            if _clear(px, py, away) and all((px - u) ** 2 + (py - v) ** 2 > apart ** 2 for u, v in done): done.append((px, py)); self.tree(kind if isinstance(kind, str) else q.choice(kind), px, py, k)
        return done
    def figure(self, x, y, turn=0, z=None, k=1, holds=(), wave=None, **look):
        """Somebody, see art/people.py. Looks to -y. holds: [(what, side, {how})]. wave: a name. Then the right arm is a part of its own, and src/world/places can raise it."""
        with self.at(x, y, float(ground(x, y)) if z is None else z, turn, k=k):
            f = people.Figure(self, **look); f.draw(skip=('right arm',) if wave else ())
            if wave:
                S = [float(v) for v in f.shoulder(-1)]
                with self.part(wave, *S), self.at(*(-v for v in S)): f.arm(-1); f.flush()
                self.act(wave, 'free')
            for what, s, *how in holds: f.holds(what, s, **(how[0] if how else {}))
            f.flush()
        return f
    def moves(self, name, parts, at=(0, 0, 0), turn=0, k=1, up=0, step=None, holds=(), extra=None, own=True, **look):
        """Somebody whose arms or legs are parts of their own: parts = {'left leg': '_l', ...}, what comes after the name. They hang on the body, and who moves them is in src/world/places or in an act.
        turn: 180 for somebody who has to look to +y, as everything does that travels along a path. step: another pose for the legs. extra: {'right arm': f}, f draws more into that part, from the hand on.
        own: False if the body belongs to the part that is open already."""
        with self.part(name, *at) if own else self.at(*at):
            with self.at(0, 0, up, turn, k=k):
                f = people.Figure(self, **look); f.draw(skip=tuple(parts))
                for what, s, *how in holds: f.holds(what, s, **(how[0] if how else {}))
                f.flush()
            g = people.Figure(self, **{**look, **step}) if step else f; c, s_ = math.cos(math.radians(turn)), math.sin(math.radians(turn)); there = lambda v: (float(c * v[0] - s_ * v[1]) * k, float(s_ * v[0] + c * v[1]) * k, float(v[2]) * k)
            for limb, end in parts.items():
                side, q = 1 if limb.startswith('left') else -1, g if limb.endswith('leg') else f; J = q.thigh(side)[0] if limb.endswith('leg') else q.shoulder(side); x, y, z = there(J)
                with self.part(name + end, x, y, z + up):
                    with self.at(rz=turn, k=k), self.at(*(-float(v) for v in J)): (q.leg if limb.endswith('leg') else q.arm)(side); q.flush()
                    if extra and limb in extra: extra[limb](*there(q.hand(side) - J))
        return f
    def walks(self, name, seconds=.9, swing=27, **how):
        """Somebody on foot along a path (nose to +y), with legs that swing on their own."""
        f = self.moves(name, {'left leg': '_l', 'right leg': '_r'}, turn=180, step=WALKS, **how)
        if swing: [self.act(name + end, 'swing', axis=(1, 0, 0), by=by, seconds=seconds) for end, by in (('_l', swing), ('_r', -swing))]
        return f
    def ranks(self, name, people_, step=.66, **look):
        """Several people side by side who walk in step. All their left legs are one part, and all their right ones. people_: the looks of each, or None for a place that stays empty."""
        n = len(people_); spots = [((i - (n - 1) / 2) * step, one) for i, one in enumerate(people_) if one is not None]
        with self.part(name):
            for x, (holds, one) in spots:
                with self.at(x, 0, 0, 180):
                    f = people.Figure(self, **{**look, **one}); f.draw(skip=('left leg', 'right leg'))
                    for what, s, *how in holds: f.holds(what, s, **(how[0] if how else {}))
                    f.flush()
            hip = float(people.Figure(self, **{**look, **WALKS}).thigh(1)[0][2])
            for end, side in (('_l', 1), ('_r', -1)):
                with self.part(name + end, 0, 0, hip):
                    for x, (_, one) in spots:
                        with self.at(x, 0, -hip, 180): g = people.Figure(self, **{**look, **one, **WALKS}); g.leg(side); g.flush()
    def soil(self, kind, x, y, r=None, w=None, d=None, rz=0, soft=1.2, k=1):
        """What the ground is made of here, instead of grass: sand, dirt, cobble, rock, snow, asphalt or hay, in a circle or in a box, with a soft and uneven edge."""
        self.soils.append(dict(kind=kind, at=[float(x), float(y)], soft=soft, k=k, **(dict(r=r) if r else dict(w=w, d=d, rz=rz))))
    def save(self):
        Kit.save(self); f = os.path.join(os.path.dirname(_B), '..', 'build', 'plots', f'ch_{self.name}.json')
        if self.soils: os.makedirs(os.path.dirname(f), exist_ok=True); json.dump(dict(surfaces=self.soils), open(f, 'w'))
        elif os.path.exists(f): os.remove(f)
    def photo(self, id, w, h, at, rz=0): self.panel(id, w, h, at, rz=rz)
