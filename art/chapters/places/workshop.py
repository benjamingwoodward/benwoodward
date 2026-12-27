"""Chapter II, Graph paper: the childhood home, the open workshop, a drafting table as large as a room whose drawing gets up, the garage behind it.

Built from finished models of the first island (hall, arm, seismograph, electric car, plane, notebook) plus: table, house, garage, plank track, drawing boards.
"""
import sys, os; sys.dont_write_bytecode = True; ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); sys.path.insert(0, os.path.join(ART, 'chapters')); sys.path.append(os.path.join(ART, 'first', 'places'))
import blocks
from place import *
import parts as P
import child as C, shed_arm as arm, shed_machines as mach, toys_drawing as TD              # from the first island: the drawing traced from the child's own sheet, and the machines
from shed_bits import rod, lath
from frame import woodcar
K = Place('workshop'); INK, PAPER, PRINT = C.INK, C.PAPER, '#b9cfe6'; SECOND = '#a8cdec'            # the arm lies on a second sheet, pale blue
arm.TAPE = arm.BLACK = '#4a5668'                                                        # its motors: slate, or they become holes in the painting
WALL = C.wall(0); sin, cos, rad = math.sin, math.cos, math.radians

def line(pts, w=.09, col=INK, lift=.014, S=WALL, piece=9): C.ribbon(K, S, pts, w, col, piece, lift)
def ring(x, z, r, w=.07, n=18, col=INK, a0=0, a1=360): line([(x + r * cos(rad(a0 + (a1 - a0) * i / n)), z + r * sin(rad(a0 + (a1 - a0) * i / n))) for i in range(n + 1)], w, col)
def hand(names, w, at, thick, **kw):
    """The child's own handwriting and drawing, w meters wide, with the middle at `at` on the sheet."""
    p = np.concatenate([q for n in names for q in C.strokes(n)]); lo, hi = p.min(0), p.max(0); s = w / (hi[0] - lo[0]); m = (lo + hi) / 2
    for n in names: C.ink(K, WALL, n, lambda x, y: (at[0] + (x - m[0]) * s, at[1] + (m[1] - y) * s), thick, **kw)
def grid(x0, x1, z0, z1, step, w=.025, col=PRINT):
    for i in range(1, int((x1 - x0) / step + .5)): line([(x0 + i * step, z0 + .02), (x0 + i * step, z1 - .02)], w, col, .005)
    for i in range(1, int((z1 - z0) / step + .5)): line([(x0 + .02, z0 + i * step), (x1 - .02, z0 + i * step)], w, col, .006)
def bring(name, middle, to, turn, box=None, parts=(), skip=(), floor=2.4, dz=0):
    """A piece of an old place: what lies in `box` around `middle` (old plan) stands at `to` afterwards, turned by `turn`."""
    o = old(name); a = rad(turn); dx, dy = o['at'][0] - middle[0], o['at'][1] - middle[1]; at = (to[0] + dx * cos(a) - dy * sin(a), to[1] + dx * sin(a) + dy * cos(a))
    K.bring(name, at=at, h=ground(*to) + dz - (floor - o['h']), turn=turn, inside=box, only=('static', *parts), skip=skip)

def kids(n): return [k for m, q in list(K.nodes.items()) if q.parent == n for k in [m] + kids(m)]
def melt(names, into='static'):
    """What never moves by itself becomes one with another part, or with the static model: every part costs a phone as much as a whole town."""
    st = K.nodes[into]; home = np.linalg.inv(np.array(K.rest(st))) if into != 'static' else np.eye(4); W = {n: home @ np.array(K.rest(K.nodes[n])) for n in names}
    for n, M in W.items():
        u = K.nodes[n]
        for P_, N_ in zip(u.P, u.N): st.P.append((P_ @ M[:3, :3].T + M[:3, 3]).astype('f4')); st.N.append((N_ @ M[:3, :3].T).astype('f4'))
        for key in ('C', 'gloss', 'glow', 'mat', 'small'): getattr(st, key).extend(getattr(u, key))
        for key in ('lamps', 'windows', 'panels', 'solids', 'spots', 'floors'):
            for q in K.meta[key]:
                if q.get('node') == n:
                    q['node'] = into; q['at'] = [round(float(v), 3) for v in M[:3, :3] @ np.array(q['at']) + M[:3, 3]]
                    for a_ in ('ax', 'f', 'r', 'u', 'n'):
                        if isinstance(q.get(a_), (list, tuple)): q[a_] = [round(float(v), 4) for v in M[:3, :3] @ np.array(q[a_])]
    for n in W: del K.nodes[n]
def rest_in_place(*names): melt([k for n in names for k in [n] + kids(n)])
def one_piece(top): melt(kids(top), top)
def without(test):
    """Leaves triangles out of the static model. test(middles, colors) says which."""
    st = K.nodes['static']
    for i, P_ in enumerate(st.P):
        stay = np.repeat(~test(np.asarray(P_).reshape(-1, 3, 3).mean(1), np.asarray(st.C[i]).reshape(-1, 3, 3).mean(1)), 3)
        if not stay.all():
            for key in ('P', 'N', 'C', 'gloss', 'glow', 'mat', 'small'): getattr(st, key)[i] = np.asarray(getattr(st, key)[i])[stay]
def on_its_own(name):
    """Takes a part off what it hangs on, so that this can become one with everything else."""
    q = K.nodes[name]; M = Matrix(np.array(K.rest(q)).tolist()); q.at, q.rot, q.parent = tuple(M.translation), tuple(math.degrees(v) for v in M.to_3x3().normalized().to_euler()), None
def shine(name, how=.3):
    """The sun stands behind the arm: its white pieces glow a little of themselves, or the side one sees is gray."""
    u = K.nodes[name]; u.glow = [np.where((c.min(1) > .7) if c.ndim == 2 else False, how, g).astype('f4') for c, g in zip(u.C, u.glow)]

# ---------------------------------------------------------------- the hall: open to the road, machines inside
HALL = (1.2, 120.6); bring('shed', (44, 2.5), HALL, -28 - 14, box=(37.5, -3.6, 49.9, 9.6), parts=('cat_head', 'cat_tail', 'clear_shed'), floor=2.4)
K.meta['spots'] = [s for s in K.meta['spots'] if s['id'] != 'tree_oak']                   # its old oak would stand on the driveway, in front of the first view down the road

with K.on(*HALL, rz=-14), K.at(0, 3.0 + .1, 0, rz=180):                                 # its back, seen from the start: daylight for the bench, and a drawing pinned to the boards
    P.window(K, -2.2, 1.25, 2.6, 1.5, nx=4, nz=2, room='shed'); P.door(K, 3.2, w=1.0, h=2.15, col='teal', room='shed'); K.photo('photo:drawing', 1.5, 1.125, (.95, -.1, 1.95)); K.box(1.62, .05, 1.24, at=(.95, -.04, 1.33), col='pine', b=0); K.lamp(3.2, -.5, 2.7, r=6, p=.7)

# ---------------------------------------------------------------- the drafting table and what gets up from it
SIZE, TILT = 1.65, 27; BASE = (-14.6, 110.7); TURN = -13; X0, X1, DEEP = -10.0, 1.75, 7.7; A0, A1 = -3.95, 1.55; PW = 6.0; PX, PZ = -9.85, 1.0
FOOT = ground(*BASE) + 1.55; J = np.array([0, 0, 0.])
mast_, boom_, wrist_ = np.array([-.46, 0, 1.93]), np.array([-.55, .351, 1.919]), np.array([arm.HAND, -.12, -2.44])
def rx(t): c, s = cos(rad(t)), sin(rad(t)); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def rz(t): c, s = cos(rad(t)), sin(rad(t)); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def tip(yaw, lean, swing, tilt, p=wrist_): return SIZE * rz(yaw) @ rx(lean) @ (mast_ + rx(swing) @ (boom_ + rx(tilt) @ np.asarray(p)))
def on_board(u, t, d=0): return np.array([u, t * cos(rad(TILT)) + d * sin(rad(-TILT)), t * sin(rad(TILT)) + d * cos(rad(TILT))])
PEN = (arm.HAND, -.12, -3.5); BIG = 1.3                     # the fingers of the claw are larger than on the real one: they are what waves
def solve(goal, last):
    """Joint angles that bring the pencil in the claw to a point of the sheet."""
    q, best = np.array(last, float), 1e9; r = np.random.default_rng(4); step = 26.
    def cost(q): p = tip(*q, PEN); down = q[1] + q[2] + q[3]; return np.linalg.norm(p - goal) + .006 * abs(down + 18) + .002 * np.abs(q - last).sum() + (max(0, abs(q[1]) - 34) + max(0, q[2] - 95) + max(0, 8 - q[2])) * .1
    best = cost(q)
    for i in range(5000):
        t = q + r.normal(0, step, 4) * (r.random(4) < .6); c = cost(t)
        if c < best: q, best = t, c
        if i % 500 == 499: step *= .55
    return q

