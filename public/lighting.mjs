import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {LIGHT_PROFILES,normalizedDirection,generateRadiance} from './sky-radiance.mjs?v=043';
export function createLighting(renderer,scene,sun,fill){
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 sun.castShadow=true;sun.shadow.camera.left=-42;sun.shadow.camera.right=42;sun.shadow.camera.top=42;sun.shadow.camera.bottom=-42;
 sun.shadow.camera.near=.5;sun.shadow.camera.far=180;sun.shadow.bias=-.00013;sun.shadow.normalBias=.045;
 let panorama=null,reflection=null;
 const pmrem=new T.PMREMGenerator(renderer);const offset=new T.Vector3();
 function setMode(mode){
  const profile=LIGHT_PROFILES[mode]||LIGHT_PROFILES.day;const hdr=generateRadiance(mode);
  // Half-float storage retains HDR values and is supported by WebGL2 PMREM.
  const pixels=new Uint16Array(hdr.data.length);for(let i=0;i<pixels.length;i++)pixels[i]=T.DataUtils.toHalfFloat(hdr.data[i]);
  const next=new T.DataTexture(pixels,hdr.width,hdr.height,T.RGBAFormat,T.HalfFloatType);
  next.colorSpace=T.LinearSRGBColorSpace;next.mapping=T.EquirectangularReflectionMapping;next.minFilter=T.LinearFilter;next.magFilter=T.LinearFilter;next.needsUpdate=true;
  const nextReflection=pmrem.fromEquirectangular(next);
  scene.background=next;scene.environment=nextReflection.texture;
  scene.backgroundIntensity=1;scene.backgroundBlurriness=0;scene.environmentIntensity=profile.environment;
  if(panorama)panorama.dispose();if(reflection)reflection.dispose();panorama=next;reflection=nextReflection;
  sun.color.set(profile.sunColor);sun.intensity=profile.sunIntensity;fill.intensity=profile.fill;
  renderer.toneMappingExposure=profile.exposure;scene.fog.color.set(profile.fog);
  offset.fromArray(normalizedDirection(profile)).multiplyScalar(76);
 }
 function follow(x,z){sun.target.position.set(x,0,z);sun.position.set(x+offset.x,offset.y,z+offset.z);}
 function quality(value){
  const ratio=Number(value)||1.5;renderer.setPixelRatio(Math.min(devicePixelRatio,ratio));
  const size=ratio<=1?1024:ratio<=1.5?2048:3072;
  const bounded=Math.min(renderer.capabilities.maxTextureSize,size);
  if(sun.shadow.mapSize.x!==bounded){sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(bounded,bounded);sun.shadow.needsUpdate=true;}
 }
 return {setMode,follow,quality};
}