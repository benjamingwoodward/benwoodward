"""Modelling kit for the island, on top of Blender (bpy).

A place is a Python file that draws with a `Kit` and calls `save()`. Everything is made from
rounded parts in one palette, then `bake.py` works out how light falls on it and packs it for the web.

Units are meters. x is east, y is north, z is up. A front faces -y (south) before you turn it.
In the browser the same point is (x, z, -y).
"""
import json, math, os, random
from contextlib import contextmanager

import bpy  # must come before bmesh
import bmesh
import numpy as np
from mathutils import Euler, Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(HERE, 'build')

# One palette for the whole island. Add to it only when nothing here will do.
PALETTE = dict(
    # paper, paint, metal
    white='#f4efe6', cream='#eedfc6', paper='#fbf8f0', char='#2b2a2f', graph='#45444b', black='#17171a', steel='#8b8d92', silver='#c9c9c6', iron='#3a3a40',
    # wood
    oak='#c2915f', pine='#d6ab78', walnut='#7a5238', bark='#6f5a49', plank='#a97c55', driftwood='#a39786',
    # walls: falu is the red of the river warehouses, the rest are old town paints
    falu='#8f3526', falu2='#7c2d21', brick='#96523f', brick2='#7f4233', terracotta='#c07a5a', ochre='#d8a24a', butter='#e9c98a', rose='#d9a08c', mint='#a9cbb7',
    sage='#8a9a6a', duck='#7fa3ad', sky='#8fb9cf', mustard='#d0932f', plum='#6f4a5a', putty='#cbbfa9',
    # nature
    moss='#6d7f4b', leaf='#7f9a4e', spruce='#35513f', hay='#d9b468', sand='#dcc59a', stone='#a9a49c', stone2='#86827b', granite='#c4c0b9', slate='#5a5d66', earth='#7b5f49',
    snow='#f1f5fb', ice='#c6dce9',
    # the technical layer and signals
    orange='#f4511e', ember='#d9431a', signal='#9fdcff', teal='#2f6b6a', navy='#22324a', blue='#3f78a8', red='#c8372c', gold='#d9a441', copper='#5f9a86',
    glass='#1d2733', rubber='#1c1b1f', lamp='#ffc27a', candle='#ffac57', tail='#e3301f', concrete='#bdb8b0', asphalt='#4b4950')

# What a surface is made of. The browser adds the matching grain, sheen or sparkle.
MATERIALS = dict(plain=0, wood=1, boards=2, plaster=3, brick=4, stone=5, metal=6, snow=7, cloth=8, leaf=9, glass=10, carpaint=11, shingle=12, cobble=13, ice=14, led=15, sign=16, figure=17)

