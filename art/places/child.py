"""Childhood, 0 to 18. A child's desk has grown into the meadow: an open notebook is the stage, and the machine drawn in it is halfway to being real.

The drawing is my own, traced line by line. Its upper half stands on the page that is being turned, its lower half lies on the page in front.
From left to right the pencil lines turn into plywood, copper and a battery, and the real things stand where they are drawn.
"""
import sys; sys.path.insert(0, __file__.rsplit('/places', 1)[0])
from parts import *
from island import ground, road_at

COPPER, PLY, BOX, INK, PAPER, PRINT = '#c9703a', '#dfb57c', '#c79a62', '#33343f', '#f6efdd', '#9dbbd6'


# ---------- paper ----------
def emit(k, P, N, C, m='plain', gloss=0, glow=0):
    """Hand over triangles that already have their own normals and colors."""
    W = np.array(k.stack[-1]); P = np.asarray(P, float).reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]; N = np.asarray(N, float).reshape(-1, 3) @ np.linalg.inv(W[:3, :3]); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9
    u, full = k.cur, lambda v, t='f': np.full(len(P), v, t); C = lin(C) if isinstance(C, str) else np.asarray(C, float)
    u.P.append(P.astype('f')); u.N.append(N.astype('f')); u.C.append(np.broadcast_to(C, (len(P), 3)).astype('f')); u.gloss.append(full(gloss)); u.glow.append(full(glow)); u.mat.append(full(MATERIALS[m], 'u1')); u.small.append(full(k.is_small, '?'))

def fan(a, b, c, d): return np.stack([a, b, c, a, c, d], -2)             # quads as triangles

def bent(path, rolls=(), wave=0):
    """A sheet of paper that only bends the way paper can. path: (distance along the sheet, angle in degrees) pairs. rolls: corners that curl up, as (u, t, direction in degrees, radius).
    Gives a function (u, t) -> points and normals."""
    s = np.linspace(-.5, path[-1][0] + .5, 1200); a = np.radians(np.interp(s, *zip(*path))); run = lambda f: np.r_[0, np.cumsum(f[:-1]) * (s[1] - s[0])]; V, Z = run(np.cos(a)), run(np.sin(a)); V, Z = V - np.interp(0, s, V), Z - np.interp(0, s, Z)
    def place(U, T):
        H = wave * np.sin(U * 1.9 + 1) * np.sin(T * 1.5 + .4) if wave else np.zeros_like(U)
        for u0, t0, way, r in rolls:
            c, q = math.cos(math.radians(way)), math.sin(math.radians(way)); d = np.maximum((U - u0) * c + (T - t0) * q, 0); g = r * np.sin(d / r) - d
            U, T, H = U + c * g, T + q * g, H + r * (1 - np.cos(d / r))
        b = np.interp(T, s, a); return np.stack([U, np.interp(T, s, V) - np.sin(b) * H, np.interp(T, s, Z) + np.cos(b) * H], -1)
    def sheet_at(U, T):
        U, T = np.broadcast_arrays(np.asarray(U, float), np.asarray(T, float)); e = .012; n = np.cross(place(U + e, T) - place(U - e, T), place(U, T + e) - place(U, T - e)); return place(U, T), n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-12)
    return sheet_at

def paper(k, S, us, ts, back=False, col=PAPER):
    """The sheet itself, cut only where it bends. back: also its other side."""
    P, N = S(*np.meshgrid(us, ts, indexing='ij')); c = lambda A: (A[:-1, :-1], A[1:, :-1], A[1:, 1:], A[:-1, 1:]); emit(k, fan(*c(P)), fan(*c(N)), col, 'cloth')
    if back: B = P - N * .02; emit(k, fan(*c(B)[::-1]), -fan(*c(N)[::-1]), lin(col) * .94, 'cloth')

def ribbon(k, S, q, w=.07, col=INK, piece=.6, lift=.014, m='plain', glow=0):
    """A drawn line on a sheet. Every straight stretch is a piece of its own, so that each one becomes one pull of the brush."""
    q = np.asarray(q, float)
    for i, (a, b) in enumerate(zip(q, q[1:])):
        L = np.hypot(*(b - a))
        if L < 1e-3: continue
        d = (b - a) / L; side = np.array([-d[1], d[0]]) * w / 2; n = max(1, math.ceil(L / piece)); a = a - d * w * .3; b = b + d * w * .3
        for j in range(n): p, r = a + (b - a) * j / n, a + (b - a) * (j + 1) / n; P, N = S(*np.array([p - side, r - side, r + side, p + side]).T); P = P + N * lift; emit(k, fan(*P), fan(*N), lin(col) * rng.uniform(.93, 1.09), m, glow=glow)

def ruled(k, S, w, h, step=.62, margin=None, width=.035):
    """Printed squares, and the red line at the side."""
    for i in range(1, round(w / step)): ribbon(k, S, [(-w / 2 + i * w / round(w / step), .02), (-w / 2 + i * w / round(w / step), h - .02)], width, PRINT, .5, .006)
    for i in range(1, round(h / step)): ribbon(k, S, [(-w / 2 + .02, i * h / round(h / step)), (w / 2 - .02, i * h / round(h / step))], width, PRINT, 1.1, .006)
    if margin is not None: ribbon(k, S, [(margin, .02), (margin, h - .02)], width * 1.3, '#e58d86', .5, .009)

