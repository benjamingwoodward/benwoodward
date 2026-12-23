"""Building parts shared by every place: framed windows, doors, roofs with snow, lamps, string lights, crates.

All of them face -y and take a Kit first. Turn them with `with k.at(x, y, z, rz=...)`.
"""
from kit import *


# ---------- openings ----------
def window(k, x, z, w=.8, h=1.1, nx=2, nz=2, y=0, frame='white', room='home', lit=.85, sill=True, fw=.08, deep=.10, cap=False, snow=False, spill=1):
    """A framed window on a wall whose face is at y. Bottom of the glass at z. nx, nz: panes across and up."""
    k.window(x, z, w, h, y - .012, room, lit, spill=spill)
    for s in (1, -1): k.box(fw, deep, h + 2 * fw, (x + s * (w + fw) / 2, y - deep * .3, z - fw), col=frame, m='wood', b=.010, seg=1)
    for zz in (z - fw, z + h): k.box(w, deep * .92, fw, (x, y - deep * .3, zz), col=frame, m='wood', b=.008, seg=1)
    with k.small():
        for i in range(1, nx): k.box(.030, .035, h, (x - w / 2 + w * i / nx, y - .024, z), col=frame, b=0)
        for i in range(1, nz): k.box(w, .032, .030, (x, y - .023, z + h * i / nz - .015), col=frame, b=0)
    if sill: k.box(w + 2 * fw + .10, .17, .05, (x, y - .055, z - fw - .05), col=frame, m='wood', b=.012, seg=1)
    if cap: k.box(w + 2 * fw + .16, .16, .07, (x, y - .055, z + h + fw), col=frame, m='wood', b=.014, seg=1)
    if snow: k.box(w + 2 * fw + .06, .15, .07, (x, y - .06, z - fw), col='snow', m='snow', b=.032, seg=2)

def door(k, x, w=.95, h=2.1, y=0, z=0, col='teal', frame='white', glass=True, step=True, knob='gold', room='home'):
    fw = .09; k.box(w, .06, h, (x, y - .01, z), col=col, m='boards', b=.012)
    for s in (1, -1): k.box(fw, .13, h + fw, (x + s * (w + fw) / 2, y - .03, z), col=frame, m='wood', b=.012, seg=1)
    k.box(w + 2 * fw + .06, .16, fw, (x, y - .04, z + h), col=frame, m='wood', b=.012, seg=1)
    if glass: k.window(x, z + h * .54, w * .6, h * .36, y - .046, room, .95, spill=.5); k.box(w * .62, .02, h * .30, (x, y - .044, z + h * .12), col=col, b=.008, seg=1, j=.05)
    else:
        for q in (.10, .54): k.box(w * .66, .02, h * .36, (x, y - .044, z + h * q), col=col, b=.010, seg=1, j=.05)
    with k.small(): k.ball(.03, (x + w * .39, y - .07, z + h * .47), col=knob, n=1, gloss=.8, m='metal')
    if step: k.box(w + .5, .5, .14, (x, y - .27, z - .14), col='stone', m='stone', b=.025, sub=.6)

def double_door(k, x, w=1.7, h=2.1, y=0, z=0, col='falu2', frame='white', brace=True):
    """Barn and warehouse doors with a Z brace."""
    for s in (1, -1):
        k.box(w / 2 - .02, .05, h, (x + s * w / 4, y - .02, z), col=col, m='boards', b=.01, seg=1)
        if brace:
            for zz in (.18, h - .28): k.box(w / 2 - .10, .025, .11, (x + s * w / 4, y - .055, z + zz), col=frame, m='wood', b=.006, seg=1)
            a = math.atan2(h - .46, w / 2 - .10); k.box(math.hypot(w / 2 - .10, h - .46) - .1, .02, .10, (x + s * w / 4, y - .053, z + h / 2 - .02), (0, -s * math.degrees(a), 0), frame, m='wood', b=.005, seg=1, mid=True)
        k.box(.10, .10, h + .10, (x + s * (w / 2 + .05), y - .03, z), col=frame, m='wood', b=.01, seg=1)
    k.box(w + .28, .12, .11, (x, y - .035, z + h), col=frame, m='wood', b=.01, seg=1)


