"""The people of the island.

Nobody stands here to fill a space. Everybody is doing something that belongs to the place, and in every chapter one of them wears yellow: that is always the same person, a little older each time.

A figure is a body with joints. A pose says where the hips, the feet and the hands are, and elbows and knees find their own place. Clothes are cut around the body, with their own hems, collars and
folds. Everything is in meters for somebody of 1.75 m who stands at the origin and looks to -y; +x is their left. Colors are palette names or '#rrggbb'.
"""
import math
import numpy as np
from kit import MATERIALS, lin

SKIN = dict(fair='#ffdcc4', light='#f7c9a8', tan='#dfa47c', brown='#b07a56', deep='#8a5c46')
HAIR = dict(black='#35303c', brown='#5f3d2c', chestnut='#94593a', blond='#dcb36c', red='#bd5c30', grey='#a7a2a6', white='#e9e4de')
V = lambda *a: np.array(a, float)
unit = lambda v: v / (np.linalg.norm(v) + 1e-9)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))
UP, AHEAD = V(0, 0, 1), V(0, -1, 0)


def turned(yaw=0, nod=0, tilt=0):
    """Three directions as columns: left, back, up. yaw: to the left. nod: forward. tilt: toward the left shoulder. In degrees."""
    a, b, c = (math.radians(v) for v in (yaw, nod, tilt)); ca, sa, cb, sb, cc, sc = math.cos(a), math.sin(a), math.cos(b), math.sin(b), math.cos(c), math.sin(c)
    return np.array([[ca, -sa, 0], [sa, ca, 0], [0, 0, 1]]) @ np.array([[1, 0, 0], [0, cb, -sb], [0, sb, cb]]) @ np.array([[cc, 0, sc], [0, 1, 0], [-sc, 0, cc]])


def between(A, B, t):
    M = A * (1 - t) + B * t; x = unit(M[:, 0]); y = unit(M[:, 1] - x * (M[:, 1] @ x)); return np.stack([x, y, np.cross(x, y)], 1)


# How the parts of a body stand, for somebody of 1.75 m. hip: its middle. pelvis, chest: yaw, nod, tilt. head: the same, measured from the chest. feet and hands: right, then left.
# A foot: x, y, height of the heel, where it points to, how far the heel is lifted in degrees. A hand: x, y, z of the wrist. grip: which way the fingers go. out: how far the elbows leave the body
POSES = dict(
    stand=dict(hip=(.025, 0, .885), pelvis=(0, 0, -4), chest=(0, 1, 3), head=(10, 3, -2), feet=((-.115, -.03, 0, -12, 0), (.13, .035, 0, 18, 0)), hands=((-.275, -.03, .82), (.26, -.05, .81))),
    pockets=dict(hip=(-.02, 0, .885), pelvis=(0, 0, 3), chest=(4, 0, -2), head=(-14, 2, 2), feet=((-.12, .02, 0, -16, 0), (.12, -.06, 0, 12, 0)), hands=((-.168, -.125, .865), (.168, -.125, .865)), out=1.7, hides=(1, 1)),
    walk=dict(hip=(0, -.01, .87), pelvis=(-7, 2, 0), chest=(9, 5, 0), head=(-5, 1, 0), feet=((-.075, -.31, .02, -4, -16), (.075, .30, .10, 4, 42)), hands=((-.26, .17, .87), (.22, -.27, .93)), grip=((0, -.3, -1), (0, -.7, -1))),
    stride=dict(hip=(0, -.02, .855), pelvis=(-9, 3, 0), chest=(12, 8, 0), head=(-6, -2, 0), feet=((-.07, -.38, .03, -4, -20), (.07, .36, .13, 4, 48)), hands=((-.27, .22, .90), (.21, -.30, .98)), grip=((0, -.3, -1), (0, -.7, -1))),
    wave=dict(hip=(.03, 0, .885), pelvis=(0, 0, -5), chest=(0, -2, 6), head=(6, -4, 3), feet=((-.12, -.02, 0, -12, 0), (.13, .03, 0, 16, 0)), hands=((-.36, -.12, 1.71), (.28, -.03, .82)), grip=((-.15, 0, 1), None)),
    sit=dict(hip=(0, .06, .475), pelvis=(0, -4, 0), chest=(0, 7, 0), head=(0, 6, 0), feet=((-.12, -.40, 0, -8, 0), (.13, -.34, 0, 10, 0)), hands=((-.12, -.30, .60), (.13, -.27, .60)), grip=((.1, -1, -.2), (-.1, -1, -.2))),
    ground=dict(hip=(0, .08, .11), pelvis=(0, -8, 0), chest=(0, 12, 0), head=(0, 12, 0), feet=((-.20, -.42, 0, 24, 0), (.20, -.42, 0, -24, 0)), hands=((-.13, -.27, .34), (.14, -.30, .30)), grip=((.2, -1, -.1), (-.2, -1, -.1)), knees=1.2),
    reads=dict(hip=(.025, 0, .885), pelvis=(0, 0, -4), chest=(0, 3, 2), head=(0, 20, 0), feet=((-.115, -.03, 0, -12, 0), (.13, .035, 0, 18, 0)), hands=((-.13, -.29, 1.14), (.13, -.29, 1.14)), grip=((.2, -1, .5), (-.2, -1, .5))),
    gives=dict(hip=(0, -.02, .88), pelvis=(0, 3, 0), chest=(-8, 8, 0), head=(6, 6, 4), feet=((-.12, -.10, 0, -8, 0), (.12, .10, .02, 14, 12)), hands=((-.17, -.43, 1.12), (.20, -.30, 1.02)), grip=((.1, -1, .1), (-.2, -1, .1))),
    carry=dict(hip=(0, .01, .88), pelvis=(0, -2, 0), chest=(0, -5, 0), head=(12, 2, 8), feet=((-.12, -.05, 0, -10, 0), (.12, .05, 0, 12, 0)), hands=((-.14, -.30, .97), (.14, -.30, .97)), grip=((.6, -.8, 0), (-.6, -.8, 0))),
    leap=dict(hip=(0, 0, .93), pelvis=(0, 4, 0), chest=(0, 4, 3), head=(0, -8, 0), feet=((-.15, .02, .16, -14, 26), (.16, .10, .24, 16, 34)), hands=((-.47, -.05, 1.52), (.48, -.03, 1.46)), grip=((-.8, 0, .6), (.8, 0, .5)), knees=1.3, flies=1),
    kite=dict(hip=(0, .03, .88), pelvis=(0, -4, 0), chest=(-6, -9, 0), head=(2, -20, 0), feet=((-.12, -.14, 0, -10, 0), (.13, .16, .03, 20, 14)), hands=((-.13, -.33, 1.40), (.10, -.34, 1.16)), grip=((0, -.7, .7), (0, -1, .3))),
    flows=dict(hip=(.05, .02, .74), pelvis=(-10, 0, 0), chest=(-26, 0, 0), head=(-20, 3, 0), feet=((-.33, -.20, 0, -34, 0), (.30, .14, 0, 24, 0)), hands=((-.52, -.36, 1.30), (.50, .02, 1.12)), grip=((-.5, -.6, .7), (.8, .1, -.5))),
    leans=dict(hip=(0, .10, .87), pelvis=(0, 12, 0), chest=(0, 24, 0), head=(-14, -10, 0), feet=((-.10, .10, 0, -8, 0), (.12, .24, .05, 10, 20)), hands=((-.12, -.42, 1.06), (.14, -.42, 1.06)), grip=((.9, -.4, -.2), (-.9, -.4, -.2)), out=1.2),
    halts=dict(hip=(0, .03, .88), pelvis=(0, -3, 0), chest=(0, -4, 0), head=(0, 4, 0), feet=((-.14, -.06, 0, -10, 0), (.14, .08, 0, 14, 0)), hands=((-.24, -.42, 1.36), (.28, -.05, .84)), grip=((0, -.1, 1), None)),
    asks=dict(hip=(-.02, .01, .885), pelvis=(0, 0, 3), chest=(0, -3, -2), head=(-12, -13, -3), feet=((-.12, .02, 0, -14, 0), (.12, -.04, 0, 12, 0)), hands=((-.33, -.30, 1.10), (.20, -.23, 1.10)), grip=((-.35, -1, .15), (0, -.3, 1))),
    eats=dict(hip=(.03, 0, .885), pelvis=(0, 0, -5), chest=(0, 2, 5), head=(-8, 4, -5), feet=((-.12, -.03, 0, -14, 0), (.14, .04, 0, 22, 0)), hands=((-.17, -.27, 1.26), (.235, -.02, .97)), grip=((.2, -.4, .8), (-.7, -.5, -.4)), out=1.4),
    glides=dict(hip=(.01, .02, .87), pelvis=(0, 4, -6), chest=(0, 8, -13), head=(0, -10, 6), feet=((-.10, -.16, 0, -6, 0), (.12, .24, .08, 10, 38)), hands=((-.66, .05, 1.16), (.64, .05, 1.44)), grip=((-1, 0, -.25), (1, 0, .10)), out=.2),
    shoulders=dict(hip=(.025, 0, .885), pelvis=(0, 0, -4), chest=(0, 0, 3), head=(8, 0, 2), feet=((-.12, -.03, 0, -14, 0), (.13, .04, 0, 18, 0)), hands=((-.205, -.20, 1.17), (.185, -.09, .93)), grip=((0, -.2, 1), (0, -.4, -1)), out=1.2, hides=(0, 1)),
    sells=dict(hip=(.025, 0, .885), pelvis=(0, 0, -4), chest=(0, 1, 3), head=(4, 3, 3), feet=((-.12, -.03, 0, -12, 0), (.13, .04, 0, 16, 0)), hands=((-.27, -.06, .83), (.17, -.25, 1.00)), grip=((0, -.2, -1), (-.8, -.6, 0))),
    looks=dict(hip=(-.02, 0, .885), pelvis=(0, 0, 3), chest=(0, -4, -2), head=(0, -14, -4), feet=((-.12, .02, 0, -16, 0), (.12, -.05, 0, 12, 0)), hands=((-.168, -.125, .865), (.168, -.125, .865)), out=1.7, hides=(1, 1)),
    points=dict(hip=(0, 0, .885), pelvis=(0, 2, 0), chest=(6, 5, 0), head=(-6, -6, 0), feet=((-.12, -.08, 0, -8, 0), (.12, .08, .02, 14, 12)), hands=((-.22, -.50, 1.42), (.26, -.05, .82)), grip=((0, -1, .15), None)),
    notes=dict(hip=(.025, 0, .885), pelvis=(0, 0, -4), chest=(4, 2, 3), head=(-10, -7, 2), feet=((-.12, -.03, 0, -14, 0), (.13, .04, 0, 18, 0)), hands=((-.07, -.34, 1.12), (.16, -.29, 1.04)), grip=((.5, -.8, -.3), (-.6, -1, .3)), out=1.3),
    draws=dict(hip=(0, .10, .475), pelvis=(0, 4, 0), chest=(0, 20, 0), head=(4, 20, 4), feet=((-.12, -.30, 0, -8, 0), (.13, -.22, .02, 10, 14)), hands=((-.10, -.38, .80), (.21, -.33, .80)), grip=((.3, -.9, -.25), (-.6, -.8, -.1)), out=1.2),
    lies=dict(hip=(0, 0, .90), pelvis=(0, 0, 0), chest=(0, 0, 0), head=(12, -6, 0), feet=((-.36, 0, .02, -30, 0), (.36, 0, .02, 30, 0)), hands=((-.72, .02, 1.50), (.70, .02, 1.42)), grip=((-1, 0, .3), (1, 0, .1)), flies=1),
    runs=dict(hip=(0, -.03, .90), pelvis=(-10, 8, 0), chest=(12, 14, 0), head=(-4, -10, 0), feet=((-.08, -.34, .20, 0, -6), (.08, .52, .42, 0, 80)), hands=((-.25, .13, 1.05), (.16, -.30, 1.30)), grip=((0, -1, .1), (0, -.3, 1)), flies=1),
)

