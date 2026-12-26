"""A quick picture of places on the island at dusk, without the browser: for judging shapes while modelling.

    python look.py town out.png --at -30,-10,3 --from 24,-26,14 --fov 35 --size 960x600 --samples 24
    --at is what to look at (x,y,z), --from is where the camera stands relative to it. Several places: town,shed. --ground 0 hides the ground. --day 1 for daylight.
    Things made with Kit(name, alone=True) stand on a plain floor instead of the island.
"""
import json, math, os, sys
import bpy, numpy as np
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__)); BUILD = os.path.join(HERE, 'build')
arg = [a for a in sys.argv[1:]]; opt = lambda k, d: arg[arg.index(k) + 1] if k in arg else d; names, out = arg[0].split(','), arg[1]; vec = lambda s: Vector([float(v) for v in s.split(',')])
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
#            sky above          brightness  horizon              sun color          strength  height  side   lamps  exposure
HOURS = dict(
    early    =((.42, .58, .90),  .75, (1.00, .72, .50), (1, .70, .46), 3.0, 14, -62, 1.0, .30),
    morning  =((.40, .62, 1.0),  .95, (.80, .88, 1.00), (1, .93, .82), 3.4, 42, -62, 0.0, .30),
    late     =((.36, .60, 1.0), 1.00, (.82, .92, 1.00), (1, .96, .88), 3.8, 58, -30, 0.0, .25),
    polar    =((.035, .06, .20), .90, (.14, .24, .50),  (.55, .70, 1), .55, 34, 40, 1.3, .75),
    sunrise  =((.30, .38, .72),  .80, (1.00, .52, .36), (1, .52, .30), 3.2, 9, -118, 0.6, .30),
    afternoon=((.42, .58, .88),  .95, (.98, .90, .74),  (1, .88, .66), 3.4, 32, 48, 0.0, .28),
    golden   =((.44, .50, .72),  .80, (1.00, .62, .28), (1, .60, .26), 3.8, 12, 60, .5, .25),
    midnight =((.02, .035, .12), .90, (.09, .14, .32),  (.50, .62, 1), .40, 38, -40, 1.6, .95),
    night    =((.03, .04, .14),  .90, (.20, .17, .36),  (.52, .60, 1), .40, 40, 30, 1.6, .90),
    dawn     =((.34, .44, .78),  .80, (1.00, .68, .50), (1, .66, .44), 2.2, 11, -100, .8, .35))
