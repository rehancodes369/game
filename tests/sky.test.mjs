import test from 'node:test';
import assert from 'node:assert/strict';
import {LIGHT_PROFILES, normalizedDirection} from '../public/sky-radiance.mjs';
import {spawnPoint} from '../public/yblock.mjs';

test('sunset remains above the horizon in the Y Block chase view',()=>{
 const [x,y,z]=normalizedDirection(LIGHT_PROFILES.sunset);
 const elevation=Math.asin(y)*180/Math.PI;
 assert.ok(elevation>4 && elevation<13);
 assert.ok(Math.abs(Math.atan2(x,z)-spawnPoint.heading)<.16);
 assert.ok(y<normalizedDirection(LIGHT_PROFILES.day)[1]);
});
test('every lighting mode has a finite, normalized, above-ground light direction',()=>{
 for(const p of Object.values(LIGHT_PROFILES)){
  const v=normalizedDirection(p);
  assert.ok(Math.abs(Math.hypot(...v)-1)<1e-8);
  assert.ok(v[1]>0 && v[1]<1);
  assert.ok(p.environment>0 && p.exposure>0);
 }
});
