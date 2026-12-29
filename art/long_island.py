"""Extend the roads BETWEEN the original painted sets.

Supply the packed world from revision 229bf4b as the first argument. No
Blender export or re-quantisation of the village is needed. Coordinates
throughout the layout are east, south and the driving grid is in metres.
"""
from pathlib import Path
import json, sys, gzip, hashlib, subprocess
import numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.optimize import minimize
from scipy.spatial import Delaunay
from scipy import ndimage
from PIL import Image, ImageDraw

base = Path(__file__).parent
src = Path(sys.argv[1])
out = base.parent / 'public' / 'world'
read = lambda file: json.loads((src / (file + '.json')).read_text())
data = read('island')
packed = read('places')
zones = json.loads((base / 'districts.json').read_text())
offset = np.array([row[-2:] for row in zones])
line = np.asarray(data['road'])
road = np.zeros((7801, 4))
for i, (_, _, a, b, start, dx, dz) in enumerate(zones):
    road[int(start*2):int((start+b-a)*2)+1] = line[int(a*2):int(b*2)+1] + [dx,dz,0,0]

# The guide posts are only on unoccupied land. End tangents and stationing
# are fixed so the transition to each original street is imperceptible.
links = [
 (128,510,[[-99,-213],[-75,-204],[-77,-179],[-100,-174],[-133,-185],[-151,-167],[-145,-157],[-99,-152],[-69,-164],[-52,-187]]),
 (569,770,[[55,-193],[69,-210],[53,-237],[41,-259],[57,-274],[80,-268],[89,-247]]),
 (834,939,[[185,-213],[187,-194],[169,-177]],[168,-146,6.1,2.85],[.52,.854]),
 (939,1069,[[171,-126],[159,-103],[143,-85],[126,-75],[105,-78]]),
 (1312,1445,[[86,-18],[106,-39],[123,-40],[128,-21],[112,-3],[118,6]]),
 (1545,1820,[[102,106],[105,130],[143,139],[153,156],[143,174],[112,176],[70,151],[36,143]]),
 (1968,2300,[[-13,207],[-10,227],[-39,244],[-66,248],[-74,268],[-51,281],[-14,270],[20,261],[52,265],[77,249],[89,226]]),
 (2404,2670,[[198,168],[185,146],[190,107],[184,74],[196,55],[213,46],[228,60],[224,86],[234,99]]),
 (2854,3031,[[190,-81],[178,-95],[192,-114],[222,-119],[238,-137],[222,-159],[189,-154]],[168,-146,29.45,2.85],[-.99,.14]),
 (3031,3250,[[130,-151],[107,-158],[87,-141],[93,-115],[77,-99],[52,-101],[48,-125]]),
 (3332,3806.5,[[-71,-133],[-84,-114],[-108,-100],[-144,-102],[-174,-123],[-215,-117],[-232,-88],[-224,-58],[-217,-31],[-185,-19],[-136,-19],[-106,-29],[-85,-58],[-99,-78],[-121,-82]])
]
def norm(x): return np.linalg.norm(x,axis=-1)
def unit(x): return x / norm(x)
def smooth(x):
    t = np.clip(x,0,1)
    return t*t*(3-2*t)
def stations(p): return np.r_[0, np.cumsum(norm(np.diff(p,axis=0)))]
def lay(a, b, guides, end=None, heading=None):
    first,last=round(a*2),round(b*2)
    if end: road[last]=end
    start,finish=road[[first,last],:2]
    u=unit(start-road[first-1,:2])
    v=unit(np.array(heading)) if end else unit(road[last+1,:2]-finish)
    length=b-a
    goal=np.array(guides,float).ravel()
    def curve(p):
        q=np.vstack([start,p.reshape(-1,2),finish])
        steps=stations(q)
        return CubicSpline(steps,q,bc_type=((1,u),(1,v))), steps[-1]
    def evaluate(p,full=False):
        c,span=curve(p)
        t=np.linspace(0,span,int(length*(8 if full else .4)))
        xy=c(t)
        dist=stations(xy)
        if full: return np.stack([np.interp(np.linspace(0,dist[-1],last-first+1),dist,col) for col in xy.T],1)
        dx,dz=c(t,1).T
        ax,az=c(t,2).T
        curvature=np.abs(dx*az-dz*ax)/(dx*dx+dz*dz)**1.5
        return ((dist[-1]-length)**2*200 + ((p-goal)**2).sum()*.025 +
            (np.maximum(0,curvature-.121)**2).sum()*3e4 + np.sum(curvature**2)*8)
    if '--design' in sys.argv:
        best=minimize(evaluate,goal,method='L-BFGS-B',options={'maxiter':250,'ftol':1e-8})
        stakes[str(a)]=best.x.reshape(-1,2).round(5).tolist()
    xy=evaluate(np.array(stakes[str(a)]).ravel(),True)
    road[first:last+1,:2]=xy
    along=np.linspace(0,length,last-first+1)
    y0,y1=road[[first,last],2]
    slope0=(y0-road[first-1,2])*2
    slope1=0 if end else (road[last+1,2]-y1)*2
    mid={
      128:[[66,4.1],[104,3.05],[189,3.05],[265,9.4]],
      569:[[78,11.75],[153,7.35]],1312:[[51,15.2],[98,13.2]],
      1545:[[90,12.4],[196,19.8]],1968:[[77,17.35],[190,12.5]],
      2404:[[83,19.8],[164,22.25]],2854:[[75,29.6],[133,29.45]],
      3031:[[44,29.45],[111,34.7]],3332:[[133,41.1],[247,31.6],[363,25.2],[432,33.55]]
    }.get(a,[])
    xyh=np.array([[0,y0],[3,y0+slope0*3],*mid,[length-3,y1-slope1*3],[length,y1]])
    road[first:last+1,2]=PchipInterpolator(*xyh.T)(along)
    half=2.85+0*along
    if a not in [834,939,1312,2854]:
        left=length-along
        half-=.75*smooth((left-1)/6)*smooth((47-left)/8)
    if a==128: half-=.75*smooth((along-1)/6)*smooth((51-along)/8)
    for t,w in [(along,road[first,3]),(length-along,road[last,3])]:
        half+=(w-2.85)*(1-smooth(t/7))
    road[first:last+1,3]=half
    print(a,b,'length %.2f'%stations(xy)[-1],'max grade %.3f'%np.max(abs(np.diff(road[first:last+1,2]))*2),'guide stakes',best.x.reshape(-1,2).round(2).tolist()) if '--design' in sys.argv else None
survey=base/'guideposts.json'
stakes={} if '--design' in sys.argv else json.loads(survey.read_text())
for link in links: lay(*link)
if '--design' in sys.argv:
    survey.write_text(json.dumps(stakes,indent=1)+'\n')
    print(road[440:680:20,:2].round(1))

laneZone=dict(soapbox=0,pier=0,campfire=0,chapel=3,river=3,tracklink=4,track=4,trackout=4,expedition=4,snowboard=4,wallstreet=5,jump=5,warehouse=6,loop=7,pencil=9)
for name,lane in data['lanes'].items():
    lane['line']=(np.array(lane['line'])+[*offset[laneZone[name]],0,0]).round(3).tolist()
