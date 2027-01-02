import {createCorridor,drawJourneyMap} from "./corridor.mjs?v=101";
import {createRoadLocator,createRouteGuide} from "./navigation.mjs?v=101";
import {qualityCeiling,createAdaptiveResolution,createViewportTracker} from "./performance.mjs?v=101";
import {corridor} from "./corridor-data.mjs?v=100";
import {makeMarket,marketMap} from './market.mjs?v=100';
import {spawnPoint,limit} from './yblock.mjs?v=100';
import {asphaltMaterial} from './art.mjs?v=094';
import {district} from './district.mjs?v=094';
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {car,world,motorway,batchStaticWorld,applyBodyKit} from './art.mjs?v=094';
import {createLighting} from './lighting.mjs?v=091';
import {cars,initial,step,treeIndex,practiceBay,parkedInBay} from './physics.mjs?v=094';
const canvas=document.querySelector('#view'),renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});const scene=new T.Scene();scene.fog=new T.Fog(0xb7c3c9,80,450);const camera=new T.PerspectiveCamera(65,1,.1,700);const fill=new T.HemisphereLight(0xffffff,0x65704b,.22);scene.add(fill);const sun=new T.DirectionalLight(0xffe7c3,2.1);scene.add(sun,sun.target);const lighting=createLighting(renderer,scene,sun,fill);lighting.quality(document.querySelector('#quality').value);lighting.setMode(document.querySelector('#time').value);lighting.follow(3,0);
const adaptive=createAdaptiveResolution(qualityCeiling(document.querySelector('#quality').value,devicePixelRatio),document.querySelector('#adaptive').checked);
const resized=createViewportTracker();
const locateRoad=createRoadLocator(corridor.roads,corridor.poi);
const forwardGuide=createRouteGuide(corridor.forward,corridor.forwardLegs),reverseGuide=createRouteGuide(corridor.reverse,corridor.reverseLegs);
const old=new T.Group(),market=new T.Group(),journeyWorld=new T.Group();scene.add(old,market,journeyWorld);
const cityTrees=treeIndex(),marketTrees=treeIndex();
world(old,cityTrees);motorway(old,cityTrees);batchStaticWorld(old);const cityTime=district(old,cityTrees);
const drawMap=marketMap(),updateSigns=makeMarket(market,asphaltMaterial(.5,.5),marketTrees);
// Practice bay is optional and non-blocking; free drive is unchanged.
const bayMark=new T.Group();
const bayMat=new T.MeshBasicMaterial({color:0x77e1cc});
const bayLine=(x,z,w,d)=>{
 const m=new T.Mesh(new T.PlaneGeometry(w,d),bayMat);m.rotation.x=-Math.PI/2;m.position.set(x,.075,z);bayMark.add(m);
};
for(const sign of [-1,1]){
 bayLine(sign*practiceBay.halfWidth,0,.14,practiceBay.halfLength*2);
 bayLine(0,sign*practiceBay.halfLength,practiceBay.halfWidth*2,.14);
}
bayMark.position.set(practiceBay.x,0,practiceBay.z);bayMark.rotation.y=practiceBay.heading;market.add(bayMark);
let parkHold=0,parkDone=false;
let realMap=false,journeyMode=false,journeyPath=corridor.forward,journeyGuide=forwardGuide,journeyNav=null,lastNav=0,journeyDestination="Lake City",mapOverview=false;
cityTime(document.querySelector("#time").value);updateSigns.time(document.querySelector("#time").value);let model=car(scene,false),vehicle=model.g;
let driving=false,traffic=[];let view=0, cameraReady=false;const target=new T.Vector3();let state=initial(),keys=new Set(),last=performance.now();addEventListener('keydown',e=>{if(!driving&&e.key!=='Escape')return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))e.preventDefault();if(e.code==='Space')e.preventDefault();keys.add(e.key.toLowerCase());if(e.key==='Escape'){openGarage();return;}if(!driving)return;if(e.key.toLowerCase()==='r'){spawn();}if(e.key.toLowerCase()==='m'&&!e.repeat&&journeyMode)toggleMap();if(e.key.toLowerCase()==='c'&&!e.repeat){view=(view+1)%3;cameraReady=false;}});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>keys.clear());const selector=document.querySelector('#car');const $=id=>document.getElementById(id);
const setText=(id,value)=>{const e=$(id);if(e.textContent!==value)e.textContent=value;};
function toggleMap(){mapOverview=!mapOverview;document.body.classList.toggle('map-overview',mapOverview);$('maptoggle').textContent=mapOverview?'Local map (M)':'Full route (M)';lastNav=-Infinity;}
$('maptoggle').onclick=()=>{if(journeyMode)toggleMap();};
function openGarage(){for(const a of traffic)scene.remove(a.g);traffic=[];driving=false;keys.clear();$('garage').hidden=false;$('hud').hidden=true;cameraReady=false;}function spawn(){
 const route=$('route').value;
 journeyMode=route==='journey-dha'||route==='journey-lake';
 realMap=route==='market'||journeyMode;
 market.visible=realMap;old.visible=!realMap;journeyWorld.visible=journeyMode;
 if(journeyMode&&!journeyNav)journeyNav=createCorridor(journeyWorld,asphaltMaterial(.5,.5),marketTrees);
 journeyPath=route==='journey-lake'?corridor.reverse:corridor.forward;
 journeyGuide=route==='journey-lake'?reverseGuide:forwardGuide;
 mapOverview=false;document.body.classList.remove('map-overview');$('maptoggle').textContent='Full route (M)';
 adaptive.reset();
 journeyDestination=route==='journey-lake'?'DHA Y Block':'Lake City';
 document.body.classList.toggle('journey',journeyMode);lastNav=-Infinity;
 document.body.classList.toggle('yb',realMap);
 parkHold=0;parkDone=false;bayMat.color.setHex(0x77e1cc);
 $('traffic').disabled=realMap;
 $('traffic').parentElement.style.display=realMap?'none':'';
 $('mode').textContent=journeyMode?'OpenStreetMap · Connected corridor · Estimated buildings · No AI traffic':realMap?'OSM streets · Mapped shop locations · Estimated facades · No AI traffic':'3D graphics • HDRI lighting';
 state=initial();state.x=2.15;
 if(realMap)Object.assign(state,spawnPoint);
 if(journeyMode)Object.assign(state,route==='journey-lake'?corridor.lakeSpawn:corridor.dhaSpawn);
 if($('route').value==='highway'){state.z=1000;}cameraReady=false;}function populate(){for(const a of traffic)scene.remove(a.g);traffic=[];if(realMap)return;for(let i=0;i<Number($('traffic').value);i++){const a=car(scene,i%4===0);a.paint.color.set([0xdddddd,0x344b68,0x9e3030,0x333333][i%4]);a.z=state.z+35+i*24;a.x=i%2?5.75:-5.75;a.direction=i%2?1:-1;a.g.rotation.y=a.direction===1?0:Math.PI;a.g.position.set(a.x,0,a.z);traffic.push(a);}}$('drive').onclick=()=>{try{spawn();populate();driving=true;keys.clear();$('garage').hidden=true;$('hud').hidden=false;$('location').textContent=$('route').selectedOptions[0].text;$('status').hidden=true;}catch(e){$('status').hidden=false;$('status').textContent='Drive error: '+e.message;}};$('menu').onclick=openGarage;$('paint').oninput=e=>model.paint.color.set(e.target.value);$('paint').onchange=$('paint').oninput;function configureRendering(){lighting.quality($('quality').value);const ratio=adaptive.configure(qualityCeiling($('quality').value,devicePixelRatio),$('adaptive').checked);if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);}
