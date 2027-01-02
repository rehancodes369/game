import * as T from 'three';

// A repeatable noise tile lets the GPU filter the distant cloud layers.
function noiseTile(){
 const bytes=new Uint8Array(256*256);
 let state=17391;
 for(let i=0;i<bytes.length;i++){
  state=(Math.imul(state,1664525)+1013904223)>>>0;bytes[i]=state>>>24;
 }
 const t=new T.DataTexture(bytes,256,256,T.RedFormat);
 t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;
 t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
 return t;
}

export function atmosphere(){
 const uniforms={
  noiseMap:{value:noiseTile()},lightDir:{value:new T.Vector3()},clock:{value:0},
  dusk:{value:0},afterDark:{value:0},ground:{value:new T.Vector3()}
 };
 const material=new T.ShaderMaterial({
  uniforms,side:T.BackSide,depthWrite:false,
  vertexShader:`
   varying vec3 ray;
   void main(){
    ray=position;
    // Ignore camera translation. Opaque geometry always occludes the sky.
    gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
   }`,
  fragmentShader:`
   varying vec3 ray;
   uniform sampler2D noiseMap;
   uniform vec3 lightDir,ground;
   uniform float clock,dusk,afterDark;
   float noise2d(vec2 p){
    vec2 f=fract(p);
    return texture2D(noiseMap,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;
   }
   float cloudField(vec2 p){
    mat2 R=mat2(1.69,1.18,-1.18,1.69);
    float n=0.,w=.51;
    for(int i=0;i<6;i++){
     n+=noise2d(p)*w;p=R*p+13.7;w*=.49;
    }
    return n;
   }
   void main(){
    vec3 d=normalize(ray);
    float h=max(0.,d.y),dist=length(d-lightDir);
    float facing=max(0.,dot(d,lightDir));
    float nearSun=pow(facing,6.);
    float haze=exp(-h*5.4);
    vec3 blue=mix(vec3(.024,.135,.40),vec3(.78,.97,1.26),haze);
    vec3 twilight=mix(vec3(.026,.064,.174),vec3(.64,.32,.265),exp(-h*6.2));
    twilight+=vec3(.96,.237,.042)*exp(-h*6.)*nearSun;
    twilight+=vec3(.29,.038,.011)*exp(-pow(abs(h-.135)*9.,2.))*nearSun;
    vec3 sky=mix(blue,twilight,dusk);
    sky=mix(sky,mix(vec3(.004,.012,.046),vec3(.056,.082,.159),haze),afterDark);
    vec3 sunTint=mix(vec3(1.,.89,.68),vec3(1.,.414,.068),dusk);
    sunTint=mix(sunTint,vec3(.24,.36,.59),afterDark);
    sky+=sunTint*(.28/(1.+dist*dist*16.)+.52/(1.+dist*dist*320.))*(1.-.88*afterDark);
    // Two cloud decks viewed in perspective, with separate wind speeds.
    vec2 p=d.xz/(h+.15);
    vec2 wind=clock*vec2(.005,.0017);
    vec2 q=p*vec2(1.72,2.19)+wind+vec2(43.11,19.65);
    float wisps=cloudField(p*vec2(1.6,5.7)-wind*.6+11.);
    float veil=smoothstep(.49,.76,wisps)*smoothstep(.015,.18,h)*.38;
    sky=mix(sky,mix(vec3(1.15,1.22,1.35),vec3(1.6,.56,.32),dusk),veil*(1.-afterDark));
    float n=cloudField(q);
    float density=smoothstep(.485,.715,n)*smoothstep(.018,.127,h);
    float clearZone=smoothstep(.045,.29,dist);
    density*=mix(.12,1.,clearZone);
    float light=clamp(.52+3.7*(n-cloudField(q+lightDir.xz*.29))-.85*(n-.53),0.,1.);
    vec3 shade=mix(vec3(.26,.36,.52),vec3(.105,.094,.17),dusk);
    vec3 lit=mix(vec3(1.46,1.55,1.67),vec3(.79,.295,.15)+nearSun*vec3(.84,.29,.073),dusk);
    vec3 clouds=mix(shade,lit,light);
    clouds+=sunTint*(1.-smoothstep(.48,.67,n))*(.4+nearSun*1.9);
    clouds=mix(clouds,vec3(.013,.024,.053)+light*vec3(.027,.032,.049),afterDark);
    sky=mix(sky,clouds,density*.93);
    float radius=mix(.007,.013,dusk);
    float aa=max(.00012,fwidth(dist)*.61);
    float disc=1.-smoothstep(radius-aa,radius+aa,dist);
    vec3 glow=sunTint*(1.5/(1.+dist*dist*1650.)+.37*exp(-dist*14.));
    sky+=glow*(1.-.88*afterDark)*(1.-density*.85);
    sky+=disc*mix(vec3(28.,23.,17.),vec3(18.,8.,1.9),dusk)*(1.-afterDark);
    if(afterDark>.5){
     vec2 starUV=d.xz/(1.+h)*490.;
     float star=texture2D(noiseMap,(floor(starUV)+.5)/256.).r;
     sky+=vec3(.75,.85,1.)*smoothstep(.992,1.,star)*(1.-smoothstep(.02,.29,length(fract(starUV)-.5)))*smoothstep(.08,.35,h)*(1.-density);
     sky+=vec3(1.65,1.86,2.1)*disc;
    }
    sky=mix(ground,sky,smoothstep(-.095,.002,d.y));
    gl_FragColor=vec4(sky,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5)/255.;
   }`
 });
 const dome=new T.Mesh(new T.BoxGeometry(2,2,2),material);
 dome.frustumCulled=false;dome.renderOrder=10000;
 const probe=new T.Scene();probe.add(dome.clone());
 return {dome,probe,uniforms};
}
