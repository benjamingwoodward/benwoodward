"""What the six cities share: a kit with few corners, because nearly everything here is seen from ten meters or more."""
import sys, os, math, random; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import bpy, kit
from place import *
from place import _clear
import parts as P
import blocks as B
from blocks import lit, quads, panes, sides, solid, gabled, pitched, shape, pave, post, rail, letters, you, tripod, PANE, WARM
class Town(Place):
    def box(self, w, d, h, *a, **kw): kw['b'] = 0; return Place.box(self, w, d, h, *a, **kw)                    # sharp corners: at this distance nobody sees a bevel
    def cyl(self, r, h, *a, **kw): kw['b'] = 0; kw['n'] = min(kw.get('n', 16), 24); return Place.cyl(self, r, h, *a, **kw)
    def slab(self, o, d, at=(0, 0, 0), rot=(0, 0, 0), col='cream', b=0, seg=1, **kw): return Place.slab(self, o, d, at, rot, col, 0, 1, **kw)
    def text(self, words, size, d=0, at=(0, 0, 0), rot=(90, 0, 0), col='char', font='bold', align='CENTER', b=0, space=1, **kw):
        """Letters with few corners. d=0: only their front."""
        if font not in kit.LETTERS: kit.LETTERS[font] = bpy.data.fonts.load(os.path.join(kit.HERE, 'font', f'archivo-{font}.ttf'))
        cu = bpy.data.curves.new('t', 'FONT'); cu.body, cu.font, cu.size, cu.extrude, cu.align_x, cu.align_y = words, kit.LETTERS[font], size, d / 2, align, 'CENTER'; cu.fill_mode = 'BOTH' if d else 'FRONT'; cu.resolution_u, cu.space_character = 2, space
        o = bpy.data.objects.new('t', cu); kit.SCENE.collection.objects.link(o); kit.put(o, at, rot); return self.add(o, col, **{**kw, 'm': 'sign'})
def start(name, seed):
    K = Town(name); B.use(K, seed); return K
def beside(s, side, out=0):
    """A point beside the road and the turn with which a front looks at the road. side > 0: the driver's right."""
    x, y, h, t = road_at(s, side); return x, y, t + (-90 if side > 0 else 90)
def snapshot(s, side, turn, flash, *you_, aside=30, away=2.0, **look):
    """In every city there is one picture of the child who lives there: beside the road, in the sun, in front of the camera on its three legs. turn: 0 looks at the road, away from 0 at those who come."""
    K = B.K; x, y, t = beside(s, side); a = t + turn + aside; u, v = x + math.sin(math.radians(a)) * away, y - math.cos(math.radians(a)) * away
    with K.at(x, y, float(ground(x, y)), t + turn): you(*you_, **look); K.solid(0, 0, 1.2, h=2)
    with K.at(u, v, float(ground(u, v)), a): tripod(flash)
    return K.at(x, y, float(ground(x, y)), t + turn)