# ---------- walls and roofs ----------
def gable(k, w, d, h, pitch=40, col='cream', m='boards', base='stone2', sub=.7, trim=None, b=.02, base_h=.35, skirt=1.2, **kw):
    """Walls of a house whose gable end faces you. Front at y = -d/2, eaves at h. skirt: how far the footing goes underground."""
    r = math.tan(math.radians(pitch)) * w / 2; k.slab([(-w / 2, 0), (w / 2, 0), (w / 2, h), (0, h + r), (-w / 2, h)], d, col=col, m=m, b=b, sub=sub, **kw)
    if base: k.box(w + .12, d + .12, base_h + skirt, (0, 0, -skirt), col=base, m='stone', b=.02, sub=.8)
    if trim:
        for sx in (1, -1):
            for sy in (1, -1): k.box(.14, .14, h - .03, (sx * w / 2, sy * d / 2, .02), col=trim, m='wood', b=.014, seg=1)
    return h + r

def roof(k, w, d, h, pitch=40, over=(.30, .30), col='char', m='shingle', th=.08, seams=0, rows=0, snow=0, ridge=True, trim=None, bare=0, seed=0, j=.05):
    """Two slopes with the ridge along y, over walls w wide and d deep with eaves at h. snow: thickness of the snow on it. bare: how much of each slope the snow has slid off."""
    c, t = math.cos(math.radians(pitch)), math.tan(math.radians(pitch)); rise = t * w / 2; L = (w / 2 + over[0]) / c; D = d + 2 * over[1]
    for s in (0, 180):
        with k.at(0, 0, h + rise, rz=s):
            with k.at(ry=pitch):
                k.box(L, D, th, (L / 2, 0, 0), col=col, m=m, b=.012, sub=.7, j=j)
                if seams:
                    n = max(2, round(D / seams))
                    for i in range(n + 1): k.box(L - .01, .028, .04, (L / 2, -D / 2 + .02 + (D - .04) * i / n, th), col=col, m='metal', b=0)
                for i in range(rows): u = L / rows; k.box(u + .05, D + .02, .03, (u * (i + .5), 0, th + .012), (0, 2.5, 0), col, m=m, b=.006, seg=1, sub=.9, j=j)
                if snow: snow_sheet(k, L * (1 - bare), D, snow, at=(0, 0, th - .02), seed=seed + s)
                if trim:
                    for q in (1, -1): k.box(L + .01, .05, .19, (L / 2, q * (D / 2 + .012), -.12), col=trim, m='wood', b=.008, seg=1)
    if ridge and not snow: k.box(.22, D + .02, .07, (0, 0, h + rise + th / c - .03), col=col, m=m, b=.025)
    if snow: k.box(snow * 1.5, D - .03, snow * .9, (0, 0, h + rise + th / c - .06), col='snow', m='snow', b=snow * .42, seg=3)
    return h + rise

def snow_sheet(k, L, D, t=.16, at=(0, 0, 0), rot=(0, 0, 0), seed=0, hang=.10):
    """A thick, soft sheet of snow from x=0 to L and D wide, with a wavy lower edge that hangs over."""
    q = random.Random(seed); n = max(6, round(D / .28)); m = max(3, round(L / .5)); ph = [q.uniform(0, 6.28) for _ in range(3)]; edge = lambda v: hang * (.55 + .45 * math.sin(v * 2.1 + ph[0]) * math.sin(v * .9 + ph[1])) + .04 * math.sin(v * 5.3 + ph[2])
    V, F, prof = [], [], [(0, 0), (0, t * .75), (.12, t)] + [(i / m, t * (1 + .12 * math.sin(i * 1.9 + ph[1]))) for i in range(1, m)] + [(1, t * .98), (1.0, t * .42), (1.0, 0)]
    for i in range(n + 1):
        v = -D / 2 + D * i / n; side = min(1, .55 + .45 * min(i, n - i) / 1.0)
        for p, (u, z) in enumerate(prof):
            x = min(L * u, L) + (edge(v) if u >= 1 else 0) + (.05 if p == len(prof) - 2 else 0); V.append((x, v * (1 - .012 * (1 - side)), z * side - (.05 if p == len(prof) - 1 else 0)))
    K_ = len(prof)
    for i in range(n):
        for p in range(K_ - 1): a = i * K_ + p; F.append((a, a + 1, a + K_ + 1, a + K_))
        F.append((i * K_ + K_ - 1, i * K_, (i + 1) * K_, (i + 1) * K_ + K_ - 1))
    F += [tuple(range(K_)), tuple(range(n * K_, (n + 1) * K_))]; return k.mesh(V, F, at, rot, 'snow', m='snow', smooth=70)