# The old lane past the chalk outline now lies in the harbour, so give
# the garage a short paved drive off the original workshop street.
drive=np.array([road[1020,:3],[-29.4,-203.2,5.49],[-28.6,-211.45,5.99],[-26.55,-214.66,6],[-23.65,-215.3,6]])
path=CubicSpline(stations(drive),drive)(np.linspace(0,stations(drive)[-1],200))
sampleAt=stations(path[:,:2])
pad=np.array([np.interp(np.linspace(0,sampleAt[-1],round(sampleAt[-1]*2)+1),sampleAt,a) for a in path.T]).T
data['lanes']['garage']={'kind':'cobble','line':np.column_stack((pad,np.full(len(pad),1.86))).round(3).tolist()}

def grow(coast):
    x,z=coast.T
    b=np.hypot(np.maximum(0,np.maximum(-32.8-x,x-45.2)),np.maximum(0,np.maximum(-59.4-z,z-74.6)))
    k=1+smooth((np.hypot(x,z)-72)/30)*smooth((b-15)/42)
    return coast*k[:,None]
border=grow(np.array(data['coast']))
def report():
    from shapely.geometry import LineString,Polygon
    from shapely.ops import substring
    line=LineString(road[:,:2]); land=Polygon(border).buffer(0)
    image=Image.new('RGB',(1280,1280),'#163448')
    d=ImageDraw.Draw(image)
    pts=lambda a:[tuple(r) for r in ((np.array(a)[:,:2]+320)*2)]
    d.polygon(pts(border),fill='#8cb287')
    for n,lane in data['lanes'].items(): d.line(pts(lane['line']),fill='#883ffd',width=3)
    for a,b,*_ in links:
        d.line(pts(road[round(a*2):round(b*2)+1]),fill='#fff3bf',width=8)
    for _,_,a,b,start,*_ in zones:
        d.line(pts(road[round(start*2):round((start+b-a)*2)+1]),fill='#bb5657',width=8)
    for i in range(0,7801,100):
        x,z=pts([road[i]])[0]
        d.text((x,z),str(i/2),fill='black',anchor='mm')
    for r in data['regions']:
        p=offset[[z[0] for z in zones].index(r['id'])]+r['at']
        x,z=pts([p])[0];d.text((x,z),r['id'],fill='white',anchor='mm')
    image.save(src.parent/'guide.png')
    from scipy.spatial.distance import cdist
    x=road[::4,:2];dist=cdist(x,x)
    ii=np.arange(len(x));dist[np.abs(ii[:,None]-ii)<11]=900
    for i,j in zip(*np.where(np.triu(dist<10))):
        if min(abs(i*2-939),abs(i*2-3031))>=20:
            print('tight!',i*2,j*2,dist[i,j]);dist[max(0,i-20):i+21,max(0,j-20):j+21]=900
            if np.count_nonzero(dist<10)>40:break
    direction=np.unwrap(np.arctan2(*np.gradient(road[:,:2],axis=0).T))
    curve=np.abs((direction[8:]-direction[:-8])/4)
    print('bend',1/curve.max(),(curve.argmax()+4)/2,'length',line.length,'Outside coast',line.difference(land).length)
    for name,l in data['lanes'].items():
        xy=LineString(np.array(l['line'])[:,:2]);c=line.intersection(xy)
        if not c.is_empty:print(name,str(c)[:100])
if '--design' in sys.argv:
    report()
    sys.exit()

def move(at, zone):
    dx,dz=offset[zone]
    at[0]=round(at[0]+dx,5)
    at[-1]=round(at[-1]+dz,5)

knots=np.array([p for _,_,a,b,start,_,_ in zones for p in [(a,start),(b,start+b-a)]])
distance=lambda s: round(np.interp(s,*knots.T),3)
for k,region in enumerate(data['regions']):
    move(region['at'],k)
    region.update(from_=zones[k][1],ring=distance(region['ring']))
    region['from']=region.pop('from_')
    move(data['places'][region['id']]['at'],k)
for lake,k in zip(data['lakes'],[1,3,4]): move(lake['at'],k)
for d,k in zip(data['discoveries'],[0,1,3,4,4,0,5,6,8,9,9,9]): move(d['at'],k)
move(data['start'],0)
move(data['summit'],9)
data.update(road=road.round(3).tolist(),length=3900,size=640,n=2048,coast=border.round(3).tolist(),
    opening={'eye':[-365,530,459],'look':[-10,28,0]},
    surface=[[0,'asphalt'],[232,'wood'],[317,'asphalt'],[1094,'snow'],[1137,'asphalt'],[1152,'snow'],[1224.5,'cobble'],[1300,'snow'],[1363,'asphalt'],[1445,'snow'],[1478.5,'asphalt']])
# Deck geometry lives with the bridge masonry, the floor follows each
# half-metre section. A car below the viaduct still reads the valley floor.
bridges=[(232,317),(2987,3075)]
data['bridges']=bridges
on_road=np.arange(len(road))*.5
on_deck=np.logical_or.reduce([(on_road>a)&(on_road<b) for a,b in bridges])
old=np.logical_or.reduce([(on_road>=s)&(on_road<=s+b-a) for _,_,a,b,s,_,_ in zones])
# An OR of boxes in the coordinate system of the model, with a soft apron.
# The river's 15 m apron also includes the original causeway and chapel.
blocks=[
 [(-122,-148,26,-124),(-119,-134,-63,-99),(-93,-115,-58,-96),(-125,-106,-85,-47),(-106,-100,-77,-78)],
 [(-53,-131,13,-97)],
 [(22,-126,79,-96),(70,-107,84,-95)],
 [(-32.8,-59.4,45.2,74.6),(-55,-32,27,-16),(35,-59,62,-16),(61,-78,86,-48)],
 [(54,-39,92,32),(45,21,85,57),(56,38,90,67)],
 [(-112,57,-24,122),(-67,83,10,137),(-31,75,35,100)],
 [(22,102,99,134),(84,87,129,120)],
 [(77,-78,135,-39),(108,-44,131,73),(68,-79,107,-69)],
 [(-47,-79,29,-48)],
 [(-106,-80,-56,-32),(-87,-78,-45,-46),(-117,-56,-81,-47)]]
def gap(x,z,k):
    return np.minimum.reduce([np.hypot(np.maximum(0,np.maximum(l-x,x-r)),np.maximum(0,np.maximum(t-z,z-b))) for l,t,r,b in blocks[k]])

def save(name,v):
    (out/name).write_text(json.dumps(v,separators=(',',':')))
for edge in np.flatnonzero(np.diff((road[:,3]<2.4)&~old)):
    data['surface'].append([float((edge+1)/2),'cobble' if road[edge+1,3]<2.4 else 'asphalt'])
data['surface'].sort()
if '--road' in sys.argv:
    save('island.json',data)
    sys.exit()