@contextmanager
def on(k, S, u, t):
    """Work on a sheet: x to the right, z up the sheet, and -y straight out of it."""
    (o, n), a = S(u, t), S(u + .05, t)[0] - S(u - .05, t)[0]; x, y = Vector(a).normalized(), -Vector(n); M = Matrix((x, y, x.cross(y))).transposed().to_4x4(); M.translation = Vector(o)
    k.stack.append(k.stack[-1] @ M)
    try: yield k
    finally: k.stack.pop()

def strokes(name): return [(float(w), np.array([[float(v) for v in p.split(',')] for p in points])) for w, *points in (s.split() for s in DRAWING[name].split('|'))]

def ink(k, S, name, to, w=.07, keep=None, **kw):
    """A part of the drawing on a sheet. to(x, y) turns pixels of the drawing into (u, t). keep(x, y) leaves out what has already become real."""
    for weight, p in strokes(name):
        runs = [p]
        if keep:
            n = [max(1, math.ceil(l / 6)) for l in np.hypot(*np.diff(p, axis=0).T)]; f = np.concatenate([a + (b - a) * np.arange(i)[:, None] / i for a, b, i in zip(p, p[1:], n)] + [p[-1:]]); ok = np.array([keep(x, y) for x, y in f])
            if not ok.all(): cut = np.flatnonzero(np.diff(ok.astype(int))) + 1; runs = [r[sorted({*range(0, len(r), 9), len(r) - 1})] for r, o in zip(np.split(f, cut), np.split(ok, cut)) if o[0] and len(r) > 1]
        for r in runs: ribbon(k, S, np.stack(to(r[:, 0], r[:, 1]), 1), w * weight ** .6, **kw)


