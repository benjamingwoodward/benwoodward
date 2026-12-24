"""What the two toys beside the graph paper need: an eraser as wide as the car with its crumbs, and a pad of graph paper that comments on the crackling machine.
The words on the pad are my own. They are traced from the same drawing as the machine, see child.py.

    python places/toys_drawing.py       writes build/toys_drawing.npz
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0]); sys.path.insert(0, __file__.rsplit('/', 1)[0])
from shed_bits import *
import child
from child import INK, PAPER, crayon, ink, paper, pencil, ribbon, strokes, wall as upright

k = Kit('toys_drawing', alone=True, later=True)
PINK, CARD, BLUE, YELLOW = '#f0808c', '#f8efdc', '#3f78a8', '#f8c93f'


# ---------- the eraser ----------
WIDE, HIGH, DEEP = 2.30, .60, 1.16                       # its front is where the car pushes it
STAINS = (((1.02, -.30, .40), .34, '#7f9a45'), ((.92, .34, .52), .30, '#c39a62'), ((1.12, .16, .16), .34, '#4f7f9a'), ((.78, -.52, .30), .26, '#c39a62'), ((1.0, .02, .56), .20, '#e8c25a'))        # paint of the meadow and the road

def ring(x, half, low, high, r=.09, turns=3):
    """The outline of the block at x, with round edges."""
    r = min(r, half * .7, (high - low) * .48); out = []
    for y, z, a in ((half - r, low + r, -90), (half - r, high - r, 0), (-half + r, high - r, 90), (-half + r, low + r, 180)): out += [(x, y + r * math.cos(math.radians(a + 90 * i / (turns - 1))), z + r * math.sin(math.radians(a + 90 * i / (turns - 1)))) for i in range(turns)]
    return out

def stained(P, C):
    """What it has rubbed off sticks to its worn end."""
    for at, r, col in STAINS: t = np.clip(1.25 - np.linalg.norm(P - np.array(at), axis=1) / r, 0, 1)[:, None] * .8; C = C * (1 - t) + lin(col) * t
    return C

def band(a, b, col, half=DEEP / 2 + .025, low=.0, high=HIGH + .025):
    """A piece of the paper sleeve, from a to b."""
    loft(k, [ring(a, half, low, high, .10), ring(b, half, low, high, .10)], caps=False, col=col, m='sign', smooth=50)

with k.node('eraser'):
    h, d = HIGH, DEEP / 2
    loft(k, [ring(*r) for r in ((-1.15, d - .10, .10, h - .10), (-1.10, d - .02, .02, h - .02), (-1.02, d, 0, h), (.30, d, 0, h), (.62, d, 0, h - .005), (.80, d - .01, .01, h - .03), (.95, d - .05, .05, h - .09), (1.07, d - .13, .11, h - .19), (1.14, d - .25, .19, h - .31))], col=PINK, m='sign', smooth=60, grad=stained)
    for a, b, col in ((-.80, -.62, BLUE), (-.62, .30, CARD), (.30, .40, BLUE)): band(a, b, col)
    k.text('oops', .50, 0, (-.16, .03, h + .032), (0, 0, 0), INK); k.text('oops', .40, 0, (-.16, -d - .032, .33), (90, 0, 0), INK)

with k.node('crumb'):                                   # three small rolls, as they lie on every page that somebody has corrected
    for x, y, turn, long, r, col in ((-.16, .05, 20, .30, .050, '#e98d94'), (.15, -.10, -50, .24, .042, '#c9808a'), (.10, .17, 80, .18, .036, '#b7a27c')):
        with k.at(x, y, r, rz=turn): k.tube([(-long / 2, .05, 0), (-long / 6, -.03, .01), (long / 6, -.03, .02), (long / 2, .06, 0)], [r * .55, r, r, r * .5], col=col, m='sign', n=5, round=False)


# ---------- the pad ----------
W, H, TOP, BIG = 2.56, 2.42, 2.98, 1.2                   # the size of a page, how high above the ground its upper edge is, and how much larger than that everything becomes in the end
CUTS = (0, .98, 1.94, H)                                 # the first page bends here, when it is turned over the top
child.DRAWING.update(                                    # x to the right, y down, in pixels of the photo
    could='56,226 50,223 43,223 40,227 39,233 41,239 46,242 52,243|61,232 58,237 59,242 65,244 73,244 79,240 78,234 72,231 65,231 60,233|82,229 83,236 86,241 90,242 94,239 96,231|95,217 95,229 97,243|116,215 115,228 114,242|114,230 108,230 105,235 106,241 110,244 114,240',
    cause='160,232 153,231 148,235 146,241 150,246 158,248|176,230 169,231 163,236 162,242 166,245 172,242 176,235|177,228 177,238 180,245|190,228 190,238 194,245 200,244 204,238|205,228 204,238 207,245|217,226 211,230 209,234 217,238 220,242 215,246 208,248|227,237 236,236 237,231 231,229 226,233 226,240 231,245 241,243',
    severe='69,268 60,268 57,273 64,278 71,281 69,287 57,291|76,282 86,280 87,275 81,271 76,275 75,283 79,289 88,290|97,273 102,284 107,291 109,281 113,271|117,282 127,280 128,275 122,271 117,276 117,284 121,289 130,290|137,271 140,281 142,291|140,280 144,273 152,270|156,282 166,280 167,275 161,271 156,276 156,284 160,289 170,290',
    damage='196,256 199,270 201,291|198,279 189,275 180,278 176,285 181,291 191,291 198,285|221,275 212,274 206,280 206,287 211,291 217,287 221,279|221,274 222,284 226,291|233,274 234,283 236,291|234,281 239,275 244,277 246,291|245,281 250,275 255,277 258,291|277,275 269,274 263,280 263,287 268,291 274,287 277,279|277,274 278,284 282,291|303,275 295,274 289,279 289,286 295,290 301,285 303,278|303,274 304,290 300,301 291,303|311,283 321,281 322,276 316,272 311,277 311,285 315,290 325,290',
    probnot=child.DRAWING['probnot'] + '|408,738 408.6,738')

def script(names, w, at, thick, S, soft=2):
    """Some words in my own hand, w meters wide, with their middle at `at`."""
    P = [np.array(ease([Vector(p) for p in q], k=soft)) for name in names for q in strokes(name)]; lo, hi = np.concatenate(P).min(0), np.concatenate(P).max(0); s, mid = w / (hi[0] - lo[0]), (lo + hi) / 2
    for q in P: ribbon(k, S, np.stack([at[0] + (q[:, 0] - mid[0]) * s, at[1] + (mid[1] - q[:, 1]) * s], 1), thick)

def squared(S, w, low, high, step=.40):
    """Printed squares on a page between two heights."""
    for i in range(1, int(w / step) + 1):
        x = -w / 2 + i * step - .04
        if x < w / 2 - .06: ribbon(k, S, [(x, low + .01), (x, high - .01)], .030, child.PRINT, 9, .006)
    for i in range(int(H / step) + 1):
        z = -.22 - i * step
        if low + .02 < z < high - .02: ribbon(k, S, [(-w / 2 + .02, z), (w / 2 - .02, z)], .030, child.PRINT, 9, .007)

with k.node('pad'), k.at(k=BIG), k.at(0, 0, TOP):                    # two pencils in the ground hold a board, and a wire holds the pages
    for s, col, r, seed in ((-1, 'mustard', .125, 3), (1, 'red', .125, 6)):
        with k.at(s * (W / 2 + .20), .06, -TOP - .3, ry=s * 1.0): pencil(k, TOP + .95, r, col, eraser=False, seed=seed)
    block(k, W + .16, .09, H + .04, (0, .06, -H - .02), col='#dba868', m='wood', skip='', sub=1.3); block(k, W + .62, .10, .16, (0, .115, -.34), col='#c08a50', m='wood', skip=''); block(k, W + .62, .10, .16, (0, .115, -1.95), col='#c08a50', m='wood', skip='')
    S = upright(0); paper(k, S, np.array([-W / 2, W / 2]), np.array([-H, 0])); squared(S, W, -H, 0); script(('probnot',), 1.98, (0, -.94), .125, S, 1)
    for i in range(8): x = -W / 2 + .20 + i * (W - .40) / 7; k.tube([(x + .012 * j, .02 + .13 * math.cos(a), .02 + .13 * math.sin(a)) for j, a in enumerate(np.radians((-70, -10, 60, 120, 190, 250)))], .026, col='steel', m='metal', gloss=.6, n=3, round=False)

for i, (a, b) in enumerate(zip(CUTS, CUTS[1:])):         # the page on top of it, in pieces that hang on each other
    with k.node(f'page{i + 1}'), k.at(k=BIG):
        S, low = upright(0), a - b; paper(k, S, np.array([-W / 2, W / 2]), np.array([low, 0]))
        k.mesh([(-W / 2, .02, low), (W / 2, .02, low), (W / 2, .02, 0), (-W / 2, .02, 0)], [(3, 2, 1, 0)], col='#efe8d6', glow=.22, smooth=0, keep=True)          # its back, through which some light comes
        for j in range(1, 7): x = -W / 2 + j * .40 - .04; x < W / 2 - .06 and ribbon(k, S, [(x, low + .004), (x, -.004)], .030, child.PRINT, 9, .006)
        for j in range(7):
            z = -.22 - j * .40 + a
            if low + .02 < z < -.02: ribbon(k, S, [(-W / 2 + .02, z), (W / 2 - .02, z)], .030, child.PRINT, 9, .007)
        if i == 0:
            to = lambda x, y: ((x - 361) * .0046, -.50 - (y - 327) * .0046)
            crayon(k, S, [to(x, y) for x, y in ((275, 410), (452, 405), (360, 246))], YELLOW); ink(k, S, 'triangle', to, .062)
        if i == 1: script(('could', 'cause'), 2.24, (0, -.22), .066, S); script(('severe',), 1.24, (-.10, -.69), .066, S)
        if i == 2: script(('damage',), 1.62, (.02, -.20), .066, S)

with k.node('mark'), k.at(k=BIG): ribbon(k, upright(0), [(.02, 0), (-.02, -.19), (.012, -.43)], .08, INK, 9, .012)          # one more try. It is counted at the bottom of the page


# ---------- what drives the car ----------
FUR, CREAM, ROSE = '#eb9a3c', '#fff0d8', '#f2919c'
BIGGER, HAIRS = 1.5, 78                                  # it fills its wheel: .93 long
MIDDLE, HALF = np.array((0, -.03, .205)), np.array((.135, .250, .150))         # of the body that its hair stands on

def belly(P, C):
    """Cream below and golden above, without a line between them."""
    t = np.clip((.150 + .22 * np.maximum(-.05 - P[:, 1] / BIGGER, 0) - P[:, 2] / BIGGER) / .05 + .5, 0, 1)[:, None]; return C * (1 - t) + lin(CREAM) * t

with k.node('hamster'), k.at(k=BIGGER):                 # it stands on the ground
    lit = dict(m='sign', glow=.55)                       # it is dark in there
    k.ball(.155, (0, .045, .178), k=(.96, 1.36, 1), col=FUR, n=3, grad=belly, **lit); k.ball(.124, (0, -.17, .235), k=(1.04, 1.04, .96), col=FUR, n=3, grad=belly, **lit); k.ball(.034, (0, .262, .150), col=ROSE, n=1, **lit); k.ball(.021, (0, -.301, .226), col=ROSE, n=1, **lit)
    for s in (-1, 1):
        k.ball(.066, (s * .058, -.222, .196), col=CREAM, n=2, **lit); k.ball(.027, (s * .092, -.250, .268), col=INK, n=1, m='sign')
        k.ball(.054, (s * .086, -.125, .338), k=(1, .45, 1), col=FUR, n=2, **lit); k.ball(.036, (s * .087, -.146, .340), k=(1, .35, 1), col=ROSE, n=1, **lit)

with k.node('paw'), k.at(k=BIGGER):                     # hangs from its hip
    k.tube([(0, 0, .02), (0, .006, -.075)], [.040, .026], col=FUR, n=5, round=False, **lit); k.ball(.034, (0, -.016, -.084), k=(.9, 1.5, .62), col=ROSE, n=1, **lit)

with k.node('fright'), k.at(k=BIGGER):                  # its hair stands on end, and it cannot believe its eyes
    for i in range(HAIRS):
        z = 1 - 1.45 * (i + .5) / HAIRS; a = i * 2.39996; d = np.array((math.cos(a) * math.sqrt(1 - z * z), math.sin(a) * math.sqrt(1 - z * z), z)); out = d / HALF; out /= np.linalg.norm(out)
        if d[1] < -.72: continue                        # its face stays free
        u = np.cross(out, (0, .3, 1)); u /= np.linalg.norm(u); v = np.cross(out, u); foot = MIDDLE + d * HALF * .93; tip = foot + out * (.165 + .045 * math.sin(i * 5.1))
        k.mesh([*(foot + .031 * (math.cos(b) * u + math.sin(b) * v) for b in (0, math.tau / 3, 2 * math.tau / 3)), tip], [(0, 1, 3), (1, 2, 3), (2, 0, 3)], col=FUR, smooth=0, **lit)
    for s in (-1, 1): k.ball(.058, (s * .086, -.252, .282), col='#ffffff', n=2, **lit); k.ball(.020, (s * .106, -.303, .284), col=INK, n=1, m='sign')

if __name__ == '__main__': k.save()
