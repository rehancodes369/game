import osmium,json,sys
from collections import Counter
class H(osmium.SimpleHandler):
 def __init__(self): super().__init__();self.nodes={};self.roads=[];self.buildings=[];self.green=[];self.poi=[]
 def node(self,n):
  if not n.location.valid():return
  lat,lon=n.location.lat,n.location.lon
  if not (31.285<=lat<=31.52 and 74.14<=lon<=74.50):return
  self.nodes[n.id]=[lat,lon]
  name=n.tags.get('name:en') or n.tags.get('name') or n.tags.get('brand')
  if name and (n.tags.get('amenity') or n.tags.get('shop') or n.tags.get('place') or n.tags.get('leisure') or n.tags.get('highway') or n.tags.get('tourism')):
   self.poi.append([n.id,lat,lon,name,n.tags.get('amenity') or n.tags.get('shop') or n.tags.get('place') or n.tags.get('leisure') or n.tags.get('highway') or n.tags.get('tourism')])
 def way(self,w):
  refs=[n.ref for n in w.nodes]; coords=[self.nodes.get(i) for i in refs]
  if not any(coords):return
  t=dict(w.tags);h=t.get('highway','')
  if h in {'motorway','motorway_link','trunk','trunk_link','primary','primary_link','secondary','secondary_link','tertiary','tertiary_link','unclassified','residential','living_street','service','road'} and t.get('access') not in {'no','private'} and t.get('motor_vehicle')!='no':
   run=[]
   for i,c in zip(refs,coords):
    if c is None:
     if len(run)>1:self.roads.append([w.id,run,{k:t[k] for k in ['highway','name','name:en','ref','lanes','width','oneway','bridge','tunnel','layer','junction'] if k in t}])
     run=[]
    else:run.append(i)
   if len(run)>1:self.roads.append([w.id,run,{k:t[k] for k in ['highway','name','name:en','ref','lanes','width','oneway','bridge','tunnel','layer','junction'] if k in t}])
  if not all(coords):return
  if len(coords)>3 and refs[0]==refs[-1]:
   if 'building' in t and t['building']!='no':
    self.buildings.append([w.id,coords[:-1],{k:t[k] for k in ['building','building:levels','height','name','name:en','brand','shop','amenity'] if k in t}])
   if t.get('leisure') in {'park','garden','golf_course','pitch','recreation_ground'} or t.get('landuse') in {'grass','recreation_ground','forest','village_green'}:
    self.green.append([w.id,coords[:-1],t.get('name:en') or t.get('name') or '',t.get('leisure') or t.get('landuse')])
  name=t.get('name:en') or t.get('name') or t.get('brand')
  if name and (t.get('amenity') or t.get('shop') or t.get('leisure') or t.get('place') or t.get('tourism') or t.get('building')):
   self.poi.append([-w.id,sum(c[0] for c in coords)/len(coords),sum(c[1] for c in coords)/len(coords),name,t.get('amenity') or t.get('shop') or t.get('leisure') or t.get('place') or t.get('tourism') or t.get('building')])
h=H();h.apply_file(sys.argv[1])
used={i for _,r,_ in h.roads for i in r}
json.dump({'nodes':{i:h.nodes[i] for i in used},'roads':h.roads,'buildings':h.buildings,'green':h.green,'poi':h.poi},open(sys.argv[2],'w'),separators=(',',':'))
print(len(h.nodes),len(h.roads),len(h.buildings),len(h.green),len(h.poi))
for p in h.poi:
 if 'lake city' in p[3].lower() and 31.30<p[1]<31.47:print('poi',p)
print('ring road ways',Counter((x[2].get('name:en') or x[2].get('name') or '',x[2].get('ref') or '') for x in h.roads if x[2]['highway'] in {'motorway','motorway_link','trunk'}).most_common(30))
