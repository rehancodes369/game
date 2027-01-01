import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createApp} from '../scripts/server.mjs';
test('browser shell and unknown route',async()=>{const server=createApp();await new Promise(r=>server.listen(0,'127.0.0.1',r));try{const url=`http://127.0.0.1:${server.address().port}`;const response=await fetch(url);assert.equal(response.status,200);assert.match(await response.text(),/Gameplay concept pending/);assert.equal((await fetch(url+'/missing')).status,404);}finally{await new Promise(r=>server.close(r));}});