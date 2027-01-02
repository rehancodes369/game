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

export function makeMarket(group,asphalt){
 const ground=new T.Mesh(new T.PlaneGeometry(limit*2+1000,limit*2+1000),new T.MeshStandardMaterial({color:0xa99f86}));
 ground.rotation.x=-Math.PI/2;ground.position.y=-.03;ground.receiveShadow=true;group.add(ground);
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
 surface(border,new T.MeshStandardMaterial({color:0xcac4b9}));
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
 const trunks=[],crowns=[];
 trees.forEach(([x,z],i)=>{
  if(i%3===0)return;
  const h=3.4+(i%7)*.34;
  trunks.push([x,h*.4,z,.15,h*.8,.15,0,0x654433]);
  for(let j=0;j<3;j++)crowns.push([x+.65*Math.sin(j*2+i),h-j*.36,z+.65*Math.cos(j*2+i),1.45,1.5,1.33,i+j,[0x517241,0x6b893f,0x3e6133][(i+j)%3]]);
 });
 instances(new T.CylinderGeometry(.65,1,1,7),trunks,true);
 instances(new T.IcosahedronGeometry(1,0),crowns,true);
 // Bake facade strips and roofs in spatial batches to cull distant blocks.
 const groups=new Map(),shade=new T.Color();
 for(const [height,p] of buildings){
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
   rect(0,L,-.12,height,0,tint);
   rect(0,L,0,.29,.04,0x74695e);
   rect(0,L,height-.24,height,.065,0xf7ebda);
   if(height>7)rect(0,L,2.75,3.31,.13,[0x415963,0x814633,0x386254,0x5e4844][Math.abs(Math.floor(x))%4]);
   if(L<3)return;
   const count=Math.max(1,Math.round(L/3.9)),w=L/count;
   for(let y=0;y+3<=height;y+=3.3){
    if(y>0||height<=7)rect(0,L,y+2.78,y+3,.075,0xf5eddd);
    for(let j=0;j<count;j++){
     const a=j*w+.35,b=(j+1)*w-.35;
     rect(a,b,y+(y===0&&j===0?.08:.78),y+2.54,.052,0x344956);
     rect(a,b,y+2.08,y+2.42,.08,0x70909b);
     rect(a+w*.35,a+w*.35+.08,y+.78,y+2.54,.092,0xc8c4bb);
    }
   }
  });
 }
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
  board.add(casing,face);group.add(board);
  return board;
 });
 return s=>{
  let closest=75,index=-1;
  for(const [i,board] of boards.entries()){
   const d=Math.hypot(board.position.x-s.x,board.position.z-s.z);
   if(d<closest){closest=d;index=i;}
  }
  const text=index<0?'Y Block · OSM':places[index][2]+' · '+Math.round(closest)+' m';
  if(nearest.textContent!==text)nearest.textContent=text;
 };
}