def snow_heap(k, r, at=(0, 0, 0), kk=(1, 1, .45), rot=0, seed=1):
    """Shovelled or drifted snow."""
    q = random.Random(seed); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1); D = [(Vector((q.gauss(0, 1), q.gauss(0, 1), abs(q.gauss(0, .6)))).normalized(), q.uniform(.0, .28)) for _ in range(7)]
    for v in bm.verts: c = v.co.normalized(); s = 1 + sum(h * max(0, c.dot(d)) ** 4 for d, h in D) - .10; v.co = Vector((c.x * s * r * kk[0], c.y * s * r * kk[1], max(c.z, -.15) * s * r * kk[2]))
    o = k.object(bm, 0, smooth=180); put(o, at, (0, 0, rot)); return k.add(o, 'snow', m='snow')

def icicles(k, w, at=(0, 0, 0), rz=0, n=None, long=.35, seed=0):
    q = random.Random(seed)
    with k.small(), k.at(*at, rz=rz):
        for i in range(n or round(w / .22)): l = long * q.uniform(.2, 1); k.cyl(.022 * (.6 + l), l, (q.uniform(-w / 2, w / 2), 0, 0), (180, 0, 0), 'ice', r2=.002, n=5, b=0, m='ice', gloss=.7)

def chimney(k, x, y, z, h=1.2, w=.5, col='brick', cap='stone', smoke=None, snow=0):
    k.box(w, w, h, (x, y, z), col=col, m='brick', b=.02, sub=.4, j=.03); k.box(w + .12, w + .12, .10, (x, y, z + h), col=cap, m='stone', b=.02); k.box(w * .55, w * .55, .14, (x, y, z + h + .08), col='char', b=.02)
    if snow: k.box(w + .10, w + .10, snow, (x, y, z + h + .09), col='snow', m='snow', b=snow * .45, seg=2)
    if smoke: k.spot(smoke, x, y, z + h + .3)

def cornice(k, w, d, z, col='white', steps=((.10, .10), (.18, .08), (.12, .05)), m='plaster'):
    for o, h in steps: k.box(w + 2 * o, d + 2 * o, h, (0, 0, z), col=col, m=m, b=.018, seg=1, sub=1.2); z += h
    return z

def awning(k, w, d=1.1, drop=.55, at=(0, 0, 0), a='orange', b_='cream', n=9):
    """Striped cloth on a frame, with a scalloped edge."""
    x0, y0, z0 = at; u = w / n
    for i in range(n):
        x = x0 - w / 2 + (i + .5) * u; V = []; m = 5
        for q in range(m + 1): t = q / m; V += [(x + s * u / 2, y0 - d * t, z0 - drop * t + .10 * math.sin(t * math.pi)) for s in (-1, 1)]
        F = [(q * 2, q * 2 + 1, q * 2 + 3, q * 2 + 2) for q in range(m)]; e = len(V); V += [(x - u / 2 + u * p / 4, y0 - d - .004, z0 - drop - .16 - .055 * math.sin(math.pi * p / 4)) for p in range(5)]; F += [(e - 2, e - 1, e + 4, e + 3, e + 2, e + 1, e)]
        k.mesh(V, F, col=a if i % 2 == 0 else b_, m='cloth', mods=[thicken(.014)], smooth=30)
    for s in (1, -1): k.tube([(x0 + s * (w / 2 - .03), y0, z0 - drop - .10), (x0 + s * (w / 2 - .03), y0 - d + .02, z0 - drop - .02)], .012, round=False, n=6)


