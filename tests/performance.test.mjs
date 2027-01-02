import test from 'node:test';
import assert from 'node:assert/strict';
import {qualityCeiling,createAdaptiveResolution,createViewportTracker} from '../public/performance.mjs';
test('preset ceilings and sustained slow frames reduce resolution only after hysteresis',()=>{
 assert.equal(qualityCeiling(1,2),1);assert.equal(qualityCeiling(1.5,2),1.25);assert.equal(qualityCeiling(2,2),1.5);
 assert.equal(qualityCeiling(2,1),1);
 const a=createAdaptiveResolution(1.5);
 assert.equal(a.sample(44),1.5);assert.ok(a.sample(44)<1.5);
 for(let i=0;i<30;i++)a.sample(30);
 assert.ok(a.ratio>=1.5*.72-1e-9);
 const minimum=a.ratio;
 for(let i=0;i<6;i++)a.sample(60);assert.equal(a.ratio,minimum);
 a.sample(60);assert.ok(a.ratio>minimum);
 for(let i=0;i<100;i++)a.sample(60);assert.equal(a.ratio,1.5);
});
test('AFK and disabled mode do not alter configured resolution',()=>{
 const a=createAdaptiveResolution(1);
 a.sample(42);a.sample(42,{active:false});a.sample(42);
 assert.equal(a.ratio,1);a.sample(42);assert.ok(a.ratio<1);
 a.configure(1.25,false);for(let i=0;i<10;i++)a.sample(20);assert.equal(a.ratio,1.25);
});
test('odd viewport and fractional DPR trigger one resize, not per-frame reallocations',()=>{
 const changed=createViewportTracker();assert.equal(changed(1001,701,1.25),true);
 for(let i=0;i<200;i++)assert.equal(changed(1001,701,1.25),false);
 assert.equal(changed(1001,701,1.1),true);assert.equal(changed(1001,701,1.1),false);
 assert.equal(changed(1002,701,1.1),true);
});
