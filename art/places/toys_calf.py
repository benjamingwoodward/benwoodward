"""A reindeer calf that wants to go home, and its mother. She is made of the same pieces, only longer in the leg, and has antlers.

    python places/toys_calf.py      writes build/toys_calf.npz

Both look along +y. The body turns around its middle, everything else around its joint: see src/world/toys/calf.js, which puts them together.
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0]); sys.path.insert(0, __file__.rsplit('/', 1)[0])
from sculpt import *
import animals

k = animals.k = Kit('toys_calf', alone=True, later=True)
COAT, BACK, CREAM, WHITE, LEG, HOOF, NOSE, VELVET = '#ad7241', '#6f4529', '#fbe6c6', '#fff8ec', '#67412a', '#2b1f1b', '#2a1a17', '#5c3b28'
RED, CARD, INK, HAY = '#d8362a', '#ecd3a2', '#1d1a1c', '#e8bd5a'
FUR = dict(glow=.06)                                                                       # they stand in the shade most of the time, and shall be seen in the dusk too

with k.node('body'):
    c = Clay().limb([(0, -.30, .010, .185, .170), (0, -.10, -.010, .205, .182), (0, .10, -.015, .215, .196), (0, .27, .015, .195, .168), (0, .34, .050, .150, .130)], 0)
    c.egg((.122, -.280, -.040), (.104, .165, .180), (0, 0, -8), melt=.06, both=True).egg((.105, .235, -.040), (.080, .120, .160), melt=.06, both=True).egg((0, .02, -.110), (.130, .220, .105))
    c.limb([(0, .33, .080, .120), (0, .42, -.020, .118, .112), (0, .38, -.150, .070)], .06)
    flesh(k, c, *c.mesh(620, .016), COAT, [(BACK, lambda P: .130 - P[:, 2] + .6 * np.abs(P[:, 0]), .14), (CREAM, lambda P: np.maximum(P[:, 2] + .120, np.abs(P[:, 0]) - .125 + .5 * np.maximum(-.05 - P[:, 1], 0)), .05), (WHITE, near((0, .47, -.06), (.120, .130, .190)), .05), (WHITE, near((0, -.50, .02), (.150, .110, .170)), 0)], m='cloth', **FUR)

with k.node('tail'):                                                                       # it points away from the body
    c = Clay().limb([(0, .030, 0, .040), (0, -.060, .040, .062, .056), (0, -.120, .120, .034)], 0); flesh(k, c, *c.mesh(90, .014), WHITE, **FUR)

with k.node('neck'):
    c = Clay().limb([(0, -.020, -.020, .135, .125), (0, .070, .120, .118, .106), (0, .120, .240, .108, .098)], 0)
    flesh(k, c, *c.mesh(170, .016), COAT, [(CREAM, lambda P: .5 * P[:, 2] - P[:, 1] + .100, .05)], m='cloth', **FUR)
    with k.at(0, .055, .095, rx=-26): k.tube([(.128 * math.cos(a), .142 * math.sin(a), .012 * math.cos(a * 2)) for a in (i * math.tau / 12 for i in range(12))], .056, col=RED, n=6, round=False, closed=True, m='cloth', glow=.12)
    k.ball(.062, (.150, .070, .040), col=RED, n=1, m='cloth', glow=.12)

with k.node('end'):                                                                        # one half of the end of the scarf. Two of them hang one from the other
    k.slab([(-.056, .020), (.056, .020), (.066, -.170), (-.066, -.170)], .036, col=RED, b=.010, seg=1, m='cloth', glow=.12)
    k.slab([(-.070, -.095), (.070, -.095), (.072, -.140), (-.072, -.140)], .044, col=CREAM, b=0, m='cloth', glow=.10)

with k.node('head'):
    c = Clay().egg((0, .060, .090), (.158, .152, .142)).egg((.070, .125, .025), (.082, .088, .078), melt=.05, both=True)
    c.limb([(0, .150, .035, .086, .092), (0, .235, .008, .074, .084), (0, .272, .000, .066, .078)], .05).egg((0, .232, -.044), (.048, .052, .034), melt=.03).egg((.080, .148, .182), (.050, .042, .026), melt=.03, both=True)
    c.limb([(.070, .010, .195, .034), (.092, -.010, .285, .032)], .02, both=True).limb([(0, .030, .210, .036), (.012, .092, .275, .028), (.030, .152, .276, .012)], .02)
    flesh(k, c, *c.mesh(1050, .010), COAT, [(BACK, lambda P: .185 - P[:, 2], .07), (CREAM, lambda P: .205 - P[:, 1] - .6 * np.maximum(.03 - P[:, 2], 0), .03), (CREAM, near((.096, .180, .095), (.076, .080, .074)), .02), (CREAM, near((-.096, .180, .095), (.076, .080, .074)), .02),
        (VELVET, near((.090, -.010, .285), (.062, .062, .072)), .02), (VELVET, near((-.090, -.010, .285), (.062, .062, .072)), .02)], **FUR)
    k.ball(1, (0, .322, .028), k=(.062, .040, .046), col=NOSE, n=2, gloss=.6)
    k.tube([(-.050, .285, -.030), (-.022, .325, -.036), (.022, .325, -.036), (.050, .285, -.030)], .009, col=NOSE, n=4)

with k.node('eyes'):                                                                       # squeezed from above they are closed
    for s in (1, -1):
        with k.at(s * .090, 0, 0, rz=-s * 24):
            k.ball(1, k=(.050, .032, .060), col='#fffdf6', n=2, glow=.35); k.ball(1, (-s * .004, .018, 0), k=(.037, .022, .046), col='#17110f', n=2, gloss=.95); k.ball(.012, (.012, .040, .018), col='#ffffff', n=1, glow=.9)

with k.node('ear'): animals.ear(.280, .076, COAT, '#f6c3a8', faces=150)

with k.node('thigh'):
    c = Clay().limb([(0, 0, .010, .092, .072), (0, .004, -.130, .074, .062), (0, 0, -.270, .054, .050)], 0); flesh(k, c, *c.mesh(130, .012), COAT, [(LEG, lambda P: P[:, 2] + .17, .12)], **FUR)
with k.node('shin'):
    c = Clay().limb([(0, 0, 0, .058, .052), (0, 0, -.130, .047, .045), (0, .004, -.220, .052, .050)], 0); flesh(k, c, *c.mesh(110, .012), LEG, [(CREAM, lambda P: P[:, 2] + .185, .03)], **FUR)
    k.cyl(.070, .090, (0, .018, -.310), col=HOOF, b=0, n=8, r2=.050)


# ---------- the words on the cards ----------
O = [(.078 * math.cos(a), .118 * math.sin(a)) for a in (i * math.tau / 8 for i in range(9))]
PEN = dict(                                                                                # lines of a thick pen, seen from the front: x to the right, z up from the middle of the letter
    M=[[(-.072, -.115), (-.072, .115), (0, -.030), (.072, .115), (.072, -.115)]], O=[O], T=[[(-.080, .112), (.080, .112)], [(0, .112), (0, -.115)]], H=[[(-.066, -.115), (-.066, .115)], [(.066, -.115), (.066, .115)], [(-.066, 0), (.066, 0)]],
    X=[[(-.074, -.115), (.074, .115)], [(-.074, .115), (.074, -.115)]], K=[[(-.064, -.115), (-.064, .115)], [(.074, .115), (-.060, -.004), (.076, -.115)]], I=[[(0, -.115), (0, .115)]], D=[[(-.070, -.108), (-.070, .108), (.010, .100), (.070, .040), (.070, -.040), (.010, -.100), (-.070, -.108)]])

def write(k, word):
    """Three letters on the side of the card that looks to -y."""
    for letter, x, tip in zip(word, (-.205, 0, .205), (4, -2, -5)):
        with k.at(x, -.018, -.218, ry=tip):
            for line in PEN[letter]:
                for (x0, z0), (x1, z1) in zip(line, line[1:]):
                    long = math.hypot(x1 - x0, z1 - z0) + .022
                    with k.at((x0 + x1) / 2, 0, (z0 + z1) / 2, ry=math.degrees(math.atan2(x1 - x0, z1 - z0))): k.slab([(-.022, -long / 2), (.022, -long / 2), (.022, long / 2), (-.022, long / 2)], .012, col=INK, b=0, m='sign', glow=.04)

def card(name, word):
    """A piece of cardboard with two loops of red wool, by which it hangs from the scarf."""
    with k.node(name), k.at(rz=180):
        k.box(.66, .030, .36, (0, 0, -.40), col=CARD, b=0, m='sign', glow=.10)
        write(k, word)
        for s in (1, -1): k.tube([(s * .23, 0, -.07), (s * .17, 0, .05), (s * .11, 0, -.07)], .016, col=RED, n=4, round=False, glow=.10)

card('mom', 'MOM'); card('kid', 'KID')
with k.node('thx'): write(k, 'THX')                                                         # for the back of the first card, but nobody shall see that too early

with k.node('tongue'): k.ball(1, (0, .046, 0), k=(.034, .056, .013), col='#e8707c', n=2, glow=.12)


# ---------- the trunk, as soon as somebody lives there ----------
with k.node('den'):                                                                        # its origin is that of the car. There is no room behind the tailgate, so what lies inside is painted: a wall further back, warm light from above
    y = lambda z: -2.066 + max(z - 1.25, 0) * .075; at = lambda x, z: (x, y(z), z)
    O, W = [(-.585, .755), (.585, .755), (.565, 1.25), (.470, 1.735), (-.470, 1.735), (-.565, 1.25)], [(-.36, .96), (.36, .96), (.35, 1.24), (.30, 1.49), (-.30, 1.49), (-.35, 1.24)]
    for i, col, glow in ((0, '#d99a4e', .40), (1, '#b56f38', .34), (2, '#c9843f', .40), (3, '#ffd58c', .70), (4, '#c9843f', .40), (5, '#b56f38', .34)):
        j = (i + 1) % 6; k.mesh([at(*O[i]), at(*O[j]), at(*W[j]), at(*W[i])], [(0, 1, 2, 3)], col=col, glow=glow, keep=True)
    k.mesh([at(*p) for p in W], [(0, 1, 2, 3, 4, 5)], col='#8f4f2a', glow=.36, keep=True)
    k.box(.30, .03, .055, (0, y(1.66) - .012, 1.635), col='#fff3d0', b=0, glow=1)
    c = Clay().limb([(-.50, -2.09, .800, .080), (-.28, -2.13, .830, .105), (-.05, -2.14, .800, .100), (.22, -2.13, .835, .110), (.50, -2.09, .795, .080)], 0, bend=2).limb([(-.36, -2.21, .800, .060), (-.42, -2.285, .690, .040)], .04).limb([(.30, -2.21, .800, .060), (.38, -2.290, .670, .040)], .04)
    flesh(k, c, *c.mesh(260, .020), HAY, [('#b9853a', lambda P: P[:, 2] - .76, .08)], glow=.16, m='leaf')

with k.node('antlers'):
    c = Clay()
    c.limb([(.050, .010, .160, .026), (.110, -.060, .300, .024), (.200, -.130, .440, .024), (.250, -.090, .600, .026), (.210, .010, .720, .020)], 0, both=True, bend=2).limb([(.075, -.010, .210, .022), (.110, .120, .270, .022), (.105, .190, .350, .014)], .02, both=True)
    c.limb([(.200, -.130, .440, .022), (.220, -.250, .520, .013)], .02, both=True).limb([(.245, -.100, .590, .022), (.330, -.120, .680, .013)], .02, both=True)
    flesh(k, c, *c.mesh(560, .011), '#b98f62', [('#f3e3c6', lambda P: .52 - P[:, 2], .25)], m='wood', gloss=.2, glow=.04)

if __name__ == '__main__': k.save()