LETTERS = {}
rng = random.Random(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
SCENE = bpy.context.scene


def lin(color):
    """Palette name or '#rrggbb' to linear light."""
    h = PALETTE.get(color, color).lstrip('#')
    v = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return np.array([x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in v])


class Node:
    """A piece that can move on its own. `static` holds everything that never moves."""
    def __init__(self, name, at=(0, 0, 0), rot=(0, 0, 0), parent=None):
        self.name, self.at, self.rot, self.parent = name, at, rot, parent
        self.P, self.N, self.C, self.gloss, self.glow, self.mat, self.small = [], [], [], [], [], [], []


class Kit:
    def __init__(self, name, alone=False, later=False):
        """alone=True: something that moves or is repeated (a car, a tree). It is modelled around the origin on a floor at z = 0, and light is baked without the island around it.
        later=True: the page loads it only when something asks for it, see src/world/toys."""
        self.name, self.nodes = name, {}
        self.meta = dict(alone=alone, later=later, lamps=[], windows=[], panels=[], solids=[], spots=[], floors=[])
        self.stack, self.is_small = [Matrix()], False
        self.cur = self.nodes.setdefault('static', Node('static'))

    # ---------- where things go ----------
    @contextmanager
    def node(self, name, at=(0, 0, 0), rot=(0, 0, 0), parent=None):
        """Draw a moving piece around its own origin. `at` and `rot` (degrees) say where it rests, inside `parent` if given."""
        old, stack = self.cur, self.stack
        self.cur, self.stack = self.nodes.setdefault(name, Node(name, at, rot, parent)), [Matrix()]
        try: yield self
        finally: self.cur, self.stack = old, stack

    @contextmanager
    def at(self, x=0, y=0, z=0, rz=0, rx=0, ry=0, k=1):
        """Move, turn (degrees) and scale everything drawn inside."""
        turn = Euler((math.radians(rx), math.radians(ry), math.radians(rz))).to_matrix().to_4x4()
        self.stack.append(self.stack[-1] @ Matrix.Translation((x, y, z)) @ turn @ Matrix.Diagonal((k, k, k, 1)))
        try: yield self
        finally: self.stack.pop()

    @contextmanager
    def small(self):
        """Fine detail that is left out when the camera is far away."""
        old, self.is_small = self.is_small, True
        try: yield self
        finally: self.is_small = old

    def rest(self, node=None):
        """Where a node stands on the island."""
        n = node or self.cur
        m = Matrix.Translation(n.at) @ Euler([math.radians(a) for a in n.rot]).to_matrix().to_4x4()
        return self.rest(self.nodes[n.parent]) @ m if n.parent else m

    def point(self, x, y, z=0):
        v = self.stack[-1] @ Vector((x, y, z)); return [round(v.x, 3), round(v.y, 3), round(v.z, 3)]

    def direction(self, x, y, z=0):
        v = (self.stack[-1].to_3x3() @ Vector((x, y, z))).normalized(); return [round(v.x, 4), round(v.y, 4), round(v.z, 4)]

    def scale(self): return self.stack[-1].to_scale().x

    # ---------- facts for the game (all in the current node's own space) ----------
    def solid(self, x, y, w, d=0, h=9, z=0):
        """Something the car bumps into: a w x d box, or a circle of diameter w if d is 0."""
        self.meta['solids'].append(dict(node=self.cur.name, at=self.point(x, y, z), ax=self.direction(1, 0), w=round(w * self.scale(), 3), d=round(d * self.scale(), 3), h=round(h, 2)))

    def floor(self, x, y, z, w, d, rz=0, slope=0):
        """A flat surface to drive on that is not the ground: bridge decks, jetties, ramps. slope is the rise per meter along +y."""
        with self.at(x, y, z, rz): self.meta['floors'].append(dict(at=self.point(0, 0), ax=self.direction(1, 0), w=w, d=d, slope=slope))

    def spot(self, name, x, y, z=0, rz=0):
        """A named point with a direction, for the code that makes this place move."""
        with self.at(x, y, z, rz): self.meta['spots'].append(dict(id=name, node=self.cur.name, at=self.point(0, 0), f=self.direction(0, 1)))

    def panel(self, id, w, h, at, rx=90, rz=0, **kw):
        """A flat face that the browser fills with a photo or lettering. rx=90 stands it up, facing -y."""
        with self.at(*at, rz=rz):
            with self.at(rx=rx):
                self.meta['panels'].append(dict(id=id, node=self.cur.name, w=round(w * self.scale(), 4), h=round(h * self.scale(), 4), at=self.point(0, 0), r=self.direction(1, 0), u=self.direction(0, 1), n=self.direction(0, 0, 1), **kw))

    def lamp(self, x, y, z, r=7, color='lamp', p=1, size=.10, halo=1, down=0):
        """Light. r is how far it reaches, p how strong it is, size the bulb, halo its glow in the air (0 for none), down=1 shines downward only."""
        self.meta['lamps'].append(dict(node=self.cur.name, at=self.point(x, y, z), r=r, c=[round(float(v), 4) for v in lin(color)], p=p, size=size, halo=halo, down=down))

    def window(self, x, z, w=.8, h=1.1, y=0, room='home', lit=.85, seed=None, spill=1):
        """The glass only (parts.window adds the frame). Bottom edge at z, facing -y. The browser draws a furnished room behind it.
        room: home, shop, church, shed, office, dark. lit is how often its light is on. spill is how much light falls outside."""
        self.meta['windows'].append(dict(node=self.cur.name, at=self.point(x, y, z + h / 2), r=self.direction(1, 0), u=self.direction(0, 0, 1), w=round(w * self.scale(), 3), h=round(h * self.scale(), 3), room=room, lit=lit, seed=rng.random() if seed is None else seed, spill=spill))

    # ---------- turning a Blender mesh into colored triangles ----------
    def add(self, ob, col, m='plain', gloss=0, glow=0, j=0., grad=None):
        """m: what it is made of. j: how much the color varies from part to part. grad=(z0, z1, color) fades to a second color upward."""
        dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        me.calc_loop_triangles(); count = len(me.loop_triangles)
        if count:
            V = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3)
            loops = np.empty(count * 3, 'i'); me.loop_triangles.foreach_get('loops', loops)
            verts = np.empty(count * 3, 'i'); me.loop_triangles.foreach_get('vertices', verts)
            N = np.empty(len(me.loops) * 3, 'f'); me.corner_normals.foreach_get('vector', N); N = N.reshape(-1, 3)
            W = np.array(self.stack[-1] @ ob.matrix_world); R = np.linalg.inv(W[:3, :3]).T
            P = V[verts] @ W[:3, :3].T + W[:3, 3]; n = N[loops] @ R.T; n /= np.linalg.norm(n, axis=1)[:, None] + 1e-9
            if np.linalg.det(W[:3, :3]) < 0: P, n = P.reshape(-1, 3, 3)[:, ::-1].reshape(-1, 3), n.reshape(-1, 3, 3)[:, ::-1].reshape(-1, 3)
            c = lin(col) if isinstance(col, str) else np.array(col)
            C = np.tile(np.clip(c * (1 + rng.uniform(-j, j) * 2.2), 0, 1), (len(P), 1))
            if callable(grad): C = grad(P, C)
            elif grad: z0, z1, c2 = grad; t = np.clip((P[:, 2:3] - z0) / (z1 - z0), 0, 1); C = C * (1 - t) + lin(c2) * t
            u = self.cur; full = lambda v, t='f': np.full(len(P), v, t)
            u.P.append(P.astype('f')); u.N.append(n.astype('f')); u.C.append(C.astype('f')); u.gloss.append(full(gloss)); u.glow.append(full(glow)); u.mat.append(full(MATERIALS[m], 'u1')); u.small.append(full(self.is_small, '?'))
        bpy.data.objects.remove(ob, do_unlink=True); bpy.data.meshes.remove(me)
        return self

    def object(self, bm, bevel=0, seg=2, smooth=35, mods=None):
        """bmesh to object: round the edges, and keep corners sharper than `smooth` degrees crisp."""
        me = bpy.data.meshes.new('m'); bm.normal_update(); bm.to_mesh(me); bm.free()
        o = bpy.data.objects.new('o', me); SCENE.collection.objects.link(o)
        for f in mods or []: f(o)
        if bevel:
            b = o.modifiers.new('b', 'BEVEL')
            b.width, b.segments, b.limit_method, b.angle_limit, b.harden_normals = bevel, seg, 'ANGLE', math.radians(32), True
            b.miter_outer = 'MITER_ARC' if seg > 2 else 'MITER_SHARP'
        for p in me.polygons: p.use_smooth = smooth > 0
        if 0 < smooth < 180: me.set_sharp_from_angle(angle=math.radians(smooth))
        return o

    # ---------- parts ----------
    def box(self, w, d, h, at=(0, 0, 0), rot=(0, 0, 0), col='cream', b=.03, seg=2, sub=0, top=None, shift=(0, 0), mid=False, **kw):
        """w x d x h, standing on `at` (centered on it if mid). top=(kx, ky) narrows the top. sub cuts long faces up so light can vary along them."""
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            up = v.co.z > 0
            if up and top: v.co.x *= top[0]; v.co.y *= top[1]
            v.co = Vector((v.co.x * w + (shift[0] if up else 0), v.co.y * d + (shift[1] if up else 0), (v.co.z + (0 if mid else .5)) * h))
        if sub: split(bm, sub)
        o = self.object(bm, min(b, .49 * min(w, d, h)), seg); put(o, at, rot); return self.add(o, col, **kw)

    def cyl(self, r, h, at=(0, 0, 0), rot=(0, 0, 0), col='cream', b=.02, seg=2, n=24, r2=None, mid=False, sub=0, smooth=35, **kw):
        bm = bmesh.new(); top = r if r2 is None else r2
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=n, radius1=r, radius2=top, depth=h)
        if not mid: bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, h / 2))
        if sub: split(bm, sub, vertical=True)
        o = self.object(bm, min(b, .45 * h, .45 * max(r, top)), seg, smooth); put(o, at, rot); return self.add(o, col, **kw)

    def ball(self, r, at=(0, 0, 0), rot=(0, 0, 0), k=(1, 1, 1), col='cream', n=3, **kw):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=n, radius=r); bmesh.ops.scale(bm, vec=k, verts=bm.verts)
        o = self.object(bm, 0, smooth=180); put(o, at, rot); return self.add(o, col, **kw)

    def lathe(self, profile, at=(0, 0, 0), rot=(0, 0, 0), col='cream', n=28, b=0, smooth=40, **kw):
        """Turned on a lathe. profile: (radius, height) pairs from bottom to top."""
        bm = bmesh.new()
        rings = [[bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for a in (i * math.tau / n for i in range(n))] if r > 1e-5 else [bm.verts.new((0, 0, z))] for r, z in profile]
        for A, B in zip(rings, rings[1:]):
            for i in range(n):
                quad = list(dict.fromkeys([A[i % len(A)], A[(i + 1) % len(A)], B[(i + 1) % len(B)], B[i % len(B)]]))
                if len(quad) > 2: bm.faces.new(quad)
        outward = lambda: sum(f.calc_area() * f.normal.xy.dot(f.calc_center_median().xy.normalized()) for f in bm.faces)
        bm.normal_update(); made = outward(); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if made > 0 > outward(): bmesh.ops.reverse_faces(bm, faces=bm.faces)                 # Blender can take the inside of an open tube for its outside
        o = self.object(bm, b, smooth=smooth); put(o, at, rot); return self.add(o, col, **kw)

    def slab(self, outline, d, at=(0, 0, 0), rot=(0, 0, 0), col='cream', b=.03, seg=2, sub=0, cut=None, mid=True, smooth=35, taper=None, **kw):
        """An (x, z) outline pushed d deep along y: gables, car sides, brackets. cut: cutter() shapes to subtract."""
        bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, -d / 2 if mid else 0, z)) for x, z in outline])
        new = [v for v in bmesh.ops.extrude_face_region(bm, geom=[f])['geom'] if isinstance(v, bmesh.types.BMVert)]
        bmesh.ops.translate(bm, verts=new, vec=(0, d, 0)); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if taper: taper(bm)
        if sub: split(bm, sub)
        o = self.object(bm, b, seg, smooth, [lambda o, c=c: boolean(o, c) for c in cut or []]); put(o, at, rot); self.add(o, col, **kw)
        for c in cut or []: bpy.data.objects.remove(c, do_unlink=True)
        return self

    def tube(self, points, r, at=(0, 0, 0), rot=(0, 0, 0), col='char', n=8, round=True, closed=False, **kw):
        """A pipe, rope or branch through points. r may be a list, one radius per point (with round=False)."""
        P = [Vector(p) for p in points]
        if round and len(P) > 2: P = ease(P, closed)
        bm = bmesh.new(); rings = []; up = Vector((0, 0, 1))
        for i, p in enumerate(P):
            t = (P[(i + 1) % len(P)] - P[i - 1]) if closed else (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)])
            t.normalize(); a = t.cross(up)
            if a.length < .05: a = t.cross(Vector((1, 0, 0)))
            a.normalize(); c = t.cross(a); rr = r[i] if isinstance(r, (list, tuple)) and len(r) == len(P) else r
            rings.append([bm.verts.new(p + (a * math.cos(q) + c * math.sin(q)) * rr) for q in (k * math.tau / n for k in range(n))])
        for A, B in zip(rings, rings[1:] + ([rings[0]] if closed else [])):
            for k in range(n): bm.faces.new((A[k], A[(k + 1) % n], B[(k + 1) % n], B[k]))
        if not closed: bm.faces.new(rings[0]); bm.faces.new(rings[-1][::-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = self.object(bm, 0, smooth=60); put(o, at, rot); return self.add(o, col, **kw)

    def plate(self, w, h, d, r=.05, at=(0, 0, 0), rot=(0, 0, 0), col='cream', b=.01, seg=2, n=5, **kw):
        """A plate with rounded corners, standing upright and facing -y, centered on `at`."""
        r = min(r, w / 2 - 1e-3, h / 2 - 1e-3); corners = ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270))
        out = [(cx + r * math.cos(a), cz + r * math.sin(a)) for cx, cz, a0 in corners for a in (math.radians(a0 + 90 * i / n) for i in range(n + 1))]
        return self.slab(out, d, at, rot, col, b, seg, **kw)

    def text(self, words, size, d=.02, at=(0, 0, 0), rot=(90, 0, 0), col='char', font='bold', align='CENTER', b=0, space=1, **kw):
        """Solid letters, standing up and readable from -y. font: bold, med, wide, cond."""
        if font not in LETTERS: LETTERS[font] = bpy.data.fonts.load(os.path.join(HERE, 'font', f'archivo-{font}.ttf'))
        cu = bpy.data.curves.new('t', 'FONT'); cu.body, cu.font, cu.size, cu.extrude, cu.align_x, cu.align_y = words, LETTERS[font], size, d / 2, align, 'CENTER'
        cu.resolution_u, cu.bevel_depth, cu.bevel_resolution, cu.space_character = 3, b, 1, space
        o = bpy.data.objects.new('t', cu); SCENE.collection.objects.link(o); put(o, at, rot); return self.add(o, col, **{**kw, 'm': 'sign'})      # every look keeps lettering crisp

    def mesh(self, verts, faces, at=(0, 0, 0), rot=(0, 0, 0), col='cream', b=0, seg=2, smooth=35, mods=None, keep=False, **kw):
        """Any shape from corners and faces. keep=True leaves the winding as given."""
        bm = bmesh.new(); V = [bm.verts.new(v) for v in verts]
        for f in faces: bm.faces.new([V[i] for i in f])
        if not keep: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        o = self.object(bm, b, seg, smooth, mods); put(o, at, rot); return self.add(o, col, **kw)

    def rock(self, r, at=(0, 0, 0), k=(1, 1, 1), col='stone', n=16, b=.05, seed=1, m='stone', **kw):
        """A rock with clean planes and soft edges."""
        q = random.Random(seed); bm = bmesh.new()
        for i in range(n):
            z = 1 - 2 * (i + .5) / n; a = i * 2.39996 + q.uniform(-.5, .5); w = math.sqrt(1 - z * z); s = q.uniform(.86, 1.08)
            bm.verts.new((w * math.cos(a) * s * r * k[0], w * math.sin(a) * s * r * k[1], max(z * s, -.35) * r * k[2]))
        bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
        bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(9), verts=bm.verts, edges=bm.edges)
        o = self.object(bm, b * r, 3, 50); put(o, at, (0, 0, q.uniform(0, 360))); return self.add(o, col, m=m, **kw)

    def skin(self, verts, edges, radii, col, sub=2, at=(0, 0, 0), rot=(0, 0, 0), **kw):
        """Flesh on a stick figure: animals and other soft things."""
        me = bpy.data.meshes.new('sk'); me.from_pydata(verts, edges, []); o = bpy.data.objects.new('sk', me); SCENE.collection.objects.link(o)
        s = o.modifiers.new('s', 'SKIN'); data = me.skin_vertices[0].data; s.use_smooth_shade, s.branch_smoothing = True, .6
        for i, r in enumerate(radii): data[i].radius = r if isinstance(r, tuple) else (r, r)
        data[0].use_root = True; q = o.modifiers.new('ss', 'SUBSURF'); q.levels = q.render_levels = sub
        put(o, at, rot); bpy.context.view_layer.update(); return self.add(o, col, **kw)

    # ---------- writing it down ----------
    def save(self):
        os.makedirs(BUILD, exist_ok=True); arrays, nodes = {}, {}
        for name, u in self.nodes.items():
            if name != 'static' or u.P: nodes[name] = dict(at=list(u.at), rot=list(u.rot), parent=u.parent, rest=[list(r) for r in self.rest(u)])
            if not u.P: continue
            for key in ('P', 'N', 'C', 'gloss', 'glow', 'mat', 'small'): arrays[f'{name}/{key}'] = np.concatenate(getattr(u, key))
            print(f'{self.name}.{name:16s} {len(arrays[f"{name}/P"]) // 3:7d} triangles')
        np.savez(os.path.join(BUILD, self.name + '.npz'), **arrays)
        with open(os.path.join(BUILD, self.name + '.json'), 'w') as f: json.dump(dict(nodes=nodes, **self.meta), f)
        print(f'{self.name}: {sum(len(a) for k, a in arrays.items() if k.endswith("/P")) // 3} triangles, {len(self.meta["windows"])} windows, {len(self.meta["lamps"])} lamps')


