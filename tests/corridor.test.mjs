import test from 'node:test';
import assert from 'node:assert/strict';
import {corridor as c} from '../public/corridor-data.mjs';
import {buildings,trees,places} from '../public/yblock.mjs';
import {treeIndex,cars} from '../public/physics.mjs';

const segkey=(a,b)=>[a.join(','),b.join(',')].sort().join('|');
const length=p=>p.slice(1).reduce((sum,b,i)=>sum+Math.hypot(b[0]-p[i][0],b[1]-p[i][1]),0);
test('both connected routes use real mapped segments and Lahore Ring Road',()=>{
 const segments=new Set();
 for(const [w,h,p] of c.roads){
  assert.ok(w>=3 && p.length>=2);
  for(let i=1;i<p.length;i++)segments.add(segkey(p[i-1],p[i]));
 }
 for(const [path,legs] of [[c.forward,c.forwardLegs],[c.reverse,c.reverseLegs]]){
  assert.equal(path.length,legs.length+1);
  assert.ok(length(path)>23000&&length(path)<28000);
  assert.ok(legs.filter(([,h,n])=>h==='motorway'&&n==='Lahore Ring Road').reduce((s,r)=>s+r[3],0)>16000);
  for(let i=1;i<path.length;i++)assert.ok(segments.has(segkey(path[i-1],path[i])),'missing mapped route edge '+i);
 }
 assert.deepEqual(c.forward[0],c.reverse.at(-1));
 assert.deepEqual(c.forward.at(-1),c.reverse[0]);
});
test('both directions are clear of building footprints at 2 m intervals',()=>{
 const index=treeIndex();
 for(const [,p] of buildings)index.addPolygon(p);
 for(const [,p] of c.buildings)index.addPolygon(p);
 for(const [x,z] of trees)index.add(x,z,.22);
 for(const [path,spawn] of [[c.forward,c.dhaSpawn],[c.reverse,c.lakeSpawn]]){
  assert.equal(index.blocked(spawn,cars.sport),false);
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),heading=Math.atan2(dx,dz);
   for(let j=0;j<Math.max(1,Math.ceil(l/2));j++){
    const t=Math.min(.999,j*2/Math.max(l,2));
    assert.equal(index.blocked({x:a[0]+dx*t,z:a[1]+dz*t,heading},cars.sport),false,'blocked at route segment '+i);
   }
  }
 }
});
test('real mapped names and Lake City destination are present',()=>{
 assert.equal(places.filter(p=>p[2]==="McDonald's").length,1);
 assert.equal(places.filter(p=>p[2]==='KFC').length,1);
 assert.ok(c.poi.some(p=>p[2]==='Lake City Grand Mosque'));
 assert.ok(c.poi.some(p=>p[2]==='Al-Fatah'));
 assert.ok(c.poi.some(p=>p[2]==='KFC'));
 assert.ok(c.buildings.length>2000&&c.roads.length>1700);
});
