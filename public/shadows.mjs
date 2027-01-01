// Distances in metres. Filter radius is converted to texels at each quality level.
export function shadowSettings(mode,size){
  const span=80;
  const softness=mode==='night'?.081:mode==='sunset'?.065:.052;
  return {span,texel:span/size,radius:softness*size/span};
}
export const snap=(distance,step)=>Math.round(distance/step)*step;
export function contact(kind,x,z){
  x=Math.abs(x); z=Math.abs(z);
  const falloff=(u,v)=>Math.exp(-u*u-v*v);
  if(kind==='tree') return .53*falloff(x/.43,z/.43)+.2*falloff(x/1.22,z/1.22);
  if(kind==='wall') return .39*falloff(Math.max(0,x-6)/.44,Math.max(0,z-8)/.44);
  const tyre=falloff((x-.91)/.175,(z-1.18)/.27);
  const half=kind==='sport'?2.15:1.8;
  const body=falloff(Math.max(0,x-.52)/.42,Math.max(0,z-half+.62)/.60);
  return Math.min(.91,.48*body+.68*tyre);
}
