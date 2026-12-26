"""Makes layout.json, the ground of the island: a drowned volcano whose rim rises like a spiral. Plan coordinates in meters, x east, y north."""
import json, math, os
A, S, C, D, SAND, G = 'asphalt', 'snow', 'cobble', 'dirt', 'sand', 'grass'
r1 = lambda v: round(float(v), 1)
B = (10, -35)                                                       # the middle of the bridge of the Finnish town
def ring(cx, cy, r, h, w=2.0, n=16, a0=0): return [[r1(cx + r * math.cos(a0 + 2 * math.pi * i / n)), r1(cy + r * math.sin(a0 + 2 * math.pi * i / n)), h, w, D] for i in range(n)] + [[r1(cx + r * math.cos(a0)), r1(cy + r * math.sin(a0)), h, w, D]]

# ---------------------------------------------------------------- the road
home = [(6, 133, 7.2), (-12, 135, 7), (-30, 132, 6.2), (-48, 132.5, 5), (-65, 128.5, 3.7), (-77, 119, 2.8), (-80, 106, 2.6), (-72, 96, 2.8), (-57, 95, 3.7), (-41, 101, 4.7), (-24, 105.5, 5.3), (-6, 105, 5.6), (14, 102, 5.8), (30, 100.5, 6), (45, 104, 6), (60, 108, 6), (74, 105, 6)]
canyon = [(85, 95.5, 5.8), (87, 82, 5.4), (80, 68, 5), (67, 57.5, 4.7), (59.5, 45.5, 4.4), (48.5, 36, 4.2)]
climb = [(50.5, 11.5, 9.4), (61, 14, 10.3), (73, 10.5, 11.3), (82, 1.5, 12.4), (85.5, -12, 13.1), (84, -27, 13.6), (78, -42, 14.6), (68, -57, 16.6), (54, -70, 18.4), (37, -79, 19.5), (18, -83.5, 19.9), (-2, -85.5, 20), (-20, -87.5, 20.2)]
plan = [(-32, -93, 20.4), (-38.5, -104, 20.7), (-36, -116, 21), (-25, -123, 21.3), (-9, -124, 21.5), (8, -121, 21.7)]
texas = [(26, -118, 21.9), (50, -117.5, 22), (76, -117.5, 22.2), (93, -113, 22.6), (103, -102, 23), (107, -88, 23.6)]
highway = [(108.5, -56, 24.8), (110, -24, 26.1), (111.5, 8, 27.4), (113, 40, 28.6)]
venue = [(112, 51, 29), (106.5, 61.5, 29.4), (97, 68.5, 29.6), (85, 72.5, 29.8), (72, 76, 30), (56, 79.5, 30.3), (38, 80, 30.9)]
city = [(20, 76, 31.6), (3, 69, 32.4), (-15, 66, 33.1), (-32, 68.5, 33.6)]
top = [(-48, 74, 34), (-64, 76, 34.8), (-80, 72, 36), (-91, 62, 37.4), (-94, 49, 38.8), (-88, 37.5, 40.2), (-75, 33, 41.5), (-62, 36, 42.3)]
leg = lambda P, k=A, w=2.6: [[x, y, h, w, k] for x, y, h in P]
road = leg(home) + leg(canyon[:3]) + leg(canyon[3:], S) + [dict(block='finland', at=B, turn=0)] + leg(climb[:4], S) + leg(climb[4:]) + leg(plan) + leg(texas) + leg(highway, w=2.8) + leg(venue) + leg(city) + leg(top)