HOUR = HOURS.get(opt('--hour', '')); DAY = opt('--day', '0') == '1' or (HOUR and not HOUR[7])
def material(name, glow=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes.get('Principled BSDF'); a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'C'; nt.links.new(a.outputs['Color'], b.inputs['Base Color']); x = nt.nodes.new('ShaderNodeVertexColor'); x.layer_name = 'X'; s = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(x.outputs['Color'], s.inputs['Color'])
    r = nt.nodes.new('ShaderNodeMath'); r.operation = 'MULTIPLY_ADD'; r.inputs[1].default_value, r.inputs[2].default_value = -.72, .85; nt.links.new(s.outputs['Red'], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Roughness']); e = nt.nodes.new('ShaderNodeMath'); e.operation = 'MULTIPLY'; e.inputs[1].default_value = 5; nt.links.new(s.outputs['Green'], e.inputs[0]); nt.links.new(a.outputs['Color'], b.inputs['Emission Color']); nt.links.new(e.outputs[0], b.inputs['Emission Strength']); return m
M = material('m')
def show(P, N, C, X, name):
    me = bpy.data.meshes.new(name); n = len(P); me.vertices.add(n); me.vertices.foreach_set('co', P.astype('f').ravel()); me.loops.add(n); me.loops.foreach_set('vertex_index', np.arange(n, dtype='i')); me.polygons.add(n // 3); me.polygons.foreach_set('loop_start', np.arange(0, n, 3, dtype='i')); me.polygons.foreach_set('use_smooth', np.ones(n // 3, bool)); me.update(calc_edges=True)
    for key, v in (('C', C), ('X', X)): a = me.color_attributes.new(key, 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', np.concatenate([v, np.ones((n, 1))], 1).astype('f').ravel())
    me.normals_split_custom_set(N.astype('f').tolist()); me.materials.append(M); o = bpy.data.objects.new(name, me); S.collection.objects.link(o)
LIB = {}
for name in names:
    A = np.load(os.path.join(BUILD, name + '.npz')); J = json.load(open(os.path.join(BUILD, name + '.json')))
    for node, info in J['nodes'].items():
        if node + '/P' not in A or node.startswith('clear'): continue
        W = np.array(info['rest']); P = A[node + '/P'] @ W[:3, :3].T + W[:3, 3]; N = A[node + '/N'] @ np.linalg.inv(W[:3, :3]); show(P, N, A[node + '/C'], np.stack([A[node + '/gloss'], A[node + '/glow'], 0 * A[node + '/glow']], 1), node)
    rest = lambda q: np.array(J['nodes'].get(q['node'], dict(rest=np.eye(4)))['rest'])
    for w in J['windows']:
        W = rest(w); r, u, c = W[:3, :3] @ w['r'], W[:3, :3] @ w['u'], W[:3, :3] @ w['at'] + W[:3, 3]; n = np.cross(r, u); q = [c - r * w['w'] / 2 - u * w['h'] / 2, c + r * w['w'] / 2 - u * w['h'] / 2, c + r * w['w'] / 2 + u * w['h'] / 2, c - r * w['w'] / 2 + u * w['h'] / 2]; on = w['seed'] < w['lit'] and w['room'] != 'dark'
        show(np.array([q[0], q[1], q[2], q[0], q[2], q[3]]), np.tile(n, (6, 1)), np.tile([1., .5, .18] if on else [.02, .03, .05], (6, 1)), np.tile([.9, .30 if on and not DAY else 0, 0], (6, 1)), 'win')
    for k_, x_, y_, z_, s_, t_ in J.get('trees', []):
        if k_ not in LIB:
            Z = np.load(os.path.join(BUILD, 'treelib.npz')); show(Z[k_ + '/P'], Z[k_ + '/N'], Z[k_ + '/C'], np.zeros((len(Z[k_ + '/P']), 3)), 'tree-' + k_); LIB[k_] = S.collection.objects['tree-' + k_].data; S.collection.objects['tree-' + k_].hide_render = True
        o = bpy.data.objects.new('t', LIB[k_]); o.location = (x_, y_, z_); o.rotation_euler = (0, 0, t_); o.scale = (s_, s_, s_); S.collection.objects.link(o)
    if not DAY:
        for l in J['lamps']:
            W = rest(l); d = bpy.data.lights.new('l', 'POINT'); d.energy = 34 * l['p'] * (HOUR[7] if HOUR else 1); d.color = np.clip(np.array(l['c']) / max(l['c']), 0, 1); d.shadow_soft_size = .15; o = bpy.data.objects.new('l', d); o.location = W[:3, :3] @ l['at'] + W[:3, 3]; S.collection.objects.link(o)
ALONE = all(json.load(open(os.path.join(BUILD, n + '.json'))).get('alone') for n in names)
if ALONE:
    me = bpy.data.meshes.new('floor'); me.from_pydata([(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [], [(0, 1, 2, 3)]); m = bpy.data.materials.new('floor'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value, b.inputs['Roughness'].default_value = (.62, .66, .74, 1), .8; me.materials.append(m); S.collection.objects.link(bpy.data.objects.new('floor', me))
elif opt('--ground', '1') == '1':
    sys.path.insert(0, HERE); import island; G = np.load(os.path.join(BUILD, 'ground-mesh.npz')); V, T = G['V'], G['T']; P = V[T].reshape(-1, 3); im = island._load()['color'] / 255.; uv = np.clip(((P[:, :2] + island.SIZE / 2) / island.SIZE * island.N).astype(int), 0, island.N - 1); C = im[uv[:, 1], uv[:, 0]] ** 2.2
    fn = np.cross(V[T][:, 1] - V[T][:, 0], V[T][:, 2] - V[T][:, 0]); vn = np.zeros_like(V); [np.add.at(vn, T[:, i], fn) for i in range(3)]; vn /= np.linalg.norm(vn, axis=1)[:, None] + 1e-9; show(P, vn[T].reshape(-1, 3), C, np.zeros((len(P), 3)), 'ground')
    WAY = dict(dirt=(.33, .22, .14), asphalt=(.09, .085, .10), cobble=(.25, .22, .20), snow=(.78, .82, .90), sand=(.62, .47, .30), rock=(.28, .26, .24), grass=(.2, .3, .1), hay=(.6, .45, .2))
    def way(R, kind, up=.05):
        d = np.gradient(R[:, :2], axis=0); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; n = np.stack([-d[:, 1], d[:, 0]], 1) * R[:, 3:4]; z = R[:, 2:3] + up; l, r = np.concatenate([R[:, :2] + n, z], 1), np.concatenate([R[:, :2] - n, z], 1); q = np.stack([r[:-1], r[1:], l[1:], r[:-1], l[1:], l[:-1]], 1).reshape(-1, 3)
        c = np.repeat(np.array([WAY[k] for k in kind])[:-1], 6, 0); show(q, np.tile([0., 0, 1], (len(q), 1)), c, np.zeros((len(q), 3)), 'way')
    way(island.road, [island.road_surface(s) for s in island.road_s]); [way(R, [island.lane_surface(k)] * len(R), .04) for k, (R, _) in island.lanes.items()]
    for w in island.L.get('lakes', []):
        t = np.linspace(0, 2 * np.pi, 49); a_ = math.radians(w.get('rz', 0)); x, y = w['rx'] * np.cos(t), w['ry'] * np.sin(t); X, Y = w['at'][0] + x * math.cos(a_) - y * math.sin(a_), w['at'][1] + x * math.sin(a_) + y * math.cos(a_); z = np.full(49, w['h']); e = np.stack([X, Y, z], 1); q = np.stack([np.tile([*w['at'], w['h']], (48, 1)), e[:-1], e[1:]], 1).reshape(-1, 3); c = (.62, .74, .84) if w.get('frozen') else (.05, .13, .18); show(q, np.tile([0., 0, 1], (len(q), 1)), np.tile(c, (len(q), 1)), np.tile([.85, 0, 0], (len(q), 1)), 'lake')
    me = bpy.data.meshes.new('sea'); me.from_pydata([(-900, -900, 0), (900, -900, 0), (900, 900, 0), (-900, 900, 0)], [], [(0, 1, 2, 3)]); m = bpy.data.materials.new('sea'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value, b.inputs['Roughness'].default_value = (.012, .03, .05, 1), .12; me.materials.append(m); S.collection.objects.link(bpy.data.objects.new('sea', me))
w = bpy.data.worlds.new('w'); w.use_nodes = True; S.world = w
if HOUR:
    up, power, low, sun, strong, high, side, _, shine = HOUR; nt = w.node_tree; bg = nt.nodes['Background']; bg.inputs[1].default_value = power
    t = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); r = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(t.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs['Z'], r.inputs[0]); nt.links.new(r.outputs[0], bg.inputs[0]); e = r.color_ramp.elements; e[0].position, e[0].color, e[1].position, e[1].color = .0, (*low, 1), .55, (*up, 1); m_ = e.new(.16); m_.color = (*[a_ * .55 + b_ * .45 for a_, b_ in zip(low, up)], 1)
else: strong, sun, high, side, shine = (3.4, (1, .93, .82), 42, -62, .35) if DAY else (2.0, (1, .55, .28), 16, -62, .35); w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .72, 1, 1) if DAY else (.20, .30, .62, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .9 if DAY else .62
d = bpy.data.lights.new('sun', 'SUN'); d.energy, d.color, d.angle = strong, sun, .03; o = bpy.data.objects.new('sun', d); o.rotation_euler = (math.radians(90 - high), 0, math.radians(float(opt('--sun', side)))); S.collection.objects.link(o)
if opt('--fog', '1') == '1' and HOUR:                                                         # air: far things take the color of the horizon
    S.view_layers[0].use_pass_mist = True; w.mist_settings.start, w.mist_settings.depth, w.mist_settings.falloff = 30, 420, 'QUADRATIC'
at, off = vec(opt('--at', '0,0,2')), vec(opt('--from', '20,-24,14')); cam = bpy.data.cameras.new('c'); cam.sensor_fit = 'VERTICAL'; cam.angle = math.radians(float(opt('--fov', '32'))); cam.clip_end = 2000; o = bpy.data.objects.new('c', cam); o.location = at + off; o.rotation_euler = (-off).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o); S.camera = o
W_, H_ = (int(v) for v in opt('--size', '960x600').split('x')); S.render.engine = 'CYCLES'; S.cycles.samples = int(opt('--samples', '24')); S.cycles.use_denoising = True; S.cycles.max_bounces = 4; S.render.resolution_x, S.render.resolution_y = W_, H_; S.render.threads_mode, S.render.threads = 'FIXED', int(opt('--threads', '3')); S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = shine; S.render.filepath = os.path.abspath(out); bpy.ops.render.render(write_still=True); print('wrote', out)
