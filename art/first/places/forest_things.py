"""What stands in the winter forest: the lavvu, the camp fire, the glass igloo, the snowman, the dial of the two suns.

Each thing is drawn around its own origin on z = 0 and faces -y. `forest.py` puts them into the snow.
"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from camp import *

CANVAS, SMOKED, SKIRT = '#ecd2a2', '#9c7450', '#a8653a'
turn = lambda a, r=1, z=0: (r * math.cos(math.radians(a)), r * math.sin(math.radians(a)), z)


# ---------- the camp ----------
def lavvu(k, R=1.72, top=2.42, n=13):
    """A pointed tent on thirteen poles, glowing from inside. Its door faces -y."""
    q = random.Random(4); tip = 2.74; wide = lambda z: R * (1 - z / tip) + .05; step = 360 / n; a0 = -90 + step / 2
    def skin_(zs, first, last, inner=0):
        """Rows of canvas between two poles. It sags a little from pole to pole."""
        return [[turn(a0 + step * i / 2, (wide(z) - inner) * (1 - (.055 if i % 2 else 0) * math.sin(math.pi * min(1, z / tip))), z) for i in range(first * 2, last * 2 + 1)] for z in zs]
    out = lambda z: (0, -9 * R, z)
    def panels(zs, first, last, col, glow, inner=0):
        rows = skin_(zs, first, last, inner); V = [p for r in rows for p in r]; m = len(rows[0]); F = [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(len(rows) - 1) for j in range(m - 1)]
        k.mesh(V, [f[::-1] for f in F] if inner else F, keep=True, col=col, m='cloth', smooth=50); shine(k, glow)
    warm = lambda P: .035 + .20 * np.exp(-((P[:, 2] - .95) / .62) ** 2)
    panels((-.10, .30), 0, n - 1, SKIRT, lambda P: .02 + .10 * np.clip(P[:, 2] / .3, 0, 1)); panels((.30, .62, .95, 1.28, 1.62, 1.95), 0, n - 1, CANVAS, warm); panels((1.95, top), 0, n - 1, SMOKED, lambda P: .03 + 0 * P[:, 2])
    panels((1.52, 1.95), n - 1, n, CANVAS, warm); panels((1.95, top), n - 1, n, SMOKED, lambda P: .03 + 0 * P[:, 2]); panels((0, .7, 1.4, 2.0), 3, n - 4, '#f0b871', lambda P: .42 - .14 * P[:, 2], .06)                       # the inside, seen through the door
    a, b = np.array(turn(a0, wide(.02), .02)), np.array(turn(a0, wide(1.52), 1.52)); f = lambda t, u: tuple(a + (b - a) * t + np.array([.62, -.34, 0]) * (1 - t) * u + np.array([0, -.05, 0]) * math.sin(u * 3))
    k.mesh([f(t, u) for t in (0, .5, 1) for u in (0, .5, 1)], [(0, 1, 4, 3), (1, 2, 5, 4), (3, 4, 7, 6), (4, 5, 8, 7)], col=CANVAS, m='cloth', mods=[thicken(.03)], glow=.05, smooth=50)                                     # the flap, thrown open
    for i in range(n):
        a = a0 + i * step + q.uniform(-3, 3); h = 3.35 + q.uniform(-.22, .28); u, v = turn(a, R * (1 - 2.2 / tip), 2.2), turn(a, R * (1 - h / tip), h); k.tube([u, v], [.050, .038], col=BARK, m='wood', n=6, round=False, j=.05)
    for a in (22, 148, 262): u, v = turn(a, R + .20, -.1), turn(a, wide(2.3) + .10, 2.62); k.tube([u, v], [.055, .04], col=BARK, m='wood', n=6, round=False, j=.05)
    k.lathe([(R * .98, -.04), (R * .9, .07), (0, .08)], col='#5d6b45', m='leaf', n=14)                                          # spruce twigs on the floor
    for x, col, rz in ((-.62, 'red', 12), (.62, 'teal', -12)): pillow(k, .62, 1.75, .26, (x, .42, .08), rz, 3, col, 'cloth', 4, 5); pillow(k, .5, .36, .2, (x * .82, 1.02, .22), rz, 5, 'cream', 'cloth', 4, 3)
    k.tube([(0, 0, 2.3), (0, -.1, 1.52)], .02, col='char', n=5, round=False); lantern(k, (0, -.1, 1.22), 1.25, r=5, p=1.0)
    for x, y in ((1.5, -1.6), (-1.5, -1.6)): k.lamp(x, y, 1.0, 3.6, 'candle', .30, .1, 0)                                       # what shines through the canvas falls on the snow
    k.spot('smoke', 0, 0, 2.85); k.solid(0, 0, 2 * R, h=3)

def campfire(k):
    """Logs, embers, and a black coffee kettle on a birch pole."""
    q = random.Random(8)
    for i in range(8): a = i * 45 + q.uniform(-9, 9); r = q.uniform(.17, .23); k.rock(r, turn(a, .66, .04), (1.15, .95, .9), q.choice(('#6d7083', '#7d7f90', '#5c6076')), n=11, b=0, seed=i)
    k.lathe([(.55, .01), (.36, .07), (0, .16)], col='#ff5a1c', m='led', n=9, glow=.75, smooth=20)
    for i in range(6):
        a = i * 60 + q.uniform(-12, 12); u, v = Vector(turn(a, .52, .07)), Vector(turn(a + 180, .06, .56)); m = u.lerp(v, .52); k.tube([u, m], [.072, .062], col='#3a2c2a', m='wood', n=6, round=False); k.tube([m, v], [.062, .03], col='#ff7a2a', m='led', n=6, round=False, glow=.8)
    k.spot('fire', 0, 0, .18); k.lamp(0, 0, .75, 9, '#ff9340', 2.3, .22, 1.2); k.solid(0, 0, 1.5, h=.8)
    branch(k, [(-1.75, .75, .02), (-.7, .28, .86), (.10, -.06, 1.52)], [.055, .05, .035], col=BIRCH, n=7)
    for s in (1, -1): k.tube([(-1.02 + .10 * s, .42 + .30 * s, -.05), (-.98 - .03 * s, .40 - .09 * s, .82)], .034, col=BARK, m='wood', n=5, round=False)
    with k.at(.07, -.05, .80): kettle(k); k.tube([(0, 0, .44), (.0, 0, .72)], .018, col='iron', m='metal', n=5, round=False)

def kettle(k):
    k.lathe([(0, 0), (.17, 0), (.20, .05), (.165, .20), (.115, .26), (0, .275)], col='black', m='metal', n=14, gloss=.35, smooth=45); k.ball(.035, (0, 0, .295), col='black', n=1, gloss=.4)
    k.tube([(.15, 0, .07), (.26, 0, .15), (.32, 0, .27)], [.05, .036, .028], col='black', m='metal', n=7, round=False, gloss=.35); k.tube([(-.15, 0, .22), (-.15, 0, .36), (0, 0, .45), (.15, 0, .36), (.15, 0, .22)], .018, col='iron', m='metal', n=5)

def log_bench(k, w=1.6, seed=1, fur='#6f5747'):
    """Half a tree on two short logs, with a reindeer hide to sit on."""
    for s in (1, -1): log(k, (s * w * .32, -.30, .10), (s * w * .32, .30, .10), .11, n=7)
    log(k, (-w / 2, 0, .33), (w / 2, .02, .33), .185, n=10); hide(k, .98, 1.05, .20, (.08 - .16 * (seed % 2), 0, .535), 4 * (seed % 3) - 4, fur, seed=seed); k.solid(0, 0, w, .4, h=.6)

def sledge(k):
    """A wooden sledge, packed for two."""
    for s in (1, -1):
        y = s * .31; k.tube([(-1.05, y, .05), (.55, y, .05), (.90, y, .13), (1.08, y, .32), (1.02, y, .52)], .042, col=TAR, m='wood', n=6)
        for x in (-.8, -.1, .5): k.box(.075, .07, .24, (x, y, .06), col=WOOD, m='wood', b=0)
        k.tube([(-.92, y, .28), (-1.12, y, .98)], .034, col=WOOD, m='wood', n=6, round=False)
    k.tube([(1.02, -.31, .52), (1.02, .31, .52)], .036, col=WOOD, m='wood', n=6, round=False); k.tube([(-1.12, -.36, .98), (-1.12, .36, .98)], .04, col=WOOD, m='wood', n=6, round=False)
    for i in range(4): k.box(1.72, .145, .045, (-.10, -.255 + i * .17, .29), col=WOOD, m='wood', b=.01, seg=1, j=.05)
    def bag(x, w, h, col, strap, seed): k.box(w, .54, h, (x, 0, .33), (0, 0, 3 * (seed % 3) - 3), col, b=.13, seg=3, m='cloth'); [k.box(.07, .56, h + .02, (x + s * w * .27, 0, .33), (0, 0, 3 * (seed % 3) - 3), strap, b=.13, seg=2, m='cloth') for s in (1, -1)]
    bag(-.52, .78, .44, 'navy', 'orange', 1); bag(.28, .66, .36, 'red', 'cream', 2)
    k.cyl(.15, .74, (-.50, .37, .90), (90, 0, 0), '#6f5747', n=12, b=.03, m='cloth'); k.cyl(.13, .02, (-.50, -.385, .90), (90, 0, 0), 'cream', n=12, b=0, m='cloth')
    k.tube([(1.05, -.2, .5), (1.5, -.12, .12), (1.95, .12, .03), (2.25, -.05, .03)], .022, col='red', m='cloth', n=5); k.solid(0, 0, 2.2, .8, h=1)

def ski(k, col, tip='cream', lean=0, rz=0):
    """One ski, stuck in the snow."""
    path = [(0, -.3), (0, .55), (0, 1.12), (-.01, 1.62), (-.06, 1.80), (-.15, 1.93)]; w = [.055, .055, .055, .055, .050, .026]
    with k.at(rz=rz, rx=lean):
        rings = [[(-a, y - .018, z), (a, y - .018, z), (a, y + .018, z), (-a, y + .018, z)] for (y, z), a in zip(path, w)]; loft(k, rings[:4], col=col, m='wood', smooth=30); loft(k, rings[3:], col=tip, m='wood', smooth=50); k.box(.10, .09, .16, (0, -.03, .66), col='char', b=.02, seg=1)

def skis(k, col, seed=1):
    """A pair of skis and its poles."""
    for s in (1, -1):
        with k.at(s * .10, .02 * s): ski(k, col, lean=3 * s + 2, rz=4 * s + 8)
        with k.at(s * .30, .10, 0, rx=-4 - 2 * s, ry=6 * s): k.tube([(0, 0, -.2), (0, 0, 1.42)], .022, col='char', n=5, round=False); k.cyl(.036, .20, (0, 0, 1.36), col=col, n=7, b=.01); k.tube([turn(a, .085, .16) for a in range(0, 360, 60)], .016, closed=True, round=False, col='char', n=4)


# ---------- the glass igloo ----------
def igloo(k, R=1.72, ring=.34):
    """A dome of glass triangles with a bed under it, like the ones in Lapland. The entrance faces -y."""
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=R); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -.02], context='VERTS'); bm.verts.index_update()
    V = [(v.co.x, v.co.y, v.co.z + ring) for v in bm.verts]; E = [[v.index for v in e.verts] for e in bm.edges]; T = [[v.index for v in f.verts] for f in bm.faces]; bm.free(); RIB = '#c98a4c'
    for a, b in E: k.tube([V[a], V[b]], .042, col=RIB, m='wood', n=5, round=False)
    for v in V: k.ball(.075, v, col='#7c4f30', n=1, m='metal')
    k.lathe([(R + .13, -.5), (R + .13, ring - .02), (R + .08, ring + .04), (R - .09, ring + .04), (R - .09, .06)], col='#8a4f33', m='boards', n=20, smooth=25)
    k.tube([turn(a, R + .15, ring - .03) for a in range(-64, 245, 14)], .022, col='signal', m='led', glow=1, n=5, round=False)
    for a in (-32, 212): x, y, _ = turn(a, R + .35); k.lamp(x, y, .32, 3, 'signal', .42, .05, .35)
    with part(k, 'clear_igloo'): k.mesh([tuple(np.array(v) * [.985, .985, 1]) for v in V], T, col='#bfe3f2', m='glass', gloss=1, smooth=0)
    # what is inside
    k.lathe([(R - .08, .05), (0, .06)], col='#b98955', m='wood', n=20); hide(k, 1.1, .85, 9, (.0, -.80, .075), 0, seed=5)
    with k.at(0, .30, .06):
        k.box(1.42, 1.86, .30, col='#7c4f30', m='wood', b=.03, seg=1); k.box(1.34, 1.78, .20, (0, 0, .28), col='white', m='cloth', b=.08, seg=2); pillow(k, 1.46, 1.22, .17, (0, -.32, .45), 0, 7, 'white', 'cloth', 6, 5)
        pillow(k, 1.52, .62, .14, (0, -.56, .54), 0, 2, 'red', 'cloth', 6, 3); [k.box(1.50, .085, .03, (0, -.56 + s * .17, .655), col='cream', m='cloth', b=.012, seg=1) for s in (1, -1)]; k.box(1.42, .09, .74, (0, .92, 0), col='#7c4f30', m='wood', b=.03, seg=1)
        for s in (1, -1): pillow(k, .62, .44, .24, (s * .34, .62, .46), s * 5, 9 + s, 'cream', 'cloth', 4, 3)
    with k.at(-1.05, -.10, .06): stump(k, .19, .40, snow=0); k.lathe([(.0, .40), (.07, .40), (.03, .46), (.03, .58)], col='iron', n=8); k.lathe([(.14, .56), (.08, .76), (0, .76)], col='lamp', m='led', glow=.9, n=10); k.lamp(0, 0, .66, 6, 'lamp', 1.5, .12, .8)
    bulbs = [Vector(turn(a, R * .80, ring + R * .52 - .10 * abs(math.sin(math.radians(a * 2.5))))) for a in range(-60, 241, 20)]; k.tube(bulbs, .014, col='char', n=4, round=False)
    for i, p in enumerate(bulbs):
        k.ball(.046, p, col='lamp', n=1, m='led', glow=1)
        if i in (2, 13): k.lamp(p.x * .9, p.y * .9, p.z, 4.5, 'lamp', .55, .05, .5)
    # a thick cap of snow on the side away from the road, where nobody shovels
    lean = Euler((0, math.radians(43), 0)).to_matrix(); rows = []; edge = lambda a: .70 + .09 * math.sin(math.radians(a * 3)) + .05 * math.sin(math.radians(a * 5 + 40))
    for t, up in ((1, .03), (.97, .12), (.75, .19), (.4, .21), (.05, .21)): rows.append([tuple(lean @ Vector(turn(a, (R + up) * math.sin(t * edge(a)), (R + up) * math.cos(t * edge(a)))) + Vector((0, 0, ring))) for a in range(0, 361, 18)])
    sheet(k, rows, (9, 0, 9), col='snow', m='snow', smooth=70)
    # the way in
    with k.at(0, -R - .22, 0):
        gable(k, 1.10, 1.0, 1.42, pitch=40, col='#8a4f33', base=None, b=.01, sub=0); roof(k, 1.10, 1.0, 1.42, pitch=40, over=(.20, .16), col=TAR, m='boards', snow=.20, th=.07)
        k.box(.70, .05, 1.36, (0, -.52, 0), col='teal', m='boards', b=.01, seg=1); k.box(.86, .07, .09, (0, -.53, 1.36), col='cream', m='wood', b=0); [k.box(.09, .07, 1.42, (s * .40, -.53, 0), col='cream', m='wood', b=0) for s in (1, -1)]; k.window(0, .72, .36, .46, -.555, 'home', 1)
    k.solid(0, 0, 2 * R + .2, h=3); k.solid(0, -R - .3, 1.2, 1.2, h=2)

def weather_station(k):
    """A mast that listens to the wind: turning cups, a vane, and a line of light."""
    for a in (30, 150, 270): k.tube([turn(a, .52, -.1), (0, 0, .85)], .026, col='steel', m='metal', n=5, round=False)
    k.tube([(0, 0, -.1), (0, 0, 2.42)], .042, col='silver', m='metal', n=7, round=False, gloss=.4); k.tube([(-.52, 0, 2.36), (.52, 0, 2.36)], .03, col='silver', m='metal', n=6, round=False, gloss=.4)
    k.box(.40, .36, .46, (0, 0, 1.18), col='white', m='wood', b=.02, seg=1)
    for i in range(3): k.box(.46, .42, .035, (0, 0, 1.24 + i * .13), col='#cfd6dd', m='wood', b=0)
    pillow(k, .48, .44, .15, (0, 0, 1.64), seed=3, nx=4, ny=4); k.box(.62, .05, .40, (.05, -.24, 1.90), (-38, 0, 0), 'navy', m='metal', b=.01, seg=1, gloss=.8); k.box(.70, .035, .48, (.05, -.225, 1.87), (-38, 0, 0), 'silver', m='metal', b=.01, seg=1)
    k.tube([turn(a, .075, 1.06) for a in range(0, 360, 60)], .024, col='signal', m='led', n=5, closed=True, round=False, glow=1); k.lamp(0, -.3, 1.0, 2.4, 'signal', .35, .05, .35)
    with part(k, 'wind', (-.50, 0, 2.38)):
        k.cyl(.03, .16, col='char', n=7, b=0)
        for a in (0, 120, 240): x, y, _ = turn(a, .22); k.tube([(0, 0, .14), (x, y, .14)], .016, col='char', n=4, round=False); k.ball(.085, (x, y, .14), k=(1, 1, .9), col='orange', n=1, m='metal')
    with part(k, 'vane', (.50, 0, 2.38)): k.cyl(.03, .14, col='char', n=7, b=0); k.tube([(0, -.30, .14), (0, .26, .14)], .02, col='char', n=5, round=False); k.mesh([(0, .10, .14), (0, .34, .02), (0, .38, .30)], [(0, 1, 2)], col='orange', m='metal', mods=[thicken(.02)]); k.mesh([(-.05, -.26, .14), (.05, -.26, .14), (0, -.42, .14)], [(0, 1, 2)], col='orange', m='metal', mods=[thicken(.03)])
    k.solid(0, 0, .6, h=2)


# ---------- people were here ----------
def snowman(k):
    """He is dressed for his work: a white collar, a dark tie, a black name tag. The tag is empty, so he could be anybody."""
    c = Clay(floor=-.15).egg((0, 0, .38), (.54, .52, .47)).egg((0, 0, 1.00), (.385, .37, .36), melt=.09); flesh(k, c, *c.mesh(420, .035), 'snow', m='snow', gloss=0)
    k.lathe([(.30, 1.165), (.34, 1.20), (.325, 1.25), (.24, 1.27)], col='navy', m='cloth', n=16, smooth=60); k.lathe([(.265, 1.25), (.285, 1.30), (.245, 1.375), (.21, 1.375)], col='#ffffff', m='cloth', n=16, smooth=40)      # the tie runs around under the collar
    for s in (1, -1): k.mesh([(s * .015, -.30, 1.345), (s * .17, -.27, 1.37), (s * .285, -.21, 1.27), (s * .215, -.40, 1.09), (s * .035, -.345, 1.25)], [(0, 1, 2, 3, 4)], col='#ffffff', m='cloth', mods=[thicken(.05)], b=.012, seg=1)
    k.mesh([(-.055, -.30, 1.245), (.055, -.30, 1.245), (.042, -.345, 1.15), (-.042, -.345, 1.15)], [(0, 1, 2, 3)], col='navy', m='cloth', mods=[thicken(.06)], b=.01, seg=1)                      # knot
    k.mesh([(-.045, -.352, 1.15), (.045, -.352, 1.15), (.085, -.405, .80), (0, -.40, .69), (-.085, -.405, .80)], [(0, 1, 2, 3, 4)], col='navy', m='cloth', mods=[thicken(.035)], b=.008, seg=1)
    k.mesh([(-.066, -.424, .93), (.066, -.424, .93), (.076, -.428, .87), (-.076, -.428, .87)], [(0, 1, 2, 3)], col='#c94b3a', m='cloth', mods=[thicken(.02)])                                   # one bright stripe
    k.box(.175, .03, .075, (.225, -.332, 1.03), (6, 0, 32), 'black', b=.012, seg=1, gloss=.5); k.box(.115, .012, .018, (.227, -.348, 1.075), (6, 0, 32), '#d9dde4', b=0)
    branch(k, [(-.34, 0, 1.08), (-.62, -.12, .92), (-.88, -.30, .96)], [.034, .028, .020], n=5); k.tube([(-.76, -.21, .92), (-.88, -.16, .84)], .015, col=BARK, m='wood', n=4, round=False)
    with part(k, 'snowman_arm', (.34, 0, 1.10)): branch(k, [(0, 0, 0), (.30, -.06, .16), (.50, -.08, .46)], [.034, .028, .020], n=5); [k.tube([(.44, -.075, .36), p], .016, col=BARK, m='wood', n=4, round=False) for p in ((.62, -.09, .46), (.40, -.07, .56), (.56, -.02, .58))]
    with part(k, 'snowman_head', (0, 0, 1.30)):
        c = Clay().egg((0, 0, .22), (.262, .255, .25)); flesh(k, c, *c.mesh(220, .03), 'snow', m='snow', gloss=0); k.lathe([(.045, 0), (.034, .10), (.02, .22), (0, .30)], (0, -.225, .215), (97, 0, 0), '#f08a2c', n=8, smooth=60)
        for s in (1, -1): k.ball(.034, (s * .092, -.222, .30), col='black', n=1, gloss=.7); k.tube([(s * .135, -.222, .375), (s * .062, -.243, .392)], .014, col=BARK, n=4, round=False)
        k.tube([(-.105, -.226, .155), (-.055, -.247, .118), (0, -.253, .107), (.055, -.247, .118), (.105, -.226, .155)], .016, col='black', n=5)
        k.lathe([(.262, .335), (.285, .35), (.285, .425), (.262, .44)], col='white', m='cloth', n=16, smooth=50); k.lathe([(.262, .43), (.262, .47), (.225, .57), (.13, .65), (0, .675)], col='blue', m='cloth', n=16, smooth=60); k.lathe([(.270, .475), (.262, .515), (.246, .545)], col='white', m='cloth', n=16, smooth=60); k.ball(.082, (0, 0, .72), col='white', n=2, m='cloth')
    k.solid(0, 0, .9, h=1.8)

def board(k, id, w=1.0, h=1.33):
    """A photo under its own small roof, with a lamp."""
    z = .98
    for s in (1, -1): k.box(.13, .13, z + h + .20, (s * (w / 2 + .13), .03, -.1), col='#7c4f30', m='wood', b=.015, seg=1); k.tube([(s * (w / 2 + .13), .02, z + h - .28), (s * (w / 2 + .13), -.34, z + h + .06)], .035, col='#7c4f30', m='wood', n=6, round=False)
    k.box(w + .16, .07, h + .16, (0, .04, z - .08), col='#4a3226', m='wood', b=.012, seg=1); k.panel(id, w, h, (0, -.006, z + h / 2)); k.box(w + .5, .16, .09, (0, .02, z - .20), col='#7c4f30', m='wood', b=.015, seg=1)
    with k.at(0, 0, z + h + .12):
        for s in (1, -1): k.box(w + .70, .56, .055, (0, s * .22, .10), (s * -28, 0, 0), TAR, m='boards', b=.01, seg=1)
        pillow(k, w + .74, .98, .27, (0, 0, .10), seed=4, nx=8, ny=5)
    k.tube([(-w / 2 + .04, -.20, z + h + .05), (w / 2 - .04, -.20, z + h + .05)], .028, col='lamp', m='led', n=5, round=False, glow=1); k.lamp(0, -.62, z + h - .02, 3.6, 'lamp', 1.0, .08, .4, 1); k.solid(0, 0, w + .5, .3, h=2)

def hay(k, w, seed=3):
    """The hay in the crib: a soft mound that swells over both rails, with loose wisps."""
    q = random.Random(seed); c = Clay().limb([(-w * .43, 0, .52, .13), (w * .43, 0, .52, .13)]).limb([(-w * .40, 0, .84, .25), (w * .40, 0, .84, .25)], melt=.12)
    for i in range(6): c.egg(((i - 2.5) * w * .165, q.uniform(-.06, .06), 1.10 + q.uniform(-.04, .06)), (.30, .54 + q.uniform(-.05, .05), .22 + q.uniform(-.03, .04)), (0, 0, q.uniform(-25, 25)), melt=.07)
    flesh(k, c, *c.mesh(620, .045), '#d9a441', [('#f0cd7c', lambda P: 1.20 - P[:, 2], .22), ('#b27a34', lambda P: P[:, 2] - .74, .20)], m='cloth', gloss=0)
    for i in range(26):
        s, x = 1 if i % 2 else -1, (i + .5 - 13) * w * .037; a = q.uniform(-.14, .14); drop = q.uniform(.10, .34)
        branch(k, [(x, s * .42, 1.12), (x + a * .5, s * .56, 1.14), (x + a, s * .62, 1.10 - drop)], [.034, .028, .008], 2, col=q.choice(('#f0cd7c', '#d9a441', '#c48d38')), m='cloth', n=3)

def hay_heap(k, at):
    """Some hay that fell down, which is why it tastes better."""
    c = Clay(floor=-.05).egg((0, 0, .05), (.62, .36, .20), (0, 0, 8)).egg((-.42, .08, .03), (.34, .26, .13), melt=.06).egg((.40, -.10, .04), (.36, .24, .15), melt=.06); q = random.Random(5)
    with k.at(*at):
        flesh(k, c, *c.mesh(260, .04), '#d9a441', [('#f0cd7c', lambda P: .17 - P[:, 2], .10)], m='cloth', gloss=0)
        for i in range(9): a = i * 40 + q.uniform(-12, 12); branch(k, [turn(a, .30, .14), turn(a + 8, .62, .10), turn(a + 14, .86, .03)], [.034, .028, .008], 2, col=q.choice(('#f0cd7c', '#d9a441', '#c48d38')), m='cloth', n=3)

def rack(k, w=2.3):
    """A crib full of hay for the reindeer, under a roof with a lot of snow."""
    for x in (-w / 2, w / 2):
        for y in (-.48, .48): k.box(.12, .12, 1.95, (x, y, -.25), (0, 0, 0), BARK, m='wood', b=.015, seg=1)
        k.tube([(x, -.48, .40), (x, .48, 1.05)], .04, col=BARK, m='wood', n=5, round=False); k.tube([(x, .48, .40), (x, -.48, 1.05)], .04, col=BARK, m='wood', n=5, round=False)
    for s in (1, -1):
        k.tube([(-w / 2, s * .44, 1.04), (w / 2, s * .44, 1.04)], .045, col=WOOD, m='wood', n=6, round=False)
        for i in range(7): x = -w / 2 + w * (i + .5) / 7; k.tube([(x, s * .08, .40), (x, s * .43, 1.02)], .028, col=WOOD, m='wood', n=5, round=False)
    k.box(w, .16, .08, (0, 0, .33), col=WOOD, m='wood', b=0)
    hay(k, w)
    with k.at(rz=90): roof(k, 1.10, w, 1.68, pitch=30, over=(.32, .30), col=TAR, m='boards', snow=.26, th=.06)
    k.solid(0, 0, w + .1, 1.1, h=2)

def deer_sign(k):
    """Watch out, reindeer."""
    k.tube([(0, .05, -.3), (0, .05, 2.05)], .042, col='steel', m='metal', n=7, round=False, gloss=.4); s = 1.08; h = s * .866; tri = lambda e, y: [(-s / 2 + e * 1.73, y, 1.55 + e), (s / 2 - e * 1.73, y, 1.55 + e), (0, y, 1.55 + h - e * 2)]
    k.slab([(x, z) for x, _, z in tri(0, 0)], .035, col='red', m='metal', b=.03, seg=2, gloss=.4); k.slab([(x, z) for x, _, z in tri(.085, 0)], .012, (0, -.022, 0), col='#ffcf3a', m='metal', b=0, gloss=.4)
    body = [(-.34, .235), (-.27, .31), (-.24, .325), (-.17, .285), (-.09, .25), (.08, .245), (.17, .24), (.235, .205), (.215, .12), (.225, .0), (.215, -.17), (.175, -.17), (.165, -.02), (.11, .07), (.075, -.165), (.035, -.165), (.05, .06), (-.05, .055), (-.055, -.17), (-.095, -.17), (-.11, .02), (-.135, -.02), (-.12, -.13), (-.155, -.14), (-.175, -.02), (-.165, .09), (-.235, .17), (-.31, .185)]
    with k.at(.03, -.034, 1.90, k=.82):
        k.slab(body, .012, col='black', b=0, m='metal')
        for P in ([(-.235, .32), (-.16, .40), (-.13, .50), (-.17, .60)], [(-.255, .32), (-.27, .42), (-.33, .52)], [(-.135, .48), (-.06, .56)], [(-.275, .43), (-.23, .52)]): k.tube([(x, 0, z) for x, z in P], .019, col='black', n=4, round=False)
    k.tube([(-.46, .0, 1.615), (-.02, 0, 1.55 + h + .02)], .035, col='snow', m='snow', n=6, round=False); k.solid(0, 0, .2, h=2.5)

def marker(k, h=1.45):
    """The stick that shows the snowplough where the road ends."""
    k.tube([(0, 0, -.3), (0, 0, h)], .030, col='#f0641e', m='plain', n=6, round=False); k.tube([(0, 0, h - .30), (0, 0, h - .14)], .036, col='white', m='led', n=6, round=False, glow=.18)


# ---------- the longest and the shortest day ----------
def two_suns(k, R=1.15, r=.76):
    """A dial for the light of Tampere. The stone is the horizon. The outer arc is the longest day of the year, 19 and a half hours, the inner one the shortest, five.
    The words go on panel `sun`. Nodes `sun_long` and `sun_short` turn around the middle of the dial and carry a small sun each."""
    top = .74; half = 19.5 * 15 / 2; z = top + R * math.cos(math.radians(180 - half)); arc = lambda a, b, r, y, n: [(r * math.sin(math.radians(t)), y, z + r * math.cos(math.radians(t))) for t in np.linspace(a, b, n)]
    k.box(1.72, .52, top + .3, (0, 0, -.3), col='#565c70', m='stone', b=.05, seg=2, sub=.7); k.panel('sun', 1.2, .5, (0, -.268, .38)); pillow(k, 1.76, .56, .15, (0, 0, top - .02), seed=2, nx=9, ny=4)
    k.tube(arc(-half, half, R, .05, 34), .060, col='#3a3230', m='metal', n=6, round=False); k.tube(arc(0, 345, r, .05, 24), .042, col='#3a3230', m='metal', n=6, round=False, closed=True)
    k.tube(arc(-half + 1, half - 1, R, -.035, 34), .045, col='#ffd98a', m='led', n=6, round=False, glow=1); k.tube(arc(-37.5, 37.5, r, -.02, 9), .045, col='#ff7a30', m='led', n=6, round=False, glow=1)
    for h in range(24):
        a = h * 15
        if abs(a - 180) > 20 and h % 2 == 0: k.tube([arc(a, a + 1, 1.02, .0, 2)[0], arc(a, a + 1, .90 if h % 6 else .84, .0, 2)[0]], .030, col='#d8c7a4', m='metal', n=5, round=False)
    for name, rr, a, s in (('sun_long', R, -52, .125), ('sun_short', r, 14, .10)):
        with part(k, name, (0, -.05, z), (0, a, 0)): k.ball(s, (0, 0, rr), col='#ffe2a0' if rr == R else '#ff9548', n=2, m='led', glow=1)
    for x, zz, c, p in ((-.8, z + .55, '#ffc970', .9), (.8, z + .55, '#ffc970', .9), (0, top + .25, '#ff9a50', .8)): k.lamp(x, -.45, zz, 5, c, p, .1, .5)
    k.solid(0, 0, 1.8, .6, h=3)
