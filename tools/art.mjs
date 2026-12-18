import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
const W=480,H=270;
const rgb=c=>typeof c==='number'?c:parseInt(c.replace('#',''),16);
const mix=(a,b,t)=>{a=rgb(a);b=rgb(b);return ((Math.round((a>>16)*(1-t)+(b>>16)*t)<<16)|(Math.round(((a>>8)&255)*(1-t)+((b>>8)&255)*t)<<8)|Math.round((a&255)*(1-t)+(b&255)*t))};
const rand=(x,y,s=0)=>{let n=Math.imul(x+137*s,374761393)+Math.imul(y+71*s,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296};
class Raster {
 constructor(w,h){this.w=w;this.h=h;this.p=new Uint32Array(w*h)}
 dot(x,y,c){x=Math.round(x);y=Math.round(y);if(x>=0&&y>=0&&x<this.w&&y<this.h)this.p[y*this.w+x]=0xff000000|rgb(c)}
 rect(x,y,w,h,c){for(let j=Math.max(0,Math.floor(y));j<Math.min(this.h,Math.ceil(y+h));j++)for(let i=Math.max(0,Math.floor(x));i<Math.min(this.w,Math.ceil(x+w));i++)this.dot(i,j,c)}
 ell(x,y,rx,ry,c){for(let j=Math.floor(y-ry);j<=y+ry;j++)for(let i=Math.floor(x-rx);i<=x+rx;i++)if(((i-x)/rx)**2+((j-y)/ry)**2<=1)this.dot(i,j,c)}
 line(x,y,X,Y,c){let n=Math.max(Math.abs(X-x),Math.abs(Y-y),1);for(let i=0;i<=n;i++)this.dot(x+(X-x)*i/n,y+(Y-y)*i/n,c)}
 poly(p,c){let min=Math.min(...p.map(v=>v[1])),max=Math.max(...p.map(v=>v[1]));for(let y=Math.floor(min);y<=max;y++){let a=[];for(let i=0;i<p.length;i++){let [x1,y1]=p[i],[x2,y2]=p[(i+1)%p.length];if((y1<=y&&y2>y)||(y2<=y&&y1>y))a.push(x1+(y-y1)*(x2-x1)/(y2-y1))}a.sort((x,y)=>x-y);for(let i=0;i+1<a.length;i+=2)this.rect(Math.ceil(a[i]),y,Math.floor(a[i+1])-Math.ceil(a[i])+1,1,c)}}
 shade(x,y,rx,ry,base,light,dark,seed=0){for(let j=Math.floor(y-ry);j<=y+ry;j++)for(let i=Math.floor(x-rx);i<=x+rx;i++){let d=((i-x)/rx)**2+((j-y)/ry)**2;if(d<=1){let t=Math.max(0,Math.min(1,.55-(j-y)/ry*.31-(i-x)/rx*.19+(rand(i,j,seed)-.5)*.12));this.dot(i,j,d>.90?dark:mix(dark, t>.65?light:base, t>.65?Math.min(1,(t-.4)*1.7):Math.min(1,t*1.65)))}}}
}
const ink='#100e29';
function scene(){
 let r=new Raster(W,H);
 // LAYER EXPORT: save independently reusable transparent scene elements.
 let previous=new Uint32Array(W*H),layers={};
 function capture(name){
  let x0=W,y0=H,x1=0,y1=0,changed=[];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){let i=y*W+x;if(r.p[i]!==previous[i]){changed.push([x,y,r.p[i]]);x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}}
  if(changed.length){let part=new Raster(x1-x0+1,y1-y0+1);for(let [x,y,c] of changed)part.p[(y-y0)*part.w+x-x0]=c;
   mkdirSync('assets/objects',{recursive:true});png(part,'assets/objects/'+name+'.png');layers[name]={x:x0,y:y0,width:part.w,height:part.h,file:'objects/'+name+'.png'};}
  previous.set(r.p)
 }
 for(let y=0;y<180;y++)for(let x=0;x<W;x++){
  let t=Math.max(0,1-Math.hypot((x-338)*.72,y-98)/210);
  let c=mix('#171541','#69469a',t*.70+(y%24===0?.12:0));
  if((x%24===12&&y%24===12)||(x%24===0&&y%24===0))c=mix(c,'#a275b1',.26);
  if(rand(x,y)<.045)c=mix(c,'#8a62a5',.13);
  r.dot(x,y,c)
 }
 for(let x=0;x<W;x+=80){r.rect(x,0,2,171,'#201744');r.rect(x+2,0,1,171,'#473061')}
 r.rect(0,0,W,5,'#17132f');r.rect(0,5,W,2,'#614786');
 // window and inset night city
 r.rect(135,12,177,116,ink);r.rect(138,15,171,110,'#624786');r.rect(141,18,165,104,'#211d4d');
 for(let y=21;y<119;y++)for(let x=145;x<302;x++){
  let t=(y-21)/100;let c=mix('#101846','#535cb0',t*.90);
  if(rand(x,y,3)>.992)c='#a9b5ed';r.dot(x,y,c)
 }
 r.shade(268,42,15,15,'#edc79d','#fff0bc','#9c76a1',4);
 for(let k=0;k<12;k++)r.ell(258+rand(k,2)*19,32+rand(k,3)*18,1+rand(k,4)*2,1,'#c8a9ab');
 for(let x=145;x<301;){let w=10+Math.floor(rand(x,6)*15),y=70+Math.floor(rand(x,7)*26);
  r.rect(x,y,w,119-y,'#24244e');r.rect(x,y,2,119-y,'#393160');r.rect(x+3,y-2,w-5,2,'#34305c');
  for(let yy=y+5;yy<117;yy+=6)for(let xx=x+4;xx<x+w-2;xx+=5)if(rand(xx,yy)>.45)r.rect(xx,yy,2,2,rand(xx,yy,1)>.4?'#dca876':'#7774ac');
  x+=w+2
 }
 r.rect(220,19,4,103,'#30244f');r.rect(221,19,1,102,'#79619a');r.rect(144,80,158,3,'#30244f');r.rect(144,80,158,1,'#695791');
 r.rect(136,122,177,4,'#352353');r.rect(134,126,180,3,'#9166a4');r.rect(136,129,176,3,ink);
 // curtains
 for(let side of [0,1]){let x=side?301:130;
  r.poly([[x,10],[x+13,10],[x+10,65],[x+4,89],[x+13,131],[x-3,131]],'#392564');
  for(let k=0;k<5;k++)r.line(x+k*2,12,x-2+k*2,128,k%2?'#53367d':'#291d50');
  r.rect(x-1,86,10,3,'#d39b66')
 }
 // wall art
 for(let x of [19,58,344,380]){
  r.rect(x,26,27,34,ink);r.rect(x+2,28,23,30,'#a87573');r.rect(x+4,30,19,26,'#30234f');
  r.ell(x+13,44,5,4,'#6b4c91');for(let k=0;k<4;k++)r.ell(x+8+k*3,39-Math.sin(k/3*Math.PI)*2,1.5,2,'#8565a1')
 }
 // baseboard and floor
 r.rect(0,155,W,3,'#94607d');r.rect(0,158,W,5,'#332046');r.rect(0,163,W,3,ink);
 // Perspective floorboards with converging seams and warm grain.
 for(let y=166;y<H;y++)for(let x=0;x<W;x++){
  let depth=1+(y-166)/68,u=(x-240)/depth+240,board=Math.floor(u/23),edge=((u%23)+23)%23;
  let joint=((y-166+((board%4+4)%4)*19)%70),v=rand(board,Math.floor((y-166+((board%4+4)%4)*19)/70),4);
  let c=mix('#392041','#a35c69',.22+v*.30+(y-166)/104*.12);
  if(edge<.75||joint<1)c='#35203d';
  else if(edge<1.6||joint<2)c=mix(c,'#e4a178',.35);
  else if(rand(Math.floor(u*1.5),Math.floor(y/5),4)>.86)c=mix(c,'#d68b75',.20);
  if(Math.abs(x-355)<35+(y-166)*.25)c=mix(c,'#e5a56d',.08);
  r.dot(x,y,c)
 }
 capture("room-shell");
 // bed left
 r.rect(12,101,103,63,ink);r.rect(15,104,97,54,'#543451');
 for(let x=20;x<110;x+=14){r.rect(x,107,9,38,'#70415e');r.rect(x+1,108,2,34,'#99617b')}
 r.rect(10,101,107,5,'#a46b7d');r.rect(13,99,101,2,'#d29491');
 r.poly([[15,143],[103,139],[136,157],[42,174],[11,160]],ink);
 r.poly([[16,143],[102,141],[131,156],[41,168],[14,157]],'#9a75b2');
 for(let y=146;y<164;y+=4)for(let x=20;x<114;x+=8)if(rand(x,y)>.4)r.rect(x,y,3,1,'#bb95c7');
 r.shade(38,143,20,7,'#ad87c4','#e2b9d8','#5e457e');
 r.rect(18,165,5,12,'#4e304a');r.rect(111,162,5,10,'#4e304a');
 capture("bed");
 // nightstand and lamp
 r.rect(333,135,44,35,ink);r.rect(336,139,38,28,'#69405a');r.rect(339,143,32,10,'#86566b');r.rect(339,156,32,8,'#76455e');
 r.ell(355,148,3,2,'#e5a56e');r.ell(355,160,3,2,'#e5a56e');r.rect(331,133,48,5,'#a36979');
 r.ell(354,131,12,3,ink);r.ell(354,129,9,3,'#c48153');r.rect(352,111,4,17,'#bd7950');
 r.poly([[344,97],[365,97],[370,114],[339,114]],'#9b4f48');r.poly([[346,98],[363,98],[367,111],[342,111]],'#efac62');
 r.rect(347,100,14,9,'#ffd688');r.rect(350,100,3,10,'#ffe9a7');r.rect(339,112,32,3,'#ffb96a');
 capture("nightstand-lamp");
 // shelves and plants right
 r.rect(396,91,67,4,'#94596b');r.rect(400,95,3,6,'#50334b');r.rect(455,95,3,6,'#50334b');
 for(let k=0;k<3;k++){let x=411+k*18;r.rect(x-5,80,10,10,'#a45e63');r.rect(x-6,79,12,3,'#d08776');
  for(let j=0;j<7;j++){let dx=(rand(j,k,2)-.5)*17,dy=rand(j,k,3)*14;r.line(x,80,x+dx,75-dy,'#417475');r.ell(x+dx,75-dy,3,2,'#518679');r.dot(x+dx-1,74-dy,'#85a589')}
 }
 capture("shelves-plants");
 // rug in perspective
 r.poly([[128,184],[335,180],[386,232],[87,238]],'#241a3e');
 r.poly([[132,185],[333,183],[378,228],[94,234]],'#604986');
 r.poly([[137,189],[330,187],[366,224],[105,229]],'#453772');
 for(let y=192;y<224;y+=6)for(let x=140-(y-192)*.9;x<328+(y-192)*.9;x+=12){r.line(x,y,x+3,y+2,'#73599a');r.line(x+3,y+2,x+6,y,'#73599a')}
 capture("rug");
 // scratching post
 r.ell(423,181,25,6,ink);r.ell(423,178,23,5,'#80567b');r.rect(418,125,10,52,'#614353');
 for(let y=126;y<176;y+=3){r.rect(418,y,10,2,'#ad795e');r.rect(419,y,3,1,'#db9c6c')}
 r.shade(423,123,17,5,'#825981','#b889b5','#432c59');
 capture("scratching-post");
 // bowls
 function bowl(x,y,c){r.ell(x,y+5,16,5,ink);r.poly([[x-15,y],[x+15,y],[x+11,y+7],[x-11,y+7]],c);r.ell(x,y,15,5,'#a58bc2');r.ell(x,y,12,3,'#29224d')}
 bowl(52,204,'#5e60ac');r.ell(52,204,10,2,'#a76a43');for(let k=0;k<14;k++)r.dot(43+rand(k,2)*18,202+rand(k,3)*4,'#dca36a');
 bowl(88,211,'#386fa4');r.ell(88,211,11,2,'#54a5c4');r.line(82,210,90,210,'#a1d9dc');
 capture("bowls");
 // litter box
 r.poly([[388,209],[440,204],[458,219],[401,227]],ink);r.poly([[390,207],[439,203],[454,216],[401,223]],'#8766a5');
 r.poly([[395,208],[437,206],[448,215],[403,219]],'#b397a5');for(let k=0;k<45;k++)r.dot(402+rand(k,3)*36,209+rand(k,4)*7,'#d3b3af');
 r.poly([[400,222],[455,215],[451,224],[404,230]],'#634a87');
 capture("litter-box");
 // yarn and mouse
 r.shade(351,240,9,8,'#b34783','#f48ab8','#613465');for(let i=-5;i<=5;i+=3)r.line(345,237+i,357,241+i,'#813867');
 r.ell(373,241,8,4,'#352a50');r.ell(373,239,7,4,'#9b85ad');r.ell(369,236,2,2,'#c19ab0');r.dot(368,239,ink);r.line(380,240,387,243,'#c88a9d');
 capture("toys");
 // ROOM FINISH
 // Inlaid window frame, curtain tassels and patterned curtain hems.
 for(let x=145;x<302;x+=5){r.dot(x,124,'#bb86a6');r.dot(x,18,'#8e6e9f')}
 for(let x of [133,306]){r.rect(x,89,6,2,'#e0ad72');r.line(x+3,91,x+3,99,'#d39b66');r.ell(x+3,101,2,3,'#c38b63')}
 // Bed quilt: highlighted folds and stitched diamonds.
 for(let y=147;y<161;y+=3)for(let x=45;x<110;x+=7){
  if(y<155+(110-x)*.065){r.line(x,y,x+2,y+1,'#c29ac8');r.dot(x+3,y,'#77558e')}
 }
 r.line(18,103,109,103,'#db9b99');r.line(16,108,16,150,'#aa7180');
 // Carpet piping, tiny woven stars, and fringe.
 r.line(105,230,365,225,'#9979ac');r.line(131,187,334,185,'#9575a5');
 for(let x=100;x<373;x+=4){r.line(x,232-(x-100)*.018,x-2,235-(x-100)*.018,'#805e92')}
 // Velvet cat cushion in the center of the rug.
 r.ell(239,221,61,12,'#251935');
 r.shade(239,215,58,14,'#635195','#a28ac2','#352750',8);
 r.ell(239,210,52,10,'#4e3971');
 r.shade(239,208,50,9,'#876ca9','#b794ce','#533d79',9);
 for(let k=0;k<52;k++){let a=k*Math.PI*2/52,x=239+55*Math.cos(a),y=214+11*Math.sin(a);r.dot(x,y,'#b191bc')}
 // Nightstand wood grain and brass trim.
 for(let y=141;y<166;y+=3)for(let x=338;x<372;x+=8)if(rand(x,y)>.4)r.line(x,y,x+3,y,'#946071');
 r.line(334,136,376,136,'#db957a');r.line(343,113,366,113,'#ffde91');
 // Lamp pleats and warm pool on the boards.
 for(let x=346;x<364;x+=4)r.line(x,100,x-2,110,'#f3b870');
 // Small glowing skyline windows and distant rooftop antennae.
 for(let x=149;x<299;x+=9){let y=73+Math.floor(rand(x,13)*18);r.line(x,y,x,y-4,'#4d4273');r.dot(x,y-5,'#c28899')}
 // Plant highlights and pot rims.
 for(let x of [411,429,447]){r.rect(x-5,80,10,1,'#e19a83');r.line(x-2,83,x-2,87,'#cc8277')}
 // Food and water rim glints, litter box lip.
 r.line(41,202,48,201,'#dbb8d7');r.line(77,209,84,208,'#c3e1e9');
 r.line(403,222,449,216,'#a585ba');
 // soft lamp light and moonlight as quantized pixel shading
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let i=y*W+x,c=r.p[i]&0xffffff;let warm=Math.max(0,1-Math.hypot((x-354)*.85,y-105)/75)*.22;if(warm>0)r.dot(x,y,mix(c,'#ffc075',warm))}
 capture('finishing');writeFileSync('assets/room-layers.json',JSON.stringify(layers,null,2));
 return r
}
const poses=['idle','blink','walk','run','sit','sleep','wake','eat','drink','groom','play','meow','purr','seek','happy','sad','sick','rest','toy','age'];
const coats=[
 {name:'tortoiseshell',base:'#a85c32',light:'#f6aa57',dark:'#39233a',stripe:'#663328',patch:'#e18038'},
 {name:'calico',base:'#e8c9a7',light:'#fff0cd',dark:'#694657',stripe:'#514052',patch:'#d87938'},
 {name:'british',base:'#c5b8c2',light:'#fff1d9',dark:'#736078',stripe:'#a28da2',patch:'#d7c8c6'},
 {name:'sphynx',base:'#d68b83',light:'#f8b9a0',dark:'#81566a',stripe:'#ad6768',patch:'#d68b83'}
];
function cat(r,ox,oy,coat,pose,f){
 let c=coats[coat],s=coat===3,round=coat===2;
 // translate per frame
 let sleep=['sleep','rest','sick'].includes(pose),eat=['eat','drink'].includes(pose),walk=['walk','run','toy','play'].includes(pose);
 let bob= sleep?Math.round(Math.sin(f*Math.PI/4)):walk?Math.abs(Math.round(Math.sin(f*Math.PI/4)*2)):Math.round(Math.sin(f*Math.PI/4)*1);
 const E=(x,y,a,b,col)=>r.ell(ox+x,oy+y+bob,a,b,col);
 const S=(x,y,a,b)=>r.shade(ox+x,oy+y+bob,a,b,c.base,c.light,c.dark,coat+3);
 const P=(p,col)=>r.poly(p.map(([x,y])=>[ox+x,oy+y+bob]),col);
 const L=(x,y,X,Y,col)=>r.line(ox+x,oy+y+bob,ox+X,oy+Y+bob,col);
 // tail with tapered segments
 for(let j=0;j<14;j++){let t=j/13,x=58+Math.sin(t*2.1)*(round?7:12),y=55-t*(round?12:20)+Math.sin(f*Math.PI/4)*t*2;E(x,y,(round?5.7:4.4)-t*1.7,(round?5.7:4.4)-t*1.7,j%5===0&&!round?c.stripe:c.base)}
 E(40,70,25,4,'#28203e');
 if(sleep||eat||walk){S(39,53,24,13)}else{S(42,49,round?19:16,21);S(54,56,11,13)}
 if(!s&&!round){for(let k=0;k<6;k++){let x=29+k*5;let y=45+Math.sin(k*2)*4;E(x,y,2,5,c.stripe)}}
 let step=walk?Math.round(Math.sin(f*Math.PI/4)*3):0;
 if(walk){S(27,59+step,5,9);S(52,59-step,5,9);S(32,62-step,6,8);S(49,62+step,6,8);S(30,68-step,7,3);S(49,68+step,7,3)}else if(!sleep){S(30,61+step,6,9);S(44,61-step,6,9);S(29,67+step,8,4);S(44,67-step,8,4)}
 else {S(29,62,9,4);S(42,63,8,4)}
 let hy=sleep?48:eat?44:walk?36:29,hx=sleep?23:eat?26:walk?24:34,hr=round?17:15;
 // ears
 let ear=s?21:15;
 for(let side of [-1,1]){let ex=hx+side*(hr-4);
  P([[ex-6,hy-8],[ex+side*3-4,hy-ear-5],[ex+6,hy-9]],c.dark);
  P([[ex-4,hy-10],[ex+side*3-3,hy-ear-2],[ex+4,hy-10]],c.base);
  P([[ex-2,hy-11],[ex+side*3-2,hy-ear+1],[ex+2,hy-11]],'#c97579')
 }
 S(hx,hy,hr,round?14:13);
 if(coat===0||coat===1){
  E(hx-9,hy-5,5,6,c.patch);E(hx+8,hy-6,4,5,c.stripe);
  E(hx+1,hy-9,2,4,c.stripe);
 }else if(!s){L(hx-6,hy-9,hx+4,hy-10,c.light)}
 else {for(let j=0;j<3;j++)L(hx-6+j,hy-9+j*2,hx+5-j,hy-9+j*2,c.stripe)}
 let closed=['blink','sleep','rest','purr'].includes(pose)||(pose==='happy'&&f%4===0);
 for(let side of [-1,1]){
  let ex=hx+side*7,ey=hy-1;
  if(closed){L(ex-3,ey,ex,ey+1,c.dark);L(ex,ey+1,ex+3,ey,c.dark)}
  else{E(ex,ey,4.6,4.7,c.dark);E(ex,ey+.5,3.7,3.8,'#bd8a4c');E(ex,ey-.4,2.8,3.7,'#292039');E(ex-1,ey-2,1.2,1.3,'#fff1d2');r.dot(ox+ex+1,oy+ey+2+bob,'#f5cb85')}
 }
 E(hx-3,hy+5,5,3,s?c.base:'#e9bf9f');E(hx+3,hy+5,5,3,s?c.base:'#e9bf9f');
 P([[hx-2,hy+3],[hx+2,hy+3],[hx,hy+5]],'#a45d65');L(hx,hy+4,hx,hy+6,c.dark);L(hx,hy+6,hx-2,hy+7,c.dark);L(hx,hy+6,hx+2,hy+7,c.dark);
 for(let side of [-1,1])for(let j=0;j<2;j++)L(hx+side*7,hy+5+j*2,hx+side*15,hy+4+j*3,'#d4a998');
 if(pose==="meow"){E(hx,hy+8,2,2,c.dark);E(hx,hy+9,1,1,"#e89194")}
 if(pose==="groom"){S(22,42,5,8);S(23,36,5,4)}
 // Individual fur clusters along the cheeks and chest.
 if(!s){for(let k=0;k<26;k++){let xx=26+rand(k,coat,7)*23,yy=41+rand(k,coat,8)*16;
  if(((xx-41)/15)**2+((yy-49)/19)**2<.8)E(xx,yy,1,1,k%3===0?c.light:c.base)
 }
 for(let side of [-1,1])for(let k=0;k<3;k++)r.dot(ox+hx+side*(4+k*2),oy+hy+5+bob+(k%2),c.dark)}
 if(!s&&!round)for(let side of [-1,1]){L(hx+side*11,hy+3,hx+side*14,hy+2,c.stripe);L(hx+side*10,hy+6,hx+side*13,hy+5,c.stripe)}
 if(s)for(let j=0;j<3;j++)L(39+j*2,38+j*3,48,39+j*3,c.stripe);
}
function png(r,path){
 const buf=Buffer.alloc((r.w*4+1)*r.h);
 for(let y=0;y<r.h;y++)for(let x=0;x<r.w;x++){let c=r.p[y*r.w+x],i=y*(r.w*4+1)+1+x*4;buf[i]=(c>>16)&255;buf[i+1]=(c>>8)&255;buf[i+2]=c&255;buf[i+3]=c>>>24}
 const crc=b=>{let v=0xffffffff;for(let x of b){v^=x;for(let j=0;j<8;j++)v=(v>>>1)^((v&1)?0xedb88320:0)}return (v^0xffffffff)>>>0};
 const chunk=(type,data)=>{let t=Buffer.from(type),b=Buffer.alloc(12+data.length);b.writeUInt32BE(data.length);t.copy(b,4);data.copy(b,8);b.writeUInt32BE(crc(Buffer.concat([t,data])),8+data.length);return b};
 let head=Buffer.alloc(13);head.writeUInt32BE(r.w);head.writeUInt32BE(r.h,4);head[8]=8;head[9]=6;
 writeFileSync(path,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(buf)),chunk('IEND',Buffer.alloc(0))]))
}
mkdirSync('assets',{recursive:true});png(scene(),'assets/bedroom.png');
for(let c=0;c<coats.length;c++){let r=new Raster(80*8,80*poses.length);for(let p=0;p<poses.length;p++)for(let f=0;f<8;f++)cat(r,f*80,p*80,c,poses[p],f);png(r,'assets/'+coats[c].name+'.png')}
for(let size of [192,512]){let r=new Raster(size,size);r.rect(0,0,size,size,'#19143a');for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(Math.hypot(x-size/2,y-size/2)<size*.43)r.dot(x,y,mix('#35245d','#774c91',Math.max(0,1-Math.hypot(x-size/2,y-size/2)/(size*.43))));
 // scale a small cat drawing
 let small=new Raster(80,80);cat(small,0,0,0,'idle',0);let scale=Math.floor(size/90);for(let y=0;y<80;y++)for(let x=0;x<80;x++){let v=small.p[y*80+x];if(v>>>24)r.rect(Math.floor((size-80*scale)/2)+x*scale,Math.floor((size-80*scale)/2)+y*scale,scale,scale,v&0xffffff)}png(r,'assets/icon-'+size+'.png')}