with K.at(BASE[0], BASE[1], FOOT, rz=TURN):
    G = FOOT - ground(*BASE)
    with K.at(rx=TILT - 90):                                                          # the sheet: x to the right, z up the slope, -y out of it
        mid, w = (X0 + X1) / 2, X1 - X0
        K.box(w + .5, .22, DEEP + .7, at=(mid, .16, -.35), col='pine', m='wood', b=0); C.paper(K, WALL, np.array([X0, X1]), np.array([0, DEEP])); grid(X0, X1, 0, DEEP, .55)
        K.box(w + .7, .34, .12, at=(mid, -.06, -.42), col='walnut', m='wood', b=0)                              # the ledge that keeps things from rolling off
        # the real page, traced line by line from the photo: version one, version two, the coils, the battery, the warning. px, py are pixels of that photo (1200 wide)
        PG = lambda pts: [(PX + x / 1200 * PW, PZ + (1200 - y) / 1200 * PW) for x, y in pts]; pg = lambda pts, w=.062, col=INK: line(PG(pts), w, col)
        oval = lambda x, y, a, b, w=.055, n=20: pg([(x + a * cos(i / n * 6.2832), y + b * sin(i / n * 6.2832)) for i in range(n + 1)], w)
        pg([(66, -170), (66, 1290)], .05, '#ec8f9c')
        for n in ('body', 'grip', 'grip_volts', 'volts'): C.ink(K, WALL, n, lambda x, y: (PX + x / 1808 * PW, PZ + (1808 - y) / 1808 * PW), .062)
        for y, k_ in ((112, 1), (215, .8)): [oval(x, y, 10, r_ * k_, .05, 12) for x, r_ in ((912, 46), (934, 38), (954, 28), (972, 19))]
        pg([(806, 285), (828, 330), (850, 283)], .075); pg([(858, 294), (871, 284), (884, 296), (872, 314), (856, 330), (892, 329)], .075)
        pg([(278, 470), (262, 540), (258, 600), (268, 660), (295, 715), (335, 755), (385, 775), (412, 776), (428, 766), (432, 720), (427, 655), (425, 605), (480, 632), (525, 652), (572, 650), (571, 565), (592, 528), (615, 490)], .085)
        pg([(278, 470), (310, 435), (360, 410), (420, 398), (480, 400), (540, 415), (590, 440), (618, 470), (615, 490)], .085); pg([(300, 452), (360, 430), (440, 432), (480, 446), (500, 500), (524, 570), (525, 650)], .055)
        pg([(372, 490), (385, 462), (420, 455), (468, 462), (480, 505), (510, 560), (510, 600), (488, 612), (430, 588), (370, 558), (368, 520), (372, 490)], .07); pg([(425, 605), (385, 583), (362, 592), (372, 650), (390, 772)], .07); pg([(372, 650), (428, 652)], .06); pg([(380, 706), (431, 702)], .06)
        for x, a, b in ((530, 32, 52), (548, 34, 48), (566, 32, 40), (584, 26, 30), (598, 18, 20)): oval(x, 480, a, b, .075)
        pg([(510, 690), (530, 730), (550, 690)], .075); pg([(560, 702), (572, 688), (572, 729)], .075); pg([(556, 730), (590, 728)], .075)
        pg([(680, 470), (750, 458), (828, 470), (815, 530), (785, 570), (778, 655), (755, 665), (733, 655), (725, 570), (695, 540), (680, 470)], .06); [oval(757, 508, r_, r_ * .95, .05, 14) for r_ in (38, 24, 10)]
        [oval(960, 550, a, b, .07) for a, b in ((82, 78), (70, 66), (52, 50))]
        pg([(1008, 176), (1034, 186), (1046, 226), (1000, 320), (910, 410), (860, 490), (840, 560), (850, 620), (900, 655), (1040, 690), (1130, 705), (1165, 728), (1160, 750)], .05); pg([(1032, 158), (1006, 176), (1032, 198)], .05)
        [oval(545, 852, r_, r_ * .95, .055) for r_ in (60, 44, 28, 12)]; [oval(x, y, a, b, .05) for x, y, a, b in ((722, 830, 45, 9), (732, 858, 58, 12), (722, 888, 68, 13))]; pg([(714, 800), (716, 900), (700, 942)], .06); pg([(727, 800), (729, 900), (744, 938)], .06)
        K.box(293 / 1200 * PW, .02, 145 / 1200 * PW, at=(PG([(670, 0)])[0][0], -.0, PG([(0, 1128)])[0][1]), col='mustard', b=0); pg([(522, 985), (815, 980), (818, 1125), (525, 1133), (522, 985)], .08); C.ink(K, WALL, 'volts', lambda x, y: (PX + x / 1808 * PW, PZ + (1808 - y) / 1808 * PW), .085, lift=.03)
        for i_, (x, y) in enumerate(((598, 480), (878, 550), (545, 852), (722, 806))): K.spot(f'volt{i_ + 1}', PG([(x, y)])[0][0], -.16, PG([(x, y)])[0][1])       # between these the drawing strikes sparks: the coils of version two and the ring in front of them, the flat coil and the stack beside it
        [oval(1072, 1077, r_, r_, .06) for r_ in (74, 52)]; pg([(1030, 1050), (1108, 1098), (1116, 1084), (1036, 1036), (1030, 1050)], .05)
        for w_ in ([(836, 734), (872, 732)], [(853, 734), (852, 772)], [(896, 752), (882, 752), (878, 764), (888, 770), (897, 762), (897, 750), (900, 771)], [(908, 752), (926, 751), (908, 771), (928, 770)], [(936, 762), (952, 758), (946, 750), (936, 757), (938, 769), (954, 769)], [(964, 750), (965, 771), (966, 756), (978, 751)],
                   [(1006, 751), (996, 760), (1004, 770), (1014, 761), (1006, 751)], [(1024, 750), (1025, 771), (1027, 756), (1038, 751)], [(1058, 750), (1064, 770), (1071, 756), (1077, 770), (1085, 749)], [(1094, 730), (1095, 771), (1097, 757), (1105, 753), (1108, 771)], [(1126, 752), (1115, 754), (1115, 768), (1127, 766), (1127, 751), (1130, 770)], [(1142, 734), (1142, 768), (1150, 769)], [(1135, 748), (1150, 747)], [(1158, 738), (1168, 731), (1175, 741), (1166, 752), (1166, 760)], [(1166, 768), (1167, 771)]): pg([(1000 + (x - 1000) * 1.12, 752 + (y - 752) * 1.5 + 45) for x, y in w_], .055)
        hand(('triangle',), .95, PG([(222, 205)])[0], .085); TD.K = K
        for names, wd, at, th in ((('could', 'cause'), 1.95, PG([(285, 880)])[0], .062), (('severe', 'damage'), 2.25, PG([(296, 990)])[0], .062), (('probnot',), 1.45, PG([(255, 1105)])[0], .07)): hand(names, wd, at, th)
        # the second sheet, pinned over its edge with yellow tape: the arm
        K.box(A1 - A0, .05, DEEP + .1, at=((A0 + A1) / 2, -.03, .02), col=SECOND, b=0); K.stack.append(K.stack[-1] @ Matrix.Translation((0, -.075, 0)))
        C.paper(K, WALL, np.array([A0, A1]), np.array([.02, DEEP + .12]), col=SECOND); grid(A0, A1, .02, DEEP + .12, .55, .025, '#c9e2f5')
        for x, z, t_ in ((A0 + .15, DEEP - .05, 40), (A1 - .15, DEEP - .05, -40), (A0 + .15, .25, -40)): K.box(1.05, .02, .34, at=(x, -.02, z), rot=(0, t_, 0), col='mustard', b=0)
        # the pale trace that stays on the paper when the arm has left it
        def arm_mast(w, col): line([(-.245, -.12), (-.245, 1.0), (.245, 1.0), (.245, -.12)], w, col); line([(-.19, 1.0), (-.19, 1.76), (.33, 1.76), (.33, 2.10), (-.55, 2.10), (-.55, 1.76), (-.19, 1.76)], w, col); line([(.19, 1.0), (.19, 1.76)], w, col); ring(0, 0, .13, w, 12, col)
        def arm_boom(w, col): line([(-.31, .16), (-.31, 1.62), (-.47, 1.62), (-.47, 2.2), (.13, 2.2), (.13, 1.62), (-.03, 1.62), (-.03, .16), (-.31, .16)], w, col); line([(-.31, 1.2), (-.03, 1.2)], w, col); line([(-.47, 1.62), (.13, 1.62)], w, col); ring(-.17, 0, .15, w, 12, col)
        def arm_hand(w, col):
            h = arm.HAND; line([(h - .3, -.05), (h + .3, -.05), (h + .42, -.5), (h + .26, -.95), (h + .17, -1.4), (h - .17, -1.4), (h - .26, -.95), (h - .42, -.5), (h - .3, -.05)], w, col); a = rad(arm.HOLD)
            for s in (-1, 1):
                gx, gz = h + s * .115 * BIG, -1.0; ex, ez = s * .7 * BIG * sin(a), -.7 * BIG * cos(a); ring(gx, gz, .13 * BIG, w, 10, col)
                for z in (0, -.32 * BIG): line([(gx, gz + z), (gx + ex, gz + ez + z)], w * 1.3, col)
                line([(gx + ex - s * x * BIG, gz + ez + z * BIG) for x, z in ((-.08, .06), (.06, .08), (.09, -.34), (.315, -.50), (.255, -.70), (.315, -.80), (.315, -1.14), (.24, -1.24), (.01, -.52), (-.08, -.30), (-.08, .06))], w, col)
        with K.at(0, 0, 0, k=SIZE):
            arm_mast(.035, '#86aed2')
            with K.at(*mast_): arm_boom(.035, '#86aed2')
            with K.at(mast_[0] + boom_[0], 0, mast_[2] + boom_[2]): arm_hand(.035, '#86aed2')
        for a, b in (((1.1, .3), (1.1, 6.5)), ((.95, .3), (1.25, .3)), ((.95, 6.5), (1.25, 6.5)), ((-3.5, 7.35), (.55, 7.35)), ((-3.5, 7.2), (-3.5, 7.5)), ((.55, 7.2), (.55, 7.5))): line([a, b], .05, '#5f86b0')          # how long, how wide
        # the visitor's car, drawn when the arm has a pencil. Large, over the trace
        CX, CZ, q = -1.3, 3.1, .92; car = lambda pts: [(CX + x * q, CZ + z * q) for x, z in pts]; PIECE, PEN_DOWN = .16, 7.4
        round_ = lambda x, r, n, a0=90: [(x + r * cos(rad(a0 + 360 * i / n)), .42 + r * sin(rad(a0 + 360 * i / n))) for i in range(n + 1)]
        # as a hand draws it: the body in one go, the windows, a line along the side, the spare wheel at the back, the wheels, the ground. Points, width, meters per second.
        # The browser shows as much of it as is drawn, see `ink` in acts.js, so its triangles have to come in this order
        STROKES = [([(-2.35, .45), (-2.35, 1.12), (-2.2, 1.95), (1.05, 1.95), (1.35, 1.28), (2.4, 1.18), (2.45, .45), (2.02, .45), (1.86, .86), (1.24, .86), (1.08, .45), (-1.04, .45), (-1.2, .86), (-1.82, .86), (-1.98, .45), (-2.35, .45)], .12, 5.6)]
        STROKES += [([(a, 1.8), (b, 1.8), (b + (.22 if b > .9 else 0), 1.28), (a, 1.28), (a, 1.8)], .08, 9) for a, b in ((-2.05, -1.15), (-1.0, -.1), (.05, .95))]
        STROKES += [([(1.35, 1.12), (-2.35, 1.12)], .06, 10), ([(-2.4, 1.5), (-2.62, 1.5), (-2.62, .75), (-2.4, .75)], .1, 6), (round_(-1.51, .43, 14), .12, 6), (round_(-1.51, .2, 8), .07, 6), (round_(1.55, .43, 14), .12, 6), (round_(1.55, .2, 8), .07, 6), ([(2.95, -.02), (-2.85, -.02)], .06, 11)]
        with K.part('car_drawn'):
            made = lambda: sum(np.size(p) for p in K.cur.P) // 9; TIP = [(PEN_DOWN - .12, -2.35, .45, .5)]; INKED = [(0, 0), (PEN_DOWN, 0)]; now_ = PEN_DOWN          # TIP: seconds, x, z in the drawing, and how far the pencil is from the paper. INKED: seconds, and how much is drawn
            for pts, w_, fast in STROKES:
                x0, z0 = TIP[-1][1:3]; far_ = math.hypot(pts[0][0] - x0, pts[0][1] - z0)
                if len(TIP) > 1: hop = .10 + .028 * far_; TIP += [(now_ + hop / 2, (x0 + pts[0][0]) / 2, (z0 + pts[0][1]) / 2, .34)]; now_ += hop; INKED.append((now_, made()))
                TIP.append((now_, *pts[0], .1)); before = made(); line(car(pts), w_, piece=PIECE); drawn = before
                for (xa, za), (xb, zb) in zip(pts, pts[1:]):
                    long_ = math.hypot(xb - xa, zb - za); soft = long_ > .6; n_ = max(1, math.ceil(long_ / .85)); took = (.05 if soft else 0) + long_ / fast; quads = max(1, math.ceil(long_ * q / PIECE))
                    for i in range(1, n_ + 1):
                        u = i / n_; v = .5 - math.sin(math.asin(1 - 2 * u) / 3) if soft else u           # long lines begin and end softly
                        TIP.append((now_ + took * v, xa + (xb - xa) * u, za + (zb - za) * u, .1)); INKED.append((now_ + took * v, drawn + 2 * quads * u))
                    now_ += took; drawn += 2 * quads
            ALL = made(); INKED.append((now_ + .02, ALL)); DONE = now_
            print('the car is drawn in', len(STROKES), 'strokes,', ALL, 'triangles, from', PEN_DOWN, 'to', round(DONE, 1), 's,', len(TIP), 'points for the hand')
        K.spot('sheet', (A0 + A1) / 2, -.3, 3.6); K.spot('page', PX + PW / 2, -.3, 3.9)                    # the blue sheet, and beside it the real page
        with K.part('pencil_draw'):
            with K.at(rx=118): C.pencil(K, 3.8, .24, 'orange', down=True)
        K.stack.pop()
    # legs, crossed like those of a drawing table
    for x in (X0 + .5, X1 - .4):
        top = on_board(x, DEEP - .8)[1:]; low = on_board(x, .5)[1:]
        for (y, z), (yy, zz) in (((low[0], low[1] - .3), (low[0], -G - .6)), ((top[0], top[1] - .3), (top[0], -G + .2)), ((low[0], -G + .5), (top[0], top[1] - .8))): K.tube([(x, y, z), (x, yy, zz)], .11, col='walnut', m='wood', n=4, round=False)
    K.tube([(X0 + .5, on_board(0, DEEP - .8)[1], 1.2), (X1 - .5, on_board(0, DEEP - .8)[1], 1.2)], .08, col='walnut', m='wood', n=4, round=False)
    K.cyl(.95, G - .72 + .4, at=(0, -.32, -G - .4), col='concrete', n=20, b=.04, r2=.85); K.cyl(.86, .1, at=(0, -.32, -.80), col='mustard', n=20, b=0)
    # the arm itself. Its joints carry the drawn lines first, then the real pieces grow along them
    S = lambda p: tuple(float(v) * SIZE for v in p)
    with K.at(0, -.02, -.42 * SIZE, k=SIZE): arm.foot(K, False)                          # the foot is real from the start: here the drawing hangs on the world
    with K.part('arm_turn'):
        with K.part('arm_lower'):
            with K.part('line_mast'):
                with K.at(0, -.13, 0, k=SIZE): arm_mast(.09, INK)
            with K.part('skin_mast'):
                with K.at(k=SIZE): arm.mast(K, False)
            with K.part('arm_upper', *S(mast_)):
                with K.part('line_boom'):
                    with K.at(0, -.13, 0, k=SIZE): arm_boom(.09, INK)
                with K.part('skin_boom'):
                    with K.at(k=SIZE): arm.boom(K, False)
                with K.part('arm_wrist', *S(boom_)):
                    with K.part('line_hand'):
                        with K.at(0, -.13, 0, k=SIZE): arm_hand(.09, INK)
                    with K.part('skin_hand'):
                        with K.at(k=SIZE): arm.hand(K, False)
                        for name, s in (('claw_l', -1), ('claw_r', 1)):
                            with K.part(name, *S((arm.HAND + s * .115 * BIG, -.17, -1.0))):
                                with K.at(k=SIZE * BIG): arm.finger(K, s)
                    with K.part('pen_held', *S((arm.HAND, -.12, -2.2))):
                        with K.at(0, 0, S(PEN)[2] - S((0, 0, -2.2))[2]): C.pencil(K, 3.4, .22, 'orange', down=True)

