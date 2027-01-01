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
export function batchStaticWorld(scene){const groups=new Map();for(const o of [...scene.children]){if(!o.isMesh)continue;const key=[o.geometry.uuid,o.material.uuid,o.castShadow,o.receiveShadow].join(':');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);}for(const group of groups.values()){if(group.length<3)continue;const first=group[0],batch=new T.InstancedMesh(first.geometry,first.material,group.length);batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;for(let i=0;i<group.length;i++){const o=group[i];o.updateMatrix();batch.setMatrixAt(i,o.matrix);scene.remove(o);}batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();scene.add(batch);}}

function shell(p,rings,m){const v=[],idx=[];const n=32;for(const [z,w,y,h] of rings)for(let i=0;i<n;i++){const a=i/n*Math.PI*2;v.push(Math.cos(a)*w,y+Math.sin(a)*h,z);}for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;idx.push(a,b,a+n,b,b+n,a+n);}for(const j of [0,rings.length-1]){const [z,w,y]=rings[j];const center=v.length/3;v.push(0,y,z);for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;idx.push(center,j===0?b:a,j===0?a:b);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();m.side=T.DoubleSide;return mesh(p,g,m,0,0,0);}

// Continuous coachwork with wheel openings cut into the lower side profile.
function coachwork(p,sport,paint,glass){
 const L=sport?2.15:1.8;
 const stations=sport?[[-2.15,.85,.70],[-1.95,.98,.81],[-1.18,1.02,.91],[-.65,.94,.91],[.45,.92,.88],[1.18,1.02,.82],[1.85,.97,.71],[2.15,.86,.63]]:[[-1.8,.76,.94],[-1.65,.88,1.02],[-1.18,.91,1.02],[-.5,.89,1.02],[.55,.88,.98],[1.18,.90,.86],[1.65,.85,.76],[1.8,.76,.70]];
 function sample(z){let i=0;while(i<stations.length-2&&z>stations[i+1][0])i++;const a=stations[i],b=stations[i+1],t=(z-a[0])/(b[0]-a[0]);return [a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}
 function skin(rows,material){const v=[],idx=[];for(const row of rows)for(const q of row)v.push(...q);const n=rows[0].length;for(let j=0;j<rows.length-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i;idx.push(a,a+1,a+n,a+1,a+n+1,a+n);}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();material.side=T.DoubleSide;return mesh(p,geo,material,0,0,0);}
 const rows=[];for(let i=0;i<=128;i++){const z=-L+2*L*i/128,[w,h]=sample(z);let low=.23;for(const axle of [-1.18,1.18]){const d=Math.abs(z-axle);if(d<.40)low=Math.max(low,.34+Math.sqrt(.40*.40-d*d));}rows.push([[-w*.92,low,z],[-w,Math.max(low,h-.20),z],[-w*.96,h-.07,z],[-w*.76,h,z],[0,h+.025,z],[w*.76,h,z],[w*.96,h-.07,z],[w,Math.max(low,h-.20),z],[w*.92,low,z]]);}
 skin(rows,paint);
 for(const z of [-L,L]){const [w,h]=sample(z);skin([[[-w*.92,.23,z],[0,.23,z],[w*.92,.23,z]],[[-w*.76,h,z],[0,h+.025,z],[w*.76,h,z]]],paint);}
 const cabin=sport?[[-1.25,.70,.89],[-.65,.68,1.37],[.35,.66,1.39],[1.0,.72,.88]]:[[-1.63,.75,1.01],[-1.42,.69,1.58],[.18,.67,1.59],[.82,.73,.98]];
 const [a,b,c,d]=cabin;
 const edge=(q,s)=>[s*q[1],q[2],q[0]];
 skin([[edge(b,-1),[0,b[2]+.035,b[0]],edge(b,1)],[edge(c,-1),[0,c[2]+.035,c[0]],edge(c,1)]],paint);
 for(const s of [-1,1]){skin([[edge(a,s),edge(b,s)],[edge(d,s),edge(c,s)]],glass);for(const [u,v] of [[a,b],[d,c]]){const A=new T.Vector3(...edge(u,s)),B=new T.Vector3(...edge(v,s));const pillar=mesh(p,new T.CylinderGeometry(.035,.045,A.distanceTo(B),10),paint,...A.clone().add(B).multiplyScalar(.5).toArray());pillar.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize());}}
 skin([[edge(a,-1),edge(a,1)],[edge(b,-1),edge(b,1)]],glass);
 skin([[edge(c,-1),edge(c,1)],[edge(d,-1),edge(d,1)]],glass);
}

