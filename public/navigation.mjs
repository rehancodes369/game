// Pure, deterministic navigation calculations. Road names are from the map
// database, never inferred from a nearby route leg or an invented block.
export const isMotorway=kind=>kind==='motorway'||kind==='motorway_link'||kind==='trunk'||kind==='trunk_link';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const normAngle=x=>Math.atan2(Math.sin(x),Math.cos(x));
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const genericRoad=kind=>({motorway:'Unnamed motorway',motorway_link:'Motorway connection',trunk:'Unnamed main road',trunk_link:'Main-road connection',primary:'Unnamed main road',secondary:'Unnamed secondary road',tertiary:'Unnamed local road',residential:'Unnamed residential street',service:'Unnamed access road',living_street:'Unnamed residential street'}[kind]||'Unnamed mapped road');
export function roadTitle(kind,name=''){return name.trim()||genericRoad(kind);}
export function segmentProjection(x,z,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz;
 const t=l2?clamp(((x-a[0])*dx+(z-a[1])*dz)/l2,0,1):0;
 const px=a[0]+t*dx,pz=a[1]+t*dz;
 return {x:px,z:pz,t,distance:Math.hypot(x-px,z-pz),heading:Math.atan2(dx,dz),length:Math.sqrt(l2)};
}
function blockFromName(name){
 const m=name.match(/Sec(?:tor)?\s*([A-Z]{1,3}(?:(?:\s+and\s+|\s+)[A-Z]{1,3}){0,3})(?:\s+(?:Rd|Comm\.?))?\s*Ph(?:ase)?\s*([1-9])/i);
 if(!m)return '';
 return 'DHA Phase '+m[2]+' · Sector '+m[1].trim().toUpperCase().replace(/\s+AND\s+|\s+/g,' / ');
}
export function createRoadLocator(roads,places=[]){
 const grid=new Map(),size=120,maxSearch=120;
 const areaLabels=places.filter(p=>['suburb','neighbourhood','quarter','village','town'].includes(p[3]));
 function push(k,value){if(!grid.has(k))grid.set(k,[]);grid.get(k).push(value)}
 for(const [width,kind,p,name=''] of roads)for(let i=1;i<p.length;i++){
  const a=p[i-1],b=p[i],l=dist(a,b);if(l<.01)continue;
  const value={a,b,width,kind,name};
  for(let x=Math.floor((Math.min(a[0],b[0])-width/2)/size);x<=Math.floor((Math.max(a[0],b[0])+width/2)/size);x++)
   for(let z=Math.floor((Math.min(a[1],b[1])-width/2)/size);z<=Math.floor((Math.max(a[1],b[1])+width/2)/size);z++)push(x+','+z,value);
 }
 return state=>{
  const x=state.x,z=state.z,heading=state.heading??0,candidates=new Set();
  for(let i=Math.floor((x-maxSearch)/size);i<=Math.floor((x+maxSearch)/size);i++)
   for(let j=Math.floor((z-maxSearch)/size);j<=Math.floor((z+maxSearch)/size);j++)
    for(const s of grid.get(i+','+j)??[])candidates.add(s);
  let on=null,nearest=null;
  for(const s of candidates){
   const p=segmentProjection(x,z,s.a,s.b);
   const score=p.distance+2.5*(1-Math.abs(Math.cos(heading-p.heading)));
   const hit={...s,...p,score};
   if(!nearest||p.distance<nearest.distance)nearest=hit;
   if(p.distance<=s.width/2+1&&(!on||score<on.score))on=hit;
  }
  const r=on??(nearest?.distance<=maxSearch?nearest:null);
  let area=on&&blockFromName(on.name);
  if(!area&&on&&isMotorway(on.kind))area=/ring road|L-20/i.test(on.name)?'Lahore Ring Road corridor':'Motorway corridor';
  if(!area&&Math.max(Math.abs(x),Math.abs(z))<379)area='DHA Phase 3 · Y Block area';
  if(!area){
   let best=Infinity,closest=null;
   for(const p of areaLabels){const d=Math.hypot(x-p[0],z-p[1]);if(d<best){best=d;closest=p}}
   // Place points are not surveyed boundaries, so explicitly say "Near".
   if(closest&&best<(closest[2]==='Lake City'?1800:450))area='Near '+closest[2];
  }
  const title=r?roadTitle(r.kind,r.name):'No mapped road nearby';
  return {onRoad:!!on,title,area:area||'Lahore · mapped corridor',distance:r?.distance??Infinity,point:r?[r.x,r.z]:null};
 };
}
export function createRouteGuide(path,legs=[]){
 let total=0;
 const segments=[];
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],length=dist(a,b);
  if(length<.001)continue;
  const leg=legs[i-1]??[];
  segments.push({a,b,length,start:total,heading:Math.atan2(b[0]-a[0],b[1]-a[1]),leg,index:i});
  total+=length;
 }
 // Derive direction changes from the same OSM route geometry.
 const turns=[];
 for(let i=1;i<segments.length;i++){
  const before=segments[i-1],after=segments[i],delta=normAngle(after.heading-before.heading);
  if(before.length<3||after.length<3||Math.abs(delta)<Math.PI*.23)continue;
  // Ignore slow curvature within a single mapped road way.
  if(before.leg[0]&&before.leg[0]===after.leg[0]&&Math.abs(delta)<Math.PI*.45)continue;
  turns.push({at:after.start,point:after.a,direction:delta>0?'Turn left':'Turn right',onto:roadTitle(after.leg[1],after.leg[2]??'')});
 }
 const guide=state=>{
  let best=null,progress=0,score=Infinity;
  for(const s of segments){
   const p=segmentProjection(state.x,state.z,s.a,s.b);
   // Prefer the aligned leg at overlapping ramps without changing the route.
   const rank=p.distance+Math.abs(Math.sin((state.heading??p.heading)-p.heading))*.4;
   if(rank<score){score=rank;best={...s,...p};progress=s.start+p.t*s.length}
  }
  const remaining=Math.max(0,total-progress);
  const finished=!!path.length&&Math.hypot(state.x-path.at(-1)[0],state.z-path.at(-1)[1])<24;
  const next=turns.find(t=>t.at-progress>4);
  const turn=next?{...next,distance:next.at-progress}:null;
  const offRoute=(best?.distance??Infinity)>45;
  let instruction=finished?'Destination reached':offRoute?'Return to the gold route':turn&&turn.distance<1000?turn.direction+' in '+Math.round(turn.distance)+' m'+(turn.onto.startsWith('Unnamed')?'':' · '+turn.onto):'Continue on '+roadTitle(best?.leg?.[1],best?.leg?.[2]??'');
  if(!finished&&offRoute&&best)instruction+=' · '+Math.round(best.distance)+' m';
  return {distance:best?.distance??Infinity,remaining,progress,total,best:best?.index??0,closest:best?[best.x,best.z]:null,finished,offRoute,turn,instruction};
 };
 return {guide,total,turns,path,segments};
}