# until the car stops, a pencil goes over the lines of the arm again and again. In the real place it draws them while the car comes closer; here they are there from the start, so that every still shows them
sc = lambda pts, o=(0, 0): [((x + o[0]) * SIZE, (z + o[1]) * SIZE) for x, z in pts]; B0, H0 = mast_[[0, 2]], (mast_ + boom_)[[0, 2]]
way = sc([(-.245, .1), (-.245, 1.0), (.245, 1.0), (.245, .1)]) + sc([(-.03, .3), (-.03, 1.6), (.13, 2.2), (-.47, 2.2), (-.31, .4)], B0) + sc([(-.5, -.5), (-.75, -1.4), (-1.0, -1.7), (-.75, -2.9), (-.3, -1.6), (.35, -1.5), (.3, -2.8), (.05, -1.0)], H0)
K.act('pencil_draw', 'keys', loop=len(way) * .55 + .6, keys=[dict(t=i * .55, at=(float(u), -.07, float(z))) for i, (u, z) in enumerate(way)] + [dict(t=len(way) * .55 + .6, at=(float(way[0][0]), -.07, float(way[0][1])))])
for n in ('skin_hand', 'claw_l', 'claw_r'): shine(n)
K.act('pencil_draw', 'keys', when='ring', keys=[dict(t=0, at=(0, 0, 0), rx=0, show=1), dict(t=.5, at=(.8, -1.0, .6), rx=-118, show=1), dict(t=.8, at=(.8, -.24, .12), rx=-118, show=1), dict(t=6.8, at=(.8, -.24, .12), rx=-118, show=1), dict(t=6.85, at=(.8, -.24, .12), rx=-118, show=0)])