# Reuse the packed pieces with new local origins. The delta-coded vertices,
# normals and baked light of the houses never pass through a second bake.
places=packed['places']
district={row[0]:k for k,row in enumerate(zones)}
district.update(london=0,vancouver=0,shanghai=0,frame=0,campfire=0,newyork=5,snowtown=3)
for name,entry in places.items():
    if not name.startswith('ch_') and name!='spans': continue
    if name=='ch_between':continue
    k=district.get(name[3:],7)
    dx,dz=offset[k]
    nodes=entry['nodes']
    for node,attrs in nodes.items():
        if node!='static' and not attrs.get('parent'):
            move(attrs['at'],k)
    for key in ['windows','panels','spots','solids','lamps','floors']:
        for v in entry.get(key,[]):
            if v.get('node','static')=='static': move(v['at'],k)
    for tier in ['big','fine']:
        for number in nodes['static'].get(tier,[]):
            piece=entry[tier]['pieces'][number]
            move(piece['lo'],k)
            move(piece['hi'],k)
    for act in entry.get('acts',[]):
        for value in ['when','until']:
            if isinstance(act.get(value),(float,int)): act[value]=distance(act[value])
        # Free animations (the chair loop and the car trolley) use the
        # same east, north, height coordinates as ordinary model paths.
        for field in ('points','ring','way'):
            for p in act.get(field,[]):
                p[0]+=dx
                p[1]-=dz
        if act['do']=='path':
            # The lab sits on the high bank now. Keep the low turn of the
            # drone's flight well above the roof of a car on the forecourt.
            if name=='ch_city' and act['node']=='drone':
                for p in act['points']:p[2]=max(p[2],37.8)
            if act['node']=='head':act['points']=[[round(x,2),round(-z,2),round(y,2)] for x,z,y,_ in road[4:-4:10]]
        if act['node'].startswith('way_'):
            # A new continuous route trace replaces the baked miniature.
            for key in act['keys']: key.update(show=0,light=0)
# The old connecting bluffs would cut across the new lanes. Birds and rock
# formations in this area are provided by the countryside kit instead.
places.pop('ch_between')

def remove_driveway_car(frame):
    """The short island shipped the wooden car and both axles in the
    driveway pack. Keep just the scenery. Delta coding restarts at each
    piece, so the static geometry and baked light can be copied verbatim.
    """
    if 'woodcar' not in frame['nodes']:
        return
    big = frame['big']
    pieces = big['pieces']
    path = big['file'].split('?')[0]
    raw = gzip.decompress((src / path).read_bytes())
    assert set(frame['nodes']) == {'static', 'woodcar', 'woodcar_f', 'woodcar_b'}
    static = frame['nodes']['static']
    keep = static['big']
    columns = []
    start = 0
    for key, count in [('nv', 21), ('ni', 3)]:
        offsets = [0]
        for piece in pieces:
            offsets.append(offsets[-1] + piece[key])
        for _ in range(count):
            columns.extend(raw[start + offsets[i]:start + offsets[i+1]] for i in keep)
            start += offsets[-1]
    assert start == len(raw)
    binary = gzip.compress(b''.join(columns), compresslevel=9, mtime=0)
    (out / path).write_bytes(binary)
    big.update(pieces=[pieces[i] for i in keep], bytes=len(binary),
               file=path + '?' + hashlib.sha256(binary).hexdigest()[:8])
    static['big'] = list(range(len(keep)))
    frame['nodes'] = {'static': static}
    frame['acts'] = [act for act in frame['acts'] if act['node'] == 'static']

remove_driveway_car(places['ch_frame'])

def remove_old_relief(harbor):
    """The new Andes follow the walker's original trail. The last static
    piece also contains the Patagonia sign and a distant dock. Copy those
    two runs without changing their positions, lighting or materials.
    """
    # Follow the trail's heading while keeping the hiker upright on the climb.
    next(a for a in harbor['acts'] if a['node']=='walker')['flat']=True
    big=harbor['big']
    path=big['file'].split('?')[0]
    raw=gzip.decompress((src/path).read_bytes())
    pieces=big['pieces']
    last=pieces[-1]
    assert harbor['nodes']['static']['big'][-1]==len(pieces)-1
    assert (last['nv'],last['ni'])==(7288,12156)
    nv=sum(p['nv'] for p in pieces)
    ni=sum(p['ni'] for p in pieces)
    assert len(raw)==21*nv+3*ni
    # The old spires, glacier, trees and steppe came first. One final
    # summit was packed separately between the sign and the dock.
    keep=np.r_[5478:5950,6058:7288]
    split=nv-last['nv']
    data=np.frombuffer(raw,dtype='u1',count=21*nv).reshape(21,nv)
    v=data[:,split:].astype('i8')
    result=v[:,keep].copy()
    def decode(delta):
        return np.cumsum((delta>>1)^-(delta&1))
    def encode(points):
        d=np.diff(points,prepend=0)
        return (d<<1)^(d>>63)
    for k in (0,2,4):
        points=decode(v[k]+(v[k+1]<<8))[keep]
        d=(np.diff(points,prepend=0)+32768)%65536-32768
        z=(d<<1)^(d>>15)
        result[k],result[k+1]=z&255,z>>8
    for k in (*range(6,16),18):
        result[k]=np.diff(np.cumsum(v[k])[keep],prepend=0)&255
    # Indices refer to vertices within this piece. Cut whole triangles
    # and re-index them contiguously, starting at the sign's first point.
    faces=np.frombuffer(raw,dtype='u1',offset=21*nv).reshape(3,ni)
    head=ni-last['ni']
    lo,mid,hi=faces[:,head:].astype('i8')
    lookup=np.full(last['nv'],-1)
    lookup[keep]=np.arange(len(keep))
    tris=lookup[decode(lo+(mid<<8)+(hi<<16))].reshape(-1,3)
    assert np.all((tris>=0).all(axis=1)|(tris<0).all(axis=1))
    z=encode(tris[tris[:,0]>=0].reshape(-1))
    verts=np.concatenate((data[:,:split],result.astype('u1')),axis=1)
    indices=np.concatenate((faces[:,:head],np.array([z,z>>8,z>>16]).astype('u1')),axis=1)
    last.update(nv=len(keep),ni=len(z),hi=[-82.314,7.636,-213.42])
    blob=gzip.compress(verts.tobytes()+indices.tobytes(),compresslevel=9,mtime=0)
    (out/path).write_bytes(blob)
    big.update(bytes=len(blob),file=path+'?'+hashlib.sha256(blob).hexdigest()[:8])

remove_old_relief(places['ch_harbor'])

