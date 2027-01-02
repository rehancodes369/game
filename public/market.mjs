import {paving,frontage,plantStreet,fixtures} from './streetscape.mjs?v=092';
import {signs} from './signs.mjs?v=081';
import * as T from 'three';
import {roads,buildings,places,parks,limit,edges,trees} from './yblock.mjs?v=080';

// Local metres, east +X and south +Z. North stays up on the HUD.
export function marketMap(){
 const panel=document.getElementById('map'),dot=document.getElementById('dot');
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 canvas.width=canvas.height=360;panel.prepend(canvas);
 const base=document.createElement('canvas'),b=base.getContext('2d');
 base.width=base.height=limit*4;b.translate(limit*2,limit*2);b.scale(2,2);
 b.fillStyle='#273436';b.fillRect(-limit,-limit,limit*2,limit*2);
 function path(p){b.beginPath();for(const [x,z] of p)b.lineTo(x,z);}
 for(const p of parks){path(p);b.fillStyle='#386547';b.fill();}
 for(const [,p] of buildings){path(p);b.fillStyle='#4b5659';b.fill();}
 b.lineJoin=b.lineCap='round';
 for(const [w,p] of roads){path(p);b.strokeStyle=w>=8?'#ebca86':'#adb9bb';b.lineWidth=w;b.stroke();}
 for(const [x,z] of places){b.fillStyle='#5af3dd';b.fillRect(x-2,z-2,4,4);}
 let last=0;
 return (s,now)=>{
  if(now-last<55)return;
  last=now;ctx.fillStyle='#0f1e25';ctx.fillRect(0,0,360,360);
  ctx.drawImage(base,180-2*(limit+s.x),180-2*(limit+s.z));
  dot.style.transform='rotate('+(Math.PI-s.heading)+'rad)';
 };
}