# The drawing, as strokes in pixels of the photo: line weight, then points. x to the right, y down.
DRAWING = dict(
    v2=('1.1 1330,109 1179,111 1096,119 1039,130 987,148 890,190 856,210 823,237 783,283 756,326 745,359 736,408 739,440 749,486 770,556 780,574 803,598|0.8 847,610 916,628 949,634|0.9 1249,151 1282,166 1307,168 1347,164|1 1248,140 1228,137 '
        '1187,124 1132,126 1060,142 977,171 906,213 826,288 796,318 774,347 769,357 766,371|0.6 917,186 878,220 818,284|1 1345,184 1306,181 1177,139 1147,139 1096,146 1047,159 976,190 932,222 856,303 837,337 839,339 856,335|1.4 1330,194 '
        '1255,184 1175,153 1114,160 1056,174 989,201 966,232 960,254 958,279 960,342 968,381 972,388 997,391 1158,396 1287,396 1323,389 1331,382 1336,367 1320,195|0.8 1333,184 1343,245 1343,308 1347,351 1352,358 1359,360 1386,340|0.8 1352,187 '
        '1357,304 1362,316|0.7 1372,191 1377,210 1377,297 1380,307|1.1 951,411 966,409 1004,412 1349,406 1362,402 1373,390 1380,373 1382,355|0.6 1318,392 1345,386 1362,368|1 1349,165 1358,162 1366,165 1369,176 1364,183 1357,186 1349,184 '
        '1349,165|0.7 1339,164 1348,152 1367,151|0.9 1252,139 1316,139 1320,143 1321,154 1314,156 1279,149 1252,139|0.9 1387,100 1380,110 1379,153 1388,230 1393,240 1400,230 1403,214 1403,141 1399,109 1387,100|0.9 1422,105 1418,110 1414,124 '
        '1414,172 1416,211 1423,217 1431,212 1434,198 1434,138 1431,110 1428,105 1422,105|0.8 1458,122 1449,128 1445,154 1443,196 1451,204 1460,197 1466,159 1466,131 1462,124 1458,122|0.8 1483,145 1476,150 1473,165 1476,180 1482,186 1487,183 '
        '1491,167 1489,151 1483,145|0.9 1399,274 1395,285 1402,372 1405,382 1412,387 1417,379 1416,348 1407,289 1399,274|0.8 1429,286 1423,287 1421,299 1428,361 1435,369 1441,360 1440,329 1435,298 1429,286|0.8 1460,300 1452,306 1451,332 '
        '1455,350 1461,356 1467,351 1467,331 1463,306 1460,300|0.8 1481,312 1476,319 1476,336 1479,341 1485,342 1490,338 1490,322 1486,313 1481,312|0.9 1362,316 1375,307 1397,312|1.2 1362,316 1384,318 1386,335 1383,341 1360,361|0.7 1366,354 '
        '1381,355 1390,346|0.7 1408,236 1408,255 1404,263|1.2 1436,244 1430,257 1433,265 1431,271|0.6 1464,232 1469,240 1467,276|0.6 1490,215 1493,235 1492,262 1483,275|0.8 885,260 879,264 882,287 884,290 893,290 895,284 885,260|0.8 889,265 '
        '922,262 925,259 925,249|0.8 925,262 928,279 914,274 908,264|0.6 896,280 912,275|0.8 931,281 959,285|1 1040,180 1042,223 1019,232 983,254 971,266 963,286 965,307 974,331 967,356 971,372 978,382|1.1 858,330 888,397 921,451 967,544|0.6 '
        '899,414 949,553|1.2 860,601 884,593 937,566 952,552 967,544|1.1 749,380 748,392 753,407 860,601|0.7 749,380 855,334|1.5 951,411 939,418 934,433 938,448 952,463 950,478 952,495 965,514 970,528 968,551 979,589 967,631|1 842,375 852,386 '
        '853,392 814,406|0.9 831,425 832,428|0.9 876,415 866,416 863,420 863,425 870,436 867,442 856,445 841,440|0.9 900,451 880,474 905,469|0.9 884,501 864,518 884,522|0.7 887,533 885,537|0.7 896,551 901,536 906,533 909,535 899,544|0.7 922,546 '
        '927,545 922,546'),
    v2label='1.5 1230,442 1264,492 1279,431|1.5 1298,434 1313,428 1328,430 1338,437 1346,451 1347,466 1341,479 1326,492 1311,498 1364,494',
    v1=('1.7 434,714 456,686 485,664 535,634 615,609 674,599 738,601 796,611 832,621 884,643 916,666 930,684|1.3 435,713 465,688 503,666 541,653 572,648 611,647 650,652 698,665 744,683|1.5 744,683 751,670 774,652 790,644 819,636 847,634 869,637 '
        '884,643 906,659|1.3 744,683 744,714 748,733 772,779 796,808 806,829 811,853 817,957 811,972 798,983|1.9 434,714 414,775 409,800 406,831 407,881 412,912 424,947 429,975 452,1030 458,1060 476,1090 534,1134 593,1162 630,1167 657,1160 '
        '666,1133 666,1102 659,1055 656,945 650,918 640,904 583,881 570,880 560,891 563,922 595,1053 617,1165|1 577,960 596,977 622,976 644,965 654,945|1 590,987 633,986 647,1000 655,1021|1.1 595,1049 613,1055 630,1054 642,1049 656,1038|1 '
        '607,1077 616,1063 635,1057 646,1060 658,1072|1.4 574,842 572,749 576,723 583,705 595,689 606,684 627,681 654,685 692,696 716,707 719,729 729,756 764,804 779,831 786,860 788,884 782,907 775,921 765,929 752,931 714,915 671,886 '
        '575,837|0.9 591,796 596,777 609,762 664,734 668,726 669,700|1.2 632,753 632,784 660,821 717,858 785,894|1.3 643,905 688,927 722,948 793,982 839,982 875,977 879,969 881,930 874,852 887,819 913,781|0.9 757,616 687,612 679,616 672,627 '
        '722,640 734,627 757,616|0.9 739,643 756,631 782,620|0.7 698,615 690,629|0.7 714,616 703,634|1.8 926,689 920,675 903,660 889,657 874,649 850,643 823,652 798,675 783,697 778,735 785,756 804,780 835,797 861,794 890,781|1.4 898,665 883,658 '
        '865,660 839,675 817,702 811,730 821,761 845,781 872,786 907,772|1.2 911,680 899,675 868,679 851,692 843,714 847,741 865,764 889,776 913,768|1.1 906,692 895,699 883,712 880,723 882,739 885,747 897,758 919,760 926,756 931,748 938,730 '
        '938,717 928,696 906,692|0.9 931,686 948,704 951,720 945,744 932,763|1 879,722 915,727'),
    v1label='1.3 788,1039 820,1095 837,1037|1.4 847,1053 869,1035 872,1094|1.4 844,1092 900,1091',
    triangle=('1.3 362,237 390,269 450,366 463,402 463,409 458,414 437,418 406,418 271,410 262,404 260,396 264,382 333,257 348,240 362,237|1.1 353,261 366,272 398,333 434,382 438,392 434,399 351,403 319,398 294,400 279,395 280,387 327,301 343,265 '
        '353,261|1 350,307 345,347 347,360 352,372 362,375 367,372 371,361 373,342 370,322 362,304 356,302 350,307|0.8 348,399 353,389 359,386 368,391 373,401'),
    battery=('1.4 806,1478 876,1470 948,1470 1041,1478 1127,1480 1218,1478 1231,1481 1237,1486 1241,1498 1246,1547 1247,1650 1241,1680 1230,1692 1216,1695 1081,1691 967,1702 904,1702 855,1708 814,1708 810,1701 807,1601 798,1530 799,1498 806,1478|0.7 '
        '800,1553 700,1501 605,1433 525,1365 497,1336 467,1296|0.7 806,1690 689,1634 626,1597 567,1557 518,1514 462,1456 422,1407 367,1329'),
    volts=('1.3 846,1546 894,1551 898,1552 900,1554 894,1579 880,1612 859,1647|1 936,1630 932,1640|1.2 1011,1544 988,1549 975,1555 969,1561 970,1566 976,1570 999,1575 1008,1580 1015,1585 1018,1592 1016,1600 1006,1612 993,1620 978,1623|1.4 '
        '1072,1547 1088,1574 1114,1624 1118,1629 1120,1630 1126,1623 1143,1583 1164,1540 1175,1522 1196,1500'),
    dial=('1.1 1632,1518 1606,1518 1583,1524 1570,1529 1557,1541 1548,1555 1542,1576 1526,1603 1523,1644 1527,1664 1536,1686 1562,1708 1612,1723 1654,1725 1684,1714 1713,1696 1728,1681 1742,1638 1744,1606 1736,1580 1712,1554 1667,1525 '
        '1632,1518|1.2 1640,1550 1611,1551 1578,1570 1567,1594 1557,1631 1564,1659 1585,1682 1608,1692 1638,1698 1672,1691 1691,1680 1703,1662 1709,1632 1708,1604 1692,1574 1668,1559 1640,1550|1.5 1574,1571 1645,1608|1.5 1564,1604 1625,1631|1.4 '
        '1645,1610 1634,1621 1634,1636 1645,1645 1661,1644 1670,1633 1668,1615 1662,1610 1645,1610|1.5 1671,1625 1709,1642|1.6 1665,1642 1710,1662'),
    arrowline=('1.3 1564,228 1546,247 1538,262 1554,285|1 1536,263 1555,266 1572,275 1583,287 1590,301 1596,337 1591,364 1582,396 1566,431 1547,462 1490,525 1404,605 1368,651 1340,695 1314,742 1295,794 1284,860 1289,899 1307,940 1324,960 1350,979 '
        '1476,1020 1599,1053 1654,1064 1743,1067 1766,1083 1780,1105 1779,1118 1766,1127'),
    bubble='1 478,422 551,445 609,455 648,470 664,481 673,492 678,506 679,527 676,547 670,555 650,563 620,568 560,597 480,650 457,680|1.1 252,465 258,604 279,725 299,782 309,794 352,785 380,767 417,730',
    spiral=('0.9 945,1262 937,1248 919,1227 893,1215 827,1206 810,1210 784,1228 769,1246 750,1284 747,1306 752,1331 762,1347 781,1364 808,1375 828,1377 841,1376 864,1367 900,1344 914,1326 922,1308 928,1285 926,1272 906,1252 868,1230 844,1224 '
        '828,1222 813,1226 795,1238 781,1252 771,1277 770,1296 776,1315 785,1330 799,1342 827,1353 862,1348 889,1326 903,1300 905,1262|1 872,1263 860,1245 850,1238 834,1234 818,1236 806,1244 798,1254 792,1268 792,1289 805,1320 815,1328 836,1334 '
        '867,1333 873,1330 874,1325|1 867,1291 863,1270 853,1258 844,1252 830,1254 819,1261 813,1268 808,1280 809,1291 815,1306 834,1318 855,1315 864,1304 867,1291|1.4 810,1270 826,1272 843,1283|1.4 804,1294 829,1295|1.3 843,1283 846,1318|1.2 '
        '843,1283 857,1304 863,1308|1.2 843,1283 866,1280|1 843,1283 853,1257|1.1 843,1283 824,1305 825,1314'),
    ring=('1.6 1450,715 1424,716 1397,722 1375,734 1361,748 1353,760 1346,783 1343,815 1347,842 1354,862 1366,883 1387,910 1407,928 1446,944 1475,947 1505,944 1539,929 1570,898 1581,880 1585,864 1582,821 1571,789 1550,748 1487,719 1473,715 '
        '1450,715|1.6 1458,755 1430,768 1408,793 1404,817 1409,842 1424,871 1438,887 1453,897 1481,902 1508,897 1529,885 1543,866 1548,842 1543,817 1528,788 1509,766 1490,757 1458,755|1 1499,756 1467,747 1418,749 1401,756 1389,775 1387,838 '
        '1392,868 1411,906 1441,925|0.6 1529,775 1562,811 1567,824 1568,837 1565,855 1556,871 1542,886 1520,900|0.6 1466,764 1476,773 1490,779 1507,804 1515,824 1520,850 1514,890 1500,913 1483,934 1460,942|1.7 1558,725 1554,744 1579,732|1.5 '
        '1552,746 1561,750 1577,750|0.9 1602,718 1597,725 1597,733 1602,742 1609,744 1615,739 1615,728 1609,720 1602,718|1 1629,737 1630,737|1 1639,702 1636,714 1655,728 1652,736 1641,745|0.8 1701,709 1687,712 1688,717 1694,718 1704,711|0.8 '
        '1716,704 1708,711 1715,711 1719,708 1720,705 1714,702|0.8 1726,690 1742,720|0.8 1729,693 1738,692 1743,697 1743,702 1737,709|0.8 1752,694 1753,705 1764,718|0.8 1751,697 1759,692 1765,695 1766,702 1760,709|0.8 1776,691 1783,696|0.8 '
        '1785,683 1790,692|0.8 1788,685 1800,683 1803,692'))


