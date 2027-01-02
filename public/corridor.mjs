import * as T from 'three';
import {corridor} from './corridor-data.mjs?v=100';
import {isMotorway} from './navigation.mjs?v=101';
import {buildings as pilotBuildings,parks as pilotParks} from './yblock.mjs?v=100';

// A single coordinate space shared with the original DHA Y Block pilot.
const CELL=500;
const key=(x,z)=>Math.floor(x/CELL)+','+Math.floor(z/CELL);
const tileIndex=new Map();
function bucket(x,z){
 const k=key(x,z);
 if(!tileIndex.has(k))tileIndex.set(k,{roads:[],buildings:[],green:[],poi:[],pilotBuildings:[],pilotParks:[]});
 return tileIndex.get(k);
}
const center=p=>p.reduce((v,a)=>[v[0]+a[0]/p.length,v[1]+a[1]/p.length],[0,0]);
for(const road of corridor.roads){
 const [w,kind,p,label]=road;
 for(let i=1;i<p.length;i++){
  const a=p[i-1],b=p[i],x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
  bucket(x,z).roads.push([w,kind,a,b,label]);
 }
}
for(const b of corridor.buildings){const [x,z]=center(b[1]);bucket(x,z).buildings.push(b);}
for(const g of corridor.green){const [x,z]=center(g);bucket(x,z).green.push(g);}
for(const p of corridor.poi)bucket(p[0],p[1]).poi.push(p);
// Map-only overlays: the original Y Block renderer owns these meshes/colliders.
for(const b of pilotBuildings){const [x,z]=center(b[1]);bucket(x,z).pilotBuildings.push(b);}
for(const p of pilotParks){const [x,z]=center(p);bucket(x,z).pilotParks.push(p);}

function roadRibbon(out,a,b,w,y,extra=0){
 const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
 if(len<.03)return;
 const u=dx/len,v=dz/len;
 const q=(s,t)=>[a[0]+s*u-t*v,y,a[1]+s*v+t*u];
 const A=q(-extra,w/2),B=q(len+extra,w/2),C=q(len+extra,-w/2),D=q(-extra,-w/2);
 out.push(...A,...B,...C,...A,...C,...D);
}
function mesh(parent,p,material,rgb,castShadow=!!rgb){
 if(!p.length)return;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 const uv=[];for(let i=0;i<p.length;i+=3)uv.push(p[i]/4,-p[i+2]/4);
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 if(rgb)g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 g.computeVertexNormals();const m=new T.Mesh(g,material);m.receiveShadow=true;m.castShadow=castShadow;parent.add(m);return m;
}
const isPilot=(x,z)=>Math.abs(x)<379&&Math.abs(z)<379;
const asphaltRoad=(kind)=>kind==='motorway'||kind==='motorway_link'||kind==='trunk'||kind==='trunk_link';

