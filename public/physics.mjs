export const cars={local:{halfWidth:.78,halfLength:1.8,max:40,accel:4,brake:9},sport:{halfWidth:1.02,halfLength:2.325,max:85,accel:9,brake:13}};
export const initial=()=>({x:3,z:0,heading:0,speed:0,steer:0});
export function step(s,input,dt,car=cars.local,trees){dt=Math.max(0,Math.min(dt,.05));let speed=s.speed;const drag=.35+.0008*speed*speed;if(input.handbrake){speed=Math.sign(speed)*Math.max(0,Math.abs(speed)-15*dt);}else if(input.up){speed=Math.min(car.max,speed+(speed<0?car.brake:car.accel)*dt);}else if(input.down){speed=speed>0?Math.max(0,speed-car.brake*dt):Math.max(-7,speed-2.5*dt);}else speed=Math.sign(speed)*Math.max(0,Math.abs(speed)-drag*dt);const desired=(input.left?1:0)-(input.right?1:0);const steer=(s.steer??0)+(desired-(s.steer??0))*(1-Math.exp(-9*dt));const heading=s.heading+steer*Math.sign(speed)*Math.min(Math.abs(speed)/5,1)*(.8/(1+Math.abs(speed)/45))*dt;const next={speed,steer,heading,x:s.x+Math.sin(heading)*speed*dt,z:s.z+Math.cos(heading)*speed*dt};
 return trees ? trees.resolve(s,next,car) : next;
}