# ---------- tools ----------
@contextmanager
def loose(k, name, x=0, y=0, z=0, parent=None):
    """A piece that can move, resting exactly here."""
    M = k.stack[-1] @ Matrix.Translation((x, y, z)); M = k.rest(k.nodes[parent]).inverted() @ k.rest() @ M if parent else M; at, turn, s = M.decompose()
    with k.node(name, tuple(at), tuple(math.degrees(a) for a in turn.to_euler()), parent):
        with k.at(k=s.x): yield k

@contextmanager
def along(k, a, b):
    """Whatever is drawn upward runs from a to b. Gives the length."""
    a, b = Vector(a), Vector(b); d = b - a; k.stack.append(k.stack[-1] @ Matrix.Translation(a) @ Vector((0, 0, 1)).rotation_difference(d).to_matrix().to_4x4())
    try: yield d.length
    finally: k.stack.pop()

def helix(r0, r1, h, turns, n=14, start=0):
    """Points of a coil that climbs h along z while its radius goes from r0 to r1."""
    m = round(turns * n); return [((r0 + (r1 - r0) * i / m) * math.cos(start + i * math.tau / n), (r0 + (r1 - r0) * i / m) * math.sin(start + i * math.tau / n), h * i / m) for i in range(m + 1)]

def bar(k, a, b, r=.05, col='steel', m='metal', n=6, **kw): k.tube([a, b], r, col=col, m=m, n=n, round=False, **kw)