# ---------- helpers ----------
def peel(k, ground, reach=6.):
    """Takes away what nobody will ever see: undersides, backs against a wall, the inside of a pile. Every face that stays costs paint.
    A face stays if from some point of it a free line leads to where a driver, or somebody in the air, could be. ground(x, y): height of the ground."""
    from mathutils.bvhtree import BVHTree
    u = k.nodes['static']; P = np.concatenate(u.P); T = P.reshape(-1, 3, 3); tree = BVHTree.FromPolygons([tuple(p) for p in P], [(i, i + 1, i + 2) for i in range(0, len(P), 3)]); n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); area = np.linalg.norm(n, axis=1) / 2; n /= area[:, None] * 2 + 1e-12
    ways = [Vector((math.sqrt(1 - z * z) * math.cos(i * 2.39996), math.sqrt(1 - z * z) * math.sin(i * 2.39996), z)) for i, z in ((i, 1 - 1.9 * (i + .5) / 72) for i in range(72))]; ways = [ways[(i * 31) % 72] for i in range(72)]
    few, many = ((1 / 3, 1 / 3),), ((1 / 3, 1 / 3), (.08, .08), (.84, .08), (.08, .84), (.46, .46), (.08, .46), (.46, .08)); G = np.asarray(ground(P[:, 0], P[:, 1])).reshape(-1, 3).mean(1); keep = np.zeros(len(T), bool)
    for t, (a, b, c) in enumerate(T):
        N = Vector(n[t]); A, B, C = Vector(a), Vector(b), Vector(c)
        for i, j in (many if area[t] > .02 else few):
            p = A * (1 - i - j) + B * i + C * j; high = p.z - G[t]
            if high < -.04: continue
            lowest = -max(.04, (high - 1.) / 3); p = p + N * .004
            if any(d.z > lowest and N.dot(d) > .06 and tree.ray_cast(p, d, reach)[0] is None for d in ways): keep[t] = True; break
    each = np.repeat(keep, 3)
    for key in ('P', 'N', 'C', 'gloss', 'glow', 'mat', 'small'): setattr(u, key, [np.concatenate(getattr(u, key))[each]])
    print(f'{k.name}: {len(T) - keep.sum()} of {len(T)} hidden triangles taken away')

