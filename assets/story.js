(()=>{
const $=q=>document.querySelector(q),id=s=>$('#'+s),bind=(s,fn)=>id(s).onclick=fn,txt=(s,v)=>id(s).textContent=v,hide=(s,b)=>id(s).hidden=b;
const room=id('room'),ctx=room.getContext('2d'),photo=new Image(),cover=id('cover').getContext('2d'),video=$('video');
const make=()=>document.createElement('canvas'),frame=make(),temp=make(),fc=frame.getContext('2d'),tc=temp.getContext('2d');
let mode='home',live=false,held=false,problem=false,stream,lock,serial=0,first,base,pose,actors=[],time=0,hits=[],clicks=[],paused=false,prev=0,lastTrack=0,loss=0,audio,sound=false,lastBeat=-1,helpUntil=0;

const en=['Tap the wreath to guide the elf','Light the left tree','Light the right tree','Wake the box snowman','Bounce on the red baubles','Open Santa’s present','Light the tree on the wall','Tap for fireworks'];



function chime(n,delay=0){
 if(!sound||!audio)return;
 let a=audio.currentTime+delay,g=audio.createGain(),o=audio.createOscillator();o.frequency.value=261.63*2**(n/12);
 g.gain.setValueAtTime(.0001,a);g.gain.exponentialRampToValueAtTime(.065,a+.012);g.gain.exponentialRampToValueAtTime(.0001,a+1.3);
 o.connect(g);g.connect(audio.destination);o.start(a);o.stop(a+1.4)
}
function speaker(){
 id('sound').innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none"><path d="M3 9h4l5-5v16l-5-5H3Z"/><path d="'+(sound?'M15 8q4 4 0 8M18 5q7 7 0 14':'M16 9l6 6m0-6-6 6')+'"/></svg>';
 id('sound').setAttribute('aria-pressed',sound);id('sound').title=sound?'Mute':'Enable bells'
}
speaker();bind('sound',()=>{if(!audio){let A=window.AudioContext||window.webkitAudioContext;if(!A)return;audio=new A()}audio.resume();sound=!sound;speaker();chime(12)});
photo.src='assets/gift-corner.jpg';
function fit(){
 let scale=Math.min(innerWidth/room.width,innerHeight/room.height);
 room.style.width=room.width*scale+'px';room.style.height=room.height*scale+'px'
}
addEventListener('resize',fit);

function resize(w,h){
 const r=Math.min(1536/w,1446/h);
 for(let o of [room,frame,temp]){o.width=Math.round(w*r);o.height=Math.round(h*r)}
 fit()
}
function stop(){serial++;if(stream)stream.getTracks().forEach(v=>v.stop());stream=null;video.srcObject=null}
function home(){mode='home';stop();hide('show',true);hide('close',true);document.body.classList.remove('playing');if(location.hash==='#photo')history.replaceState(null,'',location.pathname+location.search)}
bind('close',home);addEventListener('pagehide',home);
function enter(isLive){
 stop();live=isLive;held=problem=paused=false;time=loss=0;hits=[];clicks=[];actors=[];lastBeat=-1;
 document.body.classList.add('playing');hide('show',false);hide('close',false);
 for(let s of ['setup','controls','card','settings'])hide(s,true);txt('mode','');ctx.clearRect(0,0,room.width,room.height)
}
function play(){
 mode='play';hide('setup',true);hide('controls',false);hide('hold',!live);hide('align',!live);holdLabel();prev=performance.now();update();
}
async function loadCast(n){
 txt('mode','Loading Santa, the elf and the snowman…');
 try{await Spark.ready;return n===serial}
 catch{
  if(n!==serial)return false;
  stop();mode='error';txt('mode','');hide('card',false);hide('demo',true);
  $('#card h2').textContent='Characters could not load';
  $('#card p').textContent='Reload to try again. If you opened a downloaded file, use the complete Christmas Spark HTML file.';
  txt('again','Reload');bind('again',()=>location.reload());return false
 }
}
async function demo(){
 enter(false);mode='loading';let n=serial;
 if(!await loadCast(n))return;
 try{await photo.decode();if(serial!==n)return;resize(960,723);fc.drawImage(photo,0,0,frame.width,frame.height);
 base=pose=new DOMMatrix().scale(frame.width/960);play()}catch{if(n===serial)fail(false)}
}
bind('preview',demo);bind('demo',demo);$('figure').onclick=demo;
function fail(cam){
 stop();mode='error';txt('mode','');hide('card',false);hide('setup',true);hide('controls',true);
 $('#card h2').textContent=cam?'Camera unavailable':'Photo unavailable';
 $('#card p').textContent=cam?'Open the link in Safari or Chrome and allow camera access. You can also play on the office photo.':'Check your connection and try again.';
 txt('again','Try again');txt('demo','Play on photo');hide('demo',!cam);bind('again',cam?camera:demo)
}
async function camera(){
 enter(true);mode='loading';let n=serial;
 if(!await loadCast(n))return;
 txt('mode','Opening camera…');
 try{
 const src=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1600},height:{ideal:1200},aspectRatio:{ideal:4/3}},audio:false});
 if(n!==serial){src.getTracks().forEach(t=>t.stop());return}
 stream=src;video.srcObject=stream;await video.play();if(n!==serial)return;
 stream.getVideoTracks()[0].onended=()=>{if(n===serial)fail(true)};
 reframe();
 }catch(e){if(n===serial)fail(true)}
}
bind('live',camera);
function reframe(){
 mode='frame';first=null;held=problem=false;loss=0;hide('controls',true);hide('settings',true);hide('setup',false);hide('quick',true);
 hide('target',true);hide('freeze',false);hide('retake',true);txt('mode','');
 txt('direction','Stand in the circle. Turn sideways and fit the wreath and box snowman in view.');
 txt('freeze','Set view');resize(video.videoWidth,video.videoHeight)
}
bind('align',reframe);bind('retake',reframe);
function suggested(second){
 const k=Math.min(frame.width/960,frame.height/723);
 const x=(frame.width-960*k)/2+153*k,y=(frame.height-723*k)/2+237*k;
 if(!second)return {x,y};
 let s=Math.min(k,(frame.width*.965-first.x)/621,(frame.height*.95-first.y)/166);
 return {x:first.x+621*s,y:first.y+166*s}
}
function guide(second){
 ctx.drawImage(frame,0,0);
 const k=room.width/Math.max(1,room.getBoundingClientRect().width),p=suggested(second);
 if(first)mark(first.x,first.y);
 ctx.save();ctx.translate(p.x,p.y);ctx.scale(k,k);
 ctx.beginPath();ctx.arc(0,0,26,0,2*Math.PI);
 ctx.lineWidth=5;ctx.strokeStyle='#012535c9';ctx.stroke();
 ctx.lineWidth=2.5;ctx.strokeStyle='#ffe183';ctx.stroke();
 ctx.fillStyle='#ffe183';ctx.beginPath();ctx.arc(-19,-19,11,0,2*Math.PI);ctx.fill();
 ctx.font='bold 14px Arial';ctx.textAlign='center';ctx.fillStyle='#03283b';ctx.fillText(second?'2':'1',-19,-14);ctx.restore()
}
function prompt(second){
 mode=second?'second':'first';hide('target',false);hide('freeze',true);hide('retake',false);txt('retake','Retake');
 hide('quick',false);id('target').ariaLabel=second?'Use suggested snowman position':'Use suggested wreath position';
 id('target').style.backgroundPosition=second?'-492px -245px':'-78px -134px';
 txt('direction',second?'2 / 2   Tap the snowman’s face or use Start now.':'1 / 2   Tap the wreath or use Start now for a quick fit.');
 guide(second)
}
bind('freeze',()=>{if(!video.videoWidth||video.readyState<2){txt('direction','Waiting for the camera. Try Set view again.');return}first=null;fc.drawImage(video,0,0,frame.width,frame.height);prompt(false)});
bind('quick',quickStart);
bind('target',()=>{const p=suggested(mode==='second');selectSpot(p.x,p.y)});
function quickStart(){
 if(mode!=='first'&&mode!=='second')return;
 if(!first||first.x>frame.width*.58||first.y>frame.height*.74)first=suggested(false);
 const p=suggested(true);align(p.x,p.y,true)
}
function mark(x,y){ctx.strokeStyle='#ffe285';ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y,21,0,Math.PI*2);ctx.stroke();ctx.fillStyle='white';ctx.fillRect(x-4,y-4,8,8)}
function align(x,y,quick=false){
 let dx=x-first.x,dy=y-first.y,a=(621*dx+166*dy)/(621**2+166**2),b=(621*dy-166*dx)/(621**2+166**2);
 if(!quick&&Math.hypot(dx,dy)<Math.min(frame.width,frame.height)*.16){
 guide(true);mark(x,y);txt('direction','Too close. Tap the snowman or choose Start now.');return}
 base=pose=new DOMMatrix([a,b,-b,a,first.x-a*153+b*237,first.y-b*153-a*237]);
 referenceWidth=frame.width;stable=0;held=false;problem=true;loss=0;
 try{lock=new RoomLock(frame,base)}catch{lock=null}
 lastTrack=0;paused=false;helpUntil=performance.now()+1700;play();chime(12);chime(19,.14)
}
function selectSpot(x,y){
 if(mode==='first'){
   if(x>.64*frame.width){first=suggested(false);align(x,y);if(mode==='first')prompt(true);return}
   first={x,y};prompt(true);chime(12)
 }else if(mode==='second')align(x,y)
}
function interact(x,y){
 if(live&&(problem||held))return;
 if(time>=90){reset();return}
 const box=Spark.boxAt(x,y,time,clicks);
 let index=box==='gift'||box==='lid'?5:Spark.act(time),[a,b]=Spark.targets[index],actor=actors.find(z=>Math.hypot(z.x-x,z.y-y)<z.r);
 let ok=box==='gift'||box==='lid'||(box==='snowman'&&index===3)||Math.hypot(x-a,y-b)<[66,80,80,85,87,99,140,109][index];
 if(ok&&!hits.includes(index))hits.push(index);
 clicks.push({index:ok?index:-1,kind:actor?.kind??(box==='snowman'?2:box==='gift'?1:undefined),box,x,y,time});
 clicks=clicks.filter((z,i,list)=>i>=list.length-16||(z.index>=0&&list.findIndex(v=>v.index===z.index)===i));
 if(paused)paused=false;chime(ok||box?12:7);if(ok||box){chime(16,.1);chime(19,.24)}
 update()
}
function tapRoom(e){
 let r=room.getBoundingClientRect(),x=(e.clientX-r.left)*room.width/r.width,y=(e.clientY-r.top)*room.height/r.height;
 if(mode==='first'||mode==='second')selectSpot(x,y);
 else if(mode==='play'&&id('settings').hidden){let p=pose.inverse().transformPoint({x,y});interact(p.x,p.y)}
}
let lastTouch=-Infinity;
room.onpointerdown=e=>{if(e.isPrimary===false||e.button!==0)return;lastTouch=performance.now();tapRoom(e)};
room.onclick=e=>{if(performance.now()-lastTouch>700)tapRoom(e)};
bind('task',()=>{
 let i=Spark.act(time);
 if(hits.includes(i)&&actors.length){
 let p=actors[Math.floor(time)%actors.length];interact(p.x,p.y)
 }else interact(...Spark.targets[i])
});
function holdLabel(){txt('hold',held?'Resume live':'Hold view');txt('align','Realign')}
bind('hold',()=>{if(!lock){reframe();return}held=!held;problem=false;loss=0;holdLabel()});
bind('tune',()=>hide('settings',!id('settings').hidden));bind('done',()=>hide('settings',true));
bind('play',()=>{if(time>=90)reset();else paused=!paused;update()});
function reset(){time=0;paused=false;hits=[];clicks=[];lastBeat=-1;update()}
bind('restart',reset);id('seek').oninput=e=>{time=+e.target.value;clicks=clicks.filter(a=>a.time<=time);hits=hits.filter(i=>clicks.some(a=>a.index===i));update()};
function update(){
 let end=time>=90,act=Spark.act(time),won=hits.includes(act);
 txt('play',end?'↻':paused?'▶':'Ⅱ');id('play').ariaLabel=end?'Replay':paused?'Play':'Pause';
 const prompt=act===5&&time>=56?'Tap Santa for a surprise':en[act];
 txt('task',end?'Replay the story':won?'✓  Tap a character to make it jump':'✦  '+prompt);
 txt('score','★ '+hits.length+' / 8');
 id('seek').value=time;$('time').textContent=Math.floor(time/60)+':'+String(Math.floor(time)%60).padStart(2,'0')
}
let referenceWidth=0,stable=0,ambient=.52;
const meter=make();meter.width=12;meter.height=9;
const light=meter.getContext('2d',{willReadFrequently:true});
function follow(now){
 if(held)return;
 if(video.readyState<2||!video.videoWidth||video.paused){problem=true;stable=0;return}
 if(now-lastTrack<(loss>1?78:30))return;
 lastTrack=now;
 if(Math.abs(video.videoWidth/video.videoHeight-frame.width/frame.height)>.02){
   resize(video.videoWidth,video.videoHeight);problem=true;stable=0
 }
 tc.drawImage(video,0,0,temp.width,temp.height);
 // Use the current frame even when the overlay is suppressed.
 fc.drawImage(temp,0,0);
 let m;try{m=lock?.follow(temp)}catch{m=null}
 if(!m){loss++;stable=0;problem=true;return}
 const r=frame.width/referenceWidth;
 pose=new DOMMatrix([m[0]*r,m[1]*r,m[4]*r,m[5]*r,m[2]*frame.width,m[3]*frame.width]).multiply(base);
 const centre=pose.transformPoint({x:480,y:350});
 if(centre.x<0||centre.y<0||centre.x>room.width||centre.y>room.height){
   stable=0;loss++;problem=true;return
 }
 loss=0;stable++;problem=stable<2;
 if(stable%8===2){
   light.drawImage(frame,0,0,12,9);
   const data=light.getImageData(0,0,12,9).data;
   let lum=0;for(let i=0;i<data.length;i+=4)lum+=.21*data[i]+.72*data[i+1]+.07*data[i+2];
   ambient=ambient*.72+.28*Math.min(1,lum/(108*185))
 }
}
let lastPaint=0;
function loop(now){
 requestAnimationFrame(loop);
 if(document.hidden||now-lastPaint<(mode==='home'?40:16))return;
 lastPaint=now;
 if(id('arcade').open){prev=now;return}
 if(mode==='home'){
 window.drawGlobe(cover,now/1000);return
 }
 if(mode==='frame'&&video.readyState>=2){
 if(Math.abs(video.videoWidth/video.videoHeight-room.width/room.height)>.02)resize(video.videoWidth,video.videoHeight);
 ctx.drawImage(video,0,0,room.width,room.height);return
 }
 if(mode!=='play')return;
 if(live)follow(now);
 let dt=Math.max(0,Math.min(.15,(now-prev)/1000));prev=now;
 const waiting=live&&(problem||held);
 const pick=time>=12&&time<20?0:time>=35&&time<43?1:time>=65&&time<73?2:time>=90?3:-1;
 const offer=id('offer');
 offer.hidden=waiting||pick<0||!id('settings').hidden;
 if(!offer.hidden&&offer.dataset.pick!==String(pick)){
    offer.dataset.pick=pick;
    offer.textContent=['Play Gift Catch','Play Bell Memory','Play Star Rush','Mini games & scores'][pick]
 }
 if(!paused&&!waiting&&time<90&&id('settings').hidden){
 time=Math.min(90,time+dt*+id('speed').value);
 let step=Math.floor(time/.52);if(step!==lastBeat){
 lastBeat=step;let note=[12,16,19,16,9,12,16,19,7,11,14,19,5,9,12,14][step%16];
 chime(note);if(step%4===0)chime(note-12,.025)}
 update()
 }
 let label=!live?'Photo preview':held?'Paused • View held':problem?(loss>1?'Paused • Aim at the display':'Finding display…'):now<helpUntil?'✓ Live AR started':'● Live AR';
 if(id('mode').textContent!==label)txt('mode',label);
 if(waiting)txt('task',held?'Resume live to continue':loss>17?'Can’t find the scene. Tap Realign.':'Keep the display in view');
 if(!waiting&&id('task').disabled)update();
 id('task').disabled=waiting;id('seek').disabled=waiting;id('play').disabled=waiting;
 ctx.drawImage(frame,0,0);
 if(live&&problem){actors=[];return}
 ctx.save();ctx.setTransform(pose);
 actors=Spark.draw(ctx,time,{brand:$('header img'),ambient:live?ambient:.38,hits,clicks,hints:time<90,size:+id('size').value,snow:+id('snow').value});ctx.restore();
 if(time<5.65||time>83){
   const rect=room.getBoundingClientRect(),bottom=id('mode').getBoundingClientRect().bottom;
   const margin=innerHeight<=540&&innerWidth>innerHeight?id('status').getBoundingClientRect().bottom:bottom;
   const u=Math.min(room.width/720,room.height/506);
   const pad=(margin+5-rect.top)*room.height/rect.height-Math.max(64*u,room.height*.145)+25*u;
   ctx.save();ctx.translate(0,Math.max(0,pad));Spark.credits(ctx,time,$('header img'));ctx.restore()
 }
}
id('arcade').addEventListener('close',()=>{
 prev=performance.now();hide('settings',true);
 if(mode==='play'&&live&&!held){problem=true;stable=0;lastTrack=0}
});
requestAnimationFrame(loop);
if(location.hash==='#photo')demo();
})();