# How clothes are cut: height above the hip joint along the back, half the width, half the depth, and how far forward. The lowest row is the hem
CUTS = dict(
    shirt=[(-.030, .160, .116), (.07, .152, .110), (.17, .150, .105), (.29, .174, .116), (.38, .186, .114), (.450, .190, .100), (.492, .160, .086), (.522, .098, .072), (.545, .060, .060)],
    sweater=[(-.060, .162, .120), (-.02, .176, .130), (.08, .170, .124), (.18, .170, .118), (.30, .188, .124), (.39, .198, .120), (.455, .198, .104), (.498, .166, .090), (.528, .104, .078), (.552, .068, .068)],
    jacket=[(-.15, .186, .140), (-.04, .182, .136), (.07, .174, .126), (.17, .172, .118), (.30, .194, .128), (.39, .206, .124), (.458, .206, .106), (.502, .172, .092), (.532, .108, .080), (.556, .070, .070)],
    suit=[(-.15, .184, .136), (-.03, .174, .126), (.09, .158, .112), (.18, .158, .108), (.31, .194, .124), (.40, .210, .120), (.464, .210, .102), (.504, .174, .088), (.530, .108, .076), (.552, .066, .066)],
    coat=[(-.50, .232, .196), (-.30, .214, .176), (-.10, .196, .152), (.03, .180, .134), (.14, .170, .122), (.30, .200, .132), (.40, .214, .126), (.464, .214, .108), (.506, .178, .094), (.534, .112, .082), (.558, .072, .072)],
    parka=[(-.28, .216, .182), (-.18, .214, .176), (-.02, .204, .156), (.10, .190, .140), (.24, .204, .142), (.37, .220, .138), (.458, .218, .116), (.504, .182, .100), (.534, .118, .088), (.560, .080, .080)],
    dress=[(-.46, .270, .250), (-.30, .230, .208), (-.12, .180, .150), (.02, .146, .114), (.13, .124, .092), (.27, .148, .110), (.37, .160, .104), (.440, .160, .088), (.482, .130, .074), (.512, .080, .062), (.534, .054, .054)],
    skirt=[(-.44, .246, .224), (-.26, .212, .186), (-.08, .176, .138), (.06, .152, .116), (.15, .142, .106)],
)
SLEEVES = dict(shirt=(.054, .044, .037), sweater=(.060, .052, .040), jacket=(.064, .054, .046), suit=(.060, .050, .043), coat=(.066, .057, .050), parka=(.073, .066, .055), dress=(.047, .038, .031))
LEGS = dict(slim=(.082, .068, .056, .046, .043), straight=(.084, .075, .064, .060, .062), wide=(.088, .088, .084, .088, .096))
# The head from the chin up: height, half the width, half the depth, how far forward
SKULL = [(0, .026, .028, -.036), (.022, .048, .052, -.028), (.060, .064, .074, -.014), (.105, .0735, .090, -.004), (.150, .0745, .095, .002), (.190, .066, .087, .007), (.222, .045, .062, .010), (.240, .016, .024, .011)]