# ---------- light ----------
def lamppost(k, h=3.2, col='char', r=9, p=1, snow=False):
    """An old street lamp: cast post, glass lantern."""
    k.lathe([(0, 0), (.13, 0), (.13, .10), (.085, .16), (.075, .55), (.05, .62), (.042, h - .35), (.06, h - .30), (.03, h - .22), (0, h - .22)], col=col, m='metal', n=12, smooth=50, gloss=.3)
    k.lathe([(0, h - .22), (.07, h - .22), (.13, h + .10), (0, h + .10)], col='lamp', m='led', n=8, glow=1, smooth=20); k.lathe([(.16, h + .09), (.15, h + .13), (.05, h + .24), (.02, h + .32), (0, h + .33)], col=col, m='metal', n=8, smooth=30, gloss=.3)
    if snow: k.lathe([(.17, h + .13), (.15, h + .20), (.06, h + .31), (0, h + .34)], col='snow', m='snow', n=10)
    k.solid(0, 0, .22, h=3); k.lamp(0, 0, h - .05, r, p=p, size=.13)

def lantern(k, at=(0, 0, 0), s=1, col='char', r=4.5, p=.55, color='candle'):
    """A hand lantern with a candle, standing or hanging (its base at `at`)."""
    with k.at(*at, k=s): k.box(.20, .20, .035, col=col, m='metal', b=.008); k.box(.15, .15, .20, (0, 0, .035), col=color, m='led', b=.01, glow=.9); k.box(.21, .21, .03, (0, 0, .235), col=col, m='metal', b=.008); k.cyl(.10, .09, (0, 0, .262), col=col, m='metal', r2=.03, n=4, b=.004); k.tube([(-.05, 0, .35), (0, 0, .42), (.05, 0, .35)], .008, col=col, n=5); k.lamp(0, 0, .16, r, color, p, .06, .7)

def string_lights(k, a, b, sag=.45, n=None, col='char', color='lamp', size=.045, p=.10, every=3):
    """Warm bulbs on a wire from a to b. Every third bulb really lights its surroundings."""
    a, b = Vector(a), Vector(b); n = n or max(4, round((b - a).length / .42)); P = [a.lerp(b, i / n) - Vector((0, 0, sag * 4 * (i / n) * (1 - i / n))) for i in range(n + 1)]
    k.tube([tuple(p) for p in P], .008, col=col, n=4, round=False)
    for i, q in enumerate(P[1:-1]):
        k.ball(size, (q.x, q.y, q.z - size), k=(1, 1, 1.2), col=color, n=1, glow=1, m='led')
        if i % every == 1: k.lamp(q.x, q.y, q.z - size, 3.6, color, p * every, size, .5)

def led(k, points, color='signal', r=.018, glow=1, p=.12, reach=2.2, every=1.0, halo=.35, closed=False):
    """A thin line of light: the technical layer. Lights what is next to it."""
    k.tube(points, r, col=color, n=5, round=False, glow=glow, m='led', closed=closed); P = [Vector(q) for q in points]; P = P + [P[0]] if closed else P
    for a, b in zip(P, P[1:]):
        L = (b - a).length; m = max(1, round(L / every))
        for i in range(m): q = a.lerp(b, (i + .5) / m); k.lamp(q.x, q.y, q.z, reach, color, p, .04, halo)


# ---------- things ----------
def parcel(k, w=.5, d=.42, h=.36, at=(0, 0, 0), rz=0, col='#c99f6b', tape='orange', label=True):
    with k.at(*at, rz=rz):
        k.box(w, d, h, col=col, b=.012, seg=1, j=.05); k.box(.055, d + .006, h + .006, (0, 0, -.003), col=tape, b=0)
        if label: k.box(w * .28, .004, h * .34, (w * .26, -d / 2 - .002, h * .42), col='white', b=0); k.box(w * .18, .004, .012, (w * .26, -d / 2 - .004, h * .62), col='char', b=0)

