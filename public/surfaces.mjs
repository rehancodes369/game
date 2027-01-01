// Original periodic height fields, stored bottom row first (+Y is +V).
export function normals(height, n) {
  const pixels = new Uint8Array(n*n*4);
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){
    const i=y*n+x;
    const dx=(height[y*n+(x+n-1)%n]-height[y*n+(x+1)%n])*.5;
    const dy=(height[((y+n-1)%n)*n+x]-height[((y+1)%n)*n+x])*.5;
    const s=127.5/Math.hypot(dx,dy,1);
    pixels[4*i]=Math.round(127.5+dx*s);
    pixels[4*i+1]=Math.round(127.5+dy*s);
    pixels[4*i+2]=Math.round(127.5+s);
    pixels[4*i+3]=255;
  }
  return pixels;
}
const palettes={asphalt:[79,81,83],grass:[112,128,75],plaster:[247,245,241],concrete:[190,184,171]};
export function surface(kind,n=256){
  const base=palettes[kind],height=new Float32Array(n*n),color=new Uint8ClampedArray(n*n*4);
  let seed=kind.charCodeAt(0)*7919;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)-.5;
  const mix=(a,b,t)=>a+(b-a)*t*t*(3-2*t);
  function layer(w,h){
    const grid=Float32Array.from({length:w*h},rand);
    return (x,y)=>{
      const u=x*w/n,v=y*h/n,a=Math.floor(u),b=Math.floor(v);
      const row=j=>mix(grid[j*w+a],grid[j*w+(a+1)%w],u-a);
      return mix(row(b),row((b+1)%h),v-b);
    };
  }
  const broad=layer(8,8),mid=layer(32,32),chips=layer(114,kind==='grass'?46:114);
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){
    const i=y*n+x,grain=rand(),chip=chips(x,y),m=mid(x,y),b=broad(x,y);
    let h=chip*.85+grain*.48+m*.35+b*.22;
    if(kind==='asphalt') h+=Math.min(0,chip+.17)*1.8;
    if(kind==='concrete'){
      const joint=Math.min(x,n-x,y,n-y);
      h=h*.48-1.6*Math.max(0,1-joint/2);
    }
    height[i]=h;
    const tone=h*(kind==='grass'?58:kind==='plaster'?10:32)+b*12;
    for(let k=0;k<3;k++) color[4*i+k]=base[k]+tone;
    color[4*i+3]=255;
  }
  return {color:new Uint8Array(color.buffer),normal:normals(height,n),n};
}
