"""People who come in numbers, such as the guests of a hall: the same bodies, joints and poses as in art/people.py, cut from a quarter of the corners. They are made to be seen from behind or from
far away, so they have no faces. Whoever has something to say in a picture is a whole figure (K.figure)."""
import math
import numpy as np
import people
from kit import lin
from people import SKULL, SLEEVES, V, turned, unit

class Guest(people.Figure):
    strands = 9, 3
    def __init__(self, K, pose='sit', ears=None, table=False, **look): super().__init__(K, pose, **look); self.ears, self.table = ears, table      # ears: the color of their headphones. table: they sit at one, so nobody sees their hands and feet
    def garment(self):
        cut, col = self.cuts[self.top], self.col; H = [r[0] for r in cut]; rings = []
        for h in (H[0], .10, .29, .452, .503, .548):
            rx, ry = (float(np.interp(h, H, [r[j] for r in cut])) for j in (1, 2)); c, R = self.frame(h); ring = self.ring(c, R, rx * self.wide, ry * self.wide, 7 if self.table else 8, 2.6); rings.append([self.clear(p, c) for p in ring] if h < .1 else ring)
        self.loft(rings, col, shade=lambda i, k: 1 + .10 * math.sin(k * 2.1 + 1.3 + i * .5) - (.10 if i == 0 else 0))
        if self.hood: c, R = self.frame(.500); self.blob(c + R @ V(0, .098, .010), R @ turned(0, -24), .112, .064, .086, lin(col) * .88, 7, 2)
        if self.pack: c, R = self.frame(.24); d = self.width(.3)[1]; self.loft([self.ring(c + R @ V(0, d + .07, z), R, rx, ry, 8, 3.2) for z, rx, ry in ((-.17, .13, .07), (.10, .145, .08), (.24, .09, .05))], self.pack)
    def head(self):
        R, big, at = self.Rh, self.big, self.on_head; skin = lin(self.skin); ring = lambda h, rx, ry, f, more=0, n=8: self.ring(at(0, f, h), R, (rx + more) * big, (ry + more) * big, n, 2.15)
        self.limb([self.neck - self.Rc[:, 2] * .05, at(0, .006, .050)], [.052, .046], skin * .93, 6, ends=(False, False)); self.loft([ring(*SKULL[i]) for i in (0, 2, 3, 5, 6, 7)], skin)
        self.hairdo(ring, at, None); s = lambda h: tuple(np.interp(h, [r[0] for r in SKULL], [r[j] for r in SKULL]) for j in (1, 2, 3))
        if self.hat: self.loft([ring(.126, *s(.126), .024), ring(.172, *s(.172), .024), ring(.222, .062, .076, .012, .016), ring(.264, .020, .026, .016, .006)], self.hat[1], shade=lambda i, k: 1 + .10 * (k % 2))
        if self.ears:
            self.limb([at(x, .004, h) for x, h in ((-.092, .118), (-.078, .215), (0, .270), (.078, .215), (.092, .118))], .013 * big, self.ears, 4, side=R[:, 1])
            for e in (1, -1): self.blob(at(e * .088, .006, .098), R, .020 * big, .038 * big, .046 * big, lin(self.ears) * .8, 6, 2)
    def arm(self, s, fold=1):
        S, W = self.shoulder(s), self.hand(s); E = self.bent(S, W, .268, .240, unit(V(s * .55 * self.p.get('out', 1), .8, -.45))); r = SLEEVES.get(self.top, SLEEVES['shirt']); g = self.p.get('grip', (None, None))[0 if s < 0 else 1]; way = unit(V(*g)) if g else unit(W - E)
        self.limb([S + self.Rc @ V(-s * .055, 0, .006), S + (E - S) * .22, E, W], [r[0] * .82, r[0], r[1], r[2]], self.under if self.top == 'skirt' else self.col, 5, side=V(0, 1, 0), shade=lambda i, k: 1 + .09 * math.sin(k * 1.9 + i * 1.7))
        if not self.table and not self.p.get('hides', (0, 0))[0 if s < 0 else 1]: n = unit(np.cross(way, V(0, 1, 0) if abs(way[1]) < .8 else V(1, 0, 0))); self.loft([self.ring(W + way * a, np.stack([unit(np.cross(n, way)), n, way], 1), rx, ry, 5, 2) for a, rx, ry in ((0, .026, .022), (.05, .038, .020), (.10, .024, .014))], self.skin, ends=(False, True))
    def leg(self, s):
        x, y, z, yaw, lift = self.p['feet'][0 if s < 0 else 1]; F = turned(yaw, lift); at = lambda a, h: V(x, y, z) + F @ V(0, -a, h); J, knee = self.thigh(s); r = people.LEGS.get(self.legs, people.LEGS['straight'])
        self.limb([J, knee, at(.02, .115)], [r[0], r[2], r[4]], self.trousers, 4 if self.table else 5, side=V(1, 0, 0), ends=(False, not self.table), shade=lambda i, k: 1 + .08 * math.sin(k * 2.4 + i))
        if not self.table: self.limb([at(-.07, .045), at(.05, .050), at(.17, .026)], [.045, .050, .030], self.shoes, 5, side=V(1, 0, 0))
