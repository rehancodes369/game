import {test} from 'node:test';
import assert from 'node:assert/strict';
import {surface,normals} from '../public/surfaces.mjs';
test('wrapped derivatives point against slopes in both UV axes',()=>{
  const h=new Float32Array(16);
  assert.deepEqual([...normals(h,4).slice(0,4)],[128,128,255,255]);
  h[3]=1; h[4]=1;
  const map=normals(h,4);
  assert.ok(map[0]>128 && map[1]<128);
});
test('normal textures have unit length, variation and matching albedo sizes',()=>{
  for(const name of ['grass','asphalt','concrete','plaster']){
    const {color,normal,n}=surface(name);
    assert.equal(color.length,n*n*4);
    assert.equal(normal.length,color.length);
    let varied=0;
    for(let i=0;i<normal.length;i+=4){
      const [x,y,z]=[0,1,2].map(k=>normal[i+k]/127.5-1);
      assert.ok(z>0 && Math.abs(Math.hypot(x,y,z)-1)<.008);
      if(Math.abs(x)+Math.abs(y)>.1) varied++;
    }
    assert.ok(varied>n*n*.25,name);
  }
});
