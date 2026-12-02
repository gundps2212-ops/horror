// Original synthesized horror soundscape; no external sound assets.
export class HorrorAudio {
 constructor(){this.ctx=null;this.volume=Number(localStorage.getItem('midnightVolume')??85)/100;this.ambient=null;}
 start(){try{if(!this.ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const c=this.ctx=new A();this.master=c.createGain();this.master.gain.value=this.volume*1.35;const limiter=c.createDynamicsCompressor();limiter.threshold.value=-12;limiter.ratio.value=12;limiter.attack.value=.003;limiter.release.value=.18;this.master.connect(limiter).connect(c.destination);this.ambient=c.createGain();this.ambient.gain.value=.4;this.ambient.connect(this.master);const b=c.createBuffer(1,c.sampleRate*3,c.sampleRate),d=b.getChannelData(0);let last=0;for(let i=0;i<d.length;i++){last=.97*last+.03*(Math.random()*2-1);d[i]=last*3;}this.noise=b;const wind=c.createBufferSource();wind.buffer=b;wind.loop=true;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=380;const g=c.createGain();g.gain.value=.13;wind.connect(f).connect(g).connect(this.ambient);wind.start();for(const hz of [43,46.2,71]){const o=c.createOscillator(),v=c.createGain();o.frequency.value=hz;v.gain.value=.025;o.connect(v).connect(this.ambient);o.start();}}this.ctx.resume().catch(()=>{});}catch{}}
 setVolume(v){this.volume=Math.max(0,Math.min(1,v));localStorage.setItem('midnightVolume',String(Math.round(this.volume*100)));if(this.ctx)this.master.gain.setTargetAtTime(this.volume*1.35,this.ctx.currentTime,.04);}
 active(on){if(this.ctx)this.ambient.gain.setTargetAtTime(on?.4:.035,this.ctx.currentTime,.2);}
 out(g,pan){const c=this.ctx;if(c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));g.connect(p).connect(this.master);}else g.connect(this.master);}
 tone(hz,to,dur,vol,type='sine',delay=0,pan=0){if(!this.ctx)return;const c=this.ctx,t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(Math.max(15,to),t+dur);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(vol,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);this.out(g,pan);o.start(t);o.stop(t+dur+.02);}
 hiss(freq,dur,vol,delay=0,pan=0,q=.8){if(!this.ctx)return;const c=this.ctx,t=c.currentTime+delay,n=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();n.buffer=this.noise;f.type='bandpass';f.frequency.value=freq;f.Q.value=q;g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(vol,t+.025);g.gain.exponentialRampToValueAtTime(.001,t+dur);n.connect(f).connect(g);this.out(g,pan);n.start(t,Math.random());n.stop(t+dur+.02);}
 play(id,pan=0,power=1,kind=0){const v=Math.min(1.45,power);switch(id){
 case 'knock':for(let i=0;i<3;i++){this.tone(105,38,.19,.23*v,'triangle',i*.24,pan);this.hiss(360,.15,.28*v,i*.24,pan);}break;
 case 'step':this.hiss(270+Math.random()*260,.16,.19*v,0,pan);this.tone(83,35,.12,.065*v,'triangle',0,pan);break;
 case 'heart':this.tone(75,35,.15,.16*v);this.tone(62,32,.14,.12*v,'sine',.19);break;
 case 'breath':this.hiss(850,.85,.17*v,0,pan,2);this.hiss(1600,.6,.08*v,.25,pan,3);break;
 case 'ghost':{const hz=[280,620,95,460,75,155][kind]||150;this.tone(hz,hz*.68,.7,.13*v,kind===2?'triangle':'sine',0,pan);this.hiss(kind===2?400:1100,.7,.22*v,0,pan,2);if(kind===3||kind===1){this.tone(1700,1300,.18,.06*v,'sine',.12,pan);this.tone(2100,1600,.15,.05*v,'sine',.32,pan);}break;}
 case 'panic':this.tone(160,42,.75,.20*v,'sawtooth',0,pan);this.hiss(1500,.9,.25*v,0,pan,1.5);this.tone(600,220,.42,.10*v,'triangle',.09,pan);break;
 case 'scare':this.tone(1100,170,.48,.095*v,'triangle',.04,pan);this.hiss(2700,.48,.14*v,.02,pan,1.4);this.hiss(1600,.8,.40*v,0,pan);this.tone(730,90,.65,.19*v,'sawtooth',0,pan);this.tone(110,30,.7,.21*v,'triangle',0,pan);break;
 case 'pickup':this.tone(440,550,.17,.055*v,'sine');this.tone(660,880,.22,.05*v,'sine',.12);break;
 case 'click':this.hiss(2200,.065,.12*v);break;
 case 'escape':this.tone(130,260,.7,.09*v);this.tone(195,390,.8,.06*v,'sine',.15);break;
 case 'slam':this.tone(95,25,.32,.28*v,'triangle',0,pan);this.hiss(420,.28,.38*v,0,pan);this.hiss(1300,.13,.10*v,.04,pan);break;
 case 'creak':this.tone(170,88,.7,.075*v,'triangle',0,pan);this.hiss(580,.75,.16*v,0,pan,3);break;
 }}}
