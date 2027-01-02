import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
const assetCache=new Map();
let loaderPromise;
function getLoader(){return loaderPromise??=import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js').then(({GLTFLoader})=>new GLTFLoader());}
function attachRealCar(model,sport){
 const url=sport?'./bmw_m4_gt3.glb':'./suzuki_alto_works_ha36s.glb';
 if(!assetCache.has(url))assetCache.set(url,getLoader().then(loader=>loader.loadAsync(url)).catch(e=>{assetCache.delete(url);throw e;}));
 return assetCache.get(url).then(asset=>{
 const root=asset.scene.clone(true);root.rotation.y=sport?0:Math.PI;root.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(root),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
 const scale=(sport?4.65:3.6)/size.z;
 const holder=new T.Group();holder.scale.setScalar(scale);holder.add(root);root.position.set(-center.x,-bounds.min.y,-center.z);
 root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;for(const m of (Array.isArray(o.material)?o.material:[o.material])){if(m?.map)m.map.anisotropy=8;if(m?.normalMap)m.normalMap.anisotropy=8;}}});
 for(const o of model.g.children)if(o.isMesh||o.isGroup)o.visible=false;
 // Preserve the ground shadow plane.
 for(const o of model.g.children)if(o.isMesh&&o.material.transparent&&!o.material.depthWrite)o.visible=true;
 model.g.add(holder);model.real=holder;model.g.visible=true;
 if(model.kit)model.kit.visible=false;
 }).catch(e=>{console.error('Car asset failed',url,e);const status=document.querySelector('#status');if(status){status.hidden=false;status.textContent='3D model failed to load: '+url;}});
}
const mat=(color,roughness=.7,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
function mesh(parent,g,m,x,y,z){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
const boxes=new Map();
function cube(p,w,h,d,m,x,y,z){const key=[w,h,d].join(':');if(!boxes.has(key))boxes.set(key,new T.BoxGeometry(w,h,d));const o=mesh(p,boxes.get(key),m,x,y,z);if(h<.16||w<.16||d<.16)o.castShadow=false;return o;}
const paintMaterial=color=>new T.MeshPhysicalMaterial({color,roughness:.24,metalness:.28,clearcoat:1,clearcoatRoughness:.11,envMapIntensity:1.2});
import {contact} from './shadows.mjs?v=045';
const decals=new Map();
function contactShadow(group,kind,x=0,z=0){
  const [w,d,y]=kind==='wall'?[15,19,-.093]:kind==='tree'?[5.2,5.2,-.092]:[3.2,6,.095];
  if(!decals.has(kind)){
    const n=256,bytes=new Uint8Array(n*n*4);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const alpha=contact(kind,((i+.5)/n-.5)*w,((j+.5)/n-.5)*d);
      bytes[(j*n+i)*4+3]=Math.round(255*alpha);
    }
    const map=new T.DataTexture(bytes,n,n);
    map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true;
    const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false});
    decals.set(kind,new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),material));
  }
  const patch=decals.get(kind).clone();
  patch.position.set(x,y,z);group.add(patch);
}
export function batchStaticWorld(scene){const groups=new Map();for(const o of [...scene.children]){if(!o.isMesh)continue;const key=[o.geometry.uuid,o.material.uuid,o.castShadow,o.receiveShadow,Math.floor(o.position.z/112)].join(':');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);}for(const group of groups.values()){if(group.length<3)continue;const first=group[0],batch=new T.InstancedMesh(first.geometry,first.material,group.length);batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;for(let i=0;i<group.length;i++){const o=group[i];o.updateMatrix();batch.setMatrixAt(i,o.matrix);scene.remove(o);}batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();scene.add(batch);}}

