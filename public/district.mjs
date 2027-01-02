import * as T from 'three';

// Coordinates within each plot are setback from the centre line, height and frontage.
const shops=[
 ['CHAI  GHAR','#22574a'],['GUL  BAKERY','#9e412c'],['KITAAB','#204267'],
 ['NOOR  OPTICS','#12686c'],['ZARI','#763453'],['ROAST  27','#503328'],
 ['BAGH  MARKET','#3a633b'],['KHAAS','#243038'],['LAHORI  GRILL','#ac4927']
];
const stone=0xe8dfce, metal=0x28333b, timber=0x895134, cream=0xfaf4e7;
function signAtlas(){
 const sheet=document.createElement('canvas');
 sheet.width=1024;sheet.height=128*shops.length;
 const c=sheet.getContext('2d');
 shops.forEach(([label,bg],i)=>{
  const y=i*128;
  c.fillStyle=bg;c.fillRect(0,y,1024,128);
  c.fillStyle='#f7c26a';c.fillRect(10,y+117,1004,4);
  c.textAlign='center';c.font='bold 78px sans-serif';c.fillStyle='#fff7df';
  c.fillText(label,512,y+91,960);
 });
 const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return new T.MeshBasicMaterial({map,side:T.DoubleSide});
}
export function district(scene,colliders){
 const box=new T.BoxGeometry(),walls=new T.MeshStandardMaterial({roughness:.84});
 const glass=new T.MeshStandardMaterial({roughness:.19,metalness:.32,envMapIntensity:1.15});
 const lamps=new T.MeshStandardMaterial({roughness:.26,metalness:.15,emissive:0xffbc67});
 const signs=signAtlas(),matrix=new T.Matrix4(),color=new T.Color();
 for(let first=0;first<41;first+=4){
  const batches=new Map(),points=[],uv=[];
  for(let i=first;i<Math.min(first+4,41);i++)for(const side of [-1,1]){
   const z=-240+28*i,n=2*i+(side>0?1:0);
   function part(x,y,d,w,h,l,tint,material=walls){
    if(!batches.has(material))batches.set(material,[]);
    batches.get(material).push([side*x,y,z+d,w,h,l,tint]);
    if(y-h/2<1.15&&y+h/2>.48)colliders?.addBox(side*x,z+d,w,l);
   }
   function sign(d,id){
    const x=side*12.91,a=z+d-side*3.39,b=z+d+side*3.39;
    const u=1-(id+.03)/shops.length,v=1-(id+.97)/shops.length;
    points.push(x,3,a,x,3,b,x,3.91,b,x,3,a,x,3.91,b,x,3.91,a);
    uv.push(0,v,1,v,1,u,0,v,1,u,0,u);
   }
   const facade=[0xd8b794,0xf3ecde,0xc8c4b7,0xe4d7c4,0xcfad90][n%5];
   const accent=[0x914931,0x45525a,0xb08c64,0x6e4935][(i+n)%4];
   const plaza=[8,9,10,11,18,19,20,31,32,33].includes(i)&&(i%3!==0||side===1);
   const windowPane=(x,y,d,h,l,k)=>part(x,y,d,.09,h,l,
     [0x486579,0x334955,0x68818c,0x415864][(k+n)%4],(k+n+Math.floor(k/7))%3===0?lamps:glass);
   if(plaza){
    const floors=2+(i*7+n)%4,top=4+3.25*floors;
    part(15,.04,0,7,.28,24,0xbcb6a9);
    part(22,top/2,0,14,top,21.6,accent);
    part(20,top+.18,0,12.5,.4,22.4,stone);
    part(23,top+1.25,4,5,2.2,6,facade);
    for(let f=0;f<floors;f++){
     const y=4+3.25*f;
     part(14.48,y+.28,0,1.6,.56,22,facade);
     for(let k=0;k<9;k++){
      const d=(k-4)*2.36;
      windowPane(14.86,y+1.89,d,2.66,2.32,f*11+k);
      part(14.56,y+1.9,d-1.18,.59,2.7,.1,metal);
     }
     part(14.64,y+2.56,0,.14,.09,21.3,metal);
     for(const end of [-1,1]){
      for(let bay=0;bay<5;bay++){
       part(17.36+bay*2.12,y+1.9,end*10.86,2.09,2.18,.12,0x465a68,
        (bay+f*2+n)%5===0?lamps:glass);
      }
      for(let k=0;k<6;k++)part(16.3+k*2.12,y+1.9,end*10.98,.14,2.3,.22,facade);
      part(21.5,y+.32,end*10.95,14,.55,.45,facade);
     }
    }
    for(const d of [-10.55,-3.52,3.52,10.55])part(14.15,top/2,d,1.72,top,.4,stone);
    for(let k=0;k<3;k++){
     const d=(k-1)*7.04;
     windowPane(14.85,1.64,d,2.97,6.7,k);
     for(const edge of [-1,1])part(14.72,1.62,d+edge*.85,.13,2.95,.09,metal);
     part(13.99,3.45,d,2.12,.97,6.84,metal);
     part(13.77,2.91,d,2.55,.12,6.88,cream);
     part(14.74,2.49,d,.12,.09,6.6,metal);
     for(const edge of [-1,1]){
      part(14.69,1.26,d+edge*.15,.08,.54,.045,stone);
      part(14.68,1.29,d+edge*2.1,.14,.055,2.42,stone);
     }
     part(14.68,1.28,d,.14,2.5,.052,metal);
     part(14.12,.23,d,1.5,.12,2.6,stone);
     sign(d,(n*2+i+k)%shops.length);
    }
    for(let k=0;k<6;k++)part(13.61,top/2+2,-9.9+k*.24,.56,top-4,.13,timber);
   }else{
    const flip=(n+i)%5<2?-1:1,roof=6.9+(i%3)*.36;
    part(22,roof/2,0,12,roof,18,facade);
    part(22,roof+.16,0,12.6,.32,18.55,cream);
    part(23,roof+1.05,flip*4,6,2.1,6,facade);
    part(16.8,roof*.52,flip*5,3.4,roof+.55,5.6,accent);
    part(15.2,4,-flip*3.4,2.15,1.03,9.8,stone);
    part(15.2,roof,-flip*3.4,2.7,.25,10.4,cream);
    for(const d of [-7.5,-5,-2.5,0])windowPane(15.91,5.45,d*flip,2.62,2.36,d*2+20);
    for(const d of [-8,-3.3,1.2])part(14.22,5.42,d*flip,.26,2.85,.25,stone);
    for(let j=0;j<4;j++)part(14.09,4.52+j*.19,-flip*3.4,.065,.055,9.7,metal);
    for(let j=0;j<9;j++)part(14.95,roof/2+1,flip*(3.1+j*.26),.29,roof-1.55,.115,timber);
    windowPane(15,3.85,flip*6.57,5.28,1.62,n);
    part(15.27,3.31,-flip*3.5,4,.32,10.2,cream);
    part(15.92,1.47,-flip*4,.16,2.95,6,metal);
    part(14.15,.03,0,5.3,.3,19.8,0xbdb6a9);
    part(12.3,1.03,flip*4,.46,2.2,12,facade);
    part(12.3,2.16,flip*4,.54,.13,12.15,stone);
    part(12.38,1.18,-flip*6,.21,2.21,7.9,metal);
    for(let j=0;j<10;j++)part(12.23,.32+j*.2,-flip*6,.12,.135,7.72,timber);
    for(const d of [-10,-2,10])part(12.26,1.22,flip*d,.62,2.57,.51,accent);
    for(const end of [-1,1]){
     part(20,1.04,10*end,15.2,2.25,.28,facade);
     for(const y of [2,5.32])for(const x of [18,22,26]){
      part(x,y,9.08*end,1.83,1.84,.14,0x385463,glass);
      part(x,y+1,9.2*end,2.2,.13,.51,stone);
     }
    }
   }
  }
  for(const [material,rows] of batches){
   const group=new T.InstancedMesh(box,material,rows.length);
   rows.forEach(([x,y,z,w,h,d,tint],i)=>{
    group.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z));
    group.setColorAt(i,color.setHex(tint));
   });
   group.castShadow=material===walls;group.receiveShadow=true;
   group.computeBoundingSphere();scene.add(group);
  }
  if(points.length){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   scene.add(new T.Mesh(geo,signs));
  }
 }
 return mode=>{lamps.emissiveIntensity=mode==='night'?1.1:mode==='sunset'?.42:0;};
}