def remove_old_exit(hall):
    """Keep the hall, prize board and bridge, without the old floating exit.

    In the original export piece 5 is the sketched roads. Piece 6 combines
    a detached rail, the real bridge and a sign spanning a now absent road.
    The bridge is a contiguous run, so keep its original quantised corners,
    including all the baked lighting. See split.py for the column layout.
    """
    big=hall['big']
    path=big['file'].split('?')[0]
    raw=gzip.decompress((src/path).read_bytes())
    pieces=big['pieces']
    assert hall['nodes']['turned']['big']==[5] and pieces[6]['nv']==2860 and pieces[6]['ni']==6276
    nv=sum(p['nv'] for p in pieces)
    ni=sum(p['ni'] for p in pieces)
    assert len(raw)==21*nv+3*ni
    def trimmed(k, stride, start, keep, end):
        a=sum(p[k] for p in pieces[:5])
        b=sum(p[k] for p in pieces[:6])
        c=b+pieces[6][k]
        return [bytearray(raw[i:i+a]+raw[i+b+keep:i+b+end]+raw[i+c:i+stride])
                for i in range(start,start+stride*(21 if k=='nv' else 3),stride)]
    v=trimmed('nv',nv,0,392,665)
    faces=trimmed('ni',ni,21*nv,708,1287)
    # Restart each delta stream at the newly first vertex. Each of the
    # following vertices and triangles keeps its previous difference.
    a=sum(p['nv'] for p in pieces[:5])
    b=a+pieces[5]['nv']
    column=lambda k:raw[k*nv+b:k*nv+b+393]
    for k in (0,2,4):
        q=sum((x>>1)^-(x&1) for x in (l+(h<<8) for l,h in zip(column(k),column(k+1))))
        q=(q+32768)%65536-32768
        zig=(q<<1)^(q>>15)
        v[k][a],v[k+1][a]=zig&255,zig>>8
    for k in (*range(6,16),18):
        v[k][a]=sum(column(k))&255
    for col in faces:
        col[sum(p['ni'] for p in pieces[:5])]=0
    bridge=pieces[6]
    bridge.update(nv=273,ni=579,origin=bridge['lo'],lo=[200.72,16.4,-80.95],hi=[210.88,30.96,-71.33])
    del pieces[5],hall['nodes']['turned']
    hall['nodes']['static']['big']=[i-1 for i in hall['nodes']['static']['big']]
    hall['acts']=[q for q in hall['acts'] if q['node']!='turned']
    for key in ('lamps','solids'):
        hall[key]=[q for q in hall[key] if not (q['node']=='static' and q['at'][0]<160)]
    packed=gzip.compress(b''.join(v+faces),compresslevel=9,mtime=0)
    (out/path).write_bytes(packed)
    big.update(bytes=len(packed),file=path+'?'+hashlib.sha256(packed).hexdigest()[:8])

remove_old_exit(places['ch_hackathon'])
# The bell response at the top travels along these pools of lamplight.
# Group the original lanterns by chapter and spread them over its new link.
obs=places['ch_observatory']
chapters=['harbor','home','arctic','arctic2','mountains','crossroads','desert','hackathon','hackathon2','city','observatory']
edges=[2,417,939,1137,1335,1714,2190,2582,2806.5,3031,3463,3895]
for name,a,b in zip(chapters,edges,edges[1:]):
    node='way_'+name
    origin=obs['nodes'][node]['at']
    lamps=[p for p in obs['lamps'] if p['node']==node]
    for lamp,u in zip(lamps,np.linspace(a,b,len(lamps),endpoint=False)):
        x,z,y,_=road[round(u*2)]
        lamp['at']=np.round(np.array([x,y+1,z])-origin,3).tolist()
for i,piece in enumerate(places['lakes']['big']['pieces']):
    if i==1:
        for key in ['lo','hi']:move(piece[key],4)
    else: # two disconnected lake surfaces share the first piece
        piece['leftBank']=offset[1].tolist()
        piece['lo'][2]+=offset[1,1]
        piece['origin']=[-51.95,4.4,-117.206]
# Match the old trees to the district that carries their ground. The trees
# on the inter-town links are planted separately with clearance from the road.
for name in ['grove','north']:
    trees=[]
    for spot in places[name]['spots']:
        x,y,z=spot['at']
        near,k=min((float(gap(x,z,j)),j) for j in range(10))
        if gap(x,z,3)<=15:k,near=3,0
        if near<3:
            move(spot['at'],k)
            trees.append(spot)
    places[name]['spots']=trees

N=2048
size=640
unit=size/N
coords=(np.arange(N,dtype='f')+.5)*unit-size/2
X,Z=np.meshgrid(coords,coords)
def pixels(x):return np.rint(x/unit+N/2-.5).astype(int)
def sample(field,p):
    i,j=np.clip(pixels(p).T,0,N-1)
    return field[j,i]
def channel(a):
    return np.interp(np.arange(len(road)),[int(s*2) for s,c in a],[c for s,c in a])
def random_clouds(p,seed):
    rng=np.random.default_rng(seed)
    source=rng.normal(size=(p,p)).astype('f')
    return ndimage.zoom(source,N/p)
def lerp(a,b,w):return a+(b-a)*w

# Read the native collision grid, including the low bit for occupied land.
n=1024
raw=gzip.decompress((src/'land.bin').read_bytes())
def unzig(u):return (u>>1)^-(u&1)
oldH=np.frombuffer(raw,'u1')[-2*n*n:].reshape(2,n,n).astype('i')
oldH=unzig(oldH[0]+256*oldH[1]).cumsum(axis=0).cumsum(axis=1)[::-1]
covered=oldH&1
oldH=(data['hlo']+(oldH&~1)*(data['hhi']-data['hlo'])/32767).astype('f')
def readMap(tag):
    im=Image.open(src/(tag+'.webp')).convert('RGB')
    return np.asarray(im.resize((n,n),Image.Resampling.LANCZOS),dtype='f')
oldMaps=[readMap('ground-'+tag) for tag in ('color','mix-a','mix-b','shade','lamps')]
print('terrain',flush=True)
# Expand the coastline locally only where a road or side lane needs a bank.
def polygon(poly):
    im=Image.new('1',(N,N))
    pen=ImageDraw.Draw(im)
    pen.polygon([tuple(p) for p in pixels(poly)],fill=1)
    return np.asarray(im)
land=polygon(border)
# A nearest-surface lookup is also used to grade the shoulders and to paint
# the exact driving strip. No height from the upper crossing can bleed down.
def near(points):
    # Raster seed + EDT avoids querying four million points against a spline.
    seeds=np.zeros((N,N),dtype='i')
    x,z=pixels(points[:,:2]).T
    seeds[z,x]=np.arange(len(x))+1
    iz,ix=ndimage.distance_transform_edt(seeds==0,return_distances=False,return_indices=True)
    ii=seeds[iz,ix]-1
    x,z,h,w=points[ii].astype('f').transpose(2,0,1)
    return ii,np.hypot(x-X,z-Z),h,w
allowed=~on_deck
idx,dist,elev,width=near(road[allowed])
s=np.flatnonzero(allowed)[idx]/2
stock=old[np.flatnonzero(allowed)[idx]]
side=np.vstack([v['line'] for v in data['lanes'].values()])
_,sd,sh,sw=near(side)
shoreLand=land|(dist<11)|(sd<6)
def sdf(mask):
    return ((ndimage.distance_transform_edt(mask)-ndimage.distance_transform_edt(~mask))*unit).astype('f')
