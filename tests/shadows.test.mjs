import test from 'node:test';
import assert from 'node:assert/strict';
import {shadowSettings,contact,snap} from '../public/shadows.mjs';
import {LIGHT_PROFILES} from '../public/sky-radiance.mjs';
test('tyre shadows align with all wheels and taper away from body',()=>{
 for(const kind of ['sport','local']){
   for(const x of [-.91,.91])for(const z of [-1.18,1.18]){
     assert.ok(contact(kind,x,z)>.75);
     assert.ok(contact(kind,x,z)>contact(kind,x,0));
   }
   assert.ok(contact(kind,0,0)>.4);
   assert.ok(contact(kind,1.6,0)<.002);
   assert.ok(contact(kind,0,3)<.002);
 }
 assert.ok(contact('sport',0,2)>contact('local',0,2));
 assert.ok(contact('tree',0,0)>contact('tree',1,0));
 assert.ok(contact('wall',6,5)>contact('wall',7,5));
});
test('filter keeps physical softness across quality settings and snaps the light grid',()=>{
 for(const [mode,p] of Object.entries(LIGHT_PROFILES)){
   assert.ok(p.fill>0 && p.sunIntensity>0 && p.skyColor!==p.bounceColor);
   const reference=shadowSettings(mode,1024);
   for(const resolution of [1024,2048,3072]){
     const {radius,texel}=shadowSettings(mode,resolution);
     assert.ok(Math.abs(radius*texel-reference.radius*reference.texel)<1e-8);
     assert.equal(snap(-10.1*texel,texel),snap(-9.9*texel,texel));
   }
 }
});
