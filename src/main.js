import {FOOD,TOYS,COAT_NAMES,COATS,HOUR,ageLabel} from './data.js';
import {createCat,validName,advance,act} from './simulation.js';
import {load,save,validate,exportFile,importFile,VERSION} from './storage.js';
import {Bedroom} from './renderer.js';
import {Sound} from './audio.js';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
let journalIndex=0,confirmFrom='',clockHold=false,wallAnchor=Date.now(),monoAnchor=performance.now();
let data=null,modalKind='',selectedFood='dry',selectedToy=TOYS[0],pendingCoat=COATS[Math.floor(Math.random()*4)],gender='Female',saveQueue=Promise.resolve(),blocked=false,toastTimer,confirmAction=null;
let prefs={music:.25,sfx:.45,musicOn:true,effects:true,reduced:false,language:'en',notifications:false};
try{Object.assign(prefs,JSON.parse(localStorage.getItem('pocet-prefs')||'{}'))}catch{}
function prefsSave(){try{localStorage.setItem('pocet-prefs',JSON.stringify(prefs))}catch{}}
const fa={'The bedroom':'اتاق خواب','YOUR LITTLE WORLD':'دنیای کوچک شما','Room live':'اتاق فعال','COMPANION':'همراه','CARE STATUS':'وضعیت مراقبت','Care controls':'مراقبت','INTERACTIONS':'تعاملات','Bed':'تخت','Food':'غذا','Water':'آب','Toilet':'خاک','Play':'بازی','Pet':'نوازش','Journal':'دفتر خاطرات','Settings':'تنظیمات','Save photo':'ذخیره عکس','Health':'سلامت','Happiness':'شادی','Energy':'انرژی','Hunger':'سیری','Thirst':'آب بدن','Hygiene':'بهداشت','Start':'شروع','Adopt kitten':'پذیرش بچه‌گربه','Cat name':'نام گربه','Gender':'جنسیت','Female':'ماده','Male':'نر','Close':'بستن','Feed':'غذا بده','Refill':'پر کردن','Clean':'تمیز کردن','Sleep':'خواب','Wake up':'بیدار شو','Choose a toy':'یک اسباب‌بازی انتخاب کنید','Observe':'مشاهده','Call':'صدا کردن','Pick up':'بغل کردن','Groom':'برس کشیدن','Music':'موسیقی','Sound effects':'جلوه‌های صوتی','Language':'زبان','Fullscreen':'تمام صفحه','Notifications':'اعلان‌ها','Export backup':'خروجی پشتیبان','Import backup':'ورود پشتیبان','Reset game':'بازنشانی','Visual effects':'جلوه‌های تصویری','Reduced motion':'حرکت کمتر','Pantry supplies':'ذخیره غذا','Start adoption':'شروع پذیرش'};
const t=s=>prefs.language==='fa'?(fa[s]||s):s;
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2800)}
const current=()=>data?.cats[data.active];
const room=new Bedroom($('world'));room.cat=current;room.previewCoat=pendingCoat;room.effects=prefs.effects;room.reduced=prefs.reduced;
const sound=new Sound();sound.music=prefs.music;sound.sfx=prefs.sfx;sound.on=prefs.musicOn;
function persist(){
 if(!data||blocked)return Promise.resolve();
 let snapshot=structuredClone(data);$('save-status').textContent='Saving…';
 saveQueue=saveQueue.catch(()=>{}).then(()=>save(snapshot)).then(()=>{$('save-status').textContent='Stored on this device'},e=>{$('save-status').textContent='Save failed — export a backup';toast('Local save failed. Export a backup in Settings.');console.error(e)});
 return saveQueue
}
const stats=[['health','Health','heart','#ee648b'],['happiness','Happiness','happy','#f4be60'],['energy','Energy','energy','#5abcf0'],['hunger','Hunger','food','#e89053'],['thirst','Thirst','water','#61c5e1'],['hygiene','Hygiene','clean','#af89e7']];
function translateStatic(){
 document.documentElement.lang=prefs.language;
 document.querySelectorAll('[data-i18n]').forEach(e=>e.textContent=t(e.dataset.i18n));
}
function hud(){
 let c=current();$('pet-name').textContent=c?.name||'Your kitten';$('pet-age').textContent=c?ageLabel(c.days)+' · '+c.stage:'Day 0 · Newborn';
 $('mood').textContent=!c?'Waiting for adoption':c.dead?'Memorial':c.sleeping?'Sleeping':c.needs.health<40?'Needs care':c.needs.thirst<30?'Thirsty':c.needs.hunger<30?'Hungry':'Feeling cozy';
 $('scene-caption').textContent=!c?'A cozy room awaits':c.dead?'In loving memory of '+c.name:c.needs.health<40?'Health is low. Offer food and water.':c.needs.thirst<30?'Your cat needs water.':c.needs.hunger<30?'Your cat is hungry.':c.sleeping?'Sleeping peacefully':c.name+' is in the bedroom';
 $('stats').innerHTML=stats.map(([k,label,icon,color])=>{let v=c?Math.round(c.needs[k]):0;return '<div class="stat"><div class="stat-line"><img src="./assets/'+icon+'.png" alt=""><span>'+t(label)+'</span><b>'+v+'</b></div><div class="bar" role="progressbar" aria-label="'+label+'" aria-valuenow="'+v+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+v+'%;--color:'+color+'"></i></div></div>'}).join('');
 document.querySelectorAll('[data-panel]').forEach(b=>b.disabled=!c||!!c.dead);
 $('photo').disabled=!c;$('journal').disabled=!c;
}
function show(kind,kicker,html,locked=false){
 modalKind=kind;$('modal-kicker').textContent=kicker;$('modal-content').innerHTML=html;$('close').hidden=locked;
 if(!$('modal').open)$('modal').showModal();
}
function close(){if(['welcome','adopt','recovery'].includes(modalKind)&&!current())return;modalKind='';$('modal').close()}
const title=s=>'<h2 class="modal-title">'+esc(t(s))+'</h2>';
const action=(id,label,primary=false)=>'<button class="action '+(primary?'primary':'')+'" data-act="'+id+'">'+esc(t(label))+'</button>';
const actions=s=>'<div class="modal-actions">'+s+'</div>';
function welcome(){
 show('welcome','WELCOME · ROOM 01',title('PocetPetKitten')+'<p class="muted">A Tiny Life, A Lifetime of Love. Adopt a kitten and care for them as they grow in this little bedroom.</p><canvas class="preview" id="preview" width="160" height="130"></canvas>'+actions(action('start','Start',true)),true);preview()
}
function preview(){
 let canvas=$('preview');if(!canvas)return;
 let draw=()=>{if(!canvas.isConnected)return;if(room.ready){let g=canvas.getContext('2d');g.imageSmoothingEnabled=false;g.fillStyle='#241b48';g.fillRect(0,0,160,130);let frame=Math.floor(performance.now()/160)%8;g.drawImage(room.cats[pendingCoat],frame*80,0,80,80,15,0,130,130)}requestAnimationFrame(draw)};draw()
}
function adopt(){
 show('adopt','ADOPTION',title('Adopt kitten')+'<canvas class="preview" id="preview" width="160" height="130"></canvas><p class="muted">'+esc(COAT_NAMES[pendingCoat])+'</p><form id="adopt-form"><label class="field" for="cat-input">'+t('Cat name')+'</label><input id="cat-input" name="name" maxlength="40" autocomplete="off" required placeholder="1–20 characters"><label class="field" for="gender">'+t('Gender')+'</label><select id="gender"><option value="Female">'+t('Female')+'</option><option value="Male">'+t('Male')+'</option></select><p id="name-error" class="muted" role="alert"></p><button class="action primary" type="submit">'+t('Adopt kitten')+'</button></form>',true);preview();$('cat-input').focus()
}
function create(name,g){
 let first=true;let c=createCat(name,g,Date.now(),()=>{if(first){first=false;return (COATS.indexOf(pendingCoat)+.1)/4}return Math.random()});
 data||={version:VERSION,cats:[],active:0};data.cats.push(c);data.active=data.cats.length-1;blocked=false;room.reset();room.introduce();close();hud();persist();sound.effect('pet');toast('Welcome home, '+c.name+'!')
}
function perform(a,v){
 if(!checkClock())return;let c=current();if(!c)return;
 let r=act(c,a,v);if(r.ok){room.cue(r.pose);sound.effect(a);persist()}toast(r.message);hud();return r.ok
}
function panel(kind){
 let c=current();if(!c)return;if(c.dead&&!['journal','settings','memorial'].includes(kind))return;
 let n=c.needs,body='',label='';room.focus(kind);
 switch(kind){
 case 'bed':label='Bed';body='<p class="muted">'+(c.sleeping?'Your cat is resting.':'Energy · '+Math.round(n.energy)+'%')+'</p>'+actions(action(c.sleeping?'wake':'sleep',c.sleeping?'Wake up':'Sleep',true));break;
 case 'food':label='Food';body='<p class="muted">Hunger · '+Math.round(n.hunger)+'% · Favorite: '+esc(FOOD.find(f=>f.id===c.preferences.food)?.name)+'</p>'+FOOD.map(f=>'<button class="choice '+(selectedFood===f.id?'selected':'')+'" data-select-food="'+f.id+'"><span>'+f.name+'</span><small>'+c.inventory[f.id]+' left · +'+f.hunger+' hunger</small></button>').join('')+actions(action('feed','Feed',true)+action('supplies','Pantry supplies'))+'<p class="muted">Pantry supplies can be collected once every 24 hours.</p>';break;
 case 'water':label='Water';body='<p class="muted">Thirst · '+Math.round(n.thirst)+'%<br>Water bowl · '+Math.round(c.water)+'% · '+(c.waterDirty?'Needs cleaning':'Clean')+'</p>'+actions(action('water','Refill',true)+action('clean-water','Clean')+action('observe','Observe'));break;
 case 'toilet':label='Toilet';body='<p class="muted">Litter cleanliness · '+Math.round(c.litter)+'%<br>Hygiene · '+Math.round(n.hygiene)+'%</p>'+actions(action('litter','Clean',true)+action('use-litter','Let cat use box')+action('groom','Groom'));break;
 case 'play':label='Play';body='<p class="muted">Choose a toy · Favorite: '+esc(c.preferences.toy)+'</p>'+TOYS.map(x=>'<button class="choice '+(x===selectedToy?'selected':'')+'" data-select-toy="'+esc(x)+'"><span>'+esc(x)+'</span><small>'+(x===c.preferences.toy?'Favorite':'')+'</small></button>').join('')+actions(action('play','Play',true));break;
 case 'pet':label='Pet';body='<p class="muted">Spend a quiet moment with '+esc(c.name)+'.</p>'+actions(action('pet','Pet',true)+action('pickup','Pick up')+action('call','Call')+action('observe','Observe')+action('groom','Groom'));break;
 case 'journal':return journal();
 case 'settings':return settings();
 case 'memorial':return memorial()
 }
 show(kind,'CARE · '+label.toUpperCase(),title(label)+body)
}
function journal(index=data?.active){
 if(!data)return;journalIndex=index;let c=data.cats[index];if(!c)return;
 let options=data.cats.map((x,i)=>'<option value="'+i+'" '+(i===journalIndex?'selected':'')+'>'+esc(x.name)+(x.dead?' · Memorial':'')+'</option>').join('');
 let entries=[...c.memories].reverse().map(m=>'<div class="entry"><small>'+esc(new Date(m.at).toLocaleDateString())+'</small>'+esc(m.text)+'</div>').join('');
 let shots=c.shots.map((s,i)=>'<button class="choice" data-shot="'+i+'"><img class="shot" src="'+s+'" alt="Saved bedroom photo"><small>Download photo</small></button>').join('');
 show('journal','LIFE JOURNAL',title('Memory book')+'<label class="field" for="journal-cat">Life history</label><select id="journal-cat">'+options+'</select><div class="journal-list">'+entries+shots+'</div>')
}
function settings(){
 const range=(key,label)=>'<label class="field" for="'+key+'">'+t(label)+'</label><input id="'+key+'" data-pref="'+key+'" type="range" min="0" max="1" step=".05" value="'+prefs[key]+'">';
 const check=(key,label)=>'<label class="choice"><span>'+t(label)+'</span><input type="checkbox" data-pref="'+key+'" '+(prefs[key]?'checked':'')+'></label>';
 show('settings','GAME OPTIONS',title('Settings')+check('musicOn','Music')+range('music','Music')+range('sfx','Sound effects')+check('effects','Visual effects')+check('reduced','Reduced motion')+'<label class="field" for="language">'+t('Language')+'</label><select id="language" data-pref="language"><option value="en" '+(prefs.language==='en'?'selected':'')+'>English</option><option value="fa" '+(prefs.language==='fa'?'selected':'')+'>فارسی</option></select>'+check('notifications','Notifications')+actions((clockHold?action('clock','Accept device clock'): '')+action('fullscreen','Fullscreen')+action('export','Export backup')+action('import','Import backup')+action('reset','Reset game'))+'<p class="muted">Saves stay in this browser. Clearing browser data or uninstalling the app may erase them. Export a backup to keep them.</p><input hidden type="file" id="import-file" accept=".json,application/json">')
}
function memorial(){
 let c=current();if(!c?.dead)return;
 show('memorial','IN LOVING MEMORY',title(c.name)+'<p class="muted">'+ageLabel(c.dead.days)+' · '+esc(c.dead.cause)+'<br>Remembered on '+esc(new Date(c.dead.at).toLocaleDateString())+'.</p>'+actions(action('journal','Journal')+action('new','Adopt kitten',true)))
}
function confirmBox(message,fn){confirmFrom=modalKind;confirmAction=fn;show('confirm','PLEASE CONFIRM',title('Confirm')+'<p class="muted">'+esc(message)+'</p>'+actions('<button class="action danger" data-act="confirm">Confirm</button>'+action('cancel','Close')))}
function downloadPhoto(url){let a=document.createElement('a');a.href=url;a.download='pocet-pet-photo.png';a.click()}
async function handle(id){
 switch(id){
 case 'start':adopt();break;
 case 'feed':case 'play':case 'sleep':case 'wake':case 'water':case 'clean-water':case 'litter':case 'use-litter':case 'pet':case 'pickup':case 'call':case 'observe':case 'groom':case 'supplies':
  if(perform(id,id==='feed'?selectedFood:id==='play'?selectedToy:undefined)){if(id==='sleep'||id==='wake'||['pet','pickup','call','observe','groom','feed','play'].includes(id))close();else panel(modalKind)}break;
 case 'journal':journal();break;
 case 'new':pendingCoat=COATS[Math.floor(Math.random()*4)];room.previewCoat=pendingCoat;adopt();break;
 case 'export':if(data)exportFile(data);else toast('No save to export.');break;
 case 'import':$('import-file').click();break;
 case 'reset':confirmBox('Delete all local lives and memories? Export a backup first if you want to keep them.',async()=>{data=null;blocked=false;await resetStore();room.reset();hud();welcome()});break;
 case 'confirm':{let fn=confirmAction;confirmAction=null;if(fn)await fn();break}
 case 'cancel':if(confirmFrom==='recovery')recovery();else close();break;
 case 'clock':confirmBox('Use the current device time? A large forward change can affect your cat’s needs.',async()=>{wallAnchor=Date.now();monoAnchor=performance.now();clockHold=false;let c=current();if(c&&!c.dead){let delta=Date.now()-c.processed;if(delta<0){for(let k of ["born","processed","saved","sleepUntil","lastFeed","lastPlay","lastSupply","nextLitter"])if(c[k]>0)c[k]+=delta;for(let m of c.memories)m.at+=delta;}advance(c);}await persist();hud();close()});break;
 case 'fullscreen':try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Fullscreen is unavailable in this browser.')}break;
 case 'recover-reset':confirmBox('Replace the damaged local save with a new life?',async()=>{blocked=false;data=null;await resetStore();welcome()});break;
 case 'recover-import':$('import-file').click();break;
 }
}
async function resetStore(){await saveQueue.catch(()=>{});try{const {clear}=await import('./storage.js');await clear()}catch(e){blocked=true;toast('Could not clear local storage.');throw e}}
document.addEventListener('click',async e=>{
 let b=e.target.closest('button');if(!b)return;
 if(b.id==='close'){close();return}
 if(b.id==='journal'){sound.effect();journal();return}
 if(b.id==='settings'){sound.effect();settings();return}
 if(b.id==='photo'){
  let c=current();if(!c)return;let url=$('world').toDataURL('image/png');c.shots.push(url);if(c.shots.length>8)c.shots.shift();persist();downloadPhoto(url);toast('Photo saved to your journal.');return
 }
 if(b.dataset.panel){sound.effect();panel(b.dataset.panel);return}
 if(b.dataset.selectFood){selectedFood=b.dataset.selectFood;panel('food');return}
 if(b.dataset.selectToy){selectedToy=b.dataset.selectToy;panel('play');return}
 if(b.dataset.shot!==undefined){downloadPhoto(data.cats[journalIndex].shots[Number(b.dataset.shot)]);return}
 if(b.dataset.act)try{await handle(b.dataset.act)}catch(err){console.error(err);toast(err.message||'Action failed.')}
});
document.addEventListener('submit',e=>{if(e.target.id!=='adopt-form')return;e.preventDefault();let name=$('cat-input').value;if(!validName(name)){$('name-error').textContent='Enter 1–20 characters without control characters.';return}create(name,$('gender').value)});
document.addEventListener('change',async e=>{
 let el=e.target;
 if(el.id==='journal-cat'){journal(Number(el.value));return}
 if(el.id==='import-file'&&el.files[0]){
  try{let incoming=await importFile(el.files[0]);confirmBox('Replace the current local save with this backup?',async()=>{data=incoming;blocked=false;if(checkClock())advance(current());await persist();room.reset();hud();close();if(current().dead)memorial();toast('Backup restored.')})}catch(err){toast('Import failed: '+err.message)}return
 }
 let k=el.dataset.pref;if(!k)return;
 if(k==='notifications'&&el.checked){
  if(!('Notification' in window)){el.checked=false;toast('Notifications are unavailable.');return}
  let permission=await Notification.requestPermission();if(permission!=='granted'){el.checked=false;toast('Notification permission was not granted.');return}
 }
 prefs[k]=el.type==='checkbox'?el.checked:el.type==='range'?Number(el.value):el.value;
 sound.music=prefs.music;sound.sfx=prefs.sfx;sound.on=prefs.musicOn;if(sound.on){sound.unlock();sound.schedule()}else sound.stop();
 room.effects=prefs.effects;room.reduced=prefs.reduced;prefsSave();translateStatic()
});
document.addEventListener('input',e=>{let k=e.target.dataset.pref;if(e.target.type==='range'&&k){prefs[k]=Number(e.target.value);sound.music=prefs.music;sound.sfx=prefs.sfx;prefsSave()}});
$('modal').addEventListener('cancel',e=>{if(['welcome','adopt','recovery'].includes(modalKind)){e.preventDefault()}else modalKind=''});
$('world').addEventListener('click',e=>{if($('modal').open||!current())return;let p=room.hit(e);if(p)panel(p)});
$('world').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();panel('pet')}});
document.addEventListener('pointerdown',()=>{if(sound.on)sound.unlock()},{passive:true});
document.addEventListener('keydown',()=>{if(sound.on)sound.unlock()},{once:true});
function recovery(message='Both local saves are damaged. Import a backup or reset local data.'){
 show('recovery','LOCAL SAVE',title('Save recovery')+'<p class="muted">'+esc(message)+'</p>'+actions(action('recover-import','Import backup')+action('recover-reset','Reset game'))+'<input hidden type="file" id="import-file" accept=".json,application/json">',true)
}
function checkClock(){
 let now=Date.now(),drift=(now-wallAnchor)-(performance.now()-monoAnchor),c=current();
 if(Math.abs(drift)>300000||(c&&c.processed>now+300000)){
  if(!clockHold){clockHold=true;toast('Device clock changed. Check Settings before continuing.')}return false
 }
 return !clockHold
}
async function warnings(c){
 if(!prefs.notifications||!('Notification' in window)||Notification.permission!=='granted'||c.dead)return;
 let events=[['hunger',c.needs.hunger<25,'Your kitten is hungry.'],['thirst',c.needs.thirst<25,'Your kitten needs water.'],['health',c.needs.health<40,'Your kitten needs health care.']];
 for(let m of c.memories.filter(m=>(m.type.startsWith('birthday-')||m.type.startsWith('stage-'))&&Date.now()-m.at<86400000)){
  let flag='event-'+m.type;if(!c.notifications.includes(flag)){c.notifications.push(flag);try{let reg=await navigator.serviceWorker?.getRegistration();if(reg)await reg.showNotification('PocetPetKitten',{body:m.text,icon:'./assets/icon-192.png',tag:flag});else new Notification('PocetPetKitten',{body:m.text,tag:flag})}catch{}}
 }
 for(let [key,on,message] of events){let flag='warn-'+key;if(on&&!c.notifications.includes(flag)){
  c.notifications.push(flag);try{let reg=await navigator.serviceWorker?.getRegistration();if(reg)await reg.showNotification('PocetPetKitten',{body:message,icon:'./assets/icon-192.png',tag:flag});else new Notification('PocetPetKitten',{body:message,tag:flag})}catch{}
 }else if(!on)c.notifications=c.notifications.filter(x=>x!==flag)}
}
let lastDead=false;
async function tick(){
 let c=current();if(!c||!checkClock())return;let priorStage=c.stage;advance(c);if(c.stage!==priorStage&&!c.dead){room.cue('age');toast('A new life stage: '+c.stage+'.')}hud();if(!lastDead&&c.dead){lastDead=true;memorial()}else if(!c.dead)lastDead=false;
 await warnings(c);persist()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){sound.stop();if(current()&&checkClock()){advance(current());persist()}}else{if(sound.on)sound.schedule();tick()}});
window.addEventListener('pagehide',()=>{if(current()&&checkClock()){advance(current());persist()}});
async function boot(){
 translateStatic();hud();room.init().catch(e=>{console.error(e);toast('Artwork could not load. Reload the page.')});
 if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./service-worker.js').catch(e=>console.warn('Offline registration failed',e));
 try{data=await load();if(data){if(checkClock())advance(current());lastDead=!!current().dead;hud();persist();if(current().dead)memorial();else warnings(current())}else welcome()}
 catch(e){blocked=true;recovery(e.message)}
 setInterval(()=>{if(!document.hidden)tick()},30000)
}
boot();






