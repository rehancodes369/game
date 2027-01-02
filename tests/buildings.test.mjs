import test from 'node:test';
import assert from 'node:assert/strict';
import {cars,initial,step,treeIndex,practiceBay,parkedInBay} from '../public/physics.mjs';
import {buildings,trees,spawnPoint} from '../public/yblock.mjs';

for(const car of Object.values(cars)){
 test('swept collision stops both car sizes at a thin wall '+car.max,()=>{
  const world=treeIndex();world.addBox(0,0,8,.15);
  const start={...initial(),x:0,z:-car.halfLength-.3,speed:car.max};
  const hit=step(start,{up:true},.05,car,world);
  assert.equal(hit.speed,0);
  assert.ok(Math.abs(hit.z-(-car.halfLength-.075))<.001);
  assert.ok(step(hit,{down:true},.05,car,world).z<hit.z);
 });
 test('solid building does not block parking gap '+car.max,()=>{
  const world=treeIndex();world.addBox(-5,0,6,12);world.addBox(5,0,6,12);
  const start={...initial(),x:0,z:-8,speed:8};
  let s=start;
  for(let i=0;i<120;i++)s=step(s,{up:true},.05,car,world);
  assert.ok(s.z>8);assert.ok(s.speed>0);
 });
 test('reverse hits building wall '+car.max,()=>{
  const world=treeIndex();world.addBox(0,0,10,8);
  const s={...initial(),x:0,z:4+car.halfLength+.1,speed:-7};
  assert.equal(step(s,{down:true},.05,car,world).speed,0);
 });
 test('real Y Block spawn, first metres and practice bay are collision-free '+car.max,()=>{
  const world=treeIndex();for(const [,p] of buildings)world.addPolygon(p);
  for(const [x,z] of trees)world.add(x,z,.22);
  for(const d of [0,3,6,9,12]){
   const s={...spawnPoint,x:spawnPoint.x+Math.sin(spawnPoint.heading)*d,z:spawnPoint.z+Math.cos(spawnPoint.heading)*d};
   assert.equal(world.blocked(s,car),false,'spawn+'+d);
  }
  assert.equal(world.blocked(practiceBay,car),false);
  assert.equal(parkedInBay({...practiceBay,speed:0},car),true);
  assert.equal(parkedInBay({...practiceBay,heading:practiceBay.heading+Math.PI,speed:0},car),true);
  assert.equal(parkedInBay({...practiceBay,speed:2},car),false);
  assert.equal(parkedInBay({...practiceBay,heading:practiceBay.heading+Math.PI/2,speed:0},car),false);
  assert.equal(parkedInBay({...practiceBay,x:practiceBay.x+4,speed:0},car),false);
 });
}
test('concave footprint leaves recess open; an angled edge remains solid',()=>{
 const world=treeIndex();world.addPolygon([[-9,-9],[9,-9],[9,9],[4,9],[4,-4],[-4,-4],[-4,9],[-9,9]]);
 assert.equal(world.blocked({...initial(),x:0,z:2,heading:0},cars.sport),false);
 assert.equal(world.blocked({...initial(),x:5,z:2,heading:.4},cars.sport),true);
 world.addPolygon([[12,0],[20,8],[20,12],[12,4]]);
 assert.equal(world.blocked({...initial(),x:15,z:5,heading:.6},cars.local),true);
});
