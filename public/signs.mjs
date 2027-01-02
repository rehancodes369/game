import {buildings,places} from './yblock.mjs?v=080';

// Exposed facade bays for this OSM snapshot. A POI can lie inside a
// shop or in the car park. Keep its map coordinates separate from the sign.
const bays=[
 [20,0,1/6],[212,3],[103,3],[154,2],[0,17],[32,0,.75],
 [306,3],[427,2,.25],[384,0],[306,0],[108,3],
 [220,1],[218,1],[219,1], // Hardy Buns, Dohyo Sushi, Mandarin Wok
 [213,1],[156,0],[149,0],[110,0],[103,0,.25],[115,0],[17,0,5/6],[20,0,5/6]
];
export const signs=places.map(([, ,title],index)=>{
 const [building,edge,t=.5]=bays[index],p=buildings[building][1];
 const [x,z]=p[edge],[u,v]=p[(edge+1)%p.length];
 const dx=u-x,dz=v-z,len=Math.hypot(dx,dz);
 const winding=Math.sign(p.reduce((sum,[a,b],i)=>{
  const [c,d]=p[(i+1)%p.length];return sum+a*d-b*c;
 },0));
 const nx=winding*dz/len,nz=-winding*dx/len;
 return {title,building,edge,x:x+t*dx,z:z+t*dz,nx,nz,
  width:Math.min(6.4,2*Math.min(t,1-t)*len-.6)};
});