coast = [(20, 141), (4, 146), (-14, 149), (-34, 144), (-52, 146), (-70, 146), (-88, 143), (-106, 143), (-118, 138), (-117, 128), (-106, 124.5), (-95, 122), (-92, 114), (-93, 105), (-101, 99), (-112, 98), (-121, 91), (-120, 80), (-117, 70), (-123, 58), (-126, 46), (-122, 34), (-115, 22), (-106, 10), (-94, 4), (-80, 7), (-66, 7), (-52, 10), (-36, 14), (-20, 24), (-6, 33.5), (6, 39),
         dict(block='finland', at=B, turn=0),
         (28, -70), (13, -70), (-6, -69.5), (-24, -73), (-42, -70), (-58, -62), (-74, -53), (-90, -44), (-105, -34), (-117, -31), (-121, -39), (-112, -51), (-108, -66), (-110, -82), (-105, -100), (-92, -114), (-74, -124), (-56, -131), (-42, -143), (-24, -149), (-4, -148), (14, -145), (22, -138), (31, -137), (39, -144), (56, -147), (76, -141), (98, -135), (116, -129), (130, -118), (136, -103), (131, -88), (124, -76), (121, -60), (125, -42), (133, -22), (141, -10), (139, 1), (143, 10), (149, 24), (150, 40), (147, 56), (139, 71), (127, 81), (114, 88), (105, 97), (97, 109), (88, 122), (74, 132), (57, 133), (40, 128)]
shore = [dict(at=(-116, 12), r=20, h=30), dict(at=(-100, 5), r=20, h=30), dict(at=(-76, 6), r=17, h=16), dict(at=(-50, 10), r=17, h=8), dict(at=(-26, 20), r=17, h=8), dict(at=(10, -76), r=15, h=12), dict(at=(-10, -76), r=19, h=12), dict(at=(-28, -76), r=14, h=12), dict(at=(-50, -66), r=24, h=11), dict(at=(-82, -48), r=20, h=13), dict(at=(-114, -36), r=22, h=17.5), dict(at=(-108, -66), r=16, h=10), dict(at=(-104, -98), r=24, h=11), dict(at=(-60, -128), r=28, h=13), dict(at=(-14, -147), r=26, h=15), dict(at=(27, -137), r=11, h=2.5), dict(at=(50, -144), r=20, h=17), dict(at=(82, -139), r=20, h=12),
         dict(at=(118, -124), r=30, h=13), dict(at=(126, -72), r=32, h=13), dict(at=(134, -20), r=16, h=9), dict(at=(140, 2), r=12, h=3), dict(at=(146, 28), r=26, h=15), dict(at=(147, 52), r=16, h=11), dict(at=(136, 74), r=24, h=11), dict(at=(110, 92), r=12, h=6), dict(at=(-30, 146), r=26, h=3.2)]

# ---------------------------------------------------------------- side roads
TRACK = (66, -16, 10.6, 13.2)
lanes = dict(
    soapbox=[(-29, 132, 6.2, 1.9, G), (-38.4, 124.8, 5.7), (-46, 119.8, 5.1), (-56, 116.2, 4.5), (-67, 113, 3.7), (-79.5, 109, 2.7)],      # behind the houses of the six cities
    pier=[(-72, 123.8, 3.1, 1.9, 'asphalt'), (-83, 126.3, 2.6), (-96, 126.6, 2.3), (-110, 131, 2.2)],
    campfire=[(-79.5, 103.5, 2.6, 1.8, SAND), (-88, 99, 2.4), (-98, 94.5, 2.2), (-110, 91, 2.1), (-114, 80, 2.1), (-111, 69, 2.1), (-116, 58, 2.1), (-117.5, 49, 2.1)],
    chapel=[(36, 30.5, 4.1, 1.8, S), (33.5, 38.5, 5.4), (24, 43.5, 7.4), (11, 44, 9.6), (-1, 40, 11.4), (-13, 33, 13), (-25, 26.5, 14.2), (-37, 22, 14.9), (-45, 20.5, 15)],
    tracklink=[(84.2, -3.4, 12.7, 2.0, D), (81.5, -9.5, 13), (77.9, -14.6, 13.2), (76.4, -18.6, 13.2)],
    track=ring(*TRACK),
    trackout=[(75.4, -20.8, 13.2, 2.0, D), (76.6, -26.5, 13.3), (81.6, -33.6, 13.9)],
    expedition=[(75.5, 8.6, 11.5, 1.9, D), (84, 8, 13), (92, 12.5, 15.2), (97, 21, 17.5), (95, 31, 19.8), (89, 35, 20.8)],
    snowboard=[(88, 36, 20.8, 2.2, S), (80, 41.5, 18.4), (71, 40.5, 15.8), (65.5, 33, 13.8), (68, 25.5, 12.4), (69, 18.5, 11.4), (64, 13.6, 10.6)],
    wallstreet=[(-21, -87.6, 20.2, 2.4, A), (-40, -84, 20.1), (-58, -76.5, 19.9), (-73, -67, 19.6), (-85, -61, 19.4), (-95, -65.5, 19.3), (-97.5, -80, 19.3), (-91, -96, 19.4), (-77, -108, 19.8), (-59, -115.5, 20.3), (-41, -120.5, 20.8), (-22, -123.6, 21.3)],
    jump=[(-77, -64.6, 19.6, 2.0, D), (-86, -58.6, 19.4), (-95, -52.3, 19.1), (-104.5, -45.6, 18.7), (-116.5, -37.2, 18)],
    warehouse=[(94, -112.5, 22.6, 1.9, D), (104, -115, 22), (114, -113.5, 21), (121, -108, 20.4)],
    loop=[(112.9, 39, 28.5, 2.4, A), (114.2, 49, 28.2), (118, 57.8, 27.6), (124.5, 63, 26.8), (132.4, 62.4, 25.8), (138, 56.3, 24.9), (139, 45, 23.9), (137, 32, 22.8), (134.5, 18, 22), (130, -2, 21.8), (123, -20, 23), (114.5, -36, 24.8), (109.1, -48, 25.1)],
    pencil=[(-94, 50, 38.7, 1.9, G), (-102, 51, 38.4), (-109, 52, 38.2)])