def crate(k, s=.8, at=(0, 0, 0), rz=0, col='pine'):
    with k.at(*at, rz=rz):
        k.box(s - .06, s - .06, s - .06, (0, 0, .03), col='oak', m='wood', b=0)
        for a in (0, 90, 180, 270):
            with k.at(rz=a):
                for i in range(4): k.box(s - .02, .025, s / 4 - .018, (0, -s / 2 + .02, i * s / 4 + .009), col=col, m='wood', b=.006, seg=1, j=.07)
                for q in (1, -1): k.box(.085, .02, s, (q * (s / 2 - .05), -s / 2 + .002, 0), col=col, m='wood', b=.006, seg=1, j=.05)
        for i in range(5): k.box(s, s / 5 - .012, .025, (0, -s / 2 + (i + .5) * s / 5, s - .022), col=col, m='wood', b=.006, seg=1, j=.07)

def barrel(k, r=.30, h=.8, at=(0, 0, 0), col='oak', hoop='iron'):
    with k.at(*at): k.lathe([(0, 0), (r * .84, 0), (r, h * .5), (r * .84, h), (r * .78, h), (r * .78, h - .04), (0, h - .04)], col=col, m='wood', n=16); [k.lathe([(r * q + .004, z - .025), (r * q + .012, z), (r * q + .004, z + .025)], col=hoop, m='metal', n=16) for q, z in ((.90, h * .16), (.985, h * .38), (.985, h * .62), (.90, h * .84))]

def bench(k, w=1.5, at=(0, 0, 0), rz=0, col='oak', legs='char', snow=0):
    with k.at(*at, rz=rz):
        for i in range(3): k.box(w, .12, .045, (0, -.14 + i * .14, .42), col=col, m='wood', b=.01, seg=1, j=.05)
        for i in range(2): k.box(w, .04, .12, (0, .22 + i * .03, .58 + i * .17), (-10, 0, 0), col, m='wood', b=.01, seg=1, j=.05)
        for s in (1, -1): k.tube([(s * w * .38, -.18, 0), (s * w * .38, -.16, .41), (s * w * .38, .20, .41), (s * w * .38, .30, .88)], .022, col=legs, m='metal', n=6, round=False); k.tube([(s * w * .38, .20, .41), (s * w * .38, .24, 0)], .022, col=legs, m='metal', n=6, round=False)
        if snow: k.box(w - .04, .40, snow, (0, 0, .46), col='snow', m='snow', b=snow * .45, seg=2)

def fence(k, points, h=.85, gap=1.6, col='driftwood', rails=2, snow=0, ground=None):
    """Posts and rails that follow the ground. ground: a function (x, y) -> z."""
    g = ground or (lambda x, y: 0); q = random.Random(3)
    for a, b in zip(points, points[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, round(L / gap)); P = [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n + 1)]; P = [(x, y, g(x, y)) for x, y in P]
        for x, y, z in P: k.box(.11, .11, h + .25, (x, y, z - .25), (q.uniform(-2, 2), q.uniform(-2, 2), q.uniform(0, 90)), col, m='wood', b=.02, seg=1, j=.06)
        for (x, y, z), (u, v, w) in zip(P, P[1:]):
            for i in range(rails):
                zz = h * (.92 - i * .40); k.tube([(x, y, z + zz), (u, v, w + zz)], .036, col=col, m='wood', n=6, round=False, j=.06)
                if snow and i == 0: k.tube([(x, y, z + zz + .05), (u, v, w + zz + .05)], snow * .5, col='snow', m='snow', n=6, round=False)

def signpost(k, id, w=1.5, h=1.0, z=1.15, col='walnut', roof_col='char', at=(0, 0, 0), rz=0, snow=0, **kw):
    """A small roofed board for a photo or a page. The browser fills panel `id`."""
    with k.at(*at, rz=rz):
        for s in (1, -1): k.box(.10, .10, z + h + .22, (s * (w / 2 + .09), .02, 0), col=col, m='wood', b=.014, seg=1)
        k.box(w + .14, .06, h + .14, (0, .02, z - .07), col=col, m='wood', b=.012, seg=1); k.panel(id, w, h, (0, -.016, z + h / 2), **kw)
        for s in (1, -1): k.box(w + .5, .32, .045, (0, s * .13, z + h + .20), (s * 24, 0, 0), roof_col, m='shingle', b=.01, seg=1)
        if snow: k.box(w + .48, .48, snow, (0, 0, z + h + .25), col='snow', m='snow', b=snow * .45, seg=3)
        k.solid(0, 0, w + .3, .2, h=2)
