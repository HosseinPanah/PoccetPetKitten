import {COATS} from './data.js';
const images=new Map();
function image(path){if(!images.has(path))images.set(path,new Promise((resolve,reject)=>{let i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('Could not load '+path));i.src='./assets/'+path+'.png'}));return images.get(path)}
export class Bedroom{
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});this.x=240;this.y=220;this.targetX=240;this.targetY=220;this.pose='idle';this.until=0;this.next=0;this.last=0;this.effects=true;this.reduced=false;this.flip=false;this.ready=false}
 async init(){let [room,...cats]=await Promise.all([image('bedroom'),...COATS.map(image)]);this.room=room;this.cats=Object.fromEntries(COATS.map((c,i)=>[c,cats[i]]));this.meta=await (await fetch('./assets/animations.json')).json();this.map=await (await fetch('./assets/room-tilemap.json')).json();this.backdrop=document.createElement('canvas');this.backdrop.width=480;this.backdrop.height=270;let b=this.backdrop.getContext('2d');b.imageSmoothingEnabled=false;let m=this.map;for(let y=0;y<m.rows;y++)for(let x=0;x<m.columns;x++){let id=m.tiles[y][x];b.drawImage(this.room,(id%m.columns)*m.tileWidth,Math.floor(id/m.columns)*m.tileHeight,m.tileWidth,m.tileHeight,x*m.tileWidth,y*m.tileHeight,m.tileWidth,m.tileHeight)}this.ready=true;requestAnimationFrame(t=>this.frame(t))}
 cue(pose,now=performance.now()){let places={eat:[52,204],drink:[88,211],sleep:[74,157],play:[348,238],groom:[240,220],seek:[240,220],wake:[120,200]};let p=places[pose];if(p){this.targetX=p[0];this.targetY=p[1]}this.forced=pose;this.forceUntil=now+(['sleep'].includes(pose)?120000:5500);this.next=now+6500}
 introduce(){this.x=12;this.y=220;this.targetX=240;this.targetY=220;this.introUntil=performance.now()+4000;this.next=this.introUntil+5000;this.pose='wake'}
 focus(kind){let p={bed:[74,157],food:[52,204],water:[88,211],toilet:[420,223],play:[348,238],pet:[240,220]}[kind];if(!p)return;this.targetX=p[0];this.targetY=p[1];this.forced='seek';this.forceUntil=performance.now()+12000;this.next=this.forceUntil+2000}
 reset(){this.x=240;this.y=220;this.targetX=240;this.targetY=220;this.forced=null;this.next=0}
 decide(now,c){
  if(c?.sleeping){this.targetX=74;this.targetY=157;this.pose='sleep';return}
  if(this.forced&&now<this.forceUntil){this.pose=this.forced;return}
  this.forced=null;
  if(now>=this.next){
   let n=c?.needs||{},choices=[['idle',240,220],['sit',205,214],['groom',265,223],['toy',350,237],['rest',120,203],['blink',225,218]];
   if(c?.temperament==='playful')choices.push(['toy',350,237],['play',350,237]);if(c?.temperament==='quiet'||c?.stage==='Senior')choices.push(['rest',74,157],['sit',205,214]);
   let q=n.thirst<43?['drink',88,211]:n.hunger<40?['seek',52,204]:n.energy<25?['rest',74,157]:choices[Math.floor(Math.random()*choices.length)];
   [this.pose,this.targetX,this.targetY]=q;this.next=now+7000+Math.random()*11000
  }
 }
 frame(t){
  if(!this.ready)return;
  let dt=Math.min(.05,Math.max(0,(t-this.last)/1000));this.last=t;
  if(!document.hidden){
   let c=this.cat?.();this.decide(t,c);
   let dx=this.targetX-this.x,dy=this.targetY-this.y,d=Math.hypot(dx,dy),moving=d>1;
   if(moving){this.flip=dx>0;let step=Math.min(d,dt*(t<this.introUntil?95:c?.stage==='Senior'?13:25));this.x+=dx/d*step;this.y+=dy/d*step}
   let pose=moving?'walk':this.pose;
   if(c?.dead)pose='rest';else if(c?.needs.health<35&&!moving)pose='sick';else if(c?.needs.happiness<25&&!moving&&pose==='idle')pose='sad';
   const g=this.ctx;g.imageSmoothingEnabled=false;g.drawImage(this.backdrop,0,0);
   if(c){let ellipse=(cx,cy,rx,ry,color)=>{g.fillStyle=color;for(let yy=-ry;yy<=ry;yy++)for(let xx=-rx;xx<=rx;xx++)if((xx/rx)**2+(yy/ry)**2<=1)g.fillRect(cx+xx,cy+yy,1,1)};
    if(c.waterDirty||c.water<100){ellipse(88,211,10,2,c.waterDirty?'#665579':'#283752');if(!c.waterDirty&&c.water>0)ellipse(88,211,Math.max(1,Math.round(c.water/12)),1,'#64b6d2')}
    for(let i=0;i<Math.floor((100-c.litter)/5);i++){g.fillStyle=i%2?'#886078':'#a27583';g.fillRect(400+(i*13)%40,209+(i*7)%7,2,1)}
   }
   let hour=new Date().getHours(),day=hour>=7&&hour<19;
   if(day&&this.effects){g.fillStyle='rgba(232,155,100,.10)';g.fillRect(0,0,480,270)}
   let coat=c?.coat||this.previewCoat||'tortoiseshell',sheet=this.cats[coat],m=this.meta[pose]||this.meta.idle;
   let f=this.reduced?0:Math.floor(t/m.frameDuration)%m.frameCount;
   let scale=c?.stage==='Adult'?2.4:c?.stage==='Senior'?2.2:c?.stage==='Newborn'?2.1:2.25;
   let w=Math.round(80*scale),x=Math.round(this.x-w/2),y=Math.round(this.y-70*scale);
   g.save();if(this.flip){g.translate(x+w,0);g.scale(-1,1);g.drawImage(sheet,f*80,m.row*80,80,80,0,y,w,w)}else g.drawImage(sheet,f*80,m.row*80,80,80,x,y,w,w);g.restore();
   if(this.effects&&!this.reduced){
    for(let i=0;i<24;i++){let x=Math.floor((i*71+t*.004*(1+i%3))%480),y=Math.floor((i*43+Math.sin(t/1800+i)*9)%180);g.fillStyle=i%3?'#e1b59388':'#d9b8ff99';g.fillRect(x,y,1,1)}
    if(new Date().getUTCDate()%3===0){g.fillStyle='#98b8ed66';for(let i=0;i<32;i++){let x=146+(i*19+Math.floor(t/65))%155,y=22+(i*13+Math.floor(t/34))%96;g.fillRect(x,y,1,3)}}
    if(new Date().getUTCDate()%4===0){g.fillStyle='#a7c7ff77';for(let i=0;i<28;i++){let x=(i*17+Math.floor(t/95))%155,y=(i*13+Math.floor(t/36))%96;g.fillRect(146+x,22+y,1,3)}}
   }
   if(!moving&&['sleep','purr','happy','play','meow','age'].includes(pose)){
    g.font='bold 8px monospace';g.fillStyle='#ffe2a8';g.fillText(pose==='sleep'?'z Z':pose==='purr'?'♥':pose==='meow'?'♪':'✦',Math.round(this.x+28),Math.round(this.y-98))
   }
  }
  requestAnimationFrame(n=>this.frame(n))
 }
 hit(event){let b=this.canvas.getBoundingClientRect(),x=(event.clientX-b.left)*480/b.width,y=(event.clientY-b.top)*270/b.height;
  if(Math.abs(x-this.x)<55&&y>this.y-120&&y<this.y+7)return 'pet';
  if(y>186&&x<70)return 'food';if(y>190&&x<110)return 'water';if(y>190&&x>385)return 'toilet';if(y>218&&x>325&&x<390)return 'play';if(x<125&&y>95&&y<175)return 'bed';return null
 }
}