# the ring: it gets up, becomes real, reaches over the road and waves. Then it takes the pencil and draws the car that stands there
FLAT = (0, TILT - 90, 0, 0); UP = (0, -6, 24, -120); OVER = (0, 13, 50, -226)
seq = [(0, FLAT, 0), (.3, FLAT, 0), (1.25, UP, 0), (1.9, OVER, 9), (2.25, (9, 13, 50, -226), 9), (2.65, (-9, 13, 50, -226), 4), (3.05, (9, 13, 50, -226), 9), (3.45, (-9, 13, 50, -226), 4), (3.85, (7, 13, 50, -226), 9), (4.6, (0, 8, 34, -205), 9), (5.6, (90, -4, 30, -120), 9)]
from scipy.optimize import least_squares
def follow(goal, last):
    """The same for a point close by: the joints turn as little as they can."""
    r = least_squares(lambda q: np.r_[(tip(*q, PEN) - goal) * 6, .03 * (q[1] + q[2] + q[3] + 18), .012 * (q - last)], last, x_scale=20.); return r.x
last = np.array((180., 10, 50, -80)); PIN = []
grab = solve(on_board(.8, 3.6, .9), last); PIN.append((6.6, grab, 9)); PIN.append((6.95, grab, 0)); last = grab; miss = 0
for t, x, z, d in TIP: goal = on_board(CX + x * q, CZ + z * q, d); q_ = follow(goal, last) if len(PIN) > 2 else solve(goal, last); PIN.append((t, q_, 0)); last = q_; miss = max(miss, np.linalg.norm(tip(*q_, PEN) - goal))
print('the pencil misses its line by', round(float(miss), 3), 'm at most, the joints turn between', np.round(np.min([p[1] for p in PIN], 0)), 'and', np.round(np.max([p[1] for p in PIN], 0)))
away = np.array((262., -28, 24, -90)); PIN += [(DONE + 1.1, away, 0), (DONE + 1.9, away + (0, 0, 0, 14), 0), (DONE + 2.7, away, 0)]
seq += PIN; flow = lambda t: dict(flow=1) if TIP[0][0] - .01 < t < DONE - .01 else {}; near_ = lambda v: round(float(v), 1)                        # flow: goes on to the next key without a stop
for n, k_ in (('arm_turn', 0), ('arm_lower', 1), ('arm_upper', 2)): K.act(n, 'keys', when='ring', keys=[dict(t=round(t, 3), **{'rz' if k_ == 0 else 'rx': near_(q[k_])}, **flow(t)) for t, q, _ in seq])
K.act('arm_wrist', 'keys', when='ring', keys=[dict(t=round(t, 3), rx=near_(q[3]), **flow(t)) for t, q, _ in seq]); K.act('arm_wrist', 'keys', when='ring', keys=[dict(t=t, ry=(0 if t < 2 or t > 4.2 else (22 if q[0] > 0 else -22)), at=((0, -float(boom_[1]) * SIZE, 0) if t < .5 else (0, 0, 0))) for t, q, _ in seq if t < 6])
for n, s in (('claw_l', 1), ('claw_r', -1)): K.act(n, 'keys', when='ring', keys=[dict(t=t, ry=float(s * o * 2.0)) for t, _, o in seq if t < PEN_DOWN - .2])
for n, a, b in (('skin_mast', .4, .95), ('skin_boom', .75, 1.3), ('skin_hand', 1.05, 1.6)): K.act(n, 'keys', when='ring', keys=[dict(t=0, k=.001, show=0), dict(t=a, k=.05, show=0), dict(t=a + .02, k=.06, show=1), dict(t=b, k=1, show=1)])
for n in ('line_mast', 'line_boom', 'line_hand'): K.act(n, 'keys', when='ring', keys=[dict(t=0, show=1), dict(t=1.6, show=1), dict(t=1.63, show=0)])
K.act('pen_held', 'keys', when='ring', keys=[dict(t=0, show=0), dict(t=6.8, show=0), dict(t=6.85, show=1)])
K.act('car_drawn', 'keys', when='ring', keys=[dict(t=round(t, 3), ink=round(n / ALL, 4), **(dict(flow=1) if t >= PEN_DOWN else {})) for t, n in INKED])