sea=sdf(shoreLand)
coast=ndimage.gaussian_filter(sea,5)
cloud=random_clouds(22,4)
small=random_clouds(88,22)
fine=random_clouds(260,81)
# Inverse distance would leave a ridge halfway between every pair of roads.
# Blur the large relief first, then carve each road into its own hillside.
background=ndimage.zoom(ndimage.gaussian_filter(elev[::8,::8],8),8)
h=background+np.minimum(1,dist/15)*(2.4*cloud+.8*small+.18*fine)
for cx,cz,amplitude,radius in [(-148,-57,8,38),(53,-47,22,31),(-2,-91,9,42),(154,-10,24,43),(-69,127,17,39),(63,184,-11,41),(-160,200,9,57),(126,100,14,21)]:
    h+=amplitude*np.exp(-((X-cx)**2+(Z-cz)**2)/radius**2)
# The headland falls in strata, with sheltered coves on the lee side.
# Vary the beach width rather than extruding an equal ledge around the land.
front=coast+np.clip(coast/7,0,1)*(.9*small+.34*fine)
h=lerp(-2.4,h,smooth((front+3)/(26+3.7*cloud)))
h=np.where(coast<0,np.minimum(h,.38*coast),h)
# Ferry basin under the west quay.
inlet=np.array([[-144,-201],[-127,-201],[-92,-191]],float)
water=np.array([np.interp(np.arange(0,stations(inlet)[-1],.25),stations(inlet),a) for a in inlet.T]).T
basin=near(np.column_stack([water,np.zeros_like(water)]))[1]
h=lerp(h,-1.9,1-smooth((basin-7.6)/9))
# Colour of open fields changes by road: orchard, pine, meadow, scrub,
# the dry south-east, the climbing treeline.
palette=np.array([[0,126,147,79],[620,169,169,98],[910,132,150,81],[1150,133,151,153],[1450,109,136,103],[1700,151,151,76],[2080,169,144,80],[2300,195,141,78],[2530,182,144,88],[2770,90,136,115],[3220,100,130,93],[3900,152,165,94]])
blend=ndimage.zoom(ndimage.gaussian_filter(s[::8,::8].astype('f'),5),8)
colour=np.stack([np.interp(blend,palette[:,0],a) for a in palette[:,1:].T],2).astype('f')
colour*=1+(.083*cloud+.055*small+.027*fine)[...,None]
A=np.zeros_like(colour)
B=np.zeros_like(A)
shade=np.empty_like(A)
shade[:]=[230,241,245]
lamps=np.zeros_like(A)
cover=np.zeros_like(X,dtype='u1')
weight=np.zeros_like(X)
maps=[colour,A,B,shade,lamps]
# Feather the cuts perpendicular to a junction, keeping the centreline exact.
new=(~stock).astype('f')
newRoad=ndimage.gaussian_filter(new,7)
newRoad=lerp(new,newRoad,smooth((dist-3)/3))
# The old scenery includes other streets and mountain faces just beyond
# each set. Copy a district on the footprint of its own buildings, lanes
# and road. A rectangular crop would preserve an entire unrelated hillside.
def foundations():
    image=Image.new('1',(N,N))
    brush=ImageDraw.Draw(image)
    for key,v in places.items():
        if not key.startswith('ch_') or key=='ch_between':continue
        for obj in v['solids']:
            if obj.get('node','static')!='static':continue
            x,y,z=obj['at']
            u,_,v1=obj.get('ax',[1,0,0])
            r=obj['w']*.5
            depth=(obj.get('d') or obj['w'])*.5
            pts=np.array([[x+i*r*u-j*depth*v1,z+i*r*v1+j*depth*u] for i,j in [(-1,-1),(-1,1),(1,1),(1,-1)]])
            brush.polygon(list(map(tuple,pixels(pts))),fill=1)
    for lake in data['lakes']:
        x,z=lake['at']
        p=pixels(np.array([[x-12,z-12],[x+12,z+12]]))
        brush.ellipse(list(p.ravel().astype(int)),fill=1)
    return ndimage.distance_transform_edt(~np.asarray(image))*unit
