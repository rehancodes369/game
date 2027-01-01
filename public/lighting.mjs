import {shadowSettings,snap} from './shadows.mjs?v=045';
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {LIGHT_PROFILES,normalizedDirection,generateRadiance} from './sky-radiance.mjs?v=045';
export function createLighting(renderer,scene,sun,fill){
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 sun.castShadow=true;sun.shadow.camera.near=.5;sun.shadow.camera.far=180;sun.shadow.bias=-.00013;sun.shadow.normalBias=.015;
 let panorama=null,reflection=null,request=0,hdrCache=new Map();
 const pmrem=new T.PMREMGenerator(renderer);const offset=new T.Vector3();
 function setMode(mode){
  const ticket=++request;
  const profile=LIGHT_PROFILES[mode]||LIGHT_PROFILES.day;const hdr=generateRadiance(mode,512,256);
  // Half-float storage retains HDR values and is supported by WebGL2 PMREM.
  const pixels=new Uint16Array(hdr.data.length);for(let i=0;i<pixels.length;i++)pixels[i]=T.DataUtils.toHalfFloat(hdr.data[i]);
  const next=new T.DataTexture(pixels,hdr.width,hdr.height,T.RGBAFormat,T.HalfFloatType);
  next.colorSpace=T.LinearSRGBColorSpace;next.mapping=T.EquirectangularReflectionMapping;next.minFilter=T.LinearFilter;next.magFilter=T.LinearFilter;next.needsUpdate=true;
  const nextReflection=pmrem.fromEquirectangular(next);
  scene.background=next;scene.environment=nextReflection.texture;
  scene.backgroundIntensity=.86;scene.backgroundBlurriness=0;scene.environmentIntensity=profile.environment;
  if(panorama)panorama.dispose();if(reflection)reflection.dispose();panorama=next;reflection=nextReflection;
  sun.color.set(profile.sunColor);sun.intensity=profile.sunIntensity;fill.intensity=profile.fill;
  fill.color.set(profile.skyColor);
  fill.groundColor.set(profile.bounceColor);
  modeName=mode;
  filter();
  renderer.toneMappingExposure=profile.exposure;scene.fog.color.set(profile.fog);
  offset.fromArray(normalizedDirection(profile)).multiplyScalar(76);
  right.crossVectors(sun.up,offset).normalize();
  up.crossVectors(offset,right).normalize();
  const file={day:'rural_asphalt_road_2k.hdr',sunset:'evening_road_01_2k.hdr'}[mode];
  if(file){
   if(!hdrCache.has(file))hdrCache.set(file,import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/RGBELoader.js').then(({RGBELoader})=>new RGBELoader().loadAsync('./'+file)).catch(e=>{hdrCache.delete(file);throw e;}));
   hdrCache.get(file).then(hdr=>{if(ticket!==request)return;const next=hdr.clone();next.mapping=T.EquirectangularReflectionMapping;next.needsUpdate=true;const env=pmrem.fromEquirectangular(next);scene.background=next;scene.environment=env.texture;scene.backgroundIntensity=.86;if(panorama)panorama.dispose();if(reflection)reflection.dispose();panorama=next;reflection=env;console.info(file+' active');}).catch(e=>console.warn('HDRI unavailable; procedural lighting retained',e));
  }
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