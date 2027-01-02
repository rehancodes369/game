import test from 'node:test';
import assert from 'node:assert/strict';
import {cars,initial,step,treeIndex} from '../public/physics.mjs';

for(const car of Object.values(cars)){
 test('stop at trunk and back away at max speed '+car.max,()=>{
  const trees=treeIndex();
  trees.add(12,-4,.22);
  let s={...initial(),x:12,z:-10,speed:car.max};
  for(let i=0;i<100;i++)s=step(s,{up:true},.05,car,trees);
  assert.equal(s.speed,0);
  assert.ok(Math.abs(s.z-(-4-car.halfLength-.22))<.001);
  assert.ok(step(s,{down:true},.05,car,trees).z<s.z);
 });
 test('reverse across cell boundary '+car.max,()=>{
  const trees=treeIndex();
  trees.add(-8,0,.17);
  const s={...initial(),heading:Math.PI/2,x:-8+car.halfLength+.3,speed:-7};
  assert.equal(step(s,{down:true},.05,car,trees).speed,0);
  assert.equal(step(s,{down:true},.05,car,treeIndex()).speed,-7);
 });
}
test('clear the canopy, catch glancing hits even with both endpoints clear',()=>{
 const trees=treeIndex();
 trees.add(0,0,.17);
 const s={...initial(),x:1.2,z:-2.1,speed:85};
 assert.equal(step(s,{up:true},.05,cars.sport,trees).speed,85);
 assert.equal(trees.resolve({...s,x:1.1},{...s,x:1.1,z:2.15},cars.local).speed,85);
 assert.equal(trees.resolve({...s,x:.92},{...s,x:.92,z:2.15},cars.local).speed,0);
});