def shortened(rows, hem):
    """The same coat, but only down to `hem`."""
    H = [r[0] for r in rows]; return [(hem, float(np.interp(hem, H, [r[1] for r in rows])) * 1.02, float(np.interp(hem, H, [r[2] for r in rows])) * 1.06)] + [r for r in rows if r[0] > hem + .03]


class Figure:
    """One person. `body`, `head`, `leg(side)` and `arm(side)` give the pieces, side -1 is the right one. `draw` puts them all into the model."""
    strands = 14, 5                                                                                                # corners around the hair, and rows from the hairline to the top
    def __init__(self, K, pose='stand', kid=0, skin='light', hair='short', color='brown', hat=None, top='jacket', col='navy', under='#efe7da', tie=None, open=True, sleeve=1, legs='straight', trousers='#3b4254', cuffs=0,
                 shoes='#3a2f33', sole=None, boots=0, scarf=None, hood=0, pack=None, gloves=None, collar=None, trim=None, smile=1, wide=1, mirror=False, m='figure', hem=None, skates=0, bib=None, bands=None, **bend):
        self.K, self.kid, self.skin, self.hair, self.hat, self.top, self.col, self.under, self.tie, self.open = K, kid, SKIN.get(skin, skin), hair, hat, top, col, under, tie, open
        self.color, self.sleeve, self.legs, self.trousers, self.cuffs, self.shoes, self.sole, self.boots, self.scarf, self.hood, self.pack = HAIR.get(color, color), sleeve, legs, trousers, cuffs, shoes, sole, boots, scarf, hood, pack
        self.gloves, self.collar, self.trim, self.smile, self.wide, self.m, self.pieces, self.q = gloves, collar or col, trim, smile, wide, m, [], 0
        self.cuts, self.skates, self.bib, self.bands = {**CUTS, **({top: shortened(CUTS[top], hem)} if hem else {})}, skates, bib, bands
        p = dict(POSES[pose], **bend)
        if mirror:
            flip = lambda a: (-a[0], a[1], -a[2])
            p = dict(p, hip=(-p['hip'][0], *p['hip'][1:]), pelvis=flip(p['pelvis']), chest=flip(p['chest']), head=flip(p['head']), feet=tuple((-f[0], f[1], f[2], -f[3], f[4]) for f in p['feet'][::-1]),
                     hands=tuple((-h[0], *h[1:]) for h in p['hands'][::-1]), grip=tuple(g and (-g[0], *g[1:]) for g in p.get('grip', (None, None))[::-1]))
        self.p, self.hip, self.Rp, self.Rc = p, V(*p['hip']), turned(*p['pelvis']), turned(*p['chest'])
        c, self.line = self.hip.copy(), [(0., self.hip, self.Rp)]
        for i in range(1, 32): R = between(self.Rp, self.Rc, smooth(.0, .34, i * .02)); c = c + R[:, 2] * .02; self.line.append((i * .02, c, R))
        self.big = 1.10 + .36 * kid; self.Rh = self.Rc @ turned(*p['head']); c, R = self.frame(.540); self.neck = c; self.chin = c + R[:, 2] * (.030 - .022 * kid) + self.Rh[:, 2] * .010 - self.Rh[:, 1] * .014

    # ---------- the body ----------
    def frame(self, h):
        """The middle and the directions of the body at this height above the hip joint. What hangs below the hips hangs straight down."""
        if h <= 0: R = between(self.Rp, turned(self.p['pelvis'][0]), smooth(0, .2, -h)); return self.hip + R[:, 2] * h, R
        i = min(int(h / .02), len(self.line) - 2); (a, c, R), (_, d, Q) = self.line[i], self.line[i + 1]; t = min(1, (h - a) / .02); return c * (1 - t) + d * t, between(R, Q, t)
    def shoulder(self, s): c, R = self.frame(.424); return c + R @ V(s * (.142 if self.top == 'dress' else .170) * self.wide, .004, 0)
    def hand(self, s): return V(*self.p['hands'][0 if s < 0 else 1])
    def on_head(self, x, y, h): return self.chin + self.Rh @ (V(x, y, h) * self.big)

    # ---------- shapes ----------
    def piece(self, P, F, col, m=None, glow=0, gloss=0): self.pieces.append((np.array(P, float), F, col, m or self.m, glow, gloss))
    def loft(self, rings, col, ends=(True, True), shade=None, **kw):
        """A skin over rings of points, from the first to the last. shade(row, corner): lighter or darker."""
        n = len(rings[0]); P = [p for r in rings for p in r]; F = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(rings) - 1) for k in range(n)]
        if ends[0]: F.append(tuple(range(n))[::-1])
        if ends[1]: F.append(tuple(range(len(P) - n, len(P))))
        C = lin(col) if isinstance(col, str) else np.array(col)
        self.piece(P, F, np.array([C * (shade(i, k) if shade else 1) for i in range(len(rings)) for k in range(n)]) if not callable(col) else [col(p) for p in P], **kw)
    def ring(self, c, R, rx, ry, n=12, e=2.35, fwd=0):
        """An outline around the body, from the front over the left side. e: 2 is an ellipse, more has corners."""
        out = []
        for k in range(n): a = k * math.tau / n; x, y = math.sin(a), -math.cos(a); q = lambda v: math.copysign(abs(v) ** (2 / e), v); out.append(c + R @ V(rx * q(x), ry * q(y) + fwd, 0))
        return out
    def limb(self, P, r, col, n=8, flat=1, side=None, **kw):
        """A leg, an arm, a strap: through points, each with its own radius. flat: how thick it is compared with its width."""
        P = [np.array(p, float) for p in P]; r = r if isinstance(r, (list, tuple)) else [r] * len(P); rings, u = [], None
        for i, p in enumerate(P):
            a, b = unit(P[i] - P[max(i - 1, 0)]), unit(P[min(i + 1, len(P) - 1)] - P[i]); t = unit(a + b)
            u = unit((side if side is not None else np.cross(t, UP if abs(t[2]) < .9 else AHEAD)) if u is None else u); u = unit(u - t * (u @ t)); w = np.cross(t, u); bent = 1 / max(.8, unit(t) @ (b if i < len(P) - 1 else a))
            rings.append([p + (u * math.cos(q) + w * math.sin(q) * flat) * r[i] * (bent if 0 < i < len(P) - 1 else 1) for q in (k * math.tau / n for k in range(n))])
        self.loft(rings, col, **kw)
    def blob(self, c, R, rx, ry, rz, col, n=8, rows=4, **kw):
        """Something round: a hand, an ear, a bun."""
        self.loft([self.ring(c + R @ V(0, 0, rz * math.sin(b)), R, max(.12, math.cos(b)) * rx, max(.12, math.cos(b)) * ry, n, 2) for b in (math.radians(-78 + 156 * i / rows) for i in range(rows + 1))], col, **kw)
    def slab(self, P, col, thick=.008, **kw):
        """A flat patch of cloth with a thickness: lapels, a tie, a pocket. P goes around it, seen from outside."""
        P = [np.array(p, float) for p in P]; n = unit(np.cross(P[1] - P[0], P[2] - P[1])); k = len(P); Q = [p + n * thick for p in P]
        self.piece(P + Q, [tuple(range(k, 2 * k))] + [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)], col, **kw)

    # ---------- what one wears ----------
    def width(self, h, cut=None):
        rows = self.cuts[cut or self.top]; H = [r[0] for r in rows]; return np.interp(h, H, [r[1] for r in rows]) * self.wide, np.interp(h, H, [r[2] for r in rows]) * (1 + (self.wide - 1) * 1.3)
    def front(self, x, h, off=.004, back=False, cut=None):
        """A point on the clothes, so far from the middle and so high, and a little in front of them."""
        rx, ry = self.width(h, cut); c, R = self.frame(h); y = ry * (1 - min(1, abs(x) / rx) ** 2.35) ** (1 / 2.35) + off; return c + R @ V(x, y if back else -y, 0)
    def clear(self, p, c):
        """Moves a point of the clothes out of the thigh under it."""
        for s in (-1, 1):
            A, B = self.thigh(s); d = B - A; q = A + d * min(1, max(0, (p - A) @ d / (d @ d))); r = LEGS.get(self.legs, (.082,))[0] + .016; far = np.linalg.norm(p - q)
            if far < r: out = unit(p - q + (q - c) * .4 + V(0, -.02, 0)); p = q + out * r
        return p
    def garment(self):
        t, col, low = self.top, self.col, self.cuts[self.top][0][0]; swing = self.p.get('swing', 0)
        def rows(name, col, n=12, fold=.10, **kw):
            cut, rings = self.cuts[name], []
            for h, rx, ry in cut:
                c, R = self.frame(h); down = max(0, -h); c = c + V(0, swing * down * down * 2.2, 0); ring = self.ring(c, R, rx * self.wide, ry * (1 + (self.wide - 1) * 1.3), n)
                if h < -.04: ring = [c + (p - c) * (1 + .07 * down * math.sin(k * 2.1 + 1.3) * 2) for k, p in enumerate(ring)]          # folds that open toward the hem
                rings.append([self.clear(p, c) for p in ring] if h < .10 else ring)
            self.loft(rings, col, shade=lambda i, k: 1 + fold * math.sin(k * 2.1 + 1.3 + i * .35) * (1 if i < len(cut) - 3 else .4) - (.10 if i == 0 else 0), **kw)
        if t == 'skirt': rows('shirt', self.under); rows('skirt', col)
        else: rows(t, col)
        dark = lin(col) * .62
        if t in ('coat', 'suit', 'jacket') and self.open:                                                          # shirt, tie, lapels, and the line where it closes
            v = .27 if t == 'coat' else .16 if t == 'suit' else .24; p = self.front
            self.slab([p(0, v, .002), p(.048, .38, .002), p(.056, .515, .003), p(-.056, .515, .003), p(-.048, .38, .002)], self.under, .003)
            if self.tie: self.slab([p(0, v + .010, .006), p(.024, v + .065, .006), p(.014, .500, .008), p(-.014, .500, .008), p(-.024, v + .065, .006)], self.tie, .006)
            for s in (1, -1): q = [p(s * .003, v - .015, .006), p(s * .084, .375, .007), p(s * .096, .425, .008), p(s * .078, .496, .010), p(s * .046, .520, .012), p(s * .030, (v + .50) / 2, .008)]; self.slab(q if s > 0 else q[::-1], lin(self.collar) * (1.16 if self.collar == col else 1), .012)
            self.limb([p(.006, v - .02, .001), p(.006, (v + low) / 2, .001), p(.006, low + .01, .001)], .006, dark, 4)
        elif t in ('parka', 'jacket'):                                                                            # closed to the top: a placket and two pockets
            self.slab([self.front(-.022, low + .01), self.front(.022, low + .01), self.front(.022, .12), self.front(.022, .34), self.front(.022, .52), self.front(-.022, .52), self.front(-.022, .34), self.front(-.022, .12)], self.trim or lin(col) * .80, .008)
            for s in (1, -1): x = s * .118; h = low + .10; q = [self.front(x - .046, h, .003), self.front(x + .046, h, .003), self.front(x + .046, h + .12, .003), self.front(x - .046, h + .12, .003)]; self.slab(q, lin(col) * .84, .012)
        if self.tie and t == 'shirt': p = self.front; self.slab([p(0, .11, .006), p(.024, .155, .006), p(.014, .490, .008), p(-.014, .490, .008), p(-.024, .155, .006)], self.tie, .006)
        if t in ('coat', 'suit', 'jacket', 'parka', 'sweater', 'shirt'):                                             # a collar that stands around the neck
            c, R = self.frame(.532); r = .078 if t in ('parka', 'coat') else .068
            self.loft([self.ring(c, R, r + .010, r + .006, 9, 2, .004), self.ring(c + R @ V(0, .010, .026), R, r + .002, r + .004, 9, 2, .006), self.ring(c + R @ V(0, .008, .018), R, r - .014, r - .012, 9, 2, .006)], lin(self.collar) * 1.06, ends=(False, False))
        if self.bib: p = self.front; self.slab([p(-.080, .19, .007), p(.080, .19, .007), p(.080, .35, .007), p(-.080, .35, .007)], '#fbf6ea', .004); self.slab([p(-.052, .235, .012), p(.052, .235, .012), p(.052, .305, .012), p(-.052, .305, .012)], self.bib, .003)
        for h in (.08, .25) if self.bands else ():                                                                 # stripes that shine when a truck comes
            c, R = self.frame(h); self.loft([self.ring(c + R @ V(0, 0, z), R, self.width(h + z)[0] + .007, self.width(h + z)[1] + .007, 12) for z in (-.022, .022)], self.bands, ends=(False, False))
        if self.hood: c, R = self.frame(.500); self.blob(c + R @ V(0, .098, .012), R @ turned(0, -24), .108, .062, .082, lin(col) * .90, 10); self.limb([c + R @ V(s * .085, -.03 * abs(s) + .085 * (1 - abs(s)), .055) for s in (-1, -.6, 0, .6, 1)], .026, lin(col) * .98, 6)
        if self.scarf:
            c, R = self.frame(.560); self.limb([c + R @ V(.088 * math.sin(a), -.084 * math.cos(a) + .004, .012 * math.cos(a)) for a in np.linspace(0, math.tau, 11)], .040, self.scarf, 7, ends=(False, False))
            self.slab([self.front(.030, .22, .012), self.front(.098, .235, .012), self.front(.086, .40, .012), self.front(.070, .53, .018), self.front(.014, .53, .018), self.front(.022, .40, .012)], lin(self.scarf) * .92, .018)
        if self.pack:
            c, R = self.frame(.20); d = self.width(.3)[1]; k = 1 + .25 * self.kid
            self.loft([self.ring(c + R @ V(0, d + .070 * k, z * k), R, rx * k, ry * k, 12, 3.2) for z, rx, ry in ((-.14, .115, .055), (-.10, .142, .076), (.10, .146, .082), (.22, .132, .074), (.275, .080, .042))], self.pack)
            self.loft([self.ring(c + R @ V(0, d + (.150 + .014) * k, z * k), R, rx * k, .022 * k, 8, 3.2) for z, rx in ((-.09, .080), (-.06, .098), (.05, .098), (.075, .080))], lin(self.pack) * .72)
            for s in (1, -1): self.limb([self.front(s * .105, .16, .006), self.front(s * .112, .30, .010), self.front(s * .100, .43, .012), self.front(s * .084, .505, .012)], .021, lin(self.pack) * .62, 6, .45)

    def thigh(self, s):
        x, y, z, yaw, lift = self.p['feet'][0 if s < 0 else 1]; J = self.hip + self.Rp @ V(s * .082 * self.wide, 0, -.015); ankle = V(x, y, z) + turned(yaw, lift) @ V(0, -.02, .088)
        return J, self.bent(J, ankle, .415, .400, unit(V(math.sin(math.radians(yaw)) * .8 + s * .12 * self.p.get('knees', 1), -math.cos(math.radians(yaw)) - .2, .05)))
    def leg(self, s):
        x, y, z, yaw, lift = self.p['feet'][0 if s < 0 else 1]; F = turned(yaw, lift); ankle = V(x, y, z) + F @ V(0, -.02, .088); J, K_ = self.thigh(s); r = LEGS.get(self.legs, LEGS['straight'])
        bare, side = self.legs in ('bare', 'shorts'), V(1, 0, 0); mid = lambda A, B, t: A * (1 - t) + B * t
        if bare:                                                                                                   # legs in stockings or none, and shorts above them if there are any
            self.limb([J, mid(J, K_, .55), K_, mid(K_, ankle, .38), ankle + UP * .01], [.080, .062, .046, .047, .030], self.trousers if self.legs == 'bare' else self.skin, 7, side=side)
            if self.legs == 'shorts': self.limb([J + UP * .03, J, mid(J, K_, .45), mid(J, K_, .78)], [.060, .096, .092, .096], self.trousers, 8, side=side)
        else:
            end = mid(K_, ankle, .60 if self.boots else 1.02); way = [(J + UP * .05, .055)] + [(q, v * (1 + .1 * self.kid)) for q, v in zip((J, mid(J, K_, .5), K_, mid(K_, ankle, .45), end), r)]
            hem = min(.86, (-self.cuts[self.top][0][0] - .07) / .44) if self.top in self.cuts and unit(J - K_) @ self.Rp[:, 2] > .8 else 0                # what a coat hides is not there, or its paint shows through
            if hem > .1: k = next(i for i, u in enumerate((-.1, 0, .5, 1)) if u > hem); u, (a, ra), (b, rb) = (hem - (-.1, 0, .5, 1)[k - 1]) / ((-.1, 0, .5, 1)[k] - (-.1, 0, .5, 1)[k - 1]), way[k - 1], way[k]; way = [(mid(a, b, u), ra + (rb - ra) * u)] + way[k:]
            self.limb([q for q, _ in way], [v for _, v in way], self.trousers, 7, side=side, shade=lambda i, k: 1 + .08 * math.sin(k * 2.4 + i))
            if self.cuffs: self.limb([mid(K_, ankle, .87), end], r[-1] + .008, lin(self.trousers) * 1.35, 8, side=side)
        f = lambda a, h: V(x, y, z) + F @ V(0, -a, h); C, big = self.shoes, 1 + .18 * self.kid; o = lambda a, w, h: [f(a * big, .012) + F @ V(w * big * u, 0, h * v) for u, v in ((-1, 0), (1, 0), (.86, .62), (.45, 1), (-.45, 1), (-.86, .62))]
        self.loft([o(-.072, .030, .074), o(-.050, .037, .092), o(.030, .040, .078), o(.105, .045, .052), o(.160, .034, .036), o(.176, .018, .022)][::-1], C)
        self.piece([f(a * big, h) + F @ V(w * big, 0, 0) for h in (0, .020) for a, w in ((-.078, -.024), (-.050, -.041), (.06, -.046), (.135, -.047), (.182, -.020), (.182, .020), (.135, .047), (.06, .046), (-.050, .041), (-.078, .024))],
                   ([tuple(range(10))] if self.p.get('flies') else []) + [(i, i + 10, (i + 1) % 10 + 10, (i + 1) % 10) for i in range(10)], self.sole or lin(C) * .55)
        if self.boots: self.limb([mid(K_, ankle, .42), mid(K_, ankle, .5), mid(K_, ankle, .97)], [.066, .064, .050], C, 8, side=side); self.limb([mid(K_, ankle, .40), mid(K_, ankle, .47)], .071, lin(C) * 1.25, 8, side=side)

        if self.skates:                                                                                            # four wheels under each shoe. Whoever wears them stands 9 cm higher
            self.limb([f(-.080 * big, -.028), f(.176 * big, -.028)], .013, '#dfe3e8', 5)
            for a in (-.068, .012, .092, .168): c = f(a * big, -.052); self.loft([[c + F @ V(x, -.036 * math.cos(q), .036 * math.sin(q)) for q in np.linspace(0, math.tau, 8)[:-1]] for x in (.013, -.013)], '#ff7f50')

    def bent(self, A, B, a, b, way):
        """Where the elbow or the knee is, if it bends that way."""
        d = B - A; l = np.linalg.norm(d); m = min(max(l, .12), a + b - .004); t = unit(d); k = (a * a - b * b + m * m) / (2 * m); w = unit(way - t * (way @ t)); return A + t * k * (l / m if l > m else 1) + w * math.sqrt(max(a * a - k * k, 0))
    def arm(self, s, fold=1):
        S, W = self.shoulder(s), self.hand(s); out = self.p.get('out', 1); E = self.bent(S, W, .268, .240, unit(V(s * .55 * out, .8, -.45))); g = self.p.get('grip', (None, None))[0 if s < 0 else 1]
        way = unit(V(*g)) if g else unit(unit(W - E) + V(0, -.12, -.3)); r = SLEEVES.get(self.top, SLEEVES['shirt']); col = self.under if self.top == 'skirt' else self.col; mid = lambda A, B, t: A * (1 - t) + B * t; side = V(0, 1, 0)
        cap = S + self.Rc @ V(-s * .070, 0, .006); top = S + self.Rc @ V(s * .002, 0, .008)
        if self.sleeve >= 1: self.limb([cap, top, mid(S, E, .28), mid(S, E, .66), E, mid(E, W, .5), W - unit(W - E) * .012], [r[0] * .72, r[0] * .96, r[0], r[0] * .92, r[1], (r[1] + r[2]) / 2, r[2]], col, 7, side=side, shade=lambda i, k: 1 + .09 * math.sin(k * 1.9 + i * 1.7))
        else:
            self.limb([S, mid(S, E, .6), E, mid(E, W, .4), W], [.040, .038, .034, .035, .024], self.skin, 7, side=side); self.limb([cap, top, mid(S, E, .28), mid(S, E, .68)], [r[0] * .72, r[0] * .94, r[0] * 1.02, r[0] * 1.10], col, 8, side=side)
        C = self.gloves or self.skin; big = 1 + .25 * self.kid
        if self.p.get('hides', (0, 0))[0 if s < 0 else 1]: return                                                   # in a pocket
        n = unit(np.cross(way, V(0, 1, 0) if abs(way[1]) < .8 else V(1, 0, 0))); w = unit(np.cross(n, way)); R = np.stack([w, n, way], 1)
        self.loft([self.ring(W + way * a * big, R, rx * big, ry * big, 6, 2) for a, rx, ry in ((-.012, .023, .020), (.030, .036, .020), (.076, .033, .016), (.104, .016, .010))], C, ends=(False, True))
        thumb, long = (-w if w[1] > 0 else w), 1; up = self.p.get('thumb') if s > 0 else None
        if up is not None: thumb, long = unit(V(*up)), 1.7                                                          # all is well
        self.limb([W + way * .018 * big + thumb * .022 * big, W + way * .050 * big + thumb * .042 * big * long, W + way * (.074 if up is None else .05) * big + thumb * .042 * big * long * (1 if up is None else 1.7)], [.012 * big, .013 * big, .008 * big], C, 4)

    def head(self):
        R, big, at = self.Rh, self.big, self.on_head; skin = lin(self.skin); red = lin('#d9694f')
        self.limb([self.neck - self.Rc[:, 2] * .05, self.neck + self.Rc[:, 2] * .01, at(0, .006, .040)], [.050, .044, .046], skin * .93, 8, ends=(False, False))
        ring = lambda h, rx, ry, f, more=0, n=12: self.ring(at(0, f, h), R, (rx + more) * big, (ry + more) * big, n, 2.15)
        def tint(i, k):                                                                                            # cheeks and nose are warmer than the forehead
            a = k * 30; warm = math.exp(-((h_(i) - .078) / .026) ** 2) * (math.exp(-((min(a, 360 - a) - 45) / 22) ** 2)); return skin * (1 - .55 * warm) + red * .55 * warm
        h_ = lambda i: SKULL[i][0]; rings = [ring(*row) for row in SKULL]; P = [p for r in rings for p in r]; n = 12
        F = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(rings) - 1) for k in range(n)] + [tuple(range(n))[::-1], tuple(range(len(P) - n, len(P)))]
        self.piece(P, F, np.array([tint(i, k) for i in range(len(rings)) for k in range(n)]))
        y = lambda x, h: (lambda rx, ry, f: f - ry * math.sqrt(max(0, 1 - (x / rx) ** 2)))(*(np.interp(h, [r[0] for r in SKULL], [r[j] for r in SKULL]) for j in (1, 2, 3)))
        nose = [at(-.0125, y(.0125, .078) + .004, .076), at(.0125, y(.0125, .078) + .004, .076), at(0, y(0, .084) - .024, .084), at(.007, y(.007, .124) + .003, .126), at(-.007, y(.007, .124) + .003, .126)]
        self.piece(nose, [(0, 1, 2), (1, 3, 2), (0, 2, 4), (2, 3, 4)], skin * .4 + red * .28 + skin * .30)
        for s in (1, -1):
            q = [at(s * .029 + .0088 * math.cos(v), y(abs(s * .029 + .0088 * math.cos(v)), .108 + .013 * math.sin(v)) - .0015, .108 + .013 * math.sin(v)) for v in np.linspace(0, math.tau, 7)[:-1]]; self.piece(q, [tuple(range(6))], '#2c2530', 'sign')          # eyes
            b = [at(s * x, y(x, h) - .003, h) for x, h in ((.014, .130), (.031, .136), (.048, .1315), (.031, .144), (.015, .1385))]; self.piece(b if s > 0 else b[::-1], [tuple(range(5))], lin(self.color) * .72)
            self.blob(at(s * .0745, .012, .096), R @ turned(s * 16), .011 * big, .021 * big, .028 * big, skin * .96, 5, 2)                            # ears
        up = .008 * self.smile; m_ = [(-.023, up), (-.012, -.002), (0, -.005), (.012, -.002), (.023, up), (.012, .0045), (0, .002), (-.012, .0045)]; self.piece([at(x, y(abs(x), .046 + h) - .0015, .046 + h) for x, h in m_], [(0, 1, 7), (1, 2, 6, 7), (2, 3, 5, 6), (3, 4, 5)], '#a2473f', 'sign')
        self.hairdo(ring, at, y); self.headgear(ring, at)

    def hairdo(self, ring, at, y):
        """Hair is a cap that ends at a hairline of its own: low in the neck, above the ears, and wherever the cut lets it end over the forehead."""
        kind, col, R, big = self.hair, lin(self.color), self.Rh, self.big
        if kind == 'none': return
        #          forehead, temple, ear, neck, thickness at the side, on top, in front on the left and on the right
        F, T, E, N, side, top, left, right = dict(short=(.180, .170, .092, .040, .011, .020, .016, .006), side=(.182, .172, .090, .036, .010, .024, .040, .006), curls=(.172, .150, .088, .034, .026, .036, .022, .020), bob=(.160, .090, .022, .016, .024, .022, .014, .012),
            long=(.178, .120, .040, .010, .020, .020, .016, .014), bun=(.186, .168, .096, .056, .008, .013, .008, .008), tail=(.180, .162, .094, .056, .010, .016, .016, .006), bald=(.236, .215, .110, .040, .009, -.004, 0, 0), crop=(.186, .176, .094, .042, .006, .010, .006, .006))[kind]
        (n, rows), P = self.strands, []
        for i in range(rows + 1):
            for k in range(n):
                a = k * 360 / n; b = min(a, 360 - a); s = 1 if 0 < a < 180 else -1; low = np.interp(b, (0, 34, 60, 88, 128, 180), (F, F + .002, T, E, (E + N) / 2, N)) + (.007 if k % 2 else -.004) * (b > 5); u = i / rows
                x, z = math.sin(math.radians(a)), -math.cos(math.radians(a)); front = math.exp(-(b / 50) ** 2); lift = (left if s > 0 and a else right if s < 0 else (left + right) / 2) * front
                thick = side * (1 - u) ** .7 + top * u + lift * math.sin(math.pi * min(1, .15 + u)) + (.004 if k % 2 else -.003) * (1 - u); thick *= (.30 if kind not in ('bob', 'long') or b < 60 else 1.0) if i == 0 else 1
                if kind == 'curls': thick *= .80 + .42 * ((k * 7 + i * 5) % 4) / 3
                if self.hat: thick *= .4
                h = low; q = 0
                if low < .125: rx, ry, f = (np.interp(low, [r[0] for r in SKULL], [r[j] for r in SKULL]) for j in (1, 2, 3)); q = u / .4 if u < .4 else 1
                else: rx = ry = f = 0; q = 1
                phi0 = math.acos(min(1, max(0, (low - .125) / .119))) if low >= .125 else math.pi / 2; phi = phi0 * (1 - (u if low >= .125 else max(0, (u - .4) / .6))) ** .9 if q >= 1 else 0
                E3 = V(.0752 * x * math.sin(phi), .0955 * z * math.sin(phi) + .003, .125 + .119 * math.cos(phi)); N3 = unit(V(E3[0] / .0752 ** 2, (E3[1] - .003) / .0955 ** 2, (E3[2] - .125) / .119 ** 2 + 1e-4))
                if q < 1: E3 = V((rx + (.0752 - rx) * q) * x, f + (ry + (.0955 - ry) * q) * z, low + (.125 - low) * q); N3 = V(x, z, 0)
                P.append(at(*(E3 + N3 * thick)))
        cap = len(P); P.append(at(0, .003, .241 + top * .92)); F_ = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(rows - 1) for k in range(n)] + [((rows - 1) * n + k, (rows - 1) * n + (k + 1) % n, cap) for k in range(n)]
        if self.hat and self.hat[0] in ('beanie', 'helmet', 'straw', 'hood', 'cap'): F_ = F_[:n * 2]                                            # what is under a hat stays under it
        if kind == 'bald': F_ = [f for i, f in enumerate(F_[:n * 3]) if 75 < min(i % n * 360 / n + 13, 347 - i % n * 360 / n)]
        self.piece(P, F_, np.array([col * (1 + .24 * math.sin(k * 2.7 + i * .8) + .08 * i) for i in range(rows + 1) for k in range(n)] + [col * 1.2]))
        if kind == 'bun': self.blob(at(0, .100, .205), R, .044 * big, .040 * big, .042 * big, col * 1.08, 8)
        if kind == 'tail': self.limb([at(0, .088, .180), at(0, .135, .170), at(.008, .150, .095), at(.014, .140, .010)], [.018 * big, .030 * big, .027 * big, .008 * big], col * 1.05, 7)
        if kind == 'long': self.loft([[at((rx if s else 0) * math.sin(q), .012 + ry * -math.cos(q), h) for q in np.linspace(math.radians(98), math.radians(262), 9)] + [at((rx - .03) * math.sin(q), .012 + (ry - .03) * -math.cos(q), h) for q in np.linspace(math.radians(262), math.radians(98), 9)]
                                      for h, rx, ry, s in ((-.105, .070, .092, 1), (-.02, .084, .104, 1), (.10, .090, .112, 1))], col * .96)

    def headgear(self, ring, at):
        if not self.hat: return
        kind, col, *more = self.hat; R, big = self.Rh, self.big; H = [r[0] for r in SKULL]; s = lambda h: tuple(np.interp(h, H, [r[j] for r in SKULL]) for j in (1, 2, 3))
        if kind == 'beanie':
            self.loft([ring(.148, *s(.148), .016), ring(.178, *s(.178), .024), ring(.215, .066, .080, .010, .016), ring(.250, .044, .054, .014, .012), ring(.268, .014, .018, .016, .006)], col, shade=lambda i, k: 1 + .10 * (k % 2)); self.loft([ring(.128, *s(.128), .018), ring(.130, *s(.13), .030), ring(.168, *s(.168), .032), ring(.172, *s(.172), .020)], lin(col) * 1.18, ends=(False, False), shade=lambda i, k: 1 + .10 * (k % 2))
            if more: self.blob(at(0, .016, .292), R, .034 * big, .034 * big, .032 * big, more[0], 8)
        if kind in ('cap', 'helmet'):
            hard = kind == 'helmet'; self.loft([ring(.150, *s(.150), .016 + .012 * hard), ring(.185, *s(.185), .024 + .014 * hard), ring(.222, .058, .076, .008, .022 + .014 * hard), ring(.252 + .012 * hard, .026, .036, .010, .014)], col)
            self.piece([at(x, y_, h) for h in (.152, .143) for x, y_ in ((-.072, -.060), (-.060, -.125), (-.026, -.160), (.026, -.160), (.060, -.125), (.072, -.060))], [tuple(range(6)), tuple(range(6, 12))[::-1]] + [(i, i + 6, (i + 1) % 6 + 6, (i + 1) % 6) for i in range(6)], lin(more[0] if more else col) * (.9 if hard else .8))
            if hard: self.limb([at(0, -.112, .185), at(0, -.080, .252), at(0, .010, .284), at(0, .100, .248)], .013, lin(col) * 1.1, 5)
        if kind == 'straw':
            self.loft([ring(.158, .165, .182, .004), ring(.166, .168, .186, .004), ring(.176, .088, .104, .004), ring(.225, .078, .094, .006), ring(.245, .050, .062, .008)], col); self.loft([ring(.172, .091, .107, .004), ring(.198, .087, .102, .005)], more[0] if more else '#b5453a', ends=(False, False))
        if kind == 'hood':                                                                                         # pulled up: open around the face, pointed at the back
            n, P = 13, []
            for i, (grow, back, high) in enumerate(((.020, -.068, .004), (.036, -.048, .012), (.038, .020, .020), (.026, .080, .018), (.006, .128, .004))):
                for k in range(n): q = math.radians(-128 + 256 * k / (n - 1)); w = (.078 + grow) * (1 - .18 * i / 4) - (.05 if i == 4 else 0); P.append(at(w * math.sin(q), back + (.010 if i == 0 else 0) * math.cos(q), .118 + high + (w + .038) * math.cos(q)))
            F = [(i * n + k + 1, i * n + k, (i + 1) * n + k, (i + 1) * n + k + 1) for i in range(4) for k in range(n - 1)] + [tuple(range(4 * n, 5 * n))[::-1]]; self.piece(P, F, lin(col)); self.piece(P[:n] + [at(*(self.Rh.T @ (p - self.chin) / big * V(.90, 1, 1) + V(0, .006, -.004))) for p in P[:n]], [(k, k + 1, n + k + 1, n + k) for k in range(n - 1)], lin(col) * .74)

    # ---------- what they carry ----------
    def holds(self, what, s=-1, col=None, **kw):
        """Something in the right (-1) or the left (1) hand. up: things that are held upright stand upright, whatever the hand does."""
        W, g = self.hand(s), self.p.get('grip', (None, None))[0 if s < 0 else 1]; way = unit(V(*g)) if g else V(0, -.1, -1); H = W + way * .06; yaw = turned(kw.get('yaw', 0)); X, Y = yaw[:, 0], yaw[:, 1]
        box = lambda c, w, d, h, col, R=yaw, **k: self.loft([[c + R @ V(x * w / 2, y * d / 2, z) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for z in (-h / 2, h / 2)], col, **k)
        if what == 'briefcase': c = H - UP * .19; box(c, .12, .42, .29, col or '#6b4430', turned(0)); self.limb([H + V(0, -.07, -.045), H + V(0, -.05, .004), H + V(0, .05, .004), H + V(0, .07, -.045)], .010, '#3a2a26', 5); box(c + UP * .02, .128, .06, .05, '#d9b45a', turned(0))
        if what == 'bag': c = H - UP * .30; box(c, kw.get('w', .14), .30, .34, col or '#f2ece1', turned(0)); [self.limb([H + V(q * .045, -.09, -.13), H + V(q * .02, -.03, -.01), H + V(q * .02, .03, -.01), H + V(q * .045, .09, -.13)], .007, lin(col or '#f2ece1') * .7, 4) for q in (1, -1)]
        if what == 'umbrella':
            top = H + UP * .80 + V(*kw.get('lean', (0, 0, 0))); axis = unit(top - H); R = np.stack([unit(np.cross(V(0, 1, 0), axis)), np.zeros(3), axis], 1); R[:, 1] = np.cross(R[:, 2], R[:, 0]); n = 8; self.limb([H - axis * .10, top + axis * .09], .011, '#4a3a36', 5); r = kw.get('r', .62); C = lin(col or '#2f3850')
            P = [top + axis * .05] + [top + R @ V(q * r * math.sin(a), q * r * math.cos(a), z - (.045 if q == 1 and k % 2 else 0)) for q, z in ((.55, -.05), (1, -.23)) for k in range(16) for a in (k * math.tau / 16,)]
            F = [(0, 1 + (k + 1) % 16, 1 + k) for k in range(16)] + [(1 + k, 1 + (k + 1) % 16, 17 + (k + 1) % 16, 17 + k) for k in range(16)]; shade = np.array([C * 1.1] + [C * (1 + .16 * (k // 2 % 2)) for _ in range(2) for k in range(16)]); self.piece(P, F, shade); self.piece([p - axis * .006 for p in P], [f[::-1] for f in F], C * .55)
        if what == 'paper': c = H + V(-s * .13, -.05, .06); R = turned(0, -28); [box(c + R @ V(q * .13, 0, .02), .26, .006, .36, col or '#efe9dc', R @ turned(q * 14)) for q in (1, -1)]; [box(c + R @ V(q * .13, -.0065, .02 + h), .20, .003, .02 if h < .1 else .05, '#6b6470', R @ turned(q * 14)) for q in (1, -1) for h in (-.10, -.04, .02, .12)]
        if what == 'book': c = H + V(-s * .13, -.03, .04); R = turned(0, -50); [box(c + R @ V(q * .075, 0, 0), .15, .022, .22, '#f6f0e4', R @ turned(q * 12)) for q in (1, -1)]; box(c + R @ V(0, .018, 0), .31, .008, .235, col or '#b8503c', R)
        if what == 'cup': self.limb([H - UP * .055, H + UP * .055], [.028, .038], col or '#f4efe6', 7); self.limb([H + UP * .055, H + UP * .070], .040, '#7a4a35', 7); self.limb([H - UP * .02, H + UP * .025], .0365, '#b07a4a', 7)
        if what == 'cone': self.limb([H - UP * .08, H + UP * .05], [.006, .034], '#d9a05a', 7); self.blob(H + UP * .085, turned(0), .046, .046, .046, col or '#f7c9cf', 8); self.blob(H + UP * .145, turned(0), .036, .036, .036, '#fbf3e3', 8)
        if what == 'films':                                                                                        # a stack for a dollar each, held with both hands
            c = (self.hand(-1) + self.hand(1)) / 2 + V(0, -.12, .02)
            for i, k in enumerate(('#3f78a8', '#c8372c', '#efe2c4', '#2f6b6a', '#e8a53a', '#6a4a7a', '#c8503a', '#7fa3ad', '#f2ece1', '#a63d4f', '#3f5878')[:kw.get('n', 9)]): box(c + V(.012 * math.sin(i * 2.3), .010 * math.cos(i * 1.7), .034 * i), .21, .16, .030, k, turned(7 * math.sin(i * 1.9)))
        if what == 'parcel': c = (self.hand(-1) + self.hand(1)) / 2 + V(0, -.10, .10); w, d, h = kw.get('size', (.42, .32, .30)); box(c, w, d, h, col or '#cfa06a'); box(c, .06, d + .006, h + .006, '#efe2c4')
        if what == 'roll': c, R = H, turned(kw.get('yaw', 0), kw.get('nod', 70)); self.limb([c - R[:, 2] * .30, c + R[:, 2] * .34], .038, col or '#dfe9f4', 8); self.limb([c - R[:, 2] * .02, c + R[:, 2] * .03], .041, '#f0b92e', 8)
        if what == 'pencil': d = unit(V(*kw.get('way', (.25, -.35, -.9)))); self.limb([H - d * .13, H + d * .09], .0075, '#ef7a2a', 5); self.limb([H + d * .09, H + d * .125], [.0075, .001], '#2c2530', 5)
        if what == 'laptop': c = V(*kw['at']); R = turned(kw.get('yaw', 0)); box(c, .32, .22, .016, col or '#c9c9c6', R); L = R @ turned(0, 16); box(c + R @ V(0, -.12, .105), .32, .010, .21, col or '#c9c9c6', L); box(c + R @ V(0, -.113, .105), .29, .004, .18, '#bfe3f5', L, m='led', glow=.55)
        if what == 'board': c = V(*kw['at']); R = turned(kw.get('yaw', 0), kw.get('nod', 62)); w, h = kw.get('size', (.34, .26)); box(c, w, .012, h, '#8a6a4a', R); box(c + R @ V(0, .010, 0), w - .03, .004, h - .03, col or '#e9f1f8', R); [self.limb([c + R @ V(x0 * w, .0135, y0 * h), c + R @ V(x1 * w, .0135, y1 * h)], .0035, '#5a7fa8', 3) for x0, y0, x1, y1 in ((-.30, -.2, -.05, .25), (-.05, .25, .25, .18), (.25, .18, .30, -.22), (.30, -.22, -.30, -.2))]
        if what == 'rod': d = unit(V(*kw.get('way', (0, -.8, .55)))); tip = H + d * 2.3; self.limb([H - d * .25, H + d * .5, tip], [.012, .009, .004], '#7a5238', 5); self.limb([tip, tip + V(*kw.get('line', (0, -.6, -2.4)))], .003, '#e9e4de', 3)
        return self

    # ---------- into the model ----------
    def body(self): self.garment(); return self
    def flush(self):
        """Hands everything that was made so far to the model kit, in the place where the kit stands now."""
        K = self.K; M = np.array(K.stack[-1]); Q = np.linalg.inv(M[:3, :3]).T; u = K.cur
        for P, F, col, m, glow, gloss in self.pieces:
            T = np.array([(f[0], f[i], f[i + 1]) for f in F for i in range(1, len(f) - 1)]); X = P @ M[:3, :3].T + M[:3, 3]; a, b, c = X[T[:, 0]], X[T[:, 1]], X[T[:, 2]]; N = np.cross(b - a, c - a); ok = np.linalg.norm(N, axis=1) > 1e-10; T, N = T[ok], N[ok]
            size = np.linalg.norm(N, axis=1); U = N / size[:, None]; S = np.zeros((len(P), 3)); [np.add.at(S, T[:, j], N) for j in range(3)]; S /= np.linalg.norm(S, axis=1)[:, None] + 1e-12
            n = S[T.ravel()]; flat = np.repeat(U, 3, 0); sharp = (n * flat).sum(1) < math.cos(math.radians(42)); n[sharp] = flat[sharp]                # an edge that bends more than that stays an edge
            C = np.tile(lin(col), (len(P), 1)) if isinstance(col, str) else np.array(col, float) if np.ndim(col) == 2 else np.tile(np.array(col, float), (len(P), 1)); C = C[:, :3]; dark = np.clip(1 - C @ V(.2126, .7152, .0722) / .055, 0, 1)[:, None] * .7; C = C * (1 - dark) + lin('#5c6080')[:3] * dark; k = len(T) * 3; full = lambda v, t='f': np.full(k, v, t)
            u.P.append(X[T.ravel()].astype('f')); u.N.append(n.astype('f')); u.C.append(np.clip(C[T.ravel()], 0, 1).astype('f')); u.gloss.append(full(gloss)); u.glow.append(full(glow)); u.mat.append(full(MATERIALS[m], 'u1')); u.small.append(full(K.is_small, '?'))
        self.pieces = []; return self
    def draw(self, skip=()):
        self.garment(); self.head()
        for s, n in ((-1, 'right'), (1, 'left')):
            if n + ' leg' not in skip: self.leg(s)
            if n + ' arm' not in skip: self.arm(s)
        return self.flush()