# ---------------------------------------------------------------- the garage: behind the pond, its back to both roads
GX, GY, GZ = -31.6, 118.8, 6.02; GW, GD = 7.6, 7.2                                     # long side along x, the door is in the west
with K.at(GX, GY, GZ):
    ridge = 3.0 + GD / 2 * math.tan(rad(32)); WCOL = '#b4503a'
    K.box(GW + .5, GD + .5, .5, at=(0, 0, -.42), col='concrete', b=0)
    for s_ in (1, -1): K.box(GW, .16, 3.0, at=(0, s_ * GD / 2, 0), col=WCOL, m='wood', b=0, sub=.85)
    gab = [(-GD / 2, 0), (GD / 2, 0), (GD / 2, 3.0), (0, ridge), (-GD / 2, 3.0)]
    K.slab(gab, .16, at=(GW / 2, 0, 0), rot=(0, 0, 90), col=WCOL, m='wood', b=0, sub=1.2)
    DW = 2.35                                                                          # half the door
    K.slab([(-GD / 2, 0), (-DW, 0), (-DW, 2.65), (DW, 2.65), (DW, 0), (GD / 2, 0), (GD / 2, 3.0), (0, ridge), (-GD / 2, 3.0)], .16, at=(-GW / 2, 0, 0), rot=(0, 0, 90), col=WCOL, m='wood', b=0)
    L_ = GD / 2 / cos(rad(32)) + .45
    for s_ in (1, -1):
        with K.at(0, 0, ridge + .06, rx=-s_ * 32): K.box(GW + .8, L_, .12, at=(0, s_ * L_ / 2, 0), col='slate', m='metal', b=0); K.box(GW + .86, .22, .2, at=(0, s_ * (L_ - .08), -.06), col='white', b=0)
    for z in (0, 2.65): K.box(.24, 2 * DW + .5 if z else .02, .2, at=(-GW / 2 - .04, 0, z), col='white', b=0)
    for s_ in (1, -1):
        K.box(.24, .26, 2.65, at=(-GW / 2 - .04, s_ * (DW + .14), 0), col='white', b=0); [K.box(.26, .26, 3.0, at=(e_ * GW / 2, s_ * GD / 2, 0), col='white', b=0) for e_ in (1, -1)]
        K.box(GW - .4, .05, 2.7, at=(0, s_ * (GD / 2 - .12), .1), col='cream', m='plaster', b=0, glow=.12, sub=.8); K.solid(0, s_ * GD / 2, GW, .3, h=4); K.solid(-GW / 2, s_ * (DW + .6), .3, 1.2, h=4)
    K.box(.05, GD - .4, 3.4, at=(GW / 2 - .12, 0, .1), col='cream', m='plaster', b=0, glow=.12, sub=.8); K.solid(GW / 2 - .5, 0, 1.2, GD, h=4)
    # the door: open exactly as far as the wooden car is high. When somebody stops, it rolls up
    with K.part('door', -GW / 2 - .02, 0, 1.05):
        for i in range(4): K.box(.08, 2 * DW, .40, at=(0, 0, i * .41), col='duck', m='boards', b=.015)
    K.act('door', 'keys', when='ring', wait=7, keys=[dict(t=0, at=(0, 0, 0)), dict(t=2.2, at=(0, 0, 1.5))])
    K.box(.1, 2 * DW, .1, at=(-GW / 2 + .2, 0, 2.62), col='iron', b=0)
    # inside, from the door: bench with tools at the back wall, an engine on a hoist, first machines on a shelf, the welding corner
    K.box(.75, 5.6, .08, at=(GW / 2 - .6, 0, .92), col='oak', m='wood', b=0); [K.box(.1, .1, .92, at=(GW / 2 - .9, y, 0), col='walnut', b=0) for y in (-2.6, 0, 2.6)]
    K.box(.04, 5.2, 1.25, at=(GW / 2 - .18, 0, 1.22), col='duck', b=0)
    for i in range(13): y = -2.4 + i * .4; K.box(.05, .07, .28 + .22 * (i * 7 % 3) / 2, at=(GW / 2 - .24, y, 1.45 + .12 * (i % 2)), col=('steel', 'orange', 'char')[i % 3], b=0); K.box(.05, .16, .09, at=(GW / 2 - .24, y, 1.42 + .12 * (i % 2)), col='steel', b=0)
    for i, (y, w_) in enumerate(((-2.1, .5), (-1.2, .35), (.3, .6), (1.7, .4))): K.box(.4, w_, .3 + .1 * (i % 2), at=(GW / 2 - .62, y, 1.0), col=('blue', 'mustard', 'cream', 'falu')[i], b=0)
    K.tube([(.9, 2.6, 0), (.9, 2.6, 2.3), (-.6, .9, 2.4)], .07, col='orange', n=5, round=False); K.tube([(.4, 2.9, .06), (-1.2, 2.2, .06)], .07, col='orange', n=5, round=False); K.tube([(-.55, .93, 2.35), (-.55, .93, 1.55)], .02, col='steel', n=4, round=False)
    K.box(.75, .62, .55, at=(-.55, .93, .98), col='graph', m='metal', b=.05); [K.cyl(.07, .5, at=(-.55 + .2 * i - .3, .93 - .36, 1.1), rot=(70, 0, 0), col='steel', n=8, b=0) for i in range(4)]; K.cyl(.2, .12, at=(-.95, .93, 1.2), rot=(0, 90, 0), col='silver', n=14, b=0)
    for y, h_, c_ in ((-2.95, 1.45, 'orange'), (-2.6, 1.3, 'steel')): K.cyl(.16, h_, at=(1.6, y, 0), col=c_, n=12, b=.05)
    K.box(.6, .5, .5, at=(.8, -2.75, 0), col='falu', b=0); K.cyl(.32, .62, at=(-.6, -2.1, 0), col='bark', n=12, b=0); K.cyl(.14, .4, at=(-.6, -2.1, .62), col='iron', n=12, b=0); K.ball(.17, at=(-.6, -2.1, 1.12), col='signal', m='led', glow=1, n=2)
    K.photo('photo:welding', 1.1, .82, (-.2, -GD / 2 + .12, 1.9), 180); K.photo('ask:f150', 1.6, 1.05, (1.7, GD / 2 - .12, 1.95), 0); K.photo('photo:wooden-car', .8, 1.07, (-1.2, GD / 2 - .12, 1.95), 0)
    K.lamp(-.4, 0, 2.5, r=8, p=1.3); K.lamp(1.8, 0, 2.6, r=7, p=1.2); [K.cyl(.2, .16, at=(x, 0, 2.62), col='led' if False else 'lamp', m='led', glow=.6, n=12, b=0) for x in (-.4, 1.8)]; K.lamp(-.6, -2.1, 1.25, r=5, color='signal', p=1.3, size=.16, halo=1.8); K.spot('weld', -.6, -2.1, 1.2)
    # outside: on the wall toward the road a window, tires, a workbench under it
    with K.at(0, -GD / 2 - .08, 0): P.window(K, -1.7, 1.15, 1.3, 1.1, nx=3, nz=2, room='shed'); P.window(K, 1.7, 1.15, 1.3, 1.1, nx=3, nz=2, room='shed')
    ARC = '#a9dcff'
    with K.at(0, GD / 2 + .08, 0, rz=180):
        P.window(K, 0, 1.15, 2.2, 1.1, nx=4, nz=2, room='shed')
        K.spot('arc3', 0, -.9, 1.5); K.lamp(0, -.9, 1.5, r=7, p=1.5, size=.05, halo=0, color=ARC); K.meta['lamps'][-1]['carried'] = 1
    # and one in the gable, which looks along the road to where everybody comes from
    with K.at(GW / 2 + .08, 0, 0, rz=90): P.window(K, 0, 1.25, 2.4, 1.3, nx=4, nz=2, room='shed', cap=True); K.spot('arc1', 0, -.9, 1.7); K.lamp(0, -.9, 1.7, r=9, p=1.9, size=.3, halo=2.2, color=ARC); K.meta['lamps'][-1]['carried'] = 1
    with K.part('arc', 0, 0, 0):                                                         # whoever drives by sees it flicker behind the glass: src/world/places/workshop.js
        for x, y, r, w, h, z in ((0, GD / 2 + .13, 180, 2.18, 1.08, 1.16), (GW / 2 + .13, 0, 90, 2.38, 1.28, 1.26)):
            with K.at(x, y, z, rz=r): K.box(w, .02, h, col='#9ad6ff', b=0, glow=1, m='led'); [K.box(.05, .03, h, at=((k - 1) * w / 4, -.03, 0), col='white', b=0) for k in range(3)]; K.box(w, .03, .05, at=(0, -.03, h / 2), col='white', b=0)
    K.act('arc', 'free', reach=1)
    K.spot('arc2', -GW / 2 - 1.0, 0, .6); K.lamp(-GW / 2 - 1.0, 0, .6, r=6, p=1.6, size=.2, halo=1.1, color=ARC); K.meta['lamps'][-1]['carried'] = 1
    for x, n_ in ((3.0, 3), (3.75, 1)):
        for i in range(n_): K.lathe([(.2, 0), (.38, .02), (.4, .12), (.38, .23), (.2, .25)], at=(x, -GD / 2 - .6, i * .25 - .1), col='rubber', n=18)
    pass
