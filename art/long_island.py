"""Extend the roads BETWEEN the original painted sets.

Supply the packed world from revision 229bf4b as the first argument. No
Blender export or re-quantisation of the village is needed. Coordinates
throughout the layout are east, south and the driving grid is in metres.
"""
from pathlib import Path
import json, sys, gzip, hashlib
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
        if act['do']=='path':
            for p in act['points']:p[0]+=dx;p[1]-=dz
            if act['node']=='head':act['points']=[[round(x,2),round(-z,2),round(y,2)] for x,z,y,_ in road[4:-4:10]]
        if act['node'].startswith('way_'):
            # A new continuous route trace replaces the baked miniature.
            for key in act['keys']: key.update(show=0,light=0)
# The old connecting bluffs would cut across the new lanes. Birds and rock
# formations in this area are provided by the countryside kit instead.
places.pop('ch_between')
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
h=lerp(-2.4,h,smooth((coast+3)/23))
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
def paste(k):
    dx,dz=offset[k]
    x0,z0=(np.round(offset[k]/unit).astype(int)+n//2)
    view=np.s_[z0:z0+n,x0:x0+n]
    x=X[view]-dx
    z=Z[view]-dz
    g=gap(x,z,k)
    keep=1-smooth((g-1)/10)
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
        dst[view]=lerp(dst[view],orig,keep[...,None])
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
# Keep the painter's meadow strokes out of the pedestrian arcades, terraces,
# recessed doorways and stone gutters on both sides of each new street.
for a,b in [(135,192),(456,508),(721,769),(1765,1818),(2255,2299),(2623,2667),(3202,3248),(3765,3806)]:
    inside=(s>=a)&(s<=b)&(dist>width-.03)&(dist<10)
    cover[inside]=1
    A[inside]=[0,32,0]
    B[inside]=[219,0,0]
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
    step[(abs(shore)<3)|(weight>.1)|(wall>.72)]=5
    step[(dist<4)|(sd<2.4)|(abs(shore)<.8)]=3
    step[(dist<3.6)&(wall>.15)]=2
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