writeFileSync('assets/animations.json',JSON.stringify(Object.fromEntries(poses.map((name,row)=>[name,{row,frameWidth:80,frameHeight:80,frameCount:8,frameDuration:120,loop:true,origin:{x:40,y:70}}])),null,2));


function icon(kind){
 let r=new Raster(32,32),D='#211734',G='#ffd18a',B='#698de0',L='#b2c8ff',P='#c982ba',O='#ef995b',W='#f8e3cf';
 const E=(x,y,a,b,c)=>r.ell(x,y,a,b,c),R=(x,y,w,h,c)=>r.rect(x,y,w,h,c),T=(p,c)=>r.poly(p,c),N=(x,y,X,Y,c)=>r.line(x,y,X,Y,c);
 if(kind==='bed'){R(3,9,4,19,D);R(4,8,3,18,O);R(25,12,4,16,D);T([[4,17],[23,14],[29,20],[9,25],[3,21]],D);T([[5,16],[23,13],[28,19],[9,23],[5,20]],B);T([[6,14],[15,12],[19,16],[9,18]],L);N(9,24,27,20,O)}
 if(kind==='food'){E(16,25,14,4,D);T([[3,17],[29,17],[25,25],[7,25]],B);E(16,17,13,5,L);E(16,17,11,3,'#76503d');for(let k=0;k<15;k++)E(7+rand(k,2)*18,14+rand(k,3)*5,2,1.5,k%2?O:G)}
 if(kind==='water'){T([[16,3],[6,17],[5,23],[11,28],[22,28],[27,22],[25,16]],D);T([[16,5],[8,17],[7,22],[12,26],[21,26],[25,21],[23,16]],'#4d9de1');N(10,19,13,14,L);E(12,21,2,2,L)}
 if(kind==='toilet'){T([[3,15],[24,12],[29,18],[8,23]],D);T([[4,15],[24,13],[27,18],[8,21]],P);T([[8,22],[28,18],[25,26],[10,29]],B);T([[7,16],[23,14],[25,17],[9,20]],'#d2a99e');for(let k=0;k<12;k++)r.dot(9+rand(k,4)*13,16+rand(k,5)*2,W)}
 if(kind==='play'){E(14,17,11,11,D);E(14,16,10,10,P);for(let i=-6;i<=6;i+=3){N(7,13+i,20,19+i,'#844b92');N(9+i,9,15+i,23,'#f0a8cb')}N(22,23,29,27,P)}
 if(kind==='pet'){E(16,21,10,7,D);E(16,20,9,6,O);for(let [x,y] of [[5,12],[11,8],[20,8],[27,13]]){E(x,y,3.5,4.5,D);E(x,y-1,2.5,3.5,G)}}
 if(kind==='heart'){T([[3,11],[8,6],[13,7],[16,10],[20,7],[25,6],[29,11],[28,17],[16,28],[4,17]],D);T([[5,11],[9,8],[13,9],[16,13],[20,9],[25,8],[27,12],[26,16],[16,25],[6,16]],'#e85e87');N(8,11,11,10,'#ffb3bd')}
 if(kind==='happy'){E(16,16,13,13,D);E(16,15,12,12,G);E(12,13,1.5,2.5,D);E(20,13,1.5,2.5,D);N(10,19,15,23,D);N(15,23,22,18,D)}
 if(kind==='energy'){T([[17,2],[6,18],[14,18],[11,30],[27,12],[19,12],[23,2]],D);T([[17,4],[8,16],[16,16],[14,26],[24,14],[17,14],[21,4]],'#68cfff')}
 if(kind==='clean'){T([[23,3],[27,5],[15,19],[11,17]],O);T([[10,15],[18,21],[12,29],[3,24]],G);N(8,20,5,24,O);N(12,22,9,26,O)}
 if(kind==='book'){R(4,5,23,23,D);R(6,5,19,20,P);R(9,7,2,16,G);R(13,10,9,2,W);R(6,25,20,2,W)}
 if(kind==='settings'){E(16,16,12,12,D);for(let i=0;i<8;i++){let a=i*Math.PI/4;E(16+Math.cos(a)*11,16+Math.sin(a)*11,3,3,B)}E(16,16,10,10,B);E(16,16,5,5,D);E(15,15,3,3,L)}
 return r
}
for(let k of ['bed','food','water','toilet','play','pet','heart','happy','energy','clean','book','settings'])png(icon(k),'assets/'+k+'.png');


writeFileSync('assets/room-tilemap.json',JSON.stringify({tileWidth:15,tileHeight:15,columns:32,rows:18,atlas:'bedroom.png',tiles:Array.from({length:18},(_,y)=>Array.from({length:32},(_,x)=>y*32+x))},null,2));

