import * as T from 'three';

// Original procedural surfaces. A fixed seed keeps each storefront stable on reset.
function randomSequence(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
function texture(width,height,draw){
 const source=document.createElement('canvas');source.width=width;source.height=height;
 draw(source.getContext('2d'),randomSequence(920));
 const map=new T.CanvasTexture(source);
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return map;
}
function grain(c,w,h,random,amount){
 const data=c.getImageData(0,0,w,h);
 for(let i=0;i<data.data.length;i+=4){
  const v=(random()-.5)*amount;
  for(let k=0;k<3;k++)data.data[i+k]+=v;
 }
 c.putImageData(data,0,0);
}
export function paving(color,rows,cols){
 const map=texture(512,512,(c,rand)=>{
  const w=512/cols,h=512/rows;
  c.fillStyle='#77716a';c.fillRect(0,0,512,512);
  for(let j=0;j<rows;j++)for(let i=-1;i<cols;i++){
   const x=(i+.5*(j%2))*w,y=j*h,v=Math.floor(194+rand()*37);
   c.fillStyle='rgb('+v+','+(v-3)+','+(v-9)+')';c.fillRect(x+1,y+1,w-2,h-2);
   c.fillStyle='#ffffff61';c.fillRect(x+1,y+1,w-2,1.4);
   c.fillStyle='#39241629';c.fillRect(x+1,y+h-3,w-2,2);
  }
  grain(c,512,512,rand,29);
 });
 map.wrapS=map.wrapT=T.RepeatWrapping;
 return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.014,color,roughness:.94});
}

// Four shop interiors and four upper-floor treatments in a single atlas.
function shopAtlas(){
 return texture(1024,1024,(c,rand)=>{
  for(let id=0;id<8;id++){
   c.save();c.translate((id%2)*512,Math.floor(id/2)*256);
   c.beginPath();c.rect(0,0,512,256);c.clip();
   const fill=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
   const warm=['#ffcf88','#ffe9bf','#f3ad64','#ffe6b5'][id%4];
   const sky=c.createLinearGradient(0,0,0,256);
   sky.addColorStop(0,'#263945');sky.addColorStop(.37,'#577280');sky.addColorStop(.6,'#33424a');sky.addColorStop(1,'#141d21');
   fill(0,0,512,256,sky);
   if(id<4){
    fill(0,0,512,256,['#352b23','#23282c','#322525','#202c2e'][id]);
    fill(52,45,408,147,'#5b4333');
    if(id===2||id===3){
     fill(50,40,412,122,id===2?'#355053':'#482f24');
     for(let x=68;x<455;x+=130){
      fill(x,67,110,72,'#b58b54');fill(x+3,70,104,66,'#212f30');
      for(let j=0;j<7;j++)fill(x+9,79+j*7,32+rand()*54,2,'#e4d5ab');
     }
    }else for(let shelf=0;shelf<3;shelf++){
     const y=62+shelf*38;
     for(let x=61;x<452;x+=13){
      const h=7+rand()*20;
      fill(x,y+24-h,5+rand()*6,h,['#ce9f6e','#8d5838','#e2c698','#745047','#baba90'][Math.floor(rand()*5)]);
     }
     fill(52,y+24,408,4,'#221e1b');fill(52,y+28,408,2,warm);
    }
    fill(0,158,512,46,'#72533c');fill(0,154,512,6,'#e5b576');
    for(let x=0;x<512;x+=12)fill(x,162,3,39,'#402e25');
    for(const x of (id===1?[134,361]:[76,253,436])){
     fill(x,0,2,42,'#181919');
     const light=c.createRadialGradient(x,48,4,x,48,63);
     light.addColorStop(0,'#ffce8cc4');light.addColorStop(1,'#ffc76500');
     fill(x-63,0,126,112,light);fill(x-15,41,32,8,'#fff4cf');
    }
    c.globalAlpha=id===0?.6:.34;fill(0,0,512,256,sky);c.globalAlpha=1;
    fill(0,212,512,44,'#171c2099');
   }else{
    const stop=[65,126,22,171][id-4];
    for(let y=6;y<stop;y+=6)fill(0,y,512,4,'#d6d0ba59');
    for(let i=0;i<6;i++)fill(23+rand()*483,0,7+rand()*22,256,'#14252e42');
    fill(0,0,512,29,'#111a2266');
   }
   const frames=id<4?[0,155,254,353,506]:[0,168,337,506];
   for(const x of frames){fill(x,0,7,256,'#10191e');fill(x,0,1.5,256,'#b9bbad');}
   for(const y of [0,49,248])fill(0,y,512,6,'#121c23');
   if(id<4)for(const x of [238,271]){fill(x,115,5,59,'#e1cd9f');fill(x+5,115,3,59,'#25272a');}
   c.restore();
  }
  grain(c,1024,1024,rand,8);
 });
}
export function frontage(){
 const atlas=shopAtlas();
 const glass=new T.MeshStandardMaterial({map:atlas,roughness:.18,metalness:.26,envMapIntensity:1.35,
  emissiveMap:atlas,emissive:0xffc48a,emissiveIntensity:.14,side:T.DoubleSide});
 const panes=new Map();
 function pane(key,id,a,b,c,d,reverse){
  if(!panes.has(key))panes.set(key,{positions:[],uv:[]});
  const {positions,uv}=panes.get(key);
  const u=(id%2)*.5+.002,v=1-Math.floor(id/2)*.25-.002;
  const l=reverse?u+.496:u,r=reverse?u:u+.496;
  positions.push(...a,...b,...c,...a,...c,...d);
  uv.push(l,v-.246,r,v-.246,r,v,l,v-.246,r,v,l,v);
 }
 function build(group){
  for(const {positions,uv} of panes.values()){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
   const obj=new T.Mesh(geo,glass);obj.receiveShadow=true;group.add(obj);
  }
  panes.clear();
 }
 return {pane,build,glass};
}

