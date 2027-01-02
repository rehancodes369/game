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