def put(o, at, rot): o.matrix_world = Matrix.Translation(at) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4()

def split(bm, length, vertical=False):
    """Cut edges until none is longer than `length`."""
    for _ in range(6):
        long = [e for e in bm.edges if e.calc_length() > length and (not vertical or abs((e.verts[0].co - e.verts[1].co).z) > length * .9)]
        if not long: break
        bmesh.ops.subdivide_edges(bm, edges=long, cuts=1, use_grid_fill=True)

def ease(P, closed=False, k=6):
    """A smooth curve through points."""
    out, n = [], len(P)
    for i in range(n if closed else n - 1):
        a, b, c, d = (P[(i + j) % n] if closed else P[min(max(i + j, 0), n - 1)] for j in (-1, 0, 1, 2))
        for q in range(k): t = q / k; out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - 3 * c + d - a) * t ** 3))
    return out if closed else out + [P[-1]]

def cutter(kind='cyl', r=1, h=1, at=(0, 0, 0), rot=(0, 0, 0), size=(1, 1, 1), n=36):
    """A shape to subtract with slab(cut=[...])."""
    bm = bmesh.new()
    if kind == 'cyl': bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=h)
    else: bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    me = bpy.data.meshes.new('c'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('c', me); SCENE.collection.objects.link(o); put(o, at, rot); o.hide_render = True; return o

def boolean(o, c): m = o.modifiers.new('x', 'BOOLEAN'); m.operation, m.object, m.solver = 'DIFFERENCE', c, 'EXACT'

def thicken(t, offset=0):
    """mods=[thicken(.02)] turns a sheet into something with thickness."""
    def f(o): m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness, m.offset = t, offset
    return f

def subdivide(levels=2, simple=True):
    def f(o): m = o.modifiers.new('s', 'SUBSURF'); m.subdivision_type = 'SIMPLE' if simple else 'CATMULL_CLARK'; m.levels = m.render_levels = levels
    return f