$('quality').onchange=configureRendering;$('adaptive').onchange=configureRendering;$('time').onchange=e=>{lighting.setMode(e.target.value);cityTime(e.target.value);updateSigns.time(e.target.value);};function syncKit(){const sport=selector.value==='sport';$('kit').options[1].text=sport?'BMW M4 GT3 inspired':'Suzuki Alto inspired';applyBodyKit(model,sport,$('kit').value==='custom');$('name').textContent=$('kit').value==='custom'?(sport?'M4 GT3 inspired coupe':'Alto inspired hatchback'):(sport?'Sports coupe':'City hatchback');}$('kit').onchange=syncKit;selector.onchange=async()=>{spawn();cameraReady=false;scene.remove(vehicle);model=car(scene,selector.value==='sport');vehicle=model.g;model.paint.color.set($('paint').value);$('name').textContent=selector.value==='sport'?'Sports coupe':'City hatchback';$('spec').textContent=selector.value==='sport'?'306 km/h · Performance class':'144 km/h · City class';;syncKit();await waitForCar(model);};$('route').onchange=spawn;$('mode').textContent='3D graphics • HDRI lighting';spawn();syncKit();async function waitForCar(current){$('drive').disabled=true;$('drive').textContent='Loading car…';$('status').hidden=false;$('status').textContent='Loading original 3D vehicle…';await current.ready;if(current!==model)return;if(!current.real){$('status').textContent='Vehicle loading failed — refresh to retry';return;}$('drive').disabled=false;$('drive').textContent='DRIVE ▶';$('status').hidden=true;}waitForCar(model);let fpsFrames=0,fpsStart=performance.now();
let oldDPR=devicePixelRatio;const fps=document.createElement('div');fps.style.cssText='position:fixed;right:12px;top:12px;z-index:9999;color:white;background:#0009;padding:6px 10px;border-radius:6px;font:12px monospace;pointer-events:none';document.body.append(fps);function frame(now){
 const dt=(now-last)/1000;last=now;
 if(document.hidden||document.hasFocus&&!document.hasFocus()||dt>.5){fpsFrames=0;fpsStart=now;adaptive.reset();}
 else{
  fpsFrames++;
  if(now-fpsStart>=1000){
   const measured=fpsFrames*1000/(now-fpsStart);
   const ratio=adaptive.sample(measured,{active:driving});
   if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
   fps.textContent=Math.round(measured)+' FPS'+($('adaptive').checked?' · '+Math.round(100*ratio/adaptive.ceiling)+'% render':'');
   fpsFrames=0;fpsStart=now;
  }
 }
 if(devicePixelRatio!==oldDPR){oldDPR=devicePixelRatio;configureRendering();}
 if(driving)state=step(state,{up:keys.has('w')||keys.has('arrowup'),down:keys.has('s')||keys.has('arrowdown'),reverse:keys.has('s')||keys.has('arrowdown'),handbrake:keys.has(' '),left:keys.has('a')||keys.has('arrowleft'),right:keys.has('d')||keys.has('arrowright')},dt,cars[selector.value],realMap?marketTrees:cityTrees);if(realMap){
 if(journeyMode){
  const [minX,minZ,maxX,maxZ]=corridor.bounds;
  if(state.x<minX||state.x>maxX||state.z<minZ||state.z>maxZ)spawn();
  // Keep the detailed original pilot visible only within the camera's reach.
  // Its collision geometry remains in marketTrees for the entire route.
  market.visible=Math.max(Math.abs(state.x),Math.abs(state.z))<1220;
  journeyNav.update(state,now);
  if(driving&&now-lastNav>150){
   const nav=journeyGuide.guide(state),road=locateRoad(state);
   lastNav=now;drawJourneyMap(state,$('map').querySelector('canvas'),journeyPath,{overview:mapOverview,nav,road,destination:journeyDestination,origin:journeyDestination==='Lake City'?'DHA Y Block':'Lake City'});
   setText('currentroad',road.onRoad?road.title:(road.point?'Off road · near '+road.title:'Off mapped road'));
   setText('currentarea',road.area);
   setText('destination',nav.finished?'ARRIVED · '+journeyDestination:journeyDestination+' · '+(nav.remaining/1000).toFixed(1)+' km');
   setText('routehint',nav.instruction);
  }
 }else if(Math.max(Math.abs(state.x),Math.abs(state.z))>limit-5)spawn();
 if(driving){
 if(!journeyMode){drawMap(state,now);if(now-lastNav>150){lastNav=now;const road=locateRoad(state);setText('currentroad',road.onRoad?road.title:(road.point?'Off road · near '+road.title:'Off mapped road'));setText('currentarea',road.area);}}
 if(!parkDone){
  parkHold=parkedInBay(state,cars[selector.value])?parkHold+Math.min(dt,.05):0;
  if(parkHold>=1){parkDone=true;bayMat.color.setHex(0xffd661);}
 }
 setText('parking',parkDone?'PARKING COMPLETE ✓':'Practice bay · '+Math.round(Math.hypot(state.x-practiceBay.x,state.z-practiceBay.z))+' m · Stop inside the lines');
 }if(!journeyMode||Math.max(Math.abs(state.x),Math.abs(state.z))<380)updateSigns(state);}else if(Math.abs(state.x)>900||state.z>4300||state.z< -1300)state=initial();vehicle.position.set(state.x,0,state.z);vehicle.rotation.y=state.heading;for(const w of model.wheels)w.rotation.x+=state.speed*dt/.34;lighting.follow(state.x,state.z);const back=[8,13,-1.1][view],height=[3.4,6,1.25][view];target.set(state.x-Math.sin(state.heading)*back,height,state.z-Math.cos(state.heading)*back);if(!cameraReady){camera.position.copy(target);cameraReady=true;}else camera.position.lerp(target,1-Math.exp(-12*Math.min(dt,.05)));camera.lookAt(state.x+Math.sin(state.heading)*12,view===2?1.25:1,state.z+Math.cos(state.heading)*12);if(resized(innerWidth,innerHeight,renderer.getPixelRatio())){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}setText('speed',Math.round(Math.abs(state.speed)*3.6)+' km/h '+(state.speed<-.1?'R':'D'));if(!driving){const a=now*.00025;camera.position.set(state.x+Math.sin(a)*6,2.2,state.z+Math.cos(a)*6);camera.lookAt(state.x,.8,state.z);}else{for(const a of traffic){a.z+=a.direction*14*Math.min(dt,.05);if(Math.abs(a.z-state.z)>220)a.z=state.z+a.direction*-180;a.g.position.set(a.x,0,a.z);for(const w of a.wheels)w.rotation.x+=14*dt/.34;}}renderer.render(scene,camera);requestAnimationFrame(frame);}requestAnimationFrame(frame);