// Register solid obstacle geometry once per route. An 8-metre spatial grid
// avoids scanning hundreds of buildings every frame.
export function treeIndex(){
 const cells=new Map(),cell=x=>Math.floor(x/8);
 const insert=(shape,minX,minZ,maxX,maxZ)=>{
  for(let i=cell(minX);i<=cell(maxX);i++)for(let j=cell(minZ);j<=cell(maxZ);j++){
   const key=i+','+j;
   if(!cells.has(key))cells.set(key,[]);
   cells.get(key).push(shape);
  }
 };
 function add(x,z,radius){
  insert({x,z,radius},x-radius,z-radius,x+radius,z+radius);
 }
 function addPolygon(points){
  if(points.length<3)return;
  const p=points.map(([x,z])=>[x,z]);
  const xs=p.map(v=>v[0]),zs=p.map(v=>v[1]);
  const minX=Math.min(...xs),minZ=Math.min(...zs),maxX=Math.max(...xs),maxZ=Math.max(...zs);
  insert({p,minX,minZ,maxX,maxZ},minX,minZ,maxX,maxZ);
 }
 function addBox(x,z,w,d){
  addPolygon([[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]]);
 }
 function nearby(minX,minZ,maxX,maxZ){
  const found=new Set();
  for(let i=cell(minX);i<=cell(maxX);i++)for(let j=cell(minZ);j<=cell(maxZ);j++)
   for(const solid of cells.get(i+','+j)??[])found.add(solid);
  return found;
 }
 // Liang-Barsky segment/rectangle clipping in the car's local frame.
 // This handles concave footprints without closing off their open recesses.
 function edgeHits(ax,az,bx,bz,w,l){
  let lo=0,hi=1;
  for(const [a,d,h] of [[ax,bx-ax,w],[az,bz-az,l]]){
   if(Math.abs(d)<1e-12){if(Math.abs(a)>h)return false;continue;}
   let t1=(-h-a)/d,t2=(h-a)/d;if(t1>t2)[t1,t2]=[t2,t1];
   lo=Math.max(lo,t1);hi=Math.min(hi,t2);
   if(lo>hi)return false;
  }
  return true;
 }
 function overlaps(shape,x,z,angle,car){
  const c=Math.cos(angle),s=Math.sin(angle),w=car.halfWidth,l=car.halfLength;
  if(!shape.p){
   const a=shape.x-x,b=shape.z-z;
   const u=Math.max(0,Math.abs(a*c-b*s)-w);
   const v=Math.max(0,Math.abs(a*s+b*c)-l);
   return u*u+v*v<=shape.radius*shape.radius;
  }
  const ex=Math.abs(c)*w+Math.abs(s)*l,ez=Math.abs(s)*w+Math.abs(c)*l;
  if(x+ex<shape.minX||x-ex>shape.maxX||z+ez<shape.minZ||z-ez>shape.maxZ)return false;
  let inside=false;
  const p=shape.p;
  for(let i=0,j=p.length-1;i<p.length;j=i++){
   const [a,b]=p[j],[d,e]=p[i];
   if((b>z)!==(e>z)&&x<(d-a)*(z-b)/(e-b)+a)inside=!inside;
   const ax=a-x,az=b-z,bx=d-x,bz=e-z;
   if(edgeHits(ax*c-az*s,ax*s+az*c,bx*c-bz*s,bx*s+bz*c,w,l))return true;
  }
  // Car is fully contained in the polygon (no edge crossing).
  return inside;
 }
 function blocked(state,car){
  const r=Math.hypot(car.halfWidth,car.halfLength);
  for(const shape of nearby(state.x-r,state.z-r,state.x+r,state.z+r))
   if(overlaps(shape,state.x,state.z,state.heading,car))return true;
  return false;
 }
 function resolve(start,end,car){
  const dx=end.x-start.x,dz=end.z-start.z,turn=end.heading-start.heading;
  if(!dx&&!dz&&!turn)return end;
  const r=Math.hypot(car.halfWidth,car.halfLength);
  const candidates=nearby(Math.min(start.x,end.x)-r,Math.min(start.z,end.z)-r,
   Math.max(start.x,end.x)+r,Math.max(start.z,end.z)+r);
  if(!candidates.size)return end;
  // Sweep both translation and rotation so even thin walls cannot be skipped.
  const count=Math.max(1,Math.ceil((Math.hypot(dx,dz)+r*Math.abs(turn))/.08));
  let stop=1,hit=false;
  for(const shape of candidates){
   const at=t=>overlaps(shape,start.x+dx*t,start.z+dz*t,start.heading+turn*t,car);
   // If invalid spawn puts the car inside scenery, permit an exit step.
   if(at(0)&&!at(1))continue;
   for(let k=1;k<=count&&(k-1)/count<stop;k++){
    if(!at(k/count))continue;
    let lo=(k-1)/count,hi=k/count;
    for(let n=0;n<12;n++){
     const mid=(lo+hi)/2;
     if(at(mid))hi=mid;else lo=mid;
    }
    stop=Math.min(stop,lo);hit=true;break;
   }
  }
  if(!hit)return end;
  return {...end,x:start.x+dx*stop,z:start.z+dz*stop,heading:start.heading+turn*stop,speed:0};
 }
 return {add,addPolygon,addBox,blocked,resolve};
}

// Fictional precision-parking practice bay on an open paved strip in Y Block.
// It is not represented as a mapped real-world parking facility.
export const practiceBay={x:121,z:-109,heading:-1.2186896858255665,halfWidth:1.5,halfLength:3.25};
export function parkedInBay(state,car,bay=practiceBay){
 if(Math.abs(state.speed)>.25)return false;
 const a=state.heading-bay.heading,c=Math.cos(a),s=Math.sin(a);
 if(Math.abs(s)>.22)return false;
 const bx=state.x-bay.x,bz=state.z-bay.z,h=bay.heading;
 const u=bx*Math.cos(h)-bz*Math.sin(h),v=bx*Math.sin(h)+bz*Math.cos(h);
 return Math.abs(u)+Math.abs(c)*car.halfWidth+Math.abs(s)*car.halfLength<=bay.halfWidth
  &&Math.abs(v)+Math.abs(s)*car.halfWidth+Math.abs(c)*car.halfLength<=bay.halfLength;
}