def full(v): w, k = v[0][3], v[0][4]; return [list(p) if len(p) == 5 else [*p, w, k] for p in v]
lanes = {k: full(v) for k, v in lanes.items()}

# ---------------------------------------------------------------- regions, with a name for every pad
P = lambda name, at, w, d, h, rz=0, use='', **k: dict(name=name, at=at, rz=rz, w=w, d=d, h=h, use=use, **k)
regions = [
    dict(id='harbor', climate='coast', ring=(-79.6, 109), **P('quay', (-103, 132.8), 26, 11, 2.2, quay=True), pads=[
        P('yard', (-81, 135.5), 15, 12, 2.6), P('waterfront', (-88, 112.5), 19, 6, 2.2, 90, soft=1.5, quay=True), P('suburb', (-60.5, 105.5), 17, 9, 3.6),
        P('embankment', (-42, 140.2), 20, 8.5, 5.4, soft=2, quay=True), P('terrace', (-51, 126), 14, 6, 5.1), P('hotels', (-62.1, 122.1), 14.5, 6, 3.7, 25)]),
    dict(id='workshop', climate='spring', ring=(-15, 105.5), **P('workshop', (-10, 119.5), 28, 15, 6.6), pads=[P('house', (15, 119), 14, 12, 7), P('garage', (-32, 118.5), 10, 9, 6)]),
    dict(id='market', climate='summer', ring=(56, 107.4), **P('shop', (51, 117.5), 17, 11, 6), pads=[P('school', (35, 113), 12, 11, 6.2), P('depot', (70, 118.5), 16, 12, 6), P('trophies', (52, 96), 10, 6, 6)]),
    dict(id='arctic', climate='winter', soft=2.5, block=True, **P('townmarket', (26.2, -33.1), 13, 9, 2.45), pads=[P('station', (50, 25), 14, 6, 4.8, 8), P('chapel', (-51, 20.5), 11, 9, 15, soft=3)]),
    dict(id='mountains', climate='alpine', ring=(83.4, -1.4), **P('track', (66, -16), 27, 27, 13.2), pads=[P('lift', (66, 3.5), 9, 6, 11.8), P('basecamp', (86, 38.5), 10, 7, 20.8)]),
    dict(id='crossroads', climate='campus', ring=(-10, -86.4), **P('campus', (-17, -105), 30, 18, 20.6), pads=[P('parking', (9, -104), 16, 14, 20.6), P('finance', (-68, -92), 26, 18, 19.6), P('construction', (-30, -134.5), 14, 12, 21.2), P('notebook', (-6, -77.5), 9, 4, 19.8)]),
    dict(id='desert', climate='desert', ring=(66, -117.5), road=True, **P('suburb', (59, -117.5), 56, 32, 22), pads=[P('warehouse', (125, -103), 14, 11, 20.2, -40)]),
    dict(id='hackathon', climate='night', ring=(103.5, 64.2), **P('hall', (94.5, 53.3), 24, 15, 29.4, -35), pads=[P('parking', (110, 72.8), 18, 11, 29.4, -35)]),
    dict(id='city', climate='city', ring=(-14, 66), **P('terrace', (-28, 51), 32, 20, 33.2), pads=[P('storefront', (5, 57), 26, 13, 32.6), P('north', (-13, 76), 20, 7, 32.4)]),
    dict(id='observatory', climate='summit', ring=(-63, 35.6), **P('cabin', (-76, 49.5), 16, 12, 43), pads=[P('dome', (-62, 47), 9, 9, 42.8)])]
