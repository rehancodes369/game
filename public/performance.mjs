// Adaptive render resolution only. Simulation, physics, map, lighting profiles,
// asset quality and user-selected preset ceilings remain unchanged.
export function qualityCeiling(preset,deviceRatio=1){
 const p=Number(preset)||1.5;
 return Math.min(Math.max(.25,deviceRatio||1),p<=1?1:p<=1.5?1.25:1.5);
}
export function createAdaptiveResolution(ceiling,enabled=true){
 let cap=ceiling,ratio=ceiling,low=0,high=0;
 const resetCounters=()=>{low=0;high=0;};
 return {
  get ratio(){return ratio},
  get ceiling(){return cap},
  configure(newCap,on){cap=newCap;enabled=on;ratio=cap;resetCounters();return ratio},
  reset(){resetCounters()},
  sample(fps,{active=true}={}){
   if(!enabled||!active||!Number.isFinite(fps)||fps<5){resetCounters();return ratio;}
   // Don't chase brief loading spikes, minimized tabs or isolated frame drops.
   if(fps<50){low++;high=0;}else if(fps>=58){high++;low=0;}else resetCounters();
   const floor=Math.min(cap,Math.max(.65,cap*.72));
   if(low>=2){ratio=Math.max(floor,Math.round((ratio-cap*.09)*100)/100);resetCounters();}
   if(high>=7){ratio=Math.min(cap,Math.round((ratio+cap*.05)*100)/100);resetCounters();}
   return ratio;
  }
 };
}
// Compare the intended viewport and ratio rather than rounded canvas pixels.
// Three.js floors physical dimensions; fractional DPR previously could resize
// the drawing buffer on every frame for odd viewport widths.
export function createViewportTracker(){
 let previous=null;
 return (width,height,ratio)=>{
  if(previous&&previous.width===width&&previous.height===height&&previous.ratio===ratio)return false;
  previous={width,height,ratio};return true;
 };
}