def wall(y=0):
    """An upright plane as a sheet, to write on boxes and boards."""
    return lambda U, T: (np.stack([U, np.full_like(U, y), T], -1), np.broadcast_to((0., -1., 0.), np.shape(U) + (3,)))

def write(k, name, w, at=(0, 0, 0), col=INK, thick=.07, S=None, **kw):
    """A part of the drawing in the same hand, w meters wide and centered on `at`, on an upright face."""
    p = np.concatenate([q for _, q in strokes(name)]); lo, hi = p.min(0), p.max(0); s = w / (hi[0] - lo[0]); mid = (lo + hi) / 2; ink(k, S or wall(at[1]), name, lambda x, y: (at[0] + (x - mid[0]) * s, at[2] + (mid[1] - y) * s), thick, col=col, **kw)

def pencil(k, L=4, r=.18, col='mustard', down=False, chew=0, point=INK, seed=1, eraser=True):
    """A six-sided pencil that stands on its end, or sticks in the ground by its point (down). chew: teeth marks near the end."""
    q = random.Random(seed); slope = 3.0; cone = r * slope; tip = .34; foot = 3.6 * r if eraser else 0
    with k.at(0, 0, L if down else 0, rx=180 if down else 0):
        ring = lambda z, f=1., d=0: [(r * f * math.cos(math.radians(a + d)), r * f * math.sin(math.radians(a + d)), z) for a in range(0, 360, 60)]
        side = [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)]
        P = ring(foot) + [(x, y, L - cone + (.10 if i % 2 else -.10) * r * 0) for i, (x, y, _) in enumerate(ring(0))]; k.mesh(P, side, col=col, m='wood', smooth=0, gloss=.35)
        k.mesh(ring(L - cone) + ring(L - cone * tip, tip), side, col='#ecc893', m='wood', smooth=0); k.mesh(ring(L - cone * tip, tip) + [(0, 0, L)], [(i, (i + 1) % 6, 6) for i in range(6)], col=point, smooth=0, gloss=.4)
        if eraser: k.cyl(r * 1.02, foot * .5, (0, 0, foot * .5), col='gold', m='metal', gloss=.6, n=10, b=0); k.cyl(r * .95, foot * .5, (0, 0, 0), col='#e08f88', b=r * .3, seg=2, n=10)
        for i in range(chew):                               # bare wood where a tooth went through the paint
            with k.at(0, 0, foot + r * (1 + 2.2 * i + q.uniform(0, .8)), rz=q.choice((30, 90, 150, 210, 270, 330))): k.ball(r * .30, (r * .80, 0, 0), k=(.35, .8, 1.7), col='#ecc893', n=1, m='wood')

def block(k, w, d, h, at=(0, 0, 0), rot=(0, 0, 0), col='cream', m='wood', leave=('bottom',), top=(1, 1), **kw):
    """A crisp box standing on `at`, without the faces that nobody will ever see."""
    x, y = w / 2, d / 2; P = [(-x, -y, 0), (x, -y, 0), (x, y, 0), (-x, y, 0)]; P += [(a * top[0], b * top[1], h) for a, b, _ in P]
    faces = dict(front=(0, 1, 5, 4), right=(1, 2, 6, 5), back=(2, 3, 7, 6), left=(3, 0, 4, 7), top=(4, 5, 6, 7), bottom=(3, 2, 1, 0)); k.mesh(P, [f for n, f in faces.items() if n not in leave], at, rot, col, m=m, smooth=0, keep=True, **kw)

def dart(k, s=1, col=PAPER):
    """A folded paper plane that flies toward -y."""
    nose, tail, keel = (0, -.72 * s, 0), .52 * s, -.20 * s
    for q in (1, -1):
        w, f = (q * .46 * s, tail, .07 * s), (q * .05 * s, tail, 0)
        for P, c in (((nose, w, f), 1), ((nose, f, (0, tail, keel)), .93)):
            a, b, e = (np.array(p) for p in P); n = np.cross(b - a, e - a); n = n if (n[2] > 0) == (c == 1) and c == 1 else (n if n[0] * q > 0 else -n); T = np.array([a, b, e]) if np.dot(np.cross(b - a, e - a), n) > 0 else np.array([a, e, b]); emit(k, T, np.tile(n, (3, 1)), lin(col) * c, 'cloth'); emit(k, T[::-1] - n / np.linalg.norm(n) * .012, np.tile(-n, (3, 1)), lin(col) * c * .96, 'cloth')


