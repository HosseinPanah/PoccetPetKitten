export class Sound{
 constructor(){this.ctx=null;this.music=0.25;this.sfx=.45;this.timer=null;this.on=false;this.note=0}
 unlock(){try{this.ctx||=new (window.AudioContext||window.webkitAudioContext)();if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});this.schedule()}catch{}}
 tone(freq,start,duration,volume,type='sine'){if(!this.ctx||volume<=0)return;let o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(volume*.14,start+.035);g.gain.exponentialRampToValueAtTime(.0001,start+duration);o.connect(g);g.connect(this.ctx.destination);o.start(start);o.stop(start+duration+.01)}
 schedule(){if(this.timer||!this.ctx||!this.on||document.hidden)return;let tick=()=>{if(!this.on||document.hidden)return;let notes=[60,64,67,71,69,67,64,62,57,60,64,67,65,64,62,59],n=notes[this.note++%notes.length],t=this.ctx.currentTime+.04;this.tone(440*2**((n-69)/12),t,1.3,this.music*.7,'sine');if(this.note%4===0)this.tone(130.81,t,1.8,this.music*.3,'triangle')};tick();this.timer=setInterval(tick,850)}
 stop(){clearInterval(this.timer);this.timer=null}
 effect(kind='ui'){if(!this.ctx)return;let t=this.ctx.currentTime+.01;let seq={pet:[523,659,784],feed:[392,523,659],water:[659,784],sleep:[392,330],play:[523,659,784,1047],litter:[440,587],meow:[620,480],purr:[165,175,165],walk:[220],drink:[740,880],groom:[440,550]};(seq[kind]||[540]).forEach((n,i)=>this.tone(n,t+i*.075,.18,this.sfx*.55,'triangle'))}
}

