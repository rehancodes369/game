import test from 'node:test';
import assert from 'node:assert/strict';
import {places,roads,buildings,limit,spawnPoint} from '../public/yblock.mjs';
test('Y Block shop labels are distinct and inside the playable area',()=>{
 assert.equal(places.length,22);
 assert.equal(new Set(places.map(p=>p[2])).size,places.length);
 for(const [x,z,name,u,v] of places){
  assert.ok(name.length>0&&Math.max(Math.abs(x),Math.abs(z))<limit);
  assert.ok(Math.hypot(u-x,v-z)<20);
 }
});
test('Y Block start and first 12 metres follow a mapped road',()=>{
 assert.ok(buildings.length>=450);
 for(const d of [0,6,12]){
  const x=spawnPoint.x+d*Math.sin(spawnPoint.heading),z=spawnPoint.z+d*Math.cos(spawnPoint.heading);
  assert.ok(roads.some(([w,p])=>p.slice(1).some(([u,v],i)=>{
   const [a,b]=p[i],dx=u-a,dz=v-b;
   const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
   return Math.hypot(x-a-dx*t,z-b-dz*t)<w/2-1;
  })));
 }
});

import {signs} from '../public/signs.mjs';
test('all signs stay inside a wall segment with an outward unit normal',()=>{
 assert.equal(signs.length,22);
 for(const {title,building,edge,x,z,nx,nz,width} of signs){
  const p=buildings[building][1],a=p[edge],b=p[(edge+1)%p.length];
  const dx=b[0]-a[0],dz=b[1]-a[1];
  assert.ok(width>4 && Math.abs(Math.hypot(nx,nz)-1)<1e-8,title);
  assert.ok(Math.abs(nx*dx+nz*dz)<1e-8,title);
  assert.ok(Math.abs((x-a[0])*nx+(z-a[1])*nz)<1e-8,title);
  for(const end of [a,b])assert.ok(Math.hypot(x-end[0],z-end[1])>=width/2+.29,title);
  const qx=x+nx*.2,qz=z+nz*.2;
  let inside=false;
  for(let i=0;i<p.length;i++){
   const [u,v]=p[i],[r,s]=p[(i+1)%p.length];
   if((v>qz)!==(s>qz)&&qx<(r-u)*(qz-v)/(s-v)+u)inside=!inside;
  }
  assert.equal(inside,false,title);
 }
});
test('adjacent food outlets each use a separate frontage',()=>{
 assert.deepEqual(signs.slice(11,14).map(s=>s.building),[220,218,219]);
});