foot=foundations()
anchor=1-smooth((foot-1.35)/6.)
# Small uncollidable scenery on the original road still needs its plinth.
nearby=np.maximum(1-smooth((dist-6.)/7.),1-smooth((sd-3.2)/6.))
apron=np.maximum(anchor,nearby)
def paste(k):
    dx,dz=offset[k]
    x0,z0=(np.round(offset[k]/unit).astype(int)+n//2)
    view=np.s_[z0:z0+n,x0:x0+n]
    x=X[view]-dx
    z=Z[view]-dz
    g=gap(x,z,k)
    keep=(1-smooth((g-2)/8))*apron[view]
    if k==0:
        # Low pasture below the clock tower. The old observatory used to
        # occupy the back of the wharf and cut the inlet in two.
        keep*=1-smooth((oldH-9)/4)*smooth((z+102)/9)
    if k==9:
        keep*=smooth((oldH-19)/9)
    if k==3:
        # Preserve the village, river and lanes. Only the central village has a
        # full apron. Beyond the east gate the old cliff crossed the new road.
        core=np.hypot(np.maximum(0,np.maximum(-32.8-x,x-45.2)),np.maximum(0,np.maximum(-59.4-z,z-74.6)))
        keep=np.maximum(keep,1-smooth((core-15)/13))
    # Don't stamp the next original district at a cut. The lane, porch
    # and yard belonging to this one travel together.
    roadHere=dist[view]
    keep*=1-newRoad[view]*(1-smooth((roadHere-3)/9))
    if k==0:
        keep*=smooth((basin[view]-8)/7)
    h[view]=lerp(h[view],oldH,keep)
    for dst,orig in zip(maps,oldMaps):
        if k!=3 and (dst is A or dst is B):
            # A set may end halfway across a street in the old layout.
            # Retain its courtyards, remove any outgoing stretch of road.
            pavedHere=smooth((roadHere-4)/4)*smooth((foot[view]-1)/4)
            mask=keep*(1-pavedHere)
        else:mask=keep
        dst[view]=lerp(dst[view],orig,mask[...,None])
    weight[view]=np.maximum(weight[view],keep)
    cover[view]=np.where(keep>.5,covered,cover[view])
for k in [0,1,2,4,5,6,7,8,9,3]:paste(k)
# Cut slopes, retaining a level strip beyond the curb in the new towns.
protect=np.maximum(1-weight,newRoad)
widthOfBank=np.where(width<2.5,9.,4.)
flat=1-smooth((dist-widthOfBank)/10)
# Correct sample-and-hold steps along slopes by filtering across two samples.
paved=ndimage.gaussian_filter(elev,1.1)
for a,b in bridges:
    # The width of the cut tapers as it reaches the feet of the bridge.
    for end,sign in [(a,1),(b,-1)]:
        x,z,y,_=road[end*2]
        vec=road[end*2+sign,:2]-[x,z]
        ahead=((X-x)*vec[0]+(Z-z)*vec[1])/norm(vec)
        endMask=(s==end)&(ahead>0)
        flat[endMask]*=1-smooth(ahead[endMask]/11)
        paved[endMask]-=.04
h=lerp(h,paved,flat*protect)
h=lerp(h,sh,(1-smooth((sd-sw)/3))*(1-weight)*(dist>4))
# Give the water its own level throughout the arc of the landing.
quay=road[464:635]
qi,qd,qy,qw=near(quay)
cut=smooth(np.minimum(qi,170-qi)/12)
channelFloor=lerp(qy-.06,-1.7,cut)
ends=np.where((qi==0)|(qi==170),1.1,1)
h=lerp(h,np.minimum(h,channelFloor),1-smooth((qd*ends-4.1)/4))
# Remove the old approach to MedBook and follow the cut into the hall.
h=lerp(h,paved,(1-smooth((dist-4)/4))*smooth((2684-s)/10)*smooth((s-2630)/10))
# Cut a saddle below the observatory terrace. The last bend passes
# beneath the sight line from the wooden car to the far headland.
saddle=smooth((X+143)/13)*smooth((-X-90)/16)*smooth((Z+55)/10)*smooth((-Z-14)/10)
h=lerp(h,np.minimum(h,23+.9*cloud+.5*small),saddle*smooth((dist-5)/6))
for name in ('garage','expedition','snowboard','jump','loop'):
    lane=np.array(data['lanes'][name]['line'])
    li,ld,lh,lw=near(lane)
    join=(1-smooth((ld-lw)/2))*smooth((dist-3)/3)
    if name=='garage':
        join=(1-smooth((ld-lw)/2))*smooth((dist-1.9)/1.4)
        cover[join>.45]=1
        B[:,:,0]=np.maximum(B[:,:,0],join*220)
    h=lerp(h,ndimage.gaussian_filter(lh,1.4),join)
    A[:,:,1 if name!='loop' else 2]=np.maximum(A[:,:,1 if name!='loop' else 2],join*178)
# Fit the ground to the three-dimensional sets. The original diary cottage
# was built into a bank between the high road and the clinic. Build the
# bank back up to the basement, leaving a clear view through the porch.
def terrace(x,z,rx,rz,edge):
    return 1-smooth(np.hypot(np.maximum(0,abs(X-x)-rx),np.maximum(0,abs(Z-z)-rz))/edge)
diary=terrace(234.4,60.05,2.65,3.64,4.1)
h=lerp(h,25.37-.14*(X-234.4),diary*smooth((dist-3.04)/.69))
# Keep the sand under the paper boat. It comes in from the west and the
# wheels roll another six metres to the foot of the campfire lane.
beach=np.zeros_like(h)
x0,z0=np.round(offset[0]/unit).astype(int)+n//2
aperture=np.s_[z0:z0+n,x0:x0+n]
beach[aperture]=terrace(-197.25,-204,7.4,10.65,6.1)[aperture]
h[aperture]=lerp(h[aperture],oldH,beach[aperture])

# The Porvoo grid and the complete ground under each house stay pinned.
# Fair the rest at a succession of scales. Diffusing around the pinned
# samples lets a cliff fall away evenly from the terrace to the valley
# rather than following the sides of the old rectangular export.
village=1-smooth((gap(X,Z,3)-13)/4)
pins=np.maximum.reduce([village,beach,1-smooth((dist-widthOfBank+.4)/2.5),
    1-smooth((sd-sw-.3)/2.2),anchor*weight,diary,
    1-smooth((qd-4)/1.5),1-smooth((basin-7)/3)])
h0=h.astype('f')
# Smooth right up to the base of each pier. Keep the water under the quay.
for sigma in (19,12,8,6,4,3,2,1):
    mean=ndimage.gaussian_filter(h0,sigma)
    h0=lerp(mean,h0,pins).astype('f')
# Break up rock spurs with a common geological strike. The larger contours
# are continuous across the drainage, fine flecks follow steep faces only.
free=(1-pins)*smooth((dist-4)/7)*smooth((sd-sw)/4)
slope=np.hypot(*np.gradient(h0,unit))
edge=np.clip(slope*1.14,0,1)
spurs=np.sin(.427*X+.196*Z+.48*small+.3*cloud)
fold=np.sin(.79*X+.51*Z+.43*spurs+.19*h0)
h=h0+free*(.38*small+.105*fine+.45*edge*spurs+.22*edge*fold)*smooth((h0+.3)/2.8)
# Keep small offshore rocks, but no unintended inland square holes.
h=lerp(h,np.maximum(h,.55+.28*small),smooth((coast-5)/12)*free*smooth((basin-8)/4))
h=np.minimum(h,lerp(np.maximum(0,h),-1.52,cut*(1-smooth((qd-3.3)/1.75))))
# Grade the pocket yards at the side of the carriageway. A beaten earth
# approach under the gate ties each one to the shoulder on the correct side.
street=json.loads(subprocess.run(['node',base/'frontages.mjs'],input=json.dumps(data),stdout=subprocess.PIPE,check=True,text=True).stdout)
def yard(obj):
    x,y,z=obj['at']
    a,_,b=obj['ax']
    r=.5*np.hypot(obj['w'],obj['d'])+5
    (l,t),(right,bottom)=pixels(np.array([[x-r,z-r],[x+r,z+r]]))
    area=np.s_[t:bottom,l:right]
    u=X[area]-x
    v=Z[area]-z
    return area,np.abs(a*u+b*v)-obj['w']/2,a*v-b*u,obj['d']/2
path=np.zeros_like(h)
for obj in street['yards']:
    at,across,along,depth=yard(obj)
    apron=np.hypot(np.maximum(0,across),np.maximum(0,abs(along)-depth))
    permission=smooth((dist[at]-width[at]-.02)/.95)*(1-village[at])
    w=(1-smooth((apron-.57)/2.58))*permission
    h[at]=lerp(h[at],obj['at'][1]-.173,w)
    track=(1-smooth((across+.29)/.86))*smooth((along+.35)/.64)*(1-smooth((along-depth-1.27)/2.94))
    edge=(1-smooth((apron-.217)/.54))
    path[at]=np.maximum(path[at],np.maximum(edge,track)*smooth((dist[at]-width[at]+.19)/.73))
    cover[at][np.maximum(edge,track)>.36]=1
# The old Texas gateway had an exposed peak against the first gable.
# Take this bank down to pavement level on the approach to the porches.
gateway=terrace(117.1,210.92,3.32,2.766,4.31)
h=lerp(h,np.minimum(h,22.086+.026*small),gateway)
# Keep the sample density of the original banks under these narrow roads.
# Changing the jitter grid here would also reseed the distant headlands.
bankSlope=np.hypot(*np.gradient(h,unit))
# At the harbour the ferry cut reaches the tarmac. At the workshop the
# two arms of the bend are barely five metres apart, two metres apart
# vertically. Grade each arm independently right up to the stone parapet.
# Project onto the segments to avoid steps between the half-metre samples.
def carriageway(start,end,inset,feather):
    strip=road[2*start:2*end+1]
    x,z=strip[:,:2].T
    l,t=pixels(np.array([min(x),min(z)])-5)
    r,b=pixels(np.array([max(x),max(z)])+5)
    area=np.s_[t:b,l:r]
    xy=np.stack([X[area],Z[area]],-1)
    nearest=np.full(xy.shape[:2],np.inf)
    grade=np.zeros_like(nearest)
    amount=np.zeros_like(nearest)
    for i,(p,q) in enumerate(zip(strip,strip[1:])):
        direction=q[:2]-p[:2]
        u=np.clip(((xy-p[:2])@direction)/(direction@direction),0,1)
        lane=p+(q-p)*u[...,None]
        d=norm(xy-lane[:,:,:2])
        closer=d<nearest
        nearest[closer]=d[closer]
        join=smooth(np.minimum(i+u,len(strip)-1-i-u)/8)
        f=join*(1-smooth((d-lane[:,:,3]+inset)/feather))
        grade[closer]=lane[:,:,2][closer]
        amount[closer]=f[closer]
    h[area]=lerp(h[area],grade,amount)
carriageway(106,135,.15,1.26)
carriageway(208,231,.17,.27)
carriageway(449,486,.17,.27)
# Keep the snow under the pickup ring at its modelled grade. The new
# hillside otherwise buries the uphill half of the painted circle.
hx,_,hz=next(p['at'] for p in places['ch_mountains']['spots'] if p['id']=='hook')
x0,z0=np.round(offset[district['mountains']]/unit).astype(int)+n//2
station=np.s_[z0:z0+n,x0:x0+n]
radius=np.hypot(X[station]-hx,Z[station]-hz)
pad=(1-smooth((radius-3.4)/2))*smooth((dist[station]-width[station]+.1)/.75)
h[station]=lerp(h[station],oldH,pad)
# Keep the old lane approaching the harbour paved up to the mews.
throat=smooth((s-106)/7)*smooth((136-s)/7)*(1-smooth((dist-width+.17)/.33))
A[:]=lerp(A,np.array([0,0,255]),throat[...,None])
B*=1-throat[...,None]
cover[throat>.5]=1
# Physical terrain and its paint use the same final relief.
snow=smooth((s-995)/100)*smooth((1490-s)/85)
B[:,:,1]=np.maximum(B[:,:,1],(255*snow*(1-weight)).astype('f'))
gravel=smooth((s-2100)/110)*smooth((2570-s)/100)
B[:,:,2]=np.maximum(B[:,:,2],gravel*(1-weight)*(148+44*small+21*fine))
wall=np.hypot(*np.gradient(h,unit))
A[:,:,0]=np.maximum(A[:,:,0],smooth((wall-.45)/.83)*(1-weight)*215)
A[:,:,1]=np.maximum(A[:,:,1],smooth((.88-abs(dist-width-.36))/.8)*(1-weight)*112)
pavement=1-smooth((dist-width+.21)/.44)
cobbles=((width<2.4)&~stock)
for grid in (A,B):grid*=1-(pavement*protect)[...,None]
A[:,:,2]+=255*pavement*protect*(~cobbles)
B[:,:,0]+=255*pavement*protect*cobbles
# Dark hollows, scree fans and beach grass. The rocky shore has a wet
# lip, then a broken band of dry sand. Shade is baked in the same map as
# the town occlusion. It costs no draw or shadow pass on the phone.
wild=(1-weight)*(1-smooth((width+1.1-dist)/.9))*smooth((sd-sw)/2)
shingle=wild*(1-smooth((h-.45+.21*fine)/1.34))
steep=smooth((wall-.35)/.62)
B[:,:,2]=np.maximum(B[:,:,2],(208-152*steep)*shingle)
A[:,:,0]=np.maximum(A[:,:,0],198*steep*wild*(.93+.07*small))
A[:,:,1]=np.maximum(A[:,:,1],(54+26*small)*wild*(1-steep)*smooth((.2-small)/1.3))
# Broad rises, terraces and the near-contact edge each cast soft light.
hollow=np.clip((ndimage.gaussian_filter(h.astype('f'),14)-h)*.28,0,1)
shadow=(.29*hollow+.16*steep+.22*shingle)*wild
shade*=1-shadow[...,None]*np.array([1,.89,.68])
colour*=1-np.clip(.105*steep+.12*hollow-.045*spurs*steep,0,.28)[...,None]*wild[...,None]
# Keep the painter's meadow strokes out of the pedestrian arcades, terraces,
# recessed doorways and stone gutters on both sides of each new street.
for a,b in [(135,192),(456,508),(721,769),(1765,1818),(2255,2299),(2623,2667),(3202,3248),(3765,3806)]:
    inside=(s>=a)&(s<=b)&(dist>width-.03)&(dist<10)
    cover[inside]=1
    A[inside]=[0,32,0]
    B[inside]=[219,0,0]
# Blend the footings into the verge. Unlike a projected shadow this
# occlusion stays tight to an arcade even after the sun has gone down.
wallFoot=np.zeros_like(h)
for obj in street['solids']:
    area,u,v,depth=yard(obj)
    d=np.hypot(np.maximum(0,u),np.maximum(0,abs(v)-depth))
    weightNear=np.clip(obj['h']*.36,.34,1.)
    wallFoot[area]=np.maximum(wallFoot[area],(.47*np.exp(-d*2.41)+.28*np.exp(-d*.53))*weightNear)
shade*=(1-wallFoot[...,None]*np.array([1,.92,.76]))
for lamp in street['lights']:
    p=lamp['at']
    x,y,z=p['x'],p['y'],p['z']
    r=min(2.35,max(.7,lamp['r']*1.7))
    (l,t),(u,b)=pixels(np.array([[x-4*r,z-4*r],[x+4*r,z+4*r]]))
    area=np.s_[t:b,l:u]
    glow=np.exp(-.64*((X[area]-x)**2+(Z[area]-z)**2)/r**2)
    lamps[area]+=glow[...,None]*np.array([73,49,28])
A=maps[1]=lerp(A,np.array([6,165,4]),path[...,None])
B=maps[2]=lerp(B,np.array([49,0,0]),path[...,None])
# Follow the actual side roads even when they cross the old edge of
# a city. The earlier asphalt map otherwise faded to grass halfway along
# the New York waterfront. Do not lay a street across either river bridge.
for name in ('campfire','wallstreet','loop','jump','warehouse','pier'):
    lane=np.asarray(data['lanes'][name]['line'])
    li,ld,lh,lw=near(lane)
    core=(1-smooth((ld-lw+.22)/.53))*smooth((dist-width+.36)/.91)
    if name=='jump':
        core*=smooth((len(lane)-li-7)/8)
    if name=='campfire':
        core*=.8
    kind=data['lanes'][name]['kind']
    a,b=([0,0,244],[0,0,0]) if kind=='asphalt' else ([0,176,0],[0,0,67]) if kind=='dirt' else ([0,55,0],[0,0,191])
    A[:]=lerp(A,np.array(a),core[...,None])
    B[:]=lerp(B,np.array(b),core[...,None])
    cover[core>.55]=1
B[:,:,2]=np.maximum(B[:,:,2],beach*212)
# Powder on both banks of the snowboard lift, with exposed rock faces.
for name in ('expedition','snowboard'):
    lane=np.array(data['lanes'][name]['line'])
    li,ld,lh,lw=near(lane)
    frost=smooth((lh-11.1)/4)*(1-smooth((ld-lw-2+.34*small)/5))
    frost*=smooth((dist-3.4)/4)
    B[:,:,1]=np.maximum(B[:,:,1],frost*239*(1-.72*steep))
    colour[:]=lerp(colour,np.array([182,193,221]),frost[...,None])

h=np.clip(h,data['hlo'],data['hhi'])
print('maps',flush=True)
for tag,img in zip(['color','mix-a','mix-b','shade','lamps'],maps):
    outImage=Image.fromarray(np.clip(img,0,255).astype('u1'))
    if tag in ['lamps','shade']:outImage=outImage.resize((1024,1024))
    outImage.save(out/('ground-'+tag+'.webp'),quality=88,method=5)
shore=sdf(h>0)
Image.fromarray(np.clip((shore[::-1]/48+.75)*255,0,255).astype('u1')).convert('RGB').resize((1024,1024)).save(out/'shore.webp',quality=92)
# Discard migrated trees suspended over cuts or growing through new roads.
for key in ['grove','north','ch_mountains','ch_hackathon']:
    trees=[]
    for spot in places[key]['spots']:
        if not spot['id'].startswith(('tree_','bush_')):
            trees.append(spot)
            continue
        x,y,z=spot['at']
        i,j=np.clip(pixels(np.array([x,z])),0,N-1)
        if abs(h[j,i]-y)>.7 or (not stock[j,i] and dist[j,i]<width[j,i]+1.5):continue
        trees.append(spot)
    places[key]['spots']=trees
# The new entrance replaces the birch at the edge of the old millpond.
workshop=places['ch_workshop']
workshop['spots']=[p for p in workshop['spots'] if p['at']!=[-30,3.553,-203.2]]
# The original edge boulder now lies on the approach below track level.
solids=places['ch_mountains']['solids']
solids[:]=[p for p in solids if p['at']!=[122.6,9.388,5.7]]
# Render mesh. Carry over the vertex distribution from Porvoo. Elsewhere
# sample roads, crests and shoreline more finely than fields. Sort into
# contiguous patches for the existing fine/coarse terrain renderer.
def original_vertices():
    count=packed['land']['verts']
    v=np.frombuffer(raw,'u1',6*count).reshape(3,2,count).astype('i')
    q=unzig(v[:,0]+256*v[:,1]).cumsum(axis=1)&65535
    xyz=q.T*packed['land']['step']+packed['land']['lo']
    xyz[:,1]*=-1
    return xyz
vertices=original_vertices()
def protected(x,z):
    return np.hypot(np.maximum(0,np.maximum(-32.8-x,x-45.2)),np.maximum(0,np.maximum(-59.4-z,z-74.6))) < 13
native=vertices[protected(*vertices[:,:2].T)]
def terrain():
    r=np.random.default_rng(714)
    ii,jj=np.indices((N,N),dtype='i')
    # A nested, jittered grid avoids a visible rectangular pattern in the grass.
    step=np.full((N,N),9)
    step[(abs(shore)<3)|(weight>.1)|(bankSlope>.72)]=5
    step[(dist<4)|(sd<2.4)|(abs(shore)<.8)]=3
    step[(dist<3.6)&(bankSlope>.15)]=2
    sel=(ii%step==0)&(jj%step==0)&(shore>-4.8)
    zi,xi=np.nonzero(sel)
    jitter=step[sel]*.21
    xi=np.clip(xi+np.round(jitter*r.uniform(-1,1,size=len(xi))).astype(int),0,N-1)
    zi=np.clip(zi+np.round(jitter*r.uniform(-1,1,size=len(zi))).astype(int),0,N-1)
    v=np.column_stack([X[zi,xi],Z[zi,xi],h[zi,xi]])
    v=v[~protected(*v[:,:2].T)]
    v=np.vstack([v,native])
    faces=Delaunay(v[:,:2]).simplices[:,::-1]
    centres=v[faces,:2].mean(axis=1)
    faces=faces[sample(shore,centres)>-3.6]
    uv=np.floor((v[faces,:2].mean(axis=1)+320)*1.6).astype(int)
    # Interleave the two grid indices to keep nearby faces together.
    order=sum((((uv[:,a]>>k)&1)<<(2*k+a)) for a in range(2) for k in range(10))
    faces=faces[np.argsort(order,kind='stable')]
    _,idx=np.unique(faces.ravel(),return_index=True)
    used=faces.ravel()[np.sort(idx)]
    ids=np.empty(len(v),int)
    ids[used]=np.arange(len(used))
    v=v[used]
    v[:,1]*=-1
    return v,ids[faces]
def encode(arr,n):
    delta=np.diff(arr.ravel(),prepend=0)
    if n==2:delta=(delta+32768)%65536-32768
    u=np.where(delta<0,-2*delta-1,delta*2)
    return b''.join((u>>(8*i)).astype('u1').tobytes() for i in range(n))
print('triangulate',flush=True)
V,T=terrain()
# Align with the native centimetre grid including the original fractional origin.
lo=np.array(packed['land']['lo'])-np.array([180,160,2])
step=np.array(packed['land']['step'])
q=np.rint((V-lo)/step).astype('i')
assert q.min()>=0 and q.max()<65536
blob=b''.join(encode(a,2) for a in q.T)+encode(T,3)
# The old driving grid is lossless in town. On open land centimetre-scale
# heights suppress noise in the second differences sent over the wire.
precision=np.where(weight>.99,2,np.where((dist<5)|(sd<3),6,16))
heights=np.rint((h.astype(float)-data['hlo'])*32767/(data['hhi']-data['hlo'])/precision).astype(int)
heights=(heights*precision+cover)[::-1]
diff=heights.copy()
diff[1:]-=heights[:-1]
diff[:,1:]-=diff[:,:-1].copy()
assert np.abs(diff).max()<32768
zig=np.where(diff<0,-2*diff-1,2*diff)
blob+=zig.astype('u1').tobytes()+(zig>>8).astype('u1').tobytes()
binary=gzip.compress(blob,compresslevel=7,mtime=0)
(out/'land.bin').write_bytes(binary)
lo0=V.min(0)
hi=V.max(0)
data.update(verts=len(V),tris=len(T),lo=[lo0[0],lo0[2],-hi[1]],hi=[hi[0],hi[2],-lo0[1]],box=[lo0.tolist(),hi.tolist()],stamp=hashlib.sha256(blob).hexdigest()[:10])
packed['land'].update(lo=lo.tolist(),verts=len(V),file='land.bin?'+data['stamp'],bytes=len(binary))
save('places.json',packed)
save('island.json',data)
print('Triangles:',len(T),'Land:',len(binary))