# ---------- the notebook ----------
HALF, THICK, near = 3.1, .30, lambda a, b, d=.16: np.arange(a, b, d)       # half the width of a page, how thick the notebook is
UP = bent([(0, 0), (.15, 0), (1.85, 74), (3.2, 76), (4.3, 74), (5, 62)], [(-2.62, 4.52, 135, .26)], .02)      # the page that is being turned
LOW = bent([(0, 0), (4.4, 0)], [(-2.62, .48, 225, .28), (2.66, .44, 315, .24)], .008)                           # the page in front
upper = lambda x, y: (HALF + (x - 1380) * .0056, 4.80 - (y - 20) * .0056)                                     # the second try, V2, is the big one
warning = lambda x, y: (-2.97 + (x - 252) * .0051, 3.98 - (y - 234) * .0051)
first = lambda x, y: (-2.55 + (x - 405) * .0042, 3.95 - (y - 598) * .0042)                                    # V1
lower = lambda x, y: (.62 + (x - 1022) * .0036, .30 + (1708 - y) * .0036)                                     # what is drawn at the bottom of the page

def out_of(S, u, t, d=0):
    """A point d in front of a page, in the space of the notebook."""
    p, n = S(u, t); return tuple(float(v) for v in p + n * d + ((0, .2, THICK + .015) if S is UP else (0, -4.6, THICK + .01)))

def notebook(k):
    across, side = np.linspace(-HALF, HALF, 11), [*near(-3.1, -2.2), *near(2.3, 3.1)]
    for y0, y1 in ((-4.62, -.12), (.12, 4.72)):
        y = (y0 + y1) / 2; block(k, 2 * HALF + .30, y1 - y0 + .10, .09, (0, y + (-.05 if y < 0 else .05), 0), col='navy', m='cloth'); block(k, 2 * HALF - .02, y1 - y0 - .16, THICK - .09, (0, y, .09), col='cream', m='cloth', leave=('top', 'bottom'))
    with k.at(0, -4.6, THICK + .01): paper(k, LOW, np.unique(np.r_[across, side]), np.unique(np.r_[near(0, .96), np.linspace(.96, 4.4, 6)])); ruled(k, LOW, 2 * HALF, 4.4, margin=-2.76)
    with k.at(0, .2, THICK): paper(k, bent([(0, 0), (4.4, 0)]), across, np.linspace(0, 4.4, 8)); ruled(k, bent([(0, 0), (4.4, 0)]), 2 * HALF, 4.4, margin=-2.76)
    with k.at(0, .2, THICK + .015): paper(k, UP, np.unique(np.r_[across, near(-3.1, -2.2)]), np.unique(np.r_[0, near(.15, 1.95), np.linspace(1.95, 4.3, 5), near(4.3, 5.0), 5]), back=True); ruled(k, UP, 2 * HALF, 5, margin=-2.76)
    n = 12; pitch = (2 * HALF - .3) / n; k.tube([(-HALF + .15 + pitch * i / 9, .25 * math.cos(i * math.tau / 9), THICK + .03 + .25 * math.sin(i * math.tau / 9)) for i in range(n * 9 + 1)], .032, col='steel', m='metal', gloss=.7, n=5, round=False)      # the wire that holds it together

def machine(k):
    """V2, the second try. Pencil on the left, plywood and copper on the right."""
    with k.at(0, .2, THICK + .015):
        ink(k, UP, 'triangle', warning, .10); ink(k, UP, 'bubble', warning, .06); ink(k, UP, 'v2', upper, .075, keep=lambda x, y: not (x > 1112 and 95 < y < 416) and x < 1340); ink(k, UP, 'v2label', upper, .085)
        for id, u, t, w, h in (('title', .35, 4.60, 5.0, .55), ('note', -1.78, 2.20, 2.30, 1.69), ('tazer', 1.62, 1.72, 2.10, .894)):      # the small handwriting
            with on(k, UP, u, t): k.panel(id, w, h, (0, -.045, 0))
        X, Z = lambda x: (x - 1230) * .0056, lambda y: (260 - y) * .0056
        with on(k, UP, *upper(1230, 260)):
            over = [(1075, 121), (1100, 118), (1173, 112), (1247, 109), (1335, 109)]; under = [(1075, 168), (1100, 163), (1140, 155), (1173, 152), (1200, 162), (1243, 180), (1273, 188), (1307, 193), (1320, 197)]
            right = [(1348, 118), (1383, 190), (1387, 345), (1380, 385), (1367, 402), (1353, 412), (1183, 416), (1130, 415)]; inside = [(1328, 267), (1337, 347), (1337, 367), (1317, 392), (1250, 393), (1130, 392)]
            cut = lambda line, x: [(x, float(np.interp(x, *zip(*line))))] + [p for p in line if p[0] > x + 6]
            for i in range(3):                              # three thick layers of plywood, each one a little less finished than the last
                x0 = 1095 + i * 42; line = cut(over, x0) + right[:-1] + [(x0 + 34, 415), (x0 + 24, 391)] + inside[:-1][::-1] + cut(under, x0 + 12)[::-1]
                k.slab([(X(x), Z(y)) for x, y in line][::-1], .13, (0, -.065 - i * .13, 0), col=(PLY, '#b9824a', PLY)[i], m='wood', b=0, smooth=20)
            k.mesh([(X(x), -.394, Z(y)) for x, y in ((1244, 139), (1326, 135), (1328, 162))], [(0, 1, 2)], col='char', keep=True, smooth=0); coils(k, X, Z)
        with on(k, UP, *upper(1215, 128)):                  # a clamp keeps the layers together while the glue dries
            k.tube([(0, .02, .34), (0, -.72, .34), (0, -.72, -.08)], .055, col='orange', m='metal', gloss=.35, n=5, round=False); k.cyl(.035, .42, (0, -.86, -.02), (-90, 0, 0), 'steel', m='metal', gloss=.7, n=6, b=0); k.cyl(.09, .05, (0, -.45, -.02), (-90, 0, 0), 'steel', m='metal', gloss=.6, n=8, b=0)

