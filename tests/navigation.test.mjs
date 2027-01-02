import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoadLocator,createRouteGuide,roadTitle} from '../public/navigation.mjs';
import {corridor as c} from '../public/corridor-data.mjs';

test('road location reflects the actual road, not the selected route',()=>{
 const locate=createRoadLocator([
  [9,'motorway',[[-20,0],[20,0]],'Lahore Ring Road'],
  [5,'residential',[[0,4],[0,60]],'St 11 Sec Y Ph 3'],
  [5,'residential',[[12,4],[12,60]],''],
 ]);
 const motorway=locate({x:12,z:0,heading:Math.PI/2});
 assert.equal(motorway.title,'Lahore Ring Road');assert.equal(motorway.onRoad,true);
 const street=locate({x:0,z:25,heading:0});
 assert.equal(street.title,'St 11 Sec Y Ph 3');
 assert.equal(street.area,'DHA Phase 3 · Sector Y');
 assert.equal(locate({x:12,z:25,heading:0}).title,'Unnamed residential street');
 const off=locate({x:30,z:25,heading:0});assert.equal(off.onRoad,false);assert.ok(off.point);
 assert.equal(locate({x:900,z:900,heading:0}).point,null);
});
test('real ring road and local road names resolve in both journey modes',()=>{
 const locate=createRoadLocator(c.roads,c.poi);
 for(const [path,legs] of [[c.forward,c.forwardLegs],[c.reverse,c.reverseLegs]]){
  const i=legs.findIndex(l=>l[1]==='motorway'&&l[2]==='Lahore Ring Road'&&l[3]>40);
  assert.ok(i>=0);const a=path[i],b=path[i+1];
  const at=locate({x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,heading:Math.atan2(b[0]-a[0],b[1]-a[1])});
  assert.equal(at.title,'Lahore Ring Road');assert.equal(at.onRoad,true);
  const route=createRouteGuide(path,legs),q=route.guide({x:path[0][0],z:path[0][1],heading:0});
  assert.ok(q.remaining>23000&&q.remaining<28000);
  assert.equal(route.guide({x:path.at(-1)[0],z:path.at(-1)[1]}).finished,true);
 }
 const nearestLake=locate({...c.lakeSpawn});
 assert.equal(nearestLake.onRoad,true);
 assert.match(nearestLake.area,/Lake City/);
});
test('route instructions identify left and right turns and off-route status',()=>{
 // Heading positive means left when travelling forward (+Z south).
 const path=[[0,0],[0,100],[100,100],[100,200]];
 const route=createRouteGuide(path,[[1,'residential','First Street'],[2,'residential','Second Street'],[3,'residential','Third Street']]);
 let g=route.guide({x:0,z:25,heading:0});
 assert.equal(g.turn.direction,'Turn left');assert.ok(Math.abs(g.turn.distance-75)<.1);
 assert.match(g.instruction,/Turn left in 75 m/);
 g=route.guide({x:65,z:100,heading:Math.PI/2});
 assert.equal(g.turn.direction,'Turn right');assert.ok(Math.abs(g.turn.distance-35)<.1);
 assert.equal(route.guide({x:-60,z:25,heading:0}).offRoute,true);
 assert.match(route.guide({x:100,z:200,heading:0}).instruction,/Destination reached/);
 assert.equal(roadTitle('motorway_link',''),'Motorway connection');
});
