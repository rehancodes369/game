import json,math,heapq,sys,re,collections
D=json.load(open(sys.argv[1]))
N={int(i):((p[1]-74.378)*95030,(31.4745-p[0])*110880) for i,p in D['nodes'].items()}
R=D['roads']
def ll(p):return ((p[1]-74.378)*95030,(31.4745-p[0])*110880)
def rounded(p):return [round(p[0],1),round(p[1],1)]
def distance(a,b):return math.hypot(a[0]-b[0],a[1]-b[1])
def segdist(p,a,b):
 dx=b[0]-a[0];dz=b[1]-a[1];den=dx*dx+dz*dz
 t=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/den)) if den else 0
 return distance(p,(a[0]+t*dx,a[1]+t*dz))
def cent(p):return (sum(x for x,z in p)/len(p),sum(z for x,z in p)/len(p))
def num(v,default):
 try:return float(re.match(r'^[0-9.]+',v or '').group())
 except:return default
# Directed motor-vehicle graph from OSM topology, respecting one-way tags.
graph=collections.defaultdict(list)
for wid,refs,t in R:
 h=t['highway'];name=t.get('name:en') or t.get('name') or t.get('ref') or ''
 preference={'motorway':.28,'motorway_link':.45,'trunk':.72,'trunk_link':.8,'primary':1,'primary_link':1,'secondary':1.35,'tertiary':1.5,'residential':2,'service':3,'living_street':3}
 weight=preference.get(h,1.7)
 # Ring Road is a priority; retain genuinely connected city approaches.
 if 'ring road' in name.lower() or t.get('ref')=='L-20':weight=min(weight,.24)
 oneway=t.get('oneway', 'yes' if h=='motorway' or t.get('junction')=='roundabout' else 'no')
 for a,b in zip(refs,refs[1:]):
  if a==b:continue
  d=distance(N[a],N[b]); rec=(wid,h,name,d)
  if oneway!='-1':graph[a].append((b,d*weight,rec))
  if oneway not in ('yes','1','true'):graph[b].append((a,d*weight,rec))
def nearest(p,rad=150):
 ids=sorted(graph,key=lambda k:distance(N[k],p))
 return [n for n in ids[:50] if distance(N[n],p)<rad]
def shortest(start,end):
 q=[(0,start)];dist={start:0};prev={}
 while q:
  d,u=heapq.heappop(q)
  if d!=dist[u]:continue
  if u==end:break
  for v,w,rec in graph[u]:
   if d+w<dist.get(v,1e100):
    dist[v]=d+w;prev[v]=(u,rec);heapq.heappush(q,(d+w,v))
 if end not in dist:return None
 route=[end];records=[]
 while route[-1]!=start:
  a,rec=prev[route[-1]];route.append(a);records.append(rec)
 return list(reversed(route)),list(reversed(records)),dist[end]
def stats(route):
 s=collections.Counter()
 for _,h,name,d in route[1]:s[h]+=d
 return dict(s),sum(s.values())
dha=(130.5,-98.7)
print('DHA nearest',[(i,N[i],distance(dha,N[i])) for i in nearest(dha)[:5]])
for p in D['poi']:
 if 'lake city' in p[3].lower():print('POI',p,'xz',ll(p[1:3]))
# Pass desired concrete destination coordinates chosen from mapped POIs.
if len(sys.argv)<5:sys.exit()
lake=ll([float(sys.argv[2]),float(sys.argv[3])])
print('lake target',lake,'nearest',[(i,N[i],distance(lake,N[i])) for i in nearest(lake,300)[:5]])
start=nearest(dha,300)[0];end=nearest(lake,300)[0]
forward=shortest(start,end);reverse=shortest(end,start)
if not forward or not reverse:
 for e in nearest(lake,300)[:8]:
  forward=shortest(start,e);reverse=shortest(e,start)
  if forward and reverse:end=e;break
assert forward and reverse,'No both-direction connected path'
for direction,route in [('forward',forward),('reverse',reverse)]:
 print(direction,stats(route),len(route[0]),'named roads',collections.Counter((h,n) for _,h,n,d in route[1]).most_common(15))
 assert sum(d for _,h,n,d in route[1] if h=='motorway' or 'ring road' in n.lower())>3000,'Route fails Ring Road use'
paths=[[N[i] for i in x[0]] for x in (forward,reverse)]
# Spatial index to limit detail to actual continuous corridor and local districts.
grid=collections.defaultdict(list);cell=250;buffer=150
for p in paths:
 for a,b in zip(p,p[1:]):
  for i in range(math.floor((min(a[0],b[0])-buffer)/cell),math.floor((max(a[0],b[0])+buffer)/cell)+1):
   for j in range(math.floor((min(a[1],b[1])-buffer)/cell),math.floor((max(a[1],b[1])+buffer)/cell)+1):grid[i,j].append((a,b))