def coils(k, X, Z):
    """Two coils that face each other. Between them it sparks."""
    y = -.20
    for cy, x0, x1, r0, r1 in ((166, 1396, 1487, .44, .16), (333, 1408, 1484, .36, .14)):
        with k.at(X(1372), y, Z(cy), ry=90):
            L = X(x1) - X(1372); k.lathe([(.17, 0), (.17, .10), (.10, .13), (.17, .17), (.17, .22), (.07, .27), (.07, L + .04)], col='white', n=10, gloss=.6, smooth=30); k.ball(.10, (0, 0, L + .09), col=COPPER, n=1, m='metal', gloss=.8)
            with k.at(0, 0, X(x0) - X(1372)): k.tube(helix(r0, r1, X(x1) - X(x0), 3.4, 13, 2.2), .05, col=COPPER, m='metal', gloss=.8, n=5, round=False)
    for i, zig in enumerate((((1410, 228), (1402, 244), (1413, 256), (1406, 274)), ((1440, 218), (1430, 241), (1443, 254), (1432, 282)), ((1470, 212), (1477, 236), (1465, 252), (1472, 296)))):
        with loose(k, f'arc{i + 1}', 0, y, 0): k.tube([(X(a), 0, Z(b)) for a, b in zig], .028, col='signal', m='led', glow=1, n=4, round=False)
    k.spot('arc', X(1438), y, Z(252)); k.lamp(X(1436), y - .1, Z(252), 5, 'signal', .7, .06, .8)

def stage(k):
    """What stands and lies on the page in front."""
    with k.at(0, -4.6, THICK + .01):
        ink(k, LOW, 'v1', first, .075); ink(k, LOW, 'v1label', first, .08); ink(k, LOW, 'battery', lower, .07)
    z = THICK + .015
    with k.at(.62, -3.88, z): battery(k)
    with k.at(.95, -2.55, z, rx=-5): tower(k)
    with k.at(2.45, -3.62, z, rz=8): dial(k)
    with k.at(1.95, -1.25, z + .34, rx=50, rz=-10):         # half a millimeter of copper wire, as far as the drawing goes
        for i, (r, h) in enumerate(((.40, -.05), (.49, -.05), (.44, .04), (.53, .03))): k.tube([(r * math.cos(a), r * math.sin(a), h) for a in (j * math.tau / 16 for j in range(16))], .048, col=COPPER, m='metal', gloss=.75, n=5, round=False, closed=True, j=.06)
        k.tube([(.53, .05, .03), (.76, .1, .10), (.72, -.24, .22)], .03, col=COPPER, m='metal', gloss=.75, n=5)
        for a in (60, 200): k.box(.26, .10, .24, (.465 * math.cos(math.radians(a)), .465 * math.sin(math.radians(a)), -.01), (0, 0, a), 'cream', b=0, mid=True, m='cloth')
    foot = out_of(UP, *upper(1330, 413), .20)               # a short pencil holds the wooden half up
    with along(k, (2.35, -.75, z - .02), (foot[0], foot[1], foot[2] - .01)) as L: pencil(k, L, .11, 'blue', eraser=False)
    for s, col, y0 in ((1, 'red', 176), (-1, 'black', 338)):   # and the battery feeds the coils
        a = (.62 + s * .52, -3.88, z + .92); lug = lambda y, d: out_of(UP, *upper(1366, y), d)
        k.tube([a, (a[0] + .10, a[1] + .06, a[2] + .26), (a[0] + .42, a[1] + .30, a[2] + .02), (1.72 + s * .10, -2.9, z + .06), (1.72 + s * .16, -1.9, z + .05), (2.62 + s * .13, -.72, z + .06), (2.80 + s * .12, -.05, z + .10), out_of(UP, 2.80 + s * .10, 1.35, .10), out_of(UP, 2.86 + s * .08, 2.2, .30), lug(390, .46 + s * .03), lug(y0 + 30, .47), lug(y0, .44)], .042, col=col, gloss=.45, n=5)
        with on(k, UP, *upper(1366, y0)): block(k, .12, .14, .22, (0, -.44, -.08), col=col, m='plain')
    tip = out_of(UP, *upper(1492, 252), .20); P = [(1.30, -.90, z + .03), (1.75, -1.10, z + .30), (2.55, -1.42, 1.0), (3.45, -1.35, 1.75), (4.12, -.85, 2.55), (4.38, -.10, 3.10), (tip[0] + .52, tip[1] - .10, tip[2] + .08), (tip[0] + .22, tip[1], tip[2])]
    with loose(k, 'arrow'):                                 # "Tazer or what?" The long arrow leaves the page and lights up
        k.tube(P, .05, col='orange', m='led', glow=.8, n=6); e = P[-1]
        for dz, dx in ((.30, .30), (-.32, .26)): k.tube([e, (e[0] + dx, e[1] - .02, e[2] + dz)], .05, col='orange', m='led', glow=.8, n=6, round=False)
    k.lamp(e[0] + .25, e[1] - .3, e[2], 4, 'orange', .4, .05, .4); bar(k, (P[3][0], P[3][1], z), P[3], .03); bar(k, (P[5][0], P[5][1], -.4), P[5], .03)