found = [dict(id='maproom', at=(-113, 134)), dict(id='garage', at=(-32, 118.5)), dict(id='chapel', at=(-52, 20.5)), dict(id='skilift', at=(66, 3.5)), dict(id='expedition', at=(86, 39)), dict(id='campfire', at=(-118.5, 46)), dict(id='notebook', at=(-6, -77.5)), dict(id='warehouse', at=(125, -103)),
         dict(id='laboratory', at=(-40, 45)), dict(id='telescope', at=(-62, 47)), dict(id='bookshelf', at=(-77, 49)), dict(id='bridge', at=(-109, 52))]

# ---------------------------------------------------------------- hills, walls, valleys
hts = [(x, 92, 8) for x in range(-84, -48, 12)] + [(52, 91, 7), (64, 92, 8), (70, 92, 8)]             # foot of the wall above home
hts += [(x, 97, 7.6) for x in range(-40, 17, 14)] + [(x, 93, 11.2 + w) for x, w in ((-46, 0), (-34, 1), (-22, -1), (-10, 1), (2, 0), (14, 1), (26, -1), (38, 0))] + [(x, 89.5, 15.5 + w) for x, w in ((-48, -3), (-36, 1.5), (-24, -2.5), (-12, 1.5), (0, 0), (12, 1.5), (24, -2.5), (36, 1))]       # the orchard climbs halfway up
hts += [(x, 86, h) for x, h in ((-70, 18), (-58, 13), (-47, 18), (-36, 23), (-25, 17), (-12, 23), (0, 21), (12, 23), (24, 17), (38, 22), (56, 19), (69, 18))]                                      # ribs and two gullies
hts += [(-74, 82, 33), (-58, 82, 34), (-50, 82.5, 30), (-43, 82, 28.5), (-35, 81, 29.5), (-26, 81, 31.5), (-10, 81, 31), (8, 80, 30.8), (22, 83.5, 33.5), (38, 86.5, 34.5), (54, 86, 34.5), (67, 84, 33)]        # its upper edge
hts += [(24, 66, 33.5), (34, 69, 34), (46, 69, 34.5), (58, 67.5, 33.5), (67, 66, 31)]                    # inner lip of the rim: hides the road above from the town below
hts += [(-103, 66, 31), (-105, 40, 33), (-98, 26, 34), (-86, 24, 36), (-68, 26, 35), (-54, 34, 35), (-84, 61.5, 55), (-88, 61, 50), (-81, 63, 52), (-77, 63.5, 46), (-58, 56, 42), (-52, 46, 38)]
hts += [(82, 48, 32), (90, 44, 33), (78, 56, 31), (105.5, 42, 33), (103, 35, 35), (99, 38, 32), (101.5, 21, 28.5), (98, -5, 44), (98.5, -8, 41), (97.5, -1, 39), (101, 6, 33), (96.5, -16, 33), (95.5, -25, 28.5), (92, -37, 34), (90.5, -41, 33), (86, -53, 28.5), (79, -67, 30.5)]        # ridge between valley and highway with the horn
hts += [(66, -82, 29), (52, -91, 29.5), (38, -94, 30), (26, -96, 30)] + [(23, -104, 30), (22, -110, 29), (21, -128, 28), (22, -134, 26)]       # crest that hides Texas, the road passes it in a cut
hts += [(122, 6, 32), (122, -5, 31), (125, 24, 29), (118, -72, 27), (116, -92, 29), (117, -84, 29)]                      # shoulders right of the highway
hts += [(96, 88, 25), (98, 80, 29), (76, 84, 28), (74, 88, 26), (92, 62, 28.5)]                      # both walls of the canyon
hts += [(78, 29, 17), (76, 47, 20), (69, 44.5, 17.5), (62, 38.5, 15.5), (59, 33, 13), (56, 28, 10)]
hts += [(-62, 16, 13), (-60, 23, 24), (-44, 28, 26), (-30, 34, 26), (-18, 41, 27), (-4, 47.5, 27), (10, 50, 27)]                # wall between chapel ledge and city
hts += [(42, -67, 2.5), (42, -63, 1), (46, -63, 4), (46, -59, 2.4), (42, -55, 1.8), (38, -51, 1.9), (34, -47, 1.9), (38, -47, 2.1), (34, -43, 2), (38, -43, 3), (38, -39, 3.8), (38, -35, 4.4), (26, -19, 3.8), (42, -19, 11), (42, -15, 11.7), (42, -11, 11.2), (42, -7, 10.2), (46, -3, 11.8), (14, 29, 2.1)]   # the ground around the finished town as it is today (final_seam.py)
gorge = [(83.5, 97, 5.8), (86.8, 88, 5.6), (86.6, 80, 5.4), (82, 71, 5.2), (75.5, 63.5, 5), (69, 59, 4.9)]
near = lambda x, y: min((math.hypot(a[0] + (b[0] - a[0]) * t / 9 - x, a[1] + (b[1] - a[1]) * t / 9 - y), a[2]) for a, b in zip(gorge, gorge[1:]) for t in range(10))
hts += [(x * 2.5, y * 2.5, near(x * 2.5, y * 2.5)[1] + max(0, near(x * 2.5, y * 2.5)[0] - 5) * .8) for x in range(24, 42) for y in range(20, 42) if near(x * 2.5, y * 2.5)[0] < 7.6]
lakes = [dict(id='ducks', at=(-43, 111.4), rx=7.5, ry=4.5, rz=15, h=4.4), dict(id='frozen', at=(45, 50), rx=10, ry=6.5, rz=25, h=4.4, frozen=True), dict(id='swimmer', at=(54, -46), rx=11, ry=8, rz=-50, h=9.4)]

