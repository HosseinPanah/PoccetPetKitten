import {DAY,HOUR,COATS,FOOD,TOYS,BALANCE as B,clamp,stage} from './data.js';
export function validName(s){return typeof s==='string' && Array.from(s.trim()).length>=1 && Array.from(s.trim()).length<=20 && !/[\u0000-\u001f\u007f-\u009f]/u.test(s)}
export function remember(c,type,text,at,unique=false){if(unique&&c.memories.some(m=>m.type===type))return;c.memories.push({type,text,at});}
export function createCat(name,gender,now=Date.now(),random=Math.random){
 if(!validName(name)||!['Male','Female'].includes(gender))throw Error('Enter a valid name and gender.');
 const coat=COATS[Math.min(3,Math.floor(random()*4))];
 const c={id:globalThis.crypto?.randomUUID?.()||String(now)+'-'+random(),name:name.trim(),gender,coat,born:now,processed:now,saved:now,days:0,stage:'Newborn',needs:{health:100,hunger:100,thirst:100,happiness:85,energy:85,hygiene:95},inventory:Object.fromEntries(FOOD.map(f=>[f.id,f.quantity])),water:100,waterDirty:false,litter:95,dead:null,memories:[],preferences:{food:FOOD[Math.floor(random()*4)].id,toy:TOYS[Math.floor(random()*5)],plays:{}},temperament:['playful','curious','quiet'][Math.floor(random()*3)],lastFeed:0,lastPlay:0,sleeping:false,sleepUntil:0,notifications:[],shots:[]};
 remember(c,'adoption','Came home to the bedroom.',now);return c
}
export function advance(c,now=Date.now()){
 if(c.dead||!Number.isFinite(now)||now<=c.processed)return c;
 let t=c.processed;
 while(t<now&&!c.dead){
  let end=Math.min(now,t+B.step),h=(end-t)/HOUR,n=c.needs;
  if(c.sleeping&&t>=c.sleepUntil)c.sleeping=false;
  if(!c.sleeping&&n.energy<18){c.sleeping=true;c.sleepUntil=t+4*HOUR;}
  const sleeping=c.sleeping&&t<c.sleepUntil;
  n.hunger=clamp(n.hunger-B.hunger*h);
  n.thirst=clamp(n.thirst-B.thirst*h);
  n.energy=clamp(n.energy+(sleeping?9:-B.energy)*h);
  n.happiness=clamp(n.happiness-B.happiness*h);
  n.hygiene=clamp(n.hygiene-B.hygiene*h-(c.litter<30?.7*h:0));
  c.litter=clamp(c.litter-B.litterDirt*h);
  if(!c.nextLitter)c.nextLitter=c.born+8*HOUR;
  if(t>=c.nextLitter){if(c.litter>=15){c.litter=clamp(c.litter-12);n.hygiene=clamp(n.hygiene-3)}c.nextLitter=t+8*HOUR;}
  if(n.thirst<43&&c.water>=25&&!c.waterDirty){c.water-=25;n.thirst=clamp(n.thirst+24);if(c.water<25)c.waterDirty=true}
  const hungerDanger=n.hunger<B.critical, thirstDanger=n.thirst<B.critical;
  if(hungerDanger||thirstDanger){
   let loss=(hungerDanger?B.healthLoss*(1-n.hunger/B.critical*.5):0)+(thirstDanger?B.healthLoss*(1-n.thirst/B.critical*.5):0);
   if(hungerDanger&&thirstDanger)loss*=1.25;
   n.health=clamp(n.health-loss*h)
  }else if(n.hunger>45&&n.thirst>45&&n.hygiene>40)n.health=clamp(n.health+B.healthRecovery*h);
  t=end;
  if(n.health<=0){
   c.dead={at:t,days:Math.max(0,Math.floor((t-c.born)/DAY)),cause:hungerDanger&&thirstDanger?'Starvation and dehydration':thirstDanger?'Dehydration':'Starvation'};
   remember(c,'death','A lifetime of memories. '+c.dead.cause+'.',t,true);break
  }
  let days=Math.max(0,Math.floor((t-c.born)/DAY)),next=stage(days);
  if(days>=365)for(let y=Math.max(1,Math.floor(c.days/365)+1);y<=Math.floor(days/365);y++)remember(c,'birthday-'+y,'Celebrated year '+y+'.',c.born+y*365*DAY,true);
  if(next!==c.stage){remember(c,'stage-'+next,'Entered the '+next.toLowerCase()+' stage.',t,true);c.stage=next}
  c.days=days;
 }
 c.processed=t;c.saved=now;if(c.dead){c.days=c.dead.days;c.stage=stage(c.days)}
 if(c.sleeping&&now>=c.sleepUntil)c.sleeping=false;
 return c
}
export function act(c,action,value,now=Date.now()){
 advance(c,now);if(c.dead)return {ok:false,message:'This life is preserved in the memorial.'};
 const n=c.needs;let message='',ok=true,pose='idle';
 const first=(type,text)=>remember(c,type,text,now,true);
 switch(action){
 case 'feed':{
  let f=FOOD.find(x=>x.id===value);if(!f||c.inventory[value]<f.portion)return {ok:false,message:'That food is out of stock.'};
  if(now-c.lastFeed<f.cooldown*60000)return {ok:false,message:'Let your cat digest before the next meal.'};
  c.inventory[value]-=f.portion;n.hunger=clamp(n.hunger+f.hunger);n.happiness=clamp(n.happiness+f.happy+(c.preferences.food===value?3:0));n.energy=clamp(n.energy+f.energy);c.lastFeed=now;
  c.preferences.meals||={};c.preferences.meals[value]=(c.preferences.meals[value]||0)+1;if(c.preferences.meals[value]>=3&&c.preferences.food!==value){c.preferences.food=value;first('favorite-food','Developed a taste for '+f.name.toLowerCase()+'.')} 
  first('first-meal','Enjoyed a first meal of '+f.name.toLowerCase()+'.');remember(c,'meal','Ate '+f.name.toLowerCase()+'.',now);pose='eat';message='A lovely meal.';break
 }
 case 'supplies':if(now-(c.lastSupply||c.born)<24*HOUR)return {ok:false,message:'Pantry restocks every 24 hours.'};for(let f of FOOD)c.inventory[f.id]=Math.min(9999,c.inventory[f.id]+f.quantity);c.lastSupply=now;message='Daily pantry supplies collected.';break;
 case 'water':c.water=100;c.waterDirty=false;message='Fresh water is ready.';pose='drink';break;
 case 'clean-water':c.waterDirty=false;message='The water bowl is clean.';break;
 case 'litter':c.litter=100;n.hygiene=clamp(n.hygiene+18);message='The litter box is fresh.';pose='groom';break;
 case 'use-litter':if(c.litter<15)return {ok:false,message:'Clean the litter box first.'};c.litter=clamp(c.litter-16);n.hygiene=clamp(n.hygiene-4);message='Litter box used.';pose='sit';break;
 case 'pet':n.happiness=clamp(n.happiness+4);message='Purr…';pose='purr';break;
 case 'call':message=c.name+' is coming closer.';pose='seek';break;
 case 'pickup':if(n.energy<12)return {ok:false,message:'Your cat needs a rest.'};n.happiness=clamp(n.happiness+3);message='A cozy cuddle.';pose='happy';break;
 case 'play':if(!TOYS.includes(value))return {ok:false,message:'Choose a toy.'};if(n.energy<12)return {ok:false,message:'Too tired to play. Try a nap.'};if(now-c.lastPlay<60000)return {ok:false,message:'A little rest between games.'};
  n.happiness=clamp(n.happiness+9);n.energy=clamp(n.energy-7);c.lastPlay=now;c.preferences.plays[value]=(c.preferences.plays[value]||0)+1;
  {let fav=Object.entries(c.preferences.plays).sort((a,b)=>b[1]-a[1])[0];if(fav[1]>=3&&c.preferences.toy!==fav[0]){c.preferences.toy=fav[0];first('favorite-toy','Discovered a favorite toy: '+fav[0]+'.')}}
  first('first-play','Played with '+value.toLowerCase()+'.');message='Playtime!';pose='play';break;
 case 'sleep':c.sleeping=true;c.sleepUntil=now+4*HOUR;first('first-sleep','Settled in for a first nap.');message='Sweet dreams.';pose='sleep';break;
 case 'wake':c.sleeping=false;c.sleepUntil=0;message='Good morning!';pose='wake';break;
 case 'groom':n.hygiene=clamp(n.hygiene+12);n.happiness=clamp(n.happiness+2);message='All brushed and cozy.';pose='groom';break;
 case 'observe':message=c.name+' is '+(c.sleeping?'sleeping':n.health<40?'feeling unwell':n.hunger<35?'looking hungry':n.thirst<35?'looking thirsty':'enjoying the room')+'.';pose='blink';break;
 default:ok=false;message='Unknown action.'
 }
 c.saved=now;return {ok,message,pose}
}