# the yard in front of its door: pavers that follow the ground, and on them the outline of a car in chalk. Whoever stops here sees the Defender taken apart like a drawing
AX, AY = GX - GW / 2 - 3.1, GY + 1.5
def lay(x, y, up=0): return (AX + x, AY + y, ground(AX + x, AY + y) + up)
for i in range(6):
    for j in range(5):
        x, y = -2.5 + i, -2 + j; gx, gy = (ground(AX + x + .4, AY + y) - ground(AX + x - .4, AY + y)) / .8, (ground(AX + x, AY + y + .4) - ground(AX + x, AY + y - .4)) / .8
        K.box(.95, .95, .3, at=lay(x, y, -.22), rot=(math.degrees(math.atan(gy)), -math.degrees(math.atan(gx)), 0), col='concrete', b=0)
def chalk(pts, w=.05):
    p = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for a, b in zip(pts, pts[1:]) for t in (0, .25, .5, .75)] + [pts[-1]]; K.tube([lay(x, y, .1) for x, y in p], w, col='white', n=4, round=False)
chalk([(-2.3, -.95), (2.2, -.95), (2.4, -.7), (2.4, .7), (2.2, .95), (-2.3, .95), (-2.3, -.95)]); chalk([(1.0, -.85), (.75, 0), (1.0, .85)], .035)
for x in (-1.45, 1.45):
    for y in (-1.35, 1.35): chalk([(x + .42 * cos(rad(a)), y + .42 * sin(rad(a)) * .9) for a in range(0, 361, 45)], .03)

# ---------------------------------------------------------------- the plank track: out of the garage, over the corner of the pond, beside the road to the finish at the table
WAY = [(-34.6, 118.4, 6.15), (-37.0, 118.2, 6.15), (-39.4, 116.9, 6.1), (-40.3, 114.4, 6.0), (-39.1, 111.8, 5.85), (-36.4, 109.7, 5.72), (-32.6, 108.9, 5.62), (-29.4, 109.5, 5.66), (-26.6, 109.9, 5.72), (-24.4, 109.9, 5.75)]
W3 = [np.array(p) for p in ease([Vector(p) for p in WAY], k=5)]; dist = np.r_[0, np.cumsum([np.linalg.norm(b - a) for a, b in zip(W3, W3[1:])])]
def on_way(d): i = int(np.clip(np.searchsorted(dist, d) - 1, 0, len(W3) - 2)); f = (d - dist[i]) / (dist[i + 1] - dist[i]); p = W3[i] + (W3[i + 1] - W3[i]) * f; v = W3[min(i + 2, len(W3) - 1)] - W3[max(i - 1, 0)]; return p, math.degrees(math.atan2(v[1], v[0])) - 90
n_ = int(dist[-1] / .62)
for i in range(n_):
    p, t_ = on_way((i + .5) * dist[-1] / n_)
    if i < 3: continue
    with K.at(*p, rz=t_): K.box(2.05, .56, .07, at=(0, 0, -.07), col=('pine', 'oak', 'plank')[i * 7 % 3], m='wood', b=0)
    if i % 4 == 0:
        with K.at(*p, rz=t_):
            for s_ in (1, -1):
                g_ = ground(*K.point(s_ * .95, 0)[:2]) - p[2] - .3
                K.box(.13, .13, .42 - g_, at=(s_ * 1.08, 0, g_), col='white' if i % 8 else 'orange', b=0)
for s_ in (1, -1):
    R_ = []
    for d in np.linspace(3 * dist[-1] / n_, dist[-1], 26): p, t_ = on_way(d); R_.append((p[0] + cos(rad(t_)) * s_ * 1.08, p[1] + sin(rad(t_)) * s_ * 1.08, p[2] + .34))
    K.tube(R_, .06, col='white', n=4, round=False)
p, t_ = on_way(dist[-1] - .5)                                                          # the finish: a checkered board on two posts
with K.at(*p, rz=t_):
    for s_ in (1, -1): K.box(.14, .14, 3.1, at=(s_ * 1.3, 0, -.4), col='white', b=0)
    for i in range(10):
        for j in range(2): K.box(.29, .08, .29, at=(-1.305 + i * .29, 0, 2.15 + j * .29), col='char' if (i + j) % 2 else 'white', b=0)
    K.spot('finish', 0, 0, 2.6)
p, t_ = on_way(1.2); woodcar(K, *p, t_, name='racer')                                  # the car of the start, the same model: its nose along +y
K.act('racer', 'path', points=[tuple(float(v) for v in on_way(d)[0]) for d in np.linspace(1.2, dist[-1] - 1.6, 24)], seconds=5.4, loop=False, when=139, until=164)          # it goes when the visitor goes and waits when they wait, and is always there a little earlier
for nm in ('racer_f', 'racer_b'): K.act(nm, 'spin', axis=(-1, 0, 0), seconds=5.4, turns=round(float(dist[-1] - 2.8) / (math.tau * .336), 1), when=139, until=164)

# ---------------------------------------------------------------- the machines, each behind its own drawing
def board(x, y, turn, w=1.7, h=1.25):
    """A drawing board on two legs. What is drawn inside has x to the right and z up, from -w/2 and 0."""
    K.stack.append(K.stack[-1] @ Matrix.Translation((x, y, ground(x, y))) @ Euler((0, 0, rad(turn))).to_matrix().to_4x4())
    for s_ in (1, -1): K.tube([(s_ * w * .36, .0, -.1), (s_ * w * .36, .1, 1.0)], .05, col='walnut', n=4, round=False); K.tube([(s_ * w * .36, .75, -.1), (s_ * w * .36, .45, 1.5)], .045, col='walnut', n=4, round=False)
    K.stack.append(K.stack[-1] @ Matrix.Translation((0, 0, .95)) @ Euler((rad(-32), 0, 0)).to_matrix().to_4x4())
    K.box(w + .14, .07, h + .14, at=(0, .05, -.07), col='pine', b=0); C.paper(K, WALL, np.array([-w / 2, w / 2]), np.array([0, h])); grid(-w / 2, w / 2, 0, h, .21, .012)
def done(): K.stack.pop(); K.stack.pop()
# electric car, on its chalk track between table and road
ECAR = (-3.6, 111.4); bring('shed', (51.4, -10.7), ECAR, -58, box=(48.6, -13.5, 54.4, -7.9), parts=('ecar',), floor=2.4)
board(-6.0, 109.6, -10); line([(-.55, .42), (-.3, .62), (.25, .66), (.5, .5), (.5, .36), (-.55, .36), (-.55, .42)], .035); [ring(x, .3, .14, .035, 12) for x in (-.36, .34)]; line([(-.05, .66), (-.05, .92), (.28, .92), (.28, 1.06), (-.12, 1.06), (-.12, .92)], .035); line([(-.12, .99), (-.7, 1.1)], .02); line([(-.12, .99), (-.7, .86)], .02); K.spot('board1', 0, -.1, .6); done()
# the seismograph, after the ring: its needle draws the hop of the car
SEIS = (4.6, 110.6); bring('shed', (53.4, 7.9), SEIS, -36, box=(50.4, 5.9, 56.6, 10.2), parts=('drum', 'drum2', 'needle', 'spring', 'mass'), floor=2.4)
without(lambda c, col: (np.hypot(c[:, 0] - SEIS[0], c[:, 1] - SEIS[1]) < 5) & (c[:, 2] < ground(*SEIS) + .5) & (col.max(1) < .05) & (c[:, 0] > SEIS[0] + .5) & (c[:, 1] < SEIS[1] - .5))              # the end of a cable that led somewhere in the old workshop
board(1.0, 109.0, -6); ring(-.45, .62, .24, .035, 14); line([(-.45, .86), (.4, .86)], .03); line([(-.45, .38), (.4, .38)], .03); line([(-.4, .6), (-.25, .62), (-.18, .75), (-.1, .45), (0, .8), (.1, .5), (.2, .66), (.4, .62)], .03); line([(.72, 1.1), (.45, .62)], .035); ring(.72, 1.1, .06, .03, 8); K.spot('board2', 0, -.1, .6); done()

one_piece('shed_eye'); on_its_own('shed_eye')
rest_in_place(*[n for n, q in list(K.nodes.items()) if n.startswith('shed_') and q.parent in (None, 'static') and n not in ('shed_needle', 'shed_eye')])
K.act('shed_needle', 'free', reach=1); K.act('shed_eye', 'free', reach=1)              # the needle draws what the ground does, and the eye of the electric car looks after whoever drives by, see src/world/places/workshop.js

