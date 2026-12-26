"""The animals of the island, like carved and painted wooden figures.

    python animals.py            all of them        python animals.py deer fox      only some, while sculpting

Every animal looks along +y and stands on z = 0 around its own first node, so a spot's direction is where its nose points.
The other nodes hang on that first one and turn around their joints.
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0])
from sculpt import *

k = Kit('animals', alone=True)
EYE = '#1b1412'
turned = lambda rot, v: np.array(Euler([math.radians(a) for a in rot]).to_matrix() @ Vector(v))


# ---------- reindeer ----------
def hinge(c, cut_at, across, r):
    """Where a joint turns: r below the skin, at that end of the cut which opens when the joint bends. A ball of radius r there carries the skin on from one piece to the next. Also gives the point on the skin."""
    P = cut_at + np.linspace(0, .5, 1000)[:, None] * np.array(across); skin = P[np.argmax(c(P) > 0)]; return skin - r * c.slope(skin[None])[0], skin

def reindeer(name, at, skull, turn, throat, step, antlers=1., size=1., long=1., big=1., faces=3300, fur=None):
    """skull, turn: where the head sits and how it is turned. throat: the long hair below the neck.
    step: how far each foot (fl, fr, bl, br) is ahead of its joint. size, long, big: all of it, the length of the trunk, the head. The neck is a piece of its own: turned down with it, the head reaches the grass."""
    F = dict(coat='#7d6d5e', back='#524336', stripe='#46372d', pale='#c6b7a2', white='#ece4d6', leg='#4d3d32', hoof='#26211f', face='#5f4b3d', nose='#2f2623', horn='#866a4c', tip='#d9c7a5') | (fur or {})
    c, P0, nape = Clay(floor=0), np.array(skull), np.array((0, .902, .431)); hx, hy, hz = skull; see = lambda P, f=seen_from(skull, turn): f(P) / big; neck = P0 - nape * .045 * big - [0, 0, .025]
    y = lambda v: v * long
    # trunk: rump, loin, barrel, chest, breast. Numbers: x, y, z, height radius, width radius
    c.limb([(0, y(-.40), .845, .160, .142), (0, y(-.17), .835, .180, .157), (0, y(.06), .795, .218, .182), (0, y(.27), .800, .228, .158), (0, y(.41), .825, .160, .112)], 0)
    c.egg((0, y(.25), .975), (.072, .17, .085), melt=.09).egg((0, y(-.36), .930), (.11, .15, .080), melt=.08)
    c.egg((.102, y(.32), .785), (.064, .115, .195), (12, 0, 0), .06, both=True).egg((.092, y(-.385), .79), (.078, .155, .195), (-14, 0, 0), .06, both=True)
    c.limb([(.070, y(.24), .985, .030), (.118, y(.39), .750, .034)], .06, both=True).egg((.085, y(-.29), .955), (.035, .06, .030), melt=.06, both=True).egg((.215, y(-.19), .790), (.050, .060, .100), melt=.08, both=True, dig=True)      # shoulder blade, hip, hollow flank
    y0 = y(.34); c.limb([(0, y0, .90, .185, .118), (hx * .5, y0 + (hy - y0) * .55, .90 + (hz - .90) * .47, .150, .100), (*neck, .104, .078)], .08).limb(throat, .05)
    # head, sculpted level and looking along +y
    with c.turn(skull, turn, big):
        c.egg((0, .055, .000), (.064, .092, .064), melt=.05).egg((.022, .070, -.050), (.038, .082, .066), both=True)
        c.limb([(0, .11, -.014, .066, .053), (0, .23, -.030, .054, .043), (0, .315, -.038, .049, .047)], .03).egg((0, .326, -.036), (.049, .034, .045), melt=.02).limb([(0, .10, -.084, .036, .032), (0, .300, -.078, .024, .029)], .02)
        c.egg((.044, .100, .032), (.022, .036, .018), melt=.02, both=True).egg((.068, .118, .008), (.014, .024, .015), melt=.012, both=True, dig=True).egg((.026, .362, -.022), (.010, .010, .013), melt=.008, both=True, dig=True)
    # legs: shoulder, elbow, knee, fetlock, then the cloven hoof
    front = lambda s, d: [(s * .100, y(.33), .72, .095, .060), (s * .108, y(.275), .590, .070, .052), (s * .104, y(.285) + d * .45, .420, .049, .042), (s * .102, y(.292) + d * .6, .325, .042, .039), (s * .100, y(.284) + d * .8, .245, .029, .027), (s * .098, y(.280) + d, .120, .029, .028), (s * .098, y(.294) + d, .080, .035, .034), (s * .098, y(.318) + d, .045, .032, .036)]
    back = lambda s, d: [(s * .090, y(-.37), .76, .15, .065), (s * .108, y(-.300) + d * .3, .625, .098, .058), (s * .106, y(-.400) + d * .6, .500, .056, .040), (s * .102, y(-.492) + d * .8, .410, .041, .033), (s * .100, y(-.480) + d, .285, .031, .028), (s * .098, y(-.455) + d, .120, .030, .029), (s * .098, y(-.440) + d, .080, .036, .035), (s * .098, y(-.416) + d, .045, .033, .037)]
    legs = dict(fl=front(-1, step[0]), fr=front(1, step[1]), bl=back(-1, step[2]), br=back(1, step[3])); joint = {}
    for n, p in legs.items():
        c.limb(p, .045); u, v = p[-1][:2]
        for s in (1, -1): c.egg((u + s * .022, v + .016, .026), (.026, .060, .038), (0, 0, -s * 6), .012)
        joint[n] = np.array([p[1][0], p[1][1], .555]) if n[0] == 'f' else np.array([p[2][0], p[1][1] * .4 + p[2][1] * .6, .545])
    V, T = c.mesh(faces, .009); pieces = {}
    # cut the figure into the pieces that move
    for n, j in joint.items(): V, pieces[n], T = take(V, T, lambda P, j=j: np.maximum(P[:, 2] - j[2], np.hypot(P[:, 0] - j[0], P[:, 1] - j[1]) - .19), c)
    V, head, T = take(V, T, lambda P: np.maximum((neck - P) @ nape, np.linalg.norm(P - P0, axis=1) - .42 * big), c)
    low = np.array((0, y(.42), .92)); run = (neck - low) / np.linalg.norm(neck - low); V, bow, T = take(V, T, lambda P: (low - P) @ run, c)
    withers, back_ = hinge(c, low, (0, -run[2], run[1]), .17); jaw, chin = hinge(c, neck, (0, nape[2], -nape[1]), .10)       # the neck bends down, the head up again
    breast, bib = hinge(c, low, (0, run[2], -run[1]), .15)                                                                   # what the bent neck leaves open at the chest
    trunk = [(F['back'], lambda P: .945 - P[:, 2] + .75 * np.abs(P[:, 0]) + np.maximum(P[:, 1] - y(.20), 0) * 1.3, .22), (F['pale'], near(P0 * .75 + np.array([0, y0, .90]) * .25, (.30, .32, .32)), .16), (F['white'], lambda P, g=Clay().limb([(*p[:3], p[3] * .9) for p in throat], 0): g(P) - .03, .05),
             (F['stripe'], lambda P: np.abs(P[:, 2] - .695 - .10 * P[:, 1] ** 2) - .045 * (1 - ((P[:, 1] + .02) / y(.26)) ** 2), .02), (F['white'], lambda P: np.maximum(P[:, 2] - .648 - .3 * (P[:, 1] + .03) ** 2, np.abs(P[:, 1] - y(.015)) - y(.205) - .9 * np.maximum(.10 - np.abs(P[:, 0]), 0)), 0), (F['white'], near((0, y(-.60), .855), (.110, .125, .16)), 0)]
    leg = [(F['leg'], lambda P: P[:, 2] - .47, .26), (F['pale'], lambda P: P[:, 2] - .112, 0), (F['hoof'], lambda P: P[:, 2] - .050, 0)]
    face = [(F['face'], lambda P: .02 - see(P)[:, 1], .12), (F['pale'], lambda P: see(P)[:, 2] + .062 - .25 * np.maximum(see(P)[:, 1] - .1, 0), .05), (F['pale'], near((.0, .118, .004), (.075, .040, .030), see), .022), (F['white'], lambda P: .285 - see(P)[:, 1], .02), (F['nose'], near((0, .352, -.018), (.036, .026, .026), see), 0)]
    S = lambda v: tuple(np.array(v) * size)
    like = lambda P: (lambda q, _: np.tile(coat(np.tile(P, (3, 1)), F['coat'], trunk)[0], (len(q), 1)))
    with k.node(name + '_body', at), k.at(k=size):
        flesh(k, c, V, T, F['coat'], trunk); k.ball(1, breast, k=(.106, .147, .147), n=3, grad=like(bib)); tail = Clay().limb([(0, y(-.40) - .135, .945, .030), (0, y(-.40) - .180, .885, .036, .030), (0, y(-.40) - .190, .815, .016)], .02); flesh(k, tail, *tail.mesh(150, .008), F['white'])
    with k.node(name + '_neck', S(withers), parent=name + '_body'), k.at(k=size):
        flesh(k, c, V, bow, F['coat'], trunk, at=withers); k.ball(1, k=(.112, .167, .167), n=3, grad=like(back_)); k.ball(1, jaw - withers, k=(.070, .097, .097), n=2, grad=like(chin))
    for n, j in joint.items():
        with k.node(f'{name}_leg_{n}', S(j), parent=name + '_body'), k.at(k=size): flesh(k, c, V, pieces[n], F['coat'], leg, at=j); k.ball(1, (0, 0, 0), k=(.045, .055, .075), col=F['coat'], n=2)
    with k.node(name + '_head', S(jaw - withers), parent=name + '_neck'), k.at(k=size):
        flesh(k, c, V, head, F['pale'], face, at=jaw)
        with k.at(*(P0 - jaw), rx=turn[0], ry=turn[1], rz=turn[2], k=big):
            for s in (1, -1): k.ball(.0165, (s * .0535, .118, .008), k=(.75, 1.1, 1), col=EYE, n=2, gloss=.95)
            if antlers: horns(antlers, F['horn'], F['tip'])
    for s, n in ((-1, 'l'), (1, 'r')):
        with k.node(f'{name}_ear_{n}', S(P0 + turned(turn, (s * .052, -.004, .032)) * big - jaw), parent=name + '_head'), k.at(k=size * big, rx=turn[0], ry=turn[1], rz=turn[2]):
            with k.at(rz=-s * 20, ry=s * 66): ear(.130, .031, F['face'], F['white'])

def horns(f, horn, tip):
    """Reindeer antlers: beams that sweep back, out and then forward, with a flat shovel over the nose on one side only."""
    a = Clay()
    with a.turn((0, .03, .055), k=f):
        for s in (1, -1):
            a.limb([(s * .034, .0, -.02, .023), (s * .052, -.05, .070, .019), (s * .098, -.155, .140, .0165), (s * .170, -.285, .190, .015), (s * .232, -.410, .265, .0145), (s * .252, -.485, .365, .023, .011), (s * .235, -.500, .460, .030, .009), (s * .200, -.455, .560, .008)], .01, bend=3)
            a.limb([(s * .045, -.015, .05, .015), (s * .088, .045, .145, .012), (s * .110, .085, .215, .018, .008), (s * .102, .075, .310, .005)], .02, bend=2).limb([(s * .110, .085, .215, .011), (s * .138, .160, .255, .004)], .012)
            a.limb([(s * .195, -.335, .215, .012), (s * .225, -.420, .160, .004)], .02).limb([(s * .250, -.480, .360, .015), (s * .275, -.605, .375, .004)], .02).limb([(s * .240, -.500, .445, .015), (s * .250, -.610, .500, .004)], .02).limb([(s * .225, -.495, .490, .014), (s * .225, -.555, .600, .004)], .02).limb([(s * .245, -.490, .400, .012), (s * .215, -.375, .455, .004)], .015)
        a.limb([(-.036, .012, .02, .015), (-.030, .085, .065, .014, .010), (-.022, .165, .085, .036, .008)], .015, bend=2).limb([(.036, .012, .02, .013), (.042, .085, .075, .004)], .015)
        for y, z in ((.238, .124), (.236, .080), (.208, .038)): a.limb([(-.022, .165, .085, .013, .007), (-.018, y, z, .004)], .012)
    flesh(k, a, *a.mesh(960, .006), horn, [(tip, lambda P: (.36 - np.linalg.norm(P - [0, .03, .055], axis=1) / f) * f, .40 * f)], m='wood', gloss=.3)

def ear(long, wide, col, inner, thick=.42, dig=1., faces=170, point=0.):
    """A furry leaf that points up and opens toward +y. point: 0 for a round tip, 1 for a sharp triangle."""
    f = lambda a, b: a + (b - a) * point; e = Clay().limb([(0, 0, -.01, wide * f(.55, .95), wide * .5), (0, 0, long * .42, wide * f(1, .74), wide * thick), (0, -.004, long * .78, wide * f(.62, .34), wide * thick * .62), (0, -.006, long, wide * .12, wide * .10)], 0, side=(0, 1, 0)).egg((0, wide * .55, long * .44), (wide * f(.68, .60), wide * .55 * dig, long * .42), melt=.004, dig=True)
    flesh(k, e, *e.mesh(faces, long * .055), col, [(inner, near((0, wide * .55, long * .44), (wide * f(.76, .68), wide * .64, long * .47)), 0)])



# ---------- fox, husky, cat ----------
def sitting(c, trunk, chest, fore, paw, haunch, shin, toes, tail=None):
    """A dog, fox or cat that sits on its tail end: the parts that all of them share."""
    c.limb(trunk, 0, bend=2).limb(chest, .4 * trunk[0][3], bend=2); r = paw[1][0]
    c.egg(*haunch, melt=r * 1.6, both=True).limb(shin, r, both=True).egg(*toes, melt=r * .5, both=True).limb(fore, r * 1.5, both=True).egg(*paw, melt=r * .5, both=True)
    for x in (.34, -.34): c.limb([(paw[0][0] + r * x, paw[0][1] + paw[1][1] * .7, paw[0][2] + paw[1][2] * .9, r * .10), (paw[0][0] + r * x, paw[0][1] + paw[1][1] * 1.3, paw[0][2] * .5, r * .10)], r * .25, both=True, dig=True)       # toes
    if tail: c.limb(tail, trunk[0][3] * .2, bend=3)
    return c

def beads(at, r, col=EYE, tilt=0, k_=(1, .7, 1)):
    for s in (1, -1): k.ball(r, (s * at[0], at[1], at[2]), (0, s * tilt, s * 24), k_, col, n=2, gloss=.95)

def fox(name, at):
    """Sitting upright, tail around the feet, looking a little aside."""
    red, dark, white, black, P0, turn = '#9d4523', '#74331d', '#efe6d8', '#2a2321', np.array((0, .055, .486)), (-6, 0, -16); see = seen_from(P0, turn); neck = P0 + [0, -.022, -.036]
    c = sitting(Clay(floor=0), [(0, -.115, .085, .080, .078), (0, -.075, .180, .084, .073), (0, -.015, .285, .076, .064), (0, .028, .370, .056, .049), (0, .045, .440, .044, .040)], [(0, .050, .385, .042, .040), (0, .080, .305, .050, .046), (0, .080, .215, .020, .018)],
                [(.040, .040, .25, .034, .028), (.036, .070, .145, .0205), (.034, .076, .060, .0165), (.034, .080, .022, .017)], ((.034, .098, .014), (.019, .030, .016)), ((.064, -.060, .095), (.037, .088, .078), (20, 0, 0)), [(.072, -.035, .022, .020), (.066, .045, .016, .015)], ((.064, .058, .013), (.019, .028, .014)))
    with c.turn(P0, turn):
        c.egg((0, 0, 0), (.045, .050, .039), melt=.03).egg((.032, .006, -.014), (.030, .032, .025), (0, 0, -20), .02, both=True).limb([(0, .030, -.009, .029, .026), (0, .072, -.019, .0165, .0145), (0, .106, -.024, .0095, .0095)], .02)
        c.egg((.023, .050, .008), (.010, .012, .008), melt=.010, both=True, dig=True)
    V, T = c.mesh(1900, .006); V, head, T = take(V, T, lambda P: neck[2] - P[:, 2] + (P[:, 1] - neck[1]) * -.35, c)
    socks = lambda P: np.where(P[:, 1] > .035, P[:, 2] - .165 + .25 * np.abs(np.abs(P[:, 0]) - .036), 1)
    bib = lambda P: np.maximum(near((0, .11, .315), (.050, .075, .145))(P), .15 - P[:, 2])
    with k.node(name + '_body', at): flesh(k, c, V, T, red, [(dark, lambda P: P[:, 1] + .115 + .2 * np.abs(P[:, 0]), .07), (white, bib, 0), (black, socks, 0)]); k.ball(1, neck, k=(.036, .038, .036), col=red, n=2)
    mask = lambda P: (lambda q: np.maximum(q[:, 2] + .0125 + .10 * (q[:, 1] - .03) - .28 * np.maximum(.012 - q[:, 1], 0), .0 - q[:, 1] - .016))(see(P))
    with k.node(name + '_head', tuple(neck), parent=name + '_body'):
        flesh(k, c, V, head, red, [(white, mask, 0), (white, lambda P: near((0, .11, .315), (.050, .075, .145))(P) + .004, 0)], at=neck)
        with k.at(*(P0 - neck), rz=turn[2], rx=turn[0]): beads((.0235, .0425, .0075), .0068); k.ball(.0088, (0, .1125, -.0205), k=(1.05, .9, .85), col=black, n=2, gloss=.6)
    for s, n in ((-1, 'l'), (1, 'r')):
        with k.node(f'{name}_ear_{n}', tuple(P0 + turned(turn, (s * .030, -.008, .028)) - neck), parent=name + '_head'), k.at(rx=turn[0], rz=turn[2]):
            with k.at(rx=6, ry=s * 15, rz=-s * 14): ear(.076, .028, black, white, faces=120, point=.9)
    root = np.array((0, -.150, .055))
    with k.node(name + '_tail', tuple(root), parent=name + '_body'): brush(root, [(0, -.150, .050, .026), (.070, -.205, .052, .043), (.155, -.150, .056, .055), (.185, -.040, .055, .053), (.165, .055, .045, .038), (.125, .118, .034, .007)], red, white, lambda P: .035 - P[:, 1])

def brush(root, chain, col, tip, g, faces=420, step=.007, dark=None):
    """A bushy tail with a tip of another color."""
    t = Clay(floor=0).limb(chain, 0, bend=4); flesh(k, t, *t.mesh(faces, step), col, ([(dark, lambda P: .075 - P[:, 2], .04)] if dark else []) + [(tip, g, 0)], at=root)

def curl(name, at):
    """The fox asleep, rolled up, nose under the tail."""
    red, dark, white, black = '#9d4523', '#74331d', '#efe6d8', '#2a2321'; c = Clay(floor=0); ring = lambda a, r, z, *w: (r * math.cos(math.radians(a)), r * math.sin(math.radians(a)), z, *w)
    c.limb([ring(150, .120, .075, .066), ring(195, .130, .085, .086, .080), ring(245, .132, .088, .092, .084), ring(300, .128, .088, .090, .082), ring(350, .120, .086, .078, .070), ring(25, .118, .100, .056, .052), ring(54, .124, .118, .042, .040)], 0, bend=3).egg((0, 0, .03), (.10, .10, .035), melt=.05).egg(ring(170, .115, .070), (.075, .085, .066), melt=.03)
    P0, turn = np.array(ring(64, .126, .130)), (-10, -18, 70); see = seen_from(P0, turn)
    with c.turn(P0, turn): c.egg((0, 0, 0), (.045, .050, .038), melt=.03).egg((.030, .006, -.012), (.029, .032, .024), melt=.02, both=True).limb([(0, .030, -.009, .029, .026), (0, .072, -.019, .0165, .0145), (0, .104, -.024, .0095, .0095)], .02)
    V, T = c.mesh(1300, .007); t = Clay(floor=0).limb([ring(168, .150, .045, .030), ring(145, .178, .046, .044), ring(118, .176, .048, .050), ring(90, .168, .048, .050), ring(62, .172, .044, .044), ring(38, .186, .034, .010)], 0, bend=4)
    mask = lambda P: (lambda q: np.maximum(np.maximum(q[:, 2] + .0125 + .10 * (q[:, 1] - .03), -.016 - q[:, 1]), np.linalg.norm(q, axis=1) - .13))(see(P))
    with k.node(name + '_body', at):
        flesh(k, c, V, T, red, [(dark, lambda P: .150 - P[:, 2], .05), (white, mask, 0)]); flesh(k, t, *t.mesh(520, .007), red, [(white, lambda P: .070 - P[:, 0], 0)])
        with k.at(*P0, rx=turn[0], ry=turn[1], rz=turn[2]):
            for s in (1, -1): k.tube([(s * .017, .050, .006), (s * .026, .044, .003), (s * .034, .033, .005)], .0024, col=black, n=4)
            k.ball(.0088, (0, .111, -.0205), col=black, n=1, gloss=.6)
    for s, n in ((-1, 'l'), (1, 'r')):
        with k.node(f'{name}_ear_{n}', tuple(P0 + turned(turn, (s * .030, -.008, .026))), parent=name + '_body'), k.at(rx=turn[0], ry=turn[1], rz=turn[2]):
            with k.at(rx=24, ry=s * 22, rz=-s * 14): ear(.060, .025, black, white, faces=110, point=.75)

def husky(name, at):
    coat, dark, white, black, P0, turn = '#55545a', '#302f35', '#ece8e0', '#201d1e', np.array((0, .085, .745)), (-6, 0, 18); see = seen_from(P0, turn); neck = P0 + [0, -.045, -.070]
    c = sitting(Clay(floor=0), [(0, -.170, .135, .130, .128), (0, -.120, .285, .138, .126), (0, -.030, .445, .134, .122), (0, .035, .580, .118, .112), (0, .055, .680, .098, .100)], [(0, .080, .625, .086, .092), (0, .120, .500, .092, .090), (0, .125, .350, .040, .040)],
                [(.074, .065, .40, .060, .048), (.068, .100, .24, .040), (.066, .110, .10, .034), (.066, .116, .035, .034)], ((.066, .142, .026), (.038, .050, .029)), ((.112, -.080, .155), (.064, .138, .128), (20, 0, 0)), [(.122, -.050, .036, .036), (.112, .070, .028, .028)], ((.110, .094, .024), (.036, .046, .027)))
    with c.turn(P0, turn):
        c.egg((0, 0, 0), (.086, .084, .072), melt=.05).egg((.052, .000, -.034), (.052, .054, .054), melt=.035, both=True).limb([(0, .055, -.018, .058, .052), (0, .110, -.030, .042, .040), (0, .148, -.034, .035, .035)], .028).limb([(0, .05, -.056, .028, .026), (0, .128, -.060, .019, .021)], .015)
        c.egg((.037, .080, .012), (.017, .018, .012), melt=.016, both=True, dig=True).egg((0, .070, .036), (.010, .030, .016), melt=.03, dig=True)
    V, T = c.mesh(2300, .010); V, head, T = take(V, T, lambda P: neck[2] - P[:, 2] - (P[:, 1] - neck[1]) * .35, c); x = lambda P: np.abs(P[:, 0])
    front = lambda P: np.maximum(np.maximum(.060 + .30 * x(P) + 9 * np.maximum(x(P) - .062, 0) ** 1.5 - P[:, 1], .10 - P[:, 1] + np.maximum(.36 - P[:, 2], 0) * -1), -9); feet = lambda P: P[:, 2] - np.where((P[:, 1] > .045) & (x(P) < .108), .30, .045)
    with k.node(name + '_body', at): flesh(k, c, V, T, coat, [(dark, lambda P: P[:, 1] + .10 + .5 * x(P), .12), (white, front, 0), (white, feet, 0)]); k.ball(1, neck, k=(.088, .084, .078), col=coat, n=2)
    def mask(P):                                                                    # white muzzle, cheeks and brows; dark forehead that runs down between the eyes
        q = see(P); u = np.abs(q[:, 0]); low = q[:, 2] - .004 + .020 * np.clip((q[:, 1] - .09) / .05, 0, 1) + 1.5 * np.maximum(.013 - u, 0) * (q[:, 1] < .125) + .9 * np.maximum(u - .058, 0); return np.minimum(np.maximum(low, .010 + .3 * np.maximum(-q[:, 2] - .05, 0) - q[:, 1]), near((.034, .070, .034), (.014, .022, .0095))(np.stack([u, q[:, 1], q[:, 2]], 1)))
    with k.node(name + '_head', tuple(neck), parent=name + '_body'):
        flesh(k, c, V, head, coat, [(dark, lambda P: .035 - see(P)[:, 2] - .3 * see(P)[:, 1], .05), (white, mask, 0), (white, lambda P: np.maximum(front(P), P[:, 2] - P0[2] + .080), 0)], at=neck)
        with k.at(*(P0 - neck), rx=turn[0], rz=turn[2]): beads((.0375, .0695, .0120), .0112, '#23384a'); k.ball(.0170, (0, .172, -.022), k=(1.15, .8, .85), col=black, n=2, gloss=.6)
    for s, n in ((-1, 'l'), (1, 'r')):
        with k.node(f'{name}_ear_{n}', tuple(P0 + turned(turn, (s * .052, -.014, .050)) - neck), parent=name + '_head'), k.at(rx=turn[0], rz=turn[2]):
            with k.at(rx=5, ry=s * 13, rz=-s * 12): ear(.088, .040, dark, white, faces=120, point=.9)
    root = np.array((0, -.235, .070))
    with k.node(name + '_tail', tuple(root), parent=name + '_body'): brush(root, [(0, -.235, .070, .046), (.115, -.310, .072, .064), (.232, -.250, .078, .074), (.276, -.120, .070, .062), (.262, -.005, .054, .016)], coat, white, lambda P: P[:, 2] - .052, step=.009)

CAT = dict(coat='#3a383d', white='#efeae1', eye='#c9b04e')
def cat_head(c, at, turn):
    with c.turn(at, turn):
        c.egg((0, 0, 0), (.041, .039, .035), melt=.022).egg((.018, .018, -.012), (.022, .020, .018), melt=.012, both=True).egg((.008, .036, -.0125), (.0125, .0115, .0095), melt=.006, both=True).egg((0, .030, -.022), (.012, .012, .009), melt=.006).egg((0, .037, -.002), (.007, .012, .008), melt=.008)
        c.egg((.0175, .040, .0075), (.009, .009, .0065), melt=.006, both=True, dig=True)

def cat_face(name, c, V, T, P0, turn, neck, extra=()):
    """The head as its own node, with eyes, nose and ears."""
    see = seen_from(P0, turn); C = CAT; mask = lambda P: (lambda q: np.maximum(q[:, 2] + .0035 - .9 * np.maximum(.0065 - np.abs(q[:, 0]), 0) + .75 * np.maximum(np.abs(q[:, 0]) - .012, 0), .020 - q[:, 1]))(see(P))
    with k.node(name + '_head', tuple(neck), parent=name + '_body'):
        flesh(k, c, V, T, C['coat'], [(C['white'], mask, 0), *extra], at=neck)
        with k.at(*(P0 - neck), rx=turn[0], ry=turn[1], rz=turn[2]):
            for s in (1, -1): k.ball(.0066, (s * .0170, .0335, .0075), (0, 0, s * 26), (1.05, .6, .92), C['eye'], n=2, gloss=.95); k.ball(.0042, (s * .0180, .0366, .0075), (0, 0, s * 26), (.42, .5, 1.25), EYE, n=1, gloss=.95)
            k.ball(.0042, (0, .0478, -.0070), k=(1.15, .7, .8), col='#b98078', n=1)
    for s, n in ((-1, 'l'), (1, 'r')):
        with k.node(f'{name}_ear_{n}', tuple(P0 + turned(turn, (s * .0235, -.004, .0245)) - neck), parent=name + '_head'), k.at(rx=turn[0], ry=turn[1], rz=turn[2]):
            with k.at(rx=8, ry=s * 17, rz=-s * 16): ear(.041, .0205, C['coat'], '#c79a90', faces=100, point=.9)

def cat(name, at):
    """Sitting, for walls, steps and window sills."""
    C, P0, turn = CAT, np.array((0, .036, .340)), (-5, 0, 14); neck = P0 + [0, -.010, -.030]
    c = sitting(Clay(floor=0), [(0, -.075, .065, .062, .066), (0, -.055, .130, .064, .060), (0, -.015, .200, .057, .051), (0, .016, .262, .042, .039), (0, .028, .312, .033, .031)], [(0, .030, .245, .033, .031), (0, .043, .185, .030, .030)],
                [(.028, .022, .170, .024, .020), (.0245, .042, .095, .0155), (.0225, .047, .040, .0130), (.0225, .050, .016, .0135)], ((.0225, .060, .0105), (.0145, .020, .0115)), ((.049, -.040, .070), (.031, .064, .060), (18, 0, 0)), [(.052, -.010, .016, .015), (.046, .035, .012, .012)], ((.045, .045, .010), (.0145, .019, .011)))
    cat_head(c, P0, turn); V, T = c.mesh(1500, .0045); V, head, T = take(V, T, lambda P: neck[2] - P[:, 2], c); bib = lambda P: np.minimum(near((0, .075, .215), (.032, .052, .080))(P), np.where(P[:, 1] > .030, P[:, 2] - .040, 1))
    with k.node(name + '_body', at): flesh(k, c, V, T, C['coat'], [(C['white'], bib, 0)]); k.ball(.031, neck, col=C['coat'], n=2)
    cat_face(name, c, V, head, P0, turn, neck); root = np.array((0, -.120, .030))
    with k.node(name + '_tail', tuple(root), parent=name + '_body'): brush(root, [(0, -.115, .032, .019), (.060, -.147, .022, .018), (.120, -.102, .019, .0175), (.131, -.025, .018, .017), (.108, .040, .017, .016), (.072, .074, .016, .011)], C['coat'], C['white'], lambda P: .050 - P[:, 1], 260, .0045)

def walk(name, at):
    """The same cat on its way, tail up."""
    C, P0, turn = CAT, np.array((0, .222, .288)), (-6, 0, 0); neck = P0 + [0, -.026, -.020]; c = Clay(floor=0)
    c.limb([(0, -.140, .206, .047, .040), (0, -.050, .197, .050, .046), (0, .045, .199, .051, .044), (0, .110, .212, .045, .036), (0, .160, .238, .035, .030), (0, .200, .270, .029, .027)], 0, bend=2).egg((.022, .095, .238), (.014, .035, .020), melt=.02, both=True).egg((.026, -.125, .205), (.022, .042, .044), melt=.025, both=True)
    fore = lambda s, d, up=0: [(s * .028, .108, .185, .026, .018), (s * .030, .090 + d * .2, .130, .0175), (s * .027, .100 + d * .75, .060 + up, .0130), (s * .025, .098 + d, .020 + up, .0125)]; hind = lambda s, d, up=0: [(s * .030, -.130, .180, .040, .020), (s * .034, -.098 + d * .35, .125, .024, .017), (s * .030, -.168 + d * .8, .075 + up, .0135), (s * .027, -.150 + d, .020 + up, .0125)]
    L = dict(fl=fore(-1, .065), fr=fore(1, -.050, .012), bl=hind(-1, -.050), br=hind(1, .060)); joint = {}
    for n, p in L.items(): c.limb(p, .02).egg((p[-1][0], p[-1][1] + .011, p[-1][2] - .0095), (.0145, .021, .0115), melt=.006); joint[n] = np.array(p[1][:3]) + [0, 0, .004]
    cat_head(c, P0, turn); V, T = c.mesh(1900, .0045); pieces = {}
    for n, j in joint.items(): V, pieces[n], T = take(V, T, lambda P, j=j: np.maximum(np.maximum(P[:, 2] - j[2], np.abs(P[:, 0] - j[0]) - .028), np.abs(P[:, 1] - j[1]) - .11), c)
    V, head, T = take(V, T, lambda P: (neck - P) @ np.array((0, .6, .8)), c); bib = near((0, .175, .195), (.028, .055, .042))
    with k.node(name + '_body', at): flesh(k, c, V, T, C['coat'], [(C['white'], bib, 0)]); k.ball(.026, neck, col=C['coat'], n=2)
    for n, j in joint.items():
        with k.node(f'{name}_leg_{n}', tuple(j), parent=name + '_body'): flesh(k, c, V, pieces[n], C['coat'], [(C['white'], lambda P: P[:, 2] - .040, 0)], at=j); k.ball(.0155, (0, 0, .002), k=(.9, 1, 1.3), col=C['coat'], n=1)
    cat_face(name, c, V, head, P0, turn, neck, [(C['white'], bib, 0)]); root = np.array((0, -.182, .222))
    with k.node(name + '_tail', tuple(root), parent=name + '_body'): brush(root, [(0, -.175, .215, .0165), (0, -.228, .255, .0150), (0, -.258, .325, .0145), (0, -.244, .400, .0140), (0, -.200, .440, .0100)], C['coat'], C['white'], lambda P: .418 - P[:, 2], 240, .0045)


# ---------- birds ----------
def legs(points, r, col, toes, web=0):
    """Thin legs and spread toes, the same on both sides."""
    for s in (1, -1):
        P = [(s * x, y, z) for x, y, z in points]; k.tube(P, r, col=col, n=5, round=False); x, y, z = P[-1]
        for a in (-28, 0, 28, 180): t = math.radians(a); L = toes * (.6 if a == 180 else 1); k.tube([(x, y, r * 1.2), (x + math.sin(t) * L, y + math.cos(t) * L, r * .8)], r * .85, col=col, n=4)
        if web: k.mesh([(x, y, r)] + [(x + math.sin(math.radians(a)) * toes * .95, y + math.cos(math.radians(a)) * toes * .95, r * .6) for a in (-28, 0, 28)], [(0, 1, 2), (0, 2, 3)], col=col, mods=[thicken(.003)])

def hen(name, at):
    body, neck_, tail_, red, gold = '#84472a', '#b3742f', '#2c2a30', '#b0302a', '#cf943c'; neck = np.array((0, .078, .240)); c = Clay()
    c.limb([(0, -.085, .205, .056, .046), (0, 0, .182, .083, .075), (0, .062, .192, .069, .063)], 0, bend=2).egg((0, .058, .172), (.060, .060, .068), melt=.03).egg((.066, -.018, .192), (.018, .082, .050), (12, 0, 5), .012, both=True).limb([(.026, 0, .13, .034), (.028, .008, .092, .014)], .03, both=True)
    c.limb([(0, .070, .225, .052, .046), (0, .100, .285, .034, .030), (0, .112, .325, .024, .022)], .03, bend=2).egg((0, .118, .346), (.021, .027, .022), melt=.012)
    V, T = c.mesh(1000, .006); V, head, T = take(V, T, lambda P: (neck - P) @ np.array((0, .35, .94)), c); t = Clay()
    for i, (y, z, r) in enumerate(((-.205, .300, .018), (-.185, .345, .020), (-.150, .372, .019), (-.112, .372, .016))):
        for s in (1, -1): t.limb([(s * .010, -.080, .215, .030, .016), (s * (.020 - .003 * i), (y - .09) / 2 - .02, (z + .22) / 2 + .02, r * 1.3, .008), (s * .016, y, z, r * .5, .004)], .006, bend=2)
    with k.node(name + '_body', at):
        flesh(k, c, V, T, body, [('#6b3520', near((.066, -.040, .190), (.040, .090, .046), lambda P: np.abs(P) * [1, 0, 0] + P * [0, 1, 1]), .03), (neck_, lambda P: .055 - P[:, 1] + .8 * (.215 - P[:, 2]), .05)]); flesh(k, t, *t.mesh(420, .006), tail_, gloss=.4); k.ball(.036, neck, col=neck_, n=2)
        legs([(.028, .008, .10), (.028, .016, .055), (.028, .010, .006)], .0052, gold, .040)
    with k.node(name + '_head', tuple(neck), parent=name + '_body'):
        flesh(k, c, V, head, neck_, [(red, near((0, .134, .346), (.030, .017, .016)), 0)], at=neck); w = Clay()
        for y, z, r in ((.142, .374, .0050), (.130, .386, .0060), (.114, .390, .0062), (.098, .382, .0055)): w.limb([(0, y * .75 + .030, .362, .010, .0045), (0, y, z, r, .0028)], .004)
        w.egg((.007, .134, .322), (.005, .008, .013), melt=.002, both=True); flesh(k, w, *w.mesh(300, .0035), red, at=neck); b = Clay().limb([(0, .136, .345, .0095, .0080), (0, .152, .342, .0065, .0050), (0, .164, .336, .0015)], 0); flesh(k, b, *b.mesh(60, .003), gold, at=neck)
        for s in (1, -1): k.ball(.0042, (s * .0195, .1265 - neck[1], .3525 - neck[2]), col=EYE, n=1, gloss=.95)

GULL = dict(white='#f3f0ea', grey='#8d99a6', black='#26262b', beak='#dda32c', red='#c0392b', leg='#cf8f86')
def feather(span, lead, chord, z, thick, paint, back=0):
    """A wing part: a thin sheet along +x. lead, chord, z: front edge, width and height at even steps along the span. paint(u, v): color at u along the span and v from front to back."""
    n, m = len(lead), 5; V, F = [], []; X = [span * i / (n - 1) for i in range(n)]; X[0], X[-1] = -.035, span + .012        # the parts overlap at the joints
    for i in range(n):
        for side in (1, -1):
            for j in range(m): v = j / (m - 1); V.append((X[i], lead[i] - chord[i] * v, z[i] + side * thick * (1 - i / (n - 1) * .75) * (math.sin(math.pi * min(1, v * 1.5 + .12)) if v < .6 else (1 - v) * 1.6) + chord[i] * .10 * math.sin(math.pi * v)))
    g = lambda i, side, j: (i * 2 + side) * m + j
    for i in range(n - 1):
        for j in range(m - 1): F += [(g(i, 0, j), g(i + 1, 0, j), g(i + 1, 0, j + 1), g(i, 0, j + 1)), (g(i, 1, j), g(i, 1, j + 1), g(i + 1, 1, j + 1), g(i + 1, 1, j))]
        F += [(g(i, 0, 0), g(i, 1, 0), g(i + 1, 1, 0), g(i + 1, 0, 0)), (g(i, 0, m - 1), g(i + 1, 0, m - 1), g(i + 1, 1, m - 1), g(i, 1, m - 1))]
    F += [tuple(g(e, 0, j) for j in range(m)) + tuple(g(e, 1, j) for j in reversed(range(m))) for e in (0, n - 1)]
    def color(P, C):
        q = P.reshape(-1, 3, 3).mean(1); u = np.clip(np.abs(q[:, 0]) / span, 0, 1); le, ch = np.interp(u, np.linspace(0, 1, n), lead), np.interp(u, np.linspace(0, 1, n), chord); v = np.clip((le - q[:, 1]) / ch, 0, 1); up = np.cross(P.reshape(-1, 3, 3)[:, 1] - P.reshape(-1, 3, 3)[:, 0], P.reshape(-1, 3, 3)[:, 2] - P.reshape(-1, 3, 3)[:, 0])[:, 2] > 0; return np.repeat(np.array([lin(paint(a, b, c)) for a, b, c in zip(u, v, up)]), 3, 0)
    k.mesh(V, F, mods=[subdivide(1, False)], smooth=80, grad=color, gloss=.15)

def gull_head(c, y, z): c.egg((0, y, z), (.034, .042, .034), melt=.025)
def gull_face(at, y, z):
    b = Clay().limb([(0, y + .030, z - .006, .0115, .0095), (0, y + .068, z - .013, .0085, .0065), (0, y + .084, z - .022, .0030)], 0); flesh(k, b, *b.mesh(110, .004), GULL['beak'], [(GULL['red'], near((0, y + .064, z - .022), (.012, .008, .006)), 0)], at=at)
    for s in (1, -1): k.ball(.0052, (s * .0315 - at[0], y + .014 - at[1], z + .008 - at[2]), col=EYE, n=1, gloss=.95)

def gull(name, at):
    """In the air. Its origin is the middle of the body; the wings bend at the shoulder and at the wrist."""
    G = GULL; c = Clay().limb([(0, -.200, .004, .020, .024), (0, -.100, .004, .054, .052), (0, .020, .000, .072, .066), (0, .120, .012, .053, .049), (0, .185, .024, .038, .034)], 0, bend=2); gull_head(c, .222, .030)
    c.limb([(0, -.150, .006, .034, .016), (0, -.230, .004, .048, .008), (0, -.290, .002, .056, .004)], .02, side=(0, 0, 1)); V, T = c.mesh(900, .008)
    with k.node(name + '_body', at): flesh(k, c, V, T, G['white'], [(G['grey'], lambda P: np.maximum(.030 - P[:, 2] + .35 * np.abs(P[:, 0]), np.abs(P[:, 1] - .01) - .115), 0)]); gull_face((0, 0, 0), .222, .030)
    top = lambda u, v, up: G['white'] if not up or v > .80 else G['grey']; tip = lambda u, v, up: (G['white'] if .84 < u < .93 else G['black']) if u > .52 + .22 * v else top(u, v, up)
    for s, n in ((-1, 'l'), (1, 'r')):
        with k.node(f'{name}_wing_{n}', (s * .046, .040, .034), parent=name + '_body'), k.at(rz=0 if s > 0 else 180), k.at(rx=0): wing_part(s, .30, [.050, .085, .105, .100], [.150, .165, .160, .150], [0, .020, .036, .040], .012, top)
        with k.node(f'{name}_tip_{n}', (s * .30, .0, .040), parent=f'{name}_wing_{n}'), k.at(rz=0 if s > 0 else 180): wing_part(s, .40, [.100, .080, .010, -.090, -.185], [.150, .135, .105, .070, .018], [0, -.004, -.014, -.030, -.050], .009, tip)

def wing_part(s, span, lead, chord, z, thick, paint):
    """The left wing is the right one turned half around, with its front edge swapped."""
    if s > 0: feather(span, lead, chord, z, thick, paint)
    else: feather(span, [c - l for l, c in zip(lead, chord)], chord, z, thick, lambda u, v, up: paint(u, 1 - v, up))

def perch(name, at):
    """The gull on its feet, wings folded."""
    G = GULL; neck = np.array((0, .122, .290)); c = Clay().limb([(0, -.150, .172, .024, .022), (0, -.070, .190, .058, .053), (0, .030, .208, .074, .067), (0, .098, .248, .056, .050), (0, .124, .305, .037, .034)], 0, bend=2).limb([(.030, .01, .15, .030), (.030, .012, .105, .010)], .03, both=True); gull_head(c, .142, .336)
    c.limb([(0, -.130, .172, .030, .014), (0, -.215, .152, .032, .006)], .02, side=(0, .2, 1)); V, T = c.mesh(1000, .007); V, head, T = take(V, T, lambda P: (neck - P) @ np.array((0, .3, .95)), c)
    w = Clay().limb([(.050, .066, .222, .046, .016), (.060, -.020, .212, .050, .017), (.046, -.110, .188, .034, .012), (.022, -.200, .166, .016, .008), (.012, -.275, .152, .005, .004)], 0, side=(1, .15, .25), both=True, bend=2)
    with k.node(name + '_body', at): flesh(k, c, V, T, G['white']); flesh(k, w, *w.mesh(520, .006), G['grey'], [(G['white'], lambda P: P[:, 1] + .128, 0), (G['black'], lambda P: P[:, 1] + .148, 0), (G['white'], band(lambda P: P[:, 1] + .222, .007), 0)]); k.ball(.033, neck, col=G['white'], n=2); legs([(.030, .012, .13), (.031, .020, .065), (.031, .014, .006)], .0052, G['leg'], .046, web=1)
    with k.node(name + '_head', tuple(neck), parent=name + '_body'): flesh(k, c, V, head, G['white'], at=neck); gull_face(neck, .142, .336)

def bird(name, at):
    """A bullfinch, the red bird of the Finnish winter."""
    red, black, grey, white = '#b5483a', '#232228', '#8791a0', '#eeebe4'; c = Clay().limb([(0, -.045, .046, .021, .019), (0, -.008, .056, .038, .036), (0, .020, .068, .039, .037), (0, .030, .092, .030, .030)], 0, bend=2).egg((0, .034, .104), (.027, .029, .026), melt=.015).limb([(0, -.050, .044, .013, .010), (0, -.085, .034, .013, .006), (0, -.118, .026, .012, .003)], .01, side=(0, .2, 1))
    V, T = c.mesh(620, .0045); q = lambda P: np.abs(P[:, 0])
    with k.node(name + '_body', at):
        flesh(k, c, V, T, red, [(grey, lambda P: np.maximum(np.interp(P[:, 1], [-.08, -.04, 0, .02, .034], [.030, .052, .070, .082, .110]) + .25 * q(P) - P[:, 2], P[:, 1] - .030), 0), (white, lambda P: np.maximum(P[:, 1] + .032, P[:, 2] - .044), 0), (black, lambda P: P[:, 1] + .068, 0), (black, lambda P: np.minimum(.108 + .32 * np.maximum(.040 - P[:, 1], -.02) - P[:, 2], near((0, .064, .098), (.017, .016, .014))(P)), 0)])
        b = Clay().limb([(0, .056, .099, .0085, .0085), (0, .071, .095, .0020)], 0); flesh(k, b, *b.mesh(50, .003), black)
        for s in (1, -1): k.ball(.0036, (s * .0225, .0505, .1065), col='#0c0a0a', n=1, gloss=.95)
        legs([(.012, .004, .026), (.013, .010, .003)], .0022, black, .014)
    for s, n in ((-1, 'l'), (1, 'r')):
        root = np.array((s * .031, .022, .076)); w = Clay().limb([(s * .033, .018, .072, .017, .006), (s * .037, -.012, .062, .019, .006), (s * .026, -.045, .050, .012, .004), (s * .014, -.082, .038, .004, .0025)], 0, side=(1, 0, 0), bend=2)
        with k.node(f'{name}_wing_{n}', tuple(root), parent=name + '_body'): flesh(k, w, *w.mesh(150, .004), black, [(white, band(lambda P: P[:, 1] + .002 + .5 * (P[:, 2] - .06), .0042), 0)], at=root)


# ---------- the valley in spring ----------
def sheep(name, at):
    """A thick fleece on thin dark legs. The neck belongs to the head: turned down by 72 degrees, it grazes. It has no joints in its legs, because it hops."""
    wool, face, inner = '#efe5d2', '#3b322e', '#7d6357'; P0, turn = np.array((0, .600, .790)), (-10, 0, 12); neck = np.array((0, .300, .560)); c = Clay().limb([(0, -.340, .575, .185, .175), (0, -.030, .580, .215, .205), (0, .260, .590, .180, .165)], 0, bend=2)
    for i in range(40):                                                             # curls, evenly spread over the back and the flanks
        y, a = -.50 + .94 * (i + .5) / 40, i * 2.39996; r = .205 * math.sqrt(max(1 - ((y + .03) / .60) ** 2, .1)); c.egg((r * .95 * math.cos(a), y, .582 + r * math.sin(a)), .088 + .016 * math.sin(i * 1.7), melt=.022)
    with k.node(name + '_body', at):
        flesh(k, c, *c.mesh(1000, .016), wool, gloss=0)
        for x, y in ((-.105, .235), (.105, .235), (-.110, -.300), (.110, -.300)): k.cyl(.034, .42, (x, y, 0), col=face, r2=.046, n=7, b=0); k.cyl(.043, .06, (x, y + .012, 0), col='#1f1a19', n=7, b=0)
    n = Clay().limb([(*neck, .150, .135), (0, .430, .670, .125, .110), (0, .530, .755, .100, .092)], 0, bend=2)
    for i in range(12): t, a = (i + .5) / 12, i * 2.39996; r = .125 - .040 * t; n.egg(neck + (P0 - neck) * (.10 + .74 * t) + np.array((math.cos(a), -math.sin(a) * .6, math.sin(a) * .8)) * r * .8, .058 - .010 * t, melt=.02)
    h = Clay()
    with n.turn(P0, turn): n.egg((0, -.010, .062), (.068, .062, .046), melt=.02)
    with h.turn(P0, turn): h.egg((0, .010, .004), (.066, .090, .068)).limb([(0, .050, -.012, .056, .050), (0, .130, -.034, .046, .038), (0, .178, -.044, .038, .036)], .02).limb([(.050, -.010, .028, .024, .012), (.125, -.030, .016, .034, .011), (.188, -.040, -.022, .014, .006)], .012, side=(0, .3, 1), both=True)
    with k.node(name + '_head', tuple(neck), parent=name + '_body'):
        flesh(k, n, *n.mesh(420, .014), wool, at=neck, gloss=0); flesh(k, h, *h.mesh(420, .010), face, [(inner, near((0, .196, -.046), (.026, .022, .020), seen_from(P0, turn)), .015)], at=neck)
        with k.at(*(P0 - neck), rx=turn[0], rz=turn[2]): beads((.0580, .046, .018), .0110)

def duck(name, at, drake=False):
    """Swimming, z = 0 is the water. All in one piece: to eat it tips over as a whole, head down and tail up. A little larger than life, because it is always far away."""
    body, breast, head, bill = ('#c3bcae', '#6d3b27', '#1f5e46', '#dcae3c') if drake else ('#8d6844', '#a88257', '#7d5a3a', '#c98338')
    c = Clay().limb([(0, -.200, .066, .050, .062), (0, -.050, .052, .096, .112), (0, .115, .060, .092, .096)], 0, bend=2).limb([(0, -.190, .080, .038, .056), (0, -.300, .138, .012, .026)], .04).egg((.070, -.070, .100), (.052, .150, .052), (8, 0, 6), .015, both=True)
    n = Clay().limb([(0, .150, .110, .066, .060), (0, .172, .185, .044, .042), (0, .184, .245, .042, .040)], 0, bend=2).egg((0, .206, .272), (.049, .062, .050), melt=.02); b = Clay().limb([(0, .250, .266, .019, .028), (0, .325, .252, .009, .032)], 0)
    with k.node(name + '_body', at), k.at(k=1.25):
        flesh(k, c, *c.mesh(400, .014), body, [(breast, lambda P: .085 - P[:, 1], 0), ('#26242a' if drake else body, lambda P: P[:, 1] + .185, 0), ('white', lambda P: P[:, 1] + .245, 0)])
        flesh(k, n, *n.mesh(300, .010), head, [('white', lambda P: P[:, 2] - .176, 0), (breast, lambda P: P[:, 2] - .158, 0)] if drake else []); flesh(k, b, *b.mesh(60, .006), bill)
        for s in (1, -1): k.ball(.0090, (s * .0455, .222, .286), col=EYE, n=1, gloss=.95)


# ---------- seal ----------
def seal(name, at):
    """A ringed seal, as in Lake Saimaa, resting on a skerry. z = 0 is the water."""
    back, belly, ring_, P0, turn = '#47464a', '#b3ada2', '#a39d94', np.array((.02, .560, .385)), (10, 0, -24); neck = np.array((.005, .425, .270)); q = random.Random(4); c = Clay()
    c.limb([(-.02, -.600, .175, .026, .050), (-.01, -.450, .130, .074, .082), (0, -.200, .140, .142, .156), (0, .070, .170, .176, .190), (0, .280, .205, .152, .160), (.005, .425, .275, .110, .112), (.015, .520, .350, .086, .086)], 0, bend=3)
    c.limb([(.150, .230, .130, .050, .022), (.230, .150, .060, .052, .014), (.262, .070, .036, .024, .008)], .03, side=(.4, .2, 1), both=True)
    with c.turn(P0, turn): c.egg((0, 0, 0), (.070, .084, .064), melt=.04).egg((.021, .074, -.018), (.031, .030, .025), melt=.012, both=True).egg((0, .060, -.040), (.030, .030, .020), melt=.02).egg((.041, .054, .020), (.016, .014, .014), melt=.012, both=True, dig=True)
    for s in (1, -1): c.limb([(s * .02, -.590, .175, .036, .016), (s * .060, -.700, .225, .052, .012), (s * .095, -.790, .270, .046, .006)], .02, side=(0, .4, 1))
    V, T = c.mesh(1700, .012); spots = []
    for i in range(12): y = -.44 + .078 * i; a = math.radians((62 + 47 * i) % 150 + 15); r = float(np.interp(y, [-.45, 0, .45], [.09, .19, .12])); spots.append((np.array((r * math.cos(a), y, float(np.interp(y, [-.45, 0, .45], [.13, .165, .28])) + r * .95 * math.sin(a))), q.uniform(.034, .050)))
    pale = lambda P: np.min([np.linalg.norm((P - p) * [1, 1 / 1.3, 1], axis=1) - r for p, r in spots], 0); coat_ = [(belly, lambda P: P[:, 2] - np.interp(P[:, 1], [-.6, -.2, .2, .5], [.13, .085, .115, .27]), .07), (ring_, pale, 0)]; V, head, T = take(V, T, lambda P: (neck - P) @ np.array((0, .75, .66)), c); top = .40
    with k.node(name + '_rock', at):
        flat = Clay().stone((0, 0, 0), 1.2, (1, 1.2, .52), 13, 6, .05); z = np.linspace(0, 1, 200); lift = top - z[np.argmax(flat(np.stack([0 * z, 0 * z, z], 1)) > 0)] - .03                # its top is where the seal lies
        flat = Clay().stone((0, -.08, lift), 1.2, (1, 1.2, .52), 13, 6, .05); side = Clay().stone((.98, -.80, .02), .60, (1, .9, .8), seed=8).stone((-.92, .74, .02), .52, (1, 1.1, .85), seed=3); above = lambda V, T: T[V[T][:, :, 2].max(1) > -.06]
        for g, col, n in ((flat, '#6c7186', 150), (side, '#7d8296', 150)): V_, T_ = g.mesh(n, .08); flesh(k, g, V_, above(V_, T_), col, m='stone', gloss=0, crisp=True)
        s_ = Cap(side, .15, .30); flesh(k, s_, *s_.mesh(200, .06), 'snow', m='snow', gloss=0); k.lathe([(1.72, -.02), (1.60, .04), (1.0, .05)], (.02, -.02, 0), col='ice', n=18, m='ice', gloss=.6)
    with k.node(name + '_body', (0, 0, top), parent=name + '_rock'): flesh(k, c, V, T, back, coat_, gloss=.45); k.ball(1, neck, k=(.098, .098, .096), col=back, n=2, gloss=.45)
    with k.node(name + '_head', tuple(neck), parent=name + '_body'):
        flesh(k, c, V, head, back, coat_ + [('#6d6a69', near((0, .085, -.018), (.056, .046, .030), seen_from(P0, turn)), .03)], at=neck, gloss=.45)
        with k.at(*(P0 - neck), rx=turn[0], rz=turn[2]): beads((.0405, .0510, .0200), .0140, '#0e0c0d'); k.ball(.0110, (0, .1015, -.0040), k=(1.2, .7, .8), col='#19171a', n=2, gloss=.8)


STAND = dict(skull=(0, .70, 1.19), turn=(-36, 0, 12), throat=[(0, .62, 1.05, .078, .060), (0, .53, .915, .104, .064), (0, .470, .755, .036, .028), (0, .455, .690, .008, .008)], step=(.05, -.05, -.06, .06))
CALF = dict(skull=(0, .60, 1.17), turn=(-26, 0, -16), throat=[(0, .52, 1.02, .070, .055), (0, .44, .90, .080, .058)], step=(.03, -.04, -.03, .05), antlers=0, size=.60, long=.80, big=1.22, faces=2100, fur=dict(coat='#8a6f56', back='#6b5340'))
ALL = dict(deer=lambda at: reindeer('deer', at, **STAND), calf=lambda at: reindeer('calf', at, **CALF),
           fox=lambda at: fox('fox', at), curl=lambda at: curl('curl', at), husky=lambda at: husky('husky', at), cat=lambda at: cat('cat', at), walk=lambda at: walk('walk', at),
           hen=lambda at: hen('hen', at), gull=lambda at: gull('gull', at), perch=lambda at: perch('perch', at), bird=lambda at: bird('bird', at), seal=lambda at: seal('seal', at),
           sheep=lambda at: sheep('sheep', at), duck=lambda at: duck('duck', at), drake=lambda at: duck('drake', at, True))
if __name__ == '__main__':
    for i, n in enumerate(sys.argv[1:] or ALL): ALL[n]((i * 3, 0, 0))
    k.save()