export function car(p,sport){const g=new T.Group();p.add(g);contactShadow(g,sport?'sport':'local');const paint=paintMaterial(sport?0xdca32a:0xe5e8e9),glass=new T.MeshPhysicalMaterial({color:0x233a48,roughness:.15,metalness:.12,clearcoat:1,envMapIntensity:1.1}),rubber=mat(0x17191a,.96),chrome=mat(0xaeb7bf,.21,.82);const L=sport?2.15:1.8; coachwork(g,sport,paint,glass);const wheels=[];for(const x of [-.91,.91])for(const z of [-1.18,1.18]){const w=new T.Group();w.position.set(x,.34,z);g.add(w);const profile=[[-.145,.245],[-.151,.29],[-.13,.325],[-.09,.34],[.09,.34],[.13,.325],[.151,.29],[.145,.245],[-.145,.245]].map(([y,r])=>new T.Vector2(r,y));const tire=mesh(w,new T.LatheGeometry(profile,64),rubber,0,0,0);tire.rotation.z=Math.PI/2;const side=Math.sign(x);const alloy=mat(sport?0x555d65:0xaeb7bf,.24,.85),disc=mat(0x72777a,.38,.78);const ring=mesh(w,new T.TorusGeometry(.235,.014,12,64),alloy,side*.145,0,0);ring.rotation.y=Math.PI/2;const rotor=mesh(w,new T.CylinderGeometry(.195,.195,.035,48),disc,side*.07,0,0);rotor.rotation.z=Math.PI/2;const hub=mesh(w,new T.CylinderGeometry(.067,.067,.08,32),alloy,side*.12,0,0);hub.rotation.z=Math.PI/2;for(let i=0;i<10;i++){const a=i*Math.PI*2/10;const spoke=mesh(w,new T.BoxGeometry(.038,.17,.026),alloy,side*.13,Math.cos(a)*.143,Math.sin(a)*.143);spoke.rotation.x=a;}const caliper=mesh(w,new T.BoxGeometry(.055,.09,.12),mat(sport?0xc41d22:0x555555,.35,.3),side*.095,.13,.09);wheels.push(w);}for(const x of [-.61,.61]){cube(g,.45,.12,.09,mat(0xe52620,.25),x,.65,-L+.015);cube(g,.43,.11,.09,mat(0xf5f5dd,.2),x,.62,L-.015);const mirror=mesh(g,new T.SphereGeometry(.13,12,8),paint,x*1.65,1.02,.45);mirror.scale.set(1,.6,1.4);}cube(g,.48,.15,.06,mat(0xecece2),0,.45,-L);const model={g,wheels,paint};g.visible=false;model.ready=attachRealCar(model,sport);return model;}

export function applyBodyKit(model,sport,enabled){
 if(model.kit){model.g.remove(model.kit);model.kit.traverse(o=>{if(o.isMesh)o.geometry.dispose();});model.kit=null;}
 for(const w of model.wheels)w.position.x=Math.sign(w.position.x)*.91;
 if(!enabled||model.real)return;
 const p=new T.Group();model.g.add(p);model.kit=p;
 const paint=model.paint, black=mat(0x15191d,.38,.35), grille=mat(0x080b0e,.65), L=sport?2.15:1.8;
 const part=(w,h,d,m,x,y,z)=>mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);
 if(sport){
 shell(p,[[L-.32,.99,.42,.20],[L,.99,.39,.19],[L+.16,.89,.36,.12]],paint);
 part(2.05,.065,.48,black,0,.19,L-.03);
 for(const x of [-.48,.48]){part(.48,.34,.08,grille,x,.46,L+.15);for(let i=0;i<4;i++)part(.025,.31,.035,black,x-.17+i*.11,.46,L+.20);}
 for(const sign of [-1,1]){
 part(.23,.12,2.1,black,sign*1.01,.25,0);
 for(const z of [-1.18,1.18]){const a=mesh(p,new T.TorusGeometry(.43,.085,10,32,Math.PI),paint,sign*1.02,.34,z);a.rotation.y=Math.PI/2;}
 part(.11,.55,.13,black,sign*.58,1.02,-L+.25);
 part(.06,.22,.36,black,sign*1.02,1.35,-L+.22);
 }
 part(2.12,.075,.36,black,0,1.39,-L+.22);
 part(1.75,.12,.35,black,0,.25,-L);
 for(let i=-3;i<=3;i++)part(.045,.18,.38,black,i*.23,.24,-L-.03);
 for(const w of model.wheels)w.position.x=Math.sign(w.position.x)*1.04;
 }else{
 shell(p,[[L-.25,.86,.55,.26],[L,.84,.56,.24],[L+.10,.72,.53,.20]],paint);
 part(.93,.24,.06,grille,0,.48,L+.105);
 for(let i=0;i<3;i++)part(.89,.025,.04,black,0,.41+i*.07,L+.15);
 for(const sign of [-1,1]){part(.28,.25,.075,black,sign*.62,.65,L+.10);part(.20,.13,.085,mat(0xfff4dc,.2),sign*.62,.69,L+.15);part(.10,.15,2.05,paint,sign*.91,.28,0);part(.16,.35,.07,mat(0xb51d25,.24),sign*.69,.69,-L-.04);}
 part(1.43,.12,.20,paint,0,.36,-L-.04);
 part(.55,.12,.075,black,0,.52,-L-.15);
 }
}