export function createCorridor(parent,asphalt,colliders){
 const grass=new T.MeshStandardMaterial({color:0x697e4e,roughness:1});
 const paved=new T.MeshStandardMaterial({color:0xb3ad9f,roughness:.91});
 const white=new T.MeshStandardMaterial({color:0xf2eed9,side:T.DoubleSide});
 const grassPark=new T.MeshStandardMaterial({color:0x517845,roughness:1,side:T.DoubleSide});
 const facade=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide});
 const [minX,minZ,maxX,maxZ]=corridor.bounds;
 const ground=new T.Mesh(new T.PlaneGeometry(maxX-minX,maxZ-minZ),grass);
 ground.rotation.x=-Math.PI/2;ground.position.set((minX+maxX)/2,-.09,(minZ+maxZ)/2);
 ground.receiveShadow=true;parent.add(ground);
 const groups=new Map(),shade=new T.Color();
 const roofs=[0xbdb6a6,0xc2b6a0,0xa9a9a2,0xe0d4bd];
 const walls=[0xe6d6b8,0xc8b59b,0xe4dbcd,0xd4c9b4,0xd7b497];
 const signSprites=[];
 function sign(group,[x,z,name,category]){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#172b35ec';ctx.fillRect(0,0,512,96);
  ctx.fillStyle='#8ce4d0';ctx.fillRect(0,91,512,5);
  ctx.font='bold 32px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText(name,256,43,486);
  ctx.font='18px system-ui';ctx.fillStyle='#c3d4da';ctx.fillText(category,256,73,486);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const panel=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,depthTest:true}));
  panel.position.set(x,4.3,z);panel.scale.set(12,2.25,1);panel.visible=false;group.add(panel);signSprites.push(panel);
 }
 for(const [k,tile] of tileIndex){
  const group=new T.Group();group.name='corridor '+k;group.visible=false;parent.add(group);
  const surface=[],pavement=[],lines=[],green=[],pos=[],rgb=[],windowPos=[],windowRgb=[];
  for(const [w,kind,a,b] of tile.roads){
   const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;if(isPilot(x,z)&&isPilot(...a)&&isPilot(...b))continue;
   const motorway=asphaltRoad(kind),length=Math.hypot(b[0]-a[0],b[1]-a[1]);
   roadRibbon(pavement,a,b,w+(motorway?3:1.6),.022,Math.min(w/2,1));
   roadRibbon(surface,a,b,w,.052,Math.min(w/2,1.15));
   if(length<3||w<6)continue;
   const dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
   const laneCount=motorway?Math.max(2,Math.round(w/3.6)):2;
   const offset=(d,o)=>[a[0]+dx*d-dz*o,a[1]+dz*d+dx*o];
   if(motorway){
    for(const o of [-w/2+.24,w/2-.24])roadRibbon(lines,offset(0,o),offset(length,o),.13,.066);
   }
   for(let lane=1;lane<laneCount;lane++){
    const o=-w/2+w*lane/laneCount;
    for(let d=1;d+3<length;d+=9)roadRibbon(lines,offset(d,o),offset(d+3,o),.11,.066);
   }
  }
  for(const p of tile.green){
   if(p.length<3)continue;
   for(const tri of T.ShapeUtils.triangulateShape(p.map(([x,z])=>new T.Vector2(x,z)),[]))
    for(const i of tri.reverse())green.push(p[i][0],-.015,p[i][1]);
  }
  function emit(col,...vertices){shade.setHex(col);for(const v of vertices){pos.push(...v);rgb.push(shade.r,shade.g,shade.b)}}
  for(const [height,p] of tile.buildings){
   if(p.length<3)continue;
   const [x,z]=center(p);if(isPilot(x,z))continue;
   colliders.addPolygon(p);
   const seed=Math.abs(Math.round(x*19+z*11)),tint=walls[seed%walls.length],roof=roofs[seed%roofs.length];
   for(const tri of T.ShapeUtils.triangulateShape(p.map(([u,v])=>new T.Vector2(u,v)),[]))
    emit(roof,...tri.map(i=>[p[i][0],height,p[i][1]]));
   const area=p.reduce((sum,[u,v],i)=>sum+u*p[(i+1)%p.length][1]-v*p[(i+1)%p.length][0],0);
   for(let i=0;i<p.length;i++){
    const [u,v]=p[i],[a,b]=p[(i+1)%p.length],dx=a-u,dz=b-v,L=Math.hypot(dx,dz);
    if(L<.1)continue;
    emit(tint,[u,0,v],[a,0,b],[a,height,b],[u,0,v],[a,height,b],[u,height,v]);
    // Original geometric facade details, not claimed to be exact photographs.
    if(L<3.8||height<3.2)continue;
    const outX=dz/L*Math.sign(area),outZ=-dx/L*Math.sign(area);
    const point=(d,y)=>[u+dx*d/L+outX*.025,y,v+dz*d/L+outZ*.025];
    const bays=Math.min(12,Math.max(1,Math.floor(L/3.1)));
    const floors=Math.min(6,Math.max(1,Math.floor(height/3)));
    for(let f=0;f<floors;f++)for(let j=0;j<bays;j++){
     const mid=(j+.5)*L/bays,half=Math.min(.8,L/bays*.28),y=f*3+.85,top=Math.min(height-.4,y+1.4);
     if(top<=y)continue;
     const A=point(mid-half,y),B=point(mid+half,y),C=point(mid+half,top),D=point(mid-half,top);
     shade.setHex(0x42545c);for(const vertex of [A,B,C,A,C,D]){windowPos.push(...vertex);windowRgb.push(shade.r,shade.g,shade.b);}
    }
   }
  }
  mesh(group,green,grassPark);mesh(group,pavement,paved);mesh(group,surface,asphalt);mesh(group,lines,white);mesh(group,pos,facade,rgb);
  const detail=mesh(group,windowPos,facade,windowRgb,false);
  for(const poi of tile.poi)sign(group,poi);
  // Measure actual geometry, including long road segments crossing cell edges.
  group.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(group);
  groups.set(k,{group,bounds,detail});
 }
 let lastCell='',lastSigns=0;const point=new T.Vector3();
 function update(s,now){
  // Neighborhood chunks are visible only near the player. Geometry is static.
  const k=Math.floor(s.x/75)+','+Math.floor(s.z/75);
  if(lastCell!==k){
   lastCell=k;point.set(s.x,2,s.z);
   // 850 m exceeds the 700 m camera far plane, including camera offsets
   // and 75 m refresh-cell travel. Colliders are never removed.
   for(const {group,bounds,detail} of groups.values()){
    const d=bounds.distanceToPoint(point);
    group.visible=d<=850;
    // Geometry representing flat distant windows is unnecessary through haze.
    // Keep the full walls/roofs and all close facade detail intact.
    if(detail)detail.visible=d<=325;
   }
  }
  if(now-lastSigns>180){lastSigns=now;for(const sign of signSprites)
   sign.visible=Math.hypot(sign.position.x-s.x,sign.position.z-s.z)<75;}
 }
 return {update};
}