export function plantStreet(group,trees,colliders){
 const rand=randomSequence(209),leaf=texture(512,512,(c,r)=>{
  for(let i=0;i<75;i++){
   const a=r()*Math.PI*2,rad=178*Math.sqrt(r()),x=256+rad*Math.cos(a),y=256+rad*Math.sin(a);
   for(let j=0;j<92;j++){
    const t=r()*Math.PI*2,d=59*Math.sqrt(r());
    const light=26+(1-y/512)*24+r()*18;
    c.fillStyle='hsl('+(68+27*r())+',39%,'+light+'%)';
    c.beginPath();c.ellipse(x+Math.cos(t)*d,y+Math.sin(t)*d,4+r()*6,2+r()*4,t,0,7);c.fill();
   }
  }
 });
 const leaves=new T.MeshStandardMaterial({map:leaf,alphaTest:.47,side:T.DoubleSide,roughness:1});
 const bark=new T.MeshStandardMaterial({color:0x644937,roughness:1});
 const shade=texture(128,128,c=>{
  const grad=c.createRadialGradient(64,64,1,64,64,64);
  grad.addColorStop(0,'#110c08b0');grad.addColorStop(.22,'#2017065a');grad.addColorStop(1,'#21180200');
  c.fillStyle=grad;c.fillRect(0,0,128,128);
 });
 const ao=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false});
 const plane=new T.PlaneGeometry(),log=new T.CylinderGeometry(.62,1,1,7);
 const trunks=[],cards=[],contacts=[],obj=new T.Object3D();
 function place(list,x,y,z,w,h,d,rx,ry,rz){
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz,'YXZ');obj.updateMatrix();list.push(obj.matrix.clone());
 }
 trees.forEach(([x,z],i)=>{
  if(i%3===0)return;
  const h=3.5+rand()*2.2;
  colliders?.add(x,z,.17);
  place(trunks,x,h*.4,z,.17,h*.8,.17,0,0,0);
  place(contacts,x,.042,z,4,4,1,-Math.PI/2,0,0);
  for(let j=0;j<4;j++){
   const a=j*1.571+i;
   place(trunks,x+.41*Math.sin(a),h*.73,z+.41*Math.cos(a),.086,1.69,.086,.59,a,0);
   const x1=x+.91*Math.sin(a),z1=z+.91*Math.cos(a),y=h+rand()*.8-.5;
   for(let k=0;k<3;k++)place(cards,x1,y,z1,3.2,3.05,1,k===2?.87:rand()*.43-.21,a+k*1.57,rand()-.5);
  }
 });
 function batch(geometry,material,transforms,cast){
  const mesh=new T.InstancedMesh(geometry,material,transforms.length);
  transforms.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.castShadow=cast;mesh.receiveShadow=cast;group.add(mesh);
 }
 batch(log,bark,trunks,true);batch(plane,leaves,cards,true);batch(plane,ao,contacts,false);
}
// Keep sidewalk fixtures clear of the mapped carriageways.
export function fixtures(signs,roads,instances){
 const metal=0x29343a,wood=0x925b36,frames=[],pots=[],green=[];
 const segments=roads.flatMap(([w,p])=>p.slice(1).map(([u,v],i)=>[...p[i],u-p[i][0],v-p[i][1],w/2]));
 function clear(x,z){
  return segments.every(([a,b,u,v,r])=>{
   const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));
   return Math.hypot(x-a-u*t,z-b-v*t)>r+1.05;
  });
 }
 signs.forEach(({x,z,nx,nz,width},i)=>{
  const angle=Math.atan2(-nx,nz);
  function position(t,d){return [x+nz*t+nx*d,z-nx*t+nz*d];}
  function part(t,h,d,w,y,l,tint){
   const [a,b]=position(t,d);frames.push([a,h,b,w,y,l,angle,tint]);
  }
  for(const side of [-1,1]){
   const [a,b]=position(side*(width/2-.28),1.04);
   if(!clear(a,b))continue;
   pots.push([a,.31,b,.41,.63,.41,angle,i%2?0x8d6349:0x454747]);
   for(let j=0;j<6;j++)green.push([a+.19*Math.cos(j*3),.83+j*.066,b+.18*Math.sin(j*3),.33,.41,.33,j,[0x3b612a,0x648339,0x466329][j%3]]);
  }
  if(!clear(...position(1.6,2.28))||!clear(...position(2.62,2.28)))return;
  for(const t of [.85,2.35]){
   part(t,.23,2.33,.075,.49,.53,metal);
   part(t,.67,2.12,.06,.55,.055,metal);
  }
  for(let j=0;j<4;j++){
   part(1.6,.49,2.14+j*.13,1.92,.055,.11,wood);
   part(1.6,.64+j*.093,2.155,1.92,.076,.042,wood);
  }
 });
 instances(new T.BoxGeometry(),frames,true);
 instances(new T.CylinderGeometry(1,.73,1,12),pots,true);
 instances(new T.IcosahedronGeometry(1,1),green,true);
}
