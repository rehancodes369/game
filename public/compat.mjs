import {cars,initial,step} from './physics.mjs?v=042';
// Independent Canvas 2D compatibility renderer: no WebGL or external dependencies.
export function startFallback(){
 const $=id=>document.getElementById(id);
 const previous=$('view'), canvas=document.createElement('canvas');canvas.id='view';previous.replaceWith(canvas);
 const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas 2D unavailable');
 let state=initial(), driving=false, last=performance.now(), view=0, traffic=[], route='city';
 const keys=new Set(), paint=$('paint'), car=$('car');
 function spawn(){route=$('route').value;state=initial();if(route==='highway')state.z=1000;}
 function selectCar(){ $('kit').options[1].text=car.value==='sport'?'BMW M4 GT3 inspired':'Suzuki Alto inspired'; $('name').textContent=car.value==='sport'?'Sports coupe':'City hatchback';$('spec').textContent=car.value==='sport'?'306 km/h · Performance class':'144 km/h · City class';}
 function openGarage(){driving=false;keys.clear();$('garage').hidden=false;$('hud').hidden=true;$('status').hidden=false;$('status').textContent='Compatibility mode — WebGL unavailable';}
 function start(){spawn();traffic=Array.from({length:Number($('traffic').value)},(_,i)=>({x:i%2?4:-4,z:state.z+42+i*26,dir:i%2?1:-1,c:['#aaa','#42678e','#9b253b'][i%3]}));driving=true;keys.clear();$('garage').hidden=true;$('hud').hidden=false;$('status').hidden=true;$('location').textContent=$('route').selectedOptions[0].text+' · Compatibility';canvas.focus();}
 canvas.tabIndex=0;
 $('drive').onclick=start;$('menu').onclick=openGarage;$('route').onchange=spawn;car.onchange=selectCar;$('kit').onchange=selectCar;$('kit').disabled=true;$('kit').title='3D body kits require WebGL';
 addEventListener('keydown',e=>{if(!driving)return;if(e.key==='Escape'){openGarage();return;}const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)){e.preventDefault();keys.add(k);}if(k==='r')start();if(k==='c'&&!e.repeat)view=(view+1)%2;});
 addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>keys.clear());
 function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
 function poly(points,color){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);ctx.closePath();ctx.fill();}
 function drawCar(x,y,w,h,color){ctx.save();ctx.translate(x,y);ctx.scale(w/100,h/150);rect(-52,-48,15,35,'#151719');rect(37,-48,15,35,'#151719');rect(-52,38,15,35,'#151719');rect(37,38,15,35,'#151719');ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(-45,-75,90,150,19);ctx.fill();poly([[-34,-38],[34,-38],[28,-9],[-28,-9]],'#293d48');poly([[-28,23],[28,23],[36,50],[-36,50]],'#354958');rect(-34,-68,22,7,'#f7f4d9');rect(12,-68,22,7,'#f7f4d9');rect(-35,58,22,8,'#de3333');rect(13,58,22,8,'#de3333');ctx.restore();}
 function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;
 if(driving){state=step(state,{up:keys.has('w')||keys.has('arrowup'),down:keys.has('s')||keys.has('arrowdown'),left:keys.has('a')||keys.has('arrowleft'),right:keys.has('d')||keys.has('arrowright'),handbrake:keys.has(' ')},dt,cars[car.value]);for(const t of traffic){t.z+=t.dir*12*dt;if(Math.abs(t.z-state.z)>180)t.z=state.z+120;}}
 const W=innerWidth,H=innerHeight,D=Math.min(devicePixelRatio,Number($('quality').value));if(canvas.width!==Math.round(W*D)||canvas.height!==Math.round(H*D)){canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);}ctx.setTransform(D,0,0,D,0,0);
 const time=$('time').value, night=time==='night';rect(0,0,W,H,night?'#20352f':time==='sunset'?'#7a8560':'#829d65');
 const scale=view===0?5:3;const cx=W/2,cy=H*.62, roadWidth=route==='highway'?24:16;
 ctx.save();ctx.translate(cx,cy);ctx.rotate(state.heading);ctx.translate(state.x*scale,state.z*scale);
 rect(-roadWidth*scale/2,-state.z*scale-H*2,roadWidth*scale,H*4,'#4f5359');for(const side of [-1,1])rect(side*roadWidth*scale/2-2,-state.z*scale-H*2,4,H*4,'#d2cdc0');
 const base=Math.floor(state.z/12)*12;for(let z=base-120;z<base+200;z+=12)rect(-1.5,-z*scale,3,5*scale,'#efeddf');
 for(let z=Math.floor(state.z/28)*28-140;z<state.z+200;z+=28){for(const side of [-1,1]){if(route==='city'){rect(side*22*scale-25,-z*scale-32,50,64,'#c6b49b');rect(side*22*scale-19,-z*scale-26,38,52,'#ac9a84');}ctx.fillStyle='#41672f';ctx.beginPath();ctx.arc(side*(roadWidth/2+4)*scale,-z*scale,12,0,Math.PI*2);ctx.fill();}}
 for(const t of traffic)if(driving)drawCar(-t.x*scale,-t.z*scale,10,21,t.c);ctx.restore();
 if(driving){drawCar(cx,cy,car.value==='sport'?42:36,70,paint.value);$('speed').textContent=Math.round(Math.abs(state.speed)*3.6)+' km/h '+(state.speed<-.1?'R':'D');}
 else {rect(W*.29,H*.20,W*.42,H*.63,night?'#202a37':'#37484d');drawCar(cx,H*.50,Math.min(W*.22,165),Math.min(H*.56,290),paint.value);ctx.fillStyle='#d6e2e4';ctx.textAlign='center';ctx.font='14px system-ui';ctx.fillText('2D compatibility preview',cx,H*.86);}
 requestAnimationFrame(frame);}
 selectCar();$('mode').textContent='2D compatibility • WebGL unavailable';$('drive').disabled=false;$('drive').textContent='DRIVE ▶';openGarage();requestAnimationFrame(frame);
}