export function journeyInfo(state,path){
 let distance=Infinity,best=0,remaining=0,progress=0,total=0;
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  if(length===0)continue;
  const t=Math.max(0,Math.min(1,((state.x-a[0])*dx+(state.z-a[1])*dz)/(length*length)));
  const d=Math.hypot(state.x-a[0]-dx*t,state.z-a[1]-dz*t);
  if(d<distance){distance=d;best=i;progress=total+t*length;}
  total+=length;
 }
 remaining=Math.max(0,total-progress);
 return {distance,remaining,best,finished:Math.hypot(state.x-path.at(-1)[0],state.z-path.at(-1)[1])<24};
}
export function drawJourneyMap(state,canvas,path,{overview=false,nav=null,destination='Lake City',origin='DHA Y Block',road=null}={}){
 const ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
 const xs=path.map(p=>p[0]),zs=path.map(p=>p[1]);
 const minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);
 const scale=overview?Math.min((W-52)/Math.max(1,maxX-minX),(H-52)/Math.max(1,maxZ-minZ)):.68;
 const cx=overview?(minX+maxX)/2:state.x,cz=overview?(minZ+maxZ)/2:state.z;
 const toScreen=p=>[W/2+(p[0]-cx)*scale,H/2+(p[1]-cz)*scale];
 const visible=p=>p[0]>=8&&p[0]<=W-8&&p[1]>=8&&p[1]<=H-8;
 ctx.fillStyle='#142522';ctx.fillRect(0,0,W,H);
 const mapLabels=[];
 function line(p,col,w,dashed=false){
  if(!p.length)return;
  ctx.beginPath();p.forEach((v,i)=>{const [x,z]=toScreen(v);i?ctx.lineTo(x,z):ctx.moveTo(x,z)});
  ctx.strokeStyle=col;ctx.lineWidth=w;ctx.lineCap='round';ctx.lineJoin='round';ctx.setLineDash(dashed?[5,5]:[]);ctx.stroke();ctx.setLineDash([]);
 }
 function label(text,p,col='#e6ede8',size=15){
  if(!text||!visible(p))return;
  ctx.font='bold '+size+'px system-ui';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#132321';ctx.strokeText(text,p[0],p[1]);ctx.fillStyle=col;ctx.fillText(text,p[0],p[1]);
 }
 if(!overview){
  const gx=Math.floor(state.x/CELL),gz=Math.floor(state.z/CELL),labels=[];
  const halfX=W/(2*scale)+15,halfZ=H/(2*scale)+15;
  const insideBox=p=>!(p.every(v=>v[0]<cx-halfX)||p.every(v=>v[0]>cx+halfX)||p.every(v=>v[1]<cz-halfZ)||p.every(v=>v[1]>cz+halfZ));
  function polygon(p,col){if(!insideBox(p))return;ctx.beginPath();p.forEach((v,i)=>{const [u,w]=toScreen(v);i?ctx.lineTo(u,w):ctx.moveTo(u,w)});ctx.fillStyle=col;ctx.fill();}

  for(let x=gx-1;x<=gx+1;x++)for(let z=gz-1;z<=gz+1;z++){
   const tile=tileIndex.get(x+','+z);if(!tile)continue;
   for(const p of [...tile.green,...tile.pilotParks])polygon(p,'#294d35');
   for(const [,p] of [...tile.buildings,...tile.pilotBuildings])polygon(p,'#3e4d46');
   for(const [w,kind,a,b,name] of tile.roads){
    if(!insideBox([a,b]))continue;
    line([a,b],isMotorway(kind)?'#769698':'#697f7a',Math.max(1.3,w*scale));
    if(name){const pos=[(a[0]+b[0])/2,(a[1]+b[1])/2],p=toScreen(pos);if(visible(p))labels.push({name,p,rank:isMotorway(kind)?0:1,d:Math.hypot(p[0]-W/2,p[1]-H/2)});}
   }
   for(const [u,v,name,kind] of tile.poi){const p=toScreen([u,v]);if(visible(p)&&['suburb','neighbourhood','quarter','village','park'].includes(kind))labels.push({name,p,rank:2,d:Math.hypot(p[0]-W/2,p[1]-H/2)});}
  }
  const used=[],names=new Set();
  for(const o of labels.sort((a,b)=>a.rank-b.rank||a.d-b.d)){
   if(used.length>=5||names.has(o.name)||used.some(p=>Math.hypot(p[0]-o.p[0],p[1]-o.p[1])<62)||Math.hypot(o.p[0]-W/2,o.p[1]-H/2)<24)continue;
   names.add(o.name);used.push(o.p);mapLabels.push([o.name.length>25?o.name.slice(0,23)+'…':o.name,o.p,'#b9cfca',12]);
  }
 }
 // A dark casing keeps the planned route legible even on a motorway.
 line(path,'#233138',overview?9:10);line(path,'#f4ca65',overview?5:6);
 for(const args of mapLabels)label(...args);
 if(!overview&&nav?.turn&&nav.turn.distance<950){
  const p=toScreen(nav.turn.point);
  if(visible(p)){ctx.beginPath();ctx.arc(p[0],p[1],9,0,Math.PI*2);ctx.fillStyle='#ffd45f';ctx.fill();label(nav.turn.direction==='Turn left'?'↰':'↱',[p[0],p[1]+5],'#142522',17);}
 }
 if(!overview&&nav?.offRoute&&nav.closest)line([[state.x,state.z],nav.closest],'#77e1cc',3,true);
 if(overview){
  for(const [p,name] of [[path[0],origin],[path.at(-1),destination]]){
   const q=toScreen(p);ctx.beginPath();ctx.arc(q[0],q[1],5,0,Math.PI*2);ctx.fillStyle='#77e1cc';ctx.fill();
   label(name,[Math.max(55,Math.min(W-55,q[0])),Math.max(16,Math.min(H-12,q[1]-12))],'#e7f5f0',14);
  }
 }
 const car=toScreen([state.x,state.z]);
 if(visible(car)){
  ctx.save();ctx.translate(...car);ctx.rotate(Math.PI-state.heading);
  ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(7,7);ctx.lineTo(0,4);ctx.lineTo(-7,7);ctx.closePath();ctx.fillStyle='#fff';ctx.strokeStyle='#10252b';ctx.lineWidth=2.2;ctx.fill();ctx.stroke();ctx.restore();
 }
 ctx.textAlign='left';ctx.font='bold 12px system-ui';ctx.fillStyle='#b9cfca';ctx.fillText(overview?'FULL ROUTE':'LOCAL MAP',9,H-9);
}