export function car(p,sport){
 const g=new T.Group();p.add(g);g.visible=false;
 contactShadow(g,sport?'sport':'local');
 const model={g,wheels:[],paint:paintMaterial(sport?0xdca32a:0xe5e8e9)};
 model.ready=attachRealCar(model,sport);return model;
}
export function applyBodyKit(model,sport,enabled){
 // Original GLB body is retained until dedicated compatible kits are available.
}
import {surface} from './surfaces.mjs?v=045';
const tiles=new Map();
const pbrCache=new Map();
function pbr(kind){
 if(!pbrCache.has(kind)){
 const file=kind==='asphalt'?'Asphalt001_2K-JPG.zip':'Grass001_1K-JPG.zip';
 pbrCache.set(kind,Promise.all([import('https://cdn.jsdelivr.net/npm/fflate@0.8.2/esm/browser.js'),fetch('./'+file).then(r=>{if(!r.ok)throw Error(file+' '+r.status);return r.arrayBuffer();})]).then(async ([zip,buf])=>{
 const files=zip.unzipSync(new Uint8Array(buf),{filter:f=>/(Color|NormalGL|Roughness)\.jpg$/i.test(f.name)});
 const result={};for(const [name,bytes] of Object.entries(files)){const key=/NormalGL/i.test(name)?'normalMap':/Roughness/i.test(name)?'roughnessMap':'map';const url=URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'}));try{result[key]=await new T.TextureLoader().loadAsync(url);}finally{URL.revokeObjectURL(url);}}
 if(!result.map||!result.normalMap||!result.roughnessMap)throw Error('Missing PBR maps '+file);return result;
 }).catch(e=>{pbrCache.delete(kind);throw e;}));
 }return pbrCache.get(kind);
}
function textured(kind,u,v,strength,roughness,tint=0xffffff){
  if(!tiles.has(kind)) tiles.set(kind,surface(kind));
  const {color,normal,n}=tiles.get(kind);
  function texture(bytes,space){
    const t=new T.DataTexture(bytes,n,n);
    t.wrapS=t.wrapT=T.RepeatWrapping;
    t.repeat.set(u,v);
    t.generateMipmaps=true;
    t.minFilter=T.LinearMipmapLinearFilter;
    t.magFilter=T.LinearFilter;
    t.anisotropy=8;
    t.colorSpace=space;
    t.needsUpdate=true;
    return t;
  }
  const m=mat(tint,roughness);
  m.map=texture(color,T.SRGBColorSpace);
  m.normalMap=texture(normal,T.NoColorSpace);
  m.normalMapType=T.TangentSpaceNormalMap;
  m.normalScale.setScalar(strength);
  if(kind==='asphalt'||kind==='grass')pbr(kind).then(maps=>{for(const [key,source] of Object.entries(maps)){const t=source.clone();t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(u,v);t.anisotropy=4;t.colorSpace=key==='map'?T.SRGBColorSpace:T.NoColorSpace;t.needsUpdate=true;m[key]?.dispose();m[key]=t;}m.roughness=1;m.normalScale.setScalar(kind==='grass'?.55:.45);m.needsUpdate=true;}).catch(e=>console.warn('PBR fallback',kind,e));
  return m;
}
function asphaltMaterial(rx,ry){return textured('asphalt',rx*2,ry*2,.34,.88);}
// Layered irregular crowns, with deterministic geometry shared across trees.
const foliageGeo=new T.IcosahedronGeometry(1.0,2);
const fp=foliageGeo.attributes.position;
for(let i=0;i<fp.count;i++){const x=fp.getX(i),y=fp.getY(i),z=fp.getZ(i);const k=1+.13*Math.sin(x*17+y*11)*Math.cos(z*19-y*7)+.08*Math.sin(z*31+x*13);fp.setXYZ(i,x*k,y*k,z*k);}
foliageGeo.computeVertexNormals();
const branchGeo=new T.CylinderGeometry(.045,.10,1,8);
function roadsideTree(scene,x,z,wood,leaf,leaf2){
 mesh(scene,trunkGeo,wood,x,1.75,z);
 for(let i=0;i<6;i++){const a=i*2.39996;const v=new T.Vector3(Math.cos(a)*.85,1.15,Math.sin(a)*.85);const b=mesh(scene,branchGeo,wood,x+v.x*.5,2.65+v.y*.5,z+v.z*.5);b.scale.y=v.length();b.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());}
 for(let i=0;i<18;i++){const a=i*2.39996,rad=i<12?1.12:.48;const o=mesh(scene,foliageGeo,i%3?leaf:leaf2,x+Math.cos(a)*rad,3.5+(i%5)*.35,z+Math.sin(a)*rad);o.scale.set(.78,1.0,.82);o.castShadow=i<6;}
}
const trunkGeo=new T.CylinderGeometry(.14,.22,3.5,12);
// Original road paint and repairs. One shared 64 m repeat, independent of the PBR asphalt.
let roadPaint;
function roadLayer(scene,x,y,start,length){
 if(!roadPaint){
  const canvas=document.createElement('canvas');
  canvas.width=768;canvas.height=3072;
  const c=canvas.getContext('2d');
  c.scale(48,48);c.translate(8,0);
  let seed=603;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const stripe=(x,z,w,d,color)=>{c.fillStyle=color;c.fillRect(x-w/2,z,w,d);};
  function stroke(points,width,color){
   c.beginPath();for(const [u,v] of points)c.lineTo(u,v);
   c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  const white='rgba(245,242,224,.91)',yellow='#edb737';
  for(const s of [-1,1]){
   const edge=c.createLinearGradient(7.25*s,0,8*s,0);
   edge.addColorStop(0,'#17171a00');edge.addColorStop(1,'#201b1885');
   stripe(s*7.625,0,.75,64,edge);
   for(const lane of [2.15,5.75])for(const wheel of [-.76,.76]){
    const u=s*lane+wheel;
    const track=c.createLinearGradient(u-.34,0,u+.34,0);
    track.addColorStop(0,'#10101400');track.addColorStop(.5,'#10101424');track.addColorStop(1,'#10101400');
    stripe(u,0,.68,64,track);
   }
  }
  for(let i=0;i<23;i++){
   let u=rand()*14-7,v=4+rand()*56;
   const path=[[u,v]],dx=(rand()-.5)*.24;
   if(i%5===0)stripe(u,v,1+rand(),.45+rand(),'#19191e44');
   for(let j=0;j<19;j++){
    u+=dx+(rand()-.5)*.24;v+=rand()*.18;
    path.push([u,v]);
    if(j===8)stroke([[u,v],[u+.19,v-.13],[u+.38,v-.1],[u+.53,v-.26]],.026,'#131415a0');
   }
   stroke(path,.074,'#18171a55');stroke(path,.028,'#121117be');
  }
  stripe(0,0,.64,64,'#27272a66');
  for(let z=0;z<64;z+=2)stroke([[-.28,z+.45],[.28,z+1.13]],.095,yellow);
  for(const s of [-1,1]){
   stripe(.34*s,0,.12,64,yellow);
   stripe(7.5*s,0,.15,64,white);
   for(let z=1;z<64;z+=8)stripe(3.95*s,z,.14,3,white);
   // The top of the plane is -Z. Left-hand traffic travels toward +Z on the +X side.
   for(const lane of [2.15,5.75]){
    c.save();c.translate(s*lane,32-20*s);c.scale(s,s);
    stripe(0,-.6,.18,2.8,white);
    c.beginPath();c.moveTo(-.58,.8);c.lineTo(0,2.15);c.lineTo(.58,.8);c.fill();
    c.restore();
   }
  }
  c.globalCompositeOperation='destination-out';
  for(let i=0;i<16000;i++)stripe(rand()*16-8,rand()*64,.02+rand()*.05,.02+rand()*.11,'#0007');
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.wrapT=T.RepeatWrapping;map.anisotropy=8;
  roadPaint=map;
 }
 const map=roadPaint.clone();map.repeat.y=length/64;map.needsUpdate=true;
 const paint=new T.MeshStandardMaterial({map,roughness:.89,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const layer=mesh(scene,new T.PlaneGeometry(16,length).rotateX(-Math.PI/2),paint,x,y+.002,start+length/2);
 layer.castShadow=false;layer.renderOrder=-2;
 const amber=mat(0xfec240);amber.emissive.setHex(0x673200);
 for(let z=start+4;z<start+length;z+=8)cube(scene,.16,.028,.13,amber,x,y+.014,z);
}
function sidewalks(scene,concrete){
 const kerbs=[mat(0x343638),mat(0xdca937)],joint=mat(0x635f56),iron=mat(0x303334);
 for(const s of [-1,1]){
  for(let z=-254;z<894;z+=28){
   cube(scene,3.25,.28,28,concrete,s*9.875,.05,z+14).castShadow=false;
   for(let j=0;j<28;j++){
    cube(scene,.25,.31,.995,kerbs[j%2],s*8.125,.055,z+j+.5).castShadow=false;
    if(j%2===0)cube(scene,3.25,.008,.024,joint,s*9.875,.191,z+j+.02);
   }
   for(const x of [9.33,10.42])cube(scene,.02,.006,28,joint,s*x,.191,z+14);
   cube(scene,.36,.02,1.1,iron,s*7.79,.067,z+7);
   for(let i=-4;i<=4;i++)cube(scene,.32,.009,.035,joint,s*7.79,.079,z+7+i*.11);
  }
 }
}

export function world(scene){const asphalt=asphaltMaterial(4,1500);const grass=textured('grass',500,1500,1.4,.95),curb=textured('concrete',2,18,.68,.84),stepMat=textured('concrete',1,3,.68,.84),white=mat(0xece5d3),dark=mat(0x34444b),wood=mat(0x705039),leaf=mat(0x476a36),leaf2=mat(0x6c863d);cube(scene,2000,.2,6000,grass,0,-.2,1500).castShadow=false;cube(scene,16,.12,6000,asphalt,0,0,1500).castShadow=false;const wallMats=[0xd8cbb4,0xc3b7a3,0xe0d9ca].map(c=>textured('plaster',3,2,.49,.91,c));roadLayer(scene,0,.06,-1500,6000);sidewalks(scene,curb);for(let z=-240;z<900;z+=28)for(const s of [-1,1]){const x=s*22;
 contactShadow(scene,'wall',x,z);
 contactShadow(scene,'tree',s*12,z+9);
 const wall=wallMats[Math.abs(Math.round(z/28))%3];cube(scene,12,5.8,16,wall,x,2.9,z);cube(scene,12.5,.25,16.5,white,x,5.9,z);cube(scene,5,3.2,7,wall,x+s*2,7.2,z);for(const dz of [-5,0,5])for(const y of [1.8,4.3]){cube(scene,.12,1.4,2.4,dark,x-s*6.05,y,z+dz);cube(scene,.16,1.48,.075,white,x-s*6.14,y,z+dz);cube(scene,.16,.075,2.4,white,x-s*6.14,y,z+dz);cube(scene,.18,.12,2.6,white,x-s*6.1,y-.75,z+dz);}cube(scene,.15,2.4,2.1,wood,x-s*6.12,1.2,z);
 const trim=wallMats[(Math.abs(Math.round(z/28))+1)%3];
 cube(scene,.24,5.7,.42,trim,x-s*6.16,2.9,z-7.5);
 cube(scene,.24,5.7,.42,trim,x-s*6.16,2.9,z+7.5);
 cube(scene,.35,.22,15.8,trim,x-s*6.18,3.15,z);
 cube(scene,1.8,.18,3.5,white,x-s*6.85,2.65,z);
 for(const dz of [-5,0,5])for(const y of [1.8,4.3]){cube(scene,.19,1.35,.045,white,x-s*6.19,y,z+dz);cube(scene,.19,.045,2.3,white,x-s*6.19,y,z+dz);}
cube(scene,1.4,.25,4,stepMat,x-s*6.7,.15,z);cube(scene,.3,1.2,10,wall,s*14,.6,z-7);roadsideTree(scene,s*12,z+9,wood,leaf,leaf2);if(Math.round(z/28)%2===0){mesh(scene,new T.CylinderGeometry(.07,.1,6,8),dark,s*8.8,3,z);cube(scene,1.2,.13,.3,dark,s*8.4,6,z);}}}

export function motorway(scene){const road=asphaltMaterial(4,850),white=mat(0xe5e4d9),rail=mat(0x9ca3a6,.35,.5),soil=textured('grass',12,12,.28,.95,0xb3ad88);cube(scene,16,.14,3400,road,-18,0,2600).castShadow=false;roadLayer(scene,-18,.07,900,3400);for(let z=920;z<4300;z+=24){for(const x of [-27,-9,9]){cube(scene,.10,.13,.04,white,x,.84,z);cube(scene,.15,.28,24,rail,x,.65,z);cube(scene,.15,.85,.15,rail,x,.42,z);}if(z%96===8){for(const x of [-82,65]){const hill=mesh(scene,new T.SphereGeometry(1,40,24),soil,x,-4,z);hill.scale.set(48,9+Math.abs(Math.sin(z))*8,65);}}} }