def battery(k):
    """7.5 volts, with a comma, as it was written."""
    block(k, 1.60, .72, .10, col='char', m='plain'); block(k, 1.52, .64, .56, (0, 0, .10), col='orange', m='plain', leave=('top', 'bottom')); block(k, 1.60, .72, .14, (0, 0, .66), col='char', m='plain', leave=())
    write(k, 'volts', 1.12, (-.02, -.322, .385), 'cream', .10)
    for s, col in ((1, 'red'), (-1, 'black')): k.cyl(.16, .05, (s * .52, 0, .80), col=col, n=12, b=0); k.cyl(.09, .16, (s * .52, 0, .80), col='steel', m='metal', gloss=.7, n=10, b=0)
    k.tube([(-.24, 0, .78), (-.22, 0, .98), (0, 0, 1.06), (.22, 0, .98), (.24, 0, .78)], .05, col='black', m='cloth', n=5)
    for i in range(4): k.box(.08, .03, .08, (.36 + i * .12, -.345, .69), col='signal' if i < 3 else 'graph', b=0, m='led' if i < 3 else 'plain', glow=1 if i < 3 else 0)      # three quarters full

def pancake(k, r0, r1, turns):
    """A flat coil on a wooden cross."""
    for a in (20, 110): k.box(r1 * 2 + .10, .08, .06, (0, 0, -.10), (0, 0, a), 'oak', b=0, m='wood')
    k.tube(helix(r0, r1, 0, turns, 15), .048, col=COPPER, m='metal', gloss=.8, n=5, round=False)

def tower(k):
    """The coil tower. Its second coil is off, as the note on the page says it should be."""
    k.cyl(.075, 1.36, (0, 0, .34), col='oak', m='wood', n=8, b=0)
    for a in (90, 210, 330):
        with k.at(rz=a): k.tube([(.03, 0, .50), (.10, 0, .28), (.42, 0, .0)], .05, col='oak', m='wood', n=5, round=False)
    with k.at(0, 0, .66, ry=3): pancake(k, .20, .80, 3.2)
    with k.at(0, 0, 1.02, ry=-2, rz=50): pancake(k, .20, .60, 2.3)
    for a in (20, 110): k.box(.80, .07, .05, (0, 0, 1.33), (0, 0, a), 'oak', b=0, m='wood')                      # the empty bracket
    k.lathe([(.05, -.07), (.24, -.07), (.33, 0), (.24, .07), (.05, .07)], (0, 0, 1.72), col=COPPER, m='metal', gloss=.8, n=16); k.ball(.13, (0, 0, 1.86), col=COPPER, m='metal', gloss=.85, n=1)
    with k.at(-.80, .10, .47, rz=20, ry=70): pancake(k, .16, .44, 2)                                             # here it is

def dial(k):
    """The dial from the lower corner of the page."""
    block(k, .80, .40, .20, col='walnut'); r = .46
    with k.at(0, 0, .60, rx=78):
        k.lathe([(r * .9, -.12), (r * 1.12, -.08), (r * 1.12, .10), (r * .90, .10), (r * .90, .05), (0, .05)], col='steel', m='metal', gloss=.6, n=20); k.cyl(r * .90, .02, (0, 0, .045), col='white', b=0, n=20)
        for i in range(5): a = math.radians(205 - i * 58); k.cyl(.042, .02, (r * .72 * math.cos(a), r * .72 * math.sin(a), .064), col='signal' if i < 4 else 'ember', m='led', glow=.9, n=6, b=0)
        with loose(k, 'dial', 0, 0, .09): k.box(r * 1.40, .11, .03, (0, 0, 0), (0, 0, -27), 'char', b=0, m='plain'); k.cyl(.10, .06, (0, 0, .01), col='gold', m='metal', gloss=.7, b=0, n=10)


def build():
    k = Kit('child')
    with k.at(43.0, -29.1, 2.42, rz=-29, rx=5): notebook(k); machine(k); stage(k)
    k.save()


if __name__ == '__main__': build()