# the plane: from its ramp on the slope across the road, once around the workshop over the sea, and back
RAMP = road_at(186, 9.5); RT = -30
with K.on(RAMP[0], RAMP[1], rz=RT): mach.ramp.__globals__['glider'] = lambda k, span=0: None; mach.ramp(K, 4.6, 14)
sx_, sy_ = RAMP[:2]; z0 = ground(sx_, sy_) + 1.9
with K.part('plane', sx_, sy_, z0, rz=RT + 180):
    with K.at(rz=180, k=1.15):
        mach.airframe(K, 3.8)
        with K.at(0, -1.34, 0): K.lathe([(0, -.17), (.075, -.10), (.115, 0), (.115, .05), (0, .05)], rot=(-90, 0, 0), col='orange', n=10); [K.box(.6, .03, .1, at=(s_ * .32, 0, -.05), col='#7a4524', b=0) for s_ in (1, -1)]
K.act('plane', 'path', when=179, loop=False, seconds=17, points=[(sx_, sy_, z0), (sx_ + 1.6, sy_ + 2.8, z0 - .3), (sx_ + 4.6, sy_ + 7.8, z0 + .8), (8.5, 110, 15.0), (12, 122, 19.0), (6, 136, 21), (-14, 141, 21.5), (-34, 134, 21), (-47, 118, 20), (-42, 104, 18.5), (-28, 99, 17), (-14, 95.5, 15.6), (sx_ - 4.5, sy_ - 1.2, z0 + 1.4), (sx_ - 1.2, sy_ - 1.0, z0 + .3), (sx_, sy_, z0)])

# ---------------------------------------------------------------- the house: light, simple, one large window toward the sea and one lamp in the room under the roof
HX, HY = 15.4, 120.4; HW, HD, EAVE = 8.4, 8.6, 4.6
with K.at(HX, HY, 7.0):
    pitch = 42; top_ = EAVE + HW / 2 * math.tan(rad(pitch))
    K.box(HW + .3, HD + .3, .5, at=(0, 0, -.35), col='stone', b=0)
    K.slab([(-HW / 2, 0), (HW / 2, 0), (HW / 2, EAVE), (0, top_), (-HW / 2, EAVE)], HD, at=(0, 0, .12), col='#efcf86', m='plaster', b=0); K.solid(0, 0, HW, HD, h=9); [K.box(.3, .3, EAVE, at=(a * HW / 2, b * HD / 2, .12), col='white', b=0) for a in (1, -1) for b in (1, -1)]
    L_ = HW / 2 / cos(rad(pitch)) + .5
    for s_ in (1, -1):
        with K.at(0, 0, top_ + .16, ry=s_ * pitch): K.box(L_, HD + .9, .14, at=(s_ * L_ / 2, 0, 0), col='#a35a45', m='shingle', b=0); K.box(L_, .14, .34, at=(s_ * L_ / 2, -HD / 2 - .48, -.14), col='white', b=0); K.box(L_, .14, .34, at=(s_ * L_ / 2, HD / 2 + .48, -.14), col='white', b=0)
    for i, (yy, turn) in enumerate(((-HD / 2, 0), (HD / 2, 180))):
        with K.at(0, yy, .12, rz=turn):
            P.door(K, -2.5, w=1.05, h=2.2, col='teal' if i == 0 else 'falu'); P.window(K, .1, .75, 1.5, 1.6, nx=2, nz=2); P.window(K, 2.4, .75, 1.5, 1.6, nx=2, nz=2)
            P.window(K, -1.15, 3.7, 1.15, 1.5, nx=2, nz=2); P.window(K, 1.15, 3.7, 1.15, 1.5, nx=2, nz=2); K.lamp(-2.5, -.5, 2.7, r=6, p=.7)
            K.box(HW + .5, 2.3, .16, at=(0, -1.15, -.16), col='oak', m='wood', b=0)
            with K.at(0, 0, 2.95, rx=10): K.box(HW + .7, 2.6, .1, at=(0, -1.25, 0), col='#a35a45', b=0)
            for x in (-HW / 2, -HW / 6, HW / 6, HW / 2): K.box(.14, .14, 2.65, at=(x, -2.2, 0), col='white', b=0)
            K.box(1.6, .5, .14, at=(-2.5, -2.55, -.32), col='oak', b=0)
    for s_ in (1, -1):
        with K.at(s_ * HW / 2, 0, .12, rz=s_ * 90): [P.window(K, x, .75, 1.2, 1.6) for x in (-2.4, 0, 2.4)]
    P.chimney(K, 1.6, 1.8, top_ - 1.9, h=2.6, w=.8)
    # the child's room: the desk lamp in the window and the first paper plane on the sill
    with K.at(-1.15, -HD / 2 - .32, 3.78, rz=30): C.dart(K, .32)
    with K.at(1.0, -HD / 2 - .02, 3.8): K.tube([(0, 0, 0), (.1, -.06, .5), (-.12, -.1, .8)], .025, col='char', n=5, round=False); K.cyl(.16, .2, at=(-.12, -.12, .68), col='orange', n=12, r2=.05, b=0); K.ball(.07, at=(-.12, -.12, .66), col='lamp', m='led', glow=1, n=2); K.lamp(-.12, -.2, .62, r=3, p=.9, size=.09, halo=1.2); K.spot('desk', -.12, -.2, .62)
# the notebook on the lawn before it: here the machine is half paper, half plywood
NOTE = (17.4, 109.5); NK = .66
with K.on(*NOTE, rz=-7, k=NK): o_ = old('child'); K.bring('child', at=(o_['at'][0] - 42.3, o_['at'][1] + 29.4), h=.04, turn=0, inside=(35.1, -34.3, 49.8, -24.4), only=('static',)); K.solid(0, 1.2, 9.5, 3, h=6)
with K.on(*NOTE, rz=-7, k=NK), K.at(-3.0, 2.0, 2.04 - o_['h'], rz=-3), K.at(0, -5.9, C.THICK):                # on the page in front: the wooden car, long before there was one
    pen = lambda pts, w=.13, col=INK: C.ribbon(K, C.LOW, pts, w, col, .7); round_ = lambda x, y, r, w=.12, n=14: pen([(x + r * cos(i * math.tau / n), y + r * 1.25 * sin(i * math.tau / n)) for i in range(n + 1)], w)
    C.crayon(K, C.LOW, [(-2.55, 2.05), (2.45, 2.10), (2.40, 2.75), (-2.50, 2.70)], '#f8c93f'); C.crayon(K, C.LOW, [(-2.5, 3.72), (1.05, 3.75), (1.0, 4.14), (-2.45, 4.10)], '#f08a5a')
    pen([(-2.6, 2.0), (2.5, 2.05), (2.46, 2.8), (-2.55, 2.74), (-2.6, 1.95)]); pen([(-2.55, 3.68), (1.1, 3.7), (1.06, 4.2), (-2.5, 4.14), (-2.55, 3.64)]); [pen([(x, 2.78), (x + .04, 3.66)]) for x in (-2.25, -1.05, .2, .85)]
    pen([(1.5, 2.8), (1.72, 4.35)]); pen([(1.25, 4.1), (1.48, 4.42), (1.98, 4.45), (2.2, 4.62)], .15); round_(-1.6, 1.45, .62); round_(1.65, 1.5, .62); round_(-1.6, 1.45, .18, n=8); round_(1.65, 1.5, .18, n=8)
    round_(-.45, 5.02, .36, .1, 12); pen([(-.5, 4.58), (-.55, 4.2)], .1); pen([(-.5, 4.45), (.4, 4.3), (1.4, 4.35)], .1)                                                    # somebody drives it already
    for y, l in ((2.3, .7), (3.1, .5), (3.9, .62)): pen([(-3.75, y), (-3.75 + l, y + .03)], .1)
    pen([(-2.5, .38), (2.6, .42)], .08); pen([(-2.2, .56), (-2.5, .38), (-2.2, .2)], .08); pen([(2.3, .6), (2.6, .42), (2.3, .22)], .08)
def book(w, d, h, col):
    """A closed book, its back to the front."""
    for z in (0, h - .035): K.box(w, d, .035, at=(0, 0, z), col=col, b=0)
    K.box(w, .04, h, at=(0, -d / 2 + .02, 0), col=col, b=0); K.box(w - .08, d - .09, h - .07, at=(0, 0, .035), col='paper', b=0)
