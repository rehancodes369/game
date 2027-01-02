export const cars={local:{halfWidth:.78,halfLength:1.8,max:40,accel:4,brake:9},sport:{halfWidth:1.02,halfLength:2.325,max:85,accel:9,brake:13}};
export const initial=()=>({x:3,z:0,heading:0,speed:0,steer:0});
export function step(s,input,dt,car=cars.local,trees){dt=Math.max(0,Math.min(dt,.05));let speed=s.speed;const drag=.35+.0008*speed*speed;if(input.handbrake){speed=Math.sign(speed)*Math.max(0,Math.abs(speed)-15*dt);}else if(input.up){speed=Math.min(car.max,speed+(speed<0?car.brake:car.accel)*dt);}else if(input.down){speed=speed>0?Math.max(0,speed-car.brake*dt):Math.max(-7,speed-2.5*dt);}else speed=Math.sign(speed)*Math.max(0,Math.abs(speed)-drag*dt);const desired=(input.left?1:0)-(input.right?1:0);const steer=(s.steer??0)+(desired-(s.steer??0))*(1-Math.exp(-9*dt));const heading=s.heading+steer*Math.sign(speed)*Math.min(Math.abs(speed)/5,1)*(.8/(1+Math.abs(speed)/45))*dt;const next={speed,steer,heading,x:s.x+Math.sin(heading)*speed*dt,z:s.z+Math.cos(heading)*speed*dt};
 return trees ? trees.resolve(s,next,car) : next;
}

// Only visible trunks are registered, once per route. Cells are 8 metres wide.
export function treeIndex(){
 const cells=new Map();
 const cell=x=>Math.floor(x/8);
 function add(x,z,radius){
  const key=cell(x)+','+cell(z);
  if(!cells.has(key))cells.set(key,[]);
  cells.get(key).push({x,z,radius});
 }
 function resolve(start,end,car){
  const dx=end.x-start.x,dz=end.z-start.z,turn=end.heading-start.heading;
  if(!dx&&!dz&&!turn)return end;
  // Three metres covers either car's half diagonal plus bark.
  const x0=cell(Math.min(start.x,end.x)-3),x1=cell(Math.max(start.x,end.x)+3);
  const z0=cell(Math.min(start.z,end.z)-3),z1=cell(Math.max(start.z,end.z)+3);
  let stop=1,hit=false;
  // Limit corner travel per sample, including rotation at low speed.
  const count=Math.ceil((Math.hypot(dx,dz)+3*Math.abs(turn))/.08);
  for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){
   const nearby=cells.get(i+','+j);
   if(!nearby)continue;
   for(const tree of nearby){
    function overlaps(t){
     const angle=start.heading+turn*t,c=Math.cos(angle),s=Math.sin(angle);
     const x=tree.x-start.x-dx*t,z=tree.z-start.z-dz*t;
     // Closest point on the rotated body to the circular trunk.
     const u=Math.max(0,Math.abs(x*c-z*s)-car.halfWidth);
     const v=Math.max(0,Math.abs(x*s+z*c)-car.halfLength);
     return u*u+v*v<=tree.radius*tree.radius;
    }
    for(let k=1;k<=count&&(k-1)/count<stop;k++){
     if(!overlaps(k/count))continue;
     let lo=(k-1)/count,hi=k/count;
     for(let n=0;n<12;n++){
      const mid=(lo+hi)/2;
      if(overlaps(mid))hi=mid;
      else lo=mid;
     }
     stop=Math.min(stop,lo);
     hit=true;
     break;
    }
   }
  }
  if(!hit)return end;
  return {...end,x:start.x+dx*stop,z:start.z+dz*stop,heading:start.heading+turn*stop,speed:0};
 }
 return {add,resolve};
}
