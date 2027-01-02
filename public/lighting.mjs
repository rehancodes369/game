import {shadowSettings,snap} from './shadows.mjs?v=045';
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {atmosphere} from './atmosphere.mjs?v=091';
import {LIGHT_PROFILES,normalizedDirection} from './sky-radiance.mjs?v=091';
export function createLighting(renderer,scene,sun,fill){
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 sun.castShadow=true;sun.shadow.camera.near=.5;sun.shadow.camera.far=180;sun.shadow.bias=-.00013;sun.shadow.normalBias=.015;
 const sky=atmosphere();scene.add(sky.dome);
 let reflection=null;
 const pmrem=new T.PMREMGenerator(renderer);const offset=new T.Vector3();
 function setMode(mode){

  const profile=LIGHT_PROFILES[mode]||LIGHT_PROFILES.day;
  const u=sky.uniforms;
  u.lightDir.value.fromArray(normalizedDirection(profile));
  u.ground.value.fromArray(profile.ground);
  u.dusk.value=mode==='sunset'?1:0;
  u.afterDark.value=mode==='night'?1:0;
  // Capture the same sky for glossy surfaces once per lighting change.
  const next=pmrem.fromScene(sky.probe);
  scene.environment=next.texture;scene.environmentIntensity=profile.environment;
  reflection?.dispose();reflection=next;
  sun.color.set(profile.sunColor);sun.intensity=profile.sunIntensity;fill.intensity=profile.fill;
  fill.color.set(profile.skyColor);
  fill.groundColor.set(profile.bounceColor);
  modeName=mode;
  filter();
  renderer.toneMappingExposure=profile.exposure;scene.fog.color.set(profile.fog);
  offset.fromArray(normalizedDirection(profile)).multiplyScalar(76);
  right.crossVectors(sun.up,offset).normalize();
  up.crossVectors(offset,right).normalize();
 }
 let modeName='day',texel=1;
 const right=new T.Vector3(),up=new T.Vector3(),center=new T.Vector3();
 function filter(){
   const options=shadowSettings(modeName,sun.shadow.mapSize.x);
   texel=options.texel;
   sun.shadow.radius=options.radius;
   Object.assign(sun.shadow.camera,{left:-options.span/2,right:options.span/2,top:options.span/2,bottom:-options.span/2});
   sun.shadow.camera.updateProjectionMatrix();
 }
 // Quantize in light space to avoid subpixel shadow crawl as the car moves.
 function follow(x,z){
   sky.uniforms.clock.value=performance.now()*.001;
   center.set(x,0,z);
   for(const axis of [right,up]){
     const d=center.dot(axis);
     center.addScaledVector(axis,snap(d,texel)-d);
   }
   sun.target.position.copy(center);
   sun.position.copy(center).add(offset);
 }
 function quality(value){
  const ratio=Number(value)||1.5;renderer.setPixelRatio(Math.min(devicePixelRatio,ratio<=1?1:ratio<=1.5?1.25:1.5));
  const size=ratio<=1?1024:2048;
  const bounded=Math.min(renderer.capabilities.maxTextureSize,size);
  if(sun.shadow.mapSize.x!==bounded){sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(bounded,bounded);sun.shadow.needsUpdate=true;}
  filter();
 }
 return {setMode,follow,quality};
}
