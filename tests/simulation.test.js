import test from 'node:test';
import assert from 'node:assert/strict';
import {createCat,validName,advance,act} from '../src/simulation.js';
import {DAY,HOUR,stage,FOOD,COATS} from '../src/data.js';
import {validate,VERSION} from '../src/storage.js';
const T=Date.UTC(2026,0,1);
const cat=()=>createCat('Mochi','Female',T,()=>.1);
test('Unicode names and adoption',()=>{
 for(let n of ['میشا','猫','Mochi','🐈'])assert.equal(validName(n),true);
 for(let n of ['', '  ','a\nb','x'.repeat(21)])assert.equal(validName(n),false);
 assert.throws(()=>createCat('','Male',T));assert.throws(()=>createCat('M','Other',T));
 let c=cat();assert.equal(c.days,0);assert.equal(c.stage,'Newborn');assert.ok(COATS.includes(c.coat));assert.equal(c.born,T);
});
test('aging uses elapsed UTC time and does not process twice',()=>{
 let c=cat();advance(c,T+DAY);assert.equal(c.days,1);let copy=structuredClone(c);
 advance(c,T+DAY);assert.deepEqual(c,copy);advance(c,T+DAY-1000);assert.deepEqual(c,copy);
 assert.equal(stage(30),'Newborn');assert.equal(stage(31),'Kitten');assert.equal(stage(181),'Juvenile');assert.equal(stage(366),'Adult');assert.equal(stage(3650),'Senior');
});
test('food, water, litter, sleep, affection and inventory',()=>{
 let c=cat();c.needs.hunger=30;c.needs.thirst=20;c.water=0;
 assert.equal(act(c,'feed','wet',T+1000).ok,true);assert.equal(c.inventory.wet,FOOD[1].quantity-1);assert.ok(Math.abs(c.needs.thirst-20)<.01);
 assert.equal(act(c,'feed','dry',T+2000).ok,false);
 assert.equal(act(c,'water',null,T+3000).ok,true);assert.equal(c.water,100);
 let before=c.litter;act(c,'use-litter',null,T+4000);assert.ok(c.litter<before);act(c,'litter',null,T+5000);assert.equal(c.litter,100);
 act(c,'sleep',null,T+6000);assert.equal(c.sleeping,true);let energy=c.needs.energy;advance(c,T+HOUR);assert.ok(c.needs.energy>energy);
 act(c,'wake',null,T+HOUR);assert.equal(c.sleeping,false);
 let happy=c.needs.happiness;act(c,'pet',null,T+HOUR);assert.ok(c.needs.happiness>happy);
 assert.equal(act(c,'play','Yarn ball',T+HOUR).ok,true);assert.equal(act(c,'play','Yarn ball',T+HOUR+1).ok,false);
});
test('independent starvation and dehydration can cause permanent death',()=>{
 for(let [need,cause] of [['hunger','Starvation'],['thirst','Dehydration']]){
  let c=cat();c.water=0;c.waterDirty=true;c.needs[need]=0;c.needs.health=20;
  advance(c,T+24*HOUR);assert.ok(c.dead);assert.equal(c.dead.cause,cause);
  let snapshot=structuredClone(c);advance(c,T+48*HOUR);assert.deepEqual(c,snapshot);assert.equal(act(c,'feed','dry',T+48*HOUR).ok,false);
 }
});
test('neglect progresses offline with rescue before death',()=>{
 let c=cat();advance(c,T+48*HOUR);assert.equal(c.dead,null);assert.ok(c.needs.health<100);
 assert.equal(act(c,'feed','dry',T+48*HOUR).ok,true);act(c,'water',null,T+48*HOUR);
 let d=cat();advance(d,T+120*HOUR);assert.ok(d.dead);assert.ok(d.memories.some(m=>m.type==='death'));
});
test('pantry and first memories',()=>{
 let c=cat();assert.equal(act(c,'supplies',null,T).ok,false);
 assert.equal(act(c,'supplies',null,T+DAY).ok,true);
 assert.equal(act(c,'supplies',null,T+DAY+1).ok,false);
 act(c,'feed','dry',T+DAY);assert.ok(c.memories.some(m=>m.type==='first-meal'));
});
test('save validation, migration and damaged data',()=>{
 let d={version:VERSION,active:0,cats:[cat()]};assert.equal(validate(d),d);
 assert.equal(validate({...d,version:1}).version,VERSION);
 for(let change of [x=>x.cats[0].needs.health=NaN,x=>x.cats[0].inventory.dry=-1,x=>x.cats[0].coat='missing',x=>x.active=5,x=>x.cats[0].shots=['bad']]){
  let bad=structuredClone(d);change(bad);assert.throws(()=>validate(bad))
 }
});



test('long-lived care reaches birthday and lifecycle transitions',()=>{
 let c=cat();
 for(let d=1;d<=400;d++){
  let t=T+d*DAY;advance(c,t);assert.equal(c.dead,null);
  act(c,'supplies',null,t);act(c,'water',null,t);act(c,'feed','wet',t);
  act(c,'feed','dry',t+30*60000);
 }
 assert.equal(c.days,400);assert.equal(c.stage,'Adult');
 assert.ok(c.memories.some(m=>m.type==='birthday-1'));
 assert.ok(c.memories.some(m=>m.type==='stage-Adult'));
});