export function makeMarket(group,asphalt,colliders){
 const ground=new T.Mesh(new T.PlaneGeometry(limit*2+1000,limit*2+1000),paving(0xd8d3c8,6,4));
 ground.material.map.repeat.setScalar((limit*2+1000)/4);ground.rotation.x=-Math.PI/2;ground.position.y=-.03;ground.receiveShadow=true;group.add(ground);
 const street=[],green=[],paint=[];
 function ribbon(buffer,a,b,w,y,extra=0){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  if(!len)return;
  const u=dx/len,v=dz/len;
  const corner=(s,t)=>[a[0]+s*u-t*v,y,a[1]+s*v+t*u];
  const A=corner(-extra,w/2),B=corner(len+extra,w/2),C=corner(len+extra,-w/2),D=corner(-extra,-w/2);
  buffer.push(...A,...B,...C,...A,...C,...D);
 }
 for(const [w,p] of roads)for(let i=1;i<p.length;i++){
  const a=p[i-1],b=p[i],l=Math.hypot(a[0]-b[0],a[1]-b[1]);
  ribbon(street,a,b,w,.054,Math.min(w*.28,1.4));
  if(w<7||l<9)continue;
  const at=d=>a.map((v,j)=>v+(b[j]-v)*d/l);
  for(let d=3;d+3<l-2;d+=7)ribbon(paint,at(d),at(d+2.7),.13,.065);
 }
 function surface(vertices,mat){
  if(!vertices.length)return;
  const geo=new T.BufferGeometry(),uv=[];
  for(let i=0;i<vertices.length;i+=3)uv.push(vertices[i]/3,-vertices[i+2]/3);
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  const m=new T.Mesh(geo,mat);m.receiveShadow=true;group.add(m);
 }
 function triangles(p){return T.ShapeUtils.triangulateShape(p.map(([x,z])=>new T.Vector2(x,z)),[]);}
 for(const p of parks)for(const t of triangles(p))for(const j of t.reverse())green.push(p[j][0],0,p[j][1]);
 surface(green,new T.MeshStandardMaterial({color:0x749355,side:T.DoubleSide}));
 surface(street,asphalt);surface(paint,new T.MeshStandardMaterial({color:0xefe8d0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
 const border=[],curbs=[],white=[];
 for(const ring of edges)for(let i=1;i<ring.length;i++){
  const [x,z]=ring[i-1],[X,Z]=ring[i],length=Math.hypot(X-x,Z-z);
  if(length<.06)continue;
  const angle=Math.atan2(Z-z,X-x),u=Math.cos(angle),v=Math.sin(angle);
  const at=(d,offset)=>[x+d*u+v*offset,z+d*v-u*offset];
  ribbon(border,at(0,1),at(length,1),2.1,.028,.1);
  if(length>4)ribbon(white,at(.1,-.29),at(length-.1,-.29),.089,.062);
  const count=Math.ceil(length/1.5);
  for(let j=0;j<count;j++){
   const [a,b]=at((j+.5)*length/count,.055);
   curbs.push([a,.085,b,length/count,.21,.21,angle,j%2?0x393835:0xd9ae55]);
  }
 }
 surface(border,paving(0xf3efdf,12,6));
 surface(white,new T.MeshStandardMaterial({color:0xe6dfcb}));
 function instances(geo,rows,shadow){
  const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.85}),rows.length);
  const m=new T.Matrix4(),c=new T.Color();
  rows.forEach(([x,y,z,w,h,d,angle,col],i)=>{
   mesh.setMatrixAt(i,m.makeRotationY(-angle).scale(new T.Vector3(w,h,d)).setPosition(x,y,z));
   mesh.setColorAt(i,c.setHex(col));
  });
  mesh.receiveShadow=true;mesh.castShadow=shadow;group.add(mesh);
 }
 instances(new T.BoxGeometry(),curbs,false);
 plantStreet(group,trees,colliders);fixtures(signs,roads,instances);
 const glazing=frontage(),details=[],footings=[];
 // Bake facade strips and roofs in spatial batches to cull distant blocks.
 const groups=new Map(),shade=new T.Color();
 for(const [buildingIndex,[height,p]] of buildings.entries()){
  colliders?.addPolygon(p);
  const key=Math.floor(p[0][0]/120)+','+Math.floor(p[0][1]/120);
  if(!groups.has(key))groups.set(key,{pos:[],rgb:[]});
  const {pos,rgb}=groups.get(key);
  function emit(col,...points){
   shade.setHex(col);for(const point of points){pos.push(...point);rgb.push(shade.r,shade.g,shade.b);}
  }
  for(const t of triangles(p))emit(0xbdb6a8,...t.map(j=>[p[j][0],height,p[j][1]]));
  const tint=[0xe7dac3,0xd4b79c,0xd7d7ce,0xcfa983,0xf0e7d8][Math.abs(Math.floor(p[0][0]))%5];
  const area=p.reduce((a,[x,z],i)=>{const [u,v]=p[(i+1)%p.length];return a+x*v-z*u;},0);
  p.forEach(([x,z],i)=>{
   const [xx,zz]=p[(i+1)%p.length],dx=xx-x,dz=zz-z,L=Math.hypot(dx,dz);
   if(L<.1)return;
   const point=(t,y,k)=>[x+(dx*t+dz*k*Math.sign(area))/L,y,z+(dz*t-dx*k*Math.sign(area))/L];
   function rect(l,r,b,t,off,col){
    const a=point(l,b,off),c=point(r,b,off),d=point(r,t,off),e=point(l,t,off);
    emit(col,a,c,d,a,d,e);
   }
   const variant=Math.abs(Math.floor(p[0][0]*7+p[0][1]*3))%4;
   const frame=[0x342922,0x34414a,0x443731,0x252a2c][variant];
   const angle=Math.atan2(dz,dx);
   function beam(t,y,k,w,h,depth,color){
    const [px,,pz]=point(t,y,k);details.push([px,y,pz,w,h,depth,angle,color]);
   }
   rect(0,L,-.12,height,0,tint);
   if(L>2){
    const A=point(0,.038,0),B=point(L,.038,0),C=point(L,.038,.87),D=point(0,.038,.87);
    footings.push(...A,...B,...C,...A,...C,...D);
   }
   rect(0,L,0,.29,.04,0x74695e);
   rect(0,L,height-.24,height,.065,0xf7ebda);
   if(height>7)rect(0,L,2.75,3.31,.13,[0x415963,0x814633,0x386254,0x5e4844][Math.abs(Math.floor(x))%4]);
   if(L<3)return;
   const count=Math.max(1,Math.round(L/(variant===2?4.8:3.95))),w=L/count;
   beam(L/2,height-.13,.12,L,.25,.42,0xeaddca);
   if(L>6)beam(L/2,2.58,.44,L,.11,.95,frame);
   for(let y=0;y+3<=height;y+=3.3){
    const shop=signs.some(s=>s.building===buildingIndex&&s.edge===i);
    const inset=y===0?.14:[.25,.5,.21,.36][variant];
    if(y>0)beam(L/2,y+2.78,.13,L,.14,.35,0xf1eadd);
    for(let j=0;j<count;j++){
     const a=j*w+inset,b=(j+1)*w-inset;
     const bot=y===0?.08:y+(variant===2?.22:.59),top=y+2.51;
     rect(a-.075,b+.075,bot-.06,top+.06,.04,frame);
     glazing.pane(key,(y===0&&(shop||variant===2)?0:4)+(variant+j+Math.round(y))%4,
      point(a,bot,.085),point(b,bot,.085),point(b,top,.085),point(a,top,.085),area>0);
     if(y>0){
      rect(a-.13,b+.13,bot-.17,bot-.06,.055,0x9f9383);
      if(variant===1||variant===3)beam(a-.16,y+1.56,.137,.24,3.16,.36,variant===1?0x764836:0xd2c7b2);
     }
    }
   }
  });
 }
 glazing.build(group);
 instances(new T.BoxGeometry(),details,true);
 const shadow=new T.BufferGeometry(),opacity=[];
 for(let i=0;i<footings.length/3;i++)opacity.push(0,0,0,[0,1,3].includes(i%6)?.46:0);
 shadow.setAttribute('position',new T.Float32BufferAttribute(footings,3));
 shadow.setAttribute('color',new T.Float32BufferAttribute(opacity,4));
 group.add(new T.Mesh(shadow,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide})));
 const facade=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide});
 for(const {pos,rgb} of groups.values()){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.computeVertexNormals();
  const block=new T.Mesh(geo,facade);block.receiveShadow=block.castShadow=true;group.add(block);
 }
 const nearest=document.getElementById('legend');
 const trim=new T.MeshStandardMaterial({color:0x252a2c,roughness:.62});
 const boards=signs.map(({title,x,z,nx,nz,width},i)=>{
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
  const c=canvas.getContext('2d');
  c.fillStyle=['#193944','#813f32','#634664','#235242'][i%4];c.fillRect(0,0,512,96);
  c.fillStyle='#ffcd74';c.fillRect(0,88,512,8);
  c.fillStyle='#fff7e4';c.font='bold 39px sans-serif';c.textAlign='center';
  c.fillText(title,256,60,484);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const board=new T.Group();
  board.position.set(x,3.15,z);
  board.rotation.y=Math.atan2(nx,nz);
  // Wall trim projects 13 cm. The casing meets the wall and its
  // opaque printed face sits 5 mm beyond the casing to avoid flicker.
  const casing=new T.Mesh(new T.BoxGeometry(width,1.04,.20),trim);
  casing.position.z=.10;
  const face=new T.Mesh(new T.PlaneGeometry(width-.08,.96),
    new T.MeshBasicMaterial({map,toneMapped:false}));
  face.position.z=.205;
  map.anisotropy=8;
  const awning=new T.Mesh(new T.BoxGeometry(width+.16,.105,1.16),trim);
  awning.position.set(0,-.65,.61);
  const strip=new T.Mesh(new T.BoxGeometry(width-.2,.035,.046),new T.MeshBasicMaterial({color:0xffdea5}));
  strip.position.set(0,-.71,1.09);
  board.add(casing,face,awning,strip);group.add(board);
  return board;
 });
 const update=s=>{
  let closest=75,index=-1;
  for(const [i,board] of boards.entries()){
   const d=Math.hypot(board.position.x-s.x,board.position.z-s.z);
   if(d<closest){closest=d;index=i;}
  }
  const text=index<0?'Y Block · OSM':places[index][2]+' · '+Math.round(closest)+' m';
  if(nearest.textContent!==text)nearest.textContent=text;
 };
 update.time=mode=>{glazing.glass.emissiveIntensity=mode==='night'?1.48:mode==='sunset'?.76:.16;};
 return update;
}