import {surface} from './surfaces.mjs?v=045';
const tiles=new Map();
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
  return m;
}
function asphaltMaterial(rx,ry){return textured('asphalt',rx*2,ry*2,.34,.88);}
const foliageGeo=new T.IcosahedronGeometry(1.0,3);
const trunkGeo=new T.CylinderGeometry(.14,.22,3.5,12);
export function world(scene){const asphalt=asphaltMaterial(4,1500);const grass=textured('grass',500,1500,1.4,.95),curb=textured('concrete',2,18,.68,.84),stepMat=textured('concrete',1,3,.68,.84),white=mat(0xece5d3),dark=mat(0x34444b),wood=mat(0x705039),leaf=mat(0x476a36),leaf2=mat(0x6c863d);cube(scene,2000,.2,6000,grass,0,-.2,1500).castShadow=false;cube(scene,16,.12,6000,asphalt,0,0,1500).castShadow=false;const wallMats=[0xd8cbb4,0xc3b7a3,0xe0d9ca].map(c=>textured('plaster',3,2,.49,.91,c));for(let z=-300;z<4500;z+=12){cube(scene,.13,.02,5,white,0,.08,z);for(const s of [-1,1])cube(scene,.13,.02,12,white,s*7.4,.08,z);}for(let z=-240;z<900;z+=28)for(const s of [-1,1]){const x=s*22;
 contactShadow(scene,'wall',x,z);
 contactShadow(scene,'tree',s*12,z+9);
 cube(scene,3,.22,27,curb,s*10,.08,z);const wall=wallMats[Math.abs(Math.round(z/28))%3];cube(scene,12,5.8,16,wall,x,2.9,z);cube(scene,12.5,.25,16.5,white,x,5.9,z);cube(scene,5,3.2,7,wall,x+s*2,7.2,z);for(const dz of [-5,0,5])for(const y of [1.8,4.3]){cube(scene,.12,1.4,2.4,dark,x-s*6.05,y,z+dz);cube(scene,.16,1.48,.075,white,x-s*6.14,y,z+dz);cube(scene,.16,.075,2.4,white,x-s*6.14,y,z+dz);cube(scene,.18,.12,2.6,white,x-s*6.1,y-.75,z+dz);}cube(scene,.15,2.4,2.1,wood,x-s*6.12,1.2,z);cube(scene,1.4,.25,4,stepMat,x-s*6.7,.15,z);cube(scene,.3,1.2,10,wall,s*14,.6,z-7);const trunk=mesh(scene,trunkGeo,wood,s*12,1.75,z+9);for(let i=0;i<12;i++){const a=i*2.39996,rad=i<8?1.02:.48;const o=mesh(scene,foliageGeo,i%3?leaf:leaf2,s*12+Math.cos(a)*rad,3.5+(i%4)*.38,z+9+Math.sin(a)*rad);o.scale.set(.85,1.05,.88);}if(Math.round(z/28)%2===0){mesh(scene,new T.CylinderGeometry(.07,.1,6,8),dark,s*8.8,3,z);cube(scene,1.2,.13,.3,dark,s*8.4,6,z);}}}

export function motorway(scene){const road=asphaltMaterial(4,850),white=mat(0xe5e4d9),rail=mat(0x9ca3a6,.35,.5),soil=textured('grass',12,12,.28,.95,0xb3ad88);cube(scene,16,.14,3400,road,-18,0,2600).castShadow=false;for(let z=920;z<4300;z+=24){cube(scene,.16,.02,10,white,-18,.09,z);cube(scene,.16,.02,24,white,-25.5,.09,z);cube(scene,.16,.02,24,white,-10.5,.09,z);for(const x of [-27,-9,9]){cube(scene,.10,.13,.04,white,x,.84,z);cube(scene,.15,.28,24,rail,x,.65,z);cube(scene,.15,.85,.15,rail,x,.42,z);}if(z%96===8){for(const x of [-65,65]){const hill=mesh(scene,new T.SphereGeometry(1,40,24),soil,x,-4,z);hill.scale.set(48,9+Math.abs(Math.sin(z))*8,65);}}} }
