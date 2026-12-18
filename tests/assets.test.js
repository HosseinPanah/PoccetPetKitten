import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
test('sprite sheets and animation metadata are valid PNGs',async()=>{
 let meta=JSON.parse(await readFile(new URL('assets/animations.json',root),'utf8'));assert.equal(Object.keys(meta).length,20);
 for(let coat of ['tortoiseshell','calico','british','sphynx']){
  let b=await readFile(new URL('assets/'+coat+'.png',root));assert.equal(b.subarray(1,4).toString(),'PNG');assert.equal(b.readUInt32BE(16),640);assert.equal(b.readUInt32BE(20),1600)
 }
});
test('manifest icons and offline resources exist',async()=>{
 let m=JSON.parse(await readFile(new URL('manifest.webmanifest',root),'utf8'));assert.equal(m.display,'standalone');
 for(let i of m.icons)await access(new URL(i.src,root));
 let sw=await readFile(new URL('service-worker.js',root),'utf8');
 for(let p of ['src/main.js','src/data.js','src/simulation.js','src/storage.js','src/renderer.js','src/audio.js','assets/animations.json','style.css','index.html']){
  assert.ok(sw.includes(p));await access(new URL(p,root))
 }
});

