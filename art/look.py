"""A quick picture of places at dusk, without the browser: for judging shapes while modelling.

    python look.py porvoo out.png --at -30,-10,3 --from 24,-26,14 --fov 35 --size 960x600 --samples 24
    --at is what to look at (x,y,z), --from is where the camera stands relative to it. Several places: porvoo,shed. --ground 0 hides the ground. --day 1 for daylight.
    Things made with Kit(name, alone=True) stand on a plain floor instead of the island.
"""
import json, math, os, sys
import bpy, numpy as np
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__)); BUILD = os.path.join(HERE, 'build')
arg = [a for a in sys.argv[1:]]; opt = lambda k, d: arg[arg.index(k) + 1] if k in arg else d; names, out = arg[0].split(','), arg[1]; vec = lambda s: Vector([float(v) for v in s.split(',')])
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; DAY = opt('--day', '0') == '1'
def material(name, glow=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes.get('Principled BSDF'); a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'C'; nt.links.new(a.outputs['Color'], b.inputs['Base Color']); x = nt.nodes.new('ShaderNodeVertexColor'); x.layer_name = 'X'; s = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(x.outputs['Color'], s.inputs['Color'])
    r = nt.nodes.new('ShaderNodeMath'); r.operation = 'MULTIPLY_ADD'; r.inputs[1].default_value, r.inputs[2].default_value = -.72, .85; nt.links.new(s.outputs['Red'], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Roughness']); e = nt.nodes.new('ShaderNodeMath'); e.operation = 'MULTIPLY'; e.inputs[1].default_value = 5; nt.links.new(s.outputs['Green'], e.inputs[0]); nt.links.new(a.outputs['Color'], b.inputs['Emission Color']); nt.links.new(e.outputs[0], b.inputs['Emission Strength']); return m
M = material('m')
def show(P, N, C, X, name):
    me = bpy.data.meshes.new(name); n = len(P); me.vertices.add(n); me.vertices.foreach_set('co', P.astype('f').ravel()); me.loops.add(n); me.loops.foreach_set('vertex_index', np.arange(n, dtype='i')); me.polygons.add(n // 3); me.polygons.foreach_set('loop_start', np.arange(0, n, 3, dtype='i')); me.polygons.foreach_set('use_smooth', np.ones(n // 3, bool)); me.update(calc_edges=True)
    for key, v in (('C', C), ('X', X)): a = me.color_attributes.new(key, 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', np.concatenate([v, np.ones((n, 1))], 1).astype('f').ravel())
    me.normals_split_custom_set(N.astype('f').tolist()); me.materials.append(M); o = bpy.data.objects.new(name, me); S.collection.objects.link(o)
for name in names:
    A = np.load(os.path.join(BUILD, name + '.npz')); J = json.load(open(os.path.join(BUILD, name + '.json')))
    for node, info in J['nodes'].items():
        if node + '/P' not in A or node.startswith('clear'): continue
        W = np.array(info['rest']); P = A[node + '/P'] @ W[:3, :3].T + W[:3, 3]; N = A[node + '/N'] @ np.linalg.inv(W[:3, :3]); show(P, N, A[node + '/C'], np.stack([A[node + '/gloss'], A[node + '/glow'], 0 * A[node + '/glow']], 1), node)
    rest = lambda q: np.array(J['nodes'].get(q['node'], dict(rest=np.eye(4)))['rest'])
    for w in J['windows']:
        W = rest(w); r, u, c = W[:3, :3] @ w['r'], W[:3, :3] @ w['u'], W[:3, :3] @ w['at'] + W[:3, 3]; n = np.cross(r, u); q = [c - r * w['w'] / 2 - u * w['h'] / 2, c + r * w['w'] / 2 - u * w['h'] / 2, c + r * w['w'] / 2 + u * w['h'] / 2, c - r * w['w'] / 2 + u * w['h'] / 2]; on = w['seed'] < w['lit'] and w['room'] != 'dark'
        show(np.array([q[0], q[1], q[2], q[0], q[2], q[3]]), np.tile(n, (6, 1)), np.tile([1., .5, .18] if on else [.02, .03, .05], (6, 1)), np.tile([.9, .30 if on and not DAY else 0, 0], (6, 1)), 'win')
    if not DAY:
        for l in J['lamps']:
            W = rest(l); d = bpy.data.lights.new('l', 'POINT'); d.energy = 34 * l['p']; d.color = np.clip(np.array(l['c']) / max(l['c']), 0, 1); d.shadow_soft_size = .15; o = bpy.data.objects.new('l', d); o.location = W[:3, :3] @ l['at'] + W[:3, 3]; S.collection.objects.link(o)
ALONE = all(json.load(open(os.path.join(BUILD, n + '.json'))).get('alone') for n in names)
if ALONE:
    me = bpy.data.meshes.new('floor'); me.from_pydata([(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [], [(0, 1, 2, 3)]); m = bpy.data.materials.new('floor'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value, b.inputs['Roughness'].default_value = (.62, .66, .74, 1), .8; me.materials.append(m); S.collection.objects.link(bpy.data.objects.new('floor', me))
elif opt('--ground', '1') == '1':
    sys.path.insert(0, HERE); from PIL import Image; import island; G = np.load(os.path.join(BUILD, 'ground-mesh.npz')); V, T = G['V'], G['T']; P = V[T].reshape(-1, 3); im = np.asarray(Image.open(os.path.join(HERE, '..', 'public', 'world', 'ground-color.webp')).convert('RGB'))[::-1] / 255.; uv = np.clip(((P[:, :2] + 80) / 160 * 1024).astype(int), 0, 1023); C = im[uv[:, 1], uv[:, 0]] ** 2.2
    W = island._load()['W']; g = np.clip(((P[:, :2] + 80) / 160 * island.N).astype(int), 0, island.N - 1); w = W[:, g[:, 1], g[:, 0]]; paint = np.array([[0, 0, 0], [0, 0, 0], [.33, .22, .14], [.07, .065, .08], [.23, .20, .18], [.86, .90, .97], [.66, .50, .32], [.28, .26, .24]]); k = w[2:5].sum(0) + w[6:].sum(0); C = C * (1 - k[:, None]) + sum(w[i][:, None] * paint[i] for i in (2, 3, 4, 6, 7))
    fn = np.cross(V[T][:, 1] - V[T][:, 0], V[T][:, 2] - V[T][:, 0]); vn = np.zeros_like(V); [np.add.at(vn, T[:, i], fn) for i in range(3)]; vn /= np.linalg.norm(vn, axis=1)[:, None] + 1e-9; show(P, vn[T].reshape(-1, 3), C, np.zeros((len(P), 3)), 'ground')
    me = bpy.data.meshes.new('sea'); me.from_pydata([(-900, -900, 0), (900, -900, 0), (900, 900, 0), (-900, 900, 0)], [], [(0, 1, 2, 3)]); m = bpy.data.materials.new('sea'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value, b.inputs['Roughness'].default_value = (.012, .03, .05, 1), .12; me.materials.append(m); S.collection.objects.link(bpy.data.objects.new('sea', me))
w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .72, 1, 1) if DAY else (.20, .30, .62, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .9 if DAY else .62; S.world = w
d = bpy.data.lights.new('sun', 'SUN'); d.energy, d.color, d.angle = (3.4, (1, .93, .82), .02) if DAY else (2.0, (1, .55, .28), .03); o = bpy.data.objects.new('sun', d); o.rotation_euler = (math.radians(48 if DAY else 74), 0, math.radians(float(opt('--sun', '-62')))); S.collection.objects.link(o)
at, off = vec(opt('--at', '0,0,2')), vec(opt('--from', '20,-24,14')); cam = bpy.data.cameras.new('c'); cam.sensor_fit = 'VERTICAL'; cam.angle = math.radians(float(opt('--fov', '32'))); cam.clip_end = 2000; o = bpy.data.objects.new('c', cam); o.location = at + off; o.rotation_euler = (-off).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o); S.camera = o
W_, H_ = (int(v) for v in opt('--size', '960x600').split('x')); S.render.engine = 'CYCLES'; S.cycles.samples = int(opt('--samples', '24')); S.cycles.use_denoising = True; S.cycles.max_bounces = 4; S.render.resolution_x, S.render.resolution_y = W_, H_; S.render.threads_mode, S.render.threads = 'FIXED', 3; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .35; S.render.filepath = os.path.abspath(out); bpy.ops.render.render(write_still=True); print('wrote', out)
