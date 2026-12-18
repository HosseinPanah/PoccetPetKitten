import {COATS,FOOD,TOYS} from './data.js';
import {validName} from './simulation.js';
export const VERSION=2;
export function validate(data){
 if(data?.version===1&&Array.isArray(data.cats)){data={...data,version:2,cats:data.cats.map(c=>({...c,lastSupply:c.lastSupply||0}))}}
 if(!data||data.version!==VERSION||!Array.isArray(data.cats)||!data.cats.length||!Number.isInteger(data.active)||!data.cats[data.active])throw Error('Invalid save format or version.');
 for(const c of data.cats){
  if(!c||!validName(c.name)||!['Male','Female'].includes(c.gender)||!COATS.includes(c.coat)||!Number.isFinite(c.born)||!Number.isFinite(c.processed)||c.born<0||c.processed<c.born||!c.needs||!Array.isArray(c.memories)||!c.preferences||!Array.isArray(c.shots)||!Array.isArray(c.notifications))throw Error('Invalid cat data.');
  for(let k of ['health','hunger','thirst','happiness','energy','hygiene'])if(!Number.isFinite(c.needs[k])||c.needs[k]<0||c.needs[k]>100)throw Error('Invalid needs.');
  for(let f of FOOD)if(!Number.isInteger(c.inventory?.[f.id])||c.inventory[f.id]<0||c.inventory[f.id]>9999)throw Error('Invalid inventory.');
  if(!Number.isFinite(c.water)||c.water<0||c.water>100||!Number.isFinite(c.litter)||c.litter<0||c.litter>100||!TOYS.includes(c.preferences.toy)||!FOOD.some(f=>f.id===c.preferences.food)||!c.preferences.plays||!Number.isFinite(c.lastFeed)||!Number.isFinite(c.lastPlay)||!Number.isFinite(c.sleepUntil)||!Number.isInteger(c.days)||typeof c.stage!=='string')throw Error('Invalid care data.');
  if(c.dead&&(!Number.isFinite(c.dead.at)||!Number.isInteger(c.dead.days)||typeof c.dead.cause!=='string'))throw Error('Invalid memorial.');
  if(c.memories.some(m=>!m||typeof m.text!=='string'||typeof m.type!=='string'||!Number.isFinite(m.at)))throw Error('Invalid journal.');
  if(c.shots.some(s=>typeof s!=='string'||!s.startsWith('data:image/png;base64,')||s.length>3000000))throw Error('Invalid photo.');
 }
 return data
}
let db;
function open(){return db||=new Promise((resolve,reject)=>{let r=indexedDB.open('pocet-pet-kitten',1);r.onupgradeneeded=()=>r.result.createObjectStore('saves');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
export async function load(){
 let d=await open();
 return new Promise((resolve,reject)=>{let t=d.transaction('saves','readonly'),s=t.objectStore('saves'),a=s.get('current'),b=s.get('previous');t.oncomplete=()=>{if(!a.result&&!b.result)return resolve(null);try{resolve(validate(a.result))}catch{try{resolve(validate(b.result))}catch{reject(Error('Both local saves are damaged. Import a backup to recover.'))}}};t.onerror=()=>reject(t.error)})
}
export async function save(data){
 validate(data);let d=await open();
 return new Promise((resolve,reject)=>{let t=d.transaction('saves','readwrite'),s=t.objectStore('saves'),r=s.get('current');r.onsuccess=()=>{try{validate(r.result);s.put(r.result,'previous')}catch{}s.put(data,'current')};t.oncomplete=()=>resolve();t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error)})
}
export function exportFile(data){validate(data);let url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));let a=document.createElement('a');a.href=url;a.download='pocket-pet-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
export async function importFile(file){if(file.size>30000000)throw Error('Backup is too large.');return validate(JSON.parse(await file.text()))}


export async function clear(){
 let d=await open();
 return new Promise((resolve,reject)=>{let t=d.transaction('saves','readwrite');t.objectStore('saves').clear();t.oncomplete=()=>resolve();t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error)})
}