USE = {
 'harbor/quay': 'Shanghai: the towers on the point, the promenade, and the map room with the globe on its roof at the west tip', 'harbor/yard': 'Shanghai, the old lanes: the shop with the dollar movies, red lanterns; first thing straight ahead when the road comes down', 'harbor/waterfront': 'Vancouver: five sails on the pier, glass towers, seaplane, steam clock', 'harbor/suburb': 'Draper: houses with driveways under the mountain wall',
 'harbor/embankment': 'London by the river: the clock tower and the big wheel', 'harbor/terrace': 'London: a terrace of brick houses', 'harbor/hotels': 'Florida: pastel hotels, across the road from the beach',
 'workshop/workshop': 'The open workshop: machines, drawings, seismometer, the arm that reaches over the road; open to both sides, north to the start and south to the ring', 'workshop/house': 'Childhood home, garden to the east', 'workshop/garage': 'The garage (discovery): door on the west side, toward the pond, away from both roads',
 'market/shop': 'Row of shops, candy stand, vending machine', 'market/school': 'Elementary school with its playground', 'market/depot': 'E-commerce depot, belts, delivery trucks; its last lamp is the last light before the canyon', 'market/trophies': 'First trophy case, one place empty; inner side of the bend, so that everybody passes it at 10 m',
 'arctic/townmarket': 'Part of the finished town', 'arctic/station': 'Small train station, one lamp, rails that end in the snow', 'arctic/chapel': 'Chapel on its ledge above the bay (discovery); nothing playful within 30 m',
 'mountains/track': 'Running track, lap board, finish line, tiny runner', 'mountains/lift': 'Valley station of the ski lift', 'mountains/basecamp': 'Tent, Patagonia overlook, top station of the lift',
 'crossroads/campus': 'Campus: library, lecture hall, desk with the life goals', 'crossroads/parking': 'Parking lot with the old pickup', 'crossroads/finance': 'Model of the financial district, towers up to 20 m, water on three sides behind it', 'crossroads/construction': 'Unmarked construction site right at the road: scaffolding, behind it the glass water lab', 'crossroads/notebook': 'Bench with the open notebook on the edge above the bay (discovery)',
 'desert/suburb': 'Two rows of identical houses, 5 m clear on both sides of the road, poles, phones, sales truck, office at the east end', 'desert/warehouse': 'The closed warehouse (discovery), behind the last house, open side to the sea',
 'hackathon/hall': 'Convention center: entrance and glass to the road, dark windowless back to the valley; second trophy case beside the stage', 'hackathon/parking': 'Parking lot, few cars at midnight, arrival court of the exit',
 'city/terrace': 'Main terrace: three or four buildings in the back, belts in front; the laboratory stands at its south-west corner', 'city/storefront': 'Storefront building and warehouse, first building on the left after the bare rim', 'city/north': 'Low offices on the outer side, at most 6 m high: the summit looks over them to the market',
 'observatory/cabin': 'Cabin with the bookshelf, door and window to the last ring', 'observatory/dome': 'Observatory dome and telescope'}
