// Original procedural HDR equirectangular sky radiance. Values are linear light, not sRGB.
export const LIGHT_PROFILES = Object.freeze({
 day: {direction:[-0.48,0.75,0.45], zenith:[.16,.37,.78], horizon:[.84,1.02,1.16], ground:[.15,.19,.13], cloud:[1.15,1.22,1.26], emitter:[34,29,21], halo:[1.8,1.4,.9], sunColor:0xffe7c3, sunIntensity:2.85, skyColor:0xbad9ff, bounceColor:0xc0aa86, fill:.78, exposure:1.02, fog:0xb7c3c9, environment:1.05},
 sunset: {direction:[-.86,.20,.47], zenith:[.075,.17,.39], horizon:[1.16,.45,.18], ground:[.084,.073,.061], cloud:[1.15,.52,.25], emitter:[31,13,4.4], halo:[2.2,.76,.22], sunColor:0xffad68, sunIntensity:2.12, skyColor:0xb9c4ff, bounceColor:0xf3a16e, fill:.52, exposure:1.02, fog:0xb58c75, environment:1.0},
 night: {direction:[.40,.63,-.66], zenith:[.012,.028,.071], horizon:[.047,.070,.12], ground:[.019,.025,.035], cloud:[.044,.061,.094], emitter:[3.8,4.4,5.6], halo:[.045,.065,.12], sunColor:0xa9c9ff, sunIntensity:.32, skyColor:0x91baff, bounceColor:0x566786, fill:.19, exposure:1.10, fog:0x283a56, environment:.9}
});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;
export function normalizedDirection(profile){const l=Math.hypot(...profile.direction);return profile.direction.map(x=>x/l);}
export function generateRadiance(mode='day',width=512,height=256){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width!==height*2||height<8)throw new Error('HDRI must be a 2:1 panorama');
 const p=LIGHT_PROFILES[mode]||LIGHT_PROFILES.day;const [sx,sy,sz]=normalizedDirection(p);
 const data=new Float32Array(width*height*4);
 for(let y=0;y<height;y++){
  const lat=((y+.5)/height-.5)*Math.PI, dy=Math.sin(lat), r=Math.cos(lat);
  for(let x=0;x<width;x++){
   const lon=((x+.5)/width-.5)*Math.PI*2, dx=r*Math.cos(lon), dz=r*Math.sin(lon);
   const dot=clamp(dx*sx+dy*sy+dz*sz,-1,1), a=Math.acos(dot);
   const zenith=smooth(0,.93,dy), skyMix=smooth(-.11,.045,dy);
   // Domain-warped trigonometric cloud field is continuous around the panorama seam.
   const n=Math.sin(dx*24+Math.cos(dz*18)*2.5+dy*7)*Math.sin(dz*21+dy*16)+.42*Math.sin(dx*48-dz*31+dy*22)+.21*Math.cos(dz*83+dx*55);
   const cloud=smooth(.24,.99,n)*smooth(.045,.18,dy)*(1-smooth(.48,.93,dy))*(mode==='night'?.72:.68);
   const disk=Math.exp(-Math.pow(a/(mode==='night'?.018:.021),4));
   const halo=Math.exp(-a*a/.028);
   const star=mode==='night'&&dy>.26&&cloud<.15&&((Math.imul(x+1,73856093)^Math.imul(y+1,19349663))>>>0)%1499===0?.65:0;
   const i=(y*width+x)*4;
   for(let c=0;c<3;c++){
    const sky=lerp(p.horizon[c],p.zenith[c],zenith);
    const cloudy=lerp(sky,p.cloud[c],cloud);
    data[i+c]=Math.max(0,lerp(p.ground[c],cloudy,skyMix)+p.emitter[c]*disk+p.halo[c]*halo*skyMix+star);
   }
   data[i+3]=1;
  }
 }
 return {data,width,height};
}