def near_path(p,margin=buffer):
 return any(segdist(p,a,b)<=margin for a,b in grid.get((math.floor(p[0]/cell),math.floor(p[1]/cell)),[]))
def endpoint(p):return math.hypot(p[0]-dha[0],p[1]-dha[1])<1750 or math.hypot(p[0]-lake[0],p[1]-lake[1])<2600
def selected(p):return endpoint(p) or near_path(p)
def inpilot(p):return abs(p[0])<379 and abs(p[1])<379
roadout=[]
pathids={wid for route in (forward,reverse) for wid,_,_,_ in route[1]}
for wid,refs,t in R:
 p=[N[i] for i in refs];h=t['highway']
 if not (wid in pathids or any(selected(a) for a in p)):continue
 one=t.get('oneway','yes' if h=='motorway' else 'no') in ('yes','1','true','-1')
 defaults={'motorway':3,'motorway_link':1,'trunk':2,'trunk_link':1,'primary':2,'primary_link':1,'secondary':2,'tertiary':2,'residential':2,'unclassified':2,'service':1,'living_street':1}
 lanes=num(t.get('lanes'),defaults.get(h,2))
 w=num(t.get('width'),lanes*(3.55 if h.startswith('motorway') else 3.1))
 w=min(17,max(3,w))
 # Clip by segments, retaining all actual route edges and nearby connected roads.
 run=[]
 def flush():
  if len(run)>1:roadout.append([round(w,1),h,[rounded(a) for a in run],t.get('name:en') or t.get('name') or t.get('ref') or ''])
 for a,b in zip(p,p[1:]):
  mid=((a[0]+b[0])/2,(a[1]+b[1])/2)
  if wid in pathids or selected(a) or selected(b) or selected(mid):
   if not run:run=[a]
   run.append(b)
  else:flush();run=[]
 flush()
buildout=[];greenout=[]
for wid,p,t in D['buildings']:
 q=[ll(a) for a in p];c=cent(q)
 if not selected(c) or inpilot(c):continue
 if max(distance(a,c) for a in q)>400:continue
 height=num(t.get('height'),num(t.get('building:levels'),2)*3.15)
 buildout.append([round(min(45,max(2.6,height)),1),[rounded(a) for a in q]])
for wid,p,name,kind in D['green']:
 q=[ll(a) for a in p];c=cent(q)
 if selected(c) and not inpilot(c) and max(distance(a,c) for a in q)<1300:greenout.append([rounded(a) for a in q])
# Mapped place names, not claims that they are current operating businesses.
poi=[];seen=set()
for oid,lat,lon,name,cat in sorted(D['poi'],key=lambda p:(0 if 'lake city' in p[3].lower() else 1, distance(ll(p[1:3]),lake))):
 p=ll([lat,lon]);k=(round(p[0]/20),round(p[1]/20),name.lower())
 if not selected(p) or inpilot(p) or k in seen:continue
 if cat in {'traffic_signals','motorway_junction','stop','give_way','crossing','street_lamp','residential','yes'}:continue
 if len(name)>70 or len(name)<2:continue
 seen.add(k);poi.append([*rounded(p),name,cat])
 if len(poi)>=180:break
allp=paths[0]+paths[1]+[lake,dha]
bounds=[round(min(p[k] for p in allp)-3000) for k in [0,1]]+[round(max(p[k] for p in allp)+3000) for k in [0,1]]
def spawn(path):
 a,b=path[:2];d=distance(a,b)
 if d<1: a,b=path[1:3];d=distance(a,b)
 # Center on mapped carriageway at a point just ahead of the junction.
 t=min(.5,4/d)
 return {'x':round(a[0]+t*(b[0]-a[0]),2),'z':round(a[1]+t*(b[1]-a[1]),2),'heading':math.atan2(b[0]-a[0],b[1]-a[1])}
paths_out=[[rounded(a) for a in p] for p in paths]
out={'bounds':bounds,'roads':roadout,'buildings':buildout,'green':greenout,'poi':poi,'forward':paths_out[0],'reverse':paths_out[1],'dhaSpawn':spawn(paths[0]),'lakeSpawn':spawn(paths[1]),'forwardLegs':[[wid,h,n,round(d,1)] for wid,h,n,d in forward[1]],'reverseLegs':[[wid,h,n,round(d,1)] for wid,h,n,d in reverse[1]],'source':'OpenStreetMap contributors, Geofabrik Pakistan extract replication 2027-01-01T21:22:00Z, ODbL 1.0'}
print('output counts',len(roadout),len(buildout),len(greenout),len(poi),'bounds',bounds,'spawns',out['dhaSpawn'],out['lakeSpawn'])
with open(sys.argv[4],'w') as f:
 f.write('// OpenStreetMap contributors. Adapted ODbL 1.0 dataset. See docs/CORRIDOR.md.\nexport const corridor=');json.dump(out,f,separators=(',',':'),ensure_ascii=False);f.write(';\n')