for r in regions:
    r['use'] = USE[r['id'] + '/' + r['name']]
    for p in r['pads']: p['use'] = USE[r['id'] + '/' + p['name']]
S_ = [0, 132, 210, 300, 525, 672, 828, 925, 1160, 1242, 1344]
chapters = [dict(id=i, **{'from': a, 'to': b}) for i, a, b in zip(['harbor', 'workshop', 'market', 'arctic', 'mountains', 'crossroads', 'desert', 'hackathon', 'city', 'observatory'], S_, S_[1:])]     # road meters, they touch each other
signs = [dict(id='billboard', at=(122, 44), foot=28, w=10, d=1, up=9, faces='south', note='The hackathon billboard, straight ahead at the end of the highway'), dict(id='winner', at=(44, 86.5), foot=34, w=10, d=1, up=8, faces='east', note='Drawn only when the hackathon is won'),
         dict(id='considered', at=(-24, -127), foot=21, w=2, d=1, up=2, faces='west', note='I considered it. Stands where wallstreet comes back'), dict(id='jump', at=(-79, -61), foot=19.6, w=2, d=1, up=2, faces='east', note='Could cause severe damage. On its back: Prob not.')]
gate = dict(at=(-48, 74), s=1242, note='Two leaning rocks, 6 m apart. Behind them no lamp, no pole, no sign')
finale = dict(eye=(-185, 70, 92), look=(5, -6, 2), fov=42, note='Last picture: cabin in front, the whole life behind it')
json.dump(dict(name='The amphitheater', idea='A drowned volcano. The road follows the warm outer coast, slips through a canyon into the cold bowl, climbs its rows like the rows of a theater and ends on the highest point of the rim.',
    coast=coast, shore=shore, road=road, lanes=lanes, regions=regions, discoveries=found, heights=hts, lakes=lakes, bridges=[{'on': 'road', 'from': (99, 67.3), 'to': (69, 76.8)}, {'on': 'road', 'from': (3.2, -33.6), 'to': (18.8, -33.1)}],
    start=(6, 133), summit=(-67, 55), opening=dict(eye=(-186, 266, 231), look=(-10, 28, 0)), opening_phone=dict(eye=(-215, 310, 270), look=(-5, 16, 0), fov=62), chapters=chapters, signs=signs, gate=gate, finale=finale), open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'layout.json'), 'w'))