def beneath(u, v):
    """A point of the notebook on the plan, in its own meters: u along the lines, v away from the wire."""
    with K.on(*NOTE, rz=-7, k=NK), K.at(-3.0, 2.0, 0, rz=-3): return K.point(u, v)
# the lawn falls away toward the road, so the notebook rests on a few thick books
for (u, v), turn_, cols in (((-3.35, -5.55), 9, ('ochre', 'teal')), ((.1, -5.7), -6, ('brick2', 'putty', 'moss')), ((3.35, -5.6), 5, ('teal', 'mustard', 'brick2')), ((3.7, -2.9), 96, ('putty', 'ochre'))):
    x, y, _ = beneath(u, v); g_ = float(ground(x, y)) - .03; each = (float(ground(*NOTE)) + .035 - g_) / len(cols)
    for i, col_ in enumerate(cols):
        with K.at(x, y, g_ + i * each, rz=-10 + turn_ * (1 - .9 * i)): book(1.25 - .1 * i, .86 - .05 * i, each, col_)

# ---------------------------------------------------------------- lawn, orchard, pond, fences
rs = random.Random(5)
for x, y in ((25.5, 114), (24.5, 124.5)): K.tree('oak', x, y, 1.1)
for s_, side in ((183, 15.5), (190, 15), (194, 11.5), (199, 14.5), (202, 10.5), (206, 13), (209, 9.4)): x, y, _, _ = road_at(s_, side); K.tree('cherry' if (s_ % 3) else 'oak', x, y, .95)
for s_, side in ((140, 5.2), (147, 5.6), (189, 5.2), (207, 5.4)): x, y, _, _ = road_at(s_, side); K.tree('bush', x, y, .8)
for x, y in ((-49.3, 114.4), (-52, 113.5), (-47.5, 108.2), (-26.4, 125.5), (-33.6, 125.2)): K.tree('birch', x, y, .95)
for i in range(16):                                                                    # reeds
    a = rs.uniform(150, 330); x, y = -43 + 7.6 * cos(rad(a)), 113 + 4.7 * sin(rad(a)); g_ = ground(x, y)
    for j in range(4): K.tube([(x + j * .14, y + .1 * (j % 2), g_ - .1), (x + j * .17, y, max(g_, 4.4) + rs.uniform(.8, 1.5))], .025, col='moss', n=3, round=False)
def duck(x, y, t_, c1, c2):
    with K.at(x, y, 4.42, rz=t_, k=1.5): K.ball(.2, k=(.8, 1.35, .6), at=(0, 0, .08), col=c1, n=2); K.ball(.1, at=(0, -.25, .3), col=c2, n=2); K.cyl(.03, .1, at=(0, -.33, .29), rot=(90, 0, 0), col='orange', n=6, b=0)
duck(-44.5, 112.2, 30, 'putty', 'teal'); duck(-45.8, 113.2, 60, 'oak', 'oak'); duck(-46.6, 112.2, 45, 'oak', 'oak')
for a, b in ((136.5, 150),):                                                          # a fence along the pond
    for i in range(9):
        s_ = a + (b - a) * i / 8; x, y, _, t_ = road_at(s_, -3.7)
        with K.on(x, y, rz=t_): K.box(.12, .12, 1.0, col='white', b=0); i < 8 and [K.box(.05, (b - a) / 8, .11, at=(0, (b - a) / 16, z), col='white', b=0) for z in (.42, .78)]
x, y, _, t_ = road_at(208.5, -4.2)
with K.on(x, y, rz=t_ - 90): K.box(.1, .1, 1.1, col='walnut', b=0); K.box(.34, .6, .3, at=(0, 0, 1.1), col='navy', b=.04); K.box(.03, .2, .2, at=(.2, .1, 1.3), col='orange', b=0)
with K.at(BASE[0], BASE[1], ground(*BASE), rz=TURN): K.solid(0, 0, 2.0, 0, h=2.4); K.solid(-4.3, 3.6, 11.4, 6.6, h=4)
for x_, y_, t_ in ((-6.0, 109.6, -10), (1.0, 109.0, -6)):
    with K.on(x_, y_, rz=t_): K.solid(0, .3, 1.8, .8, h=2)
for i in range(4, n_, 4):
    p, t_ = on_way((i + .5) * dist[-1] / n_)
    if p[1] < 116.2:
        with K.at(*p, rz=t_): K.solid(0, 0, 2.3, 2.5, h=1.2)
# the trail: somebody has driven something heavy from the road into the yard, more than once, and it was not quite tight
TRAIL = [(-27.6, 131.6), (-31.2, 130.2), (-34.4, 128.0), (-36.9, 125.4), (-38.3, 122.8), (-38.6, 120.4)]; TRAIL = [tuple(p)[:2] for p in ease([Vector((*p, 0)) for p in TRAIL], k=6)]
blocks.use(K, 3); blocks.ruts(TRAIL, seed=5); blocks.drips(TRAIL, n=15); blocks.drips([(-38.9, 119.5), (-38.2, 119.0)], r=(.12, .26), n=4, up=.12)
# where the grass lane leaves the road: two painted stones that make its mouth narrow, and a small board with the wooden car on it. It is a path, not a fork
for side_ in (1.75, -1.75):
    x, y, _, _ = lane_at('soapbox', 11.5 if side_ > 0 else 8.2, side_); K.rock(.42, at=(x, y, ground(x, y) + .1), k=(1, 1, .8), col='white', n=10, b=0, seed=3)
x, y, _, t_ = lane_at('soapbox', 6.5, -3.0); print('from the road: board', round(float(from_road(x, y)), 1), 'stone', round(float(from_road(*lane_at('soapbox', 11.5, 1.75)[:2])), 1))
with K.on(x, y, rz=t_ - 12):
    K.box(.12, .12, 1.7, col='walnut', b=0); K.box(1.5, .08, .8, at=(0, -.1, 1.05), col='pine', m='wood', b=0); K.box(.8, .04, .2, at=(0, -.16, 1.35), col='orange', b=0); K.box(.36, .04, .2, at=(-.1, -.16, 1.55), col='orange', b=0); [K.cyl(.13, .05, at=(u, -.15, 1.33), rot=(90, 0, 0), col='char', n=10, b=0) for u in (-.26, .26)]
def slim(small, back):
    """Screws, nuts and pencil stubs that nobody can see from the road: gone. Letters, lines and lamps stay."""
    u = K.nodes['static']; P_ = np.concatenate(u.P).reshape(-1, 3, 3); m_ = np.concatenate(u.mat).reshape(-1, 3)[:, 0]; k_ = np.round(P_.reshape(-1, 3) / .004).astype(np.int64); _, inv = np.unique(k_, axis=0, return_inverse=True); inv = inv.ravel().reshape(-1, 3); par = list(range(inv.max() + 1))
    def top(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for a, b, c in inv.tolist(): r = top(a); par[top(b)] = r; par[top(c)] = r
    _, g = np.unique([top(a) for a in inv[:, 0].tolist()], return_inverse=True); lo = np.full((g.max() + 1, 3), 1e9); hi = -lo
    for j in range(3): np.minimum.at(lo, g, P_[:, j]); np.maximum.at(hi, g, P_[:, j])
    mid_ = (lo + hi) / 2; deep = (mid_[:, 0] > -6) & (mid_[:, 0] < 9.5) & (mid_[:, 1] > 116.5) & (mid_[:, 1] < 129); size = (hi - lo).max(1); go = (size < np.where(deep, back, small))[g] & ~np.isin(m_, (15, 16)); keep = np.repeat(~go, 3)
    for key in ('P', 'N', 'C', 'gloss', 'glow', 'mat', 'small'): setattr(u, key, [np.concatenate(getattr(u, key))[keep]])
    print('left out', int(go.sum()), 'small triangles')
slim(.23, .55)
# ---------------------------------------------------------------- the one who drew it, ten years old
x, y = -22.4, 110.1; K.figure(x, y, facing(x, y, -14.8, 111.4), k=.92, kid=.35, pose='ground', **{**blocks.YOU, 'top': 'sweater', 'hood': 1}, head=(0, -14, 4), hands=((-.15, -.36, .40), (.18, -.30, .36)), holds=[('board', 1, dict(at=(.02, -.36, .33), nod=48, size=(.40, .30))), ('pencil', -1)]); K.solid(x, y, 1.2, h=2)
print('moving parts', len(K.nodes) - 1, list(K.nodes)); K.save()